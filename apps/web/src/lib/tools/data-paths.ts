import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

function repoRoot(): string {
  const cwd = process.cwd();
  const candidates = [cwd, resolve(cwd, '../..'), resolve(cwd, '..')];
  for (const base of candidates) {
    if (existsSync(resolve(base, 'data/visa/visa-sponsors.json'))) return base;
  }
  return cwd;
}

export function visaSponsorsJsonPath(): string {
  return resolve(repoRoot(), 'data/visa/visa-sponsors.json');
}

export function visaAliasesJsonPath(): string {
  return resolve(repoRoot(), 'data/visa/aliases.json');
}
