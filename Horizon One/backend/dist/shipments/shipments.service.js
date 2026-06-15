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
exports.ShipmentsService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const activity_log_service_1 = require("../activity-log/activity-log.service");
const attachments_service_1 = require("../attachments/attachments.service");
const company_constants_1 = require("../companies/company.constants");
const counters_service_1 = require("../counters/counters.service");
const notifications_service_1 = require("../notifications/notifications.service");
const order_schema_1 = require("../orders/schemas/order.schema");
const production_job_schema_1 = require("../production-jobs/schemas/production-job.schema");
const user_schema_1 = require("../users/schemas/user.schema");
const shipment_schema_1 = require("./schemas/shipment.schema");
const accessibility_util_1 = require("../accessibility/accessibility.util");
const order_access_util_1 = require("../orders/order-access.util");
let ShipmentsService = class ShipmentsService {
    shipmentModel;
    orderModel;
    productionJobModel;
    userModel;
    countersService;
    activityLogService;
    notificationsService;
    attachmentsService;
    constructor(shipmentModel, orderModel, productionJobModel, userModel, countersService, activityLogService, notificationsService, attachmentsService) {
        this.shipmentModel = shipmentModel;
        this.orderModel = orderModel;
        this.productionJobModel = productionJobModel;
        this.userModel = userModel;
        this.countersService = countersService;
        this.activityLogService = activityLogService;
        this.notificationsService = notificationsService;
        this.attachmentsService = attachmentsService;
    }
    async findAll(currentUser, orderId) {
        (0, accessibility_util_1.assertCanViewModule)(currentUser, 'shipments');
        this.ensureCanView(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const filter = { companyId };
        const normalizedOrderId = Number(orderId);
        if (Number.isInteger(normalizedOrderId) && normalizedOrderId > 0) {
            filter.orderId = normalizedOrderId;
        }
        const shipments = await this.shipmentModel
            .find(filter)
            .sort({ createdAt: -1, id: -1 })
            .lean();
        return shipments;
    }
    async findEligibleOrderIds(currentUser, status) {
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        return (0, order_access_util_1.filterAccessibleOrdersForUser)(currentUser, await this.orderModel
            .find({ companyId, status })
            .select({ id: 1, createdByUserId: 1, fulfillmentLocationId: 1 })
            .lean()).map((order) => order.id);
    }
    async getAccessibleOrderOrThrow(orderId, currentUser) {
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const order = await this.orderModel
            .findOne({ id: orderId, companyId })
            .lean();
        if (!order) {
            throw new common_1.NotFoundException('Order not found.');
        }
        return order;
    }
    async create(currentUser, dto) {
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'shipments');
        this.ensureCanManage(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const order = await this.getOrderOrThrow(dto.orderId, currentUser);
        if (order.status !== 'Ready to Ship') {
            throw new common_1.BadRequestException('Only ready to ship orders can be added to shipment.');
        }
        await this.ensureOrderProductionReady(order.id, companyId);
        const existing = await this.shipmentModel
            .findOne({ companyId, orderId: order.id, status: { $ne: 'Cancelled' } })
            .lean();
        if (existing) {
            throw new common_1.BadRequestException('This order already has an active shipment.');
        }
        const now = new Date().toISOString();
        const lastShipment = await this.shipmentModel.findOne().sort({ id: -1 }).lean();
        const nextId = await this.countersService.next('shipments', lastShipment?.id ?? 0);
        const shipment = await this.shipmentModel.create({
            id: nextId,
            companyId,
            shipmentNumber: this.generateShipmentNumber(nextId),
            orderId: order.id,
            orderNumber: order.orderNumber,
            customerId: order.customerId,
            customerName: order.customerName,
            status: 'Draft',
            deliveryAddress: this.requireText(dto.deliveryAddress, 'Delivery address is required.'),
            contactName: dto.contactName?.trim() ?? '',
            contactPhone: dto.contactPhone?.trim() ?? '',
            carrierName: dto.carrierName?.trim() ?? '',
            driverName: dto.driverName?.trim() ?? '',
            trackingNumber: dto.trackingNumber?.trim() ?? '',
            plannedShipDate: dto.plannedShipDate || null,
            deliveryNote: dto.deliveryNote?.trim() ?? '',
            proofAttachmentIds: [],
            createdByUserId: currentUser.id,
            createdByName: currentUser.name,
            createdAt: now,
            updatedAt: now,
        });
        await this.logShipment(shipment, currentUser, 'shipment.created', 'Shipment created');
        await this.notifyOrderCreator(currentUser, shipment, 'Shipment created', `${shipment.shipmentNumber} was created for ${shipment.orderNumber}.`, 'shipment.created');
        return shipment;
    }
    async update(id, currentUser, dto) {
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'shipments');
        this.ensureCanManage(currentUser.role);
        const shipment = await this.getShipmentOrThrow(id, currentUser);
        await this.ensureCanAccessShipmentLocation(currentUser, shipment);
        if (!['Draft', 'Ready to Ship'].includes(shipment.status)) {
            throw new common_1.BadRequestException('Only draft or ready shipments can be edited.');
        }
        if (dto.orderId !== shipment.orderId) {
            throw new common_1.BadRequestException('Create a new shipment to change the order.');
        }
        const updated = await this.shipmentModel.findOneAndUpdate({ id, companyId: shipment.companyId ?? company_constants_1.DEFAULT_COMPANY_ID }, {
            $set: {
                deliveryAddress: this.requireText(dto.deliveryAddress, 'Delivery address is required.'),
                contactName: dto.contactName?.trim() ?? '',
                contactPhone: dto.contactPhone?.trim() ?? '',
                carrierName: dto.carrierName?.trim() ?? '',
                driverName: dto.driverName?.trim() ?? '',
                trackingNumber: dto.trackingNumber?.trim() ?? '',
                plannedShipDate: dto.plannedShipDate || null,
                deliveryNote: dto.deliveryNote?.trim() ?? '',
                updatedAt: new Date().toISOString(),
            },
        }, { returnDocument: 'after', runValidators: true });
        if (!updated) {
            throw new common_1.NotFoundException('Shipment not found.');
        }
        await this.logShipment(updated, currentUser, 'shipment.updated', 'Shipment updated');
        return updated;
    }
    markReady(id, currentUser, dto) {
        return this.transitionShipment(id, currentUser, 'Ready to Ship', ['Draft'], {
            actionType: 'shipment.ready',
            title: 'Shipment ready to ship',
            note: dto.note,
        });
    }
    markShipped(id, currentUser, dto) {
        return this.transitionShipment(id, currentUser, 'Shipped', ['Ready to Ship'], {
            actionType: 'shipment.shipped',
            title: 'Shipment shipped',
            note: dto.note,
            setFields: { shippedAt: new Date().toISOString() },
            notifyTitle: 'Shipment shipped',
            notifyType: 'shipment.shipped',
        });
    }
    async markDelivered(id, currentUser, dto) {
        const shipment = await this.transitionShipment(id, currentUser, 'Delivered', ['Shipped'], {
            actionType: 'shipment.delivered',
            title: 'Shipment delivered',
            note: dto.note,
            setFields: {
                deliveredAt: new Date().toISOString(),
                proofAttachmentIds: await this.validateProofAttachments(currentUser, id, dto.proofAttachmentIds ?? []),
            },
            notifyTitle: 'Shipment delivered',
            notifyType: 'shipment.delivered',
        });
        return shipment;
    }
    markIssue(id, currentUser, dto) {
        const note = this.requireText(dto.note, 'Delivery issue note is required.');
        return this.transitionShipment(id, currentUser, 'Failed / Issue', ['Ready to Ship', 'Shipped'], {
            actionType: 'shipment.issue',
            title: 'Delivery issue reported',
            note,
            notifyTitle: 'Delivery issue reported',
            notifyType: 'shipment.issue',
            notifyManagers: true,
        });
    }
    cancel(id, currentUser, dto) {
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'shipments');
        if (currentUser.role === 'Worker') {
            throw new common_1.UnauthorizedException('Workers cannot cancel shipments.');
        }
        return this.transitionShipment(id, currentUser, 'Cancelled', ['Draft', 'Ready to Ship'], {
            actionType: 'shipment.cancelled',
            title: 'Shipment cancelled',
            note: dto.note,
        });
    }
    async undoLatestAction(id, currentUser, dto) {
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'shipments');
        this.ensureCanManage(currentUser.role);
        const shipment = await this.getShipmentOrThrow(id, currentUser);
        const history = shipment.statusHistory ?? [];
        const latestIndex = this.findLatestActiveHistoryIndex(history);
        if (latestIndex < 0) {
            throw new common_1.BadRequestException('This action cannot be undone.');
        }
        const latest = history[latestIndex];
        if (shipment.status !== latest.toStatus) {
            throw new common_1.BadRequestException('This action cannot be undone because a later action has happened.');
        }
        const now = new Date().toISOString();
        const undoReason = dto.note?.trim() ?? '';
        const updatedHistory = history.map((entry, index) => index === latestIndex
            ? {
                ...entry,
                undoneAt: now,
                undoneByUserId: currentUser.id,
                undoneByName: currentUser.name,
                undoReason,
            }
            : entry);
        const setFields = {
            status: latest.fromStatus,
            statusHistory: updatedHistory,
            updatedAt: now,
        };
        if (latest.toStatus === 'Delivered') {
            setFields.deliveredAt = null;
            setFields.proofAttachmentIds = [];
        }
        if (latest.toStatus === 'Shipped') {
            setFields.shippedAt = null;
        }
        const updated = await this.shipmentModel.findOneAndUpdate({ id, companyId: shipment.companyId ?? company_constants_1.DEFAULT_COMPANY_ID }, { $set: setFields }, { returnDocument: 'after', runValidators: true });
        if (!updated) {
            throw new common_1.NotFoundException('Shipment not found.');
        }
        await this.logShipment(updated, currentUser, 'shipment.undo', 'Shipment action undone', undoReason || `${latest.toStatus} was undone and shipment returned to ${latest.fromStatus}.`);
        await this.notifyOrderCreator(currentUser, updated, 'Shipment action undone', `${updated.shipmentNumber} returned to ${updated.status}.`, 'shipment.undo');
        return updated;
    }
    async transitionShipment(id, currentUser, status, allowedStatuses, input) {
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'shipments');
        this.ensureCanManage(currentUser.role);
        const shipment = await this.getShipmentOrThrow(id, currentUser);
        if (!allowedStatuses.includes(shipment.status)) {
            throw new common_1.BadRequestException(`${input.title} is not available from ${shipment.status}.`);
        }
        const note = input.note?.trim() ?? '';
        const now = new Date().toISOString();
        const statusHistory = [
            ...(shipment.statusHistory ?? []),
            {
                action: input.actionType,
                fromStatus: shipment.status,
                toStatus: status,
                note,
                userId: currentUser.id,
                userName: currentUser.name,
                createdAt: now,
                undoneAt: null,
                undoneByUserId: null,
                undoneByName: null,
                undoReason: '',
            },
        ];
        const updated = await this.shipmentModel.findOneAndUpdate({ id, companyId: shipment.companyId ?? company_constants_1.DEFAULT_COMPANY_ID }, {
            $set: {
                status,
                ...(note ? { deliveryNote: this.appendNote(shipment.deliveryNote, note) } : {}),
                ...(input.setFields ?? {}),
                statusHistory,
                updatedAt: now,
            },
        }, { returnDocument: 'after', runValidators: true });
        if (!updated) {
            throw new common_1.NotFoundException('Shipment not found.');
        }
        await this.logShipment(updated, currentUser, input.actionType, input.title, note);
        if (input.notifyTitle && input.notifyType) {
            await this.notifyOrderCreator(currentUser, updated, input.notifyTitle, `${updated.shipmentNumber} for ${updated.orderNumber} is now ${updated.status}.`, input.notifyType);
        }
        if (input.notifyManagers) {
            await this.notifyManagersAndAdmins(currentUser, updated, input.notifyTitle ?? input.title, `${updated.shipmentNumber} has a delivery issue.${note ? ` ${note}` : ''}`, input.notifyType ?? input.actionType);
        }
        return updated;
    }
    async getShipmentOrThrow(id, currentUser) {
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const shipment = await this.shipmentModel.findOne({ id, companyId }).lean();
        if (!shipment) {
            throw new common_1.NotFoundException('Shipment not found.');
        }
        await this.ensureCanAccessShipmentLocation(currentUser, shipment);
        return shipment;
    }
    async getOrderOrThrow(orderId, currentUser) {
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const order = await this.getAccessibleOrderOrThrow(orderId, currentUser);
        return order;
    }
    async ensureCanAccessShipmentLocation(currentUser, shipment) {
        void currentUser;
        void shipment;
    }
    async ensureOrderProductionReady(orderId, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        const linkedProductionJobs = await this.productionJobModel
            .find({
            companyId,
            $or: [{ orderId }, { 'relatedOrders.orderId': orderId }],
        })
            .lean();
        if (linkedProductionJobs.length > 0 &&
            linkedProductionJobs.some((job) => job.status !== 'Completed')) {
            throw new common_1.BadRequestException('This order cannot be shipped until linked production is completed and the order is marked ready again.');
        }
    }
    async validateProofAttachments(currentUser, shipmentId, ids) {
        return this.attachmentsService.validateAttachmentIdsForEntity(currentUser, {
            attachmentIds: ids,
            entityType: 'shipment',
            entityId: shipmentId,
            isProof: true,
            errorMessage: 'Delivery proof files must belong to this shipment.',
        });
    }
    async logShipment(shipment, actor, actionType, title, note) {
        await this.activityLogService.createActivity({
            actorUserId: actor.id,
            actorName: actor.name,
            actionType,
            title,
            message: note?.trim()
                ? `${shipment.shipmentNumber}: ${note.trim()}`
                : `${shipment.shipmentNumber} for ${shipment.orderNumber} is ${shipment.status}.`,
            entityType: 'shipment',
            entityId: shipment.id,
            relatedOrderId: shipment.orderId,
            companyId: shipment.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            metadata: {
                entityLabel: shipment.shipmentNumber,
                orderNumber: shipment.orderNumber,
                customerName: shipment.customerName,
                status: shipment.status,
            },
        });
    }
    async notifyOrderCreator(actor, shipment, title, message, type) {
        const order = await this.orderModel
            .findOne({
            id: shipment.orderId,
            companyId: shipment.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
        })
            .select({ createdByUserId: 1 })
            .lean();
        await this.notificationsService.createForRecipients([order?.createdByUserId], {
            actorUserId: actor.id,
            title,
            message,
            type,
            relatedEntityType: 'shipment',
            relatedEntityId: shipment.id,
        });
    }
    async notifyManagersAndAdmins(actor, shipment, title, message, type) {
        const recipients = await this.userModel
            .find({
            companyId: shipment.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            role: { $in: ['Admin', 'Manager'] },
            status: 'Active',
            id: { $ne: actor.id },
        })
            .select({ id: 1 })
            .lean();
        await this.notificationsService.createForRecipients(recipients.map((user) => user.id), {
            actorUserId: actor.id,
            title,
            message,
            type,
            relatedEntityType: 'shipment',
            relatedEntityId: shipment.id,
        });
    }
    requireText(value, message) {
        const clean = value?.trim() ?? '';
        if (!clean) {
            throw new common_1.BadRequestException(message);
        }
        return clean;
    }
    appendNote(current, note) {
        return [current?.trim(), note.trim()].filter(Boolean).join('\n');
    }
    findLatestActiveHistoryIndex(history) {
        for (let index = history.length - 1; index >= 0; index -= 1) {
            if (!history[index].undoneAt) {
                return index;
            }
        }
        return -1;
    }
    generateShipmentNumber(id) {
        return `SHP-${String(id).padStart(4, '0')}`;
    }
    ensureCanView(role) {
        if (!['Admin', 'Manager', 'Sales', 'Worker'].includes(role)) {
            throw new common_1.UnauthorizedException('You cannot view shipments.');
        }
    }
    ensureCanManage(role) {
        if (!['Admin', 'Manager', 'Sales', 'Worker'].includes(role)) {
            throw new common_1.UnauthorizedException('You cannot manage shipments.');
        }
    }
};
exports.ShipmentsService = ShipmentsService;
exports.ShipmentsService = ShipmentsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(shipment_schema_1.Shipment.name)),
    __param(1, (0, mongoose_1.InjectModel)(order_schema_1.Order.name)),
    __param(2, (0, mongoose_1.InjectModel)(production_job_schema_1.ProductionJob.name)),
    __param(3, (0, mongoose_1.InjectModel)(user_schema_1.User.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        counters_service_1.CountersService,
        activity_log_service_1.ActivityLogService,
        notifications_service_1.NotificationsService,
        attachments_service_1.AttachmentsService])
], ShipmentsService);
//# sourceMappingURL=shipments.service.js.map