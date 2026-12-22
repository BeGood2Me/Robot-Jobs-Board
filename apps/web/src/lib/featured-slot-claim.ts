import { HOMEPAGE_FEATURED_CAP } from '@robot-jobs-board/config/paid-posting';
import type { Prisma } from '@robot-jobs-board/db';

export type FeaturedSlotClaim = 'new_slot' | 'extend_existing' | 'cap_full';

/** Inside a transaction — authoritative homepage Featured cap (boost rows only). */
export async function evaluateFeaturedSlotClaim(
  tx: Prisma.TransactionClient,
  jobId: string,
  options: { isExtension: boolean },
): Promise<FeaturedSlotClaim> {
  const now = new Date();
  if (options.isExtension) {
    const existing = await tx.featuredBoost.findUnique({ where: { jobId } });
    if (existing && existing.featuredUntil > now) return 'extend_existing';
  }

  const existing = await tx.featuredBoost.findUnique({ where: { jobId } });
  if (existing && existing.featuredUntil > now) {
    return 'extend_existing';
  }

  const used = await tx.featuredBoost.count({
    where: { featuredUntil: { gt: now } },
  });
  if (used >= HOMEPAGE_FEATURED_CAP) return 'cap_full';
  return 'new_slot';
}