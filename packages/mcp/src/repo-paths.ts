import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

export function resolveRepoRoot(): string {
  const cwd = process.cwd();
  const candidates = [cwd, resolve(cwd, '..'), resolve(cwd, '../..'), resolve(cwd, '../../..')];
  for (const base of candidates) {
    if (existsSync(resolve(base, 'data/visa/visa-sponsors.json'))) return base;
    if (existsSync(resolve(base, 'pnpm-workspace.yaml'))) return base;
  }
  return cwd;
}

export function visaSponsorsJsonPath(): string {
  return resolve(resolveRepoRoot(), 'data/visa/visa-sponsors.json');
}