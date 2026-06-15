const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

const DATE_TIME_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

const NUMBER_FORMATTER = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const MONEY_FORMATTER = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function parseDisplayDate(value: string | Date): Date | null {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  if (DATE_ONLY_PATTERN.test(value)) {
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(year, month - 1, day);

    return Number.isNaN(date.getTime()) ? null : date;
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDisplayDate(value: string | Date | null | undefined): string {
  if (!value) {
    return '-';
  }

  const parsedDate = parseDisplayDate(value);

  return parsedDate ? DATE_FORMATTER.format(parsedDate) : String(value);
}

export function formatDisplayDateTime(value: string | Date | null | undefined): string {
  if (!value) {
    return '-';
  }

  const parsedDate = parseDisplayDate(value);

  return parsedDate ? DATE_TIME_FORMATTER.format(parsedDate) : String(value);
}

export function formatDisplayNumber(value: number | null | undefined): string {
  if (value == null) {
    return '-';
  }

  return NUMBER_FORMATTER.format(value);
}

export function formatDisplayMoney(value: number | null | undefined): string {
  if (value == null) {
    return '-';
  }

  return MONEY_FORMATTER.format(value);
}

export function normalizeDisplayCurrency(
  currency: string | null | undefined,
  fallback = 'TRY',
): string {
  const normalized = currency?.trim().toUpperCase();
  const normalizedFallback = fallback.trim().toUpperCase();

  if (normalized === 'TL') {
    return 'TRY';
  }

  if (['TRY', 'USD', 'EUR', 'GBP'].includes(normalized ?? '')) {
    return normalized!;
  }

  return normalizedFallback === 'TL' ? 'TRY' : normalizedFallback;
}

export function formatDisplayCurrencyMoney(
  value: number | null | undefined,
  currency: string | null | undefined,
  fallback = 'TRY',
): string {
  const amount = formatDisplayMoney(value);

  return amount === '-'
    ? '-'
    : `${amount} ${normalizeDisplayCurrency(currency, fallback)}`;
}

export function formatDisplayList(values: Array<string | null | undefined>): string {
  const entries = values.map((value) => value?.trim()).filter((value): value is string => !!value);

  return entries.length > 0 ? entries.join(', ') : '-';
}
