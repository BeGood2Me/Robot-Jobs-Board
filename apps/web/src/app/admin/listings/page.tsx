import type { Metadata } from 'next';
import Link from 'next/link';
import { prisma } from '@robot-jobs-board/db';
import { requireAdmin } from '@/lib/admin';
import { getHomepageSlotAvailability } from '@/lib/featured-slots';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Paid listings',
  robots: { index: false, follow: false },
};

export default async function AdminListingsPage() {
  await requireAdmin();

  const now = new Date();
  const [slots, boosts, waitlist] = await Promise.all([
    getHomepageSlotAvailability(),
    prisma.featuredBoost.findMany({
      where: { featuredUntil: { gt: now } },
      orderBy: { featuredUntil: 'asc' },
      take: 20,
    }),
    prisma.featuredWaitlist.findMany({
      where: { status: 'waiting' },
      orderBy: [{ queuedAt: 'asc' }, { paidListingId: 'asc' }],
      include: {
        paidListing: {
          select: {
            title: true,
            companyName: true,
            buyerEmail: true,
            durationDays: true,
            paidAt: true,
          },
        },
      },
    }),
  ]);

  return (
    <div className="mx-auto max-w-5xl px-6 py-16">
      <nav className="text-sm text-muted">
        <Link href="/admin/jobs" className="underline">
          Admin
        </Link>
        <span aria-hidden> / </span>
        <span className="text-foreground">Paid listings</span>
      </nav>

      <h1 className="mt-6 text-3xl font-semibold">Paid listings</h1>
      <p className="mt-2 text-muted">
        Featured slots: {slots.used} of {slots.cap} in use ({slots.available} left).
        {slots.nextSlotOpensInDays != null
          ? ` Next pin may open in ~${slots.nextSlotOpensInDays}d.`
          : null}{' '}
        Active pin days remaining:{' '}
        {slots.activePinDaysRemaining.length ? slots.activePinDaysRemaining.join(', ') : '—'}.
      </p>

      <section className="mt-10">
        <h2 className="text-xl font-semibold">Active Featured boosts</h2>
        <ul className="mt-4 space-y-2 text-sm">
          {boosts.length === 0 ? (
            <li className="text-muted">None</li>
          ) : (
            boosts.map((row) => (
              <li key={row.id} className="rounded-lg border border-line px-3 py-2">
                <span className="font-medium">{row.title}</span>
                <span className="text-muted"> · {row.companyName}</span>
                <span className="mt-1 block font-mono text-xs text-muted">
                  Until {row.featuredUntil.toISOString().slice(0, 10)} · job {row.jobId}
                </span>
              </li>
            ))
          )}
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-semibold">Featured waitlist (FIFO)</h2>
        <p className="mt-1 text-xs text-muted">Ordered by payment time (`queuedAt` = Stripe paidAt).</p>
        <ul className="mt-4 space-y-2 text-sm">
          {waitlist.length === 0 ? (
            <li className="text-muted">Empty</li>
          ) : (
            waitlist.map((row, index) => (
              <li key={row.id} className="rounded-lg border border-line px-3 py-2">
                <span className="font-mono text-xs text-muted">#{index + 1} · </span>
                <span className="font-medium">{row.paidListing.title}</span>
                <span className="text-muted"> · {row.paidListing.companyName}</span>
                <span className="mt-1 block text-xs text-muted">
                  Paid {row.paidListing.paidAt?.toISOString().slice(0, 19) ?? row.queuedAt.toISOString().slice(0, 19)}{' '}
                  UTC · {row.durationDays}d pin when promoted · {row.paidListing.buyerEmail}
                </span>
              </li>
            ))
          )}
        </ul>
      </section>
    </div>
  );
}