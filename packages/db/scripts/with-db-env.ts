import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadDatabaseEnv } from '../src/load-env';

loadDatabaseEnv();

const pkgRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
if (args.length === 0) {
  console.error('Usage: with-db-env.ts <prisma subcommand> [...args]');
  process.exit(1);
}

const result = spawnSync('prisma', args, {
  cwd: pkgRoot,
  stdio: 'inherit',
  shell: true,
  env: process.env,
});

process.exit(result.status ?? 1);