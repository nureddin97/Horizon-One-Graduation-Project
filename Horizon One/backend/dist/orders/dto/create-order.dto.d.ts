import { CreateOrderItemDto } from './create-order-item.dto';
export declare class CreateOrderDto {
    customerId: number;
    customerName: string;
    orderDate: string;
    status?: string;
    currency?: string;
    fulfillmentLocationId?: number;
    createdByUserId: number;
    items: CreateOrderItemDto[];
}
