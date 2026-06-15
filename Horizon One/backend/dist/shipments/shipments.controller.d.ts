import { User } from '../users/schemas/user.schema';
import { CreateShipmentDto } from './dto/create-shipment.dto';
import { ShipmentDeliveredDto, ShipmentIssueDto, ShipmentNoteDto } from './dto/shipment-action.dto';
import { ShipmentsService } from './shipments.service';
export declare class ShipmentsController {
    private readonly shipmentsService;
    constructor(shipmentsService: ShipmentsService);
    findAll(currentUser: User, orderId?: string): Promise<(import("mongoose").Document<unknown, {}, import("./schemas/shipment.schema").Shipment, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/shipment.schema").Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & Required<{
        _id: import("mongoose").Types.ObjectId;
    }>)[]>;
    create(currentUser: User, createShipmentDto: CreateShipmentDto): Promise<import("mongoose").Document<unknown, {}, import("mongoose").Document<unknown, {}, import("./schemas/shipment.schema").Shipment, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/shipment.schema").Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").Document<unknown, {}, import("./schemas/shipment.schema").Shipment, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/shipment.schema").Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & Required<{
        _id: import("mongoose").Types.ObjectId;
    }>>;
    update(id: number, currentUser: User, updateShipmentDto: CreateShipmentDto): Promise<import("mongoose").Document<unknown, {}, import("mongoose").Document<unknown, {}, import("./schemas/shipment.schema").Shipment, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/shipment.schema").Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").Document<unknown, {}, import("./schemas/shipment.schema").Shipment, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/shipment.schema").Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & Required<{
        _id: import("mongoose").Types.ObjectId;
    }>>;
    markReady(id: number, currentUser: User, dto: ShipmentNoteDto): Promise<import("mongoose").Document<unknown, {}, import("mongoose").Document<unknown, {}, import("./schemas/shipment.schema").Shipment, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/shipment.schema").Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").Document<unknown, {}, import("./schemas/shipment.schema").Shipment, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/shipment.schema").Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & Required<{
        _id: import("mongoose").Types.ObjectId;
    }>>;
    markShipped(id: number, currentUser: User, dto: ShipmentNoteDto): Promise<import("mongoose").Document<unknown, {}, import("mongoose").Document<unknown, {}, import("./schemas/shipment.schema").Shipment, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/shipment.schema").Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").Document<unknown, {}, import("./schemas/shipment.schema").Shipment, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/shipment.schema").Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & Required<{
        _id: import("mongoose").Types.ObjectId;
    }>>;
    markDelivered(id: number, currentUser: User, dto: ShipmentDeliveredDto): Promise<import("mongoose").Document<unknown, {}, import("mongoose").Document<unknown, {}, import("./schemas/shipment.schema").Shipment, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/shipment.schema").Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").Document<unknown, {}, import("./schemas/shipment.schema").Shipment, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/shipment.schema").Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & Required<{
        _id: import("mongoose").Types.ObjectId;
    }>>;
    markIssue(id: number, currentUser: User, dto: ShipmentIssueDto): Promise<import("mongoose").Document<unknown, {}, import("mongoose").Document<unknown, {}, import("./schemas/shipment.schema").Shipment, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/shipment.schema").Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").Document<unknown, {}, import("./schemas/shipment.schema").Shipment, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/shipment.schema").Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & Required<{
        _id: import("mongoose").Types.ObjectId;
    }>>;
    cancel(id: number, currentUser: User, dto: ShipmentNoteDto): Promise<import("mongoose").Document<unknown, {}, import("mongoose").Document<unknown, {}, import("./schemas/shipment.schema").Shipment, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/shipment.schema").Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").Document<unknown, {}, import("./schemas/shipment.schema").Shipment, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/shipment.schema").Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & Required<{
        _id: import("mongoose").Types.ObjectId;
    }>>;
    undoLatestAction(id: number, currentUser: User, dto: ShipmentNoteDto): Promise<import("mongoose").Document<unknown, {}, import("mongoose").Document<unknown, {}, import("./schemas/shipment.schema").Shipment, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/shipment.schema").Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").Document<unknown, {}, import("./schemas/shipment.schema").Shipment, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/shipment.schema").Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & Required<{
        _id: import("mongoose").Types.ObjectId;
    }>>;
}
