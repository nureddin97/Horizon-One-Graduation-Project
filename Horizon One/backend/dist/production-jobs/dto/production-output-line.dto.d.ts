export declare class ProductionOrderAllocationDto {
    orderId: number;
    quantity: number;
}
export declare class ProductionOutputLineDto {
    itemId: number;
    quantity: number;
    outputLocationId?: number;
    allocations?: ProductionOrderAllocationDto[];
}
