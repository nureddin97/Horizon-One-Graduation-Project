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
exports.FinancialRecordsService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const activity_log_service_1 = require("../activity-log/activity-log.service");
const company_constants_1 = require("../companies/company.constants");
const counters_service_1 = require("../counters/counters.service");
const currency_constants_1 = require("../currency/currency.constants");
const exchange_rates_service_1 = require("../exchange-rates/exchange-rates.service");
const accessibility_util_1 = require("../accessibility/accessibility.util");
const financial_record_schema_1 = require("./schemas/financial-record.schema");
let FinancialRecordsService = class FinancialRecordsService {
    financialRecordModel;
    countersService;
    exchangeRatesService;
    activityLogService;
    constructor(financialRecordModel, countersService, exchangeRatesService, activityLogService) {
        this.financialRecordModel = financialRecordModel;
        this.countersService = countersService;
        this.exchangeRatesService = exchangeRatesService;
        this.activityLogService = activityLogService;
    }
    async findAll(currentUser) {
        this.ensureCanView(currentUser);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const records = await this.financialRecordModel
            .find({ companyId })
            .sort({ recordDate: -1, id: -1 })
            .lean();
        return Promise.all(records.map((record) => this.enrichCurrentConversion(record)));
    }
    async createManual(currentUser, dto) {
        this.ensureCanManage(currentUser);
        const status = (dto.status ?? 'Draft');
        if (!['Draft', 'Confirmed'].includes(status)) {
            throw new common_1.BadRequestException('Manual records can be Draft or Confirmed.');
        }
        return this.createRecord(currentUser, {
            type: dto.type,
            category: dto.category,
            direction: this.getDirectionForType(dto.type, dto.adjustmentDirection),
            amount: dto.amount,
            currency: dto.currency,
            recordDate: dto.recordDate,
            title: dto.title,
            description: dto.description,
            paymentMethod: dto.paymentMethod,
            status,
            sourceType: 'Manual',
        });
    }
    async confirm(currentUser, id) {
        this.ensureCanManage(currentUser);
        const record = await this.getRecordOrThrow(currentUser, id);
        if (record.status === 'Cancelled') {
            throw new common_1.BadRequestException('Cancelled financial records cannot be confirmed.');
        }
        const updated = await this.financialRecordModel.findOneAndUpdate({ id, companyId: record.companyId ?? company_constants_1.DEFAULT_COMPANY_ID }, { $set: { status: 'Confirmed', updatedAt: new Date().toISOString() } }, { returnDocument: 'after', runValidators: true });
        if (!updated) {
            throw new common_1.NotFoundException('Financial record not found.');
        }
        await this.logRecord(updated, currentUser, 'financial.confirmed', 'Financial record confirmed');
        return updated;
    }
    async cancel(currentUser, id) {
        this.ensureCanManage(currentUser);
        const record = await this.getRecordOrThrow(currentUser, id);
        if (record.status === 'Cancelled') {
            return record;
        }
        const updated = await this.financialRecordModel.findOneAndUpdate({ id, companyId: record.companyId ?? company_constants_1.DEFAULT_COMPANY_ID }, { $set: { status: 'Cancelled', updatedAt: new Date().toISOString() } }, { returnDocument: 'after', runValidators: true });
        if (!updated) {
            throw new common_1.NotFoundException('Financial record not found.');
        }
        await this.logRecord(updated, currentUser, 'financial.cancelled', 'Financial record cancelled');
        return updated;
    }
    async summary(currentUser) {
        const records = await this.findAll(currentUser);
        const baseCurrency = await this.exchangeRatesService.getBaseCurrency(currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID);
        return this.buildSummary(records, baseCurrency);
    }
    async upsertFromOrder(order, actor) {
        void order;
        void actor;
    }
    async getSourceRecords(currentUser, sourceType, sourceId) {
        this.ensureCanView(currentUser);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        return this.getSourceRecordsForCompany(companyId, sourceType, sourceId);
    }
    async getSourceRecordsForCompany(companyId, sourceType, sourceId) {
        const records = await this.financialRecordModel
            .find({ companyId, sourceType, sourceId })
            .sort({ recordDate: -1, id: -1 })
            .lean();
        return Promise.all(records.map((record) => this.enrichCurrentConversion(record)));
    }
    async createPurchaseOrderPayment(purchaseOrder, actor, input) {
        this.ensureCanManage(actor);
        const record = await this.createRecord(actor, {
            sourceType: 'Purchase Order',
            sourceId: purchaseOrder.id,
            sourceNumber: purchaseOrder.purchaseOrderNumber,
            type: 'Purchase',
            category: 'Purchase order payment',
            direction: 'Money Out',
            amount: input.amount,
            currency: input.currency ?? purchaseOrder.currency ?? undefined,
            recordDate: input.paymentDate ?? undefined,
            title: `Payment for ${purchaseOrder.purchaseOrderNumber}`,
            description: input.note ?? '',
            paymentMethod: input.paymentMethod ?? '',
            supplierId: purchaseOrder.supplierId,
            supplierName: purchaseOrder.supplierName,
            status: 'Confirmed',
        });
        await this.logRecord(record, actor, 'financial.paymentRecorded', 'Purchase order payment recorded');
        return record;
    }
    async createOrderPayment(order, actor, input) {
        this.ensureCanManage(actor);
        const record = await this.createRecord(actor, {
            sourceType: 'Order',
            sourceId: order.id,
            sourceNumber: order.orderNumber,
            type: 'Income',
            category: 'Order payment',
            direction: 'Money In',
            amount: input.amount,
            currency: input.currency ?? order.currency ?? undefined,
            recordDate: input.paymentDate ?? undefined,
            title: `Payment for ${order.orderNumber}`,
            description: input.note ?? '',
            paymentMethod: input.paymentMethod ?? '',
            customerId: order.customerId,
            customerName: order.customerName,
            status: 'Confirmed',
        });
        await this.logRecord(record, actor, 'financial.orderPaymentRecorded', 'Order payment recorded');
        return record;
    }
    async createReturnRefundPayment(customerReturn, actor, input) {
        this.ensureCanManage(actor);
        const record = await this.createRecord(actor, {
            sourceType: 'Return',
            sourceId: customerReturn.id,
            sourceNumber: customerReturn.returnNumber,
            type: 'Refund',
            category: 'Customer refund payment',
            direction: 'Money Out',
            amount: input.amount,
            currency: input.currency ?? customerReturn.refundCurrency ?? undefined,
            recordDate: input.refundDate ?? undefined,
            title: `Refund payment for ${customerReturn.returnNumber}`,
            description: input.note ?? '',
            paymentMethod: input.paymentMethod ?? '',
            customerId: customerReturn.customerId,
            customerName: customerReturn.customerName,
            status: 'Confirmed',
        });
        await this.logRecord(record, actor, 'financial.refundPaymentRecorded', 'Refund payment recorded');
        return record;
    }
    async upsertFromReturn(customerReturn, actor) {
        if (customerReturn.refundStatus !== 'Refunded' || customerReturn.refundAmount <= 0) {
            await this.cancelSourceRecord(actor, customerReturn.companyId ?? company_constants_1.DEFAULT_COMPANY_ID, 'Return', customerReturn.id);
            return;
        }
        await this.upsertSourceRecord({
            sourceType: 'Return',
            sourceId: customerReturn.id,
            sourceNumber: customerReturn.returnNumber,
            type: 'Refund',
            category: 'Customer refund',
            amount: customerReturn.refundAmount,
            currency: customerReturn.refundCurrency,
            recordDate: customerReturn.completedAt ?? customerReturn.createdAt,
            title: `Refund for ${customerReturn.returnNumber}`,
            customerId: customerReturn.customerId,
            customerName: customerReturn.customerName,
            actor,
        });
    }
    async upsertSourceRecord(input) {
        const companyId = input.actor.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const conversion = await this.exchangeRatesService.convertToBase(companyId, input.amount, input.currency, input.recordDate);
        const existing = await this.financialRecordModel
            .findOne({ companyId, sourceType: input.sourceType, sourceId: input.sourceId })
            .lean();
        const now = new Date().toISOString();
        const payload = {
            type: input.type,
            category: input.category,
            direction: this.getDirectionForType(input.type),
            amount: (0, currency_constants_1.roundMoney)(input.amount),
            currency: conversion.currency,
            baseCurrencyAmount: conversion.baseCurrencyAmount,
            baseCurrency: conversion.baseCurrency,
            exchangeRateUsed: conversion.exchangeRateUsed,
            exchangeRateDate: input.recordDate ?? now.slice(0, 10),
            missingExchangeRateMessage: conversion.rateMissing
                ? `Missing exchange rate: ${conversion.currency} to ${conversion.baseCurrency}`
                : null,
            recordDate: input.recordDate || now.slice(0, 10),
            title: input.title,
            description: input.description ?? '',
            status: 'Confirmed',
            sourceType: input.sourceType,
            sourceId: input.sourceId,
            sourceNumber: input.sourceNumber,
            customerId: input.customerId ?? null,
            customerName: input.customerName ?? null,
            supplierId: input.supplierId ?? null,
            supplierName: input.supplierName ?? null,
            updatedAt: now,
        };
        if (existing) {
            const updated = await this.financialRecordModel.findOneAndUpdate({ id: existing.id, companyId }, { $set: payload }, { returnDocument: 'after', runValidators: true });
            return updated;
        }
        const created = await this.createRecord(input.actor, {
            ...payload,
            paymentMethod: '',
            createdByUserId: input.actor.id,
            createdByName: input.actor.name,
        });
        await this.logRecord(created, input.actor, 'financial.autoCreated', 'Automatic financial record created');
        return created;
    }
    async cancelSourceRecord(actor, companyId, sourceType, sourceId) {
        const existing = await this.financialRecordModel.findOne({
            companyId,
            sourceType,
            sourceId,
            status: { $ne: 'Cancelled' },
        });
        if (!existing) {
            return;
        }
        existing.status = 'Cancelled';
        existing.updatedAt = new Date().toISOString();
        await existing.save();
        await this.logRecord(existing, actor, 'financial.cancelled', 'Financial record cancelled');
    }
    async createRecord(currentUser, input) {
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const amount = (0, currency_constants_1.roundMoney)(input.amount);
        this.validateRecordInput(input);
        if (!Number.isFinite(amount) || amount <= 0) {
            throw new common_1.BadRequestException('Amount must be greater than 0.');
        }
        const currency = (0, currency_constants_1.normalizeCurrency)(input.currency, currency_constants_1.DEFAULT_CURRENCY);
        const recordDate = input.recordDate || new Date().toISOString().slice(0, 10);
        const conversion = await this.exchangeRatesService.convertToBase(companyId, amount, currency, recordDate);
        const lastRecord = await this.financialRecordModel
            .findOne()
            .sort({ id: -1 })
            .lean();
        const nextId = await this.countersService.next('financialRecords', lastRecord?.id ?? 0);
        const now = new Date().toISOString();
        const record = await this.financialRecordModel.create({
            id: nextId,
            companyId,
            recordNumber: this.generateRecordNumber(nextId),
            type: input.type,
            category: input.category.trim() || input.type,
            direction: this.getDirectionForType(input.type, input.direction),
            amount,
            currency: conversion.currency,
            baseCurrencyAmount: conversion.baseCurrencyAmount,
            baseCurrency: conversion.baseCurrency,
            exchangeRateUsed: conversion.exchangeRateUsed,
            exchangeRateDate: recordDate,
            missingExchangeRateMessage: conversion.rateMissing
                ? `Missing exchange rate: ${conversion.currency} to ${conversion.baseCurrency}`
                : null,
            recordDate,
            title: input.title.trim(),
            description: input.description?.trim() ?? '',
            paymentMethod: input.paymentMethod?.trim() ?? '',
            status: input.status ?? 'Draft',
            sourceType: input.sourceType ?? 'Manual',
            sourceId: input.sourceId ?? null,
            sourceNumber: input.sourceNumber ?? null,
            customerId: input.customerId ?? null,
            customerName: input.customerName ?? null,
            supplierId: input.supplierId ?? null,
            supplierName: input.supplierName ?? null,
            createdByUserId: currentUser.id,
            createdByName: currentUser.name,
            createdAt: now,
            updatedAt: now,
        });
        await this.logRecord(record, currentUser, 'financial.created', 'Financial record created');
        return record;
    }
    buildSummary(records, baseCurrency) {
        const confirmed = records.filter((record) => record.status === 'Confirmed');
        const income = confirmed.filter((record) => record.direction === 'Money In');
        const expenses = confirmed.filter((record) => record.direction === 'Money Out');
        const activeRecords = records.filter((record) => record.status !== 'Cancelled');
        return {
            totalIncome: this.groupConvertedTotals(income, 1, baseCurrency),
            totalExpenses: this.groupConvertedTotals(expenses, 1, baseCurrency),
            netBalance: this.groupConvertedTotals(confirmed, 0, baseCurrency),
            missingExchangeRates: activeRecords
                .filter((record) => record.missingExchangeRateMessage)
                .map((record) => ({
                recordNumber: record.recordNumber,
                message: record.missingExchangeRateMessage,
            })),
        };
    }
    groupConvertedTotals(records, fixedSign, fallbackBaseCurrency) {
        const totals = new Map();
        const baseTotals = new Map();
        const missingByCurrency = new Map();
        let baseCurrency = fallbackBaseCurrency;
        for (const record of records) {
            baseCurrency = record.baseCurrency ?? baseCurrency;
            const sign = fixedSign === 1 ? 1 : record.direction === 'Money In' ? 1 : -1;
            if (record.missingExchangeRateMessage) {
                missingByCurrency.set(record.currency, record.missingExchangeRateMessage);
            }
            if (record.baseCurrencyAmount != null) {
                baseTotals.set(record.currency, (0, currency_constants_1.roundMoney)((baseTotals.get(record.currency) ?? 0) +
                    sign * Number(record.baseCurrencyAmount)));
            }
            totals.set(record.currency, (0, currency_constants_1.roundMoney)((totals.get(record.currency) ?? 0) + sign * record.amount));
        }
        const breakdown = Array.from(totals, ([currency, amount]) => {
            const missingExchangeRateMessage = missingByCurrency.get(currency) ?? null;
            const baseCurrencyAmount = missingExchangeRateMessage ? null : (baseTotals.get(currency) ?? 0);
            return {
                currency,
                amount,
                baseCurrencyAmount,
                missingExchangeRateMessage,
            };
        });
        const missingExchangeRates = breakdown
            .filter((item) => item.missingExchangeRateMessage)
            .map((item) => ({
            currency: item.currency,
            message: item.missingExchangeRateMessage,
        }));
        const canCalculate = missingExchangeRates.length === 0;
        return {
            baseCurrency,
            baseTotal: canCalculate
                ? (0, currency_constants_1.roundMoney)(breakdown.reduce((sum, item) => sum + Number(item.baseCurrencyAmount ?? 0), 0))
                : null,
            canCalculate,
            breakdown,
            missingExchangeRates,
        };
    }
    async enrichCurrentConversion(record) {
        const companyId = record.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const conversion = await this.exchangeRatesService.convertToBase(companyId, record.amount, record.currency, record.recordDate);
        return {
            ...record,
            direction: this.getDirectionForType(record.type, record.direction),
            currency: conversion.currency,
            baseCurrencyAmount: conversion.baseCurrencyAmount,
            baseCurrency: conversion.baseCurrency,
            exchangeRateUsed: conversion.exchangeRateUsed,
            exchangeRateDate: record.recordDate,
            missingExchangeRateMessage: conversion.rateMissing
                ? `Missing exchange rate: ${conversion.currency} to ${conversion.baseCurrency}`
                : null,
        };
    }
    validateRecordInput(input) {
        if (!input.title?.trim()) {
            throw new common_1.BadRequestException('Title is required.');
        }
        if (!input.category?.trim()) {
            throw new common_1.BadRequestException('Category is required.');
        }
        if (!input.type) {
            throw new common_1.BadRequestException('Type is required.');
        }
        if (!input.currency) {
            throw new common_1.BadRequestException('Currency is required.');
        }
        if (!input.recordDate) {
            throw new common_1.BadRequestException('Date is required.');
        }
    }
    getDirectionForType(type, adjustmentDirection) {
        if (type === 'Income') {
            return 'Money In';
        }
        if (['Expense', 'Purchase', 'Refund'].includes(type)) {
            return 'Money Out';
        }
        return adjustmentDirection === 'Money Out' ? 'Money Out' : 'Money In';
    }
    async getRecordOrThrow(currentUser, id) {
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const record = await this.financialRecordModel.findOne({ id, companyId }).lean();
        if (!record) {
            throw new common_1.NotFoundException('Financial record not found.');
        }
        return record;
    }
    async logRecord(record, actor, actionType, title) {
        await this.activityLogService.createActivity({
            actorUserId: actor.id,
            actorName: actor.name,
            actionType,
            title,
            message: `${record.recordNumber}: ${record.title}`,
            entityType: 'financialRecord',
            entityId: record.id,
            companyId: record.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            metadata: {
                entityLabel: record.recordNumber,
                status: record.status,
                amount: record.amount,
                currency: record.currency,
            },
        });
    }
    ensureCanView(currentUser) {
        (0, accessibility_util_1.assertCanViewModule)(currentUser, 'financialRecords');
        if (!['Admin', 'Manager'].includes(currentUser.role)) {
            throw new common_1.ForbiddenException('You cannot view financial records.');
        }
    }
    ensureCanManage(currentUser) {
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'financialRecords');
        if (!['Admin', 'Manager'].includes(currentUser.role)) {
            throw new common_1.ForbiddenException('You cannot manage financial records.');
        }
    }
    generateRecordNumber(id) {
        return `FIN-${String(id).padStart(4, '0')}`;
    }
};
exports.FinancialRecordsService = FinancialRecordsService;
exports.FinancialRecordsService = FinancialRecordsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(financial_record_schema_1.FinancialRecord.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        counters_service_1.CountersService,
        exchange_rates_service_1.ExchangeRatesService,
        activity_log_service_1.ActivityLogService])
], FinancialRecordsService);
//# sourceMappingURL=financial-records.service.js.map