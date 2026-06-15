export const DEFAULT_MINIMUM_STOCK_LEVEL = 5;

export type ItemStockStatus = 'In Stock' | 'Low Stock' | 'Out of Stock';

export type ItemStockSnapshot = {
  minimumStockLevel: number;
  stockStatus: ItemStockStatus;
  isInStock: boolean;
  isLowStock: boolean;
  isOutOfStock: boolean;
};

export function roundInventoryQuantity(value: number): number {
  return Math.round(value * 10000) / 10000;
}

export function normalizeMinimumStockLevel(
  value: number | null | undefined,
): number {
  if (value == null || Number.isNaN(Number(value))) {
    return DEFAULT_MINIMUM_STOCK_LEVEL;
  }

  return roundInventoryQuantity(Number(value));
}

export function getInventoryRecordStatus(
  stock: number,
): 'Active' | 'Out of Stock' {
  return stock <= 0 ? 'Out of Stock' : 'Active';
}

export function getItemStockSnapshot(
  stock: number,
  minimumStockLevel: number | null | undefined,
): ItemStockSnapshot {
  const normalizedStock = roundInventoryQuantity(stock);
  const normalizedMinimumStockLevel =
    normalizeMinimumStockLevel(minimumStockLevel);
  const isOutOfStock = normalizedStock <= 0;
  const isLowStock =
    !isOutOfStock && normalizedStock <= normalizedMinimumStockLevel;
  const isInStock = !isOutOfStock && !isLowStock;

  let stockStatus: ItemStockStatus = 'In Stock';

  if (isOutOfStock) {
    stockStatus = 'Out of Stock';
  } else if (isLowStock) {
    stockStatus = 'Low Stock';
  }

  return {
    minimumStockLevel: normalizedMinimumStockLevel,
    stockStatus,
    isInStock,
    isLowStock,
    isOutOfStock,
  };
}
