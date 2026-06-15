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
exports.PurchaseOrderSchema = exports.PurchaseOrder = exports.PurchaseOrderApprovalHistoryEntrySchema = exports.PurchaseOrderApprovalHistoryEntry = exports.PurchaseOrderLineItemSchema = exports.PurchaseOrderLineItem = void 0;
const mongoose_1 = require("@nestjs/mongoose");
const company_constants_1 = require("../../companies/company.constants");
const currency_constants_1 = require("../../currency/currency.constants");
let PurchaseOrderLineItem = class PurchaseOrderLineItem {
    materialItemId;
    materialName;
    sku;
    materialUnit;
    quantity;
    receivedQuantity;
    unitPrice;
    lineTotal;
    currency;
    baseCurrencyAmount;
    exchangeRateUsed;
    originalUnitPrice;
    originalCurrency;
};
exports.PurchaseOrderLineItem = PurchaseOrderLineItem;
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], PurchaseOrderLineItem.prototype, "materialItemId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], PurchaseOrderLineItem.prototype, "materialName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], PurchaseOrderLineItem.prototype, "sku", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: 'pcs' }),
    __metadata("design:type", String)
], PurchaseOrderLineItem.prototype, "materialUnit", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], PurchaseOrderLineItem.prototype, "quantity", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: 0 }),
    __metadata("design:type", Number)
], PurchaseOrderLineItem.prototype, "receivedQuantity", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: 0 }),
    __metadata("design:type", Number)
], PurchaseOrderLineItem.prototype, "unitPrice", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: 0 }),
    __metadata("design:type", Number)
], PurchaseOrderLineItem.prototype, "lineTotal", void 0);
__decorate([
    (0, mongoose_1.Prop)({
        required: true,
        enum: currency_constants_1.SUPPORTED_CURRENCIES,
        default: currency_constants_1.DEFAULT_CURRENCY,
    }),
    __metadata("design:type", String)
], PurchaseOrderLineItem.prototype, "currency", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: null }),
    __metadata("design:type", Object)
], PurchaseOrderLineItem.prototype, "baseCurrencyAmount", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: null }),
    __metadata("design:type", Object)
], PurchaseOrderLineItem.prototype, "exchangeRateUsed", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: null }),
    __metadata("design:type", Object)
], PurchaseOrderLineItem.prototype, "originalUnitPrice", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, enum: currency_constants_1.SUPPORTED_CURRENCIES, default: null }),
    __metadata("design:type", Object)
], PurchaseOrderLineItem.prototype, "originalCurrency", void 0);
exports.PurchaseOrderLineItem = PurchaseOrderLineItem = __decorate([
    (0, mongoose_1.Schema)({ _id: false })
], PurchaseOrderLineItem);
exports.PurchaseOrderLineItemSchema = mongoose_1.SchemaFactory.createForClass(PurchaseOrderLineItem);
let PurchaseOrderApprovalHistoryEntry = class PurchaseOrderApprovalHistoryEntry {
    action;
    userId;
    userName;
    note;
    createdAt;
};
exports.PurchaseOrderApprovalHistoryEntry = PurchaseOrderApprovalHistoryEntry;
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], PurchaseOrderApprovalHistoryEntry.prototype, "action", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], PurchaseOrderApprovalHistoryEntry.prototype, "userId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], PurchaseOrderApprovalHistoryEntry.prototype, "userName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: '' }),
    __metadata("design:type", String)
], PurchaseOrderApprovalHistoryEntry.prototype, "note", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], PurchaseOrderApprovalHistoryEntry.prototype, "createdAt", void 0);
exports.PurchaseOrderApprovalHistoryEntry = PurchaseOrderApprovalHistoryEntry = __decorate([
    (0, mongoose_1.Schema)({ _id: false })
], PurchaseOrderApprovalHistoryEntry);
exports.PurchaseOrderApprovalHistoryEntrySchema = mongoose_1.SchemaFactory.createForClass(PurchaseOrderApprovalHistoryEntry);
let PurchaseOrder = class PurchaseOrder {
    id;
    companyId;
    purchaseOrderNumber;
    supplierId;
    supplierName;
    status;
    orderDate;
    expectedDate;
    notes;
    createdByUserId;
    totalAmount;
    currency;
    baseCurrency;
    baseCurrencyAmount;
    exchangeRateUsed;
    exchangeRateMissing;
    lineItems;
    receivedAt;
    receivingLocationId;
    receivingLocationName;
    receivingReversedAt;
    receivingReversedByUserId;
    receivingReversedByName;
    receivingReversalReason;
    submittedAt;
    submittedByUserId;
    submittedByName;
    approvedAt;
    approvedByUserId;
    approvedByName;
    approvalNote;
    rejectedAt;
    rejectedByUserId;
    rejectedByName;
    rejectionReason;
    approvalHistory;
};
exports.PurchaseOrder = PurchaseOrder;
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], PurchaseOrder.prototype, "id", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: company_constants_1.DEFAULT_COMPANY_ID }),
    __metadata("design:type", Number)
], PurchaseOrder.prototype, "companyId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], PurchaseOrder.prototype, "purchaseOrderNumber", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], PurchaseOrder.prototype, "supplierId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], PurchaseOrder.prototype, "supplierName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: 'Draft' }),
    __metadata("design:type", String)
], PurchaseOrder.prototype, "status", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], PurchaseOrder.prototype, "orderDate", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: '' }),
    __metadata("design:type", String)
], PurchaseOrder.prototype, "expectedDate", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: '' }),
    __metadata("design:type", String)
], PurchaseOrder.prototype, "notes", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], PurchaseOrder.prototype, "createdByUserId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: 0 }),
    __metadata("design:type", Number)
], PurchaseOrder.prototype, "totalAmount", void 0);
__decorate([
    (0, mongoose_1.Prop)({
        required: true,
        enum: currency_constants_1.SUPPORTED_CURRENCIES,
        default: currency_constants_1.DEFAULT_CURRENCY,
    }),
    __metadata("design:type", String)
], PurchaseOrder.prototype, "currency", void 0);
__decorate([
    (0, mongoose_1.Prop)({
        required: true,
        enum: currency_constants_1.SUPPORTED_CURRENCIES,
        default: currency_constants_1.DEFAULT_CURRENCY,
    }),
    __metadata("design:type", String)
], PurchaseOrder.prototype, "baseCurrency", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: null }),
    __metadata("design:type", Object)
], PurchaseOrder.prototype, "baseCurrencyAmount", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: null }),
    __metadata("design:type", Object)
], PurchaseOrder.prototype, "exchangeRateUsed", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: false }),
    __metadata("design:type", Boolean)
], PurchaseOrder.prototype, "exchangeRateMissing", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: [exports.PurchaseOrderLineItemSchema], required: true, default: [] }),
    __metadata("design:type", Array)
], PurchaseOrder.prototype, "lineItems", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], PurchaseOrder.prototype, "receivedAt", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: null }),
    __metadata("design:type", Object)
], PurchaseOrder.prototype, "receivingLocationId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], PurchaseOrder.prototype, "receivingLocationName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], PurchaseOrder.prototype, "receivingReversedAt", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: null }),
    __metadata("design:type", Object)
], PurchaseOrder.prototype, "receivingReversedByUserId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], PurchaseOrder.prototype, "receivingReversedByName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], PurchaseOrder.prototype, "receivingReversalReason", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], PurchaseOrder.prototype, "submittedAt", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: null }),
    __metadata("design:type", Object)
], PurchaseOrder.prototype, "submittedByUserId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], PurchaseOrder.prototype, "submittedByName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], PurchaseOrder.prototype, "approvedAt", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: null }),
    __metadata("design:type", Object)
], PurchaseOrder.prototype, "approvedByUserId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], PurchaseOrder.prototype, "approvedByName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], PurchaseOrder.prototype, "approvalNote", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], PurchaseOrder.prototype, "rejectedAt", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: null }),
    __metadata("design:type", Object)
], PurchaseOrder.prototype, "rejectedByUserId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], PurchaseOrder.prototype, "rejectedByName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], PurchaseOrder.prototype, "rejectionReason", void 0);
__decorate([
    (0, mongoose_1.Prop)({
        type: [exports.PurchaseOrderApprovalHistoryEntrySchema],
        default: [],
    }),
    __metadata("design:type", Array)
], PurchaseOrder.prototype, "approvalHistory", void 0);
exports.PurchaseOrder = PurchaseOrder = __decorate([
    (0, mongoose_1.Schema)({ versionKey: false })
], PurchaseOrder);
exports.PurchaseOrderSchema = mongoose_1.SchemaFactory.createForClass(PurchaseOrder);
exports.PurchaseOrderSchema.index({ companyId: 1, purchaseOrderNumber: 1 }, { unique: false });
exports.PurchaseOrderSchema.index({ companyId: 1, supplierId: 1, status: 1 });
//# sourceMappingURL=purchase-order.schema.js.map