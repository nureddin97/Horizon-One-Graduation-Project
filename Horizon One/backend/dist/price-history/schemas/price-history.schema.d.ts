import { HydratedDocument } from 'mongoose';
export type PriceHistoryDocument = HydratedDocument<PriceHistory>;
export type PriceType = 'Selling Price' | 'Purchase Price';
export declare class PriceHistory {
    id: number;
    companyId?: number;
    itemId: number;
    itemName: string;
    itemType: string;
    priceType: PriceType;
    price: number;
    currency?: string;
    effectiveFrom: string;
    effectiveTo?: string | null;
    isCurrent: boolean;
    reason?: string;
    createdByUserId: number;
    createdByName?: string;
    createdAt: string;
}
export declare const PriceHistorySchema: import("mongoose").Schema<PriceHistory, import("mongoose").Model<PriceHistory, any, any, any, import("mongoose").Document<unknown, any, PriceHistory, any, import("mongoose").DefaultSchemaOptions> & PriceHistory & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, any, PriceHistory>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, PriceHistory, import("mongoose").Document<unknown, {}, PriceHistory, {}, import("mongoose").DefaultSchemaOptions> & PriceHistory & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, {
    id?: import("mongoose").SchemaDefinitionProperty<number, PriceHistory, import("mongoose").Document<unknown, {}, PriceHistory, {}, import("mongoose").DefaultSchemaOptions> & PriceHistory & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    companyId?: import("mongoose").SchemaDefinitionProperty<number | undefined, PriceHistory, import("mongoose").Document<unknown, {}, PriceHistory, {}, import("mongoose").DefaultSchemaOptions> & PriceHistory & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    itemId?: import("mongoose").SchemaDefinitionProperty<number, PriceHistory, import("mongoose").Document<unknown, {}, PriceHistory, {}, import("mongoose").DefaultSchemaOptions> & PriceHistory & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    itemName?: import("mongoose").SchemaDefinitionProperty<string, PriceHistory, import("mongoose").Document<unknown, {}, PriceHistory, {}, import("mongoose").DefaultSchemaOptions> & PriceHistory & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    itemType?: import("mongoose").SchemaDefinitionProperty<string, PriceHistory, import("mongoose").Document<unknown, {}, PriceHistory, {}, import("mongoose").DefaultSchemaOptions> & PriceHistory & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    priceType?: import("mongoose").SchemaDefinitionProperty<PriceType, PriceHistory, import("mongoose").Document<unknown, {}, PriceHistory, {}, import("mongoose").DefaultSchemaOptions> & PriceHistory & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    price?: import("mongoose").SchemaDefinitionProperty<number, PriceHistory, import("mongoose").Document<unknown, {}, PriceHistory, {}, import("mongoose").DefaultSchemaOptions> & PriceHistory & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    currency?: import("mongoose").SchemaDefinitionProperty<string | undefined, PriceHistory, import("mongoose").Document<unknown, {}, PriceHistory, {}, import("mongoose").DefaultSchemaOptions> & PriceHistory & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    effectiveFrom?: import("mongoose").SchemaDefinitionProperty<string, PriceHistory, import("mongoose").Document<unknown, {}, PriceHistory, {}, import("mongoose").DefaultSchemaOptions> & PriceHistory & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    effectiveTo?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, PriceHistory, import("mongoose").Document<unknown, {}, PriceHistory, {}, import("mongoose").DefaultSchemaOptions> & PriceHistory & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    isCurrent?: import("mongoose").SchemaDefinitionProperty<boolean, PriceHistory, import("mongoose").Document<unknown, {}, PriceHistory, {}, import("mongoose").DefaultSchemaOptions> & PriceHistory & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    reason?: import("mongoose").SchemaDefinitionProperty<string | undefined, PriceHistory, import("mongoose").Document<unknown, {}, PriceHistory, {}, import("mongoose").DefaultSchemaOptions> & PriceHistory & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    createdByUserId?: import("mongoose").SchemaDefinitionProperty<number, PriceHistory, import("mongoose").Document<unknown, {}, PriceHistory, {}, import("mongoose").DefaultSchemaOptions> & PriceHistory & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    createdByName?: import("mongoose").SchemaDefinitionProperty<string | undefined, PriceHistory, import("mongoose").Document<unknown, {}, PriceHistory, {}, import("mongoose").DefaultSchemaOptions> & PriceHistory & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    createdAt?: import("mongoose").SchemaDefinitionProperty<string, PriceHistory, import("mongoose").Document<unknown, {}, PriceHistory, {}, import("mongoose").DefaultSchemaOptions> & PriceHistory & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
}, PriceHistory>;
