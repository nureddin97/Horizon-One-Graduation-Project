export declare class ReceivePurchaseOrderLineDto {
    materialItemId: number;
    quantityReceived: number;
}
export declare class ReceivePurchaseOrderDto {
    lineItems: ReceivePurchaseOrderLineDto[];
    locationId?: number;
}
