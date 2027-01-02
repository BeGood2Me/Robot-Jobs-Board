import { describe, expect, it } from 'vitest';
import { applyAutoAliases } from './apply-auto-aliases';

describe('applyAutoAliases', () => {
  it('appends DOL names for high-score candidates', () => {
    const { aliases, addedNames } = applyAutoAliases(
      { aliases: [{ companySlug: 'acme', dolEmployerNames: ['ACME INC'] }] },
      [
        {
          companySlug: 'acme',
          companyName: 'Acme',
          dolEmployerName: 'ACME ROBOTICS LLC',
          score: 95,
          dolH1bCount: 3,
        },
        {
          companySlug: 'other',
          companyName: 'Other',
          dolEmployerName: 'OTHER CO',
          score: 80,
          dolH1bCount: 1,
        },
      ],
    );
    expect(addedNames).toBe(1);
    expect(aliases.aliases[0]!.dolEmployerNames).toContain('ACME ROBOTICS LLC');
  });
});