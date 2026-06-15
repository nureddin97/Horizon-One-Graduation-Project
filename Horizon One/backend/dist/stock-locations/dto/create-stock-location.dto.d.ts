import type { StockLocationStatus } from '../schemas/stock-location.schema';
export declare class CreateStockLocationDto {
    name: string;
    code?: string;
    country?: string;
    state?: string;
    address?: string;
    phone?: string;
    notes?: string;
    labels?: string[];
    isDefault?: boolean;
    status?: StockLocationStatus;
}
