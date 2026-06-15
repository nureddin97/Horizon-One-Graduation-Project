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
exports.SupplierMaterialLinkSchema = exports.SupplierMaterialLink = void 0;
const mongoose_1 = require("@nestjs/mongoose");
const company_constants_1 = require("../../companies/company.constants");
const currency_constants_1 = require("../../currency/currency.constants");
let SupplierMaterialLink = class SupplierMaterialLink {
    id;
    companyId;
    supplierId;
    materialItemId;
    supplierItemCode;
    supplierItemName;
    preferredSupplier;
    defaultUnitPrice;
    defaultUnitPriceCurrency;
    minimumOrderQuantity;
    leadTimeDays;
    notes;
    createdAt;
    updatedAt;
};
exports.SupplierMaterialLink = SupplierMaterialLink;
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], SupplierMaterialLink.prototype, "id", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: company_constants_1.DEFAULT_COMPANY_ID }),
    __metadata("design:type", Number)
], SupplierMaterialLink.prototype, "companyId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], SupplierMaterialLink.prototype, "supplierId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], SupplierMaterialLink.prototype, "materialItemId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: '' }),
    __metadata("design:type", String)
], SupplierMaterialLink.prototype, "supplierItemCode", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: '' }),
    __metadata("design:type", String)
], SupplierMaterialLink.prototype, "supplierItemName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: false }),
    __metadata("design:type", Boolean)
], SupplierMaterialLink.prototype, "preferredSupplier", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: null }),
    __metadata("design:type", Object)
], SupplierMaterialLink.prototype, "defaultUnitPrice", void 0);
__decorate([
    (0, mongoose_1.Prop)({
        required: true,
        enum: currency_constants_1.SUPPORTED_CURRENCIES,
        default: currency_constants_1.DEFAULT_CURRENCY,
    }),
    __metadata("design:type", String)
], SupplierMaterialLink.prototype, "defaultUnitPriceCurrency", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: null }),
    __metadata("design:type", Object)
], SupplierMaterialLink.prototype, "minimumOrderQuantity", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: null }),
    __metadata("design:type", Object)
], SupplierMaterialLink.prototype, "leadTimeDays", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: '' }),
    __metadata("design:type", String)
], SupplierMaterialLink.prototype, "notes", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], SupplierMaterialLink.prototype, "createdAt", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], SupplierMaterialLink.prototype, "updatedAt", void 0);
exports.SupplierMaterialLink = SupplierMaterialLink = __decorate([
    (0, mongoose_1.Schema)({ versionKey: false })
], SupplierMaterialLink);
exports.SupplierMaterialLinkSchema = mongoose_1.SchemaFactory.createForClass(SupplierMaterialLink);
exports.SupplierMaterialLinkSchema.index({ companyId: 1, supplierId: 1, materialItemId: 1 }, { unique: true });
exports.SupplierMaterialLinkSchema.index({
    companyId: 1,
    materialItemId: 1,
    preferredSupplier: 1,
});
exports.SupplierMaterialLinkSchema.index({ companyId: 1, supplierId: 1 });
//# sourceMappingURL=supplier-material-link.schema.js.map