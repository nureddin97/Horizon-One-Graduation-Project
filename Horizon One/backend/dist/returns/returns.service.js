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
exports.ReturnsService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const activity_log_service_1 = require("../activity-log/activity-log.service");
const attachments_service_1 = require("../attachments/attachments.service");
const company_constants_1 = require("../companies/company.constants");
const counters_service_1 = require("../counters/counters.service");
const inventory_movements_service_1 = require("../inventory-movements/inventory-movements.service");
const item_unit_utils_1 = require("../items/item-unit.utils");
const notifications_service_1 = require("../notifications/notifications.service");
const order_schema_1 = require("../orders/schemas/order.schema");
const product_schema_1 = require("../products/schemas/product.schema");
const stock_locations_service_1 = require("../stock-locations/stock-locations.service");
const user_schema_1 = require("../users/schemas/user.schema");
const role_constants_1 = require("../auth/role.constants");
const exchange_rates_service_1 = require("../exchange-rates/exchange-rates.service");
const currency_constants_1 = require("../currency/currency.constants");
const financial_records_service_1 = require("../financial-records/financial-records.service");
const return_schema_1 = require("./schemas/return.schema");
const accessibility_util_1 = require("../accessibility/accessibility.util");
const ACTIVE_RETURN_STATUSES = [
    'Requested',
    'Approved',
    'Received',
    'Completed',
];
let ReturnsService = class ReturnsService {
    returnModel;
    orderModel;
    itemModel;
    userModel;
    inventoryMovementsService;
    stockLocationsService;
    notificationsService;
    activityLogService;
    countersService;
    exchangeRatesService;
    financialRecordsService;
    attachmentsService;
    constructor(returnModel, orderModel, itemModel, userModel, inventoryMovementsService, stockLocationsService, notificationsService, activityLogService, countersService, exchangeRatesService, financialRecordsService, attachmentsService) {
        this.returnModel = returnModel;
        this.orderModel = orderModel;
        this.itemModel = itemModel;
        this.userModel = userModel;
        this.inventoryMovementsService = inventoryMovementsService;
        this.stockLocationsService = stockLocationsService;
        this.notificationsService = notificationsService;
        this.activityLogService = activityLogService;
        this.countersService = countersService;
        this.exchangeRatesService = exchangeRatesService;
        this.financialRecordsService = financialRecordsService;
        this.attachmentsService = attachmentsService;
    }
    async findAll(currentUser, query = {}) {
        (0, accessibility_util_1.assertCanViewModule)(currentUser, 'returns');
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const filter = { companyId };
        if (currentUser.role !== role_constants_1.SALES_ROLE && currentUser.role !== 'Worker') {
            this.ensureCanManageOrView(currentUser);
        }
        if (query.status && query.status !== 'All') {
            filter.status = query.status;
        }
        if (query.search?.trim()) {
            const search = query.search.trim();
            filter.$or = [
                { returnNumber: { $regex: search, $options: 'i' } },
                { orderNumber: { $regex: search, $options: 'i' } },
                { customerName: { $regex: search, $options: 'i' } },
                { reason: { $regex: search, $options: 'i' } },
            ];
        }
        const returns = await this.returnModel
            .find(filter)
            .sort({ createdAt: -1, id: -1 })
            .lean();
        const enrichedReturns = await Promise.all(returns.map((item) => this.enrichRefundPaymentState(item)));
        if (query.refundStatus && query.refundStatus !== 'All') {
            return enrichedReturns.filter((item) => item.refundStatus === query.refundStatus);
        }
        return enrichedReturns;
    }
    async findOne(currentUser, id) {
        const customerReturn = await this.getReturnOrThrow(currentUser, id);
        await this.ensureCanViewReturn(currentUser, customerReturn);
        return this.enrichRefundPaymentState(customerReturn);
    }
    async create(currentUser, createReturnDto) {
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'returns');
        this.ensureCanCreateOrRefundReturn(currentUser);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const order = await this.getOrderForReturn(currentUser, createReturnDto.orderId);
        const lineItems = await this.validateReturnLines(companyId, order, createReturnDto.lineItems);
        const activeReturn = await this.returnModel
            .findOne({
            companyId,
            orderId: order.id,
            status: { $in: ACTIVE_RETURN_STATUSES },
        })
            .lean();
        if (activeReturn) {
            throw new common_1.BadRequestException('This order already has an active return record.');
        }
        const lastReturn = await this.returnModel.findOne().sort({ id: -1 }).lean();
        const nextId = await this.countersService.next('returns', lastReturn?.id ?? 0);
        const now = new Date().toISOString();
        const refundAmount = this.round(lineItems.reduce((sum, item) => sum + item.refundAmount, 0));
        const refundStatus = this.normalizeRefundStatus(undefined, refundAmount);
        const refundCurrency = (0, currency_constants_1.normalizeCurrency)(createReturnDto.refundCurrency, order.currency ?? currency_constants_1.DEFAULT_CURRENCY);
        const orderCurrency = (0, currency_constants_1.normalizeCurrency)(order.currency, currency_constants_1.DEFAULT_CURRENCY);
        if (refundCurrency !== orderCurrency) {
            throw new common_1.BadRequestException('Return currency must match the order currency.');
        }
        const refundConversion = await this.exchangeRatesService.convertToBase(companyId, refundAmount, refundCurrency, now);
        const restockLocation = await this.stockLocationsService.getLocationOrDefault(companyId, createReturnDto.restockLocationId ?? order.fulfillmentLocationId);
        const customerReturn = await this.returnModel.create({
            id: nextId,
            companyId,
            returnNumber: this.generateReturnNumber(nextId),
            orderId: order.id,
            orderNumber: order.orderNumber,
            customerId: order.customerId,
            customerName: order.customerName,
            status: 'Requested',
            reason: this.getReturnNote(createReturnDto.reason, createReturnDto.notes),
            notes: createReturnDto.notes?.trim() ?? '',
            createdByUserId: currentUser.id,
            createdByName: currentUser.name,
            createdAt: now,
            updatedAt: now,
            receivedAt: null,
            completedAt: null,
            refundStatus,
            refundAmount,
            refundCurrency: refundConversion.currency,
            baseRefundAmount: refundConversion.baseCurrencyAmount,
            exchangeRateUsed: refundConversion.exchangeRateUsed,
            stockRestored: false,
            restockLocationId: restockLocation.id,
            restockLocationName: restockLocation.name,
            lineItems,
        });
        await this.logReturn(customerReturn, currentUser, 'return.created', 'Return created');
        await this.notifyReturnUsers(currentUser, customerReturn, 'A return was created for an order', `${customerReturn.returnNumber} was created for ${customerReturn.orderNumber}.`, true);
        return this.enrichRefundPaymentState(customerReturn);
    }
    async update(currentUser, id, updateReturnDto) {
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'returns');
        this.ensureCanCreateOrRefundReturn(currentUser);
        const existingReturn = await this.getReturnOrThrow(currentUser, id);
        const companyId = existingReturn.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        if (existingReturn.stockRestored ||
            ['Rejected', 'Cancelled', 'Completed'].includes(existingReturn.status)) {
            throw new common_1.BadRequestException('This return can no longer be edited.');
        }
        const order = await this.getOrderByIdOrThrow(existingReturn.orderId, companyId);
        const lineItems = await this.validateReturnLines(companyId, order, updateReturnDto.lineItems, existingReturn.id);
        const refundAmount = this.round(lineItems.reduce((sum, item) => sum + item.refundAmount, 0));
        const refundStatus = this.normalizeRefundStatus(undefined, refundAmount);
        const refundCurrency = (0, currency_constants_1.normalizeCurrency)(updateReturnDto.refundCurrency, existingReturn.refundCurrency ?? currency_constants_1.DEFAULT_CURRENCY);
        const orderCurrency = (0, currency_constants_1.normalizeCurrency)(order.currency, currency_constants_1.DEFAULT_CURRENCY);
        if (refundCurrency !== orderCurrency) {
            throw new common_1.BadRequestException('Return currency must match the order currency.');
        }
        const refundConversion = await this.exchangeRatesService.convertToBase(companyId, refundAmount, refundCurrency, new Date().toISOString());
        const restockLocation = await this.stockLocationsService.getLocationOrDefault(companyId, updateReturnDto.restockLocationId ??
            existingReturn.restockLocationId ??
            order.fulfillmentLocationId);
        const updated = await this.returnModel.findOneAndUpdate({ id, companyId: existingReturn.companyId ?? company_constants_1.DEFAULT_COMPANY_ID }, {
            $set: {
                reason: this.getReturnNote(updateReturnDto.reason, updateReturnDto.notes),
                notes: updateReturnDto.notes?.trim() ?? '',
                refundStatus,
                refundAmount,
                refundCurrency: refundConversion.currency,
                baseRefundAmount: refundConversion.baseCurrencyAmount,
                exchangeRateUsed: refundConversion.exchangeRateUsed,
                restockLocationId: restockLocation.id,
                restockLocationName: restockLocation.name,
                lineItems,
                updatedAt: new Date().toISOString(),
            },
        }, { returnDocument: 'after' });
        if (!updated) {
            throw new common_1.NotFoundException('Return not found.');
        }
        await this.logReturn(updated, currentUser, 'return.updated', 'Return updated');
        return this.enrichRefundPaymentState(updated);
    }
    async approve(currentUser, id) {
        return this.changeStatus(currentUser, id, 'Approved', {
            allowedFrom: ['Requested'],
            actionType: 'return.approved',
            title: 'Return approved',
            notifyTitle: 'A return was approved',
        });
    }
    async reject(currentUser, id) {
        return this.changeStatus(currentUser, id, 'Rejected', {
            allowedFrom: ['Requested'],
            actionType: 'return.rejected',
            title: 'Return rejected',
            notifyTitle: 'A return was rejected',
        });
    }
    async cancel(currentUser, id) {
        const customerReturn = await this.getReturnOrThrow(currentUser, id);
        if (!(0, role_constants_1.hasRole)(currentUser.role, role_constants_1.MANAGEMENT_ROLES) &&
            customerReturn.createdByUserId !== currentUser.id) {
            throw new common_1.ForbiddenException('You cannot cancel this return.');
        }
        if (customerReturn.stockRestored ||
            !['Requested', 'Approved'].includes(customerReturn.status)) {
            throw new common_1.BadRequestException('This return cannot be cancelled.');
        }
        return this.setReturnStatus(customerReturn, currentUser, 'Cancelled', 'return.cancelled', 'Return cancelled', 'A return was cancelled');
    }
    async receive(currentUser, id, receiveReturnDto = {}) {
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'returns');
        this.ensureCanReceiveReturn(currentUser);
        const customerReturn = await this.getReturnOrThrow(currentUser, id);
        const receiveLocationId = await this.getReturnReceiveLocationId(customerReturn, receiveReturnDto.locationId);
        const receiveNote = receiveReturnDto.receiveNote?.trim() ?? '';
        const proofAttachmentIds = Array.from(new Set((receiveReturnDto.proofAttachmentIds ?? [])
            .map((attachmentId) => Number(attachmentId))
            .filter((attachmentId) => Number.isInteger(attachmentId) && attachmentId > 0)));
        const validProofAttachmentIds = await this.attachmentsService.validateAttachmentIdsForEntity(currentUser, {
            attachmentIds: proofAttachmentIds,
            entityType: 'return',
            entityId: customerReturn.id,
            isProof: true,
            errorMessage: 'Receive proof files must belong to this return.',
        });
        if (customerReturn.status !== 'Approved') {
            throw new common_1.BadRequestException('Only approved returns can be received.');
        }
        if (!customerReturn.stockRestored) {
            await this.restoreReturnedStock(customerReturn, currentUser, receiveLocationId);
        }
        const updated = await this.returnModel.findOneAndUpdate({ id, companyId: customerReturn.companyId ?? company_constants_1.DEFAULT_COMPANY_ID }, {
            $set: {
                status: 'Received',
                stockRestored: true,
                receivedAt: customerReturn.receivedAt ?? new Date().toISOString(),
                receiveNote,
                receiveProofAttachmentIds: validProofAttachmentIds,
                updatedAt: new Date().toISOString(),
            },
        }, { returnDocument: 'after' });
        if (!updated) {
            throw new common_1.NotFoundException('Return not found.');
        }
        await this.logReturn(updated, currentUser, 'return.received', 'Returned items received', {
            receiveNote,
            proofAttachmentCount: validProofAttachmentIds.length,
        });
        await this.notifyReturnUsers(currentUser, updated, 'Returned items were received', `${updated.returnNumber} was received and stock was updated where needed.`);
        return this.enrichRefundPaymentState(updated);
    }
    async reverseRestock(currentUser, id, dto) {
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'returns');
        this.ensureCanReceiveReturn(currentUser);
        const customerReturn = await this.getReturnOrThrow(currentUser, id);
        const companyId = customerReturn.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const reason = dto.reason.trim();
        if (!reason) {
            throw new common_1.BadRequestException('Reversal reason is required.');
        }
        if (customerReturn.status !== 'Received') {
            throw new common_1.BadRequestException('Only received returns can have restock reversed.');
        }
        if (!customerReturn.stockRestored) {
            throw new common_1.BadRequestException('There is no returned stock to reverse.');
        }
        if (!customerReturn.restockLocationId) {
            throw new common_1.BadRequestException('This restock cannot be reversed because the restock location is missing.');
        }
        const restockLocation = await this.stockLocationsService.getLocationOrDefault(companyId, customerReturn.restockLocationId);
        const restockLines = customerReturn.lineItems.filter((lineItem) => lineItem.restock && lineItem.returnQuantity > 0);
        if (restockLines.length === 0) {
            throw new common_1.BadRequestException('There is no restocked quantity to reverse.');
        }
        const changedItems = [];
        const createdMovementIds = [];
        try {
            for (const lineItem of restockLines) {
                const item = await this.itemModel
                    .findOne({
                    id: lineItem.itemId,
                    companyId,
                    itemType: 'Product',
                })
                    .lean();
                if (!item) {
                    throw new common_1.NotFoundException(`${lineItem.itemName} is no longer available as a product item.`);
                }
                const quantity = (0, item_unit_utils_1.roundQuantityForUnit)(lineItem.returnQuantity, item.unit);
                const balanceChange = await this.stockLocationsService.adjustStockBalance({
                    companyId,
                    itemId: item.id,
                    locationId: restockLocation.id,
                    quantityChange: -quantity,
                });
                changedItems.push({ itemId: item.id, quantity });
                const movement = await this.inventoryMovementsService.createMovement({
                    itemId: item.id,
                    itemName: item.name,
                    itemType: 'Product',
                    itemUnit: (0, item_unit_utils_1.normalizeItemUnit)(item.unit),
                    movementType: 'Customer Return Reversed',
                    quantityChange: -quantity,
                    stockBefore: balanceChange.locationStockBefore,
                    stockAfter: balanceChange.locationStockAfter,
                    locationId: restockLocation.id,
                    locationName: restockLocation.name,
                    reason: 'Return restock reversed',
                    message: `${item.name} restock was reversed from ${restockLocation.name} for ${customerReturn.returnNumber}. Reason: ${reason}`,
                    relatedEntityType: 'return',
                    relatedEntityId: customerReturn.id,
                    actorUserId: currentUser.id,
                    actorName: currentUser.name,
                    companyId,
                    isReversal: true,
                    reversedFromMovementId: null,
                    reversalReason: reason,
                });
                createdMovementIds.push(movement.id);
            }
            const reversedAt = new Date().toISOString();
            const updated = await this.returnModel.findOneAndUpdate({ id, companyId }, {
                $set: {
                    status: 'Approved',
                    stockRestored: false,
                    receivedAt: null,
                    receiveNote: '',
                    receiveProofAttachmentIds: [],
                    restockLocationId: null,
                    restockLocationName: null,
                    restockReversedAt: reversedAt,
                    restockReversedByUserId: currentUser.id,
                    restockReversedByName: currentUser.name,
                    restockReversalReason: reason,
                    updatedAt: reversedAt,
                },
            }, { returnDocument: 'after' });
            if (!updated) {
                throw new common_1.NotFoundException('Return not found.');
            }
            try {
                await this.logReturn(updated, currentUser, 'return.restockReversed', 'Return receiving reversed', {
                    reason,
                    location: restockLocation.name,
                    reversedQuantity: restockLines.reduce((total, lineItem) => total + Number(lineItem.returnQuantity ?? 0), 0),
                });
                await this.notifyReturnUsers(currentUser, updated, 'Return receiving reversed', `${updated.returnNumber} receiving was reversed and the return is ready to receive again. Reason: ${reason}`);
            }
            catch {
            }
            return this.enrichRefundPaymentState(updated);
        }
        catch (error) {
            for (const itemChange of changedItems.reverse()) {
                await this.stockLocationsService.adjustStockBalance({
                    companyId,
                    itemId: itemChange.itemId,
                    locationId: restockLocation.id,
                    quantityChange: itemChange.quantity,
                });
            }
            await this.inventoryMovementsService.removeMovementsByIds(createdMovementIds);
            throw error;
        }
    }
    async complete(currentUser, id) {
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'returns');
        const customerReturn = await this.getReturnOrThrow(currentUser, id);
        if (!['Received'].includes(customerReturn.status)) {
            throw new common_1.BadRequestException('Receive returned items before completing the return.');
        }
        const refundSummary = await this.getRefundPaymentSummary(customerReturn);
        if (Number(customerReturn.refundAmount ?? 0) > 0 &&
            refundSummary.status !== 'Refunded') {
            throw new common_1.BadRequestException(`This return cannot be completed until the refund is fully recorded. Total refund: ${customerReturn.refundAmount} ${customerReturn.refundCurrency}. Already refunded: ${refundSummary.paidAmount} ${customerReturn.refundCurrency}. Remaining: ${refundSummary.remainingAmount} ${customerReturn.refundCurrency}.`);
        }
        const updated = await this.returnModel.findOneAndUpdate({ id, companyId: customerReturn.companyId ?? company_constants_1.DEFAULT_COMPANY_ID }, {
            $set: {
                status: 'Completed',
                completedAt: customerReturn.completedAt ?? new Date().toISOString(),
                updatedAt: new Date().toISOString(),
            },
        }, { returnDocument: 'after' });
        if (!updated) {
            throw new common_1.NotFoundException('Return not found.');
        }
        await this.logReturn(updated, currentUser, 'return.completed', 'Return completed');
        return this.enrichRefundPaymentState(updated);
    }
    async recordRefund(currentUser, id, dto) {
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'returns');
        this.ensureCanCreateOrRefundReturn(currentUser);
        const customerReturn = await this.getReturnOrThrow(currentUser, id);
        const companyId = customerReturn.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        if (!['Approved', 'Received'].includes(customerReturn.status)) {
            throw new common_1.BadRequestException('Refunds can only be recorded for approved returns.');
        }
        if (Number(customerReturn.refundAmount ?? 0) <= 0) {
            throw new common_1.BadRequestException('This return does not require a refund.');
        }
        const amount = this.round(Number(dto.amount));
        if (!Number.isFinite(amount) || amount <= 0) {
            throw new common_1.BadRequestException('Refund amount must be greater than 0.');
        }
        const refundCurrency = (0, currency_constants_1.normalizeCurrency)(customerReturn.refundCurrency, currency_constants_1.DEFAULT_CURRENCY);
        const paymentCurrency = (0, currency_constants_1.normalizeCurrency)(dto.currency, refundCurrency);
        if (paymentCurrency !== refundCurrency) {
            throw new common_1.BadRequestException('Return currency must match the order currency.');
        }
        const paymentInRefundCurrency = await this.exchangeRatesService.convertAmount(companyId, amount, paymentCurrency, refundCurrency, dto.refundDate);
        if (paymentInRefundCurrency.rateMissing ||
            paymentInRefundCurrency.convertedAmount == null) {
            throw new common_1.BadRequestException(`Exchange rate from ${paymentCurrency} to ${refundCurrency} is missing.`);
        }
        const refundSummary = await this.getRefundPaymentSummary(customerReturn);
        if (paymentInRefundCurrency.convertedAmount >
            refundSummary.remainingAmount + 0.000001) {
            throw new common_1.BadRequestException('Refund amount cannot be greater than the remaining refund.');
        }
        const payment = await this.financialRecordsService.createReturnRefundPayment(customerReturn, currentUser, {
            amount,
            currency: paymentCurrency,
            refundDate: dto.refundDate,
            paymentMethod: dto.paymentMethod,
            note: dto.note,
        });
        const updated = await this.getReturnOrThrow(currentUser, id);
        const enriched = await this.enrichRefundPaymentState(updated);
        await this.logReturn(enriched, currentUser, 'return.refundPaymentRecorded', 'Refund payment recorded');
        await this.activityLogService.createActivity({
            actorUserId: currentUser.id,
            actorName: currentUser.name,
            actionType: 'return.refundPaymentRecorded',
            title: 'Refund payment recorded',
            message: `${payment.recordNumber}: ${amount} ${payment.currency} was recorded for ${customerReturn.returnNumber}.`,
            entityType: 'return',
            entityId: customerReturn.id,
            relatedOrderId: customerReturn.orderId,
            companyId,
            metadata: {
                entityLabel: customerReturn.returnNumber,
                financialRecordId: payment.id,
                financialRecordNumber: payment.recordNumber,
                amount,
                currency: payment.currency,
            },
        });
        return enriched;
    }
    async cancelRefundRecord(currentUser, id, recordId) {
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'returns');
        this.ensureCanCreateOrRefundReturn(currentUser);
        const customerReturn = await this.getReturnOrThrow(currentUser, id);
        const records = await this.financialRecordsService.getSourceRecordsForCompany(customerReturn.companyId ?? company_constants_1.DEFAULT_COMPANY_ID, 'Return', customerReturn.id);
        const refundRecord = records.find((record) => record.id === recordId && record.type === 'Refund');
        if (!refundRecord) {
            throw new common_1.NotFoundException('Refund payment record not found.');
        }
        if (refundRecord.status === 'Cancelled') {
            throw new common_1.BadRequestException('This refund payment is already cancelled.');
        }
        await this.financialRecordsService.cancel(currentUser, recordId);
        const updated = await this.getReturnOrThrow(currentUser, id);
        const enriched = await this.enrichRefundPaymentState(updated);
        await this.logReturn(enriched, currentUser, 'return.refundPaymentCancelled', 'Refund payment cancelled');
        return enriched;
    }
    async remove(currentUser, id) {
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'returns');
        this.ensureCanCreateOrRefundReturn(currentUser);
        const customerReturn = await this.getReturnOrThrow(currentUser, id);
        const companyId = customerReturn.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const refundRecords = await this.financialRecordsService.getSourceRecordsForCompany(companyId, 'Return', customerReturn.id);
        const hasActiveRefundPayment = refundRecords.some((record) => record.type === 'Refund' && record.status !== 'Cancelled');
        if (hasActiveRefundPayment) {
            throw new common_1.BadRequestException('This return cannot be deleted because it has refund payments.');
        }
        if (customerReturn.stockRestored ||
            customerReturn.receivedAt ||
            ['Received', 'Completed'].includes(customerReturn.status)) {
            throw new common_1.BadRequestException('This return cannot be deleted because stock was already received.');
        }
        if (!['Rejected', 'Cancelled'].includes(customerReturn.status)) {
            throw new common_1.BadRequestException('Only rejected or cancelled returns can be deleted.');
        }
        const deleted = await this.returnModel.findOneAndDelete({
            id,
            companyId,
        });
        if (!deleted) {
            throw new common_1.NotFoundException('Return not found.');
        }
        await this.logReturn(customerReturn, currentUser, 'return.deleted', 'Return deleted');
        return { message: 'Return deleted.' };
    }
    async updateRefund(currentUser, id, updateRefundDto) {
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'returns');
        this.ensureCanCreateOrRefundReturn(currentUser);
        const customerReturn = await this.getReturnOrThrow(currentUser, id);
        const refundAmount = this.round(updateRefundDto.refundAmount ?? customerReturn.refundAmount ?? 0);
        const refundCurrency = (0, currency_constants_1.normalizeCurrency)(updateRefundDto.refundCurrency, customerReturn.refundCurrency ?? currency_constants_1.DEFAULT_CURRENCY);
        const refundConversion = await this.exchangeRatesService.convertToBase(customerReturn.companyId ?? company_constants_1.DEFAULT_COMPANY_ID, refundAmount, refundCurrency, new Date().toISOString());
        const updated = await this.returnModel.findOneAndUpdate({ id, companyId: customerReturn.companyId ?? company_constants_1.DEFAULT_COMPANY_ID }, {
            $set: {
                refundStatus: updateRefundDto.refundStatus,
                refundAmount,
                refundCurrency: refundConversion.currency,
                baseRefundAmount: refundConversion.baseCurrencyAmount,
                exchangeRateUsed: refundConversion.exchangeRateUsed,
                updatedAt: new Date().toISOString(),
            },
        }, { returnDocument: 'after' });
        if (!updated) {
            throw new common_1.NotFoundException('Return not found.');
        }
        await this.logReturn(updated, currentUser, 'return.refundUpdated', 'Refund status changed');
        return this.enrichRefundPaymentState(updated);
    }
    async findForOrder(currentUser, orderId) {
        const order = await this.getOrderByIdOrThrow(orderId, currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID);
        this.ensureCanAccessOrder(currentUser, order);
        const returns = await this.returnModel
            .find({ companyId: order.companyId ?? company_constants_1.DEFAULT_COMPANY_ID, orderId })
            .sort({ createdAt: -1, id: -1 })
            .lean();
        return Promise.all(returns.map((item) => this.enrichRefundPaymentState(item)));
    }
    async changeStatus(currentUser, id, nextStatus, options) {
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'returns');
        this.ensureCanCreateOrRefundReturn(currentUser);
        const customerReturn = await this.getReturnOrThrow(currentUser, id);
        if (!options.allowedFrom.includes(customerReturn.status)) {
            throw new common_1.BadRequestException('This return cannot be changed to that status.');
        }
        return this.setReturnStatus(customerReturn, currentUser, nextStatus, options.actionType, options.title, options.notifyTitle);
    }
    async setReturnStatus(customerReturn, currentUser, status, actionType, title, notifyTitle) {
        const updated = await this.returnModel.findOneAndUpdate({
            id: customerReturn.id,
            companyId: customerReturn.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
        }, {
            $set: {
                status,
                updatedAt: new Date().toISOString(),
            },
        }, { returnDocument: 'after' });
        if (!updated) {
            throw new common_1.NotFoundException('Return not found.');
        }
        await this.logReturn(updated, currentUser, actionType, title);
        await this.notifyReturnUsers(currentUser, updated, notifyTitle, `${updated.returnNumber} is now ${updated.status}.`);
        return this.enrichRefundPaymentState(updated);
    }
    async restoreReturnedStock(customerReturn, currentUser, locationId) {
        const companyId = customerReturn.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const restockLocation = await this.stockLocationsService.getLocationOrDefault(companyId, locationId);
        const restockLines = customerReturn.lineItems.filter((lineItem) => lineItem.restock && lineItem.returnQuantity > 0);
        const changedItems = [];
        const createdMovementIds = [];
        try {
            for (const lineItem of restockLines) {
                const item = await this.itemModel
                    .findOne({
                    companyId,
                    id: lineItem.itemId,
                    itemType: 'Product',
                })
                    .lean();
                if (!item) {
                    throw new common_1.NotFoundException(`Product ${lineItem.itemName} was not found.`);
                }
                const balanceChange = await this.stockLocationsService.adjustStockBalance({
                    companyId,
                    itemId: item.id,
                    locationId: restockLocation.id,
                    quantityChange: lineItem.returnQuantity,
                });
                changedItems.push({
                    itemId: item.id,
                    quantity: lineItem.returnQuantity,
                });
                const movement = await this.inventoryMovementsService.createMovement({
                    itemId: item.id,
                    itemName: item.name,
                    itemType: 'Product',
                    itemUnit: (0, item_unit_utils_1.normalizeItemUnit)(item.unit),
                    movementType: 'Customer Return',
                    quantityChange: this.round(lineItem.returnQuantity),
                    stockBefore: balanceChange.locationStockBefore,
                    stockAfter: balanceChange.locationStockAfter,
                    locationId: balanceChange.location.id,
                    locationName: balanceChange.location.name,
                    reason: 'Returned item received',
                    message: `${item.name} was restocked into ${balanceChange.location.name} from customer return ${customerReturn.returnNumber}.`,
                    relatedEntityType: 'return',
                    relatedEntityId: customerReturn.id,
                    actorUserId: currentUser.id,
                    actorName: currentUser.name,
                    companyId,
                });
                createdMovementIds.push(movement.id);
            }
            await this.returnModel.updateOne({ companyId, id: customerReturn.id }, {
                $set: {
                    restockLocationId: restockLocation.id,
                    restockLocationName: restockLocation.name,
                },
            });
        }
        catch (error) {
            for (const itemChange of changedItems.reverse()) {
                await this.stockLocationsService.adjustStockBalance({
                    companyId,
                    itemId: itemChange.itemId,
                    locationId: restockLocation.id,
                    quantityChange: -itemChange.quantity,
                });
            }
            await this.inventoryMovementsService.removeMovementsByIds(createdMovementIds);
            throw error;
        }
    }
    async validateReturnLines(companyId, order, inputLines, excludeReturnId) {
        const orderQuantityByItemId = new Map();
        for (const item of order.items) {
            const current = orderQuantityByItemId.get(item.productId);
            orderQuantityByItemId.set(item.productId, {
                quantity: this.round((current?.quantity ?? 0) + item.quantity),
                item,
            });
        }
        const requestedQuantityByItemId = new Map();
        for (const line of inputLines) {
            const orderItem = orderQuantityByItemId.get(line.itemId)?.item;
            const returnQuantity = Number(line.returnQuantity);
            if (!(0, item_unit_utils_1.isValidQuantityForUnit)(returnQuantity, orderItem?.productUnit)) {
                throw new common_1.BadRequestException((0, item_unit_utils_1.getQuantityValidationMessage)(orderItem?.productUnit));
            }
            requestedQuantityByItemId.set(line.itemId, this.round((requestedQuantityByItemId.get(line.itemId) ?? 0) +
                (0, item_unit_utils_1.roundQuantityForUnit)(returnQuantity, orderItem?.productUnit)));
        }
        const existingReturnedByItemId = await this.getReturnedQuantities(companyId, order.id, excludeReturnId);
        return Array.from(requestedQuantityByItemId.entries()).map(([itemId, returnQuantity]) => {
            const orderItem = orderQuantityByItemId.get(itemId);
            if (!orderItem) {
                throw new common_1.BadRequestException('Return items must be from the selected order.');
            }
            const alreadyReturned = existingReturnedByItemId.get(itemId) ?? 0;
            const available = this.round(orderItem.quantity - alreadyReturned);
            if (returnQuantity <= 0) {
                throw new common_1.BadRequestException('Returned quantity must be greater than zero.');
            }
            if (returnQuantity > available) {
                throw new common_1.BadRequestException(`Only ${available} ${orderItem.item.productUnit} remain available to return from this order.`);
            }
            const matchingInput = inputLines.find((line) => line.itemId === itemId);
            const refundAmount = this.round(inputLines
                .filter((line) => line.itemId === itemId)
                .reduce((sum, line) => sum + Number(line.refundAmount ?? 0), 0));
            return {
                itemId,
                itemName: orderItem.item.productName,
                sku: orderItem.item.sku,
                unit: (0, item_unit_utils_1.normalizeItemUnit)(orderItem.item.productUnit),
                orderedQuantity: orderItem.quantity,
                returnQuantity,
                reason: matchingInput?.reason?.trim() ?? '',
                restock: matchingInput?.restock ?? true,
                refundAmount,
            };
        });
    }
    async getReturnedQuantities(companyId, orderId, excludeReturnId) {
        const filter = {
            companyId,
            orderId,
            status: { $in: ACTIVE_RETURN_STATUSES },
        };
        if (excludeReturnId) {
            filter.id = { $ne: excludeReturnId };
        }
        const returns = await this.returnModel.find(filter).lean();
        const returnedByItemId = new Map();
        for (const customerReturn of returns) {
            for (const lineItem of customerReturn.lineItems) {
                returnedByItemId.set(lineItem.itemId, this.round((returnedByItemId.get(lineItem.itemId) ?? 0) +
                    lineItem.returnQuantity));
            }
        }
        return returnedByItemId;
    }
    async enrichRefundPaymentState(customerReturn) {
        const summary = await this.getRefundPaymentSummary(customerReturn);
        return {
            ...customerReturn,
            refundStatus: summary.status,
            refundPaidAmount: summary.paidAmount,
            refundRemainingAmount: summary.remainingAmount,
            refundPayments: summary.payments,
        };
    }
    async getRefundPaymentSummary(customerReturn) {
        const companyId = customerReturn.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const refundCurrency = (0, currency_constants_1.normalizeCurrency)(customerReturn.refundCurrency, currency_constants_1.DEFAULT_CURRENCY);
        const records = await this.financialRecordsService.getSourceRecordsForCompany(companyId, 'Return', customerReturn.id);
        let paidAmount = 0;
        for (const record of records) {
            if (record.status === 'Cancelled' || record.type !== 'Refund') {
                continue;
            }
            const conversion = await this.exchangeRatesService.convertAmount(companyId, Number(record.amount ?? 0), record.currency, refundCurrency, record.recordDate);
            if (conversion.rateMissing || conversion.convertedAmount == null) {
                continue;
            }
            paidAmount += conversion.convertedAmount;
        }
        paidAmount = this.round(paidAmount);
        const refundRequired = this.round(Number(customerReturn.refundAmount ?? 0));
        const remainingAmount = Math.max(this.round(refundRequired - paidAmount), 0);
        const status = refundRequired <= 0
            ? 'Not Required'
            : paidAmount <= 0
                ? 'Pending'
                : paidAmount + 0.000001 >= refundRequired
                    ? 'Refunded'
                    : 'Partially Refunded';
        return {
            paidAmount,
            remainingAmount,
            status,
            payments: records
                .filter((record) => record.type === 'Refund')
                .map((record) => ({
                id: record.id,
                recordNumber: record.recordNumber,
                amount: record.amount,
                currency: record.currency,
                baseCurrencyAmount: record.baseCurrencyAmount,
                recordDate: record.recordDate,
                paymentMethod: record.paymentMethod,
                note: record.description,
                status: record.status,
                createdByName: record.createdByName,
                createdAt: record.createdAt,
            })),
        };
    }
    async getOrderForReturn(currentUser, orderId) {
        const order = await this.getOrderByIdOrThrow(orderId, currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID);
        this.ensureCanAccessOrder(currentUser, order);
        if (order.status !== 'Completed') {
            throw new common_1.BadRequestException('Only completed orders can have returns.');
        }
        return order;
    }
    async getReturnReceiveLocationId(customerReturn, requestedLocationId) {
        const companyId = customerReturn.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        if (customerReturn.restockLocationId) {
            if (requestedLocationId != null &&
                Number(requestedLocationId) !== Number(customerReturn.restockLocationId)) {
                throw new common_1.BadRequestException('Returned items must be received into the return restock location.');
            }
            return customerReturn.restockLocationId;
        }
        const order = await this.getOrderByIdOrThrow(customerReturn.orderId, companyId);
        const fulfillmentLocationId = Number(order.fulfillmentLocationId ?? 0);
        if (!Number.isInteger(fulfillmentLocationId) || fulfillmentLocationId <= 0) {
            throw new common_1.BadRequestException('Original fulfillment location could not be found for this return.');
        }
        if (requestedLocationId != null &&
            Number(requestedLocationId) !== fulfillmentLocationId) {
            throw new common_1.BadRequestException('Returned items must be received into the original fulfillment location.');
        }
        return fulfillmentLocationId;
    }
    async getOrderByIdOrThrow(orderId, companyId) {
        const order = await this.orderModel
            .findOne({ id: orderId, companyId })
            .lean();
        if (!order) {
            throw new common_1.NotFoundException('Order not found.');
        }
        return order;
    }
    async getReturnOrThrow(currentUser, id) {
        const customerReturn = await this.returnModel
            .findOne({ id, companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID })
            .lean();
        if (!customerReturn) {
            throw new common_1.NotFoundException('Return not found.');
        }
        return customerReturn;
    }
    ensureCanAccessOrder(currentUser, order) {
        if ((0, role_constants_1.hasRole)(currentUser.role, role_constants_1.MANAGEMENT_ROLES)) {
            return;
        }
        if (currentUser.role === role_constants_1.SALES_ROLE || currentUser.role === 'Worker') {
            return;
        }
        throw new common_1.ForbiddenException('You do not have permission to use this order.');
    }
    async ensureCanViewReturn(currentUser, customerReturn) {
        if ((0, role_constants_1.hasRole)(currentUser.role, role_constants_1.MANAGEMENT_ROLES)) {
            return;
        }
        const order = await this.getOrderByIdOrThrow(customerReturn.orderId, customerReturn.companyId ?? company_constants_1.DEFAULT_COMPANY_ID);
        this.ensureCanAccessOrder(currentUser, order);
    }
    ensureCanManageOrView(currentUser) {
        if (!(0, role_constants_1.hasRole)(currentUser.role, role_constants_1.MANAGEMENT_ROLES)) {
            throw new common_1.ForbiddenException('You do not have permission to view returns.');
        }
    }
    ensureManager(currentUser) {
        if (!(0, role_constants_1.hasRole)(currentUser.role, role_constants_1.MANAGEMENT_ROLES)) {
            throw new common_1.ForbiddenException('You do not have permission to manage returns.');
        }
    }
    ensureCanCreateOrRefundReturn(currentUser) {
        if (!['Admin', 'Manager', 'Sales'].includes(currentUser.role)) {
            throw new common_1.ForbiddenException('You do not have permission to manage return records.');
        }
    }
    ensureCanReceiveReturn(currentUser) {
        if (!['Admin', 'Manager', 'Worker'].includes(currentUser.role)) {
            throw new common_1.ForbiddenException('You do not have permission to receive returned items.');
        }
    }
    async notifyReturnUsers(currentUser, customerReturn, title, message, includeManagers = false) {
        const recipients = new Set([customerReturn.createdByUserId]);
        const order = await this.getOrderByIdOrThrow(customerReturn.orderId, customerReturn.companyId ?? company_constants_1.DEFAULT_COMPANY_ID);
        recipients.add(order.createdByUserId);
        if (includeManagers) {
            const managers = await this.userModel
                .find({
                companyId: customerReturn.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
                role: { $in: [...role_constants_1.MANAGEMENT_ROLES] },
                status: 'Active',
            })
                .select({ id: 1 })
                .lean();
            managers.forEach((manager) => recipients.add(manager.id));
        }
        await this.notificationsService.createForRecipients(Array.from(recipients), {
            actorUserId: currentUser.id,
            title,
            message,
            type: 'return',
            relatedEntityType: 'return',
            relatedEntityId: customerReturn.id,
        });
    }
    async logReturn(customerReturn, currentUser, actionType, title, metadata = {}) {
        await this.activityLogService.createActivity({
            actorUserId: currentUser.id,
            actorName: currentUser.name,
            actionType,
            title,
            message: `${customerReturn.returnNumber} for ${customerReturn.orderNumber}: ${title.toLowerCase()}.`,
            entityType: 'return',
            entityId: customerReturn.id,
            relatedOrderId: customerReturn.orderId,
            companyId: customerReturn.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            metadata: {
                entityLabel: customerReturn.returnNumber,
                orderNumber: customerReturn.orderNumber,
                customerName: customerReturn.customerName,
                ...metadata,
            },
        });
    }
    normalizeRefundStatus(requestedStatus, refundAmount) {
        if (requestedStatus) {
            return requestedStatus;
        }
        return refundAmount > 0 ? 'Pending' : 'Not Required';
    }
    getReturnNote(reason, notes) {
        const value = reason?.trim() || notes?.trim();
        return value || 'Return requested';
    }
    generateReturnNumber(id) {
        return `RET-${String(id).padStart(3, '0')}`;
    }
    round(value) {
        return Math.round(Number(value) * 10000) / 10000;
    }
};
exports.ReturnsService = ReturnsService;
exports.ReturnsService = ReturnsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(return_schema_1.CustomerReturn.name)),
    __param(1, (0, mongoose_1.InjectModel)(order_schema_1.Order.name)),
    __param(2, (0, mongoose_1.InjectModel)(product_schema_1.Product.name)),
    __param(3, (0, mongoose_1.InjectModel)(user_schema_1.User.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        inventory_movements_service_1.InventoryMovementsService,
        stock_locations_service_1.StockLocationsService,
        notifications_service_1.NotificationsService,
        activity_log_service_1.ActivityLogService,
        counters_service_1.CountersService,
        exchange_rates_service_1.ExchangeRatesService,
        financial_records_service_1.FinancialRecordsService,
        attachments_service_1.AttachmentsService])
], ReturnsService);
//# sourceMappingURL=returns.service.js.map