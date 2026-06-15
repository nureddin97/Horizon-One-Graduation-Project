import { HydratedDocument } from 'mongoose';
export type QuotationDocument = HydratedDocument<Quotation>;
export declare const QUOTATION_STATUSES: readonly ["Draft", "Sent", "Accepted", "Rejected", "Expired", "Converted", "Cancelled"];
export type QuotationStatus = (typeof QUOTATION_STATUSES)[number];
export declare class QuotationLine {
    itemId: number;
    itemName: string;
    itemType: string;
    sku: string;
    unit: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
    currency?: string;
    originalUnitPrice?: number | null;
    originalCurrency?: string | null;
    priceSource?: string;
}
export declare const QuotationLineSchema: import("mongoose").Schema<QuotationLine, import("mongoose").Model<QuotationLine, any, any, any, (import("mongoose").Document<unknown, any, QuotationLine, any, import("mongoose").DefaultSchemaOptions> & QuotationLine & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
} & {
    id: string;
}) | (import("mongoose").Document<unknown, any, QuotationLine, any, import("mongoose").DefaultSchemaOptions> & QuotationLine & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}), any, QuotationLine>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, QuotationLine, import("mongoose").Document<unknown, {}, QuotationLine, {
    id: string;
}, import("mongoose").DefaultSchemaOptions> & Omit<QuotationLine & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, "id"> & {
    id: string;
}, {
    itemId?: import("mongoose").SchemaDefinitionProperty<number, QuotationLine, import("mongoose").Document<unknown, {}, QuotationLine, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<QuotationLine & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    itemName?: import("mongoose").SchemaDefinitionProperty<string, QuotationLine, import("mongoose").Document<unknown, {}, QuotationLine, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<QuotationLine & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    itemType?: import("mongoose").SchemaDefinitionProperty<string, QuotationLine, import("mongoose").Document<unknown, {}, QuotationLine, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<QuotationLine & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    sku?: import("mongoose").SchemaDefinitionProperty<string, QuotationLine, import("mongoose").Document<unknown, {}, QuotationLine, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<QuotationLine & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    unit?: import("mongoose").SchemaDefinitionProperty<string, QuotationLine, import("mongoose").Document<unknown, {}, QuotationLine, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<QuotationLine & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    quantity?: import("mongoose").SchemaDefinitionProperty<number, QuotationLine, import("mongoose").Document<unknown, {}, QuotationLine, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<QuotationLine & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    unitPrice?: import("mongoose").SchemaDefinitionProperty<number, QuotationLine, import("mongoose").Document<unknown, {}, QuotationLine, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<QuotationLine & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    lineTotal?: import("mongoose").SchemaDefinitionProperty<number, QuotationLine, import("mongoose").Document<unknown, {}, QuotationLine, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<QuotationLine & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    currency?: import("mongoose").SchemaDefinitionProperty<string | undefined, QuotationLine, import("mongoose").Document<unknown, {}, QuotationLine, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<QuotationLine & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    originalUnitPrice?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, QuotationLine, import("mongoose").Document<unknown, {}, QuotationLine, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<QuotationLine & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    originalCurrency?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, QuotationLine, import("mongoose").Document<unknown, {}, QuotationLine, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<QuotationLine & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    priceSource?: import("mongoose").SchemaDefinitionProperty<string | undefined, QuotationLine, import("mongoose").Document<unknown, {}, QuotationLine, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<QuotationLine & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
}, QuotationLine>;
export declare class Quotation {
    id: number;
    companyId?: number;
    quotationNumber: string;
    customerId: number;
    customerName: string;
    status: QuotationStatus;
    quotationDate: string;
    validUntil?: string | null;
    currency?: string;
    subtotal: number;
    discountAmount: number;
    totalAmount: number;
    baseCurrency?: string;
    baseCurrencyTotal?: number | null;
    exchangeRateUsed?: number | null;
    missingExchangeRate?: boolean;
    missingExchangeRateMessage?: string | null;
    notes: string;
    terms: string;
    createdByUserId: number;
    createdByName: string;
    createdAt: string;
    updatedAt: string;
    sentAt?: string | null;
    acceptedAt?: string | null;
    rejectedAt?: string | null;
    rejectionReason?: string | null;
    convertedOrderId?: number | null;
    convertedOrderNumber?: string | null;
    lineItems: QuotationLine[];
}
export declare const QuotationSchema: import("mongoose").Schema<Quotation, import("mongoose").Model<Quotation, any, any, any, import("mongoose").Document<unknown, any, Quotation, any, import("mongoose").DefaultSchemaOptions> & Quotation & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, any, Quotation>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, Quotation, import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, {
    id?: import("mongoose").SchemaDefinitionProperty<number, Quotation, import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    companyId?: import("mongoose").SchemaDefinitionProperty<number | undefined, Quotation, import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    quotationNumber?: import("mongoose").SchemaDefinitionProperty<string, Quotation, import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    customerId?: import("mongoose").SchemaDefinitionProperty<number, Quotation, import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    customerName?: import("mongoose").SchemaDefinitionProperty<string, Quotation, import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    status?: import("mongoose").SchemaDefinitionProperty<"Expired" | "Cancelled" | "Draft" | "Rejected" | "Sent" | "Accepted" | "Converted", Quotation, import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    quotationDate?: import("mongoose").SchemaDefinitionProperty<string, Quotation, import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    validUntil?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, Quotation, import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    currency?: import("mongoose").SchemaDefinitionProperty<string | undefined, Quotation, import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    subtotal?: import("mongoose").SchemaDefinitionProperty<number, Quotation, import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    discountAmount?: import("mongoose").SchemaDefinitionProperty<number, Quotation, import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    totalAmount?: import("mongoose").SchemaDefinitionProperty<number, Quotation, import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    baseCurrency?: import("mongoose").SchemaDefinitionProperty<string | undefined, Quotation, import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    baseCurrencyTotal?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, Quotation, import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    exchangeRateUsed?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, Quotation, import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    missingExchangeRate?: import("mongoose").SchemaDefinitionProperty<boolean | undefined, Quotation, import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    missingExchangeRateMessage?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, Quotation, import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    notes?: import("mongoose").SchemaDefinitionProperty<string, Quotation, import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    terms?: import("mongoose").SchemaDefinitionProperty<string, Quotation, import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    createdByUserId?: import("mongoose").SchemaDefinitionProperty<number, Quotation, import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    createdByName?: import("mongoose").SchemaDefinitionProperty<string, Quotation, import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    createdAt?: import("mongoose").SchemaDefinitionProperty<string, Quotation, import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    updatedAt?: import("mongoose").SchemaDefinitionProperty<string, Quotation, import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    sentAt?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, Quotation, import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    acceptedAt?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, Quotation, import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    rejectedAt?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, Quotation, import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    rejectionReason?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, Quotation, import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    convertedOrderId?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, Quotation, import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    convertedOrderNumber?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, Quotation, import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    lineItems?: import("mongoose").SchemaDefinitionProperty<QuotationLine[], Quotation, import("mongoose").Document<unknown, {}, Quotation, {}, import("mongoose").DefaultSchemaOptions> & Quotation & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
}, Quotation>;
