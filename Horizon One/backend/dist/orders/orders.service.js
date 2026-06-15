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
exports.OrdersService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const order_schema_1 = require("./schemas/order.schema");
const product_schema_1 = require("../products/schemas/product.schema");
const customer_schema_1 = require("../customers/schemas/customer.schema");
const user_schema_1 = require("../users/schemas/user.schema");
const production_job_schema_1 = require("../production-jobs/schemas/production-job.schema");
const production_jobs_service_1 = require("../production-jobs/production-jobs.service");
const task_schema_1 = require("../tasks/schemas/task.schema");
const notifications_service_1 = require("../notifications/notifications.service");
const activity_log_service_1 = require("../activity-log/activity-log.service");
const inventory_movements_service_1 = require("../inventory-movements/inventory-movements.service");
const item_unit_utils_1 = require("../items/item-unit.utils");
const counters_service_1 = require("../counters/counters.service");
const company_constants_1 = require("../companies/company.constants");
const stock_locations_service_1 = require("../stock-locations/stock-locations.service");
const exchange_rates_service_1 = require("../exchange-rates/exchange-rates.service");
const currency_constants_1 = require("../currency/currency.constants");
const financial_records_service_1 = require("../financial-records/financial-records.service");
const shipment_schema_1 = require("../shipments/schemas/shipment.schema");
const return_schema_1 = require("../returns/schemas/return.schema");
const accessibility_util_1 = require("../accessibility/accessibility.util");
const order_access_util_1 = require("./order-access.util");
let OrdersService = class OrdersService {
    orderModel;
    productModel;
    customerModel;
    userModel;
    productionJobModel;
    taskModel;
    shipmentModel;
    returnModel;
    notificationsService;
    activityLogService;
    inventoryMovementsService;
    countersService;
    stockLocationsService;
    exchangeRatesService;
    financialRecordsService;
    productionJobsService;
    constructor(orderModel, productModel, customerModel, userModel, productionJobModel, taskModel, shipmentModel, returnModel, notificationsService, activityLogService, inventoryMovementsService, countersService, stockLocationsService, exchangeRatesService, financialRecordsService, productionJobsService) {
        this.orderModel = orderModel;
        this.productModel = productModel;
        this.customerModel = customerModel;
        this.userModel = userModel;
        this.productionJobModel = productionJobModel;
        this.taskModel = taskModel;
        this.shipmentModel = shipmentModel;
        this.returnModel = returnModel;
        this.notificationsService = notificationsService;
        this.activityLogService = activityLogService;
        this.inventoryMovementsService = inventoryMovementsService;
        this.countersService = countersService;
        this.stockLocationsService = stockLocationsService;
        this.exchangeRatesService = exchangeRatesService;
        this.financialRecordsService = financialRecordsService;
        this.productionJobsService = productionJobsService;
    }
    async onModuleInit() {
        const users = await this.userModel.find().lean();
        const products = await this.productModel
            .find({ itemType: 'Product' })
            .select({ id: 1, unit: 1 })
            .lean();
        const productUnitById = new Map(products.map((product) => [product.id, (0, item_unit_utils_1.normalizeItemUnit)(product.unit)]));
        const salesFallbackUser = users.find((user) => user.role === 'Sales') ??
            users.find((user) => user.role === 'Admin') ??
            users[0] ??
            null;
        await this.orderModel.updateMany({
            $or: [
                { createdByUserId: { $exists: false } },
                { createdByUserId: null },
                { createdByUserId: 0 },
            ],
        }, {
            $set: {
                createdByUserId: salesFallbackUser?.id ?? 1,
            },
        });
        await this.orderModel.updateMany({
            $or: [
                { currency: { $exists: false } },
                { currency: null },
                { currency: '' },
            ],
        }, {
            $set: {
                currency: currency_constants_1.DEFAULT_CURRENCY,
                baseCurrency: currency_constants_1.DEFAULT_CURRENCY,
                exchangeRateUsed: 1,
                exchangeRateMissing: false,
            },
        });
        const ordersToBackfill = await this.orderModel
            .find({
            items: {
                $elemMatch: {
                    $or: [
                        { productUnit: { $exists: false } },
                        { productUnit: null },
                        { productUnit: '' },
                    ],
                },
            },
        })
            .lean();
        await Promise.all(ordersToBackfill.map((order) => this.orderModel.updateOne({ id: order.id }, {
            $set: {
                items: order.items.map((item) => ({
                    ...item,
                    productUnit: productUnitById.get(item.productId) ??
                        (0, item_unit_utils_1.normalizeItemUnit)(item.productUnit),
                })),
            },
        })));
        const count = await this.orderModel.countDocuments();
        if (count === 0) {
            await this.orderModel.insertMany([
                {
                    id: 1,
                    companyId: company_constants_1.DEFAULT_COMPANY_ID,
                    orderNumber: 'ORD-001',
                    customerId: 1,
                    customerName: 'Ahmed Ali',
                    orderDate: '2026-03-19',
                    status: 'Pending',
                    createdByUserId: 4,
                    totalAmount: 3350,
                    items: [
                        {
                            productId: 1,
                            productName: 'Office Chair',
                            sku: 'PRD-001',
                            productUnit: 'pcs',
                            quantity: 1,
                            unitPrice: 2500,
                            lineTotal: 2500,
                        },
                        {
                            productId: 2,
                            productName: 'Desk Lamp',
                            sku: 'PRD-002',
                            productUnit: 'pcs',
                            quantity: 1,
                            unitPrice: 850,
                            lineTotal: 850,
                        },
                    ],
                },
                {
                    id: 2,
                    companyId: company_constants_1.DEFAULT_COMPANY_ID,
                    orderNumber: 'ORD-002',
                    customerId: 2,
                    customerName: 'Sara Mohamed',
                    orderDate: '2026-03-19',
                    status: 'Completed',
                    createdByUserId: 2,
                    totalAmount: 1200,
                    items: [
                        {
                            productId: 3,
                            productName: 'Monitor Stand',
                            sku: 'PRD-003',
                            productUnit: 'pcs',
                            quantity: 2,
                            unitPrice: 600,
                            lineTotal: 1200,
                        },
                    ],
                },
            ]);
        }
    }
    generateOrderNumber(id) {
        return `ORD-${String(id).padStart(3, '0')}`;
    }
    async enrichOrder(order) {
        const companyId = order.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const orderCurrency = (0, currency_constants_1.normalizeCurrency)(order.currency, currency_constants_1.DEFAULT_CURRENCY);
        const productionJobs = await this.getLinkedProductionJobsForOrder(order.id, companyId);
        const activeShipment = await this.getPrimaryShipmentForOrder(order.id, companyId);
        const records = (await this.financialRecordsService.getSourceRecordsForCompany(companyId, 'Order', order.id)).filter((record) => record.type === 'Income');
        const paidAmount = await this.getPaidAmountForOrder(order, records);
        const totalAmount = (0, currency_constants_1.roundMoney)(Number(order.totalAmount ?? 0));
        const remainingAmount = Math.max(0, (0, currency_constants_1.roundMoney)(totalAmount - paidAmount));
        const paymentStatus = this.getOrderPaymentStatus(totalAmount, paidAmount);
        const derivedStatus = this.getDerivedOrderStatus(order, productionJobs, activeShipment);
        return {
            ...order,
            currency: orderCurrency,
            paidAmount,
            remainingAmount,
            paymentStatus,
            paymentHistory: records,
            visibleStatus: derivedStatus.visibleStatus,
            productionStatus: derivedStatus.productionStatus,
            shipmentStatus: activeShipment?.status ?? null,
            hasActiveShipment: !!activeShipment,
            hasShipmentIssue: activeShipment?.status === 'Failed / Issue',
            canMarkReadyToShip: derivedStatus.canMarkReadyToShip,
            canCreateShipment: derivedStatus.visibleStatus === 'Ready to Ship' && !activeShipment,
            canCompleteOrder: order.status !== 'Completed' &&
                order.status !== 'Cancelled' &&
                derivedStatus.visibleStatus === 'Delivered' &&
                paymentStatus === 'Paid',
        };
    }
    async enrichOrders(orders) {
        return Promise.all(orders.map((order) => this.enrichOrder(order)));
    }
    getOrderPaymentStatus(totalAmount, paidAmount) {
        if (paidAmount <= 0) {
            return 'Not paid';
        }
        return paidAmount + 0.000001 >= totalAmount ? 'Paid' : 'Partially paid';
    }
    async getLinkedProductionJobsForOrder(orderId, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        return this.productionJobModel
            .find({
            companyId,
            $or: [
                { orderId },
                { 'relatedOrders.orderId': orderId },
            ],
        })
            .lean();
    }
    async getPrimaryShipmentForOrder(orderId, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        return this.shipmentModel
            .findOne({
            companyId,
            orderId,
            status: { $ne: 'Cancelled' },
        })
            .sort({ id: -1 })
            .lean();
    }
    getProductionStatus(productionJobs) {
        if (productionJobs.length === 0) {
            return 'None';
        }
        if (productionJobs.some((job) => job.status === 'Pending')) {
            return 'Pending';
        }
        if (productionJobs.some((job) => job.status === 'In Progress')) {
            return 'In Progress';
        }
        return 'Completed';
    }
    getDerivedOrderStatus(order, productionJobs, activeShipment) {
        const productionStatus = this.getProductionStatus(productionJobs);
        if (order.status === 'Cancelled') {
            return { visibleStatus: 'Cancelled', productionStatus, canMarkReadyToShip: false };
        }
        if (order.status === 'Completed') {
            return { visibleStatus: 'Completed', productionStatus, canMarkReadyToShip: false };
        }
        if (activeShipment?.status === 'Delivered') {
            return { visibleStatus: 'Delivered', productionStatus, canMarkReadyToShip: false };
        }
        if (activeShipment?.status === 'Shipped') {
            return { visibleStatus: 'Shipped', productionStatus, canMarkReadyToShip: false };
        }
        if (productionStatus === 'Pending') {
            return { visibleStatus: 'Pending Production', productionStatus, canMarkReadyToShip: false };
        }
        if (productionStatus === 'In Progress') {
            return { visibleStatus: 'In Production', productionStatus, canMarkReadyToShip: false };
        }
        if (order.status === 'Ready to Ship') {
            return { visibleStatus: 'Ready to Ship', productionStatus, canMarkReadyToShip: false };
        }
        if (productionStatus === 'Completed') {
            return { visibleStatus: 'Production Done', productionStatus, canMarkReadyToShip: true };
        }
        return { visibleStatus: 'Pending', productionStatus, canMarkReadyToShip: true };
    }
    async getPaidAmountForOrder(order, records) {
        const companyId = order.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const orderCurrency = (0, currency_constants_1.normalizeCurrency)(order.currency, currency_constants_1.DEFAULT_CURRENCY);
        const paymentRecords = records ??
            (await this.financialRecordsService.getSourceRecordsForCompany(companyId, 'Order', order.id)).filter((record) => record.type === 'Income');
        let paidAmount = 0;
        for (const record of paymentRecords) {
            if (record.status === 'Cancelled') {
                continue;
            }
            const recordCurrency = (0, currency_constants_1.normalizeCurrency)(record.currency, orderCurrency);
            if (recordCurrency === orderCurrency) {
                paidAmount += Number(record.amount ?? 0);
                continue;
            }
            const conversion = await this.exchangeRatesService.convertAmount(companyId, Number(record.amount ?? 0), recordCurrency, orderCurrency, record.recordDate);
            if (!conversion.rateMissing && conversion.convertedAmount != null) {
                paidAmount += conversion.convertedAmount;
            }
        }
        return (0, currency_constants_1.roundMoney)(paidAmount);
    }
    async validateCreatedByUser(createdByUserId, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        const user = await this.userModel
            .findOne({ id: createdByUserId, companyId })
            .lean();
        if (!user) {
            throw new common_1.NotFoundException('Selected order creator was not found.');
        }
    }
    async buildOrderData(createOrderDto, companyId = company_constants_1.DEFAULT_COMPANY_ID, existingCustomerId) {
        const customer = await this.customerModel
            .findOne({ id: createOrderDto.customerId, companyId })
            .lean();
        if (!customer) {
            throw new common_1.NotFoundException('Selected customer was not found.');
        }
        if (customer.status !== 'Active' && customer.id !== existingCustomerId) {
            throw new common_1.BadRequestException('Choose an active customer for this order.');
        }
        const productIds = Array.from(new Set(createOrderDto.items.map((item) => item.productId)));
        const fulfillmentLocation = await this.stockLocationsService.getLocationOrDefault(companyId, createOrderDto.fulfillmentLocationId);
        const products = await this.productModel
            .find({ companyId, id: { $in: productIds }, itemType: 'Product' })
            .lean();
        const productById = new Map(products.map((product) => [product.id, product]));
        const currency = (0, currency_constants_1.normalizeCurrency)(createOrderDto.currency, currency_constants_1.DEFAULT_CURRENCY);
        const items = await Promise.all(createOrderDto.items.map(async (item) => {
            const product = productById.get(item.productId);
            if (!product) {
                throw new common_1.NotFoundException(`Product with ID ${item.productId} was not found.`);
            }
            const quantity = Number(item.quantity);
            if (!(0, item_unit_utils_1.isValidQuantityForUnit)(quantity, product.unit)) {
                throw new common_1.BadRequestException((0, item_unit_utils_1.getQuantityValidationMessage)(product.unit));
            }
            const normalizedQuantity = (0, item_unit_utils_1.roundQuantityForUnit)(quantity, product.unit);
            const productCurrency = (0, currency_constants_1.normalizeCurrency)(product.priceCurrency, currency_constants_1.DEFAULT_CURRENCY);
            const productUnitPrice = (0, currency_constants_1.roundMoney)(Number(product.price ?? 0));
            const linePriceConversion = await this.exchangeRatesService.convertAmount(companyId, productUnitPrice, productCurrency, currency, createOrderDto.orderDate);
            if (linePriceConversion.rateMissing ||
                linePriceConversion.convertedAmount == null) {
                throw new common_1.BadRequestException(`Exchange rate from ${productCurrency} to ${currency} is missing.`);
            }
            const unitPrice = linePriceConversion.convertedAmount;
            return {
                productId: item.productId,
                productName: item.productName,
                sku: item.sku,
                productUnit: (0, item_unit_utils_1.normalizeItemUnit)(product.unit),
                quantity: normalizedQuantity,
                unitPrice,
                lineTotal: (0, currency_constants_1.roundMoney)(normalizedQuantity * unitPrice),
                currency,
                originalUnitPrice: productCurrency === currency ? null : linePriceConversion.originalAmount,
                originalCurrency: productCurrency === currency ? null : productCurrency,
            };
        }));
        const totalAmount = (0, currency_constants_1.roundMoney)(items.reduce((sum, item) => sum + item.lineTotal, 0));
        const conversion = await this.exchangeRatesService.convertToBase(companyId, totalAmount, currency, createOrderDto.orderDate);
        const lineConversionRate = conversion.exchangeRateUsed;
        return {
            customerId: customer.id,
            customerName: customer.name,
            orderDate: createOrderDto.orderDate,
            fulfillmentLocationId: fulfillmentLocation.id,
            totalAmount,
            currency: conversion.currency,
            baseCurrency: conversion.baseCurrency,
            baseCurrencyAmount: conversion.baseCurrencyAmount,
            exchangeRateUsed: conversion.exchangeRateUsed,
            exchangeRateMissing: conversion.rateMissing,
            items: items.map((item) => ({
                ...item,
                baseCurrencyAmount: lineConversionRate == null
                    ? null
                    : (0, currency_constants_1.roundMoney)(item.lineTotal * lineConversionRate),
                exchangeRateUsed: lineConversionRate,
            })),
        };
    }
    aggregateStockItems(items) {
        const stockMap = new Map();
        for (const item of items) {
            const currentQuantity = stockMap.get(item.productId) ?? 0;
            stockMap.set(item.productId, currentQuantity + item.quantity);
        }
        return Array.from(stockMap.entries()).map(([productId, quantity]) => ({
            productId,
            quantity,
        }));
    }
    async ensureEnoughStock(items, companyId = company_constants_1.DEFAULT_COMPANY_ID, locationId) {
        const location = await this.stockLocationsService.getLocationOrDefault(companyId, locationId);
        for (const item of items) {
            const product = await this.productModel.findOne({
                id: item.productId,
                companyId,
                itemType: 'Product',
            });
            if (!product) {
                throw new common_1.NotFoundException(`Product with ID ${item.productId} was not found.`);
            }
            const available = await this.stockLocationsService.getAvailableQuantity(companyId, item.productId, location.id);
            if (available.quantity < item.quantity) {
                throw new common_1.BadRequestException(`Not enough stock for ${product.name} in ${location.name}. Available: ${available.quantity} ${(0, item_unit_utils_1.normalizeItemUnit)(product.unit)}, requested: ${item.quantity} ${(0, item_unit_utils_1.normalizeItemUnit)(product.unit)}.`);
            }
        }
    }
    async applyStockChange(items, mode, context) {
        const companyId = context?.actor.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const appliedProducts = [];
        const createdMovementIds = [];
        try {
            for (const item of items) {
                if (item.quantity <= 0) {
                    continue;
                }
                const product = await this.productModel.findOne({
                    id: item.productId,
                    companyId,
                    itemType: 'Product',
                });
                if (!product) {
                    throw new common_1.NotFoundException(`Product with ID ${item.productId} was not found.`);
                }
                const stockBefore = product.stock;
                const previousStatus = product.status;
                const balanceChange = await this.stockLocationsService.adjustStockBalance({
                    companyId,
                    itemId: item.productId,
                    locationId: context?.locationId,
                    quantityChange: mode === 'decrease' ? -item.quantity : item.quantity,
                });
                const savedProduct = balanceChange.item;
                appliedProducts.push({
                    productId: savedProduct.id,
                    stockBefore,
                    previousStatus,
                    locationId: balanceChange.location.id,
                    quantityChange: mode === 'decrease' ? -item.quantity : item.quantity,
                });
                if (context) {
                    const movement = await this.inventoryMovementsService.createMovement({
                        itemId: savedProduct.id,
                        itemName: savedProduct.name,
                        itemType: 'Product',
                        itemUnit: (0, item_unit_utils_1.normalizeItemUnit)(savedProduct.unit),
                        movementType: mode === 'decrease' ? 'Order Completed' : 'Order Reopened',
                        quantityChange: mode === 'decrease' ? -item.quantity : item.quantity,
                        stockBefore: balanceChange.locationStockBefore,
                        stockAfter: balanceChange.locationStockAfter,
                        locationId: balanceChange.location.id,
                        locationName: balanceChange.location.name,
                        reason: mode === 'decrease' ? 'Order ready to ship' : 'Order stock restored',
                        message: mode === 'decrease'
                            ? `${savedProduct.name} was prepared from ${balanceChange.location.name} for ${context.orderNumber}.`
                            : `${savedProduct.name} was restored to ${balanceChange.location.name} from ${context.orderNumber}.`,
                        relatedEntityType: 'order',
                        relatedEntityId: context.orderId,
                        actorUserId: context.actor.id,
                        actorName: context.actor.name,
                        companyId,
                    });
                    createdMovementIds.push(movement.id);
                }
            }
        }
        catch (error) {
            for (const product of appliedProducts.reverse()) {
                await this.stockLocationsService.adjustStockBalance({
                    companyId,
                    itemId: product.productId,
                    locationId: product.locationId,
                    quantityChange: -product.quantityChange,
                });
                await this.productModel.updateOne({ id: product.productId, companyId, itemType: 'Product' }, { $set: { status: product.previousStatus } });
            }
            await this.inventoryMovementsService.removeMovementsByIds(createdMovementIds);
            throw error;
        }
    }
    getCompletedOrderStockDeltas(previousItems, newItems) {
        const previousByProductId = new Map(previousItems.map((item) => [item.productId, item.quantity]));
        const newByProductId = new Map(newItems.map((item) => [item.productId, item.quantity]));
        const productIds = new Set([
            ...previousByProductId.keys(),
            ...newByProductId.keys(),
        ]);
        const itemsToDecrease = [];
        const itemsToIncrease = [];
        for (const productId of productIds) {
            const previousQuantity = previousByProductId.get(productId) ?? 0;
            const newQuantity = newByProductId.get(productId) ?? 0;
            const delta = newQuantity - previousQuantity;
            if (delta > 0) {
                itemsToDecrease.push({ productId, quantity: delta });
            }
            if (delta < 0) {
                itemsToIncrease.push({ productId, quantity: Math.abs(delta) });
            }
        }
        return { itemsToDecrease, itemsToIncrease };
    }
    async ensureCanCompleteOrder(orderId, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        const linkedProductionJob = await this.productionJobModel
            .findOne({
            companyId,
            $or: [{ orderId }, { 'relatedOrders.orderId': orderId }],
        })
            .lean();
        if (linkedProductionJob && linkedProductionJob.status !== 'Completed') {
            throw new common_1.BadRequestException('Order cannot be completed until the linked production job is completed.');
        }
    }
    async ensureOrderFullyPaidForCompletion(order) {
        const totalAmount = (0, currency_constants_1.roundMoney)(Number(order.totalAmount ?? 0));
        const paidAmount = await this.getPaidAmountForOrder(order);
        const remainingAmount = Math.max(0, (0, currency_constants_1.roundMoney)(totalAmount - paidAmount));
        if (paidAmount + 0.000001 >= totalAmount) {
            return;
        }
        const currency = (0, currency_constants_1.normalizeCurrency)(order.currency, currency_constants_1.DEFAULT_CURRENCY);
        throw new common_1.BadRequestException(`This order cannot be completed until it is fully paid. Total: ${totalAmount} ${currency}, Paid: ${paidAmount} ${currency}, Remaining: ${remainingAmount} ${currency}.`);
    }
    async ensureRelatedTasksCompletedForOrder(orderId, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        const relatedTasks = await this.getRelatedTasksForOrder(orderId, companyId);
        const hasIncompleteTask = relatedTasks.some((task) => task.status !== 'Completed');
        if (hasIncompleteTask) {
            throw new common_1.BadRequestException('Order cannot be completed until all related tasks are completed.');
        }
    }
    async getRelatedTasksForOrder(orderId, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        const linkedProductionJobs = await this.productionJobModel
            .find({ orderId, companyId })
            .lean();
        const linkedProductionJobIds = linkedProductionJobs.map((job) => job.id);
        const relatedTaskQueries = [{ orderId }];
        if (linkedProductionJobIds.length > 0) {
            relatedTaskQueries.push({
                productionJobId: { $in: linkedProductionJobIds },
            });
        }
        const relatedTasks = await this.taskModel
            .find({ companyId, $or: relatedTaskQueries })
            .lean();
        const relatedTasksById = new Map(relatedTasks.map((task) => [task.id, task]));
        return Array.from(relatedTasksById.values());
    }
    async notifyOrderStatusChanged(previousOrder, updatedOrder, actorUserId) {
        if (previousOrder.status === updatedOrder.status) {
            return;
        }
        const wasReopened = previousOrder.status === 'Completed' &&
            updatedOrder.status !== 'Completed';
        if (wasReopened) {
            const linkedProductionJobs = await this.productionJobModel
                .find({
                orderId: updatedOrder.id,
                companyId: updatedOrder.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            })
                .lean();
            const relatedTasks = await this.getRelatedTasksForOrder(updatedOrder.id, updatedOrder.companyId ?? company_constants_1.DEFAULT_COMPANY_ID);
            await this.notificationsService.createForRecipients([
                updatedOrder.createdByUserId,
                ...linkedProductionJobs.map((job) => job.createdByUserId),
                ...relatedTasks.flatMap((task) => [
                    task.assignedUserId,
                    task.assignedByUserId,
                ]),
            ], {
                actorUserId,
                title: 'An order was reopened',
                message: `${updatedOrder.orderNumber} was reopened and is now ${updatedOrder.status}.`,
                type: 'order',
                relatedEntityType: 'order',
                relatedEntityId: updatedOrder.id,
            });
            return;
        }
        await this.notificationsService.createNotification({
            recipientUserId: updatedOrder.createdByUserId,
            actorUserId,
            title: 'An order you created was updated',
            message: `${updatedOrder.orderNumber} is now ${updatedOrder.status}.`,
            type: 'order',
            relatedEntityType: 'order',
            relatedEntityId: updatedOrder.id,
        });
    }
    getOrderActivityLinks(order) {
        return {
            relatedOrderId: order.id,
            metadata: {
                entityLabel: order.orderNumber,
            },
        };
    }
    async logOrderCreated(order, actor) {
        await this.activityLogService.createActivity({
            actorUserId: actor.id,
            actorName: actor.name,
            actionType: 'order.created',
            title: 'Order created',
            message: `${order.orderNumber} was created for ${order.customerName}.`,
            entityType: 'order',
            entityId: order.id,
            ...this.getOrderActivityLinks(order),
        });
    }
    async logOrderDeleted(order, actor) {
        await this.activityLogService.createActivity({
            actorUserId: actor.id,
            actorName: actor.name,
            actionType: 'order.deleted',
            title: 'Order deleted',
            message: `${order.orderNumber} was deleted.`,
            entityType: 'order',
            entityId: order.id,
            ...this.getOrderActivityLinks(order),
        });
    }
    async logOrderCancelled(order, actor, reason) {
        await this.activityLogService.createActivity({
            actorUserId: actor.id,
            actorName: actor.name,
            actionType: 'order.cancelled',
            title: 'Order cancelled',
            message: reason
                ? `${order.orderNumber} was cancelled. Reason: ${reason}`
                : `${order.orderNumber} was cancelled.`,
            entityType: 'order',
            entityId: order.id,
            ...this.getOrderActivityLinks(order),
        });
    }
    async logOrderCancellationUndone(order, actor) {
        await this.activityLogService.createActivity({
            actorUserId: actor.id,
            actorName: actor.name,
            actionType: 'order.cancelUndo',
            title: 'Order cancellation undone',
            message: `${order.orderNumber} cancellation was undone and the order returned to ${order.status}.`,
            entityType: 'order',
            entityId: order.id,
            ...this.getOrderActivityLinks(order),
        });
    }
    async logOrderPreparedStockReversed(order, actor) {
        await this.activityLogService.createActivity({
            actorUserId: actor.id,
            actorName: actor.name,
            actionType: 'order.preparedStockReversed',
            title: 'Prepared stock reversed',
            message: `${order.orderNumber} prepared stock was reversed during cancellation.`,
            entityType: 'order',
            entityId: order.id,
            ...this.getOrderActivityLinks(order),
        });
    }
    async cancelDirectOrderTasks(order, actor, reason) {
        const companyId = actor.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const tasks = await this.taskModel
            .find({
            companyId,
            orderId: order.id,
            productionJobId: null,
            status: { $nin: ['Completed', 'Cancelled'] },
        })
            .lean();
        for (const task of tasks) {
            await this.taskModel.updateOne({ id: task.id, companyId }, { $set: { status: 'Cancelled' } });
            const reasonText = reason ? ` Reason: ${reason}` : '';
            await this.notificationsService.createForRecipients([task.assignedUserId, task.assignedByUserId], {
                actorUserId: actor.id,
                title: 'Task cancelled',
                message: `Task cancelled because order ${order.orderNumber} was cancelled.${reasonText}`,
                type: 'task',
                relatedEntityType: 'task',
                relatedEntityId: task.id,
            });
            await this.activityLogService.createActivity({
                actorUserId: actor.id,
                actorName: actor.name,
                actionType: 'task.cancelled',
                title: 'Task cancelled',
                message: `${task.title} was cancelled because ${order.orderNumber} was cancelled.${reasonText}`,
                entityType: 'task',
                entityId: task.id,
                relatedOrderId: order.id,
                metadata: { orderNumber: order.orderNumber },
            });
        }
    }
    async markCompletedProductionJobLinkedOrderCancelled(productionJob, order, actor, reason, cancelledAt) {
        const companyId = actor.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const existingNotes = productionJob.cancelledLinkedOrders ?? [];
        const nextNotes = [
            ...existingNotes.filter((entry) => entry.orderId !== order.id),
            {
                orderId: order.id,
                orderNumber: order.orderNumber,
                cancelledAt,
                reason,
            },
        ];
        await this.productionJobModel.updateOne({ id: productionJob.id, companyId }, { $set: { cancelledLinkedOrders: nextNotes } });
        await this.activityLogService.createActivity({
            actorUserId: actor.id,
            actorName: actor.name,
            actionType: 'productionJob.linkedOrderCancelled',
            title: 'Linked order cancelled',
            message: `${productionJob.jobNumber} remains completed; linked order ${order.orderNumber} was cancelled and produced stock stays in inventory.`,
            entityType: 'productionJob',
            entityId: productionJob.id,
            relatedOrderId: order.id,
            relatedProductionJobId: productionJob.id,
            metadata: {
                orderNumber: order.orderNumber,
                reason,
            },
        });
    }
    async logOrderUpdateEvents(previousOrder, updatedOrder, actor) {
        const statusChanged = previousOrder.status !== updatedOrder.status;
        const wasReopened = previousOrder.status === 'Completed' &&
            updatedOrder.status !== 'Completed';
        const detailsChanged = previousOrder.customerId !== updatedOrder.customerId ||
            previousOrder.customerName !== updatedOrder.customerName ||
            previousOrder.orderDate !== updatedOrder.orderDate ||
            previousOrder.totalAmount !== updatedOrder.totalAmount ||
            JSON.stringify(previousOrder.items) !==
                JSON.stringify(updatedOrder.items);
        if (statusChanged) {
            const title = wasReopened
                ? 'Order reopened'
                : updatedOrder.status === 'Completed'
                    ? 'Order marked as completed'
                    : 'Order status changed';
            const message = wasReopened
                ? `${updatedOrder.orderNumber} was reopened and is now ${updatedOrder.status}.`
                : updatedOrder.status === 'Completed'
                    ? `${updatedOrder.orderNumber} was marked as completed.`
                    : `${updatedOrder.orderNumber} changed from ${previousOrder.status} to ${updatedOrder.status}.`;
            await this.activityLogService.createActivity({
                actorUserId: actor.id,
                actorName: actor.name,
                actionType: wasReopened ? 'order.reopened' : 'order.statusChanged',
                title,
                message,
                entityType: 'order',
                entityId: updatedOrder.id,
                ...this.getOrderActivityLinks(updatedOrder),
            });
        }
        if (detailsChanged) {
            await this.activityLogService.createActivity({
                actorUserId: actor.id,
                actorName: actor.name,
                actionType: 'order.updated',
                title: 'Order updated',
                message: `${updatedOrder.orderNumber} details were updated.`,
                entityType: 'order',
                entityId: updatedOrder.id,
                ...this.getOrderActivityLinks(updatedOrder),
            });
        }
    }
    async ensureCanCancelOrder(orderId, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        const activeShipment = await this.getPrimaryShipmentForOrder(orderId, companyId);
        if (activeShipment) {
            throw new common_1.BadRequestException('Order cannot be cancelled while it has an active shipment.');
        }
        await this.ensureNoActiveOrderPayments(orderId, companyId, 'cancelled');
        await this.ensureNoOrderReturns(orderId, companyId, 'cancelled');
    }
    async ensureCanDeleteOrder(order, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        if (order.status !== 'Cancelled') {
            throw new common_1.BadRequestException('Cancel the order before deleting it.');
        }
        await this.ensureNoLinkedProductionJobs(order.id, companyId, 'deleted');
        await this.ensureNoShipments(order.id, companyId, 'deleted');
        await this.ensureNoOrderPaymentRecords(order.id, companyId, 'deleted');
        await this.ensureNoOrderReturns(order.id, companyId, 'deleted');
    }
    async ensureNoLinkedProductionJobs(orderId, companyId = company_constants_1.DEFAULT_COMPANY_ID, action = 'changed') {
        const linkedProductionJob = await this.productionJobModel
            .findOne({
            companyId,
            $or: [{ orderId }, { 'relatedOrders.orderId': orderId }],
        })
            .lean();
        if (linkedProductionJob) {
            throw new common_1.BadRequestException(`Order cannot be ${action} while a linked production job exists.`);
        }
    }
    async ensureNoShipments(orderId, companyId = company_constants_1.DEFAULT_COMPANY_ID, action = 'changed') {
        const shipment = await this.shipmentModel
            .findOne({ orderId, companyId })
            .lean();
        if (shipment) {
            throw new common_1.BadRequestException(`Order cannot be ${action} while shipment history exists.`);
        }
    }
    async ensureNoActiveOrderPayments(orderId, companyId = company_constants_1.DEFAULT_COMPANY_ID, action = 'changed') {
        const payments = (await this.financialRecordsService.getSourceRecordsForCompany(companyId, 'Order', orderId)).filter((record) => record.type === 'Income' && record.status !== 'Cancelled');
        if (payments.length > 0) {
            throw new common_1.BadRequestException(`Order cannot be ${action} while active payment records exist.`);
        }
    }
    async ensureNoOrderPaymentRecords(orderId, companyId = company_constants_1.DEFAULT_COMPANY_ID, action = 'changed') {
        const payments = (await this.financialRecordsService.getSourceRecordsForCompany(companyId, 'Order', orderId)).filter((record) => record.type === 'Income');
        if (payments.length > 0) {
            throw new common_1.BadRequestException(`Order cannot be ${action} while payment records exist.`);
        }
    }
    async ensureNoOrderReturns(orderId, companyId = company_constants_1.DEFAULT_COMPANY_ID, action = 'changed') {
        const customerReturn = await this.returnModel
            .findOne({ orderId, companyId })
            .lean();
        if (customerReturn) {
            throw new common_1.BadRequestException(`Order cannot be ${action} while return records exist.`);
        }
    }
    async findAll(currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanViewModule)(currentUser, 'orders');
        this.ensureCanAccessOrders(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const orders = await this.orderModel.find({ companyId }).sort({ id: 1 }).lean();
        const visibleOrders = (0, order_access_util_1.filterAccessibleOrdersForUser)(currentUser, orders);
        return this.enrichOrders(visibleOrders);
    }
    async getReopenCheck(id, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanViewModule)(currentUser, 'orders');
        this.ensureCanAccessOrders(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const order = await this.orderModel.findOne({ id, companyId }).lean();
        if (!order) {
            throw new common_1.NotFoundException('Order not found.');
        }
        this.ensureCanModifyOrder(currentUser, order);
        if (order.status !== 'Completed') {
            return { requiresRequest: false, message: '' };
        }
        if (order.createdByUserId === currentUser.id) {
            return { requiresRequest: false, message: '' };
        }
        return {
            requiresRequest: true,
            message: 'Send a request so the order creator can review reopening this completed order.',
        };
    }
    async create(createOrderDto, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'orders');
        this.ensureCanWriteOrders(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const lastOrder = await this.orderModel.findOne().sort({ id: -1 }).lean();
        const nextId = await this.countersService.next('orders', lastOrder?.id ?? 0);
        const orderNumber = this.generateOrderNumber(nextId);
        if (createOrderDto.status && createOrderDto.status !== 'Pending') {
            throw new common_1.BadRequestException('New orders must start as Pending. Use workflow actions to progress an order.');
        }
        const orderData = await this.buildOrderData(createOrderDto, companyId);
        const newOrder = new this.orderModel({
            id: nextId,
            companyId,
            orderNumber,
            status: 'Pending',
            ...orderData,
            createdByUserId: currentUser.id,
            createdAt: new Date().toISOString(),
        });
        const savedOrder = await newOrder.save();
        await this.logOrderCreated(savedOrder, currentUser);
        return this.enrichOrder(savedOrder.toObject());
    }
    async update(id, updateOrderDto, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'orders');
        this.ensureCanWriteOrders(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const existingOrder = await this.orderModel
            .findOne({ id, companyId })
            .lean();
        if (!existingOrder) {
            throw new common_1.NotFoundException('Order not found.');
        }
        this.ensureCanModifyOrder(currentUser, existingOrder);
        if (updateOrderDto.customerId !== existingOrder.customerId) {
            throw new common_1.BadRequestException('Order customer cannot be changed after the order is created.');
        }
        const orderData = await this.buildOrderData(updateOrderDto, companyId, existingOrder.customerId);
        if (updateOrderDto.status !== undefined &&
            updateOrderDto.status !== existingOrder.status) {
            throw new common_1.BadRequestException('Order workflow status cannot be changed from the edit form. Use workflow actions.');
        }
        const previousStockItems = this.aggregateStockItems(existingOrder.items);
        const newStockItems = this.aggregateStockItems(updateOrderDto.items);
        const stockMovementContext = {
            orderId: existingOrder.id,
            orderNumber: existingOrder.orderNumber,
            actor: currentUser,
            locationId: updateOrderDto.fulfillmentLocationId ??
                existingOrder.fulfillmentLocationId ??
                null,
        };
        const stockAlreadyDeducted = ['Ready to Ship', 'Completed'].includes(existingOrder.status);
        if (stockAlreadyDeducted) {
            const { itemsToDecrease, itemsToIncrease } = this.getCompletedOrderStockDeltas(previousStockItems, newStockItems);
            await this.ensureEnoughStock(itemsToDecrease, companyId, stockMovementContext.locationId);
            await this.applyStockChange(itemsToIncrease, 'increase', stockMovementContext);
            await this.applyStockChange(itemsToDecrease, 'decrease', stockMovementContext);
        }
        const updatedOrder = await this.orderModel.findOneAndUpdate({ id, companyId }, {
            orderNumber: existingOrder.orderNumber,
            createdByUserId: existingOrder.createdByUserId,
            createdAt: existingOrder.createdAt ?? null,
            ...orderData,
        }, { returnDocument: 'after', runValidators: true });
        if (!updatedOrder) {
            throw new common_1.NotFoundException('Order not found.');
        }
        await this.notifyOrderStatusChanged(existingOrder, updatedOrder, currentUser.id);
        await this.logOrderUpdateEvents(existingOrder, updatedOrder, currentUser);
        return this.enrichOrder(updatedOrder.toObject());
    }
    async recordPayment(id, dto, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'orders');
        this.ensureCanManageOrderPayments(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const order = await this.orderModel.findOne({ id, companyId }).lean();
        if (!order) {
            throw new common_1.NotFoundException('Order not found.');
        }
        if (order.status === 'Cancelled') {
            throw new common_1.BadRequestException('Cancelled orders cannot receive payments.');
        }
        const orderCurrency = (0, currency_constants_1.normalizeCurrency)(order.currency, currency_constants_1.DEFAULT_CURRENCY);
        const paymentCurrency = (0, currency_constants_1.normalizeCurrency)(dto.currency, orderCurrency);
        const paymentDate = dto.paymentDate?.trim();
        const amount = (0, currency_constants_1.roundMoney)(Number(dto.amount));
        if (!paymentDate) {
            throw new common_1.BadRequestException('Payment date is required.');
        }
        if (paymentCurrency !== orderCurrency) {
            throw new common_1.BadRequestException('Payment currency must match the order currency.');
        }
        if (!Number.isFinite(amount) || amount <= 0) {
            throw new common_1.BadRequestException('Payment amount must be greater than 0.');
        }
        const paidAmount = await this.getPaidAmountForOrder(order);
        const remainingAmount = Math.max(0, (0, currency_constants_1.roundMoney)(Number(order.totalAmount ?? 0) - paidAmount));
        if (remainingAmount <= 0) {
            throw new common_1.BadRequestException('This order is already fully paid.');
        }
        if (amount > remainingAmount + 0.000001) {
            throw new common_1.BadRequestException('Payment amount cannot be greater than the remaining amount.');
        }
        const payment = await this.financialRecordsService.createOrderPayment(order, currentUser, {
            amount,
            currency: paymentCurrency,
            paymentDate,
            paymentMethod: dto.paymentMethod,
            note: dto.note,
        });
        await this.activityLogService.createActivity({
            actorUserId: currentUser.id,
            actorName: currentUser.name,
            actionType: 'order.paymentRecorded',
            title: 'Order payment recorded',
            message: `${amount} ${payment.currency} was recorded for ${order.orderNumber}.`,
            entityType: 'order',
            entityId: order.id,
            ...this.getOrderActivityLinks(order),
            companyId,
            metadata: {
                entityLabel: order.orderNumber,
                customerName: order.customerName,
                amount,
                currency: payment.currency,
                financialRecordId: payment.id,
                financialRecordNumber: payment.recordNumber,
            },
        });
        return {
            message: 'Payment recorded.',
            order: await this.enrichOrder(order),
            financialRecord: payment,
        };
    }
    async cancelPayment(id, financialRecordId, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'orders');
        this.ensureCanManageOrderPayments(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const order = await this.orderModel.findOne({ id, companyId }).lean();
        if (!order) {
            throw new common_1.NotFoundException('Order not found.');
        }
        const records = await this.financialRecordsService.getSourceRecordsForCompany(companyId, 'Order', order.id);
        const record = records.find((item) => item.id === financialRecordId && item.type === 'Income');
        if (!record) {
            throw new common_1.NotFoundException('Payment record not found for this order.');
        }
        const cancelledRecord = await this.financialRecordsService.cancel(currentUser, financialRecordId);
        await this.activityLogService.createActivity({
            actorUserId: currentUser.id,
            actorName: currentUser.name,
            actionType: 'order.paymentCancelled',
            title: 'Order payment cancelled',
            message: `${record.recordNumber} was cancelled for ${order.orderNumber}.`,
            entityType: 'order',
            entityId: order.id,
            ...this.getOrderActivityLinks(order),
            companyId,
            metadata: {
                entityLabel: order.orderNumber,
                customerName: order.customerName,
                amount: record.amount,
                currency: record.currency,
                financialRecordId: record.id,
                financialRecordNumber: record.recordNumber,
            },
        });
        return {
            message: 'Payment cancelled.',
            order: await this.enrichOrder(order),
            financialRecord: cancelledRecord,
        };
    }
    async markReadyToShip(id, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'orders');
        this.ensureCanWriteOrders(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const order = await this.orderModel.findOne({ id, companyId }).lean();
        if (!order) {
            throw new common_1.NotFoundException('Order not found.');
        }
        this.ensureCanModifyOrder(currentUser, order);
        if (['Cancelled', 'Completed'].includes(order.status)) {
            throw new common_1.BadRequestException('This order cannot be marked ready to ship.');
        }
        const activeShipment = await this.getPrimaryShipmentForOrder(order.id, companyId);
        if (activeShipment) {
            throw new common_1.BadRequestException('This order already has an active shipment.');
        }
        const productionJobs = await this.getLinkedProductionJobsForOrder(order.id, companyId);
        const derivedStatus = this.getDerivedOrderStatus(order, productionJobs, null);
        if (!derivedStatus.canMarkReadyToShip) {
            throw new common_1.BadRequestException('This order is not ready to be marked ready to ship.');
        }
        const stockItems = this.aggregateStockItems(order.items);
        const locationId = order.fulfillmentLocationId ?? null;
        await this.ensureEnoughStock(stockItems, companyId, locationId);
        await this.applyStockChange(stockItems, 'decrease', {
            orderId: order.id,
            orderNumber: order.orderNumber,
            actor: currentUser,
            locationId,
        });
        let updatedOrder = null;
        try {
            updatedOrder = await this.orderModel.findOneAndUpdate({ id, companyId }, { status: 'Ready to Ship', preparedStockReversedAt: null }, { returnDocument: 'after', runValidators: true }).lean();
        }
        catch (error) {
            await this.applyStockChange(stockItems, 'increase', {
                orderId: order.id,
                orderNumber: order.orderNumber,
                actor: currentUser,
                locationId,
            });
            throw error;
        }
        if (!updatedOrder) {
            await this.applyStockChange(stockItems, 'increase', {
                orderId: order.id,
                orderNumber: order.orderNumber,
                actor: currentUser,
                locationId,
            });
            throw new common_1.NotFoundException('Order not found.');
        }
        await this.notifyOrderStatusChanged(order, updatedOrder, currentUser.id);
        await this.logOrderUpdateEvents(order, updatedOrder, currentUser);
        return {
            message: 'Order marked ready to ship.',
            order: await this.enrichOrder(updatedOrder),
        };
    }
    async completeOrder(id, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'orders');
        this.ensureCanWriteOrders(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const order = await this.orderModel.findOne({ id, companyId }).lean();
        if (!order) {
            throw new common_1.NotFoundException('Order not found.');
        }
        this.ensureCanModifyOrder(currentUser, order);
        if (order.status === 'Cancelled') {
            throw new common_1.BadRequestException('Cancelled orders cannot be completed.');
        }
        if (order.status === 'Completed') {
            return {
                message: 'Order is already completed.',
                order: await this.enrichOrder(order),
            };
        }
        await this.ensureOrderFullyPaidForCompletion(order);
        await this.ensureCanCompleteOrder(order.id, companyId);
        await this.ensureRelatedTasksCompletedForOrder(order.id, companyId);
        const activeShipment = await this.getPrimaryShipmentForOrder(order.id, companyId);
        if (!activeShipment || activeShipment.status !== 'Delivered') {
            throw new common_1.BadRequestException('This order cannot be completed until its shipment is delivered.');
        }
        const updatedOrder = await this.orderModel.findOneAndUpdate({ id, companyId }, { status: 'Completed' }, { returnDocument: 'after', runValidators: true });
        if (!updatedOrder) {
            throw new common_1.NotFoundException('Order not found.');
        }
        await this.notifyOrderStatusChanged(order, updatedOrder, currentUser.id);
        await this.logOrderUpdateEvents(order, updatedOrder, currentUser);
        return {
            message: 'Order completed.',
            order: await this.enrichOrder(updatedOrder.toObject()),
        };
    }
    async cancelOrder(id, dto, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'orders');
        this.ensureCanWriteOrders(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const order = await this.orderModel.findOne({ id, companyId }).lean();
        if (!order) {
            throw new common_1.NotFoundException('Order not found.');
        }
        this.ensureCanModifyOrder(currentUser, order);
        if (order.status === 'Completed') {
            throw new common_1.BadRequestException('Completed orders cannot be cancelled.');
        }
        if (order.status === 'Cancelled') {
            return {
                message: 'Order is already cancelled.',
                order: await this.enrichOrder(order),
            };
        }
        await this.ensureCanCancelOrder(order.id, companyId);
        const reason = dto.reason?.trim() ?? '';
        const now = new Date().toISOString();
        const shouldReversePreparedStock = order.status === 'Ready to Ship' && !order.preparedStockReversedAt;
        const stockItems = this.aggregateStockItems(order.items);
        const stockContext = {
            orderId: order.id,
            orderNumber: order.orderNumber,
            actor: currentUser,
            locationId: order.fulfillmentLocationId ?? null,
        };
        let preparedStockWasReversed = false;
        let updatedOrder = null;
        try {
            if (shouldReversePreparedStock) {
                await this.applyStockChange(stockItems, 'increase', stockContext);
                await this.logOrderPreparedStockReversed(order, currentUser);
                preparedStockWasReversed = true;
            }
            const linkedProductionJobs = await this.getLinkedProductionJobsForOrder(order.id, companyId);
            for (const productionJob of linkedProductionJobs) {
                if (productionJob.status === 'Completed') {
                    await this.markCompletedProductionJobLinkedOrderCancelled(productionJob, order, currentUser, reason, now);
                    continue;
                }
                if (productionJob.status === 'Cancelled') {
                    continue;
                }
                await this.productionJobsService.cancelForOrderCancellation(productionJob.id, currentUser, reason);
            }
            await this.cancelDirectOrderTasks(order, currentUser, reason);
            updatedOrder = await this.orderModel.findOneAndUpdate({ id, companyId }, {
                status: 'Cancelled',
                cancellationPreviousStatus: order.status,
                cancellationReason: reason,
                cancelledAt: now,
                cancelledByUserId: currentUser.id,
                cancelledByName: currentUser.name,
                cancellationUndoneAt: null,
                cancellationUndoneByUserId: null,
                preparedStockReversedAt: shouldReversePreparedStock ? now : null,
            }, { returnDocument: 'after', runValidators: true }).lean();
        }
        catch (error) {
            if (preparedStockWasReversed) {
                await this.applyStockChange(stockItems, 'decrease', stockContext);
            }
            throw error;
        }
        if (!updatedOrder) {
            if (preparedStockWasReversed) {
                await this.applyStockChange(stockItems, 'decrease', stockContext);
            }
            throw new common_1.NotFoundException('Order not found.');
        }
        await this.logOrderCancelled(updatedOrder, currentUser, reason);
        await this.notifyOrderStatusChanged(order, updatedOrder, currentUser.id);
        return {
            message: 'Order cancelled.',
            order: await this.enrichOrder(updatedOrder),
        };
    }
    async undoCancelOrder(id, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'orders');
        this.ensureCanWriteOrders(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const order = await this.orderModel.findOne({ id, companyId }).lean();
        if (!order) {
            throw new common_1.NotFoundException('Order not found.');
        }
        this.ensureCanModifyOrder(currentUser, order);
        if (order.status !== 'Cancelled') {
            throw new common_1.BadRequestException('Only cancelled orders can be restored.');
        }
        const now = new Date().toISOString();
        const updatedOrder = await this.orderModel.findOneAndUpdate({ id, companyId, status: 'Cancelled' }, {
            status: 'Pending',
            cancellationUndoneAt: now,
            cancellationUndoneByUserId: currentUser.id,
            preparedStockReversedAt: null,
        }, { returnDocument: 'after', runValidators: true });
        if (!updatedOrder) {
            throw new common_1.NotFoundException('Order not found.');
        }
        await this.logOrderCancellationUndone(updatedOrder, currentUser);
        await this.notifyOrderStatusChanged(order, updatedOrder, currentUser.id);
        return {
            message: 'Order cancellation undone.',
            order: await this.enrichOrder(updatedOrder.toObject()),
        };
    }
    async remove(id, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'orders');
        this.ensureCanWriteOrders(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const existingOrder = await this.orderModel
            .findOne({ id, companyId })
            .lean();
        if (!existingOrder) {
            throw new common_1.NotFoundException('Order not found.');
        }
        this.ensureCanModifyOrder(currentUser, existingOrder);
        await this.ensureCanDeleteOrder(existingOrder, companyId);
        if (existingOrder.cancellationPreviousStatus === 'Ready to Ship' &&
            !existingOrder.preparedStockReversedAt) {
            throw new common_1.BadRequestException('Prepared stock for this cancelled order has not been reversed. Undo the cancellation and cancel the order again before deleting it.');
        }
        let deleteSucceeded = false;
        try {
            await this.logOrderDeleted(existingOrder, currentUser);
            const deletedOrder = await this.orderModel.findOneAndDelete({
                id,
                companyId,
            }).lean();
            deleteSucceeded = !!deletedOrder;
        }
        catch (error) {
            throw error;
        }
        if (!deleteSucceeded) {
            throw new common_1.NotFoundException('Order not found.');
        }
        return {
            message: 'Order deleted successfully.',
        };
    }
    async reopenFromApprovedRequest(orderId, actorUserId, nextStatus = 'Pending') {
        if (nextStatus === 'Completed' || nextStatus === 'Cancelled') {
            throw new common_1.BadRequestException('Choose a valid status for reopening.');
        }
        const actor = await this.userModel.findOne({ id: actorUserId }).lean();
        if (!actor) {
            throw new common_1.NotFoundException('User not found.');
        }
        const companyId = actor.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const order = await this.orderModel
            .findOne({ id: orderId, companyId })
            .lean();
        if (!order) {
            throw new common_1.NotFoundException('Order not found.');
        }
        if (order.status !== 'Completed') {
            throw new common_1.BadRequestException('This order is already open.');
        }
        const stockItems = this.aggregateStockItems(order.items);
        await this.applyStockChange(stockItems, 'increase', {
            orderId: order.id,
            orderNumber: order.orderNumber,
            actor,
            locationId: order.fulfillmentLocationId ?? null,
        });
        let updatedOrder = null;
        try {
            updatedOrder = await this.orderModel.findOneAndUpdate({ id: orderId, companyId, status: 'Completed' }, { status: nextStatus }, { returnDocument: 'after', runValidators: true });
        }
        catch (error) {
            await this.applyStockChange(stockItems, 'decrease', {
                orderId: order.id,
                orderNumber: order.orderNumber,
                actor,
                locationId: order.fulfillmentLocationId ?? null,
            });
            throw error;
        }
        if (!updatedOrder) {
            await this.applyStockChange(stockItems, 'decrease', {
                orderId: order.id,
                orderNumber: order.orderNumber,
                actor,
                locationId: order.fulfillmentLocationId ?? null,
            });
            throw new common_1.NotFoundException('Order not found.');
        }
        await this.notifyOrderStatusChanged(order, updatedOrder, actor.id);
        await this.logOrderUpdateEvents(order, updatedOrder, actor);
        return updatedOrder;
    }
    async getCurrentUserOrThrow(currentUserIdHeader) {
        const currentUserId = Number(currentUserIdHeader);
        if (!Number.isInteger(currentUserId) || currentUserId < 1) {
            throw new common_1.UnauthorizedException('No logged-in user found.');
        }
        const user = await this.userModel
            .findOne({ id: currentUserId, status: 'Active' })
            .lean();
        if (!user) {
            throw new common_1.UnauthorizedException('Logged-in user was not found or is inactive.');
        }
        return user;
    }
    ensureCanAccessOrders(role) {
        if (!['Admin', 'Manager', 'Sales', 'Worker'].includes(role)) {
            throw new common_1.ForbiddenException('You do not have permission to view orders.');
        }
    }
    ensureCanWriteOrders(role) {
        if (!['Admin', 'Manager', 'Sales'].includes(role)) {
            throw new common_1.ForbiddenException('You do not have permission to manage orders.');
        }
    }
    ensureCanManageOrderPayments(role) {
        if (!['Admin', 'Manager'].includes(role)) {
            throw new common_1.ForbiddenException('You do not have permission to record order payments.');
        }
    }
    ensureCanModifyOrder(currentUser, existingOrder) {
        if (currentUser.role === 'Admin' || currentUser.role === 'Manager') {
            return;
        }
        if (currentUser.role === 'Sales' &&
            existingOrder.createdByUserId === currentUser.id) {
            return;
        }
        throw new common_1.ForbiddenException('You can only modify your own orders.');
    }
    ensureCanDirectlyReopenCompletedOrder(currentUser, existingOrder) {
        if (existingOrder.createdByUserId === currentUser.id) {
            return;
        }
        throw new common_1.BadRequestException('Send a request so the order creator can review reopening this completed order.');
    }
};
exports.OrdersService = OrdersService;
exports.OrdersService = OrdersService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(order_schema_1.Order.name)),
    __param(1, (0, mongoose_1.InjectModel)(product_schema_1.Product.name)),
    __param(2, (0, mongoose_1.InjectModel)(customer_schema_1.Customer.name)),
    __param(3, (0, mongoose_1.InjectModel)(user_schema_1.User.name)),
    __param(4, (0, mongoose_1.InjectModel)(production_job_schema_1.ProductionJob.name)),
    __param(5, (0, mongoose_1.InjectModel)(task_schema_1.Task.name)),
    __param(6, (0, mongoose_1.InjectModel)(shipment_schema_1.Shipment.name)),
    __param(7, (0, mongoose_1.InjectModel)(return_schema_1.CustomerReturn.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        notifications_service_1.NotificationsService,
        activity_log_service_1.ActivityLogService,
        inventory_movements_service_1.InventoryMovementsService,
        counters_service_1.CountersService,
        stock_locations_service_1.StockLocationsService,
        exchange_rates_service_1.ExchangeRatesService,
        financial_records_service_1.FinancialRecordsService,
        production_jobs_service_1.ProductionJobsService])
], OrdersService);
//# sourceMappingURL=orders.service.js.map