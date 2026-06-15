import { HydratedDocument } from 'mongoose';
export type ReturnDocument = HydratedDocument<CustomerReturn>;
export type ReturnStatus = 'Requested' | 'Approved' | 'Rejected' | 'Received' | 'Completed' | 'Cancelled';
export type RefundStatus = 'Not Required' | 'Pending' | 'Refunded' | 'Partially Refunded';
export declare class ReturnLineItem {
    itemId: number;
    itemName: string;
    sku: string;
    unit: string;
    orderedQuantity: number;
    returnQuantity: number;
    reason?: string;
    restock: boolean;
    refundAmount: number;
    refundCurrency?: string;
    baseRefundAmount?: number | null;
    exchangeRateUsed?: number | null;
}
export declare const ReturnLineItemSchema: import("mongoose").Schema<ReturnLineItem, import("mongoose").Model<ReturnLineItem, any, any, any, (import("mongoose").Document<unknown, any, ReturnLineItem, any, import("mongoose").DefaultSchemaOptions> & ReturnLineItem & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
} & {
    id: string;
}) | (import("mongoose").Document<unknown, any, ReturnLineItem, any, import("mongoose").DefaultSchemaOptions> & ReturnLineItem & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}), any, ReturnLineItem>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, ReturnLineItem, import("mongoose").Document<unknown, {}, ReturnLineItem, {
    id: string;
}, import("mongoose").DefaultSchemaOptions> & Omit<ReturnLineItem & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, "id"> & {
    id: string;
}, {
    itemId?: import("mongoose").SchemaDefinitionProperty<number, ReturnLineItem, import("mongoose").Document<unknown, {}, ReturnLineItem, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<ReturnLineItem & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    itemName?: import("mongoose").SchemaDefinitionProperty<string, ReturnLineItem, import("mongoose").Document<unknown, {}, ReturnLineItem, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<ReturnLineItem & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    sku?: import("mongoose").SchemaDefinitionProperty<string, ReturnLineItem, import("mongoose").Document<unknown, {}, ReturnLineItem, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<ReturnLineItem & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    unit?: import("mongoose").SchemaDefinitionProperty<string, ReturnLineItem, import("mongoose").Document<unknown, {}, ReturnLineItem, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<ReturnLineItem & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    orderedQuantity?: import("mongoose").SchemaDefinitionProperty<number, ReturnLineItem, import("mongoose").Document<unknown, {}, ReturnLineItem, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<ReturnLineItem & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    returnQuantity?: import("mongoose").SchemaDefinitionProperty<number, ReturnLineItem, import("mongoose").Document<unknown, {}, ReturnLineItem, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<ReturnLineItem & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    reason?: import("mongoose").SchemaDefinitionProperty<string | undefined, ReturnLineItem, import("mongoose").Document<unknown, {}, ReturnLineItem, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<ReturnLineItem & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    restock?: import("mongoose").SchemaDefinitionProperty<boolean, ReturnLineItem, import("mongoose").Document<unknown, {}, ReturnLineItem, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<ReturnLineItem & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    refundAmount?: import("mongoose").SchemaDefinitionProperty<number, ReturnLineItem, import("mongoose").Document<unknown, {}, ReturnLineItem, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<ReturnLineItem & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    refundCurrency?: import("mongoose").SchemaDefinitionProperty<string | undefined, ReturnLineItem, import("mongoose").Document<unknown, {}, ReturnLineItem, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<ReturnLineItem & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    baseRefundAmount?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, ReturnLineItem, import("mongoose").Document<unknown, {}, ReturnLineItem, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<ReturnLineItem & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    exchangeRateUsed?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, ReturnLineItem, import("mongoose").Document<unknown, {}, ReturnLineItem, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<ReturnLineItem & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
}, ReturnLineItem>;
export declare class CustomerReturn {
    id: number;
    companyId?: number;
    returnNumber: string;
    orderId: number;
    orderNumber: string;
    customerId: number;
    customerName: string;
    status: ReturnStatus;
    reason: string;
    notes: string;
    createdByUserId: number;
    createdByName: string;
    createdAt: string;
    updatedAt: string;
    receivedAt?: string | null;
    receiveNote?: string;
    receiveProofAttachmentIds?: number[];
    restockLocationId?: number | null;
    restockLocationName?: string | null;
    restockReversedAt?: string | null;
    restockReversedByUserId?: number | null;
    restockReversedByName?: string | null;
    restockReversalReason?: string | null;
    completedAt?: string | null;
    refundStatus: RefundStatus;
    refundAmount: number;
    refundCurrency?: string;
    baseRefundAmount?: number | null;
    exchangeRateUsed?: number | null;
    stockRestored: boolean;
    lineItems: ReturnLineItem[];
}
export declare const CustomerReturnSchema: import("mongoose").Schema<CustomerReturn, import("mongoose").Model<CustomerReturn, any, any, any, import("mongoose").Document<unknown, any, CustomerReturn, any, import("mongoose").DefaultSchemaOptions> & CustomerReturn & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, any, CustomerReturn>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, CustomerReturn, import("mongoose").Document<unknown, {}, CustomerReturn, {}, import("mongoose").DefaultSchemaOptions> & CustomerReturn & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, {
    id?: import("mongoose").SchemaDefinitionProperty<number, CustomerReturn, import("mongoose").Document<unknown, {}, CustomerReturn, {}, import("mongoose").DefaultSchemaOptions> & CustomerReturn & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    companyId?: import("mongoose").SchemaDefinitionProperty<number | undefined, CustomerReturn, import("mongoose").Document<unknown, {}, CustomerReturn, {}, import("mongoose").DefaultSchemaOptions> & CustomerReturn & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    returnNumber?: import("mongoose").SchemaDefinitionProperty<string, CustomerReturn, import("mongoose").Document<unknown, {}, CustomerReturn, {}, import("mongoose").DefaultSchemaOptions> & CustomerReturn & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    orderId?: import("mongoose").SchemaDefinitionProperty<number, CustomerReturn, import("mongoose").Document<unknown, {}, CustomerReturn, {}, import("mongoose").DefaultSchemaOptions> & CustomerReturn & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    orderNumber?: import("mongoose").SchemaDefinitionProperty<string, CustomerReturn, import("mongoose").Document<unknown, {}, CustomerReturn, {}, import("mongoose").DefaultSchemaOptions> & CustomerReturn & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    customerId?: import("mongoose").SchemaDefinitionProperty<number, CustomerReturn, import("mongoose").Document<unknown, {}, CustomerReturn, {}, import("mongoose").DefaultSchemaOptions> & CustomerReturn & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    customerName?: import("mongoose").SchemaDefinitionProperty<string, CustomerReturn, import("mongoose").Document<unknown, {}, CustomerReturn, {}, import("mongoose").DefaultSchemaOptions> & CustomerReturn & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    status?: import("mongoose").SchemaDefinitionProperty<ReturnStatus, CustomerReturn, import("mongoose").Document<unknown, {}, CustomerReturn, {}, import("mongoose").DefaultSchemaOptions> & CustomerReturn & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    reason?: import("mongoose").SchemaDefinitionProperty<string, CustomerReturn, import("mongoose").Document<unknown, {}, CustomerReturn, {}, import("mongoose").DefaultSchemaOptions> & CustomerReturn & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    notes?: import("mongoose").SchemaDefinitionProperty<string, CustomerReturn, import("mongoose").Document<unknown, {}, CustomerReturn, {}, import("mongoose").DefaultSchemaOptions> & CustomerReturn & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    createdByUserId?: import("mongoose").SchemaDefinitionProperty<number, CustomerReturn, import("mongoose").Document<unknown, {}, CustomerReturn, {}, import("mongoose").DefaultSchemaOptions> & CustomerReturn & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    createdByName?: import("mongoose").SchemaDefinitionProperty<string, CustomerReturn, import("mongoose").Document<unknown, {}, CustomerReturn, {}, import("mongoose").DefaultSchemaOptions> & CustomerReturn & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    createdAt?: import("mongoose").SchemaDefinitionProperty<string, CustomerReturn, import("mongoose").Document<unknown, {}, CustomerReturn, {}, import("mongoose").DefaultSchemaOptions> & CustomerReturn & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    updatedAt?: import("mongoose").SchemaDefinitionProperty<string, CustomerReturn, import("mongoose").Document<unknown, {}, CustomerReturn, {}, import("mongoose").DefaultSchemaOptions> & CustomerReturn & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    receivedAt?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, CustomerReturn, import("mongoose").Document<unknown, {}, CustomerReturn, {}, import("mongoose").DefaultSchemaOptions> & CustomerReturn & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    receiveNote?: import("mongoose").SchemaDefinitionProperty<string | undefined, CustomerReturn, import("mongoose").Document<unknown, {}, CustomerReturn, {}, import("mongoose").DefaultSchemaOptions> & CustomerReturn & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    receiveProofAttachmentIds?: import("mongoose").SchemaDefinitionProperty<number[] | undefined, CustomerReturn, import("mongoose").Document<unknown, {}, CustomerReturn, {}, import("mongoose").DefaultSchemaOptions> & CustomerReturn & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    restockLocationId?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, CustomerReturn, import("mongoose").Document<unknown, {}, CustomerReturn, {}, import("mongoose").DefaultSchemaOptions> & CustomerReturn & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    restockLocationName?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, CustomerReturn, import("mongoose").Document<unknown, {}, CustomerReturn, {}, import("mongoose").DefaultSchemaOptions> & CustomerReturn & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    restockReversedAt?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, CustomerReturn, import("mongoose").Document<unknown, {}, CustomerReturn, {}, import("mongoose").DefaultSchemaOptions> & CustomerReturn & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    restockReversedByUserId?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, CustomerReturn, import("mongoose").Document<unknown, {}, CustomerReturn, {}, import("mongoose").DefaultSchemaOptions> & CustomerReturn & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    restockReversedByName?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, CustomerReturn, import("mongoose").Document<unknown, {}, CustomerReturn, {}, import("mongoose").DefaultSchemaOptions> & CustomerReturn & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    restockReversalReason?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, CustomerReturn, import("mongoose").Document<unknown, {}, CustomerReturn, {}, import("mongoose").DefaultSchemaOptions> & CustomerReturn & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    completedAt?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, CustomerReturn, import("mongoose").Document<unknown, {}, CustomerReturn, {}, import("mongoose").DefaultSchemaOptions> & CustomerReturn & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    refundStatus?: import("mongoose").SchemaDefinitionProperty<RefundStatus, CustomerReturn, import("mongoose").Document<unknown, {}, CustomerReturn, {}, import("mongoose").DefaultSchemaOptions> & CustomerReturn & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    refundAmount?: import("mongoose").SchemaDefinitionProperty<number, CustomerReturn, import("mongoose").Document<unknown, {}, CustomerReturn, {}, import("mongoose").DefaultSchemaOptions> & CustomerReturn & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    refundCurrency?: import("mongoose").SchemaDefinitionProperty<string | undefined, CustomerReturn, import("mongoose").Document<unknown, {}, CustomerReturn, {}, import("mongoose").DefaultSchemaOptions> & CustomerReturn & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    baseRefundAmount?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, CustomerReturn, import("mongoose").Document<unknown, {}, CustomerReturn, {}, import("mongoose").DefaultSchemaOptions> & CustomerReturn & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    exchangeRateUsed?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, CustomerReturn, import("mongoose").Document<unknown, {}, CustomerReturn, {}, import("mongoose").DefaultSchemaOptions> & CustomerReturn & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    stockRestored?: import("mongoose").SchemaDefinitionProperty<boolean, CustomerReturn, import("mongoose").Document<unknown, {}, CustomerReturn, {}, import("mongoose").DefaultSchemaOptions> & CustomerReturn & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    lineItems?: import("mongoose").SchemaDefinitionProperty<ReturnLineItem[], CustomerReturn, import("mongoose").Document<unknown, {}, CustomerReturn, {}, import("mongoose").DefaultSchemaOptions> & CustomerReturn & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
}, CustomerReturn>;
