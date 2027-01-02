const SUFFIX_RE =
  /\b(INC|INCORPORATED|LLC|L\.L\.C|CORP|CORPORATION|CO|COMPANY|LTD|LIMITED|LP|L\.P|PBC|PLC|USA|US)\b/g;

/** Normalize DOL employer names for exact matching (conservative, no fuzzy). */
export function normalizeEmployerName(name: string): string {
  return name
    .toUpperCase()
    .replace(/[.,'"()&]/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(SUFFIX_RE, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseDolWage(raw: unknown): number | null {
  if (raw == null || raw === '') return null;
  const n = typeof raw === 'number' ? raw : Number(String(raw).replace(/[$,]/g, ''));
  if (!Number.isFinite(n) || n <= 0) return null;
  return n;
}

export function annualizeDolWage(
  amount: number,
  unit: string | null | undefined,
): number | null {
  const u = (unit ?? '').toLowerCase().trim();
  if (!u || u.includes('year') || u === 'yr') return amount;
  if (u.includes('hour') || u === 'hr' || u === 'h') return amount * 2080;
  if (u.includes('week')) return amount * 52;
  if (u.includes('month')) return amount * 12;
  if (u.includes('bi-') && u.includes('week')) return amount * 26;
  return null;
}