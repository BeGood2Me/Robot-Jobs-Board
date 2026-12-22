import { NextResponse } from 'next/server';
import { cronAuthorized } from '@/lib/admin';
import { promoteNextWaitlisted } from '@/lib/featured-waitlist';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  if (!cronAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (!process.env.DATABASE_URL?.trim()) {
    return NextResponse.json({ error: 'Database not configured' }, { status: 503 });
  }

  const promoted = await promoteNextWaitlisted();
  return NextResponse.json({ promoted });
}