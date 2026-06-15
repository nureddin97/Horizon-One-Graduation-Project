import { formatDisplayNumber } from './display-format.util';

export function formatQuantityWithUnit(
  value: number | null | undefined,
  unit: string | null | undefined,
): string {
  if (value == null) {
    return '-';
  }

  const formattedValue = formatDisplayNumber(value);

  if (!unit?.trim()) {
    return formattedValue;
  }

  return `${formattedValue} ${unit.trim()}`;
}

export function formatSignedQuantityWithUnit(
  value: number | null | undefined,
  unit: string | null | undefined,
): string {
  if (value == null) {
    return '-';
  }

  const prefix = value > 0 ? '+' : '';

  return `${prefix}${formatQuantityWithUnit(value, unit)}`;
}
