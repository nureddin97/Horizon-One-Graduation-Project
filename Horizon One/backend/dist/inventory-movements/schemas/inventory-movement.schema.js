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
exports.InventoryMovementSchema = exports.InventoryMovement = void 0;
const mongoose_1 = require("@nestjs/mongoose");
const company_constants_1 = require("../../companies/company.constants");
let InventoryMovement = class InventoryMovement {
    id;
    companyId;
    itemId;
    itemName;
    itemType;
    itemUnit;
    movementType;
    quantityChange;
    stockBefore;
    stockAfter;
    locationId;
    locationName;
    fromLocationId;
    fromLocationName;
    toLocationId;
    toLocationName;
    reason;
    message;
    relatedEntityType;
    relatedEntityId;
    actorUserId;
    actorName;
    isReversal;
    reversedFromMovementId;
    reversalReason;
    createdAt;
};
exports.InventoryMovement = InventoryMovement;
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], InventoryMovement.prototype, "id", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: company_constants_1.DEFAULT_COMPANY_ID }),
    __metadata("design:type", Number)
], InventoryMovement.prototype, "companyId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], InventoryMovement.prototype, "itemId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], InventoryMovement.prototype, "itemName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], InventoryMovement.prototype, "itemType", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: 'pcs' }),
    __metadata("design:type", String)
], InventoryMovement.prototype, "itemUnit", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], InventoryMovement.prototype, "movementType", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], InventoryMovement.prototype, "quantityChange", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], InventoryMovement.prototype, "stockBefore", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], InventoryMovement.prototype, "stockAfter", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: null }),
    __metadata("design:type", Object)
], InventoryMovement.prototype, "locationId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], InventoryMovement.prototype, "locationName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: null }),
    __metadata("design:type", Object)
], InventoryMovement.prototype, "fromLocationId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], InventoryMovement.prototype, "fromLocationName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: null }),
    __metadata("design:type", Object)
], InventoryMovement.prototype, "toLocationId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], InventoryMovement.prototype, "toLocationName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], InventoryMovement.prototype, "reason", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: '' }),
    __metadata("design:type", String)
], InventoryMovement.prototype, "message", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], InventoryMovement.prototype, "relatedEntityType", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: null }),
    __metadata("design:type", Object)
], InventoryMovement.prototype, "relatedEntityId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: null }),
    __metadata("design:type", Object)
], InventoryMovement.prototype, "actorUserId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], InventoryMovement.prototype, "actorName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: false }),
    __metadata("design:type", Boolean)
], InventoryMovement.prototype, "isReversal", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: null }),
    __metadata("design:type", Object)
], InventoryMovement.prototype, "reversedFromMovementId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], InventoryMovement.prototype, "reversalReason", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], InventoryMovement.prototype, "createdAt", void 0);
exports.InventoryMovement = InventoryMovement = __decorate([
    (0, mongoose_1.Schema)({ versionKey: false })
], InventoryMovement);
exports.InventoryMovementSchema = mongoose_1.SchemaFactory.createForClass(InventoryMovement);
exports.InventoryMovementSchema.index({ companyId: 1, createdAt: -1, id: -1 });
exports.InventoryMovementSchema.index({ companyId: 1, itemId: 1, createdAt: -1 });
exports.InventoryMovementSchema.index({ companyId: 1, itemType: 1, createdAt: -1 });
exports.InventoryMovementSchema.index({ companyId: 1, movementType: 1, createdAt: -1 });
exports.InventoryMovementSchema.index({ companyId: 1, locationId: 1, createdAt: -1 });
//# sourceMappingURL=inventory-movement.schema.js.map