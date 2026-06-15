import { HydratedDocument } from 'mongoose';
export type ExchangeRateDocument = HydratedDocument<ExchangeRate>;
export declare class ExchangeRate {
    id: number;
    companyId?: number;
    fromCurrency: string;
    toCurrency: string;
    rate: number;
    effectiveDate: string;
    source: string;
    createdAt: string;
    createdByUserId: number;
}
export declare const ExchangeRateSchema: import("mongoose").Schema<ExchangeRate, import("mongoose").Model<ExchangeRate, any, any, any, import("mongoose").Document<unknown, any, ExchangeRate, any, import("mongoose").DefaultSchemaOptions> & ExchangeRate & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, any, ExchangeRate>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, ExchangeRate, import("mongoose").Document<unknown, {}, ExchangeRate, {}, import("mongoose").DefaultSchemaOptions> & ExchangeRate & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, {
    id?: import("mongoose").SchemaDefinitionProperty<number, ExchangeRate, import("mongoose").Document<unknown, {}, ExchangeRate, {}, import("mongoose").DefaultSchemaOptions> & ExchangeRate & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    companyId?: import("mongoose").SchemaDefinitionProperty<number | undefined, ExchangeRate, import("mongoose").Document<unknown, {}, ExchangeRate, {}, import("mongoose").DefaultSchemaOptions> & ExchangeRate & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    fromCurrency?: import("mongoose").SchemaDefinitionProperty<string, ExchangeRate, import("mongoose").Document<unknown, {}, ExchangeRate, {}, import("mongoose").DefaultSchemaOptions> & ExchangeRate & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    toCurrency?: import("mongoose").SchemaDefinitionProperty<string, ExchangeRate, import("mongoose").Document<unknown, {}, ExchangeRate, {}, import("mongoose").DefaultSchemaOptions> & ExchangeRate & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    rate?: import("mongoose").SchemaDefinitionProperty<number, ExchangeRate, import("mongoose").Document<unknown, {}, ExchangeRate, {}, import("mongoose").DefaultSchemaOptions> & ExchangeRate & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    effectiveDate?: import("mongoose").SchemaDefinitionProperty<string, ExchangeRate, import("mongoose").Document<unknown, {}, ExchangeRate, {}, import("mongoose").DefaultSchemaOptions> & ExchangeRate & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    source?: import("mongoose").SchemaDefinitionProperty<string, ExchangeRate, import("mongoose").Document<unknown, {}, ExchangeRate, {}, import("mongoose").DefaultSchemaOptions> & ExchangeRate & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    createdAt?: import("mongoose").SchemaDefinitionProperty<string, ExchangeRate, import("mongoose").Document<unknown, {}, ExchangeRate, {}, import("mongoose").DefaultSchemaOptions> & ExchangeRate & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    createdByUserId?: import("mongoose").SchemaDefinitionProperty<number, ExchangeRate, import("mongoose").Document<unknown, {}, ExchangeRate, {}, import("mongoose").DefaultSchemaOptions> & ExchangeRate & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
}, ExchangeRate>;
