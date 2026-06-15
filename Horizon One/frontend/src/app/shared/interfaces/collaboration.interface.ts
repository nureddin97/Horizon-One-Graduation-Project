export type CollaborationEntityType =
  | 'order'
  | 'productionJob'
  | 'task'
  | 'item'
  | 'supplier'
  | 'purchaseOrder'
  | 'return'
  | 'quotation'
  | 'shipment'
  | 'request';

export interface RecordComment {
  id: number;
  entityType: CollaborationEntityType;
  entityId: number;
  message: string;
  createdByUserId: number;
  createdByName: string;
  createdAt: string;
  updatedAt?: string | null;
  isEdited?: boolean;
}

export interface RecordAttachment {
  id: number;
  entityType: CollaborationEntityType;
  entityId: number;
  fileName?: string;
  originalName: string;
  mimeType: string;
  size: number;
  fileUrl: string;
  downloadUrl?: string;
  uploadedByUserId: number;
  uploadedByName: string;
  createdAt: string;
  description?: string;
  isProof?: boolean;
}
