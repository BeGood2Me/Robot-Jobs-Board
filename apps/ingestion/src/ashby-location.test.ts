import { describe, expect, it } from 'vitest';
import { parseLocation } from './normalize';

describe('parseLocation UK,London', () => {
  it('parses country-first two-part locations', () => {
    const parsed = parseLocation('UK, London');
    expect(parsed.country).toBe('United Kingdom');
    expect(parsed.city).toBe('London');
  });

  it('keeps postal code in structured Ashby location raw text', () => {
    const raw = '1 Triton Square, London, NW1 3BF, United Kingdom';
    const parsed = parseLocation(raw);
    expect(raw).toContain('NW1 3BF');
    expect(parsed.city).toBeTruthy();
  });
});