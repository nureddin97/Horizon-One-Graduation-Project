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
exports.StockLocationSchema = exports.StockLocation = void 0;
const mongoose_1 = require("@nestjs/mongoose");
const company_constants_1 = require("../../companies/company.constants");
let StockLocation = class StockLocation {
    id;
    companyId;
    name;
    code;
    country;
    state;
    address;
    phone;
    notes;
    labels;
    isDefault;
    status;
    createdByUserId;
    createdAt;
};
exports.StockLocation = StockLocation;
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], StockLocation.prototype, "id", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: company_constants_1.DEFAULT_COMPANY_ID }),
    __metadata("design:type", Number)
], StockLocation.prototype, "companyId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], StockLocation.prototype, "name", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: '' }),
    __metadata("design:type", String)
], StockLocation.prototype, "code", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: 'Turkey' }),
    __metadata("design:type", String)
], StockLocation.prototype, "country", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: 'Istanbul' }),
    __metadata("design:type", String)
], StockLocation.prototype, "state", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: '' }),
    __metadata("design:type", String)
], StockLocation.prototype, "address", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: '' }),
    __metadata("design:type", String)
], StockLocation.prototype, "phone", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: '' }),
    __metadata("design:type", String)
], StockLocation.prototype, "notes", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: [String], default: [] }),
    __metadata("design:type", Array)
], StockLocation.prototype, "labels", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: false }),
    __metadata("design:type", Boolean)
], StockLocation.prototype, "isDefault", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: 'Active' }),
    __metadata("design:type", String)
], StockLocation.prototype, "status", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: null }),
    __metadata("design:type", Object)
], StockLocation.prototype, "createdByUserId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], StockLocation.prototype, "createdAt", void 0);
exports.StockLocation = StockLocation = __decorate([
    (0, mongoose_1.Schema)({ versionKey: false })
], StockLocation);
exports.StockLocationSchema = mongoose_1.SchemaFactory.createForClass(StockLocation);
exports.StockLocationSchema.index({ companyId: 1, id: 1 }, { unique: true });
exports.StockLocationSchema.index({ companyId: 1, isDefault: 1 });
exports.StockLocationSchema.index({ companyId: 1, status: 1 });
//# sourceMappingURL=stock-location.schema.js.map