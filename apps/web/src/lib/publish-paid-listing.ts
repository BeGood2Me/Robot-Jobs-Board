import { prisma } from '@robot-jobs-board/db';
import { defaultCurrencyForCountry } from '@/lib/compensation';
import { evaluateFeaturedSlotClaim } from '@/lib/featured-slot-claim';
import { enqueueFeaturedWaitlist } from '@/lib/featured-waitlist';
import {
  FEATURED_DURATION_DAYS,
  companySlugFromName,
  descriptionHtmlFromPlain,
  extendFeaturedUntil,
  featuredWindow,
  jobSlugFromTitle,
  locationRawFromInput,
  workplaceFromInput,
  type FeaturedListingInput,
} from '@/lib/featured-listing';
import { mergePresentationForFulfillment } from '@/lib/featured-extras';

function uniqueSlug(base: string, existing: Set<string>): string {
  if (!existing.has(base)) return base;
  for (let i = 2; i < 1000; i++) {
    const candidate = `${base}-${i}`;
    if (!existing.has(candidate)) return candidate;
  }
  return `${base}-${Date.now()}`;
}

function listingDurationDays(durationDays: number | null | undefined): number {
  const days = durationDays ?? FEATURED_DURATION_DAYS;
  if (days !== 30 && days !== 60 && days !== 90) return FEATURED_DURATION_DAYS;
  return days;
}

export type PublishResult = {
  jobId: string;
  jobSlug: string;
  companySlug: string;
  title: string;
  extended: boolean;
  durationDays: number;
  tier: 'featured';
  waitlisted: boolean;
};

function paidListingPresentation(
  listing: {
    brandHighlightId: string | null;
    frameStyleId: string | null;
    motionEffectId?: string | null;
  },
  existing?: {
    brandHighlightId?: string | null;
    frameStyleId?: string | null;
    motionEffectId?: string | null;
  } | null,
) {
  return mergePresentationForFulfillment(
    {
      brandHighlightId: listing.brandHighlightId,
      frameStyleId: listing.frameStyleId,
      motionEffectId: listing.motionEffectId ?? null,
    },
    existing,
  );
}

function logPaidListingFulfilled(result: PublishResult & { paidListingId: string }) {
  console.log(
    JSON.stringify({
      event: 'paid_listing.fulfilled',
      paidListingId: result.paidListingId,
      jobId: result.jobId,
      tier: result.tier,
      waitlisted: result.waitlisted,
      extended: result.extended,
    }),
  );
}

/**
 * Feature or extend an existing board job.
 * Idempotent per Stripe session / PaidListing — webhook + success cannot double-stack +30d.
 */
async function publishExistingJobBoost(paidListingId: string): Promise<PublishResult> {
  return prisma.$transaction(async (tx) => {
    const listing = await tx.paidListing.findUnique({ where: { id: paidListingId } });
    if (!listing?.targetJobId) throw new Error(`PaidListing ${paidListingId} has no targetJobId`);

    const existingWaitlist = await tx.featuredWaitlist.findUnique({
      where: { paidListingId: listing.id },
    });
    if (existingWaitlist && listing.status === 'paid') {
      const durationDays = listingDurationDays(listing.durationDays);
      const jobSlug =
        listing.targetJobSlug?.trim() || jobSlugFromTitle(listing.title);
      return {
        jobId: listing.targetJobId,
        jobSlug,
        companySlug: companySlugFromName(listing.companyName),
        title: listing.title,
        extended: false,
        durationDays,
        tier: 'featured' as const,
        waitlisted: existingWaitlist.status === 'waiting',
      };
    }

    const existingBoost = await tx.featuredBoost.findUnique({
      where: { jobId: listing.targetJobId },
    });

    // This payment already applied (stripe session or listing link).
    if (
      existingBoost &&
      ((listing.stripeSessionId && existingBoost.stripeSessionId === listing.stripeSessionId) ||
        existingBoost.paidListingId === listing.id)
    ) {
      if (listing.status !== 'paid') {
        await tx.paidListing.update({
          where: { id: listing.id },
          data: { status: 'paid', paidAt: listing.paidAt ?? new Date() },
        });
      }
      const durationDays = listingDurationDays(listing.durationDays);
      const out = {
        jobId: existingBoost.jobId,
        jobSlug: existingBoost.jobSlug,
        companySlug: companySlugFromName(listing.companyName),
        title: existingBoost.title,
        extended: listing.isExtension,
        durationDays,
        tier: 'featured' as const,
        waitlisted: false,
      };
      logPaidListingFulfilled({ paidListingId: listing.id, ...out });
      return out;
    }

    const now = new Date();
    const neonJob = await tx.job.findUnique({
      where: { id: listing.targetJobId },
      select: {
        featuredUntil: true,
        featuredAt: true,
        brandHighlightId: true,
        frameStyleId: true,
        motionEffectId: true,
      },
    });
    const presentation = paidListingPresentation(listing, existingBoost ?? neonJob);

    const currentEnd =
      existingBoost?.featuredUntil && existingBoost.featuredUntil > now
        ? existingBoost.featuredUntil
        : neonJob?.featuredUntil && neonJob.featuredUntil > now
          ? neonJob.featuredUntil
          : null;
    const durationDays = listingDurationDays(listing.durationDays);
    const jobSlug =
      listing.targetJobSlug?.trim() || existingBoost?.jobSlug || jobSlugFromTitle(listing.title);

    const claim = await evaluateFeaturedSlotClaim(tx, listing.targetJobId, {
      isExtension: listing.isExtension,
    });

    if (claim === 'cap_full') {
      await enqueueFeaturedWaitlist(tx, {
        paidListingId: listing.id,
        jobId: listing.targetJobId,
        durationDays,
      });
      await tx.job
        .updateMany({
          where: { id: listing.targetJobId },
          data: presentation,
        })
        .catch(() => undefined);
      await tx.paidListing.update({
        where: { id: listing.id },
        data: { status: 'paid', paidAt: listing.paidAt ?? now },
      });
      const out = {
        jobId: listing.targetJobId,
        jobSlug,
        companySlug: companySlugFromName(listing.companyName),
        title: listing.title,
        extended: false,
        durationDays,
        tier: 'featured' as const,
        waitlisted: true,
      };
      logPaidListingFulfilled({ paidListingId: listing.id, ...out });
      return out;
    }

    const featuredUntil = extendFeaturedUntil(currentEnd, now, durationDays);
    const featuredAt = existingBoost?.featuredAt ?? neonJob?.featuredAt ?? now;

    // Atomic claim: only one worker applies a given stripeSessionId.
    if (existingBoost && listing.stripeSessionId) {
      const claimed = await tx.featuredBoost.updateMany({
        where: {
          jobId: listing.targetJobId,
          OR: [{ stripeSessionId: null }, { stripeSessionId: { not: listing.stripeSessionId } }],
        },
        data: {
          jobSlug,
          featuredUntil,
          featuredAt: existingBoost.featuredAt,
          buyerEmail: listing.buyerEmail,
          stripeSessionId: listing.stripeSessionId,
          paidListingId: listing.id,
          title: listing.title,
          companyName: listing.companyName,
          ...presentation,
        },
      });
      if (claimed.count === 0) {
        const boost = await tx.featuredBoost.findUniqueOrThrow({
          where: { jobId: listing.targetJobId },
        });
        await tx.paidListing.update({
          where: { id: listing.id },
          data: { status: 'paid', paidAt: listing.paidAt ?? now },
        });
        const out = {
          jobId: boost.jobId,
          jobSlug: boost.jobSlug,
          companySlug: companySlugFromName(listing.companyName),
          title: boost.title,
          extended: listing.isExtension,
          durationDays,
          tier: 'featured' as const,
          waitlisted: false,
        };
        logPaidListingFulfilled({ paidListingId: listing.id, ...out });
        return out;
      }
    } else {
      await tx.featuredBoost.upsert({
        where: { jobId: listing.targetJobId },
        create: {
          jobId: listing.targetJobId,
          jobSlug,
          title: listing.title,
          companyName: listing.companyName,
          buyerEmail: listing.buyerEmail,
          featuredAt,
          featuredUntil,
          stripeSessionId: listing.stripeSessionId,
          paidListingId: listing.id,
          ...presentation,
        },
        update: {
          jobSlug,
          featuredUntil,
          buyerEmail: listing.buyerEmail,
          stripeSessionId: listing.stripeSessionId,
          paidListingId: listing.id,
          title: listing.title,
          companyName: listing.companyName,
          ...presentation,
        },
      });
    }

    await tx.job
      .updateMany({
        where: { id: listing.targetJobId },
        data: {
          featuredAt,
          featuredUntil,
          lastSeenAt: now,
          expiresAt: featuredUntil,
          isActive: true,
          ...presentation,
        },
      })
      .catch(() => undefined);

    await tx.paidListing.update({
      where: { id: listing.id },
      data: { status: 'paid', paidAt: listing.paidAt ?? now },
    });

    const boost = await tx.featuredBoost.findUniqueOrThrow({
      where: { jobId: listing.targetJobId },
    });

    const out = {
      jobId: boost.jobId,
      jobSlug: boost.jobSlug,
      companySlug: companySlugFromName(listing.companyName),
      title: boost.title,
      extended: listing.isExtension,
      durationDays,
      tier: 'featured' as const,
      waitlisted: false,
    };
    logPaidListingFulfilled({ paidListingId: listing.id, ...out });
    return out;
  }, { isolationLevel: 'Serializable' });
}

/**
 * Idempotent publish after Stripe payment.
 * - New post (no targetJobId): create Company + Job (sourceSystem=direct).
 * - Existing board job (targetJobId): FeaturedBoost overlay (+ extend if already Featured).
 */
export async function publishPaidListing(paidListingId: string): Promise<PublishResult> {
  const listing = await prisma.paidListing.findUnique({ where: { id: paidListingId } });
  if (!listing) throw new Error(`PaidListing ${paidListingId} not found`);

  if (listing.targetJobId) {
    return publishExistingJobBoost(paidListingId);
  }

  if (listing.jobId) {
    const existing = await prisma.job.findUnique({
      where: { id: listing.jobId },
      select: { id: true, slug: true, title: true, company: { select: { slug: true } } },
    });
    if (existing) {
      const out = {
        jobId: existing.id,
        jobSlug: existing.slug,
        companySlug: existing.company.slug,
        title: existing.title,
        extended: false,
        durationDays: listingDurationDays(listing.durationDays),
        tier: 'featured' as const,
        waitlisted: listing.onFeaturedWaitlist,
      };
      return out;
    }
  }

  // Recover after crash between job.create and PaidListing.jobId write.
  const byExternal = await prisma.job.findUnique({
    where: {
      sourceSystem_externalId: { sourceSystem: 'direct', externalId: listing.id },
    },
    select: { id: true, slug: true, title: true, company: { select: { slug: true } } },
  });
  if (byExternal) {
    await prisma.paidListing.update({
      where: { id: listing.id },
      data: {
        status: 'paid',
        jobId: byExternal.id,
        paidAt: listing.paidAt ?? new Date(),
      },
    });
    return {
      jobId: byExternal.id,
      jobSlug: byExternal.slug,
      companySlug: byExternal.company.slug,
      title: byExternal.title,
      extended: false,
      durationDays: listingDurationDays(listing.durationDays),
      tier: 'featured' as const,
      waitlisted: listing.onFeaturedWaitlist,
    };
  }

  const durationDays = listingDurationDays(listing.durationDays);
  const input: FeaturedListingInput = {
    title: listing.title,
    companyName: listing.companyName,
    applyUrl: listing.applyUrl,
    description: listing.description,
    city: listing.city ?? '',
    country: listing.country ?? '',
    isRemote: listing.isRemote,
    employmentType: listing.employmentType,
    compensationText: listing.compensationText ?? '',
    compensationCurrency: defaultCurrencyForCountry(listing.country),
    buyerEmail: listing.buyerEmail,
  };

  const companyBase = companySlugFromName(input.companyName);
  let company = await prisma.company.findFirst({
    where: {
      OR: [
        { sourceSystem: 'direct', sourceIdentifier: companyBase },
        { sourceSystem: 'direct', slug: companyBase },
        { slug: companyBase, name: { equals: input.companyName, mode: 'insensitive' } },
      ],
    },
  });

  if (!company) {
    const taken = new Set(
      (
        await prisma.company.findMany({
          where: { slug: { startsWith: companyBase } },
          select: { slug: true },
        })
      ).map((c) => c.slug),
    );
    const slug = uniqueSlug(companyBase, taken);
    company = await prisma.company.create({
      data: {
        name: input.companyName,
        slug,
        website: null,
        description: `${input.companyName} hires robotics talent.`,
        seoIntro: `${input.companyName} jobs on Robot Jobs Board.`,
        sourceSystem: 'direct',
        sourceIdentifier: slug,
      },
    });
  }

  const jobBase = jobSlugFromTitle(input.title);
  const takenJobSlugs = new Set(
    (
      await prisma.job.findMany({
        where: { slug: { startsWith: jobBase } },
        select: { slug: true },
        take: 100,
      })
    ).map((j) => j.slug),
  );
  const jobSlug = uniqueSlug(jobBase, takenJobSlugs);
  const now = new Date();
  /** Featured while waitlisted: no end date until promoted — then full plan window from promotion day. */
  const expiresAt = null;
  const plain = input.description;
  const html = descriptionHtmlFromPlain(plain);

  let job;
  try {
    job = await prisma.job.create({
      data: {
        externalId: listing.id,
        sourceSystem: 'direct',
        companyId: company.id,
        title: input.title,
        slug: jobSlug,
        descriptionHtml: html,
        descriptionPlain: plain,
        url: input.applyUrl,
        locationRaw: locationRawFromInput(input),
        country: input.country || null,
        city: input.isRemote ? null : input.city || null,
        isRemote: input.isRemote,
        workplaceType: workplaceFromInput(input),
        employmentType: input.employmentType,
        compensationText: input.compensationText || null,
        postedAt: now,
        expiresAt,
        lastSeenAt: now,
        isActive: true,
        isHidden: false,
        featuredAt: null,
        featuredUntil: null,
        ...paidListingPresentation(listing),
      },
    });
  } catch {
    const recovered = await prisma.job.findUnique({
      where: {
        sourceSystem_externalId: { sourceSystem: 'direct', externalId: listing.id },
      },
      select: { id: true, slug: true, title: true },
    });
    if (!recovered) throw new Error(`Failed to create job for PaidListing ${listing.id}`);
    job = recovered;
  }

  return prisma.$transaction(
    async (tx) => {
      const claim = await evaluateFeaturedSlotClaim(tx, job.id, { isExtension: false });

      if (claim !== 'cap_full') {
        const { featuredUntil } = featuredWindow(durationDays, now);
        await tx.featuredBoost.upsert({
          where: { jobId: job.id },
          create: {
            jobId: job.id,
            jobSlug: job.slug,
            title: job.title,
            companyName: listing.companyName,
            buyerEmail: listing.buyerEmail,
            featuredAt: now,
            featuredUntil,
            stripeSessionId: listing.stripeSessionId,
            paidListingId: listing.id,
            ...paidListingPresentation(listing),
          },
          update: {
            jobSlug: job.slug,
            featuredUntil,
            buyerEmail: listing.buyerEmail,
            stripeSessionId: listing.stripeSessionId,
            paidListingId: listing.id,
            title: job.title,
            companyName: listing.companyName,
            ...paidListingPresentation(listing),
          },
        });
        await tx.job.update({
          where: { id: job.id },
          data: {
            featuredAt: now,
            featuredUntil,
            expiresAt: featuredUntil,
            ...paidListingPresentation(listing),
          },
        });
      } else {
        await enqueueFeaturedWaitlist(tx, {
          paidListingId: listing.id,
          jobId: job.id,
          durationDays,
        });
        await tx.job.update({
          where: { id: job.id },
          data: {
            expiresAt: null,
            featuredAt: null,
            featuredUntil: null,
            ...paidListingPresentation(listing),
          },
        });
      }

      await tx.paidListing.update({
        where: { id: listing.id },
        data: {
          status: 'paid',
          jobId: job.id,
          paidAt: listing.paidAt ?? now,
        },
      });

      const waitlisted = claim === 'cap_full';
      const out = {
        jobId: job.id,
        jobSlug: job.slug,
        companySlug: company.slug,
        title: job.title,
        extended: false,
        durationDays,
        tier: 'featured' as const,
        waitlisted,
      };
      logPaidListingFulfilled({ paidListingId: listing.id, ...out });
      return out;
    },
    { isolationLevel: 'Serializable' },
  );
}
