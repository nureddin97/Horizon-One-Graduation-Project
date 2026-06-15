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
exports.ExchangeRateSchema = exports.ExchangeRate = void 0;
const mongoose_1 = require("@nestjs/mongoose");
const company_constants_1 = require("../../companies/company.constants");
const currency_constants_1 = require("../../currency/currency.constants");
let ExchangeRate = class ExchangeRate {
    id;
    companyId;
    fromCurrency;
    toCurrency;
    rate;
    effectiveDate;
    source;
    createdAt;
    createdByUserId;
};
exports.ExchangeRate = ExchangeRate;
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], ExchangeRate.prototype, "id", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: company_constants_1.DEFAULT_COMPANY_ID }),
    __metadata("design:type", Number)
], ExchangeRate.prototype, "companyId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, enum: currency_constants_1.SUPPORTED_CURRENCIES, default: currency_constants_1.DEFAULT_CURRENCY }),
    __metadata("design:type", String)
], ExchangeRate.prototype, "fromCurrency", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, enum: currency_constants_1.SUPPORTED_CURRENCIES, default: currency_constants_1.DEFAULT_CURRENCY }),
    __metadata("design:type", String)
], ExchangeRate.prototype, "toCurrency", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, type: Number }),
    __metadata("design:type", Number)
], ExchangeRate.prototype, "rate", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], ExchangeRate.prototype, "effectiveDate", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: 'Manual' }),
    __metadata("design:type", String)
], ExchangeRate.prototype, "source", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], ExchangeRate.prototype, "createdAt", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, type: Number }),
    __metadata("design:type", Number)
], ExchangeRate.prototype, "createdByUserId", void 0);
exports.ExchangeRate = ExchangeRate = __decorate([
    (0, mongoose_1.Schema)({ versionKey: false })
], ExchangeRate);
exports.ExchangeRateSchema = mongoose_1.SchemaFactory.createForClass(ExchangeRate);
exports.ExchangeRateSchema.index({
    companyId: 1,
    fromCurrency: 1,
    toCurrency: 1,
    effectiveDate: -1,
});
exports.ExchangeRateSchema.index({ companyId: 1, id: 1 }, { unique: true });
//# sourceMappingURL=exchange-rate.schema.js.map