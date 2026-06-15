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
exports.GlobalSearchService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const accessibility_util_1 = require("../accessibility/accessibility.util");
const company_constants_1 = require("../companies/company.constants");
const customer_schema_1 = require("../customers/schemas/customer.schema");
const financial_record_schema_1 = require("../financial-records/schemas/financial-record.schema");
const inventory_movement_schema_1 = require("../inventory-movements/schemas/inventory-movement.schema");
const order_schema_1 = require("../orders/schemas/order.schema");
const product_schema_1 = require("../products/schemas/product.schema");
const production_job_schema_1 = require("../production-jobs/schemas/production-job.schema");
const purchase_order_schema_1 = require("../purchase-orders/schemas/purchase-order.schema");
const quotation_schema_1 = require("../quotations/schemas/quotation.schema");
const request_schema_1 = require("../requests/schemas/request.schema");
const return_schema_1 = require("../returns/schemas/return.schema");
const shipment_schema_1 = require("../shipments/schemas/shipment.schema");
const stock_location_schema_1 = require("../stock-locations/schemas/stock-location.schema");
const stock_transfer_schema_1 = require("../stock-locations/schemas/stock-transfer.schema");
const supplier_schema_1 = require("../suppliers/schemas/supplier.schema");
const task_schema_1 = require("../tasks/schemas/task.schema");
const user_schema_1 = require("../users/schemas/user.schema");
const MIN_QUERY_LENGTH = 2;
const LIMIT_PER_MODULE = 6;
const FILTERED_LIMIT_PER_MODULE = 12;
const SEARCHABLE_MODULES = new Set([
    'all',
    'customers',
    'orders',
    'quotations',
    'shipments',
    'returns',
    'items',
    'stockLocations',
    'stockTransfers',
    'productionJobs',
    'tasks',
    'purchaseOrders',
    'suppliers',
    'financialRecords',
    'stockHistory',
    'requests',
    'users',
]);
let GlobalSearchService = class GlobalSearchService {
    customerModel;
    financialRecordModel;
    inventoryMovementModel;
    orderModel;
    productModel;
    productionJobModel;
    purchaseOrderModel;
    quotationModel;
    requestModel;
    returnModel;
    shipmentModel;
    stockLocationModel;
    stockTransferModel;
    supplierModel;
    taskModel;
    userModel;
    constructor(customerModel, financialRecordModel, inventoryMovementModel, orderModel, productModel, productionJobModel, purchaseOrderModel, quotationModel, requestModel, returnModel, shipmentModel, stockLocationModel, stockTransferModel, supplierModel, taskModel, userModel) {
        this.customerModel = customerModel;
        this.financialRecordModel = financialRecordModel;
        this.inventoryMovementModel = inventoryMovementModel;
        this.orderModel = orderModel;
        this.productModel = productModel;
        this.productionJobModel = productionJobModel;
        this.purchaseOrderModel = purchaseOrderModel;
        this.quotationModel = quotationModel;
        this.requestModel = requestModel;
        this.returnModel = returnModel;
        this.shipmentModel = shipmentModel;
        this.stockLocationModel = stockLocationModel;
        this.stockTransferModel = stockTransferModel;
        this.supplierModel = supplierModel;
        this.taskModel = taskModel;
        this.userModel = userModel;
    }
    async search(currentUser, rawQuery, rawModule = 'all') {
        const query = String(rawQuery ?? '').trim();
        const requestedModule = this.normalizeModuleFilter(rawModule);
        const limit = requestedModule === 'all' ? LIMIT_PER_MODULE : FILTERED_LIMIT_PER_MODULE;
        if (query.length < MIN_QUERY_LENGTH) {
            return {
                query,
                minLength: MIN_QUERY_LENGTH,
                limitPerModule: limit,
                groups: [],
            };
        }
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const regex = new RegExp(this.escapeRegex(query), 'i');
        const configs = this.buildSearchConfigs(currentUser, companyId).filter((config) => {
            if (requestedModule === 'all') {
                return true;
            }
            return (config.moduleKey ?? 'requests') === requestedModule;
        });
        const groups = await Promise.all(configs.map((config) => this.searchConfig(config, companyId, regex, query, limit)));
        return {
            query,
            minLength: MIN_QUERY_LENGTH,
            limitPerModule: limit,
            groups: groups.filter((group) => group.results.length > 0),
        };
    }
    buildSearchConfigs(currentUser, companyId) {
        const configs = [
            {
                moduleKey: 'customers',
                moduleLabel: 'Customers',
                entityType: 'customer',
                route: '/customers',
                model: this.customerModel,
                fields: ['name', 'surname', 'companyName', 'email', 'phone', 'labels'],
                map: (customer) => ({
                    id: customer.id,
                    title: this.joinTitle([customer.name, customer.surname]) || customer.companyName || `Customer #${customer.id}`,
                    subtitle: this.joinTitle([customer.companyName, customer.email, customer.phone]),
                    status: customer.status,
                    route: '/customers',
                    entityType: 'customer',
                }),
            },
            {
                moduleKey: 'orders',
                moduleLabel: 'Orders',
                entityType: 'order',
                route: '/orders',
                model: this.orderModel,
                fields: ['orderNumber', 'customerName', 'status', 'items.productName', 'items.sku'],
                map: (order) => ({
                    id: order.id,
                    title: order.orderNumber,
                    subtitle: this.joinTitle([order.customerName, this.itemNames(order.items)]),
                    status: order.status,
                    date: order.orderDate,
                    route: '/orders',
                    entityType: 'order',
                }),
            },
            {
                moduleKey: 'quotations',
                moduleLabel: 'Quotations',
                entityType: 'quotation',
                route: '/quotations',
                model: this.quotationModel,
                fields: ['quotationNumber', 'customerName', 'status', 'lineItems.itemName', 'lineItems.sku'],
                map: (quotation) => ({
                    id: quotation.id,
                    title: quotation.quotationNumber,
                    subtitle: this.joinTitle([quotation.customerName, this.itemNames(quotation.lineItems, 'itemName')]),
                    status: quotation.status,
                    date: quotation.quotationDate,
                    route: '/quotations',
                    entityType: 'quotation',
                }),
            },
            {
                moduleKey: 'shipments',
                moduleLabel: 'Shipments',
                entityType: 'shipment',
                route: '/shipments',
                model: this.shipmentModel,
                fields: ['shipmentNumber', 'orderNumber', 'customerName', 'status', 'carrierName', 'trackingNumber'],
                map: (shipment) => ({
                    id: shipment.id,
                    title: shipment.shipmentNumber,
                    subtitle: this.joinTitle([shipment.orderNumber, shipment.customerName, shipment.carrierName]),
                    status: shipment.status,
                    date: shipment.plannedShipDate ?? shipment.createdAt,
                    route: '/shipments',
                    entityType: 'shipment',
                }),
            },
            {
                moduleKey: 'returns',
                moduleLabel: 'Returns',
                entityType: 'return',
                route: '/returns',
                model: this.returnModel,
                fields: ['returnNumber', 'orderNumber', 'customerName', 'status', 'reason', 'lineItems.itemName', 'lineItems.sku'],
                map: (customerReturn) => ({
                    id: customerReturn.id,
                    title: customerReturn.returnNumber,
                    subtitle: this.joinTitle([customerReturn.orderNumber, customerReturn.customerName, customerReturn.reason]),
                    status: customerReturn.status,
                    date: customerReturn.createdAt,
                    route: '/returns',
                    entityType: 'return',
                }),
            },
            {
                moduleKey: 'items',
                moduleLabel: 'Items',
                entityType: 'item',
                route: '/items',
                model: this.productModel,
                fields: ['name', 'sku', 'itemType', 'category', 'description', 'status'],
                map: (item) => ({
                    id: item.id,
                    title: item.name,
                    subtitle: this.joinTitle([item.sku, item.itemType, item.category]),
                    status: item.status,
                    route: '/items',
                    entityType: 'item',
                }),
            },
            {
                moduleKey: 'stockLocations',
                moduleLabel: 'Stock Locations',
                entityType: 'stockLocation',
                route: '/stock-locations',
                model: this.stockLocationModel,
                fields: ['name', 'code', 'state', 'country', 'address', 'phone', 'labels', 'status'],
                map: (location) => ({
                    id: location.id,
                    title: location.name,
                    subtitle: this.joinTitle([location.code, location.state, location.country, location.address]),
                    status: location.status,
                    date: location.createdAt,
                    route: '/stock-locations',
                    entityType: 'stockLocation',
                }),
            },
            {
                moduleKey: 'stockTransfers',
                moduleLabel: 'Stock Transfers',
                entityType: 'stockTransfer',
                route: '/stock-transfers',
                model: this.stockTransferModel,
                fields: ['itemName', 'fromLocationName', 'toLocationName', 'reason', 'status'],
                map: (transfer) => ({
                    id: transfer.id,
                    title: `Transfer #${transfer.id}`,
                    subtitle: this.joinTitle([transfer.itemName, transfer.fromLocationName, transfer.toLocationName]),
                    status: transfer.status,
                    date: transfer.createdAt,
                    route: '/stock-transfers',
                    entityType: 'stockTransfer',
                }),
            },
            {
                moduleKey: 'productionJobs',
                moduleLabel: 'Production Jobs',
                entityType: 'productionJob',
                route: '/production-jobs',
                model: this.productionJobModel,
                fields: [
                    'jobNumber',
                    'orderNumber',
                    'customerName',
                    'status',
                    'materialSourceLocationName',
                    'outputLocationName',
                    'outputLines.itemName',
                    'outputLines.sku',
                ],
                map: (job) => ({
                    id: job.id,
                    title: job.jobNumber,
                    subtitle: this.joinTitle([job.orderNumber, job.customerName, this.itemNames(job.outputLines)]),
                    status: job.status,
                    date: job.dueDate,
                    route: '/production-jobs',
                    entityType: 'productionJob',
                }),
            },
            {
                moduleKey: 'tasks',
                moduleLabel: 'Tasks',
                entityType: 'task',
                route: '/tasks',
                model: this.taskModel,
                fields: ['title', 'description', 'status', 'priority'],
                extraFilter: currentUser.role === 'Admin'
                    ? undefined
                    : {
                        $or: [
                            { assignedByUserId: currentUser.id },
                            { assignedUserId: currentUser.id },
                        ],
                    },
                map: (task) => ({
                    id: task.id,
                    title: task.title,
                    subtitle: this.joinTitle([task.description, task.priority]),
                    status: task.status,
                    date: task.dueDate,
                    route: '/tasks',
                    entityType: 'task',
                }),
            },
            {
                moduleKey: 'purchaseOrders',
                moduleLabel: 'Purchase Orders',
                entityType: 'purchaseOrder',
                route: '/purchase-orders',
                model: this.purchaseOrderModel,
                fields: ['purchaseOrderNumber', 'supplierName', 'status', 'lineItems.materialName', 'lineItems.sku', 'receivingLocationName'],
                map: (purchaseOrder) => ({
                    id: purchaseOrder.id,
                    title: purchaseOrder.purchaseOrderNumber,
                    subtitle: this.joinTitle([
                        purchaseOrder.supplierName,
                        purchaseOrder.receivingLocationName,
                        this.itemNames(purchaseOrder.lineItems, 'materialName'),
                    ]),
                    status: purchaseOrder.status,
                    date: purchaseOrder.orderDate,
                    route: '/purchase-orders',
                    entityType: 'purchaseOrder',
                }),
            },
            {
                moduleKey: 'suppliers',
                moduleLabel: 'Suppliers',
                entityType: 'supplier',
                route: '/suppliers',
                model: this.supplierModel,
                fields: ['name', 'contactPerson', 'email', 'phone', 'notes', 'status'],
                map: (supplier) => ({
                    id: supplier.id,
                    title: supplier.name,
                    subtitle: this.joinTitle([supplier.contactPerson, supplier.email, supplier.phone]),
                    status: supplier.status,
                    route: '/suppliers',
                    entityType: 'supplier',
                }),
            },
            {
                moduleKey: 'financialRecords',
                moduleLabel: 'Financial Records',
                entityType: 'financialRecord',
                route: '/financial-records',
                model: this.financialRecordModel,
                fields: ['recordNumber', 'title', 'category', 'type', 'direction', 'status', 'sourceNumber', 'customerName', 'supplierName'],
                map: (record) => ({
                    id: record.id,
                    title: record.recordNumber,
                    subtitle: this.joinTitle([record.title, record.category, `${record.amount} ${record.currency}`]),
                    status: record.status,
                    date: record.recordDate,
                    route: '/financial-records',
                    entityType: 'financialRecord',
                }),
            },
            {
                moduleKey: 'stockHistory',
                moduleLabel: 'Stock History',
                entityType: 'stockHistory',
                route: '/stock-history',
                model: this.inventoryMovementModel,
                fields: [
                    'itemName',
                    'movementType',
                    'reason',
                    'message',
                    'locationName',
                    'fromLocationName',
                    'toLocationName',
                    'actorName',
                ],
                map: (movement) => ({
                    id: movement.id,
                    title: `${movement.movementType} #${movement.id}`,
                    subtitle: this.joinTitle([movement.itemName, movement.locationName, movement.fromLocationName, movement.toLocationName]),
                    date: movement.createdAt,
                    route: '/stock-history',
                    entityType: 'stockHistory',
                }),
            },
            {
                moduleLabel: 'Requests',
                entityType: 'request',
                route: '/requests',
                model: this.requestModel,
                fields: [
                    'title',
                    'type',
                    'status',
                    'message',
                    'relatedEntityType',
                    'relatedTaskTitle',
                    'relatedOrderNumber',
                    'relatedProductionJobNumber',
                ],
                extraFilter: currentUser.role === 'Admin'
                    ? undefined
                    : {
                        $or: [
                            { requesterUserId: currentUser.id },
                            { targetUserId: currentUser.id },
                        ],
                    },
                map: (request) => ({
                    id: request.id,
                    title: request.title,
                    subtitle: this.joinTitle([request.type, request.relatedEntityType, request.message]),
                    status: request.status,
                    date: request.createdAt,
                    route: '/requests',
                    entityType: 'request',
                }),
            },
            {
                moduleKey: 'users',
                moduleLabel: 'Users',
                entityType: 'user',
                route: '/users',
                model: this.userModel,
                fields: ['name', 'email', 'role', 'status'],
                map: (user) => ({
                    id: user.id,
                    title: user.name,
                    subtitle: this.joinTitle([user.email, user.isOwner ? 'Owner' : user.role]),
                    status: user.status,
                    route: '/users',
                    entityType: 'user',
                }),
            },
        ];
        return configs.filter((config) => {
            if (!config.moduleKey) {
                return true;
            }
            if (config.moduleKey === 'users' && currentUser.role !== 'Admin') {
                return false;
            }
            return (0, accessibility_util_1.canViewModule)(currentUser, config.moduleKey);
        });
    }
    async searchConfig(config, companyId, regex, query, limit) {
        try {
            const textFilter = {
                companyId,
                $or: config.fields.map((field) => ({ [field]: regex })),
            };
            const filter = config.extraFilter
                ? { $and: [textFilter, config.extraFilter] }
                : textFilter;
            const results = await config.model
                .find(filter)
                .sort({ id: -1 })
                .limit(limit * 3)
                .lean();
            return {
                moduleKey: config.moduleKey ?? 'requests',
                moduleLabel: config.moduleLabel,
                results: results
                    .map((record) => config.map(record))
                    .sort((first, second) => this.rankResult(first, query) - this.rankResult(second, query))
                    .slice(0, limit),
            };
        }
        catch {
            return {
                moduleKey: config.moduleKey ?? 'requests',
                moduleLabel: config.moduleLabel,
                results: [],
            };
        }
    }
    escapeRegex(value) {
        return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }
    normalizeModuleFilter(value) {
        const module = String(value ?? 'all').trim();
        return SEARCHABLE_MODULES.has(module) ? module : 'all';
    }
    rankResult(result, query) {
        const normalizedQuery = query.toLowerCase();
        const title = String(result.title ?? '').toLowerCase();
        const subtitle = String(result.subtitle ?? '').toLowerCase();
        if (title === normalizedQuery) {
            return 0;
        }
        if (title.startsWith(normalizedQuery)) {
            return 1;
        }
        if (title.includes(normalizedQuery)) {
            return 2;
        }
        if (subtitle.includes(normalizedQuery)) {
            return 3;
        }
        return 4;
    }
    joinTitle(values) {
        return values
            .map((value) => String(value ?? '').trim())
            .filter(Boolean)
            .join(' - ');
    }
    itemNames(items, field = 'itemName') {
        if (!Array.isArray(items)) {
            return '';
        }
        return items
            .map((item) => String(item[field] ?? ''))
            .filter(Boolean)
            .slice(0, 3)
            .join(', ');
    }
};
exports.GlobalSearchService = GlobalSearchService;
exports.GlobalSearchService = GlobalSearchService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(customer_schema_1.Customer.name)),
    __param(1, (0, mongoose_1.InjectModel)(financial_record_schema_1.FinancialRecord.name)),
    __param(2, (0, mongoose_1.InjectModel)(inventory_movement_schema_1.InventoryMovement.name)),
    __param(3, (0, mongoose_1.InjectModel)(order_schema_1.Order.name)),
    __param(4, (0, mongoose_1.InjectModel)(product_schema_1.Product.name)),
    __param(5, (0, mongoose_1.InjectModel)(production_job_schema_1.ProductionJob.name)),
    __param(6, (0, mongoose_1.InjectModel)(purchase_order_schema_1.PurchaseOrder.name)),
    __param(7, (0, mongoose_1.InjectModel)(quotation_schema_1.Quotation.name)),
    __param(8, (0, mongoose_1.InjectModel)(request_schema_1.AppRequest.name)),
    __param(9, (0, mongoose_1.InjectModel)(return_schema_1.CustomerReturn.name)),
    __param(10, (0, mongoose_1.InjectModel)(shipment_schema_1.Shipment.name)),
    __param(11, (0, mongoose_1.InjectModel)(stock_location_schema_1.StockLocation.name)),
    __param(12, (0, mongoose_1.InjectModel)(stock_transfer_schema_1.StockTransfer.name)),
    __param(13, (0, mongoose_1.InjectModel)(supplier_schema_1.Supplier.name)),
    __param(14, (0, mongoose_1.InjectModel)(task_schema_1.Task.name)),
    __param(15, (0, mongoose_1.InjectModel)(user_schema_1.User.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model])
], GlobalSearchService);
//# sourceMappingURL=global-search.service.js.map