import { CreatePurchaseOrderLineDto } from './create-purchase-order-line.dto';
export declare class CreatePurchaseOrderDto {
    supplierId: number;
    orderDate: string;
    expectedDate?: string;
    notes?: string;
    status: 'Draft' | 'Cancelled';
    currency?: string;
    receivingLocationId?: number;
    lineItems: CreatePurchaseOrderLineDto[];
}
