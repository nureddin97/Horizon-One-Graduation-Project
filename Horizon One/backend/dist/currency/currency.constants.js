"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_CURRENCY = exports.SUPPORTED_CURRENCIES = void 0;
exports.isSupportedCurrency = isSupportedCurrency;
exports.normalizeCurrency = normalizeCurrency;
exports.roundMoney = roundMoney;
exports.SUPPORTED_CURRENCIES = ['TRY', 'USD', 'EUR', 'GBP'];
exports.DEFAULT_CURRENCY = 'TRY';
function isSupportedCurrency(value) {
    return exports.SUPPORTED_CURRENCIES.includes(value);
}
function normalizeCurrency(value, fallback = exports.DEFAULT_CURRENCY) {
    const normalized = value?.trim().toUpperCase();
    const normalizedFallback = fallback?.trim().toUpperCase();
    const legacyNormalized = normalized === 'TL' ? exports.DEFAULT_CURRENCY : normalized;
    const legacyFallback = normalizedFallback === 'TL' ? exports.DEFAULT_CURRENCY : normalizedFallback;
    const safeFallback = isSupportedCurrency(legacyFallback)
        ? legacyFallback
        : exports.DEFAULT_CURRENCY;
    return isSupportedCurrency(legacyNormalized) ? legacyNormalized : safeFallback;
}
function roundMoney(value) {
    return Math.round(Number(value ?? 0) * 100) / 100;
}
//# sourceMappingURL=currency.constants.js.map