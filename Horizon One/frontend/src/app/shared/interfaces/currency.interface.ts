export type SupportedCurrency = 'TRY' | 'USD' | 'EUR' | 'GBP';

export const SUPPORTED_CURRENCIES: SupportedCurrency[] = [
  'TRY',
  'USD',
  'EUR',
  'GBP',
];

export interface ExchangeRate {
  id: number;
  companyId?: number;
  fromCurrency: SupportedCurrency;
  toCurrency: SupportedCurrency;
  rate: number;
  effectiveDate: string;
  source?: string;
  createdAt: string;
  createdByUserId: number;
}

export interface ExchangeRatePayload {
  fromCurrency: SupportedCurrency;
  toCurrency: SupportedCurrency;
  rate: number;
  effectiveDate: string;
  source?: string;
}
