import { HydratedDocument } from 'mongoose';
export type StockBalanceDocument = HydratedDocument<StockBalance>;
export declare class StockBalance {
    id: number;
    companyId?: number;
    itemId: number;
    locationId: number;
    quantity: number;
    updatedAt: string;
}
export declare const StockBalanceSchema: import("mongoose").Schema<StockBalance, import("mongoose").Model<StockBalance, any, any, any, import("mongoose").Document<unknown, any, StockBalance, any, import("mongoose").DefaultSchemaOptions> & StockBalance & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, any, StockBalance>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, StockBalance, import("mongoose").Document<unknown, {}, StockBalance, {}, import("mongoose").DefaultSchemaOptions> & StockBalance & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, {
    id?: import("mongoose").SchemaDefinitionProperty<number, StockBalance, import("mongoose").Document<unknown, {}, StockBalance, {}, import("mongoose").DefaultSchemaOptions> & StockBalance & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    companyId?: import("mongoose").SchemaDefinitionProperty<number | undefined, StockBalance, import("mongoose").Document<unknown, {}, StockBalance, {}, import("mongoose").DefaultSchemaOptions> & StockBalance & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    itemId?: import("mongoose").SchemaDefinitionProperty<number, StockBalance, import("mongoose").Document<unknown, {}, StockBalance, {}, import("mongoose").DefaultSchemaOptions> & StockBalance & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    locationId?: import("mongoose").SchemaDefinitionProperty<number, StockBalance, import("mongoose").Document<unknown, {}, StockBalance, {}, import("mongoose").DefaultSchemaOptions> & StockBalance & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    quantity?: import("mongoose").SchemaDefinitionProperty<number, StockBalance, import("mongoose").Document<unknown, {}, StockBalance, {}, import("mongoose").DefaultSchemaOptions> & StockBalance & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    updatedAt?: import("mongoose").SchemaDefinitionProperty<string, StockBalance, import("mongoose").Document<unknown, {}, StockBalance, {}, import("mongoose").DefaultSchemaOptions> & StockBalance & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
}, StockBalance>;
