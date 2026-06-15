export function isWholeQuantityUnit(unit: string | null | undefined): boolean {
  return ['pcs', 'box', 'pack'].includes(unit ?? 'pcs');
}

export function getQuantityStep(unit: string | null | undefined): string {
  return isWholeQuantityUnit(unit) ? '1' : '0.01';
}

export function getQuantityInputMode(unit: string | null | undefined): 'numeric' | 'decimal' {
  return isWholeQuantityUnit(unit) ? 'numeric' : 'decimal';
}

export function normalizeQuantityForUnit(
  value: number,
  unit: string | null | undefined,
): number {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return isWholeQuantityUnit(unit)
    ? Math.round(value)
    : Math.round(value * 10000) / 10000;
}

export function isValidQuantityForUnit(
  value: number,
  unit: string | null | undefined,
): boolean {
  if (!Number.isFinite(value)) {
    return false;
  }

  return !isWholeQuantityUnit(unit) || Number.isInteger(value);
}

export function getQuantityUnitError(unit: string | null | undefined): string {
  return isWholeQuantityUnit(unit)
    ? `Quantity must be a whole number for ${unit ?? 'pcs'}.`
    : 'Enter a valid quantity.';
}
