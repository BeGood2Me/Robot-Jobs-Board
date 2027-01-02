#!/usr/bin/env node
/**
 * Download the live CDN snapshot into apps/web/public/snapshot for local dev.
 * Avoids stale manifest dates when gitignored local files linger.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CDN =
  process.env.SNAPSHOT_CDN ??
  'https://raw.githubusercontent.com/BeGood2Me/Robot-Jobs-Board/snapshot-data/snapshot';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'apps/web/public/snapshot');

async function download(name) {
  const url = `${CDN.replace(/\/$/, '')}/${name}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

async function main() {
  mkdirSync(outDir, { recursive: true });
  const manifest = await download('manifest.json');
  writeFileSync(join(outDir, 'manifest.json'), manifest);
  const { generatedAt } = JSON.parse(manifest.toString('utf8'));
  console.log(`manifest.json → ${generatedAt}`);

  const board = await download('board.json.gz');
  writeFileSync(join(outDir, 'board.json.gz'), board);
  console.log(`board.json.gz → ${board.length.toLocaleString('en-US')} bytes`);
  console.log(`Wrote ${outDir}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});