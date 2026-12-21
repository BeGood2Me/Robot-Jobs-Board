import { gunzipSync } from 'node:zlib';
import { resolveSnapshotBaseUrl } from './snapshot-base-url';
import { type SnapshotJobBody, bodyShardIndex } from './types';

const shardMem = new Map<number, Record<string, SnapshotJobBody>>();

/** One shard gzip per ingest run — carry-forward after 429 needs CDN bodies when CI has no local shards. */
export async function fetchCdnJobBody(jobId: string): Promise<SnapshotJobBody | null> {
  const base = resolveSnapshotBaseUrl();
  if (!base || base.includes('localhost')) return null;

  const index = bodyShardIndex(jobId);
  let map = shardMem.get(index);
  if (!map) {
    const url = `${base}/bodies/shards/${index}.json.gz`;
    try {
      const response = await fetch(url, {
        headers: { Accept: 'application/gzip,application/octet-stream,*/*' },
        signal: AbortSignal.timeout(60_000),
      });
      if (!response.ok) return null;
      const buf = Buffer.from(await response.arrayBuffer());
      map = JSON.parse(gunzipSync(buf).toString('utf8')) as Record<string, SnapshotJobBody>;
      shardMem.set(index, map);
    } catch {
      return null;
    }
  }

  return map[jobId] ?? null;
}

/** Used in tests to reset in-memory shard cache between cases. */
export function clearCdnJobBodyCacheForTests(): void {
  shardMem.clear();
}