import { HydratedDocument } from 'mongoose';
export type StockTransferDocument = HydratedDocument<StockTransfer>;
export type StockTransferStatus = 'Active' | 'Reversed';
export declare class StockTransfer {
    id: number;
    companyId?: number;
    itemId: number;
    itemName: string;
    itemUnit: string;
    fromLocationId: number;
    fromLocationName: string;
    toLocationId: number;
    toLocationName: string;
    quantity: number;
    reason?: string;
    status?: StockTransferStatus;
    createdByUserId?: number | null;
    createdByName?: string | null;
    createdAt: string;
    reversedAt?: string | null;
    reversedByUserId?: number | null;
    reversedByName?: string | null;
    reversalReason?: string | null;
}
export declare const StockTransferSchema: import("mongoose").Schema<StockTransfer, import("mongoose").Model<StockTransfer, any, any, any, import("mongoose").Document<unknown, any, StockTransfer, any, import("mongoose").DefaultSchemaOptions> & StockTransfer & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, any, StockTransfer>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, StockTransfer, import("mongoose").Document<unknown, {}, StockTransfer, {}, import("mongoose").DefaultSchemaOptions> & StockTransfer & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, {
    id?: import("mongoose").SchemaDefinitionProperty<number, StockTransfer, import("mongoose").Document<unknown, {}, StockTransfer, {}, import("mongoose").DefaultSchemaOptions> & StockTransfer & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    companyId?: import("mongoose").SchemaDefinitionProperty<number | undefined, StockTransfer, import("mongoose").Document<unknown, {}, StockTransfer, {}, import("mongoose").DefaultSchemaOptions> & StockTransfer & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    itemId?: import("mongoose").SchemaDefinitionProperty<number, StockTransfer, import("mongoose").Document<unknown, {}, StockTransfer, {}, import("mongoose").DefaultSchemaOptions> & StockTransfer & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    itemName?: import("mongoose").SchemaDefinitionProperty<string, StockTransfer, import("mongoose").Document<unknown, {}, StockTransfer, {}, import("mongoose").DefaultSchemaOptions> & StockTransfer & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    itemUnit?: import("mongoose").SchemaDefinitionProperty<string, StockTransfer, import("mongoose").Document<unknown, {}, StockTransfer, {}, import("mongoose").DefaultSchemaOptions> & StockTransfer & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    fromLocationId?: import("mongoose").SchemaDefinitionProperty<number, StockTransfer, import("mongoose").Document<unknown, {}, StockTransfer, {}, import("mongoose").DefaultSchemaOptions> & StockTransfer & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    fromLocationName?: import("mongoose").SchemaDefinitionProperty<string, StockTransfer, import("mongoose").Document<unknown, {}, StockTransfer, {}, import("mongoose").DefaultSchemaOptions> & StockTransfer & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    toLocationId?: import("mongoose").SchemaDefinitionProperty<number, StockTransfer, import("mongoose").Document<unknown, {}, StockTransfer, {}, import("mongoose").DefaultSchemaOptions> & StockTransfer & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    toLocationName?: import("mongoose").SchemaDefinitionProperty<string, StockTransfer, import("mongoose").Document<unknown, {}, StockTransfer, {}, import("mongoose").DefaultSchemaOptions> & StockTransfer & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    quantity?: import("mongoose").SchemaDefinitionProperty<number, StockTransfer, import("mongoose").Document<unknown, {}, StockTransfer, {}, import("mongoose").DefaultSchemaOptions> & StockTransfer & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    reason?: import("mongoose").SchemaDefinitionProperty<string | undefined, StockTransfer, import("mongoose").Document<unknown, {}, StockTransfer, {}, import("mongoose").DefaultSchemaOptions> & StockTransfer & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    status?: import("mongoose").SchemaDefinitionProperty<StockTransferStatus | undefined, StockTransfer, import("mongoose").Document<unknown, {}, StockTransfer, {}, import("mongoose").DefaultSchemaOptions> & StockTransfer & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    createdByUserId?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, StockTransfer, import("mongoose").Document<unknown, {}, StockTransfer, {}, import("mongoose").DefaultSchemaOptions> & StockTransfer & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    createdByName?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, StockTransfer, import("mongoose").Document<unknown, {}, StockTransfer, {}, import("mongoose").DefaultSchemaOptions> & StockTransfer & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    createdAt?: import("mongoose").SchemaDefinitionProperty<string, StockTransfer, import("mongoose").Document<unknown, {}, StockTransfer, {}, import("mongoose").DefaultSchemaOptions> & StockTransfer & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    reversedAt?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, StockTransfer, import("mongoose").Document<unknown, {}, StockTransfer, {}, import("mongoose").DefaultSchemaOptions> & StockTransfer & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    reversedByUserId?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, StockTransfer, import("mongoose").Document<unknown, {}, StockTransfer, {}, import("mongoose").DefaultSchemaOptions> & StockTransfer & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    reversedByName?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, StockTransfer, import("mongoose").Document<unknown, {}, StockTransfer, {}, import("mongoose").DefaultSchemaOptions> & StockTransfer & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    reversalReason?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, StockTransfer, import("mongoose").Document<unknown, {}, StockTransfer, {}, import("mongoose").DefaultSchemaOptions> & StockTransfer & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
}, StockTransfer>;
