export const ITEM_UNIT_OPTIONS = [
  'pcs',
  'kg',
  'g',
  'm',
  'cm',
  'L',
  'mL',
  'box',
  'pack',
] as const;

export type ItemUnit = (typeof ITEM_UNIT_OPTIONS)[number];

export const DEFAULT_ITEM_UNIT: ItemUnit = 'pcs';

export function isItemUnit(value: unknown): value is ItemUnit {
  return (
    typeof value === 'string' && ITEM_UNIT_OPTIONS.includes(value as ItemUnit)
  );
}

export function normalizeItemUnit(value: unknown): ItemUnit {
  return isItemUnit(value) ? value : DEFAULT_ITEM_UNIT;
}

export function isWholeQuantityUnit(value: unknown): boolean {
  const unit = normalizeItemUnit(value);

  return ['pcs', 'box', 'pack'].includes(unit);
}

export function roundQuantityForUnit(value: number, unit: unknown): number {
  return isWholeQuantityUnit(unit)
    ? Math.round(value)
    : Math.round(value * 10000) / 10000;
}

export function isValidQuantityForUnit(value: number, unit: unknown): boolean {
  if (!Number.isFinite(value)) {
    return false;
  }

  if (!isWholeQuantityUnit(unit)) {
    return true;
  }

  return Number.isInteger(value);
}

export function getQuantityValidationMessage(unit: unknown): string {
  return isWholeQuantityUnit(unit)
    ? `Quantity must be a whole number for ${normalizeItemUnit(unit)}.`
    : 'Quantity must be a valid number.';
}
