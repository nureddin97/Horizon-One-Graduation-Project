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
exports.PriceHistorySchema = exports.PriceHistory = void 0;
const mongoose_1 = require("@nestjs/mongoose");
const company_constants_1 = require("../../companies/company.constants");
const currency_constants_1 = require("../../currency/currency.constants");
let PriceHistory = class PriceHistory {
    id;
    companyId;
    itemId;
    itemName;
    itemType;
    priceType;
    price;
    currency;
    effectiveFrom;
    effectiveTo;
    isCurrent;
    reason;
    createdByUserId;
    createdByName;
    createdAt;
};
exports.PriceHistory = PriceHistory;
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], PriceHistory.prototype, "id", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: company_constants_1.DEFAULT_COMPANY_ID }),
    __metadata("design:type", Number)
], PriceHistory.prototype, "companyId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], PriceHistory.prototype, "itemId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], PriceHistory.prototype, "itemName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], PriceHistory.prototype, "itemType", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, enum: ['Selling Price', 'Purchase Price'] }),
    __metadata("design:type", String)
], PriceHistory.prototype, "priceType", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], PriceHistory.prototype, "price", void 0);
__decorate([
    (0, mongoose_1.Prop)({
        required: true,
        enum: currency_constants_1.SUPPORTED_CURRENCIES,
        default: currency_constants_1.DEFAULT_CURRENCY,
    }),
    __metadata("design:type", String)
], PriceHistory.prototype, "currency", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], PriceHistory.prototype, "effectiveFrom", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], PriceHistory.prototype, "effectiveTo", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: true }),
    __metadata("design:type", Boolean)
], PriceHistory.prototype, "isCurrent", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: '' }),
    __metadata("design:type", String)
], PriceHistory.prototype, "reason", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], PriceHistory.prototype, "createdByUserId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: '' }),
    __metadata("design:type", String)
], PriceHistory.prototype, "createdByName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], PriceHistory.prototype, "createdAt", void 0);
exports.PriceHistory = PriceHistory = __decorate([
    (0, mongoose_1.Schema)({ versionKey: false })
], PriceHistory);
exports.PriceHistorySchema = mongoose_1.SchemaFactory.createForClass(PriceHistory);
exports.PriceHistorySchema.index({ companyId: 1, itemId: 1, createdAt: -1, id: -1 });
exports.PriceHistorySchema.index({ companyId: 1, isCurrent: 1, itemId: 1 });
exports.PriceHistorySchema.index({ companyId: 1, createdAt: -1, id: -1 });
//# sourceMappingURL=price-history.schema.js.map