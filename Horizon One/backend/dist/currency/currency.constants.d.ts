export declare const SUPPORTED_CURRENCIES: readonly ["TRY", "USD", "EUR", "GBP"];
export type SupportedCurrency = (typeof SUPPORTED_CURRENCIES)[number];
export declare const DEFAULT_CURRENCY: SupportedCurrency;
export declare function isSupportedCurrency(value: string | null | undefined): value is SupportedCurrency;
export declare function normalizeCurrency(value: string | null | undefined, fallback?: string | null | undefined): SupportedCurrency;
export declare function roundMoney(value: number): number;
