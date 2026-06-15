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
exports.ProductionJobSchema = exports.ProductionJob = exports.ProductionOutputLine = exports.ProductionOrderAllocation = exports.ProductionCancelledLinkedOrder = exports.ProductionRelatedOrder = void 0;
const mongoose_1 = require("@nestjs/mongoose");
const company_constants_1 = require("../../companies/company.constants");
class ProductionRelatedOrder {
    orderId;
    orderNumber;
    customerName;
}
exports.ProductionRelatedOrder = ProductionRelatedOrder;
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], ProductionRelatedOrder.prototype, "orderId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], ProductionRelatedOrder.prototype, "orderNumber", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], ProductionRelatedOrder.prototype, "customerName", void 0);
class ProductionCancelledLinkedOrder {
    orderId;
    orderNumber;
    cancelledAt;
    reason;
}
exports.ProductionCancelledLinkedOrder = ProductionCancelledLinkedOrder;
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], ProductionCancelledLinkedOrder.prototype, "orderId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], ProductionCancelledLinkedOrder.prototype, "orderNumber", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], ProductionCancelledLinkedOrder.prototype, "cancelledAt", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: '' }),
    __metadata("design:type", String)
], ProductionCancelledLinkedOrder.prototype, "reason", void 0);
class ProductionOrderAllocation {
    orderId;
    orderNumber;
    quantity;
}
exports.ProductionOrderAllocation = ProductionOrderAllocation;
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], ProductionOrderAllocation.prototype, "orderId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], ProductionOrderAllocation.prototype, "orderNumber", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], ProductionOrderAllocation.prototype, "quantity", void 0);
class ProductionOutputLine {
    itemId;
    itemName;
    sku;
    unit;
    quantity;
    outputLocationId;
    outputLocationName;
    allocations;
}
exports.ProductionOutputLine = ProductionOutputLine;
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], ProductionOutputLine.prototype, "itemId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], ProductionOutputLine.prototype, "itemName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], ProductionOutputLine.prototype, "sku", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], ProductionOutputLine.prototype, "unit", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], ProductionOutputLine.prototype, "quantity", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: null }),
    __metadata("design:type", Object)
], ProductionOutputLine.prototype, "outputLocationId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], ProductionOutputLine.prototype, "outputLocationName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: [ProductionOrderAllocation], default: [] }),
    __metadata("design:type", Array)
], ProductionOutputLine.prototype, "allocations", void 0);
let ProductionJob = class ProductionJob {
    id;
    companyId;
    jobNumber;
    orderId;
    orderNumber;
    customerName;
    connectionMode;
    relatedOrders;
    cancelledLinkedOrders;
    status;
    startDate;
    dueDate;
    notes;
    materialSourceLocationId;
    materialSourceLocationName;
    outputLocationId;
    outputLocationName;
    outputLines;
    completionNote;
    completionProofName;
    completedAt;
    createdAt;
    createdByUserId;
};
exports.ProductionJob = ProductionJob;
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], ProductionJob.prototype, "id", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: company_constants_1.DEFAULT_COMPANY_ID }),
    __metadata("design:type", Number)
], ProductionJob.prototype, "companyId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], ProductionJob.prototype, "jobNumber", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: null }),
    __metadata("design:type", Object)
], ProductionJob.prototype, "orderId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: '' }),
    __metadata("design:type", String)
], ProductionJob.prototype, "orderNumber", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: '' }),
    __metadata("design:type", String)
], ProductionJob.prototype, "customerName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: 'Internal' }),
    __metadata("design:type", String)
], ProductionJob.prototype, "connectionMode", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: [ProductionRelatedOrder], default: [] }),
    __metadata("design:type", Array)
], ProductionJob.prototype, "relatedOrders", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: [ProductionCancelledLinkedOrder], default: [] }),
    __metadata("design:type", Array)
], ProductionJob.prototype, "cancelledLinkedOrders", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], ProductionJob.prototype, "status", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], ProductionJob.prototype, "startDate", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], ProductionJob.prototype, "dueDate", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: '' }),
    __metadata("design:type", String)
], ProductionJob.prototype, "notes", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: null }),
    __metadata("design:type", Object)
], ProductionJob.prototype, "materialSourceLocationId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], ProductionJob.prototype, "materialSourceLocationName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: null }),
    __metadata("design:type", Object)
], ProductionJob.prototype, "outputLocationId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], ProductionJob.prototype, "outputLocationName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: [ProductionOutputLine], default: [] }),
    __metadata("design:type", Array)
], ProductionJob.prototype, "outputLines", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: '' }),
    __metadata("design:type", String)
], ProductionJob.prototype, "completionNote", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: '' }),
    __metadata("design:type", String)
], ProductionJob.prototype, "completionProofName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: '' }),
    __metadata("design:type", String)
], ProductionJob.prototype, "completedAt", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: '' }),
    __metadata("design:type", String)
], ProductionJob.prototype, "createdAt", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, type: Number }),
    __metadata("design:type", Number)
], ProductionJob.prototype, "createdByUserId", void 0);
exports.ProductionJob = ProductionJob = __decorate([
    (0, mongoose_1.Schema)({ versionKey: false })
], ProductionJob);
exports.ProductionJobSchema = mongoose_1.SchemaFactory.createForClass(ProductionJob);
//# sourceMappingURL=production-job.schema.js.map