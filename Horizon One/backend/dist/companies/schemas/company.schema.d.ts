import { HydratedDocument, Schema as MongooseSchema } from 'mongoose';
export type CompanyDocument = HydratedDocument<Company>;
export declare class Company {
    id: number;
    name: string;
    slug: string;
    baseCurrency?: string;
    status: string;
    subscriptionPlan: string;
    subscriptionStatus: string;
    trialEndsAt: string | null;
    subscriptionEndsAt: string | null;
    createdAt: string;
    createdByUserId: number | null;
    settings: Record<string, unknown>;
}
export declare const CompanySchema: MongooseSchema<Company, import("mongoose").Model<Company, any, any, any, import("mongoose").Document<unknown, any, Company, any, import("mongoose").DefaultSchemaOptions> & Company & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, any, Company>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, Company, import("mongoose").Document<unknown, {}, Company, {}, import("mongoose").DefaultSchemaOptions> & Company & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, {
    id?: import("mongoose").SchemaDefinitionProperty<number, Company, import("mongoose").Document<unknown, {}, Company, {}, import("mongoose").DefaultSchemaOptions> & Company & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    name?: import("mongoose").SchemaDefinitionProperty<string, Company, import("mongoose").Document<unknown, {}, Company, {}, import("mongoose").DefaultSchemaOptions> & Company & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    slug?: import("mongoose").SchemaDefinitionProperty<string, Company, import("mongoose").Document<unknown, {}, Company, {}, import("mongoose").DefaultSchemaOptions> & Company & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    baseCurrency?: import("mongoose").SchemaDefinitionProperty<string | undefined, Company, import("mongoose").Document<unknown, {}, Company, {}, import("mongoose").DefaultSchemaOptions> & Company & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    status?: import("mongoose").SchemaDefinitionProperty<string, Company, import("mongoose").Document<unknown, {}, Company, {}, import("mongoose").DefaultSchemaOptions> & Company & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    subscriptionPlan?: import("mongoose").SchemaDefinitionProperty<string, Company, import("mongoose").Document<unknown, {}, Company, {}, import("mongoose").DefaultSchemaOptions> & Company & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    subscriptionStatus?: import("mongoose").SchemaDefinitionProperty<string, Company, import("mongoose").Document<unknown, {}, Company, {}, import("mongoose").DefaultSchemaOptions> & Company & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    trialEndsAt?: import("mongoose").SchemaDefinitionProperty<string | null, Company, import("mongoose").Document<unknown, {}, Company, {}, import("mongoose").DefaultSchemaOptions> & Company & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    subscriptionEndsAt?: import("mongoose").SchemaDefinitionProperty<string | null, Company, import("mongoose").Document<unknown, {}, Company, {}, import("mongoose").DefaultSchemaOptions> & Company & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    createdAt?: import("mongoose").SchemaDefinitionProperty<string, Company, import("mongoose").Document<unknown, {}, Company, {}, import("mongoose").DefaultSchemaOptions> & Company & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    createdByUserId?: import("mongoose").SchemaDefinitionProperty<number | null, Company, import("mongoose").Document<unknown, {}, Company, {}, import("mongoose").DefaultSchemaOptions> & Company & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    settings?: import("mongoose").SchemaDefinitionProperty<Record<string, unknown>, Company, import("mongoose").Document<unknown, {}, Company, {}, import("mongoose").DefaultSchemaOptions> & Company & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
}, Company>;
