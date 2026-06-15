import { HydratedDocument } from 'mongoose';
export type FinancialRecordDocument = HydratedDocument<FinancialRecord>;
export declare const FINANCIAL_RECORD_TYPES: readonly ["Income", "Expense", "Purchase", "Refund", "Adjustment"];
export declare const FINANCIAL_RECORD_DIRECTIONS: readonly ["Money In", "Money Out"];
export declare const FINANCIAL_RECORD_STATUSES: readonly ["Draft", "Confirmed", "Cancelled"];
export declare const FINANCIAL_SOURCE_TYPES: readonly ["Manual", "Order", "Purchase Order", "Return"];
export type FinancialRecordType = (typeof FINANCIAL_RECORD_TYPES)[number];
export type FinancialRecordDirection = (typeof FINANCIAL_RECORD_DIRECTIONS)[number];
export type FinancialRecordStatus = (typeof FINANCIAL_RECORD_STATUSES)[number];
export type FinancialSourceType = (typeof FINANCIAL_SOURCE_TYPES)[number];
export declare class FinancialRecord {
    id: number;
    companyId?: number;
    recordNumber: string;
    type: FinancialRecordType;
    category: string;
    direction: FinancialRecordDirection;
    amount: number;
    currency: string;
    baseCurrencyAmount?: number | null;
    baseCurrency?: string;
    exchangeRateUsed?: number | null;
    exchangeRateDate?: string | null;
    missingExchangeRateMessage?: string | null;
    recordDate: string;
    title: string;
    description?: string;
    paymentMethod?: string;
    status: FinancialRecordStatus;
    sourceType?: FinancialSourceType;
    sourceId?: number | null;
    sourceNumber?: string | null;
    customerId?: number | null;
    customerName?: string | null;
    supplierId?: number | null;
    supplierName?: string | null;
    createdByUserId: number;
    createdByName: string;
    createdAt: string;
    updatedAt: string;
}
export declare const FinancialRecordSchema: import("mongoose").Schema<FinancialRecord, import("mongoose").Model<FinancialRecord, any, any, any, import("mongoose").Document<unknown, any, FinancialRecord, any, import("mongoose").DefaultSchemaOptions> & FinancialRecord & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, any, FinancialRecord>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, FinancialRecord, import("mongoose").Document<unknown, {}, FinancialRecord, {}, import("mongoose").DefaultSchemaOptions> & FinancialRecord & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, {
    id?: import("mongoose").SchemaDefinitionProperty<number, FinancialRecord, import("mongoose").Document<unknown, {}, FinancialRecord, {}, import("mongoose").DefaultSchemaOptions> & FinancialRecord & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    companyId?: import("mongoose").SchemaDefinitionProperty<number | undefined, FinancialRecord, import("mongoose").Document<unknown, {}, FinancialRecord, {}, import("mongoose").DefaultSchemaOptions> & FinancialRecord & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    recordNumber?: import("mongoose").SchemaDefinitionProperty<string, FinancialRecord, import("mongoose").Document<unknown, {}, FinancialRecord, {}, import("mongoose").DefaultSchemaOptions> & FinancialRecord & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    type?: import("mongoose").SchemaDefinitionProperty<"Income" | "Expense" | "Purchase" | "Refund" | "Adjustment", FinancialRecord, import("mongoose").Document<unknown, {}, FinancialRecord, {}, import("mongoose").DefaultSchemaOptions> & FinancialRecord & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    category?: import("mongoose").SchemaDefinitionProperty<string, FinancialRecord, import("mongoose").Document<unknown, {}, FinancialRecord, {}, import("mongoose").DefaultSchemaOptions> & FinancialRecord & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    direction?: import("mongoose").SchemaDefinitionProperty<"Money In" | "Money Out", FinancialRecord, import("mongoose").Document<unknown, {}, FinancialRecord, {}, import("mongoose").DefaultSchemaOptions> & FinancialRecord & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    amount?: import("mongoose").SchemaDefinitionProperty<number, FinancialRecord, import("mongoose").Document<unknown, {}, FinancialRecord, {}, import("mongoose").DefaultSchemaOptions> & FinancialRecord & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    currency?: import("mongoose").SchemaDefinitionProperty<string, FinancialRecord, import("mongoose").Document<unknown, {}, FinancialRecord, {}, import("mongoose").DefaultSchemaOptions> & FinancialRecord & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    baseCurrencyAmount?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, FinancialRecord, import("mongoose").Document<unknown, {}, FinancialRecord, {}, import("mongoose").DefaultSchemaOptions> & FinancialRecord & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    baseCurrency?: import("mongoose").SchemaDefinitionProperty<string | undefined, FinancialRecord, import("mongoose").Document<unknown, {}, FinancialRecord, {}, import("mongoose").DefaultSchemaOptions> & FinancialRecord & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    exchangeRateUsed?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, FinancialRecord, import("mongoose").Document<unknown, {}, FinancialRecord, {}, import("mongoose").DefaultSchemaOptions> & FinancialRecord & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    exchangeRateDate?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, FinancialRecord, import("mongoose").Document<unknown, {}, FinancialRecord, {}, import("mongoose").DefaultSchemaOptions> & FinancialRecord & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    missingExchangeRateMessage?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, FinancialRecord, import("mongoose").Document<unknown, {}, FinancialRecord, {}, import("mongoose").DefaultSchemaOptions> & FinancialRecord & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    recordDate?: import("mongoose").SchemaDefinitionProperty<string, FinancialRecord, import("mongoose").Document<unknown, {}, FinancialRecord, {}, import("mongoose").DefaultSchemaOptions> & FinancialRecord & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    title?: import("mongoose").SchemaDefinitionProperty<string, FinancialRecord, import("mongoose").Document<unknown, {}, FinancialRecord, {}, import("mongoose").DefaultSchemaOptions> & FinancialRecord & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    description?: import("mongoose").SchemaDefinitionProperty<string | undefined, FinancialRecord, import("mongoose").Document<unknown, {}, FinancialRecord, {}, import("mongoose").DefaultSchemaOptions> & FinancialRecord & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    paymentMethod?: import("mongoose").SchemaDefinitionProperty<string | undefined, FinancialRecord, import("mongoose").Document<unknown, {}, FinancialRecord, {}, import("mongoose").DefaultSchemaOptions> & FinancialRecord & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    status?: import("mongoose").SchemaDefinitionProperty<"Cancelled" | "Draft" | "Confirmed", FinancialRecord, import("mongoose").Document<unknown, {}, FinancialRecord, {}, import("mongoose").DefaultSchemaOptions> & FinancialRecord & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    sourceType?: import("mongoose").SchemaDefinitionProperty<"Manual" | "Order" | "Purchase Order" | "Return" | undefined, FinancialRecord, import("mongoose").Document<unknown, {}, FinancialRecord, {}, import("mongoose").DefaultSchemaOptions> & FinancialRecord & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    sourceId?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, FinancialRecord, import("mongoose").Document<unknown, {}, FinancialRecord, {}, import("mongoose").DefaultSchemaOptions> & FinancialRecord & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    sourceNumber?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, FinancialRecord, import("mongoose").Document<unknown, {}, FinancialRecord, {}, import("mongoose").DefaultSchemaOptions> & FinancialRecord & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    customerId?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, FinancialRecord, import("mongoose").Document<unknown, {}, FinancialRecord, {}, import("mongoose").DefaultSchemaOptions> & FinancialRecord & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    customerName?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, FinancialRecord, import("mongoose").Document<unknown, {}, FinancialRecord, {}, import("mongoose").DefaultSchemaOptions> & FinancialRecord & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    supplierId?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, FinancialRecord, import("mongoose").Document<unknown, {}, FinancialRecord, {}, import("mongoose").DefaultSchemaOptions> & FinancialRecord & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    supplierName?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, FinancialRecord, import("mongoose").Document<unknown, {}, FinancialRecord, {}, import("mongoose").DefaultSchemaOptions> & FinancialRecord & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    createdByUserId?: import("mongoose").SchemaDefinitionProperty<number, FinancialRecord, import("mongoose").Document<unknown, {}, FinancialRecord, {}, import("mongoose").DefaultSchemaOptions> & FinancialRecord & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    createdByName?: import("mongoose").SchemaDefinitionProperty<string, FinancialRecord, import("mongoose").Document<unknown, {}, FinancialRecord, {}, import("mongoose").DefaultSchemaOptions> & FinancialRecord & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    createdAt?: import("mongoose").SchemaDefinitionProperty<string, FinancialRecord, import("mongoose").Document<unknown, {}, FinancialRecord, {}, import("mongoose").DefaultSchemaOptions> & FinancialRecord & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    updatedAt?: import("mongoose").SchemaDefinitionProperty<string, FinancialRecord, import("mongoose").Document<unknown, {}, FinancialRecord, {}, import("mongoose").DefaultSchemaOptions> & FinancialRecord & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
}, FinancialRecord>;
