export declare class AdjustStockDto {
    direction: 'increase' | 'decrease';
    quantity: number;
    reason: string;
    locationId?: number;
}
