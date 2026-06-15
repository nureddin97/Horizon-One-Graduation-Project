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
exports.CustomerReturnSchema = exports.CustomerReturn = exports.ReturnLineItemSchema = exports.ReturnLineItem = void 0;
const mongoose_1 = require("@nestjs/mongoose");
const company_constants_1 = require("../../companies/company.constants");
const currency_constants_1 = require("../../currency/currency.constants");
let ReturnLineItem = class ReturnLineItem {
    itemId;
    itemName;
    sku;
    unit;
    orderedQuantity;
    returnQuantity;
    reason;
    restock;
    refundAmount;
    refundCurrency;
    baseRefundAmount;
    exchangeRateUsed;
};
exports.ReturnLineItem = ReturnLineItem;
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], ReturnLineItem.prototype, "itemId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], ReturnLineItem.prototype, "itemName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], ReturnLineItem.prototype, "sku", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: 'pcs' }),
    __metadata("design:type", String)
], ReturnLineItem.prototype, "unit", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, type: Number }),
    __metadata("design:type", Number)
], ReturnLineItem.prototype, "orderedQuantity", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, type: Number }),
    __metadata("design:type", Number)
], ReturnLineItem.prototype, "returnQuantity", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: '' }),
    __metadata("design:type", String)
], ReturnLineItem.prototype, "reason", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: true }),
    __metadata("design:type", Boolean)
], ReturnLineItem.prototype, "restock", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, type: Number, default: 0 }),
    __metadata("design:type", Number)
], ReturnLineItem.prototype, "refundAmount", void 0);
__decorate([
    (0, mongoose_1.Prop)({
        required: true,
        enum: currency_constants_1.SUPPORTED_CURRENCIES,
        default: currency_constants_1.DEFAULT_CURRENCY,
    }),
    __metadata("design:type", String)
], ReturnLineItem.prototype, "refundCurrency", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: null }),
    __metadata("design:type", Object)
], ReturnLineItem.prototype, "baseRefundAmount", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: null }),
    __metadata("design:type", Object)
], ReturnLineItem.prototype, "exchangeRateUsed", void 0);
exports.ReturnLineItem = ReturnLineItem = __decorate([
    (0, mongoose_1.Schema)({ _id: false })
], ReturnLineItem);
exports.ReturnLineItemSchema = mongoose_1.SchemaFactory.createForClass(ReturnLineItem);
let CustomerReturn = class CustomerReturn {
    id;
    companyId;
    returnNumber;
    orderId;
    orderNumber;
    customerId;
    customerName;
    status;
    reason;
    notes;
    createdByUserId;
    createdByName;
    createdAt;
    updatedAt;
    receivedAt;
    receiveNote;
    receiveProofAttachmentIds;
    restockLocationId;
    restockLocationName;
    restockReversedAt;
    restockReversedByUserId;
    restockReversedByName;
    restockReversalReason;
    completedAt;
    refundStatus;
    refundAmount;
    refundCurrency;
    baseRefundAmount;
    exchangeRateUsed;
    stockRestored;
    lineItems;
};
exports.CustomerReturn = CustomerReturn;
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], CustomerReturn.prototype, "id", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: company_constants_1.DEFAULT_COMPANY_ID }),
    __metadata("design:type", Number)
], CustomerReturn.prototype, "companyId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], CustomerReturn.prototype, "returnNumber", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], CustomerReturn.prototype, "orderId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], CustomerReturn.prototype, "orderNumber", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], CustomerReturn.prototype, "customerId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], CustomerReturn.prototype, "customerName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], CustomerReturn.prototype, "status", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], CustomerReturn.prototype, "reason", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: '' }),
    __metadata("design:type", String)
], CustomerReturn.prototype, "notes", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, type: Number }),
    __metadata("design:type", Number)
], CustomerReturn.prototype, "createdByUserId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], CustomerReturn.prototype, "createdByName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], CustomerReturn.prototype, "createdAt", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], CustomerReturn.prototype, "updatedAt", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], CustomerReturn.prototype, "receivedAt", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: '' }),
    __metadata("design:type", String)
], CustomerReturn.prototype, "receiveNote", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: [Number], default: [] }),
    __metadata("design:type", Array)
], CustomerReturn.prototype, "receiveProofAttachmentIds", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: null }),
    __metadata("design:type", Object)
], CustomerReturn.prototype, "restockLocationId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], CustomerReturn.prototype, "restockLocationName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], CustomerReturn.prototype, "restockReversedAt", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: null }),
    __metadata("design:type", Object)
], CustomerReturn.prototype, "restockReversedByUserId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], CustomerReturn.prototype, "restockReversedByName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], CustomerReturn.prototype, "restockReversalReason", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], CustomerReturn.prototype, "completedAt", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], CustomerReturn.prototype, "refundStatus", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, type: Number, default: 0 }),
    __metadata("design:type", Number)
], CustomerReturn.prototype, "refundAmount", void 0);
__decorate([
    (0, mongoose_1.Prop)({
        required: true,
        enum: currency_constants_1.SUPPORTED_CURRENCIES,
        default: currency_constants_1.DEFAULT_CURRENCY,
    }),
    __metadata("design:type", String)
], CustomerReturn.prototype, "refundCurrency", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: null }),
    __metadata("design:type", Object)
], CustomerReturn.prototype, "baseRefundAmount", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: null }),
    __metadata("design:type", Object)
], CustomerReturn.prototype, "exchangeRateUsed", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: false }),
    __metadata("design:type", Boolean)
], CustomerReturn.prototype, "stockRestored", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: [exports.ReturnLineItemSchema], required: true, default: [] }),
    __metadata("design:type", Array)
], CustomerReturn.prototype, "lineItems", void 0);
exports.CustomerReturn = CustomerReturn = __decorate([
    (0, mongoose_1.Schema)({ versionKey: false })
], CustomerReturn);
exports.CustomerReturnSchema = mongoose_1.SchemaFactory.createForClass(CustomerReturn);
exports.CustomerReturnSchema.index({ companyId: 1, id: 1 }, { unique: true });
exports.CustomerReturnSchema.index({ companyId: 1, orderId: 1, status: 1 });
exports.CustomerReturnSchema.index({ companyId: 1, createdAt: -1, id: -1 });
//# sourceMappingURL=return.schema.js.map