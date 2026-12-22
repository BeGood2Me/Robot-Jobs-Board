import { prisma } from '@robot-jobs-board/db';
import { Prisma } from '@robot-jobs-board/db';
import { HOMEPAGE_FEATURED_CAP } from '@robot-jobs-board/config/paid-posting';

const DAY_MS = 86_400_000;

async function countFeaturedWaitlistSafe(): Promise<number> {
  try {
    return await prisma.featuredWaitlist.count({ where: { status: 'waiting' } });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2021') {
      console.warn(JSON.stringify({ event: 'featured.waitlist.table_missing' }));
      return 0;
    }
    throw err;
  }
}

export type HomepageSlotAvailability = {
  cap: number;
  used: number;
  available: number;
  full: boolean;
  /** FIFO waitlist length (Featured paid, pin pending). */
  waitlistCount: number;
  /** When the next pin expires and a slot may open (ISO). */
  nextSlotOpensAt: string | null;
  /** Rounded-up days until `nextSlotOpensAt`. */
  nextSlotOpensInDays: number | null;
  /** Days remaining on each active pin (sorted soonest first). */
  activePinDaysRemaining: number[];
};

/** Active paid Featured boosts (homepage cap). */
export async function countHomepageFeaturedSlots(): Promise<number> {
  const now = new Date();
  return prisma.featuredBoost.count({
    where: { featuredUntil: { gt: now } },
  });
}

export async function getHomepageSlotAvailability(): Promise<HomepageSlotAvailability> {
  if (!process.env.DATABASE_URL?.trim()) {
    const cap = HOMEPAGE_FEATURED_CAP;
    return {
      cap,
      used: 0,
      available: cap,
      full: false,
      waitlistCount: 0,
      nextSlotOpensAt: null,
      nextSlotOpensInDays: null,
      activePinDaysRemaining: [],
    };
  }

  const now = new Date();
  const [used, boosts, waitlistCount] = await Promise.all([
    countHomepageFeaturedSlots(),
    prisma.featuredBoost.findMany({
      where: { featuredUntil: { gt: now } },
      select: { featuredUntil: true },
      orderBy: { featuredUntil: 'asc' },
    }),
    countFeaturedWaitlistSafe(),
  ]);

  const cap = HOMEPAGE_FEATURED_CAP;
  const available = Math.max(0, cap - used);
  const activePinDaysRemaining = boosts.map((row) =>
    Math.max(0, Math.ceil((row.featuredUntil.getTime() - now.getTime()) / DAY_MS)),
  );
  const next = boosts[0]?.featuredUntil ?? null;
  const nextSlotOpensInDays = next
    ? Math.max(0, Math.ceil((next.getTime() - now.getTime()) / DAY_MS))
    : null;

  return {
    cap,
    used,
    available,
    full: available <= 0,
    waitlistCount,
    nextSlotOpensAt: next?.toISOString() ?? null,
    nextSlotOpensInDays,
    activePinDaysRemaining,
  };
}

export async function assertHomepageFeaturedSlotAvailable(): Promise<void> {
  const slots = await getHomepageSlotAvailability();
  if (slots.full) {
    throw new Error(
      `All ${slots.cap} homepage Featured slots are in use. Try again when one expires or email hello@robotjobsboard.com.`,
    );
  }
}