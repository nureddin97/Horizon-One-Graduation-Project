import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivityLogService } from '../../../core/services/activity-log.service';
import {
  ActivityEntityType,
  ActivityLogEntry,
} from '../../../shared/interfaces/activity-log.interface';
import { ActivityList } from '../../../shared/components/activity-list/activity-list';
import { ExportService } from '../../../core/services/export.service';
import { formatDisplayDateTime } from '../../../shared/utils/display-format.util';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';

type EntityFilter = ActivityEntityType | 'all';
type PeriodFilter = 'all' | '7' | '30' | '180';

@Component({
  selector: 'app-activity-page',
  imports: [CommonModule, FormsModule, ActivityList],
  templateUrl: './activity-page.html',
  styleUrl: './activity-page.scss',
})
export class ActivityPage implements OnInit {
  activities: ActivityLogEntry[] = [];
  selectedEntityType: EntityFilter = 'all';
  selectedPeriod: PeriodFilter = '30';
  isLoading = true;
  loadError = '';

  readonly entityTypeOptions: Array<{ value: EntityFilter; label: string }> = [
    { value: 'all', label: 'All' },
    { value: 'order', label: 'Orders' },
    { value: 'productionJob', label: 'Production Jobs' },
    { value: 'task', label: 'Tasks' },
    { value: 'request', label: 'Requests' },
    { value: 'item', label: 'Items' },
    { value: 'supplier', label: 'Suppliers' },
    { value: 'purchaseOrder', label: 'Purchase Orders' },
    { value: 'return', label: 'Returns' },
    { value: 'quotation', label: 'Quotations' },
    { value: 'shipment', label: 'Shipments' },
    { value: 'financialRecord', label: 'Financial Records' },
  ];

  readonly periodOptions: Array<{ value: PeriodFilter; label: string }> = [
    { value: 'all', label: 'All time' },
    { value: '7', label: 'Last 7 days' },
    { value: '30', label: 'Last 30 days' },
    { value: '180', label: 'Last 6 months' },
  ];

  constructor(
    private activityLogService: ActivityLogService,
    private exportService: ExportService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.loadActivity();
  }

  loadActivity(): void {
    this.isLoading = true;
    this.loadError = '';

    this.activityLogService
      .getRecentActivity({
        entityType: this.selectedEntityType,
        since: this.getSinceDate(),
        limit: 100,
      })
      .subscribe({
        next: (activities) => {
          this.activities = [...activities];
          this.isLoading = false;
          this.cdr.detectChanges();
        },
        error: (error) => {
          this.loadError = getApiErrorMessage(error, 'Failed to load activity.');
          this.isLoading = false;
          this.cdr.detectChanges();
        },
      });
  }

  private getSinceDate(): string | undefined {
    if (this.selectedPeriod === 'all') {
      return undefined;
    }

    const days = Number(this.selectedPeriod);
    const date = new Date();
    date.setDate(date.getDate() - days);

    return date.toISOString();
  }

  exportActivity(): void {
    this.exportService.exportRows(
      'activity',
      this.activities,
      [
        {
          label: 'Title',
          value: (activity: ActivityLogEntry) => activity.title,
        },
        {
          label: 'Details',
          value: (activity: ActivityLogEntry) => activity.message,
        },
        {
          label: 'By',
          value: (activity: ActivityLogEntry) => activity.actorName,
        },
        {
          label: 'When',
          value: (activity: ActivityLogEntry) => formatDisplayDateTime(activity.createdAt),
        },
        {
          label: 'Record',
          value: (activity: ActivityLogEntry) => this.getEntityLabel(activity),
        },
      ],
    );
  }

  private getEntityLabel(activity: ActivityLogEntry): string {
    if (activity.metadata?.entityLabel) {
      return String(activity.metadata.entityLabel);
    }

    const labels: Record<ActivityEntityType, string> = {
      order: 'Order',
      productionJob: 'Production job',
      task: 'Task',
      request: 'Request',
      item: 'Item',
      supplier: 'Supplier',
      purchaseOrder: 'Purchase order',
      return: 'Return',
      quotation: 'Quotation',
      shipment: 'Shipment',
      financialRecord: 'Financial record',
    };

    return `${labels[activity.entityType]} #${activity.entityId}`;
  }
}
