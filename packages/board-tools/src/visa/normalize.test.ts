import { describe, expect, it } from 'vitest';
import { normalizeEmployerName } from './normalize';

describe('normalizeEmployerName', () => {
  it('strips LLC suffix', () => {
    expect(normalizeEmployerName('Figure AI, Inc.')).toBe('FIGURE AI');
  });
});