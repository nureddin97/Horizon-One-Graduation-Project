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
exports.QuotationsService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const activity_log_service_1 = require("../activity-log/activity-log.service");
const company_constants_1 = require("../companies/company.constants");
const currency_constants_1 = require("../currency/currency.constants");
const exchange_rates_service_1 = require("../exchange-rates/exchange-rates.service");
const notifications_service_1 = require("../notifications/notifications.service");
const order_schema_1 = require("../orders/schemas/order.schema");
const product_schema_1 = require("../products/schemas/product.schema");
const customer_schema_1 = require("../customers/schemas/customer.schema");
const counters_service_1 = require("../counters/counters.service");
const user_schema_1 = require("../users/schemas/user.schema");
const item_unit_utils_1 = require("../items/item-unit.utils");
const quotation_schema_1 = require("./schemas/quotation.schema");
const accessibility_util_1 = require("../accessibility/accessibility.util");
let QuotationsService = class QuotationsService {
    quotationModel;
    customerModel;
    productModel;
    orderModel;
    userModel;
    countersService;
    exchangeRatesService;
    activityLogService;
    notificationsService;
    constructor(quotationModel, customerModel, productModel, orderModel, userModel, countersService, exchangeRatesService, activityLogService, notificationsService) {
        this.quotationModel = quotationModel;
        this.customerModel = customerModel;
        this.productModel = productModel;
        this.orderModel = orderModel;
        this.userModel = userModel;
        this.countersService = countersService;
        this.exchangeRatesService = exchangeRatesService;
        this.activityLogService = activityLogService;
        this.notificationsService = notificationsService;
    }
    async findAll(currentUser) {
        (0, accessibility_util_1.assertCanViewModule)(currentUser, 'quotations');
        this.ensureCanView(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        return this.quotationModel
            .find({ companyId })
            .sort({ createdAt: -1, id: -1 })
            .lean();
    }
    async create(currentUser, dto) {
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'quotations');
        this.ensureCanManage(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const now = new Date().toISOString();
        const lastQuotation = await this.quotationModel
            .findOne()
            .sort({ id: -1 })
            .lean();
        const nextId = await this.countersService.next('quotations', lastQuotation?.id ?? 0);
        const quotationNumber = this.generateQuotationNumber(nextId);
        const quotationData = await this.buildQuotationData(dto, companyId);
        const quotation = await this.quotationModel.create({
            id: nextId,
            companyId,
            quotationNumber,
            status: 'Draft',
            createdByUserId: currentUser.id,
            createdByName: currentUser.name,
            createdAt: now,
            updatedAt: now,
            ...quotationData,
        });
        await this.logQuotation(quotation, currentUser, 'quotation.created', 'Quotation created', `${quotation.quotationNumber} was created for ${quotation.customerName}.`);
        return quotation;
    }
    async update(id, currentUser, dto) {
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'quotations');
        this.ensureCanManage(currentUser.role);
        const quotation = await this.getQuotationOrThrow(id, currentUser);
        if (quotation.status !== 'Draft') {
            throw new common_1.BadRequestException('Only draft quotations can be edited. Revise this quotation before changing details.');
        }
        const quotationData = await this.buildQuotationData(dto, quotation.companyId ?? company_constants_1.DEFAULT_COMPANY_ID);
        const updated = await this.quotationModel.findOneAndUpdate({ id, companyId: quotation.companyId ?? company_constants_1.DEFAULT_COMPANY_ID }, {
            $set: {
                ...quotationData,
                updatedAt: new Date().toISOString(),
            },
        }, { returnDocument: 'after', runValidators: true });
        if (!updated) {
            throw new common_1.NotFoundException('Quotation not found.');
        }
        await this.logQuotation(updated, currentUser, 'quotation.updated', 'Quotation updated', `${updated.quotationNumber} was updated.`);
        return updated;
    }
    async send(id, currentUser, dto) {
        const quotation = await this.transitionQuotation(id, currentUser, 'Sent', {
            sentAt: new Date().toISOString(),
            notes: this.mergeNote(dto.note),
        }, 'quotation.sent', 'Quotation sent', 'Draft');
        await this.notifyManagersAndAdmins(currentUser, quotation, {
            title: 'Quotation sent',
            message: `${quotation.quotationNumber} was marked as sent.`,
            type: 'quotation.sent',
        });
        return quotation;
    }
    async accept(id, currentUser, dto) {
        const quotation = await this.transitionQuotation(id, currentUser, 'Accepted', {
            acceptedAt: new Date().toISOString(),
            notes: this.mergeNote(dto.note),
        }, 'quotation.accepted', 'Quotation accepted', 'Sent');
        await this.notifyCreator(currentUser, quotation, {
            title: 'Quotation accepted',
            message: `${quotation.quotationNumber} was accepted.`,
            type: 'quotation.accepted',
        });
        return quotation;
    }
    async reject(id, currentUser, dto) {
        const reason = dto.reason.trim();
        if (!reason) {
            throw new common_1.BadRequestException('Rejection reason is required.');
        }
        const quotation = await this.transitionQuotation(id, currentUser, 'Rejected', {
            rejectedAt: new Date().toISOString(),
            rejectionReason: reason,
        }, 'quotation.rejected', 'Quotation rejected', 'Sent', reason);
        await this.notifyCreator(currentUser, quotation, {
            title: 'Quotation rejected',
            message: `${quotation.quotationNumber} was rejected. Reason: ${reason}`,
            type: 'quotation.rejected',
        });
        return quotation;
    }
    async cancel(id, currentUser, dto) {
        const quotation = await this.getQuotationOrThrow(id, currentUser);
        if (['Converted', 'Cancelled'].includes(quotation.status)) {
            throw new common_1.BadRequestException('This quotation is already closed.');
        }
        return this.transitionQuotation(id, currentUser, 'Cancelled', { notes: this.mergeNote(dto.note) }, 'quotation.cancelled', 'Quotation cancelled', quotation.status, dto.note);
    }
    async convertToOrder(id, currentUser) {
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'quotations');
        this.ensureCanManage(currentUser.role);
        const quotation = await this.getQuotationOrThrow(id, currentUser);
        const companyId = quotation.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        if (quotation.status !== 'Accepted') {
            throw new common_1.BadRequestException('Only accepted quotations can be converted to orders.');
        }
        if (quotation.convertedOrderId) {
            throw new common_1.BadRequestException('This quotation was already converted.');
        }
        if (quotation.lineItems.length === 0) {
            throw new common_1.BadRequestException('Add at least one item before converting.');
        }
        const lastOrder = await this.orderModel.findOne().sort({ id: -1 }).lean();
        const nextOrderId = await this.countersService.next('orders', lastOrder?.id ?? 0);
        const orderNumber = this.generateOrderNumber(nextOrderId);
        const order = await this.orderModel.create({
            id: nextOrderId,
            companyId,
            orderNumber,
            customerId: quotation.customerId,
            customerName: quotation.customerName,
            orderDate: new Date().toISOString().slice(0, 10),
            status: 'Pending',
            fulfillmentLocationId: null,
            createdByUserId: currentUser.id,
            totalAmount: quotation.totalAmount,
            currency: (0, currency_constants_1.normalizeCurrency)(quotation.currency, currency_constants_1.DEFAULT_CURRENCY),
            baseCurrency: (0, currency_constants_1.normalizeCurrency)(quotation.baseCurrency, currency_constants_1.DEFAULT_CURRENCY),
            baseCurrencyAmount: quotation.baseCurrencyTotal ?? null,
            exchangeRateUsed: quotation.exchangeRateUsed ?? null,
            exchangeRateMissing: quotation.missingExchangeRate ?? false,
            linkedQuotationId: quotation.id,
            linkedQuotationNumber: quotation.quotationNumber,
            items: quotation.lineItems.map((lineItem) => ({
                productId: lineItem.itemId,
                productName: lineItem.itemName,
                sku: lineItem.sku,
                productUnit: (0, item_unit_utils_1.normalizeItemUnit)(lineItem.unit),
                quantity: lineItem.quantity,
                unitPrice: lineItem.unitPrice,
                lineTotal: lineItem.lineTotal,
                currency: (0, currency_constants_1.normalizeCurrency)(lineItem.currency, quotation.currency),
                baseCurrencyAmount: quotation.exchangeRateUsed == null
                    ? null
                    : (0, currency_constants_1.roundMoney)(lineItem.lineTotal * quotation.exchangeRateUsed),
                exchangeRateUsed: quotation.exchangeRateUsed ?? null,
                originalUnitPrice: lineItem.originalUnitPrice ?? null,
                originalCurrency: lineItem.originalCurrency ?? null,
            })),
        });
        const updatedQuotation = await this.quotationModel.findOneAndUpdate({ id: quotation.id, companyId }, {
            $set: {
                status: 'Converted',
                convertedOrderId: order.id,
                convertedOrderNumber: order.orderNumber,
                updatedAt: new Date().toISOString(),
            },
        }, { returnDocument: 'after', runValidators: true });
        if (!updatedQuotation) {
            throw new common_1.NotFoundException('Quotation not found.');
        }
        await this.logQuotation(updatedQuotation, currentUser, 'quotation.converted', 'Quotation converted to order', `${updatedQuotation.quotationNumber} was converted to ${order.orderNumber}.`);
        await this.activityLogService.createActivity({
            actorUserId: currentUser.id,
            actorName: currentUser.name,
            actionType: 'order.createdFromQuotation',
            title: 'Order created from quotation',
            message: `${order.orderNumber} was created from ${updatedQuotation.quotationNumber}.`,
            entityType: 'order',
            entityId: order.id,
            relatedOrderId: order.id,
            metadata: {
                entityLabel: order.orderNumber,
                quotationNumber: updatedQuotation.quotationNumber,
            },
            companyId,
        });
        await this.notifyManagersAndAdmins(currentUser, updatedQuotation, {
            title: 'Quotation converted',
            message: `${updatedQuotation.quotationNumber} was converted to ${order.orderNumber}.`,
            type: 'quotation.converted',
        });
        return { quotation: updatedQuotation, order };
    }
    async buildQuotationData(dto, companyId) {
        const customer = await this.customerModel
            .findOne({ id: dto.customerId, companyId })
            .lean();
        if (!customer) {
            throw new common_1.NotFoundException('Customer not found.');
        }
        if (customer.status !== 'Active') {
            throw new common_1.BadRequestException('Only active customers can be selected.');
        }
        const currency = (0, currency_constants_1.normalizeCurrency)(dto.currency, currency_constants_1.DEFAULT_CURRENCY);
        const itemIds = dto.lineItems.map((lineItem) => lineItem.itemId);
        const products = await this.productModel
            .find({ companyId, id: { $in: itemIds }, itemType: 'Product' })
            .lean();
        const productById = new Map(products.map((product) => [product.id, product]));
        const lineItems = [];
        for (const lineItem of dto.lineItems) {
            const product = productById.get(lineItem.itemId);
            if (!product) {
                throw new common_1.NotFoundException(`Product with ID ${lineItem.itemId} was not found.`);
            }
            if (product.status !== 'Active') {
                throw new common_1.BadRequestException(`${product.name} is not active.`);
            }
            const quantity = (0, item_unit_utils_1.roundQuantityForUnit)(lineItem.quantity, product.unit);
            if (!(0, item_unit_utils_1.isValidQuantityForUnit)(quantity, product.unit)) {
                throw new common_1.BadRequestException((0, item_unit_utils_1.getQuantityValidationMessage)(product.unit));
            }
            const productCurrency = (0, currency_constants_1.normalizeCurrency)(product.priceCurrency, currency);
            const productPrice = (0, currency_constants_1.roundMoney)(Number(product.price ?? 0));
            let unitPrice = lineItem.unitPrice
                ? (0, currency_constants_1.roundMoney)(Number(lineItem.unitPrice))
                : 0;
            let originalUnitPrice = lineItem.originalUnitPrice ?? null;
            let originalCurrency = lineItem.originalCurrency ?? null;
            let priceSource = lineItem.priceSource?.trim() || 'Manual';
            if (unitPrice <= 0) {
                const conversion = await this.exchangeRatesService.convertAmount(companyId, productPrice, productCurrency, currency, dto.quotationDate);
                if (conversion.rateMissing || conversion.convertedAmount == null) {
                    throw new common_1.BadRequestException(`Exchange rate from ${productCurrency} to ${currency} is missing.`);
                }
                unitPrice = conversion.convertedAmount;
                originalUnitPrice =
                    productCurrency === currency ? null : conversion.originalAmount;
                originalCurrency = productCurrency === currency ? null : productCurrency;
                priceSource = productCurrency === currency ? 'Item price' : 'Converted';
            }
            if (unitPrice <= 0) {
                throw new common_1.BadRequestException('Unit price must be greater than 0.');
            }
            lineItems.push({
                itemId: product.id,
                itemName: product.name,
                itemType: 'Product',
                sku: product.sku,
                unit: (0, item_unit_utils_1.normalizeItemUnit)(product.unit),
                quantity,
                unitPrice,
                lineTotal: (0, currency_constants_1.roundMoney)(quantity * unitPrice),
                currency,
                originalUnitPrice,
                originalCurrency: originalCurrency
                    ? (0, currency_constants_1.normalizeCurrency)(originalCurrency, productCurrency)
                    : null,
                priceSource,
            });
        }
        const subtotal = (0, currency_constants_1.roundMoney)(lineItems.reduce((sum, lineItem) => sum + lineItem.lineTotal, 0));
        const discountAmount = (0, currency_constants_1.roundMoney)(Number(dto.discountAmount ?? 0));
        if (discountAmount > subtotal) {
            throw new common_1.BadRequestException('Discount cannot be greater than subtotal.');
        }
        const totalAmount = (0, currency_constants_1.roundMoney)(subtotal - discountAmount);
        const conversion = await this.exchangeRatesService.convertToBase(companyId, totalAmount, currency, dto.quotationDate);
        return {
            customerId: customer.id,
            customerName: customer.name,
            quotationDate: dto.quotationDate,
            validUntil: dto.validUntil || null,
            currency,
            subtotal,
            discountAmount,
            totalAmount,
            baseCurrency: conversion.baseCurrency,
            baseCurrencyTotal: conversion.baseCurrencyAmount,
            exchangeRateUsed: conversion.exchangeRateUsed,
            missingExchangeRate: conversion.rateMissing,
            missingExchangeRateMessage: conversion.rateMissing
                ? `Exchange rate from ${currency} to ${conversion.baseCurrency} is missing.`
                : null,
            notes: dto.notes?.trim() ?? '',
            terms: dto.terms?.trim() ?? '',
            lineItems,
        };
    }
    async transitionQuotation(id, currentUser, status, setFields, actionType, title, requiredCurrentStatus, note) {
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'quotations');
        this.ensureCanManage(currentUser.role);
        const quotation = await this.getQuotationOrThrow(id, currentUser);
        const companyId = quotation.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        if (quotation.status !== requiredCurrentStatus) {
            throw new common_1.BadRequestException(`${title} is only available when the quotation is ${requiredCurrentStatus}.`);
        }
        if (status === 'Sent') {
            this.ensureReadyToSend(quotation);
        }
        const updated = await this.quotationModel.findOneAndUpdate({ id, companyId }, {
            $set: {
                status,
                ...setFields,
                updatedAt: new Date().toISOString(),
            },
        }, { returnDocument: 'after', runValidators: true });
        if (!updated) {
            throw new common_1.NotFoundException('Quotation not found.');
        }
        await this.logQuotation(updated, currentUser, actionType, title, note?.trim()
            ? `${updated.quotationNumber}: ${note.trim()}`
            : `${updated.quotationNumber} is now ${status}.`);
        return updated;
    }
    ensureReadyToSend(quotation) {
        if (!quotation.customerId) {
            throw new common_1.BadRequestException('Customer is required.');
        }
        if (!quotation.lineItems || quotation.lineItems.length === 0) {
            throw new common_1.BadRequestException('Add at least one item before sending.');
        }
        for (const lineItem of quotation.lineItems) {
            if (lineItem.quantity <= 0 || lineItem.unitPrice <= 0) {
                throw new common_1.BadRequestException('Quotation items must have positive quantities and prices.');
            }
        }
    }
    async getQuotationOrThrow(id, currentUser) {
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const quotation = await this.quotationModel.findOne({ id, companyId }).lean();
        if (!quotation) {
            throw new common_1.NotFoundException('Quotation not found.');
        }
        return quotation;
    }
    async logQuotation(quotation, actor, actionType, title, message) {
        await this.activityLogService.createActivity({
            actorUserId: actor.id,
            actorName: actor.name,
            actionType,
            title,
            message,
            entityType: 'quotation',
            entityId: quotation.id,
            metadata: {
                entityLabel: quotation.quotationNumber,
                customerName: quotation.customerName,
                status: quotation.status,
            },
            companyId: quotation.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
        });
    }
    async notifyCreator(actor, quotation, input) {
        await this.notificationsService.createForRecipients([quotation.createdByUserId], {
            ...input,
            actorUserId: actor.id,
            relatedEntityType: 'quotation',
            relatedEntityId: quotation.id,
        });
    }
    async notifyManagersAndAdmins(actor, quotation, input) {
        const recipients = await this.userModel
            .find({
            companyId: quotation.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            role: { $in: ['Admin', 'Manager'] },
            status: 'Active',
            id: { $ne: actor.id },
        })
            .select({ id: 1 })
            .lean();
        await this.notificationsService.createForRecipients(recipients.map((user) => user.id), {
            ...input,
            actorUserId: actor.id,
            relatedEntityType: 'quotation',
            relatedEntityId: quotation.id,
        });
    }
    mergeNote(note) {
        return note?.trim() || undefined;
    }
    generateQuotationNumber(id) {
        return `QT-${String(id).padStart(4, '0')}`;
    }
    generateOrderNumber(id) {
        return `ORD-${String(id).padStart(3, '0')}`;
    }
    ensureCanView(role) {
        if (!['Admin', 'Manager', 'Sales', 'Worker'].includes(role)) {
            throw new common_1.UnauthorizedException('You cannot view quotations.');
        }
    }
    ensureCanManage(role) {
        if (!['Admin', 'Manager', 'Sales'].includes(role)) {
            throw new common_1.UnauthorizedException('You cannot manage quotations.');
        }
    }
};
exports.QuotationsService = QuotationsService;
exports.QuotationsService = QuotationsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(quotation_schema_1.Quotation.name)),
    __param(1, (0, mongoose_1.InjectModel)(customer_schema_1.Customer.name)),
    __param(2, (0, mongoose_1.InjectModel)(product_schema_1.Product.name)),
    __param(3, (0, mongoose_1.InjectModel)(order_schema_1.Order.name)),
    __param(4, (0, mongoose_1.InjectModel)(user_schema_1.User.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        counters_service_1.CountersService,
        exchange_rates_service_1.ExchangeRatesService,
        activity_log_service_1.ActivityLogService,
        notifications_service_1.NotificationsService])
], QuotationsService);
//# sourceMappingURL=quotations.service.js.map