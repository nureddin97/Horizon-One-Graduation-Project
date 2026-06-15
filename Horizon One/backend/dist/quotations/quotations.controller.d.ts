import { User } from '../users/schemas/user.schema';
import { CreateQuotationDto } from './dto/create-quotation.dto';
import { QuotationNoteDto, RejectQuotationDto } from './dto/quotation-action.dto';
import { QuotationsService } from './quotations.service';
export declare class QuotationsController {
    private readonly quotationsService;
    constructor(quotationsService: QuotationsService);
    findAll(currentUser: User): Promise<(import("mongoose").Document<unknown, {}, import("./schemas/quotation.schema").Quotation, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/quotation.schema").Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & Required<{
        _id: import("mongoose").Types.ObjectId;
    }>)[]>;
    create(currentUser: User, createQuotationDto: CreateQuotationDto): Promise<import("mongoose").Document<unknown, {}, import("mongoose").Document<unknown, {}, import("./schemas/quotation.schema").Quotation, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/quotation.schema").Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").Document<unknown, {}, import("./schemas/quotation.schema").Quotation, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/quotation.schema").Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & Required<{
        _id: import("mongoose").Types.ObjectId;
    }>>;
    update(id: number, currentUser: User, updateQuotationDto: CreateQuotationDto): Promise<import("mongoose").Document<unknown, {}, import("mongoose").Document<unknown, {}, import("./schemas/quotation.schema").Quotation, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/quotation.schema").Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").Document<unknown, {}, import("./schemas/quotation.schema").Quotation, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/quotation.schema").Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & Required<{
        _id: import("mongoose").Types.ObjectId;
    }>>;
    send(id: number, currentUser: User, dto: QuotationNoteDto): Promise<import("mongoose").Document<unknown, {}, import("mongoose").Document<unknown, {}, import("./schemas/quotation.schema").Quotation, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/quotation.schema").Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").Document<unknown, {}, import("./schemas/quotation.schema").Quotation, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/quotation.schema").Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & Required<{
        _id: import("mongoose").Types.ObjectId;
    }>>;
    accept(id: number, currentUser: User, dto: QuotationNoteDto): Promise<import("mongoose").Document<unknown, {}, import("mongoose").Document<unknown, {}, import("./schemas/quotation.schema").Quotation, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/quotation.schema").Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").Document<unknown, {}, import("./schemas/quotation.schema").Quotation, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/quotation.schema").Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & Required<{
        _id: import("mongoose").Types.ObjectId;
    }>>;
    reject(id: number, currentUser: User, dto: RejectQuotationDto): Promise<import("mongoose").Document<unknown, {}, import("mongoose").Document<unknown, {}, import("./schemas/quotation.schema").Quotation, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/quotation.schema").Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").Document<unknown, {}, import("./schemas/quotation.schema").Quotation, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/quotation.schema").Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & Required<{
        _id: import("mongoose").Types.ObjectId;
    }>>;
    cancel(id: number, currentUser: User, dto: QuotationNoteDto): Promise<import("mongoose").Document<unknown, {}, import("mongoose").Document<unknown, {}, import("./schemas/quotation.schema").Quotation, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/quotation.schema").Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").Document<unknown, {}, import("./schemas/quotation.schema").Quotation, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/quotation.schema").Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & Required<{
        _id: import("mongoose").Types.ObjectId;
    }>>;
    convertToOrder(id: number, currentUser: User): Promise<{
        quotation: import("mongoose").Document<unknown, {}, import("mongoose").Document<unknown, {}, import("./schemas/quotation.schema").Quotation, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/quotation.schema").Quotation & {
            _id: import("mongoose").Types.ObjectId;
        } & {
            __v: number;
        }, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").Document<unknown, {}, import("./schemas/quotation.schema").Quotation, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/quotation.schema").Quotation & {
            _id: import("mongoose").Types.ObjectId;
        } & {
            __v: number;
        } & Required<{
            _id: import("mongoose").Types.ObjectId;
        }>;
        order: import("mongoose").Document<unknown, {}, import("../orders/schemas/order.schema").Order, {}, import("mongoose").DefaultSchemaOptions> & import("../orders/schemas/order.schema").Order & {
            _id: import("mongoose").Types.ObjectId;
        } & {
            __v: number;
        };
    }>;
}
