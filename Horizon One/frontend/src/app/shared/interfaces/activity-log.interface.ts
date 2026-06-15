export type ActivityEntityType =
  | 'order'
  | 'productionJob'
  | 'task'
  | 'request'
  | 'item'
  | 'supplier'
  | 'purchaseOrder'
  | 'return'
  | 'quotation'
  | 'shipment'
  | 'financialRecord';

export interface ActivityLogEntry {
  id: number;
  actorUserId: number;
  actorName: string;
  actionType: string;
  title: string;
  message: string;
  entityType: ActivityEntityType;
  entityId: number;
  relatedOrderId?: number | null;
  relatedProductionJobId?: number | null;
  relatedTaskId?: number | null;
  relatedRequestId?: number | null;
  createdAt: string;
  metadata?: {
    entityLabel?: string;
    orderLabel?: string;
    [key: string]: unknown;
  } | null;
}
