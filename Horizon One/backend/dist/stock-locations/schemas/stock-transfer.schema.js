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
exports.StockTransferSchema = exports.StockTransfer = void 0;
const mongoose_1 = require("@nestjs/mongoose");
const company_constants_1 = require("../../companies/company.constants");
let StockTransfer = class StockTransfer {
    id;
    companyId;
    itemId;
    itemName;
    itemUnit;
    fromLocationId;
    fromLocationName;
    toLocationId;
    toLocationName;
    quantity;
    reason;
    status;
    createdByUserId;
    createdByName;
    createdAt;
    reversedAt;
    reversedByUserId;
    reversedByName;
    reversalReason;
};
exports.StockTransfer = StockTransfer;
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], StockTransfer.prototype, "id", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: company_constants_1.DEFAULT_COMPANY_ID }),
    __metadata("design:type", Number)
], StockTransfer.prototype, "companyId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], StockTransfer.prototype, "itemId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], StockTransfer.prototype, "itemName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: 'pcs' }),
    __metadata("design:type", String)
], StockTransfer.prototype, "itemUnit", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], StockTransfer.prototype, "fromLocationId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], StockTransfer.prototype, "fromLocationName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], StockTransfer.prototype, "toLocationId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], StockTransfer.prototype, "toLocationName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, type: Number }),
    __metadata("design:type", Number)
], StockTransfer.prototype, "quantity", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: '' }),
    __metadata("design:type", String)
], StockTransfer.prototype, "reason", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: 'Active' }),
    __metadata("design:type", String)
], StockTransfer.prototype, "status", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: null }),
    __metadata("design:type", Object)
], StockTransfer.prototype, "createdByUserId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], StockTransfer.prototype, "createdByName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], StockTransfer.prototype, "createdAt", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], StockTransfer.prototype, "reversedAt", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: null }),
    __metadata("design:type", Object)
], StockTransfer.prototype, "reversedByUserId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], StockTransfer.prototype, "reversedByName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], StockTransfer.prototype, "reversalReason", void 0);
exports.StockTransfer = StockTransfer = __decorate([
    (0, mongoose_1.Schema)({ versionKey: false })
], StockTransfer);
exports.StockTransferSchema = mongoose_1.SchemaFactory.createForClass(StockTransfer);
exports.StockTransferSchema.index({ companyId: 1, createdAt: -1, id: -1 });
exports.StockTransferSchema.index({ companyId: 1, itemId: 1, createdAt: -1 });
//# sourceMappingURL=stock-transfer.schema.js.map