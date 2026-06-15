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
exports.ActivityLogService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const activity_log_schema_1 = require("./schemas/activity-log.schema");
const user_schema_1 = require("../users/schemas/user.schema");
const order_schema_1 = require("../orders/schemas/order.schema");
const production_job_schema_1 = require("../production-jobs/schemas/production-job.schema");
const task_schema_1 = require("../tasks/schemas/task.schema");
const request_schema_1 = require("../requests/schemas/request.schema");
const product_schema_1 = require("../products/schemas/product.schema");
const supplier_schema_1 = require("../suppliers/schemas/supplier.schema");
const purchase_order_schema_1 = require("../purchase-orders/schemas/purchase-order.schema");
const return_schema_1 = require("../returns/schemas/return.schema");
const quotation_schema_1 = require("../quotations/schemas/quotation.schema");
const shipment_schema_1 = require("../shipments/schemas/shipment.schema");
const financial_record_schema_1 = require("../financial-records/schemas/financial-record.schema");
const counters_service_1 = require("../counters/counters.service");
const company_constants_1 = require("../companies/company.constants");
const accessibility_util_1 = require("../accessibility/accessibility.util");
let ActivityLogService = class ActivityLogService {
    activityLogModel;
    userModel;
    orderModel;
    productionJobModel;
    taskModel;
    requestModel;
    itemModel;
    supplierModel;
    purchaseOrderModel;
    returnModel;
    quotationModel;
    shipmentModel;
    financialRecordModel;
    countersService;
    constructor(activityLogModel, userModel, orderModel, productionJobModel, taskModel, requestModel, itemModel, supplierModel, purchaseOrderModel, returnModel, quotationModel, shipmentModel, financialRecordModel, countersService) {
        this.activityLogModel = activityLogModel;
        this.userModel = userModel;
        this.orderModel = orderModel;
        this.productionJobModel = productionJobModel;
        this.taskModel = taskModel;
        this.requestModel = requestModel;
        this.itemModel = itemModel;
        this.supplierModel = supplierModel;
        this.purchaseOrderModel = purchaseOrderModel;
        this.returnModel = returnModel;
        this.quotationModel = quotationModel;
        this.shipmentModel = shipmentModel;
        this.financialRecordModel = financialRecordModel;
        this.countersService = countersService;
    }
    async createActivity(input) {
        const actor = await this.userModel
            .findOne({ id: input.actorUserId })
            .select({ companyId: 1 })
            .lean();
        const lastActivity = await this.activityLogModel
            .findOne()
            .sort({ id: -1 })
            .lean();
        const nextId = await this.countersService.next('activityLogs', lastActivity?.id ?? 0);
        const activity = new this.activityLogModel({
            id: nextId,
            companyId: input.companyId ?? actor?.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            actorUserId: input.actorUserId,
            actorName: input.actorName,
            actionType: input.actionType,
            title: input.title,
            message: input.message,
            entityType: input.entityType,
            entityId: input.entityId,
            relatedOrderId: input.relatedOrderId ?? null,
            relatedProductionJobId: input.relatedProductionJobId ?? null,
            relatedTaskId: input.relatedTaskId ?? null,
            relatedRequestId: input.relatedRequestId ?? null,
            createdAt: new Date().toISOString(),
            metadata: input.metadata ?? null,
        });
        return activity.save();
    }
    async findRecent(currentUserIdHeader, query) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanViewModule)(currentUser, 'activity');
        this.ensureCanViewGlobalActivity(currentUser.role);
        return this.activityLogModel
            .find({
            companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            ...this.buildRecentQuery(query),
        })
            .sort({ createdAt: -1, id: -1 })
            .limit(this.normalizeLimit(query.limit, 100))
            .lean();
    }
    async getSummary(currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanViewModule)(currentUser, 'activity');
        this.ensureCanViewGlobalActivity(currentUser.role);
        return this.activityLogModel
            .find({ companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID })
            .sort({ createdAt: -1, id: -1 })
            .limit(5)
            .lean();
    }
    async findForEntity(currentUserIdHeader, entityType, entityId, limit) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        await this.ensureCanViewEntityActivity(currentUser, entityType, entityId);
        return this.activityLogModel
            .find({
            companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            ...this.buildEntityQuery(entityType, entityId),
        })
            .sort({ createdAt: -1, id: -1 })
            .limit(this.normalizeLimit(limit, 10))
            .lean();
    }
    buildRecentQuery(query) {
        const filter = {};
        if (query.entityType && query.entityType !== 'all') {
            this.ensureValidEntityType(query.entityType);
            filter.entityType = query.entityType;
        }
        if (query.since) {
            filter.createdAt = { $gte: query.since };
        }
        return filter;
    }
    buildEntityQuery(entityType, entityId) {
        this.ensureValidEntityType(entityType);
        if (!Number.isInteger(entityId) || entityId < 1) {
            throw new common_1.BadRequestException('Choose a valid item.');
        }
        if (entityType === 'order') {
            return {
                $or: [{ entityType, entityId }, { relatedOrderId: entityId }],
            };
        }
        if (entityType === 'productionJob') {
            return {
                $or: [{ entityType, entityId }, { relatedProductionJobId: entityId }],
            };
        }
        if (entityType === 'task') {
            return {
                $or: [{ entityType, entityId }, { relatedTaskId: entityId }],
            };
        }
        if (entityType === 'item') {
            return {
                $or: [{ entityType, entityId }],
            };
        }
        if (entityType === 'supplier' ||
            entityType === 'purchaseOrder' ||
            entityType === 'return' ||
            entityType === 'quotation' ||
            entityType === 'shipment' ||
            entityType === 'financialRecord') {
            return {
                $or: [{ entityType, entityId }],
            };
        }
        return {
            $or: [{ entityType, entityId }, { relatedRequestId: entityId }],
        };
    }
    normalizeLimit(limit, fallback) {
        const normalizedLimit = Number(limit ?? fallback);
        if (!Number.isInteger(normalizedLimit)) {
            return fallback;
        }
        return Math.min(Math.max(normalizedLimit, 1), 100);
    }
    ensureValidEntityType(entityType) {
        if (![
            'order',
            'productionJob',
            'task',
            'request',
            'item',
            'supplier',
            'purchaseOrder',
            'return',
            'quotation',
            'shipment',
            'financialRecord',
        ].includes(entityType)) {
            throw new common_1.BadRequestException('Choose a valid activity type.');
        }
    }
    ensureCanViewGlobalActivity(role) {
        if (!['Admin', 'Manager'].includes(role)) {
            throw new common_1.ForbiddenException('You do not have permission to view activity.');
        }
    }
    async ensureCanViewEntityActivity(currentUser, entityType, entityId) {
        this.ensureValidEntityType(entityType);
        if (entityType === 'order') {
            const order = await this.orderModel
                .findOne({
                id: entityId,
                companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            })
                .lean();
            if (!order) {
                throw new common_1.NotFoundException('Order not found.');
            }
            if (['Admin', 'Manager'].includes(currentUser.role) ||
                (currentUser.role === 'Sales' &&
                    order.createdByUserId === currentUser.id)) {
                return;
            }
        }
        if (entityType === 'productionJob') {
            const productionJob = await this.productionJobModel
                .findOne({
                id: entityId,
                companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            })
                .lean();
            if (!productionJob) {
                throw new common_1.NotFoundException('Production job not found.');
            }
            if (['Admin', 'Manager'].includes(currentUser.role)) {
                return;
            }
        }
        if (entityType === 'task') {
            const task = await this.taskModel
                .findOne({
                id: entityId,
                companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            })
                .lean();
            if (!task) {
                throw new common_1.NotFoundException('Task not found.');
            }
            if (currentUser.role === 'Admin' ||
                currentUser.role === 'Manager' ||
                (['Sales', 'Worker'].includes(currentUser.role) &&
                    task.assignedUserId === currentUser.id)) {
                return;
            }
        }
        if (entityType === 'request') {
            const request = await this.requestModel
                .findOne({
                id: entityId,
                companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            })
                .lean();
            if (!request) {
                throw new common_1.NotFoundException('Request not found.');
            }
            if (['Admin', 'Manager'].includes(currentUser.role) ||
                request.requesterUserId === currentUser.id ||
                request.targetUserId === currentUser.id) {
                return;
            }
        }
        if (entityType === 'item') {
            const item = await this.itemModel
                .findOne({
                id: entityId,
                companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            })
                .lean();
            if (!item) {
                throw new common_1.NotFoundException('Item not found.');
            }
            if (['Admin', 'Manager', 'Sales'].includes(currentUser.role)) {
                return;
            }
        }
        if (entityType === 'supplier') {
            const supplier = await this.supplierModel
                .findOne({
                id: entityId,
                companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            })
                .lean();
            if (!supplier) {
                throw new common_1.NotFoundException('Supplier not found.');
            }
            if (['Admin', 'Manager'].includes(currentUser.role)) {
                return;
            }
        }
        if (entityType === 'purchaseOrder') {
            const purchaseOrder = await this.purchaseOrderModel
                .findOne({
                id: entityId,
                companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            })
                .lean();
            if (!purchaseOrder) {
                throw new common_1.NotFoundException('Purchase order not found.');
            }
            if (['Admin', 'Manager'].includes(currentUser.role)) {
                return;
            }
        }
        if (entityType === 'return') {
            const customerReturn = await this.returnModel
                .findOne({
                id: entityId,
                companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            })
                .lean();
            if (!customerReturn) {
                throw new common_1.NotFoundException('Return not found.');
            }
            if (['Admin', 'Manager'].includes(currentUser.role)) {
                return;
            }
            const order = await this.orderModel
                .findOne({
                id: customerReturn.orderId,
                companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            })
                .lean();
            if (currentUser.role === 'Sales' &&
                order?.createdByUserId === currentUser.id) {
                return;
            }
        }
        if (entityType === 'quotation') {
            const quotation = await this.quotationModel
                .findOne({
                id: entityId,
                companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            })
                .lean();
            if (!quotation) {
                throw new common_1.NotFoundException('Quotation not found.');
            }
            if (['Admin', 'Manager'].includes(currentUser.role) ||
                (currentUser.role === 'Sales' &&
                    quotation.createdByUserId === currentUser.id)) {
                return;
            }
        }
        if (entityType === 'shipment') {
            const shipment = await this.shipmentModel
                .findOne({
                id: entityId,
                companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            })
                .lean();
            if (!shipment) {
                throw new common_1.NotFoundException('Shipment not found.');
            }
            const order = await this.orderModel
                .findOne({
                id: shipment.orderId,
                companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            })
                .lean();
            if (['Admin', 'Manager'].includes(currentUser.role) ||
                (currentUser.role === 'Sales' &&
                    order?.createdByUserId === currentUser.id)) {
                return;
            }
        }
        if (entityType === 'financialRecord') {
            const financialRecord = await this.financialRecordModel
                .findOne({
                id: entityId,
                companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            })
                .lean();
            if (!financialRecord) {
                throw new common_1.NotFoundException('Financial record not found.');
            }
            if (['Admin', 'Manager'].includes(currentUser.role)) {
                return;
            }
        }
        throw new common_1.ForbiddenException('You do not have permission to view this activity.');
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
};
exports.ActivityLogService = ActivityLogService;
exports.ActivityLogService = ActivityLogService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(activity_log_schema_1.ActivityLog.name)),
    __param(1, (0, mongoose_1.InjectModel)(user_schema_1.User.name)),
    __param(2, (0, mongoose_1.InjectModel)(order_schema_1.Order.name)),
    __param(3, (0, mongoose_1.InjectModel)(production_job_schema_1.ProductionJob.name)),
    __param(4, (0, mongoose_1.InjectModel)(task_schema_1.Task.name)),
    __param(5, (0, mongoose_1.InjectModel)(request_schema_1.AppRequest.name)),
    __param(6, (0, mongoose_1.InjectModel)(product_schema_1.Product.name)),
    __param(7, (0, mongoose_1.InjectModel)(supplier_schema_1.Supplier.name)),
    __param(8, (0, mongoose_1.InjectModel)(purchase_order_schema_1.PurchaseOrder.name)),
    __param(9, (0, mongoose_1.InjectModel)(return_schema_1.CustomerReturn.name)),
    __param(10, (0, mongoose_1.InjectModel)(quotation_schema_1.Quotation.name)),
    __param(11, (0, mongoose_1.InjectModel)(shipment_schema_1.Shipment.name)),
    __param(12, (0, mongoose_1.InjectModel)(financial_record_schema_1.FinancialRecord.name)),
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
        counters_service_1.CountersService])
], ActivityLogService);
//# sourceMappingURL=activity-log.service.js.map