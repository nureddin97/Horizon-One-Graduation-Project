export const SUPPORTED_CURRENCIES = ['TRY', 'USD', 'EUR', 'GBP'] as const;

export type SupportedCurrency = (typeof SUPPORTED_CURRENCIES)[number];

export const DEFAULT_CURRENCY: SupportedCurrency = 'TRY';

export function isSupportedCurrency(
  value: string | null | undefined,
): value is SupportedCurrency {
  return SUPPORTED_CURRENCIES.includes(value as SupportedCurrency);
}

export function normalizeCurrency(
  value: string | null | undefined,
  fallback: string | null | undefined = DEFAULT_CURRENCY,
): SupportedCurrency {
  const normalized = value?.trim().toUpperCase();
  const normalizedFallback = fallback?.trim().toUpperCase();
  const legacyNormalized = normalized === 'TL' ? DEFAULT_CURRENCY : normalized;
  const legacyFallback =
    normalizedFallback === 'TL' ? DEFAULT_CURRENCY : normalizedFallback;
  const safeFallback = isSupportedCurrency(legacyFallback)
    ? legacyFallback
    : DEFAULT_CURRENCY;

  return isSupportedCurrency(legacyNormalized) ? legacyNormalized : safeFallback;
}

export function roundMoney(value: number): number {
  return Math.round(Number(value ?? 0) * 100) / 100;
}
