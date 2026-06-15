"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_MINIMUM_STOCK_LEVEL = void 0;
exports.roundInventoryQuantity = roundInventoryQuantity;
exports.normalizeMinimumStockLevel = normalizeMinimumStockLevel;
exports.getInventoryRecordStatus = getInventoryRecordStatus;
exports.getItemStockSnapshot = getItemStockSnapshot;
exports.DEFAULT_MINIMUM_STOCK_LEVEL = 5;
function roundInventoryQuantity(value) {
    return Math.round(value * 10000) / 10000;
}
function normalizeMinimumStockLevel(value) {
    if (value == null || Number.isNaN(Number(value))) {
        return exports.DEFAULT_MINIMUM_STOCK_LEVEL;
    }
    return roundInventoryQuantity(Number(value));
}
function getInventoryRecordStatus(stock) {
    return stock <= 0 ? 'Out of Stock' : 'Active';
}
function getItemStockSnapshot(stock, minimumStockLevel) {
    const normalizedStock = roundInventoryQuantity(stock);
    const normalizedMinimumStockLevel = normalizeMinimumStockLevel(minimumStockLevel);
    const isOutOfStock = normalizedStock <= 0;
    const isLowStock = !isOutOfStock && normalizedStock <= normalizedMinimumStockLevel;
    const isInStock = !isOutOfStock && !isLowStock;
    let stockStatus = 'In Stock';
    if (isOutOfStock) {
        stockStatus = 'Out of Stock';
    }
    else if (isLowStock) {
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
//# sourceMappingURL=item-stock.utils.js.map