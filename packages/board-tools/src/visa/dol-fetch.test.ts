import { describe, expect, it } from 'vitest';
import {
  dolDownloadCandidates,
  dolWorkbookUrl,
  extractDolMediaLinks,
  federalFiscalYearForDate,
  pickNewestWorkbookUrls,
} from './dol-fetch';

describe('federalFiscalYearForDate', () => {
  it('returns FY starting in October', () => {
    expect(federalFiscalYearForDate(new Date('2026-01-15T12:00:00Z'))).toBe(2026);
    expect(federalFiscalYearForDate(new Date('2026-10-02T12:00:00Z'))).toBe(2027);
  });
});

describe('dolDownloadCandidates', () => {
  it('builds media URLs', () => {
    const first = dolDownloadCandidates(new Date('2027-01-02T12:00:00Z'))[0]!;
    expect(first.kind).toBe('lca');
    expect(first.url).toBe(dolWorkbookUrl('lca', first.fy, first.quarter));
  });
});

describe('extractDolMediaLinks', () => {
  it('finds xlsx URLs in HTML', () => {
    const html = `<a href="/media/LCA_Disclosure_Data_FY2026_Q4.xlsx">LCA</a>`;
    const links = extractDolMediaLinks(html);
    expect(links.some((u) => u.includes('FY2026_Q4'))).toBe(true);
  });
});

describe('pickNewestWorkbookUrls', () => {
  it('prefers higher FY and quarter', () => {
    const picked = pickNewestWorkbookUrls([
      'https://www.dol.gov/media/LCA_Disclosure_Data_FY2025_Q2.xlsx',
      'https://www.dol.gov/media/LCA_Disclosure_Data_FY2026_Q4.xlsx',
      'https://www.dol.gov/media/PERM_Disclosure_Data_FY2026_Q4.xlsx',
    ]);
    expect(picked.lca).toContain('FY2026_Q4');
    expect(picked.perm).toContain('PERM');
  });
});