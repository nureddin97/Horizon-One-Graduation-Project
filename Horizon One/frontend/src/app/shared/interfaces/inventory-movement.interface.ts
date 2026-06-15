import { Item, ItemType } from './item.interface';

export type InventoryMovementType =
  | 'Order Completed'
  | 'Order Reopened'
  | 'Production Completed'
  | 'Production Reopened'
  | 'Purchase Received'
  | 'Purchase Receiving Reversed'
  | 'Customer Return'
  | 'Customer Return Reversed'
  | 'Material Used'
  | 'Material Returned'
  | 'Stock Transfer Out'
  | 'Stock Transfer In'
  | 'Manual Increase'
  | 'Manual Decrease';

export type InventoryMovementGroup =
  | 'All'
  | 'Manual'
  | 'Order'
  | 'Production'
  | 'Purchasing'
  | 'Returns'
  | 'Transfers';
export type InventoryPeriodFilter = 'all' | '7' | '30' | '180';

export interface InventoryMovement {
  id: number;
  itemId: number;
  itemName: string;
  itemType: ItemType;
  itemUnit: string;
  movementType: InventoryMovementType;
  quantityChange: number;
  stockBefore: number;
  stockAfter: number;
  locationId?: number | null;
  locationName?: string | null;
  fromLocationId?: number | null;
  fromLocationName?: string | null;
  toLocationId?: number | null;
  toLocationName?: string | null;
  reason: string;
  message?: string;
  relatedEntityType?: 'order' | 'productionJob' | 'item' | 'purchaseOrder' | 'return' | 'stockTransfer' | null;
  relatedEntityId?: number | null;
  actorUserId?: number | null;
  actorName?: string | null;
  isReversal?: boolean;
  reversedFromMovementId?: number | null;
  reversalReason?: string | null;
  createdAt: string;
}

export interface StockAdjustmentPayload {
  direction: 'increase' | 'decrease';
  quantity: number;
  reason: string;
  locationId?: number | null;
}

export interface StockAdjustmentResponse {
  item: Item;
  movement: InventoryMovement;
  message: string;
}
