import { NextResponse } from 'next/server';
import { cronAuthorized } from '@/lib/admin';
import { DEFAULT_SNAPSHOT_CDN } from '@robot-jobs-board/snapshot';
import { revalidateBoardCaches } from '@/lib/revalidate-board-caches';

export const dynamic = 'force-dynamic';

/**
 * Runs on Vercel Cron (same origin as production) so ingest can bust caches even when
 * GitHub Actions gets HTTP 429 from Vercel Attack Challenge on POST /api/revalidate.
 */
async function handle(request: Request) {
  if (!cronAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let cdnGeneratedAt: string | null = null;
  try {
    const res = await fetch(`${DEFAULT_SNAPSHOT_CDN}/manifest.json`, { cache: 'no-store' });
    if (res.ok) {
      const manifest = (await res.json()) as { generatedAt?: string };
      cdnGeneratedAt = manifest.generatedAt?.trim() ?? null;
    }
  } catch {
    /* still revalidate — ingest may have landed */
  }

  revalidateBoardCaches();

  return NextResponse.json({
    ok: true,
    revalidated: true,
    cdnGeneratedAt,
  });
}

export async function GET(request: Request) {
  return handle(request);
}

export async function POST(request: Request) {
  return handle(request);
}