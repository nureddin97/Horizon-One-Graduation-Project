export type RequestStatus = 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';
export type RequestType = 'TaskReopen' | 'ProductionJobReopen' | 'OrderReopen';
export type RelatedRequestEntityType = 'task' | 'productionJob' | 'order';

export interface AppRequest {
  id: number;
  type: RequestType;
  status: RequestStatus;
  requesterUserId: number;
  targetUserId: number;
  title: string;
  message: string;
  relatedEntityType: string;
  relatedEntityId: number;
  relatedOrderId?: number | null;
  relatedProductionJobId?: number | null;
  relatedTaskId?: number | null;
  relatedTaskTitle?: string | null;
  relatedOrderNumber?: string | null;
  relatedProductionJobNumber?: string | null;
  createdAt: string;
  resolvedAt?: string | null;
  resolvedByUserId?: number | null;
  resolutionNote?: string | null;
}

export interface CreateRequestPayload {
  type: RequestType;
  message: string;
  relatedTaskId?: number;
  relatedProductionJobId?: number;
  relatedOrderId?: number;
}

export interface ResolveRequestPayload {
  resolutionNote?: string;
}

export interface AuthorizedRequestTarget {
  id: number;
  name: string;
  role: string;
  reason: string;
}

export interface ForwardRequestPayload {
  targetUserId: number;
  note?: string;
}
