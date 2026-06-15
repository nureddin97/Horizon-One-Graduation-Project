export type ProductionConnectionMode = 'Internal' | 'Orders';

export interface ProductionRelatedOrder {
  orderId: number;
  orderNumber: string;
  customerName: string;
}

export interface ProductionCancelledLinkedOrder {
  orderId: number;
  orderNumber: string;
  cancelledAt: string;
  reason?: string;
}

export interface ProductionOrderAllocation {
  orderId: number;
  orderNumber: string;
  quantity: number;
}

export interface ProductionOutputLine {
  itemId: number;
  itemName: string;
  sku: string;
  unit: string;
  quantity: number;
  outputLocationId?: number | null;
  outputLocationName?: string | null;
  allocations?: ProductionOrderAllocation[];
}

export interface ProductionJob {
  id: number;
  jobNumber: string;
  orderId?: number | null;
  orderNumber: string;
  customerName: string;
  connectionMode?: ProductionConnectionMode;
  relatedOrders?: ProductionRelatedOrder[];
  cancelledLinkedOrders?: ProductionCancelledLinkedOrder[];
  status: string;
  startDate: string;
  dueDate: string;
  notes: string;
  materialSourceLocationId?: number | null;
  materialSourceLocationName?: string | null;
  outputLocationId?: number | null;
  outputLocationName?: string | null;
  outputLines?: ProductionOutputLine[];
  completionNote?: string;
  completionProofName?: string;
  completedAt?: string;
  createdAt?: string;
  createdByUserId: number;
}

export interface ProductionJobStats {
  totalProductionJobs: number;
  pendingProductionJobs: number;
  inProgressProductionJobs: number;
  completedProductionJobs: number;
  jobsMissingMaterials: number;
  materialsWithIncomingStock: number;
  lowStockMaterialsWithoutIncoming: number;
  jobsCoveredByIncomingStock: number;
  jobsStillMissingAfterIncoming: number;
}

export interface ProductionFinishedItemSummary {
  productItemId: number;
  productName: string;
  productSku: string;
  productUnit: string;
  quantityToProduce: number;
  quantityAdded: number;
  currentStock: number;
  hasBeenAdded: boolean;
  outputLocationId?: number | null;
  outputLocationName?: string | null;
}

export interface CreateProductionJobPayload {
  orderId?: number | null;
  startDate: string;
  dueDate: string;
  notes?: string;
  materialSourceLocationId?: number | null;
  outputLocationId?: number | null;
  outputLines?: Array<{
    itemId: number;
    quantity: number;
    outputLocationId?: number | null;
    allocations?: Array<{
      orderId: number;
      quantity: number;
    }>;
  }>;
  connectionMode?: ProductionConnectionMode;
  relatedOrderIds?: number[];
}
