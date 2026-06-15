export type ShipmentStatus =
  | 'Draft'
  | 'Ready to Ship'
  | 'Shipped'
  | 'Delivered'
  | 'Failed / Issue'
  | 'Cancelled';

export interface Shipment {
  id: number;
  shipmentNumber: string;
  orderId: number;
  orderNumber: string;
  customerId: number;
  customerName: string;
  status: ShipmentStatus;
  deliveryAddress: string;
  contactName?: string;
  contactPhone?: string;
  carrierName?: string;
  driverName?: string;
  trackingNumber?: string;
  plannedShipDate?: string | null;
  shippedAt?: string | null;
  deliveredAt?: string | null;
  deliveryNote?: string;
  proofAttachmentIds?: number[];
  statusHistory?: ShipmentStatusHistoryEntry[];
  createdByUserId: number;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface ShipmentStatusHistoryEntry {
  action: string;
  fromStatus: ShipmentStatus;
  toStatus: ShipmentStatus;
  note?: string;
  userId: number;
  userName: string;
  createdAt: string;
  undoneAt?: string | null;
  undoneByUserId?: number | null;
  undoneByName?: string | null;
  undoReason?: string;
}

export interface ShipmentPayload {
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
