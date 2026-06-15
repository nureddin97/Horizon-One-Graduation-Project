import { HydratedDocument } from 'mongoose';
export type SupplierDocument = HydratedDocument<Supplier>;
export declare class Supplier {
    id: number;
    companyId?: number;
    name: string;
    contactPerson: string;
    email: string;
    phone: string;
    address: string;
    notes: string;
    status: string;
    createdByUserId: number;
}
export declare const SupplierSchema: import("mongoose").Schema<Supplier, import("mongoose").Model<Supplier, any, any, any, import("mongoose").Document<unknown, any, Supplier, any, import("mongoose").DefaultSchemaOptions> & Supplier & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, any, Supplier>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, Supplier, import("mongoose").Document<unknown, {}, Supplier, {}, import("mongoose").DefaultSchemaOptions> & Supplier & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, {
    id?: import("mongoose").SchemaDefinitionProperty<number, Supplier, import("mongoose").Document<unknown, {}, Supplier, {}, import("mongoose").DefaultSchemaOptions> & Supplier & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    companyId?: import("mongoose").SchemaDefinitionProperty<number | undefined, Supplier, import("mongoose").Document<unknown, {}, Supplier, {}, import("mongoose").DefaultSchemaOptions> & Supplier & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    name?: import("mongoose").SchemaDefinitionProperty<string, Supplier, import("mongoose").Document<unknown, {}, Supplier, {}, import("mongoose").DefaultSchemaOptions> & Supplier & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    contactPerson?: import("mongoose").SchemaDefinitionProperty<string, Supplier, import("mongoose").Document<unknown, {}, Supplier, {}, import("mongoose").DefaultSchemaOptions> & Supplier & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    email?: import("mongoose").SchemaDefinitionProperty<string, Supplier, import("mongoose").Document<unknown, {}, Supplier, {}, import("mongoose").DefaultSchemaOptions> & Supplier & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    phone?: import("mongoose").SchemaDefinitionProperty<string, Supplier, import("mongoose").Document<unknown, {}, Supplier, {}, import("mongoose").DefaultSchemaOptions> & Supplier & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    address?: import("mongoose").SchemaDefinitionProperty<string, Supplier, import("mongoose").Document<unknown, {}, Supplier, {}, import("mongoose").DefaultSchemaOptions> & Supplier & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    notes?: import("mongoose").SchemaDefinitionProperty<string, Supplier, import("mongoose").Document<unknown, {}, Supplier, {}, import("mongoose").DefaultSchemaOptions> & Supplier & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    status?: import("mongoose").SchemaDefinitionProperty<string, Supplier, import("mongoose").Document<unknown, {}, Supplier, {}, import("mongoose").DefaultSchemaOptions> & Supplier & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    createdByUserId?: import("mongoose").SchemaDefinitionProperty<number, Supplier, import("mongoose").Document<unknown, {}, Supplier, {}, import("mongoose").DefaultSchemaOptions> & Supplier & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
}, Supplier>;
