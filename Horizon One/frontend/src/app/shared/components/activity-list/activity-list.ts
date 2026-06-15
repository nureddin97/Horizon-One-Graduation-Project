import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ActivityEntityType, ActivityLogEntry } from '../../interfaces/activity-log.interface';

@Component({
  selector: 'app-activity-list',
  imports: [CommonModule, RouterLink],
  templateUrl: './activity-list.html',
  styleUrl: './activity-list.scss',
})
export class ActivityList {
  @Input() activities: ActivityLogEntry[] = [];
  @Input() isLoading = false;
  @Input() emptyMessage = 'No recent activity yet.';
  @Input() showRelatedLink = false;
  @Input() compact = false;

  getActivityDate(activity: ActivityLogEntry): string {
    const date = new Date(activity.createdAt);

    if (Number.isNaN(date.getTime())) {
      return activity.createdAt;
    }

    return date.toLocaleString();
  }

  getEntityLabel(activity: ActivityLogEntry): string {
    if (activity.metadata?.entityLabel) {
      return String(activity.metadata.entityLabel);
    }

    return `${this.getEntityTypeLabel(activity.entityType)} #${activity.entityId}`;
  }

  getEntityTypeLabel(entityType: ActivityEntityType): string {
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

    return labels[entityType];
  }

  getEntityRoute(activity: ActivityLogEntry): string[] {
    const routes: Record<ActivityEntityType, string> = {
      order: '/orders',
      productionJob: '/production-jobs',
      task: '/tasks',
      request: '/requests',
      item: '/items',
      supplier: '/suppliers',
      purchaseOrder: '/purchase-orders',
      return: '/returns',
      quotation: '/quotations',
      shipment: '/shipments',
      financialRecord: '/financial-records',
    };

    return [routes[activity.entityType]];
  }

  getEntityQueryParams(activity: ActivityLogEntry): { focus: number } {
    return { focus: activity.entityId };
  }

  trackActivity(_index: number, activity: ActivityLogEntry): number {
    return activity.id;
  }
}
