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
exports.EntityAccessService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const company_constants_1 = require("../companies/company.constants");
const order_schema_1 = require("../orders/schemas/order.schema");
const product_schema_1 = require("../products/schemas/product.schema");
const production_job_schema_1 = require("../production-jobs/schemas/production-job.schema");
const purchase_order_schema_1 = require("../purchase-orders/schemas/purchase-order.schema");
const quotation_schema_1 = require("../quotations/schemas/quotation.schema");
const return_schema_1 = require("../returns/schemas/return.schema");
const request_schema_1 = require("../requests/schemas/request.schema");
const shipment_schema_1 = require("../shipments/schemas/shipment.schema");
const supplier_schema_1 = require("../suppliers/schemas/supplier.schema");
const task_schema_1 = require("../tasks/schemas/task.schema");
const accessibility_util_1 = require("../accessibility/accessibility.util");
let EntityAccessService = class EntityAccessService {
    orderModel;
    productionJobModel;
    taskModel;
    itemModel;
    supplierModel;
    purchaseOrderModel;
    returnModel;
    requestModel;
    shipmentModel;
    quotationModel;
    constructor(orderModel, productionJobModel, taskModel, itemModel, supplierModel, purchaseOrderModel, returnModel, requestModel, shipmentModel, quotationModel) {
        this.orderModel = orderModel;
        this.productionJobModel = productionJobModel;
        this.taskModel = taskModel;
        this.itemModel = itemModel;
        this.supplierModel = supplierModel;
        this.purchaseOrderModel = purchaseOrderModel;
        this.returnModel = returnModel;
        this.requestModel = requestModel;
        this.shipmentModel = shipmentModel;
        this.quotationModel = quotationModel;
    }
    async ensureCanEdit(currentUser, entityType, entityId) {
        await this.ensureCanView(currentUser, entityType, entityId);
        const moduleKey = this.getModuleKey(entityType);
        if (moduleKey) {
            (0, accessibility_util_1.assertCanEditModule)(currentUser, moduleKey);
            return;
        }
        if (entityType === 'request') {
            await this.ensureCanEditRequest(currentUser, entityId);
            return;
        }
        throw new common_1.ForbiddenException('You can view this record but cannot perform this action.');
    }
    async ensureCanView(currentUser, entityType, entityId) {
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const moduleKey = this.getModuleKey(entityType);
        if (moduleKey) {
            (0, accessibility_util_1.assertCanViewModule)(currentUser, moduleKey);
        }
        if (entityType === 'order') {
            const order = await this.orderModel
                .findOne({ id: entityId, companyId })
                .lean();
            if (!order) {
                throw new common_1.NotFoundException('Order not found.');
            }
            return;
        }
        if (entityType === 'productionJob') {
            const job = await this.productionJobModel
                .findOne({ id: entityId, companyId })
                .lean();
            if (!job) {
                throw new common_1.NotFoundException('Production job not found.');
            }
            return;
        }
        if (entityType === 'task') {
            const task = await this.taskModel
                .findOne({ id: entityId, companyId })
                .lean();
            if (!task) {
                throw new common_1.NotFoundException('Task not found.');
            }
            if (this.hasModuleWideAccess(currentUser) || this.canAccessTask(currentUser, task)) {
                return;
            }
        }
        if (entityType === 'item') {
            const item = await this.itemModel
                .findOne({ id: entityId, companyId })
                .lean();
            if (!item) {
                throw new common_1.NotFoundException('Item not found.');
            }
            return;
        }
        if (entityType === 'supplier') {
            const supplier = await this.supplierModel
                .findOne({ id: entityId, companyId })
                .lean();
            if (!supplier) {
                throw new common_1.NotFoundException('Supplier not found.');
            }
            return;
        }
        if (entityType === 'purchaseOrder') {
            const purchaseOrder = await this.purchaseOrderModel
                .findOne({ id: entityId, companyId })
                .lean();
            if (!purchaseOrder) {
                throw new common_1.NotFoundException('Purchase order not found.');
            }
            return;
        }
        if (entityType === 'return') {
            const customerReturn = await this.returnModel
                .findOne({ id: entityId, companyId })
                .lean();
            if (!customerReturn) {
                throw new common_1.NotFoundException('Return not found.');
            }
            return;
        }
        if (entityType === 'request') {
            const request = await this.requestModel
                .findOne({ id: entityId, companyId })
                .lean();
            if (!request) {
                throw new common_1.NotFoundException('Request not found.');
            }
            if (this.hasModuleWideAccess(currentUser) ||
                request.requesterUserId === currentUser.id ||
                request.targetUserId === currentUser.id) {
                return;
            }
        }
        if (entityType === 'shipment') {
            const shipment = await this.shipmentModel
                .findOne({ id: entityId, companyId })
                .lean();
            if (!shipment) {
                throw new common_1.NotFoundException('Shipment not found.');
            }
            return;
        }
        if (entityType === 'quotation') {
            const quotation = await this.quotationModel
                .findOne({ id: entityId, companyId })
                .lean();
            if (!quotation) {
                throw new common_1.NotFoundException('Quotation not found.');
            }
            return;
        }
        throw new common_1.ForbiddenException('You do not have permission to view this record.');
    }
    async getNotificationRecipients(currentUser, entityType, entityId) {
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const recipients = new Set();
        if (entityType === 'order') {
            const order = await this.orderModel
                .findOne({ id: entityId, companyId })
                .lean();
            if (order?.createdByUserId)
                recipients.add(order.createdByUserId);
        }
        if (entityType === 'productionJob') {
            const job = await this.productionJobModel
                .findOne({ id: entityId, companyId })
                .lean();
            if (job?.createdByUserId)
                recipients.add(job.createdByUserId);
        }
        if (entityType === 'task') {
            const task = await this.taskModel
                .findOne({ id: entityId, companyId })
                .lean();
            if (task?.assignedUserId)
                recipients.add(task.assignedUserId);
            if (task?.assignedByUserId)
                recipients.add(task.assignedByUserId);
        }
        if (entityType === 'purchaseOrder') {
            const purchaseOrder = await this.purchaseOrderModel
                .findOne({ id: entityId, companyId })
                .lean();
            if (purchaseOrder?.createdByUserId)
                recipients.add(purchaseOrder.createdByUserId);
        }
        if (entityType === 'return') {
            const customerReturn = await this.returnModel
                .findOne({ id: entityId, companyId })
                .lean();
            if (customerReturn?.createdByUserId)
                recipients.add(customerReturn.createdByUserId);
            if (customerReturn?.orderId) {
                const order = await this.orderModel
                    .findOne({ id: customerReturn.orderId, companyId })
                    .lean();
                if (order?.createdByUserId)
                    recipients.add(order.createdByUserId);
            }
        }
        if (entityType === 'request') {
            const request = await this.requestModel
                .findOne({ id: entityId, companyId })
                .lean();
            if (request?.requesterUserId)
                recipients.add(request.requesterUserId);
            if (request?.targetUserId)
                recipients.add(request.targetUserId);
        }
        if (entityType === 'shipment') {
            const shipment = await this.shipmentModel
                .findOne({ id: entityId, companyId })
                .lean();
            if (shipment?.createdByUserId)
                recipients.add(shipment.createdByUserId);
            if (shipment?.orderId) {
                const order = await this.orderModel
                    .findOne({ id: shipment.orderId, companyId })
                    .lean();
                if (order?.createdByUserId)
                    recipients.add(order.createdByUserId);
            }
        }
        if (entityType === 'quotation') {
            const quotation = await this.quotationModel
                .findOne({ id: entityId, companyId })
                .lean();
            if (quotation?.createdByUserId)
                recipients.add(quotation.createdByUserId);
        }
        recipients.delete(currentUser.id);
        return Array.from(recipients);
    }
    async ensureCanEditRequest(currentUser, entityId) {
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const request = await this.requestModel
            .findOne({ id: entityId, companyId })
            .lean();
        if (!request) {
            throw new common_1.NotFoundException('Request not found.');
        }
        if (this.hasModuleWideAccess(currentUser) ||
            request.requesterUserId === currentUser.id ||
            request.targetUserId === currentUser.id) {
            return;
        }
        throw new common_1.ForbiddenException('You can view this record but cannot perform this action.');
    }
    getModuleKey(entityType) {
        const moduleKeys = {
            order: 'orders',
            productionJob: 'productionJobs',
            task: 'tasks',
            item: 'items',
            supplier: 'suppliers',
            purchaseOrder: 'purchaseOrders',
            return: 'returns',
            quotation: 'quotations',
            shipment: 'shipments',
        };
        return moduleKeys[entityType] ?? null;
    }
    hasModuleWideAccess(currentUser) {
        return Boolean(currentUser.isOwner) || ['Admin', 'Manager'].includes(currentUser.role);
    }
    canAccessTask(currentUser, task) {
        return (task.assignedUserId === currentUser.id ||
            task.assignedByUserId === currentUser.id);
    }
};
exports.EntityAccessService = EntityAccessService;
exports.EntityAccessService = EntityAccessService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(order_schema_1.Order.name)),
    __param(1, (0, mongoose_1.InjectModel)(production_job_schema_1.ProductionJob.name)),
    __param(2, (0, mongoose_1.InjectModel)(task_schema_1.Task.name)),
    __param(3, (0, mongoose_1.InjectModel)(product_schema_1.Product.name)),
    __param(4, (0, mongoose_1.InjectModel)(supplier_schema_1.Supplier.name)),
    __param(5, (0, mongoose_1.InjectModel)(purchase_order_schema_1.PurchaseOrder.name)),
    __param(6, (0, mongoose_1.InjectModel)(return_schema_1.CustomerReturn.name)),
    __param(7, (0, mongoose_1.InjectModel)(request_schema_1.AppRequest.name)),
    __param(8, (0, mongoose_1.InjectModel)(shipment_schema_1.Shipment.name)),
    __param(9, (0, mongoose_1.InjectModel)(quotation_schema_1.Quotation.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model])
], EntityAccessService);
//# sourceMappingURL=entity-access.service.js.map