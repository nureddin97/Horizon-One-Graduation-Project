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
exports.ShipmentSchema = exports.Shipment = exports.ShipmentStatusHistoryEntry = exports.SHIPMENT_STATUSES = void 0;
const mongoose_1 = require("@nestjs/mongoose");
const company_constants_1 = require("../../companies/company.constants");
exports.SHIPMENT_STATUSES = [
    'Draft',
    'Ready to Ship',
    'Shipped',
    'Delivered',
    'Failed / Issue',
    'Cancelled',
];
class ShipmentStatusHistoryEntry {
    action;
    fromStatus;
    toStatus;
    note;
    userId;
    userName;
    createdAt;
    undoneAt;
    undoneByUserId;
    undoneByName;
    undoReason;
}
exports.ShipmentStatusHistoryEntry = ShipmentStatusHistoryEntry;
let Shipment = class Shipment {
    id;
    companyId;
    shipmentNumber;
    orderId;
    orderNumber;
    customerId;
    customerName;
    status;
    deliveryAddress;
    contactName;
    contactPhone;
    carrierName;
    driverName;
    trackingNumber;
    plannedShipDate;
    shippedAt;
    deliveredAt;
    deliveryNote;
    proofAttachmentIds;
    statusHistory;
    createdByUserId;
    createdByName;
    createdAt;
    updatedAt;
};
exports.Shipment = Shipment;
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], Shipment.prototype, "id", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: company_constants_1.DEFAULT_COMPANY_ID }),
    __metadata("design:type", Number)
], Shipment.prototype, "companyId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], Shipment.prototype, "shipmentNumber", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, type: Number }),
    __metadata("design:type", Number)
], Shipment.prototype, "orderId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], Shipment.prototype, "orderNumber", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, type: Number }),
    __metadata("design:type", Number)
], Shipment.prototype, "customerId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], Shipment.prototype, "customerName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, type: String, enum: exports.SHIPMENT_STATUSES, default: 'Draft' }),
    __metadata("design:type", String)
], Shipment.prototype, "status", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], Shipment.prototype, "deliveryAddress", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: '' }),
    __metadata("design:type", String)
], Shipment.prototype, "contactName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: '' }),
    __metadata("design:type", String)
], Shipment.prototype, "contactPhone", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: '' }),
    __metadata("design:type", String)
], Shipment.prototype, "carrierName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: '' }),
    __metadata("design:type", String)
], Shipment.prototype, "driverName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: '' }),
    __metadata("design:type", String)
], Shipment.prototype, "trackingNumber", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], Shipment.prototype, "plannedShipDate", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], Shipment.prototype, "shippedAt", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], Shipment.prototype, "deliveredAt", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: '' }),
    __metadata("design:type", String)
], Shipment.prototype, "deliveryNote", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: [Number], default: [] }),
    __metadata("design:type", Array)
], Shipment.prototype, "proofAttachmentIds", void 0);
__decorate([
    (0, mongoose_1.Prop)({
        type: [
            {
                action: { type: String, required: true },
                fromStatus: { type: String, enum: exports.SHIPMENT_STATUSES, required: true },
                toStatus: { type: String, enum: exports.SHIPMENT_STATUSES, required: true },
                note: { type: String, default: '' },
                userId: { type: Number, required: true },
                userName: { type: String, required: true },
                createdAt: { type: String, required: true },
                undoneAt: { type: String, default: null },
                undoneByUserId: { type: Number, default: null },
                undoneByName: { type: String, default: null },
                undoReason: { type: String, default: '' },
            },
        ],
        default: [],
    }),
    __metadata("design:type", Array)
], Shipment.prototype, "statusHistory", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, type: Number }),
    __metadata("design:type", Number)
], Shipment.prototype, "createdByUserId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], Shipment.prototype, "createdByName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], Shipment.prototype, "createdAt", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], Shipment.prototype, "updatedAt", void 0);
exports.Shipment = Shipment = __decorate([
    (0, mongoose_1.Schema)({ versionKey: false })
], Shipment);
exports.ShipmentSchema = mongoose_1.SchemaFactory.createForClass(Shipment);
exports.ShipmentSchema.index({ companyId: 1, shipmentNumber: 1 }, { unique: true });
exports.ShipmentSchema.index({ companyId: 1, orderId: 1 });
exports.ShipmentSchema.index({ companyId: 1, status: 1, plannedShipDate: 1 });
//# sourceMappingURL=shipment.schema.js.map