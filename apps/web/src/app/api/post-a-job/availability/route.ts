import { NextResponse } from 'next/server';
import { getHomepageSlotAvailability } from '@/lib/featured-slots';
export const dynamic = 'force-dynamic';

export async function GET() {
  const slots = await getHomepageSlotAvailability();
  return NextResponse.json(slots, {
    headers: {
      'Cache-Control': `public, s-maxage=30, stale-while-revalidate=60`,
    },
  });
}