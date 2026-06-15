"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_ITEM_UNIT = exports.ITEM_UNIT_OPTIONS = void 0;
exports.isItemUnit = isItemUnit;
exports.normalizeItemUnit = normalizeItemUnit;
exports.isWholeQuantityUnit = isWholeQuantityUnit;
exports.roundQuantityForUnit = roundQuantityForUnit;
exports.isValidQuantityForUnit = isValidQuantityForUnit;
exports.getQuantityValidationMessage = getQuantityValidationMessage;
exports.ITEM_UNIT_OPTIONS = [
    'pcs',
    'kg',
    'g',
    'm',
    'cm',
    'L',
    'mL',
    'box',
    'pack',
];
exports.DEFAULT_ITEM_UNIT = 'pcs';
function isItemUnit(value) {
    return (typeof value === 'string' && exports.ITEM_UNIT_OPTIONS.includes(value));
}
function normalizeItemUnit(value) {
    return isItemUnit(value) ? value : exports.DEFAULT_ITEM_UNIT;
}
function isWholeQuantityUnit(value) {
    const unit = normalizeItemUnit(value);
    return ['pcs', 'box', 'pack'].includes(unit);
}
function roundQuantityForUnit(value, unit) {
    return isWholeQuantityUnit(unit)
        ? Math.round(value)
        : Math.round(value * 10000) / 10000;
}
function isValidQuantityForUnit(value, unit) {
    if (!Number.isFinite(value)) {
        return false;
    }
    if (!isWholeQuantityUnit(unit)) {
        return true;
    }
    return Number.isInteger(value);
}
function getQuantityValidationMessage(unit) {
    return isWholeQuantityUnit(unit)
        ? `Quantity must be a whole number for ${normalizeItemUnit(unit)}.`
        : 'Quantity must be a valid number.';
}
//# sourceMappingURL=item-unit.utils.js.map