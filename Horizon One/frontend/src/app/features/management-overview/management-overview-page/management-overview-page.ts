import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ExportService } from '../../../core/services/export.service';
import { ActivityList } from '../../../shared/components/activity-list/activity-list';
import { ManagementOverviewService } from '../../../core/services/management-overview.service';
import {
  ManagementOverviewLinkItem,
  ManagementOverviewResponse,
  OverviewPeriod,
} from '../../../shared/interfaces/management-overview.interface';
import { ActivityLogEntry } from '../../../shared/interfaces/activity-log.interface';
import { formatDisplayDateTime } from '../../../shared/utils/display-format.util';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';

type SummaryCard = {
  label: string;
  value: number;
  description: string;
};

type OverviewListCard = {
  title: string;
  route: string;
  actionLabel: string;
  items: ManagementOverviewLinkItem[];
  emptyMessage: string;
};

type PeriodOption = {
  label: string;
  value: OverviewPeriod;
};

@Component({
  selector: 'app-management-overview-page',
  imports: [CommonModule, RouterLink, ActivityList],
  templateUrl: './management-overview-page.html',
  styleUrl: './management-overview-page.scss',
})
export class ManagementOverviewPage implements OnInit {
  readonly periodOptions: PeriodOption[] = [
    { label: 'Last 7 days', value: '7' },
    { label: 'Last 30 days', value: '30' },
    { label: 'Last 6 months', value: '180' },
    { label: 'All time', value: 'all' },
  ];

  selectedPeriod: OverviewPeriod = '30';
  overview: ManagementOverviewResponse | null = null;
  isLoading = true;
  loadError = '';

  constructor(
    private managementOverviewService: ManagementOverviewService,
    private exportService: ExportService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.loadOverview();
  }

  get summaryCards(): SummaryCard[] {
    if (!this.overview) {
      return [];
    }

    return [
      {
        label: 'Active orders',
        value: this.overview.summary.activeOrders,
        description: 'Open orders that still need follow-up.',
      },
      {
        label: 'Ready to complete',
        value: this.overview.summary.readyToCompleteOrders,
        description: 'Orders that can be closed now.',
      },
      {
        label: 'Active production jobs',
        value: this.overview.summary.activeProductionJobs,
        description: 'Jobs currently moving through production.',
      },
      {
        label: 'Waiting for materials',
        value: this.overview.summary.productionJobsWaitingForMaterials,
        description: 'Production jobs blocked by missing materials.',
      },
      {
        label: 'Waiting for tasks',
        value: this.overview.summary.productionJobsWaitingForTasks,
        description: 'Production jobs still waiting on open tasks.',
      },
      {
        label: 'Overdue production jobs',
        value: this.overview.summary.overdueProductionJobs,
        description: 'Production jobs that passed their due date.',
      },
      {
        label: 'Overdue tasks',
        value: this.overview.summary.overdueTasks,
        description: 'Tasks that need attention right away.',
      },
      {
        label: 'Low-stock items',
        value: this.overview.summary.lowStockItems,
        description: 'Items below their alert level.',
      },
      {
        label: 'Out-of-stock items',
        value: this.overview.summary.outOfStockItems,
        description: 'Items that are no longer available.',
      },
      {
        label: 'Active suppliers',
        value: this.overview.summary.activeSuppliers,
        description: 'Suppliers currently available for purchasing.',
      },
      {
        label: 'Waiting to receive',
        value: this.overview.summary.purchaseOrdersWaitingToReceive,
        description: 'Purchase orders that should be received into stock.',
      },
      {
        label: 'Materials without supplier',
        value: this.overview.summary.lowStockMaterialsWithoutSupplier,
        description: 'Low-stock materials that need supplier setup.',
      },
      {
        label: 'Still need purchasing',
        value: this.overview.summary.materialsStillNeedingPurchasing,
        description: 'Shortage materials not covered by incoming stock.',
      },
      {
        label: 'Waiting for review',
        value: this.overview.summary.requestsWaitingForReview,
        description: 'Requests currently waiting for your decision.',
      },
    ];
  }

  get orderCards(): OverviewListCard[] {
    if (!this.overview) {
      return [];
    }

    return [
      {
        title: 'Ready to complete',
        route: '/orders',
        actionLabel: 'Open orders',
        items: this.overview.orders.readyToComplete,
        emptyMessage: 'No orders are ready to complete right now.',
      },
      {
        title: 'Waiting for production',
        route: '/orders',
        actionLabel: 'Open orders',
        items: this.overview.orders.waitingForProduction,
        emptyMessage: 'Every open order already has production started or is already finished.',
      },
      {
        title: 'Waiting for tasks',
        route: '/orders',
        actionLabel: 'Open orders',
        items: this.overview.orders.waitingForTasks,
        emptyMessage: 'No open orders are waiting on task follow-up right now.',
      },
      {
        title: 'Overdue work',
        route: '/orders',
        actionLabel: 'Open orders',
        items: this.overview.orders.overdueWork,
        emptyMessage: 'No open orders have overdue work right now.',
      },
      {
        title: 'Recent status changes',
        route: '/orders',
        actionLabel: 'Open orders',
        items: this.overview.orders.recentStatusChanges,
        emptyMessage: 'No recent order status changes in this period.',
      },
    ];
  }

  get productionCards(): OverviewListCard[] {
    if (!this.overview) {
      return [];
    }

    return [
      {
        title: 'Ready to complete',
        route: '/production-jobs',
        actionLabel: 'Open production',
        items: this.overview.production.readyToComplete,
        emptyMessage: 'No production jobs are ready to complete right now.',
      },
      {
        title: 'Waiting for tasks',
        route: '/production-jobs',
        actionLabel: 'Open production',
        items: this.overview.production.waitingForTasks,
        emptyMessage: 'No production jobs are waiting on task work right now.',
      },
      {
        title: 'Waiting for materials',
        route: '/production-jobs',
        actionLabel: 'Open production',
        items: this.overview.production.waitingForMaterials,
        emptyMessage: 'No production jobs are blocked by materials right now.',
      },
      {
        title: 'Overdue production jobs',
        route: '/production-jobs',
        actionLabel: 'Open production',
        items: this.overview.production.overdue,
        emptyMessage: 'No production jobs are overdue right now.',
      },
      {
        title: 'Material shortages',
        route: '/production-jobs',
        actionLabel: 'Open production',
        items: this.overview.production.shortages,
        emptyMessage: 'No material shortages were found in open production jobs.',
      },
    ];
  }

  get taskCards(): OverviewListCard[] {
    if (!this.overview) {
      return [];
    }

    return [
      {
        title: 'Overdue tasks',
        route: '/tasks',
        actionLabel: 'Open tasks',
        items: this.overview.tasks.overdue,
        emptyMessage: 'No tasks are overdue right now.',
      },
      {
        title: 'Due soon',
        route: '/tasks',
        actionLabel: 'Open tasks',
        items: this.overview.tasks.dueSoon,
        emptyMessage: 'No tasks are due soon right now.',
      },
      {
        title: 'High priority',
        route: '/tasks',
        actionLabel: 'Open tasks',
        items: this.overview.tasks.highPriority,
        emptyMessage: 'No high-priority tasks need attention right now.',
      },
      {
        title: 'Linked to finished work',
        route: '/tasks',
        actionLabel: 'Open tasks',
        items: this.overview.tasks.linkedToFinishedWork,
        emptyMessage: 'No tasks are tied to finished work right now.',
      },
      {
        title: 'Recently completed',
        route: '/tasks',
        actionLabel: 'Open tasks',
        items: this.overview.tasks.recentlyCompleted,
        emptyMessage: 'No tasks were completed in this period.',
      },
    ];
  }

  get inventoryCards(): OverviewListCard[] {
    if (!this.overview) {
      return [];
    }

    return [
      {
        title: 'Low-stock items',
        route: '/items',
        actionLabel: 'Open inventory',
        items: this.overview.inventory.lowStockItems,
        emptyMessage: 'No items are below their alert level right now.',
      },
      {
        title: 'Out-of-stock items',
        route: '/items',
        actionLabel: 'Open inventory',
        items: this.overview.inventory.outOfStockItems,
        emptyMessage: 'No items are currently out of stock.',
      },
      {
        title: 'Low-stock materials',
        route: '/items',
        actionLabel: 'Open inventory',
        items: this.overview.inventory.lowStockMaterials,
        emptyMessage: 'No materials need stock attention right now.',
      },
      {
        title: 'Recent manual adjustments',
        route: '/items',
        actionLabel: 'Open inventory',
        items: this.overview.inventory.recentAdjustments,
        emptyMessage: 'No manual stock adjustments were made in this period.',
      },
      {
        title: 'Recent price changes',
        route: '/items',
        actionLabel: 'Open inventory',
        items: this.overview.inventory.recentPriceChanges,
        emptyMessage: 'No price changes were made in this period.',
      },
      {
        title: 'Production blocked by materials',
        route: '/production-jobs',
        actionLabel: 'Open production',
        items: this.overview.inventory.blockedProductionJobs,
        emptyMessage: 'No production jobs are blocked by materials right now.',
      },
    ];
  }

  get requestCards(): OverviewListCard[] {
    if (!this.overview) {
      return [];
    }

    return [
      {
        title: 'Waiting for review',
        route: '/requests',
        actionLabel: 'Open requests',
        items: this.overview.requests.waitingForReview,
        emptyMessage: 'No requests are waiting for your review right now.',
      },
      {
        title: 'Recently approved',
        route: '/requests',
        actionLabel: 'Open requests',
        items: this.overview.requests.recentlyApproved,
        emptyMessage: 'No requests were approved in this period.',
      },
      {
        title: 'Recently rejected',
        route: '/requests',
        actionLabel: 'Open requests',
        items: this.overview.requests.recentlyRejected,
        emptyMessage: 'No requests were rejected in this period.',
      },
      {
        title: 'Recent reopen requests',
        route: '/requests',
        actionLabel: 'Open requests',
        items: this.overview.requests.recentReopenRequests,
        emptyMessage: 'No reopen requests were sent in this period.',
      },
    ];
  }

  get purchasingCards(): OverviewListCard[] {
    if (!this.overview) {
      return [];
    }

    return [
      {
        title: 'Waiting to receive',
        route: '/purchase-orders',
        actionLabel: 'Open purchase orders',
        items: this.overview.purchasing.waitingToReceive,
        emptyMessage: 'No purchase orders are waiting to be received right now.',
      },
      {
        title: 'Recently received',
        route: '/purchase-orders',
        actionLabel: 'Open purchase orders',
        items: this.overview.purchasing.recentlyReceived,
        emptyMessage: 'No purchase orders were received in this period.',
      },
      {
        title: 'Low-stock materials with no incoming order',
        route: '/items',
        actionLabel: 'Open inventory',
        items: this.overview.purchasing.lowStockWithoutIncomingOrders,
        emptyMessage: 'Every low-stock material already has an incoming purchase order.',
      },
      {
        title: 'Materials that need supplier setup',
        route: '/items',
        actionLabel: 'Open inventory',
        items: this.overview.purchasing.materialsNeedingSupplierSetup,
        emptyMessage: 'Every low-stock material has a supplier added.',
      },
      {
        title: 'Materials still needing purchasing',
        route: '/items',
        actionLabel: 'Open inventory',
        items: this.overview.purchasing.materialsStillNeedPurchasing,
        emptyMessage: 'No shortage materials need more purchasing right now.',
      },
      {
        title: 'Preferred supplier available',
        route: '/items',
        actionLabel: 'Open inventory',
        items: this.overview.purchasing.purchaseOpportunitiesWithPreferredSupplier,
        emptyMessage: 'No purchase opportunities with a preferred supplier right now.',
      },
      {
        title: 'Active suppliers',
        route: '/suppliers',
        actionLabel: 'Open suppliers',
        items: this.overview.purchasing.activeSuppliers,
        emptyMessage: 'No active suppliers are available right now.',
      },
    ];
  }

  selectPeriod(period: OverviewPeriod): void {
    if (this.selectedPeriod === period && this.overview) {
      return;
    }

    this.selectedPeriod = period;
    this.loadOverview();
  }

  loadOverview(): void {
    this.isLoading = true;
    this.loadError = '';
    this.cdr.detectChanges();

    this.managementOverviewService.getOverview(this.selectedPeriod).subscribe({
      next: (overview) => {
        this.overview = overview;
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.loadError = getApiErrorMessage(
          error,
          'Failed to load the management overview.',
        );
        this.overview = null;
        this.isLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  trackSummaryCard(_index: number, card: SummaryCard): string {
    return card.label;
  }

  trackListCard(_index: number, card: OverviewListCard): string {
    return card.title;
  }

  trackOverviewItem(_index: number, item: ManagementOverviewLinkItem): number {
    return item.id;
  }

  exportSummary(): void {
    if (!this.overview) {
      return;
    }

    const periodLabel =
      this.periodOptions.find((option) => option.value === this.selectedPeriod)?.label ??
      this.selectedPeriod;

    this.exportService.exportSections('management-overview-summary', [
      {
        title: 'Management overview details',
        headers: ['Field', 'Value'],
        rows: [
          ['Time period', periodLabel],
          ['Prepared', formatDisplayDateTime(this.overview.generatedAt)],
          ['Live summary', this.overview.liveSummaryNote],
          ['Scope', this.overview.periodScopeNote],
          ['Visibility', this.overview.visibilityNote ?? 'Standard visibility'],
        ],
      },
      {
        title: 'Summary',
        headers: ['Measure', 'Value', 'Notes'],
        rows: this.summaryCards.map((card) => [card.label, card.value, card.description]),
      },
    ]);
  }

  exportAttentionLists(): void {
    if (!this.overview) {
      return;
    }

    const sections = [
      ...this.buildListSections('Orders', this.orderCards),
      ...this.buildListSections('Production', this.productionCards),
      ...this.buildListSections('Tasks', this.taskCards),
      ...this.buildListSections('Inventory', this.inventoryCards),
      ...this.buildListSections('Purchasing', this.purchasingCards),
      ...this.buildListSections('Requests', this.requestCards),
      this.buildActivitySection(this.overview.recentActivity),
    ];

    this.exportService.exportSections('management-overview-attention-lists', sections);
  }

  private buildListSections(
    groupLabel: string,
    cards: OverviewListCard[],
  ): Array<{ title: string; headers: string[]; rows: Array<Array<string | number>> }> {
    return cards
      .filter((card) => card.items.length > 0)
      .map((card) => ({
        title: `${groupLabel} - ${card.title}`,
        headers: ['Record', 'Summary', 'Details', 'Status'],
        rows: card.items.map((item) => [
          item.title,
          item.subtitle,
          item.meta ?? '',
          item.badge ?? '',
        ]),
      }));
  }

  private buildActivitySection(activities: ActivityLogEntry[]): {
    title: string;
    headers: string[];
    rows: Array<Array<string | number>>;
  } {
    return {
      title: 'Recent activity',
      headers: ['Title', 'Details', 'By', 'When', 'Record'],
      rows: activities.map((activity) => [
        activity.title,
        activity.message,
        activity.actorName,
        formatDisplayDateTime(activity.createdAt),
        activity.metadata?.entityLabel ? String(activity.metadata.entityLabel) : activity.entityType,
      ]),
    };
  }
}
