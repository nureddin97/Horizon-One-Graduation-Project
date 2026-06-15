import { HydratedDocument } from 'mongoose';
export type PurchaseOrderDocument = HydratedDocument<PurchaseOrder>;
export type PurchaseOrderStatus = 'Draft' | 'Pending Approval' | 'Approved' | 'Rejected' | 'Ordered' | 'Partially Received' | 'Received' | 'Cancelled';
export type PurchaseOrderApprovalAction = 'Submitted' | 'Approved' | 'Rejected' | 'Reopened' | 'Ordered';
export declare class PurchaseOrderLineItem {
    materialItemId: number;
    materialName: string;
    sku: string;
    materialUnit: string;
    quantity: number;
    receivedQuantity: number;
    unitPrice: number;
    lineTotal: number;
    currency?: string;
    baseCurrencyAmount?: number | null;
    exchangeRateUsed?: number | null;
    originalUnitPrice?: number | null;
    originalCurrency?: string | null;
}
export declare const PurchaseOrderLineItemSchema: import("mongoose").Schema<PurchaseOrderLineItem, import("mongoose").Model<PurchaseOrderLineItem, any, any, any, (import("mongoose").Document<unknown, any, PurchaseOrderLineItem, any, import("mongoose").DefaultSchemaOptions> & PurchaseOrderLineItem & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
} & {
    id: string;
}) | (import("mongoose").Document<unknown, any, PurchaseOrderLineItem, any, import("mongoose").DefaultSchemaOptions> & PurchaseOrderLineItem & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}), any, PurchaseOrderLineItem>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, PurchaseOrderLineItem, import("mongoose").Document<unknown, {}, PurchaseOrderLineItem, {
    id: string;
}, import("mongoose").DefaultSchemaOptions> & Omit<PurchaseOrderLineItem & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, "id"> & {
    id: string;
}, {
    materialItemId?: import("mongoose").SchemaDefinitionProperty<number, PurchaseOrderLineItem, import("mongoose").Document<unknown, {}, PurchaseOrderLineItem, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<PurchaseOrderLineItem & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    materialName?: import("mongoose").SchemaDefinitionProperty<string, PurchaseOrderLineItem, import("mongoose").Document<unknown, {}, PurchaseOrderLineItem, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<PurchaseOrderLineItem & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    sku?: import("mongoose").SchemaDefinitionProperty<string, PurchaseOrderLineItem, import("mongoose").Document<unknown, {}, PurchaseOrderLineItem, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<PurchaseOrderLineItem & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    materialUnit?: import("mongoose").SchemaDefinitionProperty<string, PurchaseOrderLineItem, import("mongoose").Document<unknown, {}, PurchaseOrderLineItem, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<PurchaseOrderLineItem & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    quantity?: import("mongoose").SchemaDefinitionProperty<number, PurchaseOrderLineItem, import("mongoose").Document<unknown, {}, PurchaseOrderLineItem, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<PurchaseOrderLineItem & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    receivedQuantity?: import("mongoose").SchemaDefinitionProperty<number, PurchaseOrderLineItem, import("mongoose").Document<unknown, {}, PurchaseOrderLineItem, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<PurchaseOrderLineItem & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    unitPrice?: import("mongoose").SchemaDefinitionProperty<number, PurchaseOrderLineItem, import("mongoose").Document<unknown, {}, PurchaseOrderLineItem, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<PurchaseOrderLineItem & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    lineTotal?: import("mongoose").SchemaDefinitionProperty<number, PurchaseOrderLineItem, import("mongoose").Document<unknown, {}, PurchaseOrderLineItem, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<PurchaseOrderLineItem & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    currency?: import("mongoose").SchemaDefinitionProperty<string | undefined, PurchaseOrderLineItem, import("mongoose").Document<unknown, {}, PurchaseOrderLineItem, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<PurchaseOrderLineItem & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    baseCurrencyAmount?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, PurchaseOrderLineItem, import("mongoose").Document<unknown, {}, PurchaseOrderLineItem, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<PurchaseOrderLineItem & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    exchangeRateUsed?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, PurchaseOrderLineItem, import("mongoose").Document<unknown, {}, PurchaseOrderLineItem, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<PurchaseOrderLineItem & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    originalUnitPrice?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, PurchaseOrderLineItem, import("mongoose").Document<unknown, {}, PurchaseOrderLineItem, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<PurchaseOrderLineItem & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    originalCurrency?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, PurchaseOrderLineItem, import("mongoose").Document<unknown, {}, PurchaseOrderLineItem, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<PurchaseOrderLineItem & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
}, PurchaseOrderLineItem>;
export declare class PurchaseOrderApprovalHistoryEntry {
    action: PurchaseOrderApprovalAction;
    userId: number;
    userName: string;
    note: string;
    createdAt: string;
}
export declare const PurchaseOrderApprovalHistoryEntrySchema: import("mongoose").Schema<PurchaseOrderApprovalHistoryEntry, import("mongoose").Model<PurchaseOrderApprovalHistoryEntry, any, any, any, (import("mongoose").Document<unknown, any, PurchaseOrderApprovalHistoryEntry, any, import("mongoose").DefaultSchemaOptions> & PurchaseOrderApprovalHistoryEntry & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
} & {
    id: string;
}) | (import("mongoose").Document<unknown, any, PurchaseOrderApprovalHistoryEntry, any, import("mongoose").DefaultSchemaOptions> & PurchaseOrderApprovalHistoryEntry & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}), any, PurchaseOrderApprovalHistoryEntry>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, PurchaseOrderApprovalHistoryEntry, import("mongoose").Document<unknown, {}, PurchaseOrderApprovalHistoryEntry, {
    id: string;
}, import("mongoose").DefaultSchemaOptions> & Omit<PurchaseOrderApprovalHistoryEntry & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, "id"> & {
    id: string;
}, {
    action?: import("mongoose").SchemaDefinitionProperty<PurchaseOrderApprovalAction, PurchaseOrderApprovalHistoryEntry, import("mongoose").Document<unknown, {}, PurchaseOrderApprovalHistoryEntry, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<PurchaseOrderApprovalHistoryEntry & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    userId?: import("mongoose").SchemaDefinitionProperty<number, PurchaseOrderApprovalHistoryEntry, import("mongoose").Document<unknown, {}, PurchaseOrderApprovalHistoryEntry, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<PurchaseOrderApprovalHistoryEntry & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    userName?: import("mongoose").SchemaDefinitionProperty<string, PurchaseOrderApprovalHistoryEntry, import("mongoose").Document<unknown, {}, PurchaseOrderApprovalHistoryEntry, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<PurchaseOrderApprovalHistoryEntry & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    note?: import("mongoose").SchemaDefinitionProperty<string, PurchaseOrderApprovalHistoryEntry, import("mongoose").Document<unknown, {}, PurchaseOrderApprovalHistoryEntry, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<PurchaseOrderApprovalHistoryEntry & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
    createdAt?: import("mongoose").SchemaDefinitionProperty<string, PurchaseOrderApprovalHistoryEntry, import("mongoose").Document<unknown, {}, PurchaseOrderApprovalHistoryEntry, {
        id: string;
    }, import("mongoose").DefaultSchemaOptions> & Omit<PurchaseOrderApprovalHistoryEntry & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, "id"> & {
        id: string;
    }> | undefined;
}, PurchaseOrderApprovalHistoryEntry>;
export declare class PurchaseOrder {
    id: number;
    companyId?: number;
    purchaseOrderNumber: string;
    supplierId: number;
    supplierName: string;
    status: PurchaseOrderStatus;
    orderDate: string;
    expectedDate: string;
    notes: string;
    createdByUserId: number;
    totalAmount: number;
    currency?: string;
    baseCurrency?: string;
    baseCurrencyAmount?: number | null;
    exchangeRateUsed?: number | null;
    exchangeRateMissing?: boolean;
    lineItems: PurchaseOrderLineItem[];
    receivedAt?: string | null;
    receivingLocationId?: number | null;
    receivingLocationName?: string | null;
    receivingReversedAt?: string | null;
    receivingReversedByUserId?: number | null;
    receivingReversedByName?: string | null;
    receivingReversalReason?: string | null;
    submittedAt?: string | null;
    submittedByUserId?: number | null;
    submittedByName?: string | null;
    approvedAt?: string | null;
    approvedByUserId?: number | null;
    approvedByName?: string | null;
    approvalNote?: string | null;
    rejectedAt?: string | null;
    rejectedByUserId?: number | null;
    rejectedByName?: string | null;
    rejectionReason?: string | null;
    approvalHistory?: PurchaseOrderApprovalHistoryEntry[];
}
export declare const PurchaseOrderSchema: import("mongoose").Schema<PurchaseOrder, import("mongoose").Model<PurchaseOrder, any, any, any, import("mongoose").Document<unknown, any, PurchaseOrder, any, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, any, PurchaseOrder>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, PurchaseOrder, import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, {
    id?: import("mongoose").SchemaDefinitionProperty<number, PurchaseOrder, import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    companyId?: import("mongoose").SchemaDefinitionProperty<number | undefined, PurchaseOrder, import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    purchaseOrderNumber?: import("mongoose").SchemaDefinitionProperty<string, PurchaseOrder, import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    supplierId?: import("mongoose").SchemaDefinitionProperty<number, PurchaseOrder, import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    supplierName?: import("mongoose").SchemaDefinitionProperty<string, PurchaseOrder, import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    status?: import("mongoose").SchemaDefinitionProperty<PurchaseOrderStatus, PurchaseOrder, import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    orderDate?: import("mongoose").SchemaDefinitionProperty<string, PurchaseOrder, import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    expectedDate?: import("mongoose").SchemaDefinitionProperty<string, PurchaseOrder, import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    notes?: import("mongoose").SchemaDefinitionProperty<string, PurchaseOrder, import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    createdByUserId?: import("mongoose").SchemaDefinitionProperty<number, PurchaseOrder, import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    totalAmount?: import("mongoose").SchemaDefinitionProperty<number, PurchaseOrder, import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    currency?: import("mongoose").SchemaDefinitionProperty<string | undefined, PurchaseOrder, import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    baseCurrency?: import("mongoose").SchemaDefinitionProperty<string | undefined, PurchaseOrder, import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    baseCurrencyAmount?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, PurchaseOrder, import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    exchangeRateUsed?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, PurchaseOrder, import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    exchangeRateMissing?: import("mongoose").SchemaDefinitionProperty<boolean | undefined, PurchaseOrder, import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    lineItems?: import("mongoose").SchemaDefinitionProperty<PurchaseOrderLineItem[], PurchaseOrder, import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    receivedAt?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, PurchaseOrder, import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    receivingLocationId?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, PurchaseOrder, import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    receivingLocationName?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, PurchaseOrder, import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    receivingReversedAt?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, PurchaseOrder, import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    receivingReversedByUserId?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, PurchaseOrder, import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    receivingReversedByName?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, PurchaseOrder, import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    receivingReversalReason?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, PurchaseOrder, import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    submittedAt?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, PurchaseOrder, import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    submittedByUserId?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, PurchaseOrder, import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    submittedByName?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, PurchaseOrder, import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    approvedAt?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, PurchaseOrder, import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    approvedByUserId?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, PurchaseOrder, import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    approvedByName?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, PurchaseOrder, import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    approvalNote?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, PurchaseOrder, import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    rejectedAt?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, PurchaseOrder, import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    rejectedByUserId?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, PurchaseOrder, import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    rejectedByName?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, PurchaseOrder, import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    rejectionReason?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, PurchaseOrder, import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    approvalHistory?: import("mongoose").SchemaDefinitionProperty<PurchaseOrderApprovalHistoryEntry[] | undefined, PurchaseOrder, import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
}, PurchaseOrder>;
