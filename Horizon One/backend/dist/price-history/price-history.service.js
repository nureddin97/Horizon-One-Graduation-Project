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
exports.PriceHistoryService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const company_constants_1 = require("../companies/company.constants");
const counters_service_1 = require("../counters/counters.service");
const currency_constants_1 = require("../currency/currency.constants");
const price_history_schema_1 = require("./schemas/price-history.schema");
let PriceHistoryService = class PriceHistoryService {
    priceHistoryModel;
    countersService;
    constructor(priceHistoryModel, countersService) {
        this.priceHistoryModel = priceHistoryModel;
        this.countersService = countersService;
    }
    getPriceTypeForItem(itemType) {
        return itemType === 'Material' ? 'Purchase Price' : 'Selling Price';
    }
    async ensureInitialPriceHistoryForItems(items, fallbackUserId = 1, fallbackUserName = 'System') {
        for (const item of items) {
            const companyId = item.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
            const existingCount = await this.priceHistoryModel.countDocuments({
                companyId,
                itemId: item.itemId,
            });
            if (existingCount > 0) {
                continue;
            }
            await this.createCurrentPriceRecord({
                ...item,
                companyId,
                reason: 'Initial price',
                createdByUserId: fallbackUserId,
                createdByName: fallbackUserName,
            });
        }
    }
    async recordItemPriceChange(input) {
        const companyId = input.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        await this.priceHistoryModel.updateMany({
            companyId,
            itemId: input.itemId,
            isCurrent: true,
        }, {
            $set: {
                isCurrent: false,
                effectiveTo: input.effectiveFrom ?? new Date().toISOString(),
            },
        });
        return this.createCurrentPriceRecord({ ...input, companyId });
    }
    async findForItem(itemId, companyId = company_constants_1.DEFAULT_COMPANY_ID, limit = 25) {
        return this.priceHistoryModel
            .find({ companyId, itemId })
            .sort({ effectiveFrom: -1, id: -1 })
            .limit(this.normalizeLimit(limit))
            .lean();
    }
    async findRecent(companyId = company_constants_1.DEFAULT_COMPANY_ID, since, limit = 8) {
        return this.priceHistoryModel
            .find({
            companyId,
            ...(since ? { createdAt: { $gte: since } } : {}),
        })
            .sort({ createdAt: -1, id: -1 })
            .limit(this.normalizeLimit(limit))
            .lean();
    }
    async createCurrentPriceRecord(input) {
        const now = new Date().toISOString();
        const lastPriceHistory = await this.priceHistoryModel
            .findOne()
            .sort({ id: -1 })
            .lean();
        const nextId = await this.countersService.next('priceHistories', lastPriceHistory?.id ?? 0);
        const effectiveFrom = input.effectiveFrom ?? now;
        const priceHistory = new this.priceHistoryModel({
            id: nextId,
            companyId: input.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            itemId: input.itemId,
            itemName: input.itemName,
            itemType: input.itemType,
            priceType: this.getPriceTypeForItem(input.itemType),
            price: Number(input.price ?? 0),
            currency: (0, currency_constants_1.normalizeCurrency)(input.currency, currency_constants_1.DEFAULT_CURRENCY),
            effectiveFrom,
            effectiveTo: null,
            isCurrent: true,
            reason: input.reason?.trim() ?? '',
            createdByUserId: input.createdByUserId,
            createdByName: input.createdByName ?? '',
            createdAt: now,
        });
        return priceHistory.save();
    }
    normalizeLimit(limit) {
        const normalizedLimit = Number(limit);
        if (!Number.isInteger(normalizedLimit)) {
            return 25;
        }
        return Math.min(Math.max(normalizedLimit, 1), 100);
    }
};
exports.PriceHistoryService = PriceHistoryService;
exports.PriceHistoryService = PriceHistoryService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(price_history_schema_1.PriceHistory.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        counters_service_1.CountersService])
], PriceHistoryService);
//# sourceMappingURL=price-history.service.js.map