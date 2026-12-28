import { prisma } from '@robot-jobs-board/db';
import type { Prisma } from '@robot-jobs-board/db';
import { HOMEPAGE_FEATURED_CAP } from '@robot-jobs-board/config/paid-posting';
import { evaluateFeaturedSlotClaim } from '@/lib/featured-slot-claim';
import { companySlugFromName, featuredWindow, jobSlugFromTitle } from '@/lib/featured-listing';
import { countHomepageFeaturedSlots } from '@/lib/featured-slots';
import { revalidateFeaturedSurfaces } from '@/lib/revalidate-featured';

export async function enqueueFeaturedWaitlist(
  tx: Prisma.TransactionClient,
  args: { paidListingId: string; jobId: string; durationDays: number },
): Promise<void> {
  const listing = await tx.paidListing.findUnique({
    where: { id: args.paidListingId },
    select: { paidAt: true, buyerEmail: true },
  });
  const queuedAt = listing?.paidAt ?? new Date();

  await tx.featuredWaitlist.upsert({
    where: { paidListingId: args.paidListingId },
    create: {
      paidListingId: args.paidListingId,
      jobId: args.jobId,
      durationDays: args.durationDays,
      status: 'waiting',
      queuedAt,
    },
    update: { queuedAt },
  });
  await tx.paidListing.update({
    where: { id: args.paidListingId },
    data: { onFeaturedWaitlist: true, tier: 'featured' },
  });

  const ahead = await tx.featuredWaitlist.count({
    where: { status: 'waiting', queuedAt: { lt: queuedAt } },
  });
  logPromotion('featured.waitlist.enqueue', {
    paidListingId: args.paidListingId,
    jobId: args.jobId,
    durationDays: args.durationDays,
    queuedAt: queuedAt.toISOString(),
    queuePosition: ahead + 1,
  });
}

function logPromotion(event: string, payload: Record<string, unknown>) {
  console.log(JSON.stringify({ event, ...payload }));
}

/**
 * Fill open homepage Featured slots from the waitlist (FIFO). Idempotent — safe for cron.
 */
export async function promoteNextWaitlisted(): Promise<number> {
  let promoted = 0;

  for (;;) {
    const used = await countHomepageFeaturedSlots();
    if (used >= HOMEPAGE_FEATURED_CAP) break;

    const next = await prisma.featuredWaitlist.findFirst({
      where: { status: 'waiting' },
      orderBy: [{ queuedAt: 'asc' }, { paidListingId: 'asc' }],
      include: { paidListing: true },
    });
    if (!next) break;

    const job = await prisma.job.findUnique({
      where: { id: next.jobId },
      select: { id: true, slug: true, title: true, isActive: true, company: { select: { slug: true, name: true } } },
    });

    if (job && !job.isActive) {
      await prisma.featuredWaitlist.update({
        where: { id: next.id },
        data: { status: 'cancelled' },
      });
      logPromotion('featured.waitlist.skip', { jobId: next.jobId, reason: 'inactive' });
      continue;
    }

    const listing = next.paidListing;
    const jobSlug =
      listing.targetJobSlug?.trim() || job?.slug || jobSlugFromTitle(listing.title);
    const title = job?.title ?? listing.title;
    const companyName = job?.company.name ?? listing.companyName;
    const companySlug = job?.company.slug ?? companySlugFromName(listing.companyName);

    const result = await prisma.$transaction(
      async (tx) => {
        const claim = await evaluateFeaturedSlotClaim(tx, next.jobId, { isExtension: false });
        if (claim === 'cap_full') return null;

        const now = new Date();
        const { featuredUntil } = featuredWindow(next.durationDays, now);

        await tx.featuredBoost.upsert({
          where: { jobId: next.jobId },
          create: {
            jobId: next.jobId,
            jobSlug,
            title,
            companyName,
            buyerEmail: listing.buyerEmail,
            featuredAt: now,
            featuredUntil,
            paidListingId: listing.id,
            stripeSessionId: listing.stripeSessionId,
            brandHighlightId: listing.brandHighlightId,
            frameStyleId: listing.frameStyleId,
            motionEffectId: listing.motionEffectId,
          },
          update: {
            jobSlug,
            featuredAt: now,
            featuredUntil,
            title,
            companyName,
            buyerEmail: listing.buyerEmail,
            paidListingId: listing.id,
            brandHighlightId: listing.brandHighlightId,
            frameStyleId: listing.frameStyleId,
            motionEffectId: listing.motionEffectId,
          },
        });

        if (job) {
          await tx.job
            .updateMany({
              where: { id: job.id },
              data: {
                featuredAt: now,
                featuredUntil,
                expiresAt: featuredUntil,
                lastSeenAt: now,
                isActive: true,
                brandHighlightId: listing.brandHighlightId,
                frameStyleId: listing.frameStyleId,
                motionEffectId: listing.motionEffectId,
              },
            })
            .catch(() => undefined);
        }

        await tx.featuredWaitlist.update({
          where: { id: next.id },
          data: { status: 'promoted', promotedAt: now },
        });
        await tx.paidListing.update({
          where: { id: listing.id },
          data: { onFeaturedWaitlist: false },
        });

        return { jobId: next.jobId, jobSlug, companySlug };
      },
      { isolationLevel: 'Serializable' },
    );

    if (!result) break;

    logPromotion('featured.promoted', {
      jobId: result.jobId,
      fromWaitlist: true,
      paidListingId: next.paidListingId,
      queuedAt: next.queuedAt.toISOString(),
      waitlistDurationDays: next.durationDays,
    });
    await revalidateFeaturedSurfaces(result);
    promoted += 1;
  }

  return promoted;
}