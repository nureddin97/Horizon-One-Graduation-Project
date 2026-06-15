export declare const DEFAULT_MINIMUM_STOCK_LEVEL = 5;
export type ItemStockStatus = 'In Stock' | 'Low Stock' | 'Out of Stock';
export type ItemStockSnapshot = {
    minimumStockLevel: number;
    stockStatus: ItemStockStatus;
    isInStock: boolean;
    isLowStock: boolean;
    isOutOfStock: boolean;
};
export declare function roundInventoryQuantity(value: number): number;
export declare function normalizeMinimumStockLevel(value: number | null | undefined): number;
export declare function getInventoryRecordStatus(stock: number): 'Active' | 'Out of Stock';
export declare function getItemStockSnapshot(stock: number, minimumStockLevel: number | null | undefined): ItemStockSnapshot;
