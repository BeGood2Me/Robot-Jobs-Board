import { gunzipSync } from 'node:zlib';
import { bodyShardPath, type SnapshotJobBody } from '@robot-jobs-board/snapshot';
import { getSnapshotBinary } from '@/lib/snapshot/load';

function parseGzipJson<T>(buf: Buffer): T {
  return JSON.parse(gunzipSync(buf).toString('utf8')) as T;
}

/** Load description bodies for many jobs — one gzip fetch per shard. */
export async function loadJobBodiesById(jobIds: string[]): Promise<Map<string, SnapshotJobBody>> {
  const paths = new Set<string>();
  for (const id of jobIds) {
    paths.add(bodyShardPath(id));
  }
  const out = new Map<string, SnapshotJobBody>();
  await Promise.all(
    [...paths].map(async (path) => {
      const gz = await getSnapshotBinary(path);
      if (!gz) return;
      try {
        const map = parseGzipJson<Record<string, SnapshotJobBody>>(gz);
        for (const [id, body] of Object.entries(map)) {
          if (jobIds.includes(id)) out.set(id, body);
        }
      } catch {
        // skip bad shard
      }
    }),
  );
  return out;
}