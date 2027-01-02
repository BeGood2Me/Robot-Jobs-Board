import { revalidatePath, revalidateTag } from 'next/cache';
import { clearSnapshotMemoryCache, PUBLIC_BOARD_CACHE_TAG } from '@/lib/snapshot/load';

/** Bust Next.js data cache after a new board snapshot is on the CDN. */
export function revalidateBoardCaches(): void {
  clearSnapshotMemoryCache();
  revalidateTag(PUBLIC_BOARD_CACHE_TAG, { expire: 0 });
  revalidatePath('/', 'layout');
  revalidatePath('/board');
  revalidatePath('/jobs/[id]/[slug]', 'page');
  revalidatePath('/companies');
  revalidatePath('/companies/[slug]', 'page');
  revalidatePath('/robots');
  revalidatePath('/robots/[slug]', 'page');
  revalidatePath('/locations');
  revalidateTag('intel-analytics', { expire: 0 });
  revalidateTag('tools-board', { expire: 0 });
  revalidateTag('tools-visa', { expire: 0 });
  revalidatePath('/intelligence', 'layout');
  revalidatePath('/tools', 'layout');
  revalidatePath('/api/jobs');
  revalidatePath('/api/facets');
  revalidatePath('/api/companies');
}