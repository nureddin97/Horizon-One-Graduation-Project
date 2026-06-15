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
exports.FinancialRecordSchema = exports.FinancialRecord = exports.FINANCIAL_SOURCE_TYPES = exports.FINANCIAL_RECORD_STATUSES = exports.FINANCIAL_RECORD_DIRECTIONS = exports.FINANCIAL_RECORD_TYPES = void 0;
const mongoose_1 = require("@nestjs/mongoose");
const company_constants_1 = require("../../companies/company.constants");
const currency_constants_1 = require("../../currency/currency.constants");
exports.FINANCIAL_RECORD_TYPES = [
    'Income',
    'Expense',
    'Purchase',
    'Refund',
    'Adjustment',
];
exports.FINANCIAL_RECORD_DIRECTIONS = ['Money In', 'Money Out'];
exports.FINANCIAL_RECORD_STATUSES = ['Draft', 'Confirmed', 'Cancelled'];
exports.FINANCIAL_SOURCE_TYPES = ['Manual', 'Order', 'Purchase Order', 'Return'];
let FinancialRecord = class FinancialRecord {
    id;
    companyId;
    recordNumber;
    type;
    category;
    direction;
    amount;
    currency;
    baseCurrencyAmount;
    baseCurrency;
    exchangeRateUsed;
    exchangeRateDate;
    missingExchangeRateMessage;
    recordDate;
    title;
    description;
    paymentMethod;
    status;
    sourceType;
    sourceId;
    sourceNumber;
    customerId;
    customerName;
    supplierId;
    supplierName;
    createdByUserId;
    createdByName;
    createdAt;
    updatedAt;
};
exports.FinancialRecord = FinancialRecord;
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], FinancialRecord.prototype, "id", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: company_constants_1.DEFAULT_COMPANY_ID }),
    __metadata("design:type", Number)
], FinancialRecord.prototype, "companyId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], FinancialRecord.prototype, "recordNumber", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, type: String, enum: exports.FINANCIAL_RECORD_TYPES }),
    __metadata("design:type", String)
], FinancialRecord.prototype, "type", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], FinancialRecord.prototype, "category", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, type: String, enum: exports.FINANCIAL_RECORD_DIRECTIONS }),
    __metadata("design:type", String)
], FinancialRecord.prototype, "direction", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, min: 0 }),
    __metadata("design:type", Number)
], FinancialRecord.prototype, "amount", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, type: String, enum: currency_constants_1.SUPPORTED_CURRENCIES, default: currency_constants_1.DEFAULT_CURRENCY }),
    __metadata("design:type", String)
], FinancialRecord.prototype, "currency", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: null }),
    __metadata("design:type", Object)
], FinancialRecord.prototype, "baseCurrencyAmount", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, enum: currency_constants_1.SUPPORTED_CURRENCIES, default: currency_constants_1.DEFAULT_CURRENCY }),
    __metadata("design:type", String)
], FinancialRecord.prototype, "baseCurrency", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: null }),
    __metadata("design:type", Object)
], FinancialRecord.prototype, "exchangeRateUsed", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], FinancialRecord.prototype, "exchangeRateDate", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], FinancialRecord.prototype, "missingExchangeRateMessage", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], FinancialRecord.prototype, "recordDate", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], FinancialRecord.prototype, "title", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: '' }),
    __metadata("design:type", String)
], FinancialRecord.prototype, "description", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: '' }),
    __metadata("design:type", String)
], FinancialRecord.prototype, "paymentMethod", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, type: String, enum: exports.FINANCIAL_RECORD_STATUSES, default: 'Draft' }),
    __metadata("design:type", String)
], FinancialRecord.prototype, "status", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, enum: exports.FINANCIAL_SOURCE_TYPES, default: 'Manual' }),
    __metadata("design:type", String)
], FinancialRecord.prototype, "sourceType", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: null }),
    __metadata("design:type", Object)
], FinancialRecord.prototype, "sourceId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], FinancialRecord.prototype, "sourceNumber", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: null }),
    __metadata("design:type", Object)
], FinancialRecord.prototype, "customerId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], FinancialRecord.prototype, "customerName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: null }),
    __metadata("design:type", Object)
], FinancialRecord.prototype, "supplierId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], FinancialRecord.prototype, "supplierName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, type: Number }),
    __metadata("design:type", Number)
], FinancialRecord.prototype, "createdByUserId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], FinancialRecord.prototype, "createdByName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], FinancialRecord.prototype, "createdAt", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], FinancialRecord.prototype, "updatedAt", void 0);
exports.FinancialRecord = FinancialRecord = __decorate([
    (0, mongoose_1.Schema)({ versionKey: false })
], FinancialRecord);
exports.FinancialRecordSchema = mongoose_1.SchemaFactory.createForClass(FinancialRecord);
exports.FinancialRecordSchema.index({ companyId: 1, recordNumber: 1 }, { unique: true });
exports.FinancialRecordSchema.index({ companyId: 1, sourceType: 1, sourceId: 1 });
exports.FinancialRecordSchema.index({ companyId: 1, status: 1, recordDate: 1 });
//# sourceMappingURL=financial-record.schema.js.map