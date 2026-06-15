import { ActivityLogEntry } from './activity-log.interface';

export type OverviewPeriod = '7' | '30' | '180' | 'all';

export interface ManagementOverviewLinkItem {
  id: number;
  title: string;
  subtitle: string;
  meta?: string;
  badge?: string;
  route: string;
  focusId: number;
  secondaryLabel?: string;
  secondaryRoute?: string;
  secondaryFocusId?: number;
}

export interface ManagementOverviewResponse {
  period: OverviewPeriod;
  generatedAt: string;
  liveSummaryNote: string;
  periodScopeNote: string;
  visibilityNote?: string;
  summary: {
    activeOrders: number;
    readyToCompleteOrders: number;
    activeProductionJobs: number;
    productionJobsWaitingForMaterials: number;
    productionJobsWaitingForTasks: number;
    overdueProductionJobs: number;
    overdueTasks: number;
    lowStockItems: number;
    outOfStockItems: number;
    activeSuppliers: number;
    purchaseOrdersWaitingToReceive: number;
    lowStockMaterialsWithoutSupplier: number;
    shortageMaterialsWithoutIncomingStock: number;
    materialsCoveredByIncomingStock: number;
    materialsStillNeedingPurchasing: number;
    requestsWaitingForReview: number;
  };
  orders: {
    readyToComplete: ManagementOverviewLinkItem[];
    waitingForProduction: ManagementOverviewLinkItem[];
    waitingForTasks: ManagementOverviewLinkItem[];
    overdueWork: ManagementOverviewLinkItem[];
    recentStatusChanges: ManagementOverviewLinkItem[];
  };
  production: {
    readyToComplete: ManagementOverviewLinkItem[];
    waitingForTasks: ManagementOverviewLinkItem[];
    waitingForMaterials: ManagementOverviewLinkItem[];
    overdue: ManagementOverviewLinkItem[];
    shortages: ManagementOverviewLinkItem[];
  };
  tasks: {
    overdue: ManagementOverviewLinkItem[];
    dueSoon: ManagementOverviewLinkItem[];
    linkedToFinishedWork: ManagementOverviewLinkItem[];
    recentlyCompleted: ManagementOverviewLinkItem[];
    highPriority: ManagementOverviewLinkItem[];
  };
  inventory: {
    lowStockItems: ManagementOverviewLinkItem[];
    outOfStockItems: ManagementOverviewLinkItem[];
    lowStockMaterials: ManagementOverviewLinkItem[];
    recentAdjustments: ManagementOverviewLinkItem[];
    recentPriceChanges: ManagementOverviewLinkItem[];
    blockedProductionJobs: ManagementOverviewLinkItem[];
  };
  requests: {
    waitingForReview: ManagementOverviewLinkItem[];
    recentlyApproved: ManagementOverviewLinkItem[];
    recentlyRejected: ManagementOverviewLinkItem[];
    recentReopenRequests: ManagementOverviewLinkItem[];
  };
  purchasing: {
    waitingToReceive: ManagementOverviewLinkItem[];
    recentlyReceived: ManagementOverviewLinkItem[];
    lowStockWithoutIncomingOrders: ManagementOverviewLinkItem[];
    materialsNeedingSupplierSetup: ManagementOverviewLinkItem[];
    materialsStillNeedPurchasing: ManagementOverviewLinkItem[];
    purchaseOpportunitiesWithPreferredSupplier: ManagementOverviewLinkItem[];
    activeSuppliers: ManagementOverviewLinkItem[];
  };
  recentActivity: ActivityLogEntry[];
}
