import { Model } from 'mongoose';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { AttachmentsService } from '../attachments/attachments.service';
import { CountersService } from '../counters/counters.service';
import { NotificationsService } from '../notifications/notifications.service';
import { Order } from '../orders/schemas/order.schema';
import { ProductionJob } from '../production-jobs/schemas/production-job.schema';
import { User } from '../users/schemas/user.schema';
import { CreateShipmentDto } from './dto/create-shipment.dto';
import { ShipmentDeliveredDto, ShipmentIssueDto, ShipmentNoteDto } from './dto/shipment-action.dto';
import { Shipment, ShipmentDocument } from './schemas/shipment.schema';
export declare class ShipmentsService {
    private readonly shipmentModel;
    private readonly orderModel;
    private readonly productionJobModel;
    private readonly userModel;
    private readonly countersService;
    private readonly activityLogService;
    private readonly notificationsService;
    private readonly attachmentsService;
    constructor(shipmentModel: Model<ShipmentDocument>, orderModel: Model<Order>, productionJobModel: Model<ProductionJob>, userModel: Model<User>, countersService: CountersService, activityLogService: ActivityLogService, notificationsService: NotificationsService, attachmentsService: AttachmentsService);
    findAll(currentUser: User, orderId?: string): Promise<(import("mongoose").Document<unknown, {}, Shipment, {}, import("mongoose").DefaultSchemaOptions> & Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & Required<{
        _id: import("mongoose").Types.ObjectId;
    }>)[]>;
    findEligibleOrderIds(currentUser: User, status: string): Promise<number[]>;
    private getAccessibleOrderOrThrow;
    create(currentUser: User, dto: CreateShipmentDto): Promise<import("mongoose").Document<unknown, {}, import("mongoose").Document<unknown, {}, Shipment, {}, import("mongoose").DefaultSchemaOptions> & Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").Document<unknown, {}, Shipment, {}, import("mongoose").DefaultSchemaOptions> & Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & Required<{
        _id: import("mongoose").Types.ObjectId;
    }>>;
    update(id: number, currentUser: User, dto: CreateShipmentDto): Promise<import("mongoose").Document<unknown, {}, import("mongoose").Document<unknown, {}, Shipment, {}, import("mongoose").DefaultSchemaOptions> & Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").Document<unknown, {}, Shipment, {}, import("mongoose").DefaultSchemaOptions> & Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & Required<{
        _id: import("mongoose").Types.ObjectId;
    }>>;
    markReady(id: number, currentUser: User, dto: ShipmentNoteDto): Promise<import("mongoose").Document<unknown, {}, import("mongoose").Document<unknown, {}, Shipment, {}, import("mongoose").DefaultSchemaOptions> & Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").Document<unknown, {}, Shipment, {}, import("mongoose").DefaultSchemaOptions> & Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & Required<{
        _id: import("mongoose").Types.ObjectId;
    }>>;
    markShipped(id: number, currentUser: User, dto: ShipmentNoteDto): Promise<import("mongoose").Document<unknown, {}, import("mongoose").Document<unknown, {}, Shipment, {}, import("mongoose").DefaultSchemaOptions> & Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").Document<unknown, {}, Shipment, {}, import("mongoose").DefaultSchemaOptions> & Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & Required<{
        _id: import("mongoose").Types.ObjectId;
    }>>;
    markDelivered(id: number, currentUser: User, dto: ShipmentDeliveredDto): Promise<import("mongoose").Document<unknown, {}, import("mongoose").Document<unknown, {}, Shipment, {}, import("mongoose").DefaultSchemaOptions> & Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").Document<unknown, {}, Shipment, {}, import("mongoose").DefaultSchemaOptions> & Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & Required<{
        _id: import("mongoose").Types.ObjectId;
    }>>;
    markIssue(id: number, currentUser: User, dto: ShipmentIssueDto): Promise<import("mongoose").Document<unknown, {}, import("mongoose").Document<unknown, {}, Shipment, {}, import("mongoose").DefaultSchemaOptions> & Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").Document<unknown, {}, Shipment, {}, import("mongoose").DefaultSchemaOptions> & Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & Required<{
        _id: import("mongoose").Types.ObjectId;
    }>>;
    cancel(id: number, currentUser: User, dto: ShipmentNoteDto): Promise<import("mongoose").Document<unknown, {}, import("mongoose").Document<unknown, {}, Shipment, {}, import("mongoose").DefaultSchemaOptions> & Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").Document<unknown, {}, Shipment, {}, import("mongoose").DefaultSchemaOptions> & Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & Required<{
        _id: import("mongoose").Types.ObjectId;
    }>>;
    undoLatestAction(id: number, currentUser: User, dto: ShipmentNoteDto): Promise<import("mongoose").Document<unknown, {}, import("mongoose").Document<unknown, {}, Shipment, {}, import("mongoose").DefaultSchemaOptions> & Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").Document<unknown, {}, Shipment, {}, import("mongoose").DefaultSchemaOptions> & Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & Required<{
        _id: import("mongoose").Types.ObjectId;
    }>>;
    private transitionShipment;
    private getShipmentOrThrow;
    private getOrderOrThrow;
    private ensureCanAccessShipmentLocation;
    private ensureOrderProductionReady;
    private validateProofAttachments;
    private logShipment;
    private notifyOrderCreator;
    private notifyManagersAndAdmins;
    private requireText;
    private appendNote;
    private findLatestActiveHistoryIndex;
    private generateShipmentNumber;
    private ensureCanView;
    private ensureCanManage;
}
