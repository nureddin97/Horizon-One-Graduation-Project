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
exports.PurchaseOrdersService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const purchase_order_schema_1 = require("./schemas/purchase-order.schema");
const supplier_schema_1 = require("../suppliers/schemas/supplier.schema");
const product_schema_1 = require("../products/schemas/product.schema");
const user_schema_1 = require("../users/schemas/user.schema");
const notifications_service_1 = require("../notifications/notifications.service");
const activity_log_service_1 = require("../activity-log/activity-log.service");
const inventory_movements_service_1 = require("../inventory-movements/inventory-movements.service");
const item_stock_utils_1 = require("../items/item-stock.utils");
const item_unit_utils_1 = require("../items/item-unit.utils");
const counters_service_1 = require("../counters/counters.service");
const stock_locations_service_1 = require("../stock-locations/stock-locations.service");
const role_constants_1 = require("../auth/role.constants");
const company_constants_1 = require("../companies/company.constants");
const supplier_material_link_schema_1 = require("../supplier-material-links/schemas/supplier-material-link.schema");
const exchange_rates_service_1 = require("../exchange-rates/exchange-rates.service");
const currency_constants_1 = require("../currency/currency.constants");
const financial_records_service_1 = require("../financial-records/financial-records.service");
const accessibility_util_1 = require("../accessibility/accessibility.util");
let PurchaseOrdersService = class PurchaseOrdersService {
    purchaseOrderModel;
    supplierModel;
    itemModel;
    userModel;
    supplierMaterialLinkModel;
    notificationsService;
    activityLogService;
    inventoryMovementsService;
    countersService;
    stockLocationsService;
    exchangeRatesService;
    financialRecordsService;
    constructor(purchaseOrderModel, supplierModel, itemModel, userModel, supplierMaterialLinkModel, notificationsService, activityLogService, inventoryMovementsService, countersService, stockLocationsService, exchangeRatesService, financialRecordsService) {
        this.purchaseOrderModel = purchaseOrderModel;
        this.supplierModel = supplierModel;
        this.itemModel = itemModel;
        this.userModel = userModel;
        this.supplierMaterialLinkModel = supplierMaterialLinkModel;
        this.notificationsService = notificationsService;
        this.activityLogService = activityLogService;
        this.inventoryMovementsService = inventoryMovementsService;
        this.countersService = countersService;
        this.stockLocationsService = stockLocationsService;
        this.exchangeRatesService = exchangeRatesService;
        this.financialRecordsService = financialRecordsService;
    }
    async onModuleInit() {
        const users = await this.userModel.find().lean();
        const defaultOwner = users.find((user) => ['Admin', 'Manager'].includes(user.role)) ??
            users[0] ??
            null;
        const suppliers = await this.supplierModel
            .find()
            .select({ id: 1, name: 1 })
            .lean();
        const supplierNameById = new Map(suppliers.map((supplier) => [supplier.id, supplier.name]));
        const materials = await this.itemModel
            .find({ itemType: 'Material' })
            .select({ id: 1, name: 1, sku: 1, unit: 1 })
            .lean();
        const materialById = new Map(materials.map((item) => [item.id, item]));
        if (defaultOwner) {
            await this.purchaseOrderModel.updateMany({
                $or: [
                    { createdByUserId: { $exists: false } },
                    { createdByUserId: null },
                    { createdByUserId: 0 },
                ],
            }, { $set: { createdByUserId: defaultOwner.id } });
        }
        await this.purchaseOrderModel.updateMany({ notes: { $exists: false } }, { $set: { notes: '' } });
        await this.purchaseOrderModel.updateMany({ expectedDate: { $exists: false } }, { $set: { expectedDate: '' } });
        await this.purchaseOrderModel.updateMany({ totalAmount: { $exists: false } }, { $set: { totalAmount: 0 } });
        await this.purchaseOrderModel.updateMany({ receivedAt: { $exists: false } }, { $set: { receivedAt: null } });
        await this.purchaseOrderModel.updateMany({ approvalHistory: { $exists: false } }, {
            $set: {
                approvalHistory: [],
                submittedAt: null,
                submittedByUserId: null,
                submittedByName: null,
                approvedAt: null,
                approvedByUserId: null,
                approvedByName: null,
                approvalNote: null,
                rejectedAt: null,
                rejectedByUserId: null,
                rejectedByName: null,
                rejectionReason: null,
            },
        });
        await this.purchaseOrderModel.updateMany({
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
        const purchaseOrdersToBackfill = await this.purchaseOrderModel
            .find({
            $or: [
                { supplierName: { $exists: false } },
                {
                    lineItems: { $elemMatch: { receivedQuantity: { $exists: false } } },
                },
                { lineItems: { $elemMatch: { materialUnit: { $exists: false } } } },
                { lineItems: { $elemMatch: { lineTotal: { $exists: false } } } },
                {
                    status: 'Received',
                    lineItems: { $elemMatch: { receivedQuantity: 0 } },
                },
                {
                    status: 'Ordered',
                    lineItems: { $elemMatch: { receivedQuantity: { $gt: 0 } } },
                },
            ],
        })
            .lean();
        await Promise.all(purchaseOrdersToBackfill.map((purchaseOrder) => {
            const nextLineItems = purchaseOrder.lineItems.map((lineItem) => {
                const material = materialById.get(lineItem.materialItemId);
                const quantity = (0, item_stock_utils_1.roundInventoryQuantity)(Number(lineItem.quantity ?? 0));
                const unitPrice = (0, item_stock_utils_1.roundInventoryQuantity)(Number(lineItem.unitPrice ?? 0));
                return {
                    materialItemId: lineItem.materialItemId,
                    materialName: material?.name ?? lineItem.materialName,
                    sku: material?.sku ?? lineItem.sku,
                    materialUnit: (0, item_unit_utils_1.normalizeItemUnit)(material?.unit ?? lineItem.materialUnit),
                    quantity,
                    receivedQuantity: (0, item_stock_utils_1.roundInventoryQuantity)(Number(lineItem.receivedQuantity ??
                        (purchaseOrder.status === 'Received' ? quantity : 0))),
                    unitPrice,
                    lineTotal: (0, item_stock_utils_1.roundInventoryQuantity)(quantity * unitPrice),
                    currency: purchaseOrder.currency ?? currency_constants_1.DEFAULT_CURRENCY,
                };
            });
            const fallbackStatus = purchaseOrder.status === 'Cancelled'
                ? 'Cancelled'
                : purchaseOrder.status === 'Draft'
                    ? 'Draft'
                    : 'Ordered';
            const nextStatus = this.getPurchaseOrderStatusFromLineItems(nextLineItems, fallbackStatus);
            return this.purchaseOrderModel.updateOne({ id: purchaseOrder.id }, {
                $set: {
                    supplierName: supplierNameById.get(purchaseOrder.supplierId) ??
                        purchaseOrder.supplierName ??
                        'Supplier',
                    lineItems: nextLineItems,
                    status: nextStatus,
                    totalAmount: (0, item_stock_utils_1.roundInventoryQuantity)(nextLineItems.reduce((sum, lineItem) => sum + lineItem.lineTotal, 0)),
                    receivedAt: nextStatus === 'Received'
                        ? (purchaseOrder.receivedAt ?? new Date().toISOString())
                        : null,
                },
            });
        }));
        const count = await this.purchaseOrderModel.countDocuments();
        if (count === 0 && suppliers.length > 0) {
            await this.purchaseOrderModel.insertMany([
                {
                    id: 1,
                    companyId: company_constants_1.DEFAULT_COMPANY_ID,
                    purchaseOrderNumber: 'PO-001',
                    supplierId: suppliers[0].id,
                    supplierName: suppliers[0].name,
                    status: 'Ordered',
                    orderDate: '2026-04-28',
                    expectedDate: '2026-05-04',
                    notes: 'Restock main production materials.',
                    createdByUserId: defaultOwner?.id ?? 1,
                    totalAmount: 2150,
                    lineItems: [
                        {
                            materialItemId: 4,
                            materialName: 'Wood Board',
                            sku: 'MAT-001',
                            materialUnit: 'pcs',
                            quantity: 25,
                            receivedQuantity: 0,
                            unitPrice: 86,
                            lineTotal: 2150,
                        },
                    ],
                    receivedAt: null,
                },
            ]);
        }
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
    ensureCanAccessPurchaseOrders(role) {
        if (!(0, role_constants_1.hasRole)(role, [...role_constants_1.MANAGEMENT_ROLES, 'Worker'])) {
            throw new common_1.ForbiddenException('You do not have permission to access purchase orders.');
        }
    }
    ensureCanManagePurchaseOrders(role) {
        if (!(0, role_constants_1.hasRole)(role, role_constants_1.MANAGEMENT_ROLES)) {
            throw new common_1.ForbiddenException('You do not have permission to manage purchase orders.');
        }
    }
    ensureCanReceivePurchaseOrders(role) {
        if (!['Admin', 'Manager', 'Worker'].includes(role)) {
            throw new common_1.ForbiddenException('You do not have permission to receive purchase orders.');
        }
    }
    ensureCanApprovePurchaseOrders(role) {
        if (!['Admin', 'Manager'].includes(role)) {
            throw new common_1.ForbiddenException('You do not have permission to approve purchase orders.');
        }
    }
    ensureCanRevisePurchaseOrder(currentUser, purchaseOrder) {
        if (['Admin', 'Manager'].includes(currentUser.role) ||
            purchaseOrder.createdByUserId === currentUser.id) {
            return;
        }
        throw new common_1.ForbiddenException('You do not have permission to revise this purchase order.');
    }
    createApprovalHistoryEntry(action, user, note = '') {
        return {
            action,
            userId: user.id,
            userName: user.name,
            note: note.trim(),
            createdAt: new Date().toISOString(),
        };
    }
    validatePurchaseOrderReadyForApproval(purchaseOrder) {
        if (!purchaseOrder.lineItems || purchaseOrder.lineItems.length === 0) {
            throw new common_1.BadRequestException('Add at least one material line first.');
        }
        for (const lineItem of purchaseOrder.lineItems) {
            const quantity = Number(lineItem.quantity ?? 0);
            const unitPrice = Number(lineItem.unitPrice ?? 0);
            const expectedLineTotal = this.roundMoney(quantity * unitPrice);
            const storedLineTotal = this.roundMoney(Number(lineItem.lineTotal ?? 0));
            if (quantity <= 0) {
                throw new common_1.BadRequestException('Line quantities must be greater than 0.');
            }
            if (unitPrice <= 0) {
                throw new common_1.BadRequestException('Line unit prices must be greater than 0.');
            }
            if (Math.abs(expectedLineTotal - storedLineTotal) > 0.01) {
                throw new common_1.BadRequestException('Line totals need to be checked before approval.');
            }
        }
        if (purchaseOrder.exchangeRateMissing) {
            throw new common_1.BadRequestException(`Exchange rate from ${purchaseOrder.currency} to ${purchaseOrder.baseCurrency} is missing.`);
        }
    }
    async notifyPurchaseOrderCreator(purchaseOrder, actorUserId, input) {
        await this.notificationsService.createForRecipients([purchaseOrder.createdByUserId], {
            title: input.title,
            message: input.message,
            type: input.type,
            relatedEntityType: 'purchaseOrder',
            relatedEntityId: purchaseOrder.id,
            actorUserId,
        });
    }
    roundMoney(value) {
        return Math.round(value * 100) / 100;
    }
    getReceivedLineCount(lineItems) {
        return lineItems.filter((lineItem) => (0, item_stock_utils_1.roundInventoryQuantity)(lineItem.receivedQuantity) >=
            (0, item_stock_utils_1.roundInventoryQuantity)(lineItem.quantity)).length;
    }
    getPurchaseOrderStatusFromLineItems(lineItems, fallbackStatus) {
        if (lineItems.length === 0) {
            return fallbackStatus;
        }
        const receivedLineCount = this.getReceivedLineCount(lineItems);
        const anyReceived = lineItems.some((lineItem) => (0, item_stock_utils_1.roundInventoryQuantity)(lineItem.receivedQuantity) > 0);
        if (receivedLineCount === lineItems.length) {
            return 'Received';
        }
        if (anyReceived) {
            return 'Partially Received';
        }
        return fallbackStatus;
    }
    generatePurchaseOrderNumber(id) {
        return `PO-${String(id).padStart(3, '0')}`;
    }
    async buildPurchaseOrderData(createPurchaseOrderDto, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        const supplier = await this.supplierModel
            .findOne({ id: createPurchaseOrderDto.supplierId, companyId })
            .lean();
        if (!supplier) {
            throw new common_1.NotFoundException('Selected supplier was not found.');
        }
        if (supplier.status !== 'Active') {
            throw new common_1.BadRequestException('Selected supplier is inactive.');
        }
        const receivingLocation = await this.stockLocationsService.getLocationOrDefault(companyId, createPurchaseOrderDto.receivingLocationId);
        const materialIds = createPurchaseOrderDto.lineItems.map((lineItem) => lineItem.materialItemId);
        const duplicateMaterialIds = materialIds.filter((materialItemId, index) => materialIds.indexOf(materialItemId) !== index);
        if (duplicateMaterialIds.length > 0) {
            throw new common_1.BadRequestException('Add each material only once in a purchase order.');
        }
        const materials = await this.itemModel
            .find({
            companyId,
            id: { $in: materialIds },
            itemType: 'Material',
        })
            .lean();
        const materialById = new Map(materials.map((material) => [material.id, material]));
        const supplierLinks = await this.supplierMaterialLinkModel
            .find({
            companyId,
            supplierId: supplier.id,
            materialItemId: { $in: materialIds },
        })
            .lean();
        const supplierLinkByMaterialId = new Map(supplierLinks.map((link) => [link.materialItemId, link]));
        const firstSupplierCurrency = supplierLinks.find((link) => link.defaultUnitPrice != null)?.defaultUnitPriceCurrency;
        const currency = (0, currency_constants_1.normalizeCurrency)(createPurchaseOrderDto.currency ?? firstSupplierCurrency, currency_constants_1.DEFAULT_CURRENCY);
        const lineItems = await Promise.all(createPurchaseOrderDto.lineItems.map(async (lineItem) => {
            const material = materialById.get(lineItem.materialItemId);
            if (!material) {
                throw new common_1.NotFoundException(`Material with ID ${lineItem.materialItemId} was not found.`);
            }
            const rawQuantity = Number(lineItem.quantity);
            if (!(0, item_unit_utils_1.isValidQuantityForUnit)(rawQuantity, material.unit)) {
                throw new common_1.BadRequestException((0, item_unit_utils_1.getQuantityValidationMessage)(material.unit));
            }
            const quantity = (0, item_unit_utils_1.roundQuantityForUnit)(rawQuantity, material.unit);
            const supplierLink = supplierLinkByMaterialId.get(material.id);
            if (supplierLink?.minimumOrderQuantity != null &&
                quantity < Number(supplierLink.minimumOrderQuantity)) {
                throw new common_1.BadRequestException(`This supplier requires a minimum order quantity of ${supplierLink.minimumOrderQuantity} ${(0, item_unit_utils_1.normalizeItemUnit)(material.unit)}.`);
            }
            const defaultUnitPrice = supplierLink?.defaultUnitPrice != null
                ? supplierLink.defaultUnitPrice
                : Number(material.price ?? 0);
            const defaultUnitPriceCurrency = (0, currency_constants_1.normalizeCurrency)(supplierLink?.defaultUnitPriceCurrency ?? material.priceCurrency, currency_constants_1.DEFAULT_CURRENCY);
            const requestedUnitPrice = Number(lineItem.unitPrice ?? 0);
            let unitPrice = this.roundMoney(requestedUnitPrice);
            let originalUnitPrice = null;
            let originalCurrency = null;
            if (requestedUnitPrice <= 0) {
                const linePriceConversion = await this.exchangeRatesService.convertAmount(companyId, defaultUnitPrice, defaultUnitPriceCurrency, currency, createPurchaseOrderDto.orderDate);
                if (linePriceConversion.rateMissing ||
                    linePriceConversion.convertedAmount == null) {
                    throw new common_1.BadRequestException(`Exchange rate from ${defaultUnitPriceCurrency} to ${currency} is missing.`);
                }
                unitPrice = this.roundMoney(linePriceConversion.convertedAmount);
                originalUnitPrice =
                    defaultUnitPriceCurrency === currency
                        ? null
                        : linePriceConversion.originalAmount;
                originalCurrency =
                    defaultUnitPriceCurrency === currency ? null : defaultUnitPriceCurrency;
            }
            if (unitPrice <= 0) {
                throw new common_1.BadRequestException('Unit price must be greater than 0.');
            }
            const lineTotal = this.roundMoney(quantity * unitPrice);
            const nextLineItem = {
                materialItemId: material.id,
                materialName: material.name,
                sku: material.sku,
                materialUnit: (0, item_unit_utils_1.normalizeItemUnit)(material.unit),
                quantity,
                receivedQuantity: 0,
                unitPrice,
                lineTotal,
                currency,
                originalUnitPrice,
                originalCurrency,
            };
            return nextLineItem;
        }));
        const result = {
            supplierId: supplier.id,
            supplierName: supplier.name,
            orderDate: createPurchaseOrderDto.orderDate,
            expectedDate: createPurchaseOrderDto.expectedDate?.trim() ?? '',
            notes: createPurchaseOrderDto.notes?.trim() ?? '',
            status: createPurchaseOrderDto.status,
            receivingLocationId: receivingLocation.id,
            receivingLocationName: receivingLocation.name,
            lineItems,
            totalAmount: this.roundMoney(lineItems.reduce((sum, lineItem) => sum + lineItem.lineTotal, 0)),
        };
        const conversion = await this.exchangeRatesService.convertToBase(companyId, result.totalAmount, currency, result.orderDate);
        const lineConversionRate = conversion.exchangeRateUsed;
        return {
            ...result,
            currency: conversion.currency,
            baseCurrency: conversion.baseCurrency,
            baseCurrencyAmount: conversion.baseCurrencyAmount,
            exchangeRateUsed: conversion.exchangeRateUsed,
            exchangeRateMissing: conversion.rateMissing,
            lineItems: result.lineItems.map((lineItem) => ({
                ...lineItem,
                baseCurrencyAmount: lineConversionRate == null
                    ? null
                    : this.roundMoney(lineItem.lineTotal * lineConversionRate),
                exchangeRateUsed: lineConversionRate,
            })),
        };
    }
    async refreshMaterialStatus(materialItemId, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        const material = await this.itemModel.findOne({
            id: materialItemId,
            companyId,
            itemType: 'Material',
        });
        if (!material) {
            return;
        }
        material.status = (0, item_stock_utils_1.getInventoryRecordStatus)(material.stock);
        await material.save();
    }
    async notifyManagersAndAdmins(actorUserId, companyId, input) {
        const recipients = await this.userModel
            .find({
            companyId,
            role: { $in: ['Admin', 'Manager'] },
            status: 'Active',
        })
            .select({ id: 1 })
            .lean();
        await this.notificationsService.createForRecipients(recipients.map((recipient) => recipient.id), {
            title: input.title,
            message: input.message,
            type: input.type,
            relatedEntityType: 'purchaseOrder',
            relatedEntityId: input.relatedEntityId,
            actorUserId,
        });
    }
    async findAll(currentUserIdHeader, status = 'All', search = '') {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanViewModule)(currentUser, 'purchaseOrders');
        this.ensureCanAccessPurchaseOrders(currentUser.role);
        const query = {
            companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
        };
        const trimmedSearch = search.trim();
        if (status && status !== 'All') {
            query.status = status;
        }
        if (trimmedSearch) {
            query.$or = [
                { purchaseOrderNumber: { $regex: trimmedSearch, $options: 'i' } },
                { supplierName: { $regex: trimmedSearch, $options: 'i' } },
                { notes: { $regex: trimmedSearch, $options: 'i' } },
                { 'lineItems.materialName': { $regex: trimmedSearch, $options: 'i' } },
            ];
        }
        return this.purchaseOrderModel.find(query).sort({ id: -1 }).lean();
    }
    async create(createPurchaseOrderDto, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'purchaseOrders');
        this.ensureCanManagePurchaseOrders(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const purchaseOrderData = await this.buildPurchaseOrderData(createPurchaseOrderDto, companyId);
        const lastPurchaseOrder = await this.purchaseOrderModel
            .findOne()
            .sort({ id: -1 })
            .lean();
        const nextId = await this.countersService.next('purchaseOrders', lastPurchaseOrder?.id ?? 0);
        const newPurchaseOrder = new this.purchaseOrderModel({
            id: nextId,
            companyId,
            purchaseOrderNumber: this.generatePurchaseOrderNumber(nextId),
            ...purchaseOrderData,
            createdByUserId: currentUser.id,
            receivedAt: null,
        });
        const savedPurchaseOrder = await newPurchaseOrder.save();
        await this.activityLogService.createActivity({
            actorUserId: currentUser.id,
            actorName: currentUser.name,
            actionType: 'purchaseOrder.created',
            title: 'Purchase order created',
            message: `${savedPurchaseOrder.purchaseOrderNumber} was created for ${savedPurchaseOrder.supplierName}.`,
            entityType: 'purchaseOrder',
            entityId: savedPurchaseOrder.id,
            metadata: {
                entityLabel: savedPurchaseOrder.purchaseOrderNumber,
                supplierName: savedPurchaseOrder.supplierName,
            },
        });
        return savedPurchaseOrder;
    }
    async update(id, updatePurchaseOrderDto, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'purchaseOrders');
        this.ensureCanManagePurchaseOrders(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const existingPurchaseOrder = await this.purchaseOrderModel
            .findOne({ id, companyId })
            .lean();
        if (!existingPurchaseOrder) {
            throw new common_1.NotFoundException('Purchase order not found.');
        }
        if (['Cancelled', 'Received', 'Partially Received'].includes(existingPurchaseOrder.status)) {
            throw new common_1.BadRequestException('Purchase orders cannot be edited after receiving has started or after cancellation.');
        }
        const hasReceivedItems = (existingPurchaseOrder.lineItems ?? []).some((lineItem) => (0, item_stock_utils_1.roundInventoryQuantity)(lineItem.receivedQuantity ?? 0) > 0);
        if (hasReceivedItems &&
            updatePurchaseOrderDto.receivingLocationId != null &&
            Number(updatePurchaseOrderDto.receivingLocationId) !==
                Number(existingPurchaseOrder.receivingLocationId)) {
            throw new common_1.BadRequestException('Receiving location cannot be changed after receiving has started.');
        }
        const purchaseOrderData = await this.buildPurchaseOrderData(updatePurchaseOrderDto, companyId);
        const nextStatus = existingPurchaseOrder.status === 'Draft'
            ? purchaseOrderData.status
            : existingPurchaseOrder.status;
        const updatedPurchaseOrder = await this.purchaseOrderModel.findOneAndUpdate({ id, companyId }, {
            ...purchaseOrderData,
            status: nextStatus,
            purchaseOrderNumber: existingPurchaseOrder.purchaseOrderNumber,
            createdByUserId: existingPurchaseOrder.createdByUserId,
            receivedAt: existingPurchaseOrder.receivedAt ?? null,
        }, { returnDocument: 'after', runValidators: true });
        if (!updatedPurchaseOrder) {
            throw new common_1.NotFoundException('Purchase order not found.');
        }
        await this.activityLogService.createActivity({
            actorUserId: currentUser.id,
            actorName: currentUser.name,
            actionType: 'purchaseOrder.updated',
            title: 'Purchase order updated',
            message: `${updatedPurchaseOrder.purchaseOrderNumber} was updated.`,
            entityType: 'purchaseOrder',
            entityId: updatedPurchaseOrder.id,
            metadata: {
                entityLabel: updatedPurchaseOrder.purchaseOrderNumber,
                supplierName: updatedPurchaseOrder.supplierName,
            },
        });
        return updatedPurchaseOrder;
    }
    async remove(id, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'purchaseOrders');
        this.ensureCanManagePurchaseOrders(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const existingPurchaseOrder = await this.purchaseOrderModel
            .findOne({ id, companyId })
            .lean();
        if (!existingPurchaseOrder) {
            throw new common_1.NotFoundException('Purchase order not found.');
        }
        if (!['Draft', 'Cancelled'].includes(existingPurchaseOrder.status)) {
            throw new common_1.BadRequestException('Only draft or cancelled purchase orders can be deleted.');
        }
        const deletedPurchaseOrder = await this.purchaseOrderModel.findOneAndDelete({ id, companyId });
        if (!deletedPurchaseOrder) {
            throw new common_1.NotFoundException('Purchase order not found.');
        }
        await this.activityLogService.createActivity({
            actorUserId: currentUser.id,
            actorName: currentUser.name,
            actionType: 'purchaseOrder.deleted',
            title: 'Purchase order deleted',
            message: `${existingPurchaseOrder.purchaseOrderNumber} was deleted.`,
            entityType: 'purchaseOrder',
            entityId: existingPurchaseOrder.id,
            metadata: {
                entityLabel: existingPurchaseOrder.purchaseOrderNumber,
                supplierName: existingPurchaseOrder.supplierName,
            },
        });
        return {
            message: 'Purchase order deleted successfully.',
        };
    }
    async submitForApproval(id, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'purchaseOrders');
        this.ensureCanManagePurchaseOrders(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const purchaseOrder = await this.purchaseOrderModel
            .findOne({ id, companyId })
            .lean();
        if (!purchaseOrder) {
            throw new common_1.NotFoundException('Purchase order not found.');
        }
        if (purchaseOrder.status !== 'Draft') {
            throw new common_1.BadRequestException('Only draft purchase orders can be submitted for approval.');
        }
        const supplier = await this.supplierModel
            .findOne({
            id: purchaseOrder.supplierId,
            companyId,
        })
            .lean();
        if (!supplier) {
            throw new common_1.BadRequestException('Selected supplier was not found.');
        }
        this.validatePurchaseOrderReadyForApproval(purchaseOrder);
        const historyEntry = this.createApprovalHistoryEntry('Submitted', currentUser);
        const updatedPurchaseOrder = await this.purchaseOrderModel.findOneAndUpdate({ id, companyId, status: 'Draft' }, {
            $set: {
                status: 'Pending Approval',
                submittedAt: historyEntry.createdAt,
                submittedByUserId: currentUser.id,
                submittedByName: currentUser.name,
            },
            $push: { approvalHistory: historyEntry },
        }, { returnDocument: 'after', runValidators: true });
        if (!updatedPurchaseOrder) {
            throw new common_1.NotFoundException('Purchase order not found.');
        }
        await this.activityLogService.createActivity({
            actorUserId: currentUser.id,
            actorName: currentUser.name,
            actionType: 'purchaseOrder.submitted',
            title: 'Purchase order submitted for approval',
            message: `${updatedPurchaseOrder.purchaseOrderNumber} is waiting for approval.`,
            entityType: 'purchaseOrder',
            entityId: updatedPurchaseOrder.id,
            metadata: {
                entityLabel: updatedPurchaseOrder.purchaseOrderNumber,
                supplierName: updatedPurchaseOrder.supplierName,
                oldStatus: 'Draft',
                newStatus: 'Pending Approval',
            },
        });
        await this.notifyManagersAndAdmins(currentUser.id, companyId, {
            title: 'Purchase order submitted for approval',
            message: `${updatedPurchaseOrder.purchaseOrderNumber} from ${updatedPurchaseOrder.supplierName} is waiting for approval.`,
            type: 'purchaseOrder.submitted',
            relatedEntityId: updatedPurchaseOrder.id,
        });
        return updatedPurchaseOrder;
    }
    async approve(id, body, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'purchaseOrders');
        this.ensureCanApprovePurchaseOrders(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const purchaseOrder = await this.purchaseOrderModel
            .findOne({ id, companyId })
            .lean();
        if (!purchaseOrder) {
            throw new common_1.NotFoundException('Purchase order not found.');
        }
        if (purchaseOrder.status !== 'Pending Approval') {
            throw new common_1.BadRequestException('Only purchase orders waiting for approval can be approved.');
        }
        this.validatePurchaseOrderReadyForApproval(purchaseOrder);
        const note = body.note?.trim() ?? '';
        const historyEntry = this.createApprovalHistoryEntry('Approved', currentUser, note);
        const updatedPurchaseOrder = await this.purchaseOrderModel.findOneAndUpdate({ id, companyId, status: 'Pending Approval' }, {
            $set: {
                status: 'Approved',
                approvedAt: historyEntry.createdAt,
                approvedByUserId: currentUser.id,
                approvedByName: currentUser.name,
                approvalNote: note || null,
            },
            $push: { approvalHistory: historyEntry },
        }, { returnDocument: 'after', runValidators: true });
        if (!updatedPurchaseOrder) {
            throw new common_1.NotFoundException('Purchase order not found.');
        }
        await this.activityLogService.createActivity({
            actorUserId: currentUser.id,
            actorName: currentUser.name,
            actionType: 'purchaseOrder.approved',
            title: 'Purchase order approved',
            message: `${updatedPurchaseOrder.purchaseOrderNumber} was approved.`,
            entityType: 'purchaseOrder',
            entityId: updatedPurchaseOrder.id,
            metadata: {
                entityLabel: updatedPurchaseOrder.purchaseOrderNumber,
                supplierName: updatedPurchaseOrder.supplierName,
                note,
                oldStatus: 'Pending Approval',
                newStatus: 'Approved',
            },
        });
        await this.notifyPurchaseOrderCreator(updatedPurchaseOrder, currentUser.id, {
            title: 'Purchase order approved',
            message: `${updatedPurchaseOrder.purchaseOrderNumber} was approved.`,
            type: 'purchaseOrder.approved',
        });
        return updatedPurchaseOrder;
    }
    async reject(id, body, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'purchaseOrders');
        this.ensureCanApprovePurchaseOrders(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const reason = body.reason?.trim() ?? '';
        if (!reason) {
            throw new common_1.BadRequestException('Rejection reason is required.');
        }
        const purchaseOrder = await this.purchaseOrderModel
            .findOne({ id, companyId })
            .lean();
        if (!purchaseOrder) {
            throw new common_1.NotFoundException('Purchase order not found.');
        }
        if (purchaseOrder.status !== 'Pending Approval') {
            throw new common_1.BadRequestException('Only purchase orders waiting for approval can be rejected.');
        }
        const historyEntry = this.createApprovalHistoryEntry('Rejected', currentUser, reason);
        const updatedPurchaseOrder = await this.purchaseOrderModel.findOneAndUpdate({ id, companyId, status: 'Pending Approval' }, {
            $set: {
                status: 'Rejected',
                rejectedAt: historyEntry.createdAt,
                rejectedByUserId: currentUser.id,
                rejectedByName: currentUser.name,
                rejectionReason: reason,
            },
            $push: { approvalHistory: historyEntry },
        }, { returnDocument: 'after', runValidators: true });
        if (!updatedPurchaseOrder) {
            throw new common_1.NotFoundException('Purchase order not found.');
        }
        await this.activityLogService.createActivity({
            actorUserId: currentUser.id,
            actorName: currentUser.name,
            actionType: 'purchaseOrder.rejected',
            title: 'Purchase order rejected',
            message: `${updatedPurchaseOrder.purchaseOrderNumber} was rejected: ${reason}`,
            entityType: 'purchaseOrder',
            entityId: updatedPurchaseOrder.id,
            metadata: {
                entityLabel: updatedPurchaseOrder.purchaseOrderNumber,
                supplierName: updatedPurchaseOrder.supplierName,
                reason,
                oldStatus: 'Pending Approval',
                newStatus: 'Rejected',
            },
        });
        await this.notifyPurchaseOrderCreator(updatedPurchaseOrder, currentUser.id, {
            title: 'Purchase order rejected',
            message: `${updatedPurchaseOrder.purchaseOrderNumber} was rejected: ${reason}`,
            type: 'purchaseOrder.rejected',
        });
        return updatedPurchaseOrder;
    }
    async reopenRejected(id, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'purchaseOrders');
        this.ensureCanManagePurchaseOrders(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const purchaseOrder = await this.purchaseOrderModel
            .findOne({ id, companyId })
            .lean();
        if (!purchaseOrder) {
            throw new common_1.NotFoundException('Purchase order not found.');
        }
        if (purchaseOrder.status !== 'Rejected') {
            throw new common_1.BadRequestException('Only rejected purchase orders can be revised.');
        }
        this.ensureCanRevisePurchaseOrder(currentUser, purchaseOrder);
        const historyEntry = this.createApprovalHistoryEntry('Reopened', currentUser, 'Reopened for revision');
        const updatedPurchaseOrder = await this.purchaseOrderModel.findOneAndUpdate({ id, companyId, status: 'Rejected' }, {
            $set: {
                status: 'Draft',
            },
            $push: { approvalHistory: historyEntry },
        }, { returnDocument: 'after', runValidators: true });
        if (!updatedPurchaseOrder) {
            throw new common_1.NotFoundException('Purchase order not found.');
        }
        await this.activityLogService.createActivity({
            actorUserId: currentUser.id,
            actorName: currentUser.name,
            actionType: 'purchaseOrder.reopened',
            title: 'Purchase order reopened for revision',
            message: `${updatedPurchaseOrder.purchaseOrderNumber} was reopened for revision.`,
            entityType: 'purchaseOrder',
            entityId: updatedPurchaseOrder.id,
            metadata: {
                entityLabel: updatedPurchaseOrder.purchaseOrderNumber,
                supplierName: updatedPurchaseOrder.supplierName,
                oldStatus: 'Rejected',
                newStatus: 'Draft',
            },
        });
        return updatedPurchaseOrder;
    }
    async markOrdered(id, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'purchaseOrders');
        this.ensureCanApprovePurchaseOrders(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const purchaseOrder = await this.purchaseOrderModel
            .findOne({ id, companyId })
            .lean();
        if (!purchaseOrder) {
            throw new common_1.NotFoundException('Purchase order not found.');
        }
        if (purchaseOrder.status !== 'Approved') {
            throw new common_1.BadRequestException('Only approved purchase orders can be marked as ordered.');
        }
        this.validatePurchaseOrderReadyForApproval(purchaseOrder);
        const historyEntry = this.createApprovalHistoryEntry('Ordered', currentUser);
        const updatedPurchaseOrder = await this.purchaseOrderModel.findOneAndUpdate({ id, companyId, status: 'Approved' }, {
            $set: {
                status: 'Ordered',
            },
            $push: { approvalHistory: historyEntry },
        }, { returnDocument: 'after', runValidators: true });
        if (!updatedPurchaseOrder) {
            throw new common_1.NotFoundException('Purchase order not found.');
        }
        await this.activityLogService.createActivity({
            actorUserId: currentUser.id,
            actorName: currentUser.name,
            actionType: 'purchaseOrder.markedOrdered',
            title: 'Purchase order marked as ordered',
            message: `${updatedPurchaseOrder.purchaseOrderNumber} was marked as ordered.`,
            entityType: 'purchaseOrder',
            entityId: updatedPurchaseOrder.id,
            metadata: {
                entityLabel: updatedPurchaseOrder.purchaseOrderNumber,
                supplierName: updatedPurchaseOrder.supplierName,
                oldStatus: 'Approved',
                newStatus: 'Ordered',
            },
        });
        await this.notifyManagersAndAdmins(currentUser.id, companyId, {
            title: 'Purchase order marked as ordered',
            message: `${updatedPurchaseOrder.purchaseOrderNumber} from ${updatedPurchaseOrder.supplierName} was marked as ordered.`,
            type: 'purchaseOrder.markedOrdered',
            relatedEntityId: updatedPurchaseOrder.id,
        });
        return updatedPurchaseOrder;
    }
    async recordPayment(id, dto, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'purchaseOrders');
        this.ensureCanManagePurchaseOrders(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const purchaseOrder = await this.purchaseOrderModel
            .findOne({ id, companyId })
            .lean();
        if (!purchaseOrder) {
            throw new common_1.NotFoundException('Purchase order not found.');
        }
        if (!['Ordered', 'Partially Received', 'Received'].includes(purchaseOrder.status)) {
            throw new common_1.BadRequestException('Payments can be recorded after a purchase order is ordered.');
        }
        const purchaseOrderCurrency = (0, currency_constants_1.normalizeCurrency)(purchaseOrder.currency, currency_constants_1.DEFAULT_CURRENCY);
        const paymentCurrency = (0, currency_constants_1.normalizeCurrency)(dto.currency, purchaseOrderCurrency);
        const amount = this.roundMoney(Number(dto.amount));
        if (paymentCurrency !== purchaseOrderCurrency) {
            throw new common_1.BadRequestException('Payment currency must match the purchase order currency.');
        }
        if (!Number.isFinite(amount) || amount <= 0) {
            throw new common_1.BadRequestException('Payment amount must be greater than 0.');
        }
        const paidAmount = await this.getPaidAmountForPurchaseOrder(currentUser, purchaseOrder.id, purchaseOrderCurrency);
        const paymentInPurchaseCurrency = await this.exchangeRatesService.convertAmount(companyId, amount, paymentCurrency, purchaseOrderCurrency, dto.paymentDate);
        if (paymentInPurchaseCurrency.rateMissing ||
            paymentInPurchaseCurrency.convertedAmount == null) {
            throw new common_1.BadRequestException(`Exchange rate from ${paymentCurrency} to ${purchaseOrderCurrency} is missing.`);
        }
        const remainingAmount = this.roundMoney(Number(purchaseOrder.totalAmount ?? 0) - paidAmount);
        if (paymentInPurchaseCurrency.convertedAmount > remainingAmount + 0.000001) {
            throw new common_1.BadRequestException('Payment amount cannot be greater than the remaining amount.');
        }
        const payment = await this.financialRecordsService.createPurchaseOrderPayment(purchaseOrder, currentUser, {
            amount,
            currency: paymentCurrency,
            paymentDate: dto.paymentDate,
            paymentMethod: dto.paymentMethod,
            note: dto.note,
        });
        await this.activityLogService.createActivity({
            actorUserId: currentUser.id,
            actorName: currentUser.name,
            actionType: 'purchaseOrder.paymentRecorded',
            title: 'Purchase order payment recorded',
            message: `${this.roundMoney(amount)} ${payment.currency} was recorded for ${purchaseOrder.purchaseOrderNumber}.`,
            entityType: 'purchaseOrder',
            entityId: purchaseOrder.id,
            metadata: {
                entityLabel: purchaseOrder.purchaseOrderNumber,
                supplierName: purchaseOrder.supplierName,
                amount,
                currency: payment.currency,
                financialRecordId: payment.id,
                financialRecordNumber: payment.recordNumber,
            },
            companyId,
        });
        return {
            message: 'Payment recorded.',
            purchaseOrder,
            financialRecord: payment,
        };
    }
    async getPaidAmountForPurchaseOrder(currentUser, purchaseOrderId, purchaseOrderCurrency) {
        const records = await this.financialRecordsService.getSourceRecords(currentUser, 'Purchase Order', purchaseOrderId);
        let paidAmount = 0;
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const targetCurrency = (0, currency_constants_1.normalizeCurrency)(purchaseOrderCurrency, currency_constants_1.DEFAULT_CURRENCY);
        for (const record of records) {
            if (record.status === 'Cancelled' || record.type !== 'Purchase') {
                continue;
            }
            const conversion = await this.exchangeRatesService.convertAmount(companyId, Number(record.amount ?? 0), record.currency, targetCurrency, record.recordDate);
            if (conversion.rateMissing || conversion.convertedAmount == null) {
                continue;
            }
            paidAmount += conversion.convertedAmount;
        }
        return this.roundMoney(paidAmount);
    }
    async receive(id, receivePurchaseOrderDto, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'purchaseOrders');
        this.ensureCanReceivePurchaseOrders(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const purchaseOrder = await this.purchaseOrderModel
            .findOne({ id, companyId })
            .lean();
        if (!purchaseOrder) {
            throw new common_1.NotFoundException('Purchase order not found.');
        }
        if (purchaseOrder.status === 'Received') {
            throw new common_1.BadRequestException('This purchase order has already been received.');
        }
        if (purchaseOrder.status === 'Cancelled') {
            throw new common_1.BadRequestException('Cancelled purchase orders cannot be received.');
        }
        if (!['Ordered', 'Partially Received'].includes(purchaseOrder.status)) {
            throw new common_1.BadRequestException('Only ordered or partially received purchase orders can be received into stock.');
        }
        const materialIds = purchaseOrder.lineItems.map((lineItem) => lineItem.materialItemId);
        const materials = await this.itemModel
            .find({ companyId, id: { $in: materialIds }, itemType: 'Material' })
            .lean();
        const materialById = new Map(materials.map((material) => [material.id, material]));
        for (const lineItem of purchaseOrder.lineItems) {
            if (!materialById.has(lineItem.materialItemId)) {
                throw new common_1.NotFoundException(`${lineItem.materialName} is no longer available as a material item.`);
            }
        }
        const receiptByMaterialId = new Map();
        for (const receiptLine of receivePurchaseOrderDto.lineItems) {
            const lineItem = purchaseOrder.lineItems.find((item) => item.materialItemId === receiptLine.materialItemId);
            if (!lineItem) {
                throw new common_1.BadRequestException('Choose materials that belong to this purchase order.');
            }
            const quantityReceived = (0, item_stock_utils_1.roundInventoryQuantity)(receiptLine.quantityReceived);
            const material = materialById.get(lineItem.materialItemId);
            if (!(0, item_unit_utils_1.isValidQuantityForUnit)(quantityReceived, material?.unit)) {
                throw new common_1.BadRequestException((0, item_unit_utils_1.getQuantityValidationMessage)(material?.unit));
            }
            const alreadyReceived = (0, item_stock_utils_1.roundInventoryQuantity)(lineItem.receivedQuantity ?? 0);
            const remainingQuantity = (0, item_stock_utils_1.roundInventoryQuantity)(lineItem.quantity - alreadyReceived);
            const totalReceivingForLine = (0, item_stock_utils_1.roundInventoryQuantity)((receiptByMaterialId.get(lineItem.materialItemId) ?? 0) +
                quantityReceived);
            if (totalReceivingForLine > remainingQuantity) {
                throw new common_1.BadRequestException(`${lineItem.materialName} only has ${remainingQuantity} ${lineItem.materialUnit} left to receive.`);
            }
            receiptByMaterialId.set(lineItem.materialItemId, totalReceivingForLine);
        }
        const appliedReceipts = [];
        const createdMovementIds = [];
        const storedReceivingLocationId = purchaseOrder.receivingLocationId ?? receivePurchaseOrderDto.locationId;
        if (purchaseOrder.receivingLocationId &&
            receivePurchaseOrderDto.locationId != null &&
            Number(receivePurchaseOrderDto.locationId) !==
                Number(purchaseOrder.receivingLocationId)) {
            throw new common_1.BadRequestException('Purchase receiving must use the purchase order receiving location.');
        }
        const receivingLocation = await this.stockLocationsService.getLocationOrDefault(companyId, storedReceivingLocationId ?? null);
        try {
            for (const [materialItemId, quantity] of receiptByMaterialId.entries()) {
                const lineItem = purchaseOrder.lineItems.find((item) => item.materialItemId === materialItemId);
                if (!lineItem) {
                    continue;
                }
                const material = await this.itemModel.findOne({
                    id: materialItemId,
                    companyId,
                    itemType: 'Material',
                });
                if (!material) {
                    throw new common_1.NotFoundException(`${lineItem.materialName} is no longer available as a material item.`);
                }
                const balanceChange = await this.stockLocationsService.adjustStockBalance({
                    companyId,
                    itemId: materialItemId,
                    locationId: receivingLocation.id,
                    quantityChange: quantity,
                });
                appliedReceipts.push({
                    materialItemId,
                    quantity,
                    locationId: receivingLocation.id,
                });
                const movement = await this.inventoryMovementsService.createMovement({
                    itemId: material.id,
                    itemName: material.name,
                    itemType: 'Material',
                    itemUnit: material.unit,
                    movementType: 'Purchase Received',
                    quantityChange: quantity,
                    stockBefore: balanceChange.locationStockBefore,
                    stockAfter: balanceChange.locationStockAfter,
                    locationId: receivingLocation.id,
                    locationName: receivingLocation.name,
                    reason: 'Purchase order received',
                    message: `${material.name} was received into ${receivingLocation.name} from ${purchaseOrder.supplierName} on ${purchaseOrder.purchaseOrderNumber}.`,
                    relatedEntityType: 'purchaseOrder',
                    relatedEntityId: purchaseOrder.id,
                    actorUserId: currentUser.id,
                    actorName: currentUser.name,
                    companyId,
                });
                createdMovementIds.push(movement.id);
            }
        }
        catch (error) {
            for (const receipt of appliedReceipts.reverse()) {
                await this.itemModel.updateOne({
                    id: receipt.materialItemId,
                    companyId,
                    itemType: 'Material',
                }, {
                    $inc: { stock: -receipt.quantity },
                });
                await this.refreshMaterialStatus(receipt.materialItemId, companyId);
            }
            await this.inventoryMovementsService.removeMovementsByIds(createdMovementIds);
            throw error;
        }
        const receivedAt = new Date().toISOString();
        const nextLineItems = purchaseOrder.lineItems.map((lineItem) => ({
            ...lineItem,
            receivedQuantity: (0, item_stock_utils_1.roundInventoryQuantity)(Number(lineItem.receivedQuantity ?? 0) +
                (receiptByMaterialId.get(lineItem.materialItemId) ?? 0)),
        }));
        const nextStatus = this.getPurchaseOrderStatusFromLineItems(nextLineItems, 'Ordered');
        let updatedPurchaseOrder = null;
        try {
            updatedPurchaseOrder = await this.purchaseOrderModel.findOneAndUpdate({ id, companyId }, {
                $set: {
                    status: nextStatus,
                    receivedAt: nextStatus === 'Received' ? receivedAt : null,
                    receivingLocationId: receivingLocation.id,
                    receivingLocationName: receivingLocation.name,
                    lineItems: nextLineItems,
                },
            }, { returnDocument: 'after', runValidators: true });
            if (!updatedPurchaseOrder) {
                throw new common_1.NotFoundException('Purchase order not found.');
            }
        }
        catch (error) {
            for (const receipt of appliedReceipts.reverse()) {
                await this.stockLocationsService.adjustStockBalance({
                    companyId,
                    itemId: receipt.materialItemId,
                    locationId: receipt.locationId,
                    quantityChange: -receipt.quantity,
                });
            }
            await this.inventoryMovementsService.removeMovementsByIds(createdMovementIds);
            throw error;
        }
        await this.activityLogService.createActivity({
            actorUserId: currentUser.id,
            actorName: currentUser.name,
            actionType: 'purchaseOrder.received',
            title: updatedPurchaseOrder.status === 'Received'
                ? 'Purchase order received'
                : 'Purchase order partially received',
            message: updatedPurchaseOrder.status === 'Received'
                ? `${updatedPurchaseOrder.purchaseOrderNumber} was received and stock was updated.`
                : `${updatedPurchaseOrder.purchaseOrderNumber} was partially received and stock was updated.`,
            entityType: 'purchaseOrder',
            entityId: updatedPurchaseOrder.id,
            metadata: {
                entityLabel: updatedPurchaseOrder.purchaseOrderNumber,
                supplierName: updatedPurchaseOrder.supplierName,
            },
        });
        await this.notifyManagersAndAdmins(currentUser.id, companyId, {
            title: updatedPurchaseOrder.status === 'Received'
                ? 'Purchase order received'
                : 'Purchase order partially received',
            message: updatedPurchaseOrder.status === 'Received'
                ? `${updatedPurchaseOrder.purchaseOrderNumber} from ${updatedPurchaseOrder.supplierName} was received and stock was updated.`
                : `${updatedPurchaseOrder.purchaseOrderNumber} from ${updatedPurchaseOrder.supplierName} was partially received and stock was updated.`,
            type: 'purchaseOrder.received',
            relatedEntityId: updatedPurchaseOrder.id,
        });
        return {
            message: 'Stock received successfully.',
            purchaseOrder: updatedPurchaseOrder,
        };
    }
    async reverseReceiving(id, dto, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'purchaseOrders');
        this.ensureCanReceivePurchaseOrders(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const reason = dto.reason.trim();
        if (!reason) {
            throw new common_1.BadRequestException('Reversal reason is required.');
        }
        const purchaseOrder = await this.purchaseOrderModel
            .findOne({ id, companyId })
            .lean();
        if (!purchaseOrder) {
            throw new common_1.NotFoundException('Purchase order not found.');
        }
        if (!['Partially Received', 'Received'].includes(purchaseOrder.status)) {
            throw new common_1.BadRequestException('Only received purchase orders can have receiving reversed.');
        }
        if (!purchaseOrder.receivingLocationId) {
            throw new common_1.BadRequestException('This receiving cannot be reversed because the receiving location is missing.');
        }
        const receivedLines = purchaseOrder.lineItems
            .map((lineItem) => ({
            ...lineItem,
            receivedQuantity: (0, item_stock_utils_1.roundInventoryQuantity)(lineItem.receivedQuantity ?? 0),
        }))
            .filter((lineItem) => lineItem.receivedQuantity > 0);
        if (receivedLines.length === 0) {
            throw new common_1.BadRequestException('There is no received stock to reverse.');
        }
        const receivingLocation = await this.stockLocationsService.getLocationOrDefault(companyId, purchaseOrder.receivingLocationId);
        const materialIds = receivedLines.map((lineItem) => lineItem.materialItemId);
        const materials = await this.itemModel
            .find({ companyId, id: { $in: materialIds }, itemType: 'Material' })
            .lean();
        const materialById = new Map(materials.map((material) => [material.id, material]));
        const appliedReversals = [];
        const createdMovementIds = [];
        try {
            for (const lineItem of receivedLines) {
                const material = materialById.get(lineItem.materialItemId);
                if (!material) {
                    throw new common_1.NotFoundException(`${lineItem.materialName} is no longer available as a material item.`);
                }
                const quantity = (0, item_unit_utils_1.roundQuantityForUnit)(lineItem.receivedQuantity, material.unit);
                const balanceChange = await this.stockLocationsService.adjustStockBalance({
                    companyId,
                    itemId: material.id,
                    locationId: receivingLocation.id,
                    quantityChange: -quantity,
                });
                appliedReversals.push({
                    materialItemId: material.id,
                    quantity,
                    locationId: receivingLocation.id,
                });
                const movement = await this.inventoryMovementsService.createMovement({
                    itemId: material.id,
                    itemName: material.name,
                    itemType: 'Material',
                    itemUnit: material.unit,
                    movementType: 'Purchase Receiving Reversed',
                    quantityChange: -quantity,
                    stockBefore: balanceChange.locationStockBefore,
                    stockAfter: balanceChange.locationStockAfter,
                    locationId: receivingLocation.id,
                    locationName: receivingLocation.name,
                    reason: 'Purchase receiving reversed',
                    message: `${material.name} receiving was reversed from ${receivingLocation.name} on ${purchaseOrder.purchaseOrderNumber}. Reason: ${reason}`,
                    relatedEntityType: 'purchaseOrder',
                    relatedEntityId: purchaseOrder.id,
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
            const nextLineItems = purchaseOrder.lineItems.map((lineItem) => ({
                ...lineItem,
                receivedQuantity: 0,
            }));
            const updatedPurchaseOrder = await this.purchaseOrderModel.findOneAndUpdate({ id, companyId }, {
                $set: {
                    status: 'Ordered',
                    receivedAt: null,
                    receivingLocationId: null,
                    receivingLocationName: null,
                    receivingReversedAt: reversedAt,
                    receivingReversedByUserId: currentUser.id,
                    receivingReversedByName: currentUser.name,
                    receivingReversalReason: reason,
                    lineItems: nextLineItems,
                },
            }, { returnDocument: 'after', runValidators: true });
            if (!updatedPurchaseOrder) {
                throw new common_1.NotFoundException('Purchase order not found.');
            }
            try {
                await this.activityLogService.createActivity({
                    actorUserId: currentUser.id,
                    actorName: currentUser.name,
                    actionType: 'purchaseOrder.receivingReversed',
                    title: 'Purchase receiving reversed',
                    message: `${updatedPurchaseOrder.purchaseOrderNumber} receiving was reversed. Reason: ${reason}`,
                    entityType: 'purchaseOrder',
                    entityId: updatedPurchaseOrder.id,
                    metadata: {
                        entityLabel: updatedPurchaseOrder.purchaseOrderNumber,
                        supplierName: updatedPurchaseOrder.supplierName,
                        locationName: receivingLocation.name,
                        reversalReason: reason,
                    },
                    companyId,
                });
            }
            catch {
            }
            try {
                await this.notifyManagersAndAdmins(currentUser.id, companyId, {
                    title: 'Purchase receiving reversed',
                    message: `${updatedPurchaseOrder.purchaseOrderNumber} receiving was reversed. Reason: ${reason}`,
                    type: 'purchaseOrder.receivingReversed',
                    relatedEntityId: updatedPurchaseOrder.id,
                });
            }
            catch {
            }
            return {
                message: 'Purchase receiving reversed.',
                purchaseOrder: updatedPurchaseOrder,
            };
        }
        catch (error) {
            for (const reversal of appliedReversals.reverse()) {
                await this.stockLocationsService.adjustStockBalance({
                    companyId,
                    itemId: reversal.materialItemId,
                    locationId: reversal.locationId,
                    quantityChange: reversal.quantity,
                });
            }
            await this.inventoryMovementsService.removeMovementsByIds(createdMovementIds);
            throw error;
        }
    }
};
exports.PurchaseOrdersService = PurchaseOrdersService;
exports.PurchaseOrdersService = PurchaseOrdersService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(purchase_order_schema_1.PurchaseOrder.name)),
    __param(1, (0, mongoose_1.InjectModel)(supplier_schema_1.Supplier.name)),
    __param(2, (0, mongoose_1.InjectModel)(product_schema_1.Product.name)),
    __param(3, (0, mongoose_1.InjectModel)(user_schema_1.User.name)),
    __param(4, (0, mongoose_1.InjectModel)(supplier_material_link_schema_1.SupplierMaterialLink.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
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
        financial_records_service_1.FinancialRecordsService])
], PurchaseOrdersService);
//# sourceMappingURL=purchase-orders.service.js.map