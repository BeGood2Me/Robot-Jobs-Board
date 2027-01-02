export const SUPPORTED_PAY_CURRENCIES = ['USD', 'GBP', 'EUR', 'CAD', 'AUD', 'CHF'] as const;
export type PayCurrency = (typeof SUPPORTED_PAY_CURRENCIES)[number];

export function defaultCurrencyForCountry(country: string | null | undefined): PayCurrency {
  const c = country?.trim().toLowerCase() ?? '';
  if (c === 'united kingdom' || c === 'uk') return 'GBP';
  if (c === 'switzerland') return 'CHF';
  if (c === 'canada') return 'CAD';
  if (c === 'australia') return 'AUD';
  if (
    c === 'germany' ||
    c === 'france' ||
    c === 'ireland' ||
    c === 'netherlands' ||
    c === 'spain' ||
    c === 'italy' ||
    c === 'belgium' ||
    c === 'austria' ||
    c === 'sweden' ||
    c === 'denmark' ||
    c === 'finland' ||
    c === 'norway' ||
    c === 'poland' ||
    c === 'portugal' ||
    c === 'europe'
  ) {
    return 'EUR';
  }
  return 'USD';
}

export function isPayCurrency(code: string | null | undefined): code is PayCurrency {
  return SUPPORTED_PAY_CURRENCIES.includes(code as PayCurrency);
}