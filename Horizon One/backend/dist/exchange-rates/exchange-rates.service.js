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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ExchangeRatesService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const company_constants_1 = require("../companies/company.constants");
const company_schema_1 = require("../companies/schemas/company.schema");
const counters_service_1 = require("../counters/counters.service");
const currency_constants_1 = require("../currency/currency.constants");
const exchange_rate_schema_1 = require("./schemas/exchange-rate.schema");
let ExchangeRatesService = class ExchangeRatesService {
    exchangeRateModel;
    companyModel;
    countersService;
    constructor(exchangeRateModel, companyModel, countersService) {
        this.exchangeRateModel = exchangeRateModel;
        this.companyModel = companyModel;
        this.countersService = countersService;
    }
    async onModuleInit() {
        await this.exchangeRateModel.updateMany({
            $or: [
                { companyId: { $exists: false } },
                { companyId: null },
                { companyId: { $lte: 0 } },
            ],
        }, { $set: { companyId: company_constants_1.DEFAULT_COMPANY_ID } });
    }
    async findAll(currentUser) {
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        return this.exchangeRateModel
            .find({ companyId })
            .sort({ effectiveDate: -1, id: -1 })
            .lean();
    }
    async create(currentUser, createDto) {
        this.ensureCanManageRates(currentUser);
        const fromCurrency = (0, currency_constants_1.normalizeCurrency)(createDto.fromCurrency);
        const toCurrency = (0, currency_constants_1.normalizeCurrency)(createDto.toCurrency);
        if (fromCurrency === toCurrency) {
            throw new common_1.BadRequestException('Choose two different currencies.');
        }
        const lastRate = await this.exchangeRateModel
            .findOne()
            .sort({ id: -1 })
            .lean();
        const nextId = await this.countersService.next('exchangeRates', lastRate?.id ?? 0);
        const now = new Date().toISOString();
        const exchangeRate = new this.exchangeRateModel({
            id: nextId,
            companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            fromCurrency,
            toCurrency,
            rate: (0, currency_constants_1.roundMoney)(Number(createDto.rate)),
            effectiveDate: createDto.effectiveDate,
            source: createDto.source?.trim() || 'Manual',
            createdAt: now,
            createdByUserId: currentUser.id,
        });
        return exchangeRate.save();
    }
    async remove(currentUser, id) {
        this.ensureCanManageRates(currentUser);
        const deletedRate = await this.exchangeRateModel.findOneAndDelete({
            id,
            companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
        });
        if (!deletedRate) {
            throw new common_1.NotFoundException('Exchange rate not found.');
        }
        return { message: 'Exchange rate deleted.' };
    }
    async getBaseCurrency(companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        const company = await this.companyModel.findOne({ id: companyId }).lean();
        return (0, currency_constants_1.normalizeCurrency)(company?.baseCurrency, currency_constants_1.DEFAULT_CURRENCY);
    }
    async convertToBase(companyId, amount, currency, effectiveDate) {
        const baseCurrency = await this.getBaseCurrency(companyId);
        const normalizedCurrency = (0, currency_constants_1.normalizeCurrency)(currency, baseCurrency);
        const normalizedAmount = (0, currency_constants_1.roundMoney)(Number(amount ?? 0));
        if (normalizedCurrency === baseCurrency) {
            return {
                currency: normalizedCurrency,
                baseCurrency,
                amount: normalizedAmount,
                baseCurrencyAmount: normalizedAmount,
                exchangeRateUsed: 1,
                rateMissing: false,
            };
        }
        const rate = await this.findRateForDate(companyId, normalizedCurrency, baseCurrency, effectiveDate);
        if (!rate) {
            return {
                currency: normalizedCurrency,
                baseCurrency,
                amount: normalizedAmount,
                baseCurrencyAmount: null,
                exchangeRateUsed: null,
                rateMissing: true,
            };
        }
        return {
            currency: normalizedCurrency,
            baseCurrency,
            amount: normalizedAmount,
            baseCurrencyAmount: (0, currency_constants_1.roundMoney)(normalizedAmount * rate.rate),
            exchangeRateUsed: rate.rate,
            rateMissing: false,
        };
    }
    async convertAmount(companyId, amount, fromCurrency, toCurrency, effectiveDate) {
        const normalizedFromCurrency = (0, currency_constants_1.normalizeCurrency)(fromCurrency);
        const normalizedToCurrency = (0, currency_constants_1.normalizeCurrency)(toCurrency);
        const normalizedAmount = (0, currency_constants_1.roundMoney)(Number(amount ?? 0));
        if (normalizedFromCurrency === normalizedToCurrency) {
            return {
                fromCurrency: normalizedFromCurrency,
                toCurrency: normalizedToCurrency,
                originalAmount: normalizedAmount,
                convertedAmount: normalizedAmount,
                exchangeRateUsed: 1,
                effectiveDateUsed: effectiveDate || null,
                rateMissing: false,
            };
        }
        const rate = await this.findRateForDate(companyId, normalizedFromCurrency, normalizedToCurrency, effectiveDate);
        if (!rate) {
            return {
                fromCurrency: normalizedFromCurrency,
                toCurrency: normalizedToCurrency,
                originalAmount: normalizedAmount,
                convertedAmount: null,
                exchangeRateUsed: null,
                effectiveDateUsed: null,
                rateMissing: true,
            };
        }
        return {
            fromCurrency: normalizedFromCurrency,
            toCurrency: normalizedToCurrency,
            originalAmount: normalizedAmount,
            convertedAmount: (0, currency_constants_1.roundMoney)(normalizedAmount * rate.rate),
            exchangeRateUsed: rate.rate,
            effectiveDateUsed: rate.effectiveDate,
            rateMissing: false,
        };
    }
    async findRateForDate(companyId, fromCurrency, toCurrency, effectiveDate) {
        const date = effectiveDate || new Date().toISOString().slice(0, 10);
        return this.exchangeRateModel
            .findOne({
            companyId,
            fromCurrency,
            toCurrency,
            effectiveDate: { $lte: date },
        })
            .sort({ effectiveDate: -1, id: -1 })
            .lean();
    }
    ensureCanManageRates(currentUser) {
        if (!['Admin', 'Manager'].includes(currentUser.role)) {
            throw new common_1.ForbiddenException('You do not have permission to manage exchange rates.');
        }
    }
};
exports.ExchangeRatesService = ExchangeRatesService;
exports.ExchangeRatesService = ExchangeRatesService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(exchange_rate_schema_1.ExchangeRate.name)),
    __param(1, (0, mongoose_1.InjectModel)(company_schema_1.Company.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        mongoose_2.Model,
        counters_service_1.CountersService])
], ExchangeRatesService);
//# sourceMappingURL=exchange-rates.service.js.map