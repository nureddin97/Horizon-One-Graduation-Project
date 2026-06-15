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
exports.ProductionJobsService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const production_job_schema_1 = require("./schemas/production-job.schema");
const order_schema_1 = require("../orders/schemas/order.schema");
const user_schema_1 = require("../users/schemas/user.schema");
const task_schema_1 = require("../tasks/schemas/task.schema");
const product_schema_1 = require("../products/schemas/product.schema");
const notifications_service_1 = require("../notifications/notifications.service");
const activity_log_service_1 = require("../activity-log/activity-log.service");
const material_requirements_service_1 = require("../material-requirements/material-requirements.service");
const material_stock_movements_service_1 = require("../material-stock-movements/material-stock-movements.service");
const product_stock_movements_service_1 = require("../product-stock-movements/product-stock-movements.service");
const inventory_movements_service_1 = require("../inventory-movements/inventory-movements.service");
const counters_service_1 = require("../counters/counters.service");
const company_constants_1 = require("../companies/company.constants");
const stock_locations_service_1 = require("../stock-locations/stock-locations.service");
const item_unit_utils_1 = require("../items/item-unit.utils");
const accessibility_util_1 = require("../accessibility/accessibility.util");
let ProductionJobsService = class ProductionJobsService {
    productionJobModel;
    orderModel;
    userModel;
    taskModel;
    productModel;
    notificationsService;
    activityLogService;
    materialRequirementsService;
    materialStockMovementsService;
    productStockMovementsService;
    inventoryMovementsService;
    countersService;
    stockLocationsService;
    constructor(productionJobModel, orderModel, userModel, taskModel, productModel, notificationsService, activityLogService, materialRequirementsService, materialStockMovementsService, productStockMovementsService, inventoryMovementsService, countersService, stockLocationsService) {
        this.productionJobModel = productionJobModel;
        this.orderModel = orderModel;
        this.userModel = userModel;
        this.taskModel = taskModel;
        this.productModel = productModel;
        this.notificationsService = notificationsService;
        this.activityLogService = activityLogService;
        this.materialRequirementsService = materialRequirementsService;
        this.materialStockMovementsService = materialStockMovementsService;
        this.productStockMovementsService = productStockMovementsService;
        this.inventoryMovementsService = inventoryMovementsService;
        this.countersService = countersService;
        this.stockLocationsService = stockLocationsService;
    }
    async onModuleInit() {
        const count = await this.productionJobModel.countDocuments();
        if (count > 0) {
            return;
        }
        const users = await this.userModel.find().lean();
        const fallbackUser = users.find((user) => user.role === 'Manager') ??
            users.find((user) => user.role === 'Admin') ??
            users[0] ??
            null;
        const firstOrder = await this.orderModel.findOne().sort({ id: 1 }).lean();
        if (!firstOrder) {
            return;
        }
        await this.productionJobModel.insertMany([
            {
                id: 1,
                companyId: firstOrder.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
                jobNumber: 'PROD-001',
                orderId: firstOrder.id,
                orderNumber: firstOrder.orderNumber,
                customerName: firstOrder.customerName,
                status: 'Pending',
                startDate: firstOrder.orderDate,
                dueDate: this.addDays(firstOrder.orderDate, 7),
                notes: 'Initial production job seed linked to the first available order.',
                createdByUserId: fallbackUser?.id ?? 1,
            },
        ]);
    }
    addDays(dateString, days) {
        const date = new Date(dateString);
        if (Number.isNaN(date.getTime())) {
            return dateString;
        }
        date.setDate(date.getDate() + days);
        return date.toISOString().split('T')[0];
    }
    generateJobNumber(id) {
        return `PROD-${String(id).padStart(3, '0')}`;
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
    ensureCanViewProductionJobs(role) {
        if (!['Admin', 'Manager', 'Worker', 'Sales'].includes(role)) {
            throw new common_1.ForbiddenException('You do not have permission to view production jobs.');
        }
    }
    ensureCanCreateProductionJobs(role) {
        if (!['Admin', 'Manager'].includes(role)) {
            throw new common_1.ForbiddenException('You do not have permission to create production jobs.');
        }
    }
    ensureCanManageProductionJobs(role) {
        if (!['Admin', 'Manager'].includes(role)) {
            throw new common_1.ForbiddenException('You do not have permission to update production jobs.');
        }
    }
    async getOrderOrThrow(orderId, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        const order = await this.orderModel
            .findOne({ id: orderId, companyId })
            .lean();
        if (!order) {
            throw new common_1.NotFoundException('Selected order was not found.');
        }
        return order;
    }
    async getProductionJobOrThrow(id, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        const productionJob = await this.productionJobModel.findOne({
            id,
            companyId,
        });
        if (!productionJob) {
            throw new common_1.NotFoundException('Production job was not found.');
        }
        return productionJob;
    }
    async ensureNoDuplicateOrderLink(orderId, companyId = company_constants_1.DEFAULT_COMPANY_ID, currentProductionJobId) {
        const existingJob = await this.productionJobModel
            .findOne({
            orderId,
            companyId,
            ...(currentProductionJobId
                ? { id: { $ne: currentProductionJobId } }
                : {}),
        })
            .lean();
        if (existingJob) {
            throw new common_1.ConflictException('A production job already exists for this order.');
        }
    }
    hasLinkedOrder(productionJob) {
        return (Number.isInteger(Number(productionJob.orderId)) &&
            Number(productionJob.orderId) > 0);
    }
    getProductionOrderNumber(productionJob) {
        return productionJob.orderNumber || 'No connected order';
    }
    roundQuantity(value, unit) {
        return (0, item_unit_utils_1.roundQuantityForUnit)(value, unit);
    }
    getRelatedOrderIds(productionJob) {
        const relatedOrderIds = (productionJob.relatedOrders ?? [])
            .map((order) => Number(order.orderId))
            .filter((orderId) => Number.isInteger(orderId) && orderId > 0);
        if (relatedOrderIds.length > 0) {
            return Array.from(new Set(relatedOrderIds));
        }
        return this.hasLinkedOrder(productionJob)
            ? [Number(productionJob.orderId)]
            : [];
    }
    getConnectionModeFromInput(input) {
        if (input.connectionMode) {
            return input.connectionMode;
        }
        if ((input.relatedOrderIds?.length ?? 0) > 0 || input.orderId) {
            return 'Orders';
        }
        return 'Internal';
    }
    getRequestedRelatedOrderIds(input) {
        const ids = input.relatedOrderIds?.length
            ? input.relatedOrderIds
            : input.orderId
                ? [input.orderId]
                : [];
        return Array.from(new Set(ids
            .map((orderId) => Number(orderId))
            .filter((orderId) => Number.isInteger(orderId) && orderId > 0)));
    }
    async getRelatedOrdersOrThrow(orderIds, companyId) {
        if (orderIds.length === 0) {
            return [];
        }
        const orders = await this.orderModel
            .find({ companyId, id: { $in: orderIds } })
            .lean();
        if (orders.length !== orderIds.length) {
            throw new common_1.NotFoundException('One or more selected orders were not found.');
        }
        return orderIds.map((orderId) => orders.find((order) => order.id === orderId));
    }
    getOrderProductQuantity(order, productId) {
        return order.items
            .filter((item) => item.productId === productId)
            .reduce((sum, item) => sum + item.quantity, 0);
    }
    async getAssignedQuantitiesForOrders(orderIds, companyId, excludeProductionJobId) {
        const assigned = new Map();
        if (orderIds.length === 0) {
            return assigned;
        }
        const jobs = await this.productionJobModel
            .find({
            companyId,
            status: { $ne: 'Cancelled' },
            ...(excludeProductionJobId
                ? { id: { $ne: excludeProductionJobId } }
                : {}),
            $or: [
                { orderId: { $in: orderIds } },
                { 'relatedOrders.orderId': { $in: orderIds } },
            ],
        })
            .lean();
        for (const job of jobs) {
            const jobOrderIds = this.getRelatedOrderIds(job).filter((orderId) => orderIds.includes(orderId));
            if (jobOrderIds.length === 0) {
                continue;
            }
            const outputLines = await this.getOutputLinesForProductionJob(job);
            for (const line of outputLines) {
                const allocations = line.allocations ?? [];
                if (allocations.length > 0) {
                    for (const allocation of allocations) {
                        if (!orderIds.includes(allocation.orderId)) {
                            continue;
                        }
                        const key = `${allocation.orderId}:${line.itemId}`;
                        assigned.set(key, (assigned.get(key) ?? 0) + allocation.quantity);
                    }
                    continue;
                }
                if (jobOrderIds.length === 1) {
                    const key = `${jobOrderIds[0]}:${line.itemId}`;
                    assigned.set(key, (assigned.get(key) ?? 0) + line.quantity);
                }
            }
        }
        return assigned;
    }
    getRelatedOrderViews(orders) {
        return orders.map((order) => ({
            orderId: order.id,
            orderNumber: order.orderNumber,
            customerName: order.customerName,
        }));
    }
    async normalizeOutputLines(lines, companyId, fallbackLocationId, options = {}) {
        const outputLines = lines ?? [];
        const connectionMode = options.connectionMode ?? 'Internal';
        const relatedOrders = options.relatedOrders ?? [];
        if (outputLines.length === 0) {
            return [];
        }
        if (connectionMode === 'Internal' && relatedOrders.length > 0) {
            throw new common_1.BadRequestException('Internal production cannot be connected to orders.');
        }
        if (connectionMode === 'Orders' && relatedOrders.length === 0) {
            throw new common_1.BadRequestException('Select at least one related order.');
        }
        const products = await this.productModel
            .find({
            companyId,
            id: { $in: outputLines.map((line) => Number(line.itemId)) },
            itemType: 'Product',
        })
            .lean();
        const productById = new Map(products.map((product) => [product.id, product]));
        const normalizedLines = [];
        const relatedOrderIds = relatedOrders.map((order) => order.id);
        const assignedQuantities = connectionMode === 'Orders'
            ? await this.getAssignedQuantitiesForOrders(relatedOrderIds, companyId, options.currentProductionJobId)
            : new Map();
        const requestedAllocationQuantities = new Map();
        for (const line of outputLines) {
            const itemId = Number(line.itemId);
            const quantity = Number(line.quantity);
            const product = productById.get(itemId);
            if (!product) {
                throw new common_1.BadRequestException('Produced items must be Product items.');
            }
            if (quantity <= 0 || !Number.isFinite(quantity)) {
                throw new common_1.BadRequestException('Produced item quantity must be greater than 0.');
            }
            if (!(0, item_unit_utils_1.isValidQuantityForUnit)(quantity, product.unit)) {
                throw new common_1.BadRequestException((0, item_unit_utils_1.getQuantityValidationMessage)(product.unit));
            }
            const outputLocation = await this.stockLocationsService.getLocationOrDefault(companyId, line.outputLocationId ?? fallbackLocationId ?? null);
            const allocations = line.allocations ?? [];
            let normalizedAllocations = [];
            if (connectionMode === 'Internal') {
                if (allocations.length > 0) {
                    throw new common_1.BadRequestException('Internal production cannot include order allocations.');
                }
            }
            else {
                if (allocations.length === 0) {
                    throw new common_1.BadRequestException('Add order allocation for each produced item.');
                }
                const allocationTotal = allocations.reduce((sum, allocation) => sum + Number(allocation.quantity ?? 0), 0);
                const roundedQuantity = this.roundQuantity(quantity, product.unit);
                if (this.roundQuantity(allocationTotal, product.unit) !== roundedQuantity) {
                    throw new common_1.BadRequestException('Produced item quantity must match its order allocations.');
                }
                normalizedAllocations = allocations.map((allocation) => {
                    const order = relatedOrders.find((item) => item.id === Number(allocation.orderId));
                    if (!order) {
                        throw new common_1.BadRequestException('Produced item allocations must use selected orders.');
                    }
                    const allocationQuantity = Number(allocation.quantity);
                    if (allocationQuantity <= 0 ||
                        !(0, item_unit_utils_1.isValidQuantityForUnit)(allocationQuantity, product.unit)) {
                        throw new common_1.BadRequestException((0, item_unit_utils_1.getQuantityValidationMessage)(product.unit));
                    }
                    const orderedQuantity = this.getOrderProductQuantity(order, product.id);
                    if (orderedQuantity <= 0) {
                        throw new common_1.BadRequestException(`${product.name} is not part of ${order.orderNumber}.`);
                    }
                    const key = `${order.id}:${product.id}`;
                    const assignedQuantity = assignedQuantities.get(key) ?? 0;
                    const remainingQuantity = Math.max(orderedQuantity - assignedQuantity, 0);
                    const alreadyRequestedQuantity = requestedAllocationQuantities.get(key) ?? 0;
                    if (alreadyRequestedQuantity + allocationQuantity >
                        remainingQuantity) {
                        throw new common_1.BadRequestException(`${product.name} exceeds the remaining production quantity for ${order.orderNumber}.`);
                    }
                    requestedAllocationQuantities.set(key, this.roundQuantity(alreadyRequestedQuantity + allocationQuantity, product.unit));
                    return {
                        orderId: order.id,
                        orderNumber: order.orderNumber,
                        quantity: this.roundQuantity(allocationQuantity, product.unit),
                    };
                });
            }
            normalizedLines.push({
                itemId: product.id,
                itemName: product.name,
                sku: product.sku,
                unit: product.unit,
                quantity: this.roundQuantity(quantity, product.unit),
                outputLocationId: outputLocation.id,
                outputLocationName: outputLocation.name,
                allocations: normalizedAllocations,
            });
        }
        return normalizedLines;
    }
    getLockedOrderProductionLocationId(relatedOrders) {
        if (relatedOrders.length === 0) {
            return null;
        }
        const locationIds = Array.from(new Set(relatedOrders
            .map((order) => order.fulfillmentLocationId ?? null)
            .filter((locationId) => locationId != null && Number(locationId) > 0)));
        if (locationIds.length === 0) {
            throw new common_1.BadRequestException('Selected orders must have a fulfillment location before production can be linked.');
        }
        if (locationIds.length > 1) {
            throw new common_1.BadRequestException('Selected orders use different locations. Create separate production jobs for each location.');
        }
        return locationIds[0];
    }
    ensureProductionLocationMatchesLinkedOrders(requestedLocationId, lockedLocationId) {
        if (lockedLocationId == null) {
            return requestedLocationId ?? null;
        }
        if (requestedLocationId != null &&
            Number(requestedLocationId) > 0 &&
            Number(requestedLocationId) !== lockedLocationId) {
            throw new common_1.BadRequestException('Production location is locked to the selected order location.');
        }
        return lockedLocationId;
    }
    async getOutputLinesForProductionJob(productionJob) {
        const existingLines = productionJob.outputLines ?? [];
        if (existingLines.length > 0) {
            return existingLines;
        }
        if (!this.hasLinkedOrder(productionJob)) {
            return [];
        }
        const companyId = productionJob.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const order = await this.orderModel
            .findOne({ id: Number(productionJob.orderId), companyId })
            .lean();
        if (!order) {
            return [];
        }
        return order.items.map((item) => {
            const quantity = this.roundQuantity(item.quantity, item.productUnit);
            return {
                itemId: item.productId,
                itemName: item.productName,
                sku: item.sku,
                unit: item.productUnit,
                quantity,
                outputLocationId: productionJob.outputLocationId ??
                    productionJob.materialSourceLocationId ??
                    null,
                outputLocationName: productionJob.outputLocationName ??
                    productionJob.materialSourceLocationName ??
                    null,
                allocations: [
                    {
                        orderId: order.id,
                        orderNumber: order.orderNumber,
                        quantity,
                    },
                ],
            };
        });
    }
    toMaterialSourceItems(outputLines) {
        return outputLines.map((line) => ({
            productId: line.itemId,
            quantity: line.quantity,
        }));
    }
    toProductStockOutputItems(outputLines) {
        return outputLines.map((line) => ({
            productId: line.itemId,
            productName: line.itemName,
            sku: line.sku,
            productUnit: line.unit,
            quantity: line.quantity,
            outputLocationId: line.outputLocationId ?? null,
            outputLocationName: line.outputLocationName ?? null,
        }));
    }
    ensureOrderCanStartProduction(order) {
        if (['Completed', 'Cancelled'].includes(order.status)) {
            throw new common_1.BadRequestException('Production job cannot be created for completed or cancelled orders.');
        }
    }
    ensureValidDateRange(startDate, dueDate) {
        if (dueDate < startDate) {
            throw new common_1.BadRequestException('Due date cannot be before start date.');
        }
    }
    async ensureDueDateCoversLinkedTasks(productionJobId, dueDate, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        const linkedTasks = await this.taskModel
            .find({ productionJobId, companyId })
            .lean();
        const latestTaskDueDate = linkedTasks.reduce((latestDueDate, task) => {
            if (!latestDueDate || task.dueDate > latestDueDate) {
                return task.dueDate;
            }
            return latestDueDate;
        }, null);
        if (latestTaskDueDate && dueDate < latestTaskDueDate) {
            throw new common_1.BadRequestException('Production job due date cannot be earlier than linked task due dates.');
        }
    }
    async ensureCanCompleteProductionJob(productionJobId, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        const incompleteLinkedTasks = await this.taskModel.countDocuments({
            productionJobId,
            companyId,
            status: { $ne: 'Completed' },
        });
        if (incompleteLinkedTasks > 0) {
            throw new common_1.BadRequestException('Production job cannot be completed until all linked tasks are completed.');
        }
    }
    async ensureCanDeleteProductionJob(productionJobId, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        const linkedTasks = await this.taskModel.countDocuments({
            productionJobId,
            companyId,
        });
        if (linkedTasks > 0) {
            throw new common_1.BadRequestException('Production job cannot be deleted while linked tasks exist.');
        }
        if (await this.materialStockMovementsService.hasActiveDeductions(productionJobId, companyId)) {
            throw new common_1.BadRequestException('Reopen this production job before deleting it so materials can be returned to stock.');
        }
        if (await this.productStockMovementsService.hasActiveOutputs(productionJobId, companyId)) {
            throw new common_1.BadRequestException('Reopen this production job before deleting it so finished items can be removed from stock.');
        }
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
    async applyStockIncrease(items, context) {
        const companyId = context?.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        for (const item of items) {
            const product = await this.productModel
                .findOne({
                companyId,
                id: item.productId,
                itemType: 'Product',
            })
                .lean();
            if (!product) {
                throw new common_1.NotFoundException(`Product with ID ${item.productId} was not found.`);
            }
            const balanceChange = await this.stockLocationsService.adjustStockBalance({
                companyId,
                itemId: product.id,
                locationId: context?.locationId,
                quantityChange: item.quantity,
            });
            if (context) {
                await this.inventoryMovementsService.createMovement({
                    itemId: product.id,
                    itemName: product.name,
                    itemType: 'Product',
                    itemUnit: product.unit,
                    movementType: 'Order Reopened',
                    quantityChange: item.quantity,
                    stockBefore: balanceChange.locationStockBefore,
                    stockAfter: balanceChange.locationStockAfter,
                    locationId: balanceChange.location.id,
                    locationName: balanceChange.location.name,
                    reason: 'Reopened order',
                    message: `${product.name} was returned to ${balanceChange.location.name} after reopening ${context.orderNumber}.`,
                    relatedEntityType: 'order',
                    relatedEntityId: context.orderId,
                    actorUserId: context.actor?.id ?? null,
                    actorName: context.actor?.name ?? null,
                    companyId,
                });
            }
        }
    }
    async applyStockDecrease(items, context) {
        const companyId = context?.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        for (const item of items) {
            const product = await this.productModel
                .findOne({
                companyId,
                id: item.productId,
                itemType: 'Product',
            })
                .lean();
            if (!product) {
                throw new common_1.NotFoundException(`Product with ID ${item.productId} was not found.`);
            }
            const available = await this.stockLocationsService.getAvailableQuantity(companyId, product.id, context?.locationId);
            if (available.quantity < item.quantity) {
                throw new common_1.BadRequestException(`Not enough stock for ${product.name} in ${available.location.name}.`);
            }
            const balanceChange = await this.stockLocationsService.adjustStockBalance({
                companyId,
                itemId: product.id,
                locationId: available.location.id,
                quantityChange: -item.quantity,
            });
            if (context) {
                await this.inventoryMovementsService.createMovement({
                    itemId: product.id,
                    itemName: product.name,
                    itemType: 'Product',
                    itemUnit: product.unit,
                    movementType: 'Order Completed',
                    quantityChange: -item.quantity,
                    stockBefore: balanceChange.locationStockBefore,
                    stockAfter: balanceChange.locationStockAfter,
                    locationId: balanceChange.location.id,
                    locationName: balanceChange.location.name,
                    reason: 'Completed order',
                    message: `${product.name} was fulfilled from ${balanceChange.location.name} for ${context.orderNumber}.`,
                    relatedEntityType: 'order',
                    relatedEntityId: context.orderId,
                    actorUserId: context.actor?.id ?? null,
                    actorName: context.actor?.name ?? null,
                    companyId,
                });
            }
        }
    }
    async moveCompletedOrderBackToPending(orderId, actor, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        const order = await this.orderModel.findOne({ id: orderId, companyId });
        if (!order || order.status !== 'Completed') {
            return;
        }
        const stockItems = this.aggregateStockItems(order.items);
        await this.applyStockIncrease(stockItems, {
            orderId: order.id,
            orderNumber: order.orderNumber,
            actor,
            companyId,
            locationId: order.fulfillmentLocationId ?? null,
        });
        order.status = 'Pending';
        await order.save();
    }
    async movePendingOrderBackToCompleted(orderId, actor, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        const order = await this.orderModel.findOne({ id: orderId, companyId });
        if (!order || order.status !== 'Pending') {
            return;
        }
        const stockItems = this.aggregateStockItems(order.items);
        await this.applyStockDecrease(stockItems, {
            orderId: order.id,
            orderNumber: order.orderNumber,
            actor,
            companyId,
            locationId: order.fulfillmentLocationId ?? null,
        });
        order.status = 'Completed';
        await order.save();
    }
    async notifyProductionJobCreated(productionJob, order, actorUserId) {
        if (!order) {
            return;
        }
        await this.notificationsService.createNotification({
            recipientUserId: order.createdByUserId,
            actorUserId,
            title: 'Production started for your order',
            message: `${productionJob.jobNumber} was created for order ${order.orderNumber}.`,
            type: 'production',
            relatedEntityType: 'productionJob',
            relatedEntityId: productionJob.id,
        });
    }
    async notifyProductionJobStatusChanged(previousStatus, productionJob, actorUserId) {
        if (previousStatus === productionJob.status) {
            return;
        }
        const order = await this.orderModel
            .findOne({
            id: productionJob.orderId,
            companyId: productionJob.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
        })
            .lean();
        if (!order) {
            return;
        }
        const wasReopened = previousStatus === 'Completed' && productionJob.status !== 'Completed';
        if (wasReopened) {
            const linkedTasks = await this.taskModel
                .find({
                productionJobId: productionJob.id,
                companyId: productionJob.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            })
                .lean();
            await this.notificationsService.createForRecipients([
                order.createdByUserId,
                ...linkedTasks.flatMap((task) => [
                    task.assignedUserId,
                    task.assignedByUserId,
                ]),
            ], {
                actorUserId,
                title: 'A production job was reopened',
                message: `${productionJob.jobNumber} for order ${order.orderNumber} was reopened.`,
                type: 'production',
                relatedEntityType: 'productionJob',
                relatedEntityId: productionJob.id,
            });
            return;
        }
        await this.notificationsService.createNotification({
            recipientUserId: order.createdByUserId,
            actorUserId,
            title: 'Production was updated for your order',
            message: `${productionJob.jobNumber} for order ${order.orderNumber} is now ${productionJob.status}.`,
            type: 'production',
            relatedEntityType: 'productionJob',
            relatedEntityId: productionJob.id,
        });
    }
    async notifyMaterialStockChanged(productionJob, actorUserId, mode) {
        const order = await this.orderModel
            .findOne({
            id: productionJob.orderId,
            companyId: productionJob.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
        })
            .lean();
        if (!order) {
            return;
        }
        await this.notificationsService.createForRecipients([order.createdByUserId, productionJob.createdByUserId], {
            actorUserId,
            title: mode === 'deducted'
                ? 'Materials were deducted'
                : 'Materials were returned to stock',
            message: mode === 'deducted'
                ? `${productionJob.jobNumber} was completed and its required materials were deducted from stock.`
                : `${productionJob.jobNumber} was reopened and its materials were returned to stock.`,
            type: 'production',
            relatedEntityType: 'productionJob',
            relatedEntityId: productionJob.id,
        });
    }
    async notifyProductStockChanged(productionJob, actorUserId, mode) {
        const order = await this.orderModel
            .findOne({
            id: productionJob.orderId,
            companyId: productionJob.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
        })
            .lean();
        if (!order) {
            return;
        }
        await this.notificationsService.createForRecipients([order.createdByUserId, productionJob.createdByUserId], {
            actorUserId,
            title: mode === 'added'
                ? 'Finished items added to stock'
                : 'Finished items removed from stock',
            message: mode === 'added'
                ? `${productionJob.jobNumber} was completed and finished items were added to stock.`
                : `${productionJob.jobNumber} was reopened and finished items were removed from stock.`,
            type: 'production',
            relatedEntityType: 'productionJob',
            relatedEntityId: productionJob.id,
        });
    }
    getProductionJobActivityLinks(productionJob) {
        return {
            relatedOrderId: this.hasLinkedOrder(productionJob)
                ? Number(productionJob.orderId)
                : undefined,
            relatedProductionJobId: productionJob.id,
            metadata: {
                entityLabel: productionJob.jobNumber,
                orderLabel: this.getProductionOrderNumber(productionJob),
            },
        };
    }
    async logProductionJobCreated(productionJob, actor) {
        await this.activityLogService.createActivity({
            actorUserId: actor.id,
            actorName: actor.name,
            actionType: 'productionJob.created',
            title: 'Production job created',
            message: this.hasLinkedOrder(productionJob)
                ? `${productionJob.jobNumber} was created for order ${productionJob.orderNumber}.`
                : `${productionJob.jobNumber} was created for stock production.`,
            entityType: 'productionJob',
            entityId: productionJob.id,
            ...this.getProductionJobActivityLinks(productionJob),
        });
    }
    async logProductionJobDeleted(productionJob, actor) {
        await this.activityLogService.createActivity({
            actorUserId: actor.id,
            actorName: actor.name,
            actionType: 'productionJob.deleted',
            title: 'Production job deleted',
            message: `${productionJob.jobNumber} was deleted.`,
            entityType: 'productionJob',
            entityId: productionJob.id,
            ...this.getProductionJobActivityLinks(productionJob),
        });
    }
    async logProductionJobStatusChanged(previousStatus, productionJob, actor) {
        if (previousStatus === productionJob.status) {
            return;
        }
        const wasReopened = previousStatus === 'Completed' && productionJob.status !== 'Completed';
        const title = wasReopened
            ? 'Production job reopened'
            : productionJob.status === 'Completed'
                ? 'Production job completed'
                : 'Production job status changed';
        const message = wasReopened
            ? `${productionJob.jobNumber} was reopened and is now ${productionJob.status}.`
            : productionJob.status === 'Completed'
                ? `${productionJob.jobNumber} was marked as completed.`
                : `${productionJob.jobNumber} changed from ${previousStatus} to ${productionJob.status}.`;
        await this.activityLogService.createActivity({
            actorUserId: actor.id,
            actorName: actor.name,
            actionType: wasReopened
                ? 'productionJob.reopened'
                : 'productionJob.statusChanged',
            title,
            message,
            entityType: 'productionJob',
            entityId: productionJob.id,
            ...this.getProductionJobActivityLinks(productionJob),
        });
    }
    async logProductionJobUpdated(productionJob, actor) {
        await this.activityLogService.createActivity({
            actorUserId: actor.id,
            actorName: actor.name,
            actionType: 'productionJob.updated',
            title: 'Production job updated',
            message: `${productionJob.jobNumber} details were updated.`,
            entityType: 'productionJob',
            entityId: productionJob.id,
            ...this.getProductionJobActivityLinks(productionJob),
        });
    }
    async logMaterialStockChanged(productionJob, actor, mode) {
        await this.activityLogService.createActivity({
            actorUserId: actor.id,
            actorName: actor.name,
            actionType: mode === 'deducted'
                ? 'productionJob.materialsDeducted'
                : 'productionJob.materialsRestored',
            title: mode === 'deducted'
                ? 'Materials deducted'
                : 'Materials returned to stock',
            message: mode === 'deducted'
                ? `${productionJob.jobNumber} was completed and required materials were deducted from stock.`
                : `${productionJob.jobNumber} was reopened and required materials were returned to stock.`,
            entityType: 'productionJob',
            entityId: productionJob.id,
            ...this.getProductionJobActivityLinks(productionJob),
        });
    }
    async logProductStockChanged(productionJob, actor, mode) {
        await this.activityLogService.createActivity({
            actorUserId: actor.id,
            actorName: actor.name,
            actionType: mode === 'added'
                ? 'productionJob.finishedItemsAdded'
                : 'productionJob.finishedItemsRemoved',
            title: mode === 'added'
                ? 'Finished items added to stock'
                : 'Finished items removed from stock',
            message: mode === 'added'
                ? `${productionJob.jobNumber} was completed and finished items were added to stock.`
                : `${productionJob.jobNumber} was reopened and finished items were removed from stock.`,
            entityType: 'productionJob',
            entityId: productionJob.id,
            ...this.getProductionJobActivityLinks(productionJob),
        });
    }
    async getMaterialRequirementsForProductionJob(productionJob) {
        const companyId = productionJob.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const outputLines = await this.getOutputLinesForProductionJob(productionJob);
        if (outputLines.length === 0) {
            return [];
        }
        const materials = await this.materialRequirementsService.calculateForOrderItems(this.toMaterialSourceItems(outputLines), companyId, productionJob.materialSourceLocationId ?? null);
        const activeDeductions = await this.materialStockMovementsService.getActiveDeductionsByProductionJob(productionJob.id, companyId);
        return materials.map((material) => {
            const deductedQuantity = activeDeductions.get(material.materialItemId) ?? 0;
            return {
                ...material,
                deductedQuantity,
                hasBeenDeducted: deductedQuantity > 0,
            };
        });
    }
    async getFinishedItemsForProductionJob(productionJob) {
        const outputLines = await this.getOutputLinesForProductionJob(productionJob);
        return this.productStockMovementsService.getOutputSummaryForProductionJob(productionJob.id, this.toProductStockOutputItems(outputLines), productionJob.companyId ?? company_constants_1.DEFAULT_COMPANY_ID);
    }
    async findAll(currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanViewModule)(currentUser, 'productionJobs');
        this.ensureCanViewProductionJobs(currentUser.role);
        const productionJobs = await this.productionJobModel
            .find({ companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID })
            .sort({ id: 1 })
            .lean();
        return productionJobs;
    }
    async getReopenCheck(id, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        this.ensureCanViewProductionJobs(currentUser.role);
        if (!Number.isInteger(id) || id < 1) {
            throw new common_1.BadRequestException('Invalid production job id.');
        }
        const productionJob = await this.productionJobModel
            .findOne({ id, companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID })
            .lean();
        if (!productionJob) {
            throw new common_1.NotFoundException('Production job was not found.');
        }
        if (productionJob.status !== 'Completed') {
            return { requiresRequest: false, message: '' };
        }
        if (productionJob.createdByUserId === currentUser.id) {
            return { requiresRequest: false, message: '' };
        }
        return {
            requiresRequest: true,
            message: 'Send a request so the production job creator can review reopening this completed job.',
        };
    }
    async getStats(currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        this.ensureCanViewProductionJobs(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const accessibleJobs = await this.productionJobModel.find({ companyId }).lean();
        const totalProductionJobs = accessibleJobs.length;
        const pendingProductionJobs = accessibleJobs.filter((job) => job.status === 'Pending').length;
        const inProgressProductionJobs = accessibleJobs.filter((job) => job.status === 'In Progress').length;
        const completedProductionJobs = accessibleJobs.filter((job) => job.status === 'Completed').length;
        const openProductionJobs = accessibleJobs.filter((job) => ['Pending', 'In Progress'].includes(job.status));
        const openJobMaterials = await Promise.all(openProductionJobs.map(async (productionJob) => {
            try {
                return await this.getMaterialRequirementsForProductionJob(productionJob);
            }
            catch {
                return [];
            }
        }));
        const jobsMissingMaterials = openJobMaterials.filter((materials) => materials.some((material) => material.shortageQuantity > 0)).length;
        const materialMap = new Map();
        for (const materials of openJobMaterials) {
            for (const material of materials) {
                if (!materialMap.has(material.materialItemId)) {
                    materialMap.set(material.materialItemId, material);
                }
            }
        }
        const materialsWithIncomingStock = Array.from(materialMap.values()).filter((material) => material.incomingQuantity > 0).length;
        const lowStockMaterialsWithoutIncoming = Array.from(materialMap.values()).filter((material) => (material.isLowStock || material.isOutOfStock) &&
            material.incomingQuantity <= 0).length;
        const jobsCoveredByIncomingStock = openJobMaterials.filter((materials) => {
            const shortageMaterials = materials.filter((material) => material.shortageQuantity > 0);
            return (shortageMaterials.length > 0 &&
                shortageMaterials.every((material) => material.remainingShortageAfterIncoming === 0));
        }).length;
        const jobsStillMissingAfterIncoming = openJobMaterials.filter((materials) => materials.some((material) => material.remainingShortageAfterIncoming > 0)).length;
        return {
            totalProductionJobs,
            pendingProductionJobs,
            inProgressProductionJobs,
            completedProductionJobs,
            jobsMissingMaterials,
            materialsWithIncomingStock,
            lowStockMaterialsWithoutIncoming,
            jobsCoveredByIncomingStock,
            jobsStillMissingAfterIncoming,
        };
    }
    async getMaterialRequirementsSummary(id, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        this.ensureCanViewProductionJobs(currentUser.role);
        if (!Number.isInteger(id) || id < 1) {
            throw new common_1.BadRequestException('Invalid production job id.');
        }
        const productionJob = await this.getProductionJobOrThrow(id, currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID);
        return this.getMaterialRequirementsForProductionJob(productionJob);
    }
    async getFinishedItemsSummary(id, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        this.ensureCanViewProductionJobs(currentUser.role);
        if (!Number.isInteger(id) || id < 1) {
            throw new common_1.BadRequestException('Invalid production job id.');
        }
        const productionJob = await this.getProductionJobOrThrow(id, currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID);
        return this.getFinishedItemsForProductionJob(productionJob);
    }
    async create(createProductionJobDto, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'productionJobs');
        this.ensureCanCreateProductionJobs(currentUser.role);
        this.ensureValidDateRange(createProductionJobDto.startDate, createProductionJobDto.dueDate);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const connectionMode = this.getConnectionModeFromInput(createProductionJobDto);
        const relatedOrderIds = this.getRequestedRelatedOrderIds(createProductionJobDto);
        const relatedOrders = await this.getRelatedOrdersOrThrow(relatedOrderIds, companyId);
        if (connectionMode === 'Internal' && relatedOrders.length > 0) {
            throw new common_1.BadRequestException('Internal production cannot be connected to orders.');
        }
        if (connectionMode === 'Orders' && relatedOrders.length === 0) {
            throw new common_1.BadRequestException('Select at least one related order.');
        }
        for (const order of relatedOrders) {
            this.ensureOrderCanStartProduction(order);
        }
        const lockedLocationId = this.getLockedOrderProductionLocationId(relatedOrders);
        const requestedLocationId = this.ensureProductionLocationMatchesLinkedOrders(createProductionJobDto.materialSourceLocationId ??
            createProductionJobDto.outputLocationId, lockedLocationId);
        const productionLocation = await this.stockLocationsService.getLocationOrDefault(companyId, requestedLocationId);
        const outputLines = await this.normalizeOutputLines(createProductionJobDto.outputLines?.map((line) => ({
            ...line,
            outputLocationId: productionLocation.id,
        })), companyId, productionLocation.id, {
            connectionMode,
            relatedOrders,
        });
        const primaryOrder = relatedOrders[0] ?? null;
        const lastJob = await this.productionJobModel
            .findOne()
            .sort({ id: -1 })
            .lean();
        const nextId = await this.countersService.next('productionJobs', lastJob?.id ?? 0);
        const newJob = new this.productionJobModel({
            id: nextId,
            companyId,
            jobNumber: this.generateJobNumber(nextId),
            orderId: primaryOrder?.id ?? null,
            orderNumber: primaryOrder?.orderNumber ?? '',
            customerName: primaryOrder?.customerName ?? '',
            connectionMode,
            relatedOrders: this.getRelatedOrderViews(relatedOrders),
            status: 'Pending',
            startDate: createProductionJobDto.startDate,
            dueDate: createProductionJobDto.dueDate,
            notes: createProductionJobDto.notes?.trim() ?? '',
            materialSourceLocationId: productionLocation.id,
            materialSourceLocationName: productionLocation.name,
            outputLocationId: productionLocation.id,
            outputLocationName: productionLocation.name,
            outputLines,
            createdAt: new Date().toISOString(),
            createdByUserId: currentUser.id,
        });
        const savedJob = await newJob.save();
        await this.notifyProductionJobCreated(savedJob, primaryOrder, currentUser.id);
        await this.logProductionJobCreated(savedJob, currentUser);
        return savedJob;
    }
    async updateStatus(id, updateProductionJobStatusDto, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        return this.updateStatusForUser(id, updateProductionJobStatusDto, currentUser);
    }
    async complete(id, completeProductionJobDto, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        return this.updateStatusForUser(id, { status: 'Completed' }, currentUser, {
            allowCompletionAction: true,
            completionNote: completeProductionJobDto.completionNote,
            completionProofName: completeProductionJobDto.completionProofName,
        });
    }
    async cancelForOrderCancellation(id, currentUser, reason = '') {
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const productionJob = await this.getProductionJobOrThrow(id, companyId);
        return this.cancelProductionJobForUser(productionJob, currentUser, reason, 'order');
    }
    async cancelRelatedTasksForProductionJob(productionJob, actor, reason, source) {
        const companyId = actor.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const tasks = await this.taskModel
            .find({
            companyId,
            productionJobId: productionJob.id,
            status: { $nin: ['Completed', 'Cancelled'] },
        })
            .lean();
        for (const task of tasks) {
            await this.taskModel.updateOne({ id: task.id, companyId }, { $set: { status: 'Cancelled' } });
            const reasonText = reason ? ` Reason: ${reason}` : '';
            const sourceText = source === 'order'
                ? `order ${this.getProductionOrderNumber(productionJob)} was cancelled`
                : `production job ${productionJob.jobNumber} was cancelled`;
            await this.notificationsService.createForRecipients([task.assignedUserId, task.assignedByUserId, productionJob.createdByUserId], {
                actorUserId: actor.id,
                title: 'Task cancelled',
                message: `Task cancelled because ${sourceText}.${reasonText}`,
                type: 'task',
                relatedEntityType: 'task',
                relatedEntityId: task.id,
            });
            await this.activityLogService.createActivity({
                actorUserId: actor.id,
                actorName: actor.name,
                actionType: 'task.cancelled',
                title: 'Task cancelled',
                message: `${task.title} was cancelled because ${sourceText}.${reasonText}`,
                entityType: 'task',
                entityId: task.id,
                relatedProductionJobId: productionJob.id,
                relatedOrderId: this.hasLinkedOrder(productionJob)
                    ? Number(productionJob.orderId)
                    : null,
                metadata: {
                    jobNumber: productionJob.jobNumber,
                    orderNumber: this.getProductionOrderNumber(productionJob),
                },
            });
        }
    }
    async cancelProductionJobForUser(productionJob, currentUser, reason = '', source = 'direct') {
        const previousStatus = productionJob.status;
        if (previousStatus === 'Cancelled') {
            return productionJob;
        }
        if (previousStatus === 'Completed') {
            throw new common_1.BadRequestException('Completed production jobs cannot be cancelled because they already affected stock.');
        }
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        let productStockWasReversed = false;
        let materialStockWasRestored = false;
        try {
            productStockWasReversed =
                await this.productStockMovementsService.reverseForProductionJob(productionJob.id, {
                    actorUserId: currentUser.id,
                    actorName: currentUser.name,
                    jobNumber: productionJob.jobNumber,
                    orderNumber: this.getProductionOrderNumber(productionJob),
                    companyId,
                    locationId: productionJob.outputLocationId,
                });
            materialStockWasRestored =
                await this.materialStockMovementsService.restoreForProductionJobWithContext(productionJob.id, {
                    actorUserId: currentUser.id,
                    actorName: currentUser.name,
                    jobNumber: productionJob.jobNumber,
                    orderNumber: this.getProductionOrderNumber(productionJob),
                    companyId,
                    locationId: productionJob.materialSourceLocationId,
                });
        }
        catch (error) {
            throw error;
        }
        productionJob.status = 'Cancelled';
        const updatedProductionJob = await productionJob.save();
        await this.cancelRelatedTasksForProductionJob(updatedProductionJob, currentUser, reason, source);
        await this.notifyProductionJobStatusChanged(previousStatus, updatedProductionJob, currentUser.id);
        await this.logProductionJobStatusChanged(previousStatus, updatedProductionJob, currentUser);
        if (materialStockWasRestored) {
            await this.notifyMaterialStockChanged(updatedProductionJob, currentUser.id, 'restored');
            await this.logMaterialStockChanged(updatedProductionJob, currentUser, 'restored');
        }
        if (productStockWasReversed) {
            await this.notifyProductStockChanged(updatedProductionJob, currentUser.id, 'removed');
            await this.logProductStockChanged(updatedProductionJob, currentUser, 'removed');
        }
        return updatedProductionJob;
    }
    async updateStatusForUser(id, updateProductionJobStatusDto, currentUser, options) {
        if (!Number.isInteger(id) || id < 1) {
            throw new common_1.BadRequestException('Invalid production job id.');
        }
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const productionJob = await this.getProductionJobOrThrow(id, companyId);
        const previousStatus = productionJob.status;
        const requestedStatus = updateProductionJobStatusDto.status;
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'productionJobs');
        if (!['Admin', 'Manager'].includes(currentUser.role) &&
            !(currentUser.role === 'Worker' && requestedStatus !== 'Cancelled')) {
            throw new common_1.ForbiddenException('You do not have permission to update production job status.');
        }
        if (requestedStatus === 'Cancelled') {
            return this.cancelProductionJobForUser(productionJob, currentUser, updateProductionJobStatusDto.reason?.trim() ?? '', 'direct');
        }
        const nextStatus = previousStatus === 'Completed' && requestedStatus !== 'Completed'
            ? 'In Progress'
            : requestedStatus;
        const isCompletingProductionJob = previousStatus !== 'Completed' && nextStatus === 'Completed';
        const isReopeningCompletedProductionJob = previousStatus === 'Completed' && nextStatus !== 'Completed';
        let materialStockWasDeducted = false;
        let materialStockWasRestored = false;
        let productStockWasAdded = false;
        let productStockWasReversed = false;
        let linkedOrderForOutput = null;
        let linkedOrderWasMovedBackToPending = false;
        if (isReopeningCompletedProductionJob && !options?.allowApprovedReopen) {
            this.ensureCanDirectlyReopenCompletedProductionJob(currentUser, productionJob);
        }
        if (isCompletingProductionJob && !options?.allowCompletionAction) {
            throw new common_1.BadRequestException('Use Complete production to finish this job.');
        }
        if (isCompletingProductionJob) {
            await this.ensureCanCompleteProductionJob(productionJob.id, companyId);
            const outputLines = await this.getOutputLinesForProductionJob(productionJob);
            if (outputLines.length === 0) {
                throw new common_1.BadRequestException('Add produced items before completing production.');
            }
            try {
                const materialRequirements = await this.getMaterialRequirementsForProductionJob(productionJob);
                materialStockWasDeducted =
                    await this.materialStockMovementsService.deductForProductionJob(productionJob.id, materialRequirements, {
                        actorUserId: currentUser.id,
                        actorName: currentUser.name,
                        jobNumber: productionJob.jobNumber,
                        orderNumber: this.getProductionOrderNumber(productionJob),
                        companyId,
                        locationId: productionJob.materialSourceLocationId,
                    });
                linkedOrderForOutput = this.hasLinkedOrder(productionJob)
                    ? await this.getOrderOrThrow(Number(productionJob.orderId), companyId)
                    : null;
                productStockWasAdded =
                    await this.productStockMovementsService.addForProductionJob(productionJob.id, this.toProductStockOutputItems(outputLines), {
                        actorUserId: currentUser.id,
                        actorName: currentUser.name,
                        jobNumber: productionJob.jobNumber,
                        orderNumber: this.getProductionOrderNumber(productionJob),
                        companyId,
                        locationId: productionJob.outputLocationId,
                    });
            }
            catch (error) {
                if (materialStockWasDeducted) {
                    await this.materialStockMovementsService.restoreForProductionJobWithContext(productionJob.id, { companyId, locationId: productionJob.materialSourceLocationId });
                }
                throw error;
            }
        }
        if (isReopeningCompletedProductionJob) {
            linkedOrderForOutput = this.hasLinkedOrder(productionJob)
                ? await this.getOrderOrThrow(Number(productionJob.orderId), companyId)
                : null;
            try {
                if (linkedOrderForOutput?.status === 'Completed') {
                    await this.moveCompletedOrderBackToPending(Number(productionJob.orderId), currentUser, companyId);
                    linkedOrderWasMovedBackToPending = true;
                }
                productStockWasReversed =
                    await this.productStockMovementsService.reverseForProductionJob(productionJob.id, {
                        actorUserId: currentUser.id,
                        actorName: currentUser.name,
                        jobNumber: productionJob.jobNumber,
                        orderNumber: this.getProductionOrderNumber(productionJob),
                        companyId,
                        locationId: productionJob.outputLocationId,
                    });
                materialStockWasRestored =
                    await this.materialStockMovementsService.restoreForProductionJobWithContext(productionJob.id, {
                        actorUserId: currentUser.id,
                        actorName: currentUser.name,
                        jobNumber: productionJob.jobNumber,
                        orderNumber: this.getProductionOrderNumber(productionJob),
                        companyId,
                        locationId: productionJob.materialSourceLocationId,
                    });
            }
            catch (error) {
                if (productStockWasReversed) {
                    const outputLines = await this.getOutputLinesForProductionJob(productionJob);
                    await this.productStockMovementsService.addForProductionJob(productionJob.id, this.toProductStockOutputItems(outputLines), { companyId, locationId: productionJob.outputLocationId });
                }
                if (linkedOrderWasMovedBackToPending) {
                    await this.movePendingOrderBackToCompleted(Number(productionJob.orderId), currentUser, companyId);
                }
                throw error;
            }
        }
        productionJob.status = nextStatus;
        if (nextStatus === 'Completed') {
            productionJob.completionNote = options?.completionNote?.trim() ?? '';
            productionJob.completionProofName =
                options?.completionProofName?.trim() ?? '';
            productionJob.completedAt = new Date().toISOString();
        }
        else if (previousStatus === 'Completed') {
            productionJob.completedAt = '';
        }
        let updatedProductionJob;
        try {
            updatedProductionJob = await productionJob.save();
        }
        catch (error) {
            if (productStockWasAdded) {
                await this.productStockMovementsService.reverseForProductionJob(productionJob.id, { companyId, locationId: productionJob.outputLocationId });
            }
            if (materialStockWasDeducted) {
                await this.materialStockMovementsService.restoreForProductionJobWithContext(productionJob.id, { companyId, locationId: productionJob.materialSourceLocationId });
            }
            if (materialStockWasRestored) {
                const materialRequirements = await this.getMaterialRequirementsForProductionJob(productionJob);
                await this.materialStockMovementsService.deductForProductionJob(productionJob.id, materialRequirements, { companyId, locationId: productionJob.materialSourceLocationId });
            }
            if (productStockWasReversed) {
                const outputLines = await this.getOutputLinesForProductionJob(productionJob);
                await this.productStockMovementsService.addForProductionJob(productionJob.id, this.toProductStockOutputItems(outputLines), { companyId, locationId: productionJob.outputLocationId });
            }
            if (linkedOrderWasMovedBackToPending) {
                await this.movePendingOrderBackToCompleted(Number(productionJob.orderId), currentUser, companyId);
            }
            throw error;
        }
        if (isReopeningCompletedProductionJob &&
            !linkedOrderWasMovedBackToPending &&
            this.hasLinkedOrder(productionJob)) {
            await this.moveCompletedOrderBackToPending(Number(productionJob.orderId), currentUser, companyId);
        }
        await this.notifyProductionJobStatusChanged(previousStatus, updatedProductionJob, currentUser.id);
        await this.logProductionJobStatusChanged(previousStatus, updatedProductionJob, currentUser);
        if (materialStockWasDeducted) {
            await this.notifyMaterialStockChanged(updatedProductionJob, currentUser.id, 'deducted');
            await this.logMaterialStockChanged(updatedProductionJob, currentUser, 'deducted');
        }
        if (materialStockWasRestored) {
            await this.notifyMaterialStockChanged(updatedProductionJob, currentUser.id, 'restored');
            await this.logMaterialStockChanged(updatedProductionJob, currentUser, 'restored');
        }
        if (productStockWasAdded) {
            await this.notifyProductStockChanged(updatedProductionJob, currentUser.id, 'added');
            await this.logProductStockChanged(updatedProductionJob, currentUser, 'added');
        }
        if (productStockWasReversed) {
            await this.notifyProductStockChanged(updatedProductionJob, currentUser.id, 'removed');
            await this.logProductStockChanged(updatedProductionJob, currentUser, 'removed');
        }
        return updatedProductionJob;
    }
    async reopenFromApprovedRequest(id, actorUserId, nextStatus = 'In Progress') {
        const actor = await this.userModel
            .findOne({ id: actorUserId, status: 'Active' })
            .lean();
        if (!actor) {
            throw new common_1.NotFoundException('User not found.');
        }
        return this.updateStatusForUser(id, { status: nextStatus }, actor, {
            allowApprovedReopen: true,
        });
    }
    async update(id, updateProductionJobDetailsDto, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'productionJobs');
        this.ensureCanManageProductionJobs(currentUser.role);
        if (!Number.isInteger(id) || id < 1) {
            throw new common_1.BadRequestException('Invalid production job id.');
        }
        this.ensureValidDateRange(updateProductionJobDetailsDto.startDate, updateProductionJobDetailsDto.dueDate);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const productionJob = await this.getProductionJobOrThrow(id, companyId);
        if (productionJob.status === 'Completed') {
            throw new common_1.BadRequestException('Reopen this production job before changing its details.');
        }
        await this.ensureDueDateCoversLinkedTasks(productionJob.id, updateProductionJobDetailsDto.dueDate, companyId);
        const connectionMode = updateProductionJobDetailsDto.connectionMode ??
            productionJob.connectionMode ??
            (this.getRelatedOrderIds(productionJob).length > 0
                ? 'Orders'
                : 'Internal');
        const existingConnectionMode = productionJob.connectionMode ??
            (this.getRelatedOrderIds(productionJob).length > 0
                ? 'Orders'
                : 'Internal');
        if (connectionMode !== existingConnectionMode) {
            throw new common_1.BadRequestException('Production mode cannot be changed after the job is created.');
        }
        const relatedOrderIds = updateProductionJobDetailsDto.relatedOrderIds
            ? this.getRequestedRelatedOrderIds(updateProductionJobDetailsDto)
            : this.getRelatedOrderIds(productionJob);
        const relatedOrders = await this.getRelatedOrdersOrThrow(relatedOrderIds, companyId);
        if (connectionMode === 'Internal' && relatedOrders.length > 0) {
            throw new common_1.BadRequestException('Internal production cannot be connected to orders.');
        }
        if (connectionMode === 'Orders' && relatedOrders.length === 0) {
            throw new common_1.BadRequestException('Select at least one related order.');
        }
        for (const order of relatedOrders) {
            this.ensureOrderCanStartProduction(order);
        }
        const lockedLocationId = this.getLockedOrderProductionLocationId(relatedOrders);
        const requestedLocationId = this.ensureProductionLocationMatchesLinkedOrders(updateProductionJobDetailsDto.materialSourceLocationId ??
            updateProductionJobDetailsDto.outputLocationId ??
            productionJob.materialSourceLocationId ??
            productionJob.outputLocationId ??
            null, lockedLocationId);
        const productionLocation = await this.stockLocationsService.getLocationOrDefault(companyId, requestedLocationId);
        const outputLines = updateProductionJobDetailsDto.outputLines
            ? await this.normalizeOutputLines(updateProductionJobDetailsDto.outputLines.map((line) => ({
                ...line,
                outputLocationId: productionLocation.id,
            })), companyId, productionLocation.id, {
                connectionMode,
                relatedOrders,
                currentProductionJobId: productionJob.id,
            })
            : (productionJob.outputLines ?? []);
        const primaryOrder = relatedOrders[0] ?? null;
        productionJob.startDate = updateProductionJobDetailsDto.startDate;
        productionJob.dueDate = updateProductionJobDetailsDto.dueDate;
        productionJob.notes = updateProductionJobDetailsDto.notes?.trim() ?? '';
        productionJob.materialSourceLocationId = productionLocation.id;
        productionJob.materialSourceLocationName = productionLocation.name;
        productionJob.outputLocationId = productionLocation.id;
        productionJob.outputLocationName = productionLocation.name;
        productionJob.connectionMode = connectionMode;
        productionJob.relatedOrders = this.getRelatedOrderViews(relatedOrders);
        productionJob.orderId = primaryOrder?.id ?? null;
        productionJob.orderNumber = primaryOrder?.orderNumber ?? '';
        productionJob.customerName = primaryOrder?.customerName ?? '';
        productionJob.outputLines = outputLines;
        const updatedProductionJob = await productionJob.save();
        await this.logProductionJobUpdated(updatedProductionJob, currentUser);
        return updatedProductionJob;
    }
    async remove(id, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'productionJobs');
        this.ensureCanManageProductionJobs(currentUser.role);
        if (!Number.isInteger(id) || id < 1) {
            throw new common_1.BadRequestException('Invalid production job id.');
        }
        const productionJob = await this.getProductionJobOrThrow(id, currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID);
        if (productionJob.status !== 'Cancelled') {
            throw new common_1.BadRequestException('Cancel this production job before deleting it.');
        }
        await this.ensureCanDeleteProductionJob(productionJob.id, productionJob.companyId ?? company_constants_1.DEFAULT_COMPANY_ID);
        await this.logProductionJobDeleted(productionJob, currentUser);
        await this.productionJobModel.deleteOne({ _id: productionJob._id });
        return {
            message: 'Production job deleted successfully.',
        };
    }
    ensureCanDirectlyReopenCompletedProductionJob(currentUser, productionJob) {
        if (productionJob.createdByUserId === currentUser.id) {
            return;
        }
        throw new common_1.BadRequestException('Send a request so the production job creator can review reopening this completed job.');
    }
};
exports.ProductionJobsService = ProductionJobsService;
exports.ProductionJobsService = ProductionJobsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(production_job_schema_1.ProductionJob.name)),
    __param(1, (0, mongoose_1.InjectModel)(order_schema_1.Order.name)),
    __param(2, (0, mongoose_1.InjectModel)(user_schema_1.User.name)),
    __param(3, (0, mongoose_1.InjectModel)(task_schema_1.Task.name)),
    __param(4, (0, mongoose_1.InjectModel)(product_schema_1.Product.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        notifications_service_1.NotificationsService,
        activity_log_service_1.ActivityLogService,
        material_requirements_service_1.MaterialRequirementsService,
        material_stock_movements_service_1.MaterialStockMovementsService,
        product_stock_movements_service_1.ProductStockMovementsService,
        inventory_movements_service_1.InventoryMovementsService,
        counters_service_1.CountersService,
        stock_locations_service_1.StockLocationsService])
], ProductionJobsService);
//# sourceMappingURL=production-jobs.service.js.map