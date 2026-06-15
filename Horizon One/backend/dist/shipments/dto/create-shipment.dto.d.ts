export declare class CreateShipmentDto {
    orderId: number;
    deliveryAddress: string;
    contactName?: string;
    contactPhone?: string;
    carrierName?: string;
    driverName?: string;
    trackingNumber?: string;
    plannedShipDate?: string | null;
    deliveryNote?: string;
}
