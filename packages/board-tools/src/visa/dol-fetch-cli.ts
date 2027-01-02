#!/usr/bin/env node
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchDolWorkbooks } from './dol-fetch';

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, '../../../..');
const DOL_DIR = resolve(repoRoot, 'data/dol');

async function main(): Promise<void> {
  const useBrowser = process.argv.includes('--browser');
  const force = process.argv.includes('--force');

  const result = await fetchDolWorkbooks(DOL_DIR, {
    useBrowser,
    skipIfFresh: !force,
  });

  for (const line of result.messages) {
    console.log(line);
  }

  if (result.lcaPath) {
    console.log(`LCA workbook: ${result.lcaPath}`);
  } else {
    console.error(
      'No LCA workbook downloaded. Place a file under data/dol/ manually or run with --browser from a network that can reach dol.gov.',
    );
    process.exit(1);
  }

  if (result.permPath) {
    console.log(`PERM workbook: ${result.permPath}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});