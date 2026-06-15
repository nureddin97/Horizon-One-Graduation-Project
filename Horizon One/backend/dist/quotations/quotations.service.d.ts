import { Model } from 'mongoose';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { ExchangeRatesService } from '../exchange-rates/exchange-rates.service';
import { NotificationsService } from '../notifications/notifications.service';
import { Order } from '../orders/schemas/order.schema';
import { Product } from '../products/schemas/product.schema';
import { Customer } from '../customers/schemas/customer.schema';
import { CountersService } from '../counters/counters.service';
import { User } from '../users/schemas/user.schema';
import { CreateQuotationDto } from './dto/create-quotation.dto';
import { QuotationNoteDto, RejectQuotationDto } from './dto/quotation-action.dto';
import { Quotation, QuotationDocument } from './schemas/quotation.schema';
export declare class QuotationsService {
    private readonly quotationModel;
    private readonly customerModel;
    private readonly productModel;
    private readonly orderModel;
    private readonly userModel;
    private readonly countersService;
    private readonly exchangeRatesService;
    private readonly activityLogService;
    private readonly notificationsService;
    constructor(quotationModel: Model<QuotationDocument>, customerModel: Model<Customer>, productModel: Model<Product>, orderModel: Model<Order>, userModel: Model<User>, countersService: CountersService, exchangeRatesService: ExchangeRatesService, activityLogService: ActivityLogService, notificationsService: NotificationsService);
    findAll(currentUser: User): Promise<(import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & Required<{
        _id: import("mongoose").Types.ObjectId;
    }>)[]>;
    create(currentUser: User, dto: CreateQuotationDto): Promise<import("mongoose").Document<unknown, {}, import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & Required<{
        _id: import("mongoose").Types.ObjectId;
    }>>;
    update(id: number, currentUser: User, dto: CreateQuotationDto): Promise<import("mongoose").Document<unknown, {}, import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & Required<{
        _id: import("mongoose").Types.ObjectId;
    }>>;
    send(id: number, currentUser: User, dto: QuotationNoteDto): Promise<import("mongoose").Document<unknown, {}, import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & Required<{
        _id: import("mongoose").Types.ObjectId;
    }>>;
    accept(id: number, currentUser: User, dto: QuotationNoteDto): Promise<import("mongoose").Document<unknown, {}, import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & Required<{
        _id: import("mongoose").Types.ObjectId;
    }>>;
    reject(id: number, currentUser: User, dto: RejectQuotationDto): Promise<import("mongoose").Document<unknown, {}, import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & Required<{
        _id: import("mongoose").Types.ObjectId;
    }>>;
    cancel(id: number, currentUser: User, dto: QuotationNoteDto): Promise<import("mongoose").Document<unknown, {}, import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & Required<{
        _id: import("mongoose").Types.ObjectId;
    }>>;
    convertToOrder(id: number, currentUser: User): Promise<{
        quotation: import("mongoose").Document<unknown, {}, import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
            _id: import("mongoose").Types.ObjectId;
        } & {
            __v: number;
        }, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
            _id: import("mongoose").Types.ObjectId;
        } & {
            __v: number;
        } & Required<{
            _id: import("mongoose").Types.ObjectId;
        }>;
        order: import("mongoose").Document<unknown, {}, Order, {}, import("mongoose").DefaultSchemaOptions> & Order & {
            _id: import("mongoose").Types.ObjectId;
        } & {
            __v: number;
        };
    }>;
    private buildQuotationData;
    private transitionQuotation;
    private ensureReadyToSend;
    private getQuotationOrThrow;
    private logQuotation;
    private notifyCreator;
    private notifyManagersAndAdmins;
    private mergeNote;
    private generateQuotationNumber;
    private generateOrderNumber;
    private ensureCanView;
    private ensureCanManage;
}
