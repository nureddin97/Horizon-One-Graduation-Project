export declare class CreateItemDto {
    name: string;
    description?: string;
    itemType: string;
    sku: string;
    category: string;
    unit: string;
    price?: number;
    priceCurrency?: string;
    priceChangeReason?: string;
    stock: number;
    status?: string;
    minimumStockLevel?: number;
}
