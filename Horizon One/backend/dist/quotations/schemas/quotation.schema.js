"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.QuotationSchema = exports.Quotation = exports.QuotationLineSchema = exports.QuotationLine = exports.QUOTATION_STATUSES = void 0;
const mongoose_1 = require("@nestjs/mongoose");
const company_constants_1 = require("../../companies/company.constants");
const currency_constants_1 = require("../../currency/currency.constants");
exports.QUOTATION_STATUSES = [
    'Draft',
    'Sent',
    'Accepted',
    'Rejected',
    'Expired',
    'Converted',
    'Cancelled',
];
let QuotationLine = class QuotationLine {
    itemId;
    itemName;
    itemType;
    sku;
    unit;
    quantity;
    unitPrice;
    lineTotal;
    currency;
    originalUnitPrice;
    originalCurrency;
    priceSource;
};
exports.QuotationLine = QuotationLine;
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], QuotationLine.prototype, "itemId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], QuotationLine.prototype, "itemName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: 'Product' }),
    __metadata("design:type", String)
], QuotationLine.prototype, "itemType", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], QuotationLine.prototype, "sku", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: 'pcs' }),
    __metadata("design:type", String)
], QuotationLine.prototype, "unit", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], QuotationLine.prototype, "quantity", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], QuotationLine.prototype, "unitPrice", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], QuotationLine.prototype, "lineTotal", void 0);
__decorate([
    (0, mongoose_1.Prop)({
        required: true,
        enum: currency_constants_1.SUPPORTED_CURRENCIES,
        default: currency_constants_1.DEFAULT_CURRENCY,
    }),
    __metadata("design:type", String)
], QuotationLine.prototype, "currency", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: null }),
    __metadata("design:type", Object)
], QuotationLine.prototype, "originalUnitPrice", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, enum: currency_constants_1.SUPPORTED_CURRENCIES, default: null }),
    __metadata("design:type", Object)
], QuotationLine.prototype, "originalCurrency", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: 'Manual' }),
    __metadata("design:type", String)
], QuotationLine.prototype, "priceSource", void 0);
exports.QuotationLine = QuotationLine = __decorate([
    (0, mongoose_1.Schema)({ _id: false })
], QuotationLine);
exports.QuotationLineSchema = mongoose_1.SchemaFactory.createForClass(QuotationLine);
let Quotation = class Quotation {
    id;
    companyId;
    quotationNumber;
    customerId;
    customerName;
    status;
    quotationDate;
    validUntil;
    currency;
    subtotal;
    discountAmount;
    totalAmount;
    baseCurrency;
    baseCurrencyTotal;
    exchangeRateUsed;
    missingExchangeRate;
    missingExchangeRateMessage;
    notes;
    terms;
    createdByUserId;
    createdByName;
    createdAt;
    updatedAt;
    sentAt;
    acceptedAt;
    rejectedAt;
    rejectionReason;
    convertedOrderId;
    convertedOrderNumber;
    lineItems;
};
exports.Quotation = Quotation;
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], Quotation.prototype, "id", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: company_constants_1.DEFAULT_COMPANY_ID }),
    __metadata("design:type", Number)
], Quotation.prototype, "companyId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], Quotation.prototype, "quotationNumber", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], Quotation.prototype, "customerId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], Quotation.prototype, "customerName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, type: String, enum: exports.QUOTATION_STATUSES, default: 'Draft' }),
    __metadata("design:type", String)
], Quotation.prototype, "status", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], Quotation.prototype, "quotationDate", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], Quotation.prototype, "validUntil", void 0);
__decorate([
    (0, mongoose_1.Prop)({
        required: true,
        enum: currency_constants_1.SUPPORTED_CURRENCIES,
        default: currency_constants_1.DEFAULT_CURRENCY,
    }),
    __metadata("design:type", String)
], Quotation.prototype, "currency", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: 0 }),
    __metadata("design:type", Number)
], Quotation.prototype, "subtotal", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: 0 }),
    __metadata("design:type", Number)
], Quotation.prototype, "discountAmount", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: 0 }),
    __metadata("design:type", Number)
], Quotation.prototype, "totalAmount", void 0);
__decorate([
    (0, mongoose_1.Prop)({
        required: true,
        enum: currency_constants_1.SUPPORTED_CURRENCIES,
        default: currency_constants_1.DEFAULT_CURRENCY,
    }),
    __metadata("design:type", String)
], Quotation.prototype, "baseCurrency", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: null }),
    __metadata("design:type", Object)
], Quotation.prototype, "baseCurrencyTotal", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: null }),
    __metadata("design:type", Object)
], Quotation.prototype, "exchangeRateUsed", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: false }),
    __metadata("design:type", Boolean)
], Quotation.prototype, "missingExchangeRate", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], Quotation.prototype, "missingExchangeRateMessage", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: '' }),
    __metadata("design:type", String)
], Quotation.prototype, "notes", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: '' }),
    __metadata("design:type", String)
], Quotation.prototype, "terms", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, type: Number }),
    __metadata("design:type", Number)
], Quotation.prototype, "createdByUserId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], Quotation.prototype, "createdByName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], Quotation.prototype, "createdAt", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], Quotation.prototype, "updatedAt", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], Quotation.prototype, "sentAt", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], Quotation.prototype, "acceptedAt", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], Quotation.prototype, "rejectedAt", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], Quotation.prototype, "rejectionReason", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: null }),
    __metadata("design:type", Object)
], Quotation.prototype, "convertedOrderId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], Quotation.prototype, "convertedOrderNumber", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: [exports.QuotationLineSchema], required: true, default: [] }),
    __metadata("design:type", Array)
], Quotation.prototype, "lineItems", void 0);
exports.Quotation = Quotation = __decorate([
    (0, mongoose_1.Schema)({ versionKey: false })
], Quotation);
exports.QuotationSchema = mongoose_1.SchemaFactory.createForClass(Quotation);
exports.QuotationSchema.index({ companyId: 1, quotationNumber: 1 }, { unique: true });
exports.QuotationSchema.index({ companyId: 1, customerId: 1, status: 1 });
//# sourceMappingURL=quotation.schema.js.map