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
exports.SuppliersService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const supplier_schema_1 = require("./schemas/supplier.schema");
const user_schema_1 = require("../users/schemas/user.schema");
const purchase_order_schema_1 = require("../purchase-orders/schemas/purchase-order.schema");
const product_schema_1 = require("../products/schemas/product.schema");
const supplier_material_link_schema_1 = require("../supplier-material-links/schemas/supplier-material-link.schema");
const activity_log_service_1 = require("../activity-log/activity-log.service");
const counters_service_1 = require("../counters/counters.service");
const role_constants_1 = require("../auth/role.constants");
const company_constants_1 = require("../companies/company.constants");
const exchange_rates_service_1 = require("../exchange-rates/exchange-rates.service");
const currency_constants_1 = require("../currency/currency.constants");
const accessibility_util_1 = require("../accessibility/accessibility.util");
let SuppliersService = class SuppliersService {
    supplierModel;
    userModel;
    purchaseOrderModel;
    itemModel;
    supplierMaterialLinkModel;
    activityLogService;
    countersService;
    exchangeRatesService;
    constructor(supplierModel, userModel, purchaseOrderModel, itemModel, supplierMaterialLinkModel, activityLogService, countersService, exchangeRatesService) {
        this.supplierModel = supplierModel;
        this.userModel = userModel;
        this.purchaseOrderModel = purchaseOrderModel;
        this.itemModel = itemModel;
        this.supplierMaterialLinkModel = supplierMaterialLinkModel;
        this.activityLogService = activityLogService;
        this.countersService = countersService;
        this.exchangeRatesService = exchangeRatesService;
    }
    async onModuleInit() {
        const users = await this.userModel.find().lean();
        const defaultOwner = users.find((user) => ['Admin', 'Manager'].includes(user.role)) ??
            users[0] ??
            null;
        if (defaultOwner) {
            await this.supplierModel.updateMany({
                $or: [
                    { createdByUserId: { $exists: false } },
                    { createdByUserId: null },
                    { createdByUserId: 0 },
                ],
            }, { $set: { createdByUserId: defaultOwner.id } });
        }
        await this.supplierModel.updateMany({ contactPerson: { $exists: false } }, { $set: { contactPerson: '' } });
        await this.supplierModel.updateMany({ email: { $exists: false } }, { $set: { email: '' } });
        await this.supplierModel.updateMany({ phone: { $exists: false } }, { $set: { phone: '' } });
        await this.supplierModel.updateMany({ address: { $exists: false } }, { $set: { address: '' } });
        await this.supplierModel.updateMany({ notes: { $exists: false } }, { $set: { notes: '' } });
        await this.supplierModel.updateMany({
            $or: [{ status: { $exists: false } }, { status: null }, { status: '' }],
        }, { $set: { status: 'Active' } });
        const count = await this.supplierModel.countDocuments();
        if (count === 0) {
            await this.supplierModel.insertMany([
                {
                    id: 1,
                    companyId: company_constants_1.DEFAULT_COMPANY_ID,
                    name: 'Atlas Textiles',
                    contactPerson: 'Mina Hassan',
                    email: 'mina@atlas-textiles.example',
                    phone: '+90 555 410 1100',
                    address: 'Istanbul Textile Market',
                    notes: 'Main fabric supplier.',
                    status: 'Active',
                    createdByUserId: defaultOwner?.id ?? 1,
                },
                {
                    id: 2,
                    companyId: company_constants_1.DEFAULT_COMPANY_ID,
                    name: 'North Metal Works',
                    contactPerson: 'Can Yilmaz',
                    email: 'sales@northmetal.example',
                    phone: '+90 555 420 2200',
                    address: 'Bursa Industrial Zone',
                    notes: 'Fast turnaround on hardware items.',
                    status: 'Active',
                    createdByUserId: defaultOwner?.id ?? 1,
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
    ensureCanAccessSuppliers(role) {
        if (!(0, role_constants_1.hasRole)(role, [...role_constants_1.MANAGEMENT_ROLES, 'Worker'])) {
            throw new common_1.ForbiddenException('You do not have permission to access suppliers.');
        }
    }
    ensureCanManageSuppliers(role) {
        if (!(0, role_constants_1.hasRole)(role, role_constants_1.MANAGEMENT_ROLES)) {
            throw new common_1.ForbiddenException('You do not have permission to manage suppliers.');
        }
    }
    normalizeSupplierData(input) {
        const name = input.name.trim();
        if (!name) {
            throw new common_1.BadRequestException('Supplier name is required.');
        }
        return {
            name,
            contactPerson: input.contactPerson?.trim() ?? '',
            email: input.email?.trim() ?? '',
            phone: input.phone?.trim() ?? '',
            address: input.address?.trim() ?? '',
            notes: input.notes?.trim() ?? '',
            status: input.status?.trim() || 'Active',
        };
    }
    async ensureUniqueName(name, companyId, excludedId) {
        const existingSupplier = await this.supplierModel
            .findOne({
            name: {
                $regex: `^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`,
                $options: 'i',
            },
            companyId,
            ...(excludedId == null ? {} : { id: { $ne: excludedId } }),
        })
            .lean();
        if (existingSupplier) {
            throw new common_1.ConflictException('A supplier with this name already exists.');
        }
    }
    createEmptyStatusCounts() {
        return {
            Draft: 0,
            'Pending Approval': 0,
            Approved: 0,
            Rejected: 0,
            Ordered: 0,
            'Partially Received': 0,
            Received: 0,
            Cancelled: 0,
        };
    }
    addMoneyTotal(totals, amount, currency) {
        const normalizedCurrency = (0, currency_constants_1.normalizeCurrency)(currency);
        totals.set(normalizedCurrency, (0, currency_constants_1.roundMoney)((totals.get(normalizedCurrency) ?? 0) + Number(amount ?? 0)));
    }
    toMoneyTotals(totals) {
        return Array.from(totals.entries())
            .map(([currency, amount]) => ({ currency, amount: (0, currency_constants_1.roundMoney)(amount) }))
            .sort((left, right) => left.currency.localeCompare(right.currency));
    }
    getDaysBetween(start, end) {
        const startDate = new Date(start);
        const endDate = new Date(end);
        if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
            return null;
        }
        return Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
    }
    async convertTotalsToBase(companyId, totals, baseCurrency) {
        let convertedTotal = 0;
        const missingExchangeRateMap = new Map();
        for (const total of totals) {
            const conversion = await this.exchangeRatesService.convertAmount(companyId, total.amount, total.currency, baseCurrency);
            if (conversion.rateMissing || conversion.convertedAmount == null) {
                const key = `${conversion.fromCurrency}-${conversion.toCurrency}`;
                missingExchangeRateMap.set(key, {
                    fromCurrency: conversion.fromCurrency,
                    toCurrency: conversion.toCurrency,
                });
                continue;
            }
            convertedTotal += conversion.convertedAmount;
        }
        if (missingExchangeRateMap.size > 0) {
            return {
                amount: null,
                missingExchangeRates: Array.from(missingExchangeRateMap.values()),
            };
        }
        return {
            amount: (0, currency_constants_1.roundMoney)(convertedTotal),
            missingExchangeRates: [],
        };
    }
    async buildAnalyticsForSupplier(supplier, companyId) {
        const [purchaseOrders, supplierLinks, materials, baseCurrency] = await Promise.all([
            this.purchaseOrderModel
                .find({ companyId, supplierId: supplier.id })
                .sort({ orderDate: -1, id: -1 })
                .lean(),
            this.supplierMaterialLinkModel
                .find({ companyId, supplierId: supplier.id })
                .sort({ preferredSupplier: -1, materialItemId: 1 })
                .lean(),
            this.itemModel
                .find({ companyId, itemType: 'Material' })
                .select({ id: 1, name: 1, sku: 1, unit: 1 })
                .lean(),
            this.exchangeRatesService.getBaseCurrency(companyId),
        ]);
        const materialById = new Map(materials.map((material) => [material.id, material]));
        const statusCounts = this.createEmptyStatusCounts();
        const orderedTotals = new Map();
        const receivedTotals = new Map();
        const openStatuses = new Set([
            'Draft',
            'Pending Approval',
            'Approved',
            'Ordered',
            'Partially Received',
        ]);
        let onTimeReceivedCount = 0;
        let lateReceivedCount = 0;
        let totalDelayDays = 0;
        for (const purchaseOrder of purchaseOrders) {
            statusCounts[purchaseOrder.status] = (statusCounts[purchaseOrder.status] ?? 0) + 1;
            if (!['Cancelled'].includes(purchaseOrder.status)) {
                this.addMoneyTotal(orderedTotals, purchaseOrder.totalAmount, purchaseOrder.currency ?? baseCurrency);
            }
            const receivedAmount = purchaseOrder.lineItems.reduce((sum, lineItem) => {
                const quantity = Number(lineItem.quantity ?? 0);
                const receivedQuantity = Number(lineItem.receivedQuantity ?? 0);
                if (quantity <= 0 || receivedQuantity <= 0) {
                    return sum;
                }
                const receivedRatio = Math.min(receivedQuantity / quantity, 1);
                return sum + Number(lineItem.lineTotal ?? 0) * receivedRatio;
            }, 0);
            if (receivedAmount > 0) {
                this.addMoneyTotal(receivedTotals, receivedAmount, purchaseOrder.currency ?? baseCurrency);
            }
            if (purchaseOrder.receivedAt && purchaseOrder.expectedDate) {
                const delayDays = this.getDaysBetween(purchaseOrder.expectedDate, purchaseOrder.receivedAt);
                if (delayDays != null && delayDays > 0) {
                    lateReceivedCount += 1;
                    totalDelayDays += delayDays;
                }
                else if (delayDays != null) {
                    onTimeReceivedCount += 1;
                }
            }
        }
        const orderedByCurrency = this.toMoneyTotals(orderedTotals);
        const receivedByCurrency = this.toMoneyTotals(receivedTotals);
        const orderedBaseConversion = await this.convertTotalsToBase(companyId, orderedByCurrency, baseCurrency);
        const receivedBaseConversion = await this.convertTotalsToBase(companyId, receivedByCurrency, baseCurrency);
        const missingExchangeRateMap = new Map();
        for (const missingRate of [
            ...orderedBaseConversion.missingExchangeRates,
            ...receivedBaseConversion.missingExchangeRates,
        ]) {
            missingExchangeRateMap.set(`${missingRate.fromCurrency}-${missingRate.toCurrency}`, missingRate);
        }
        const linkedMaterials = supplierLinks.map((link) => {
            const material = materialById.get(link.materialItemId);
            return {
                materialItemId: link.materialItemId,
                materialName: material?.name ?? link.supplierItemName ?? 'Material',
                materialSku: material?.sku ?? link.supplierItemCode ?? '-',
                materialUnit: material?.unit ?? 'pcs',
                defaultUnitPrice: link.defaultUnitPrice ?? null,
                defaultUnitPriceCurrency: (0, currency_constants_1.normalizeCurrency)(link.defaultUnitPriceCurrency, baseCurrency),
                minimumOrderQuantity: link.minimumOrderQuantity ?? null,
                leadTimeDays: link.leadTimeDays ?? null,
                preferredSupplier: !!link.preferredSupplier,
            };
        });
        const leadTimes = supplierLinks
            .map((link) => Number(link.leadTimeDays))
            .filter((value) => Number.isFinite(value) && value > 0);
        const pendingApprovalPurchaseOrders = statusCounts['Pending Approval'] ?? 0;
        const lateDeliveryCount = lateReceivedCount;
        return {
            totalPurchaseOrders: purchaseOrders.length,
            purchaseOrdersByStatus: statusCounts,
            totalOrderedByCurrency: orderedByCurrency,
            totalReceivedByCurrency: receivedByCurrency,
            baseCurrency,
            orderedBaseCurrencyAmount: orderedBaseConversion.amount,
            receivedBaseCurrencyAmount: receivedBaseConversion.amount,
            missingExchangeRates: Array.from(missingExchangeRateMap.values()),
            openPurchaseOrders: purchaseOrders.filter((purchaseOrder) => openStatuses.has(purchaseOrder.status)).length,
            pendingApprovalPurchaseOrders,
            receivedPurchaseOrders: statusCounts.Received + statusCounts['Partially Received'],
            rejectedOrCancelledPurchaseOrders: statusCounts.Rejected + statusCounts.Cancelled,
            lastPurchaseOrderDate: purchaseOrders[0]?.orderDate ?? null,
            lastReceivedDate: purchaseOrders
                .map((purchaseOrder) => purchaseOrder.receivedAt)
                .filter((value) => !!value)
                .sort((left, right) => right.localeCompare(left))[0] ?? null,
            linkedMaterialCount: supplierLinks.length,
            preferredMaterialCount: supplierLinks.filter((link) => link.preferredSupplier)
                .length,
            averageLeadTimeDays: leadTimes.length === 0
                ? null
                : Math.round((leadTimes.reduce((sum, value) => sum + value, 0) / leadTimes.length) *
                    10) / 10,
            onTimeReceivedCount,
            lateReceivedCount,
            averageDelayDays: lateDeliveryCount === 0
                ? null
                : Math.round((totalDelayDays / lateDeliveryCount) * 10) / 10,
            performanceLabel: purchaseOrders.length === 0
                ? 'No purchases yet'
                : pendingApprovalPurchaseOrders > 0
                    ? 'Has pending approvals'
                    : lateDeliveryCount > 0
                        ? 'Late deliveries'
                        : 'Active supplier',
            recentPurchaseOrders: purchaseOrders.slice(0, 5).map((purchaseOrder) => ({
                id: purchaseOrder.id,
                purchaseOrderNumber: purchaseOrder.purchaseOrderNumber,
                status: purchaseOrder.status,
                orderDate: purchaseOrder.orderDate,
                expectedDate: purchaseOrder.expectedDate,
                receivedAt: purchaseOrder.receivedAt,
                totalAmount: purchaseOrder.totalAmount,
                currency: purchaseOrder.currency ?? baseCurrency,
            })),
            linkedMaterials,
        };
    }
    async findAll(currentUserIdHeader, search = '', status = 'All') {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanViewModule)(currentUser, 'suppliers');
        this.ensureCanAccessSuppliers(currentUser.role);
        const query = {
            companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
        };
        const trimmedSearch = search.trim();
        if (status && status !== 'All') {
            query.status = status;
        }
        if (trimmedSearch) {
            query.$or = [
                { name: { $regex: trimmedSearch, $options: 'i' } },
                { contactPerson: { $regex: trimmedSearch, $options: 'i' } },
                { email: { $regex: trimmedSearch, $options: 'i' } },
                { phone: { $regex: trimmedSearch, $options: 'i' } },
            ];
        }
        const suppliers = await this.supplierModel.find(query).sort({ id: 1 }).lean();
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        return Promise.all(suppliers.map(async (supplier) => ({
            ...supplier,
            analytics: await this.buildAnalyticsForSupplier(supplier, companyId),
        })));
    }
    async findLookup(currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        return this.supplierModel
            .find({ companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID })
            .sort({ name: 1, id: 1 })
            .select({
            id: 1,
            companyId: 1,
            name: 1,
            status: 1,
            contactPerson: 1,
            email: 1,
            phone: 1,
        })
            .lean();
    }
    async create(createSupplierDto, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'suppliers');
        this.ensureCanManageSuppliers(currentUser.role);
        const supplierData = this.normalizeSupplierData(createSupplierDto);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        await this.ensureUniqueName(supplierData.name, companyId);
        const lastSupplier = await this.supplierModel
            .findOne()
            .sort({ id: -1 })
            .lean();
        const nextId = await this.countersService.next('suppliers', lastSupplier?.id ?? 0);
        const newSupplier = new this.supplierModel({
            id: nextId,
            companyId,
            ...supplierData,
            createdByUserId: currentUser.id,
        });
        const savedSupplier = await newSupplier.save();
        await this.activityLogService.createActivity({
            actorUserId: currentUser.id,
            actorName: currentUser.name,
            actionType: 'supplier.created',
            title: 'Supplier created',
            message: `${savedSupplier.name} was added to suppliers.`,
            entityType: 'supplier',
            entityId: savedSupplier.id,
            metadata: {
                entityLabel: savedSupplier.name,
            },
        });
        return savedSupplier;
    }
    async update(id, updateSupplierDto, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'suppliers');
        this.ensureCanManageSuppliers(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const existingSupplier = await this.supplierModel
            .findOne({ id, companyId })
            .lean();
        if (!existingSupplier) {
            throw new common_1.NotFoundException('Supplier not found.');
        }
        const supplierData = this.normalizeSupplierData(updateSupplierDto);
        await this.ensureUniqueName(supplierData.name, companyId, id);
        const updatedSupplier = await this.supplierModel.findOneAndUpdate({ id, companyId }, {
            ...supplierData,
            createdByUserId: existingSupplier.createdByUserId,
        }, { returnDocument: 'after', runValidators: true });
        if (!updatedSupplier) {
            throw new common_1.NotFoundException('Supplier not found.');
        }
        await this.activityLogService.createActivity({
            actorUserId: currentUser.id,
            actorName: currentUser.name,
            actionType: 'supplier.updated',
            title: 'Supplier updated',
            message: `${updatedSupplier.name} supplier details were updated.`,
            entityType: 'supplier',
            entityId: updatedSupplier.id,
            metadata: {
                entityLabel: updatedSupplier.name,
            },
        });
        return updatedSupplier;
    }
    async remove(id, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'suppliers');
        this.ensureCanManageSuppliers(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const existingSupplier = await this.supplierModel
            .findOne({ id, companyId })
            .lean();
        if (!existingSupplier) {
            throw new common_1.NotFoundException('Supplier not found.');
        }
        const linkedPurchaseOrders = await this.purchaseOrderModel.countDocuments({
            supplierId: id,
            companyId,
        });
        if (linkedPurchaseOrders > 0) {
            throw new common_1.ConflictException('This supplier is already used in purchase orders and cannot be deleted.');
        }
        const deletedSupplier = await this.supplierModel.findOneAndDelete({
            id,
            companyId,
        });
        if (!deletedSupplier) {
            throw new common_1.NotFoundException('Supplier not found.');
        }
        await this.activityLogService.createActivity({
            actorUserId: currentUser.id,
            actorName: currentUser.name,
            actionType: 'supplier.deleted',
            title: 'Supplier deleted',
            message: `${existingSupplier.name} was removed from suppliers.`,
            entityType: 'supplier',
            entityId: existingSupplier.id,
            metadata: {
                entityLabel: existingSupplier.name,
            },
        });
        return {
            message: 'Supplier deleted successfully.',
        };
    }
};
exports.SuppliersService = SuppliersService;
exports.SuppliersService = SuppliersService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(supplier_schema_1.Supplier.name)),
    __param(1, (0, mongoose_1.InjectModel)(user_schema_1.User.name)),
    __param(2, (0, mongoose_1.InjectModel)(purchase_order_schema_1.PurchaseOrder.name)),
    __param(3, (0, mongoose_1.InjectModel)(product_schema_1.Product.name)),
    __param(4, (0, mongoose_1.InjectModel)(supplier_material_link_schema_1.SupplierMaterialLink.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        activity_log_service_1.ActivityLogService,
        counters_service_1.CountersService,
        exchange_rates_service_1.ExchangeRatesService])
], SuppliersService);
//# sourceMappingURL=suppliers.service.js.map