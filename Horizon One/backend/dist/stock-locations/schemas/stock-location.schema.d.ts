import { HydratedDocument } from 'mongoose';
export type StockLocationDocument = HydratedDocument<StockLocation>;
export type StockLocationStatus = 'Active' | 'Inactive';
export declare class StockLocation {
    id: number;
    companyId?: number;
    name: string;
    code?: string;
    country?: string;
    state?: string;
    address?: string;
    phone?: string;
    notes?: string;
    labels?: string[];
    isDefault: boolean;
    status: StockLocationStatus;
    createdByUserId?: number | null;
    createdAt: string;
}
export declare const StockLocationSchema: import("mongoose").Schema<StockLocation, import("mongoose").Model<StockLocation, any, any, any, import("mongoose").Document<unknown, any, StockLocation, any, import("mongoose").DefaultSchemaOptions> & StockLocation & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, any, StockLocation>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, StockLocation, import("mongoose").Document<unknown, {}, StockLocation, {}, import("mongoose").DefaultSchemaOptions> & StockLocation & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, {
    id?: import("mongoose").SchemaDefinitionProperty<number, StockLocation, import("mongoose").Document<unknown, {}, StockLocation, {}, import("mongoose").DefaultSchemaOptions> & StockLocation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    companyId?: import("mongoose").SchemaDefinitionProperty<number | undefined, StockLocation, import("mongoose").Document<unknown, {}, StockLocation, {}, import("mongoose").DefaultSchemaOptions> & StockLocation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    name?: import("mongoose").SchemaDefinitionProperty<string, StockLocation, import("mongoose").Document<unknown, {}, StockLocation, {}, import("mongoose").DefaultSchemaOptions> & StockLocation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    code?: import("mongoose").SchemaDefinitionProperty<string | undefined, StockLocation, import("mongoose").Document<unknown, {}, StockLocation, {}, import("mongoose").DefaultSchemaOptions> & StockLocation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    country?: import("mongoose").SchemaDefinitionProperty<string | undefined, StockLocation, import("mongoose").Document<unknown, {}, StockLocation, {}, import("mongoose").DefaultSchemaOptions> & StockLocation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    state?: import("mongoose").SchemaDefinitionProperty<string | undefined, StockLocation, import("mongoose").Document<unknown, {}, StockLocation, {}, import("mongoose").DefaultSchemaOptions> & StockLocation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    address?: import("mongoose").SchemaDefinitionProperty<string | undefined, StockLocation, import("mongoose").Document<unknown, {}, StockLocation, {}, import("mongoose").DefaultSchemaOptions> & StockLocation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    phone?: import("mongoose").SchemaDefinitionProperty<string | undefined, StockLocation, import("mongoose").Document<unknown, {}, StockLocation, {}, import("mongoose").DefaultSchemaOptions> & StockLocation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    notes?: import("mongoose").SchemaDefinitionProperty<string | undefined, StockLocation, import("mongoose").Document<unknown, {}, StockLocation, {}, import("mongoose").DefaultSchemaOptions> & StockLocation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    labels?: import("mongoose").SchemaDefinitionProperty<string[] | undefined, StockLocation, import("mongoose").Document<unknown, {}, StockLocation, {}, import("mongoose").DefaultSchemaOptions> & StockLocation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    isDefault?: import("mongoose").SchemaDefinitionProperty<boolean, StockLocation, import("mongoose").Document<unknown, {}, StockLocation, {}, import("mongoose").DefaultSchemaOptions> & StockLocation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    status?: import("mongoose").SchemaDefinitionProperty<StockLocationStatus, StockLocation, import("mongoose").Document<unknown, {}, StockLocation, {}, import("mongoose").DefaultSchemaOptions> & StockLocation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    createdByUserId?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, StockLocation, import("mongoose").Document<unknown, {}, StockLocation, {}, import("mongoose").DefaultSchemaOptions> & StockLocation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    createdAt?: import("mongoose").SchemaDefinitionProperty<string, StockLocation, import("mongoose").Document<unknown, {}, StockLocation, {}, import("mongoose").DefaultSchemaOptions> & StockLocation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
}, StockLocation>;
