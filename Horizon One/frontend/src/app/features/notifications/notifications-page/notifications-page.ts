import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AppNotification } from '../../../shared/interfaces/notification.interface';
import { NotificationService } from '../../../core/services/notification.service';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';

@Component({
  selector: 'app-notifications-page',
  imports: [CommonModule, FormsModule],
  templateUrl: './notifications-page.html',
  styleUrl: './notifications-page.scss',
})
export class NotificationsPage implements OnInit {
  notifications: AppNotification[] = [];
  selectedReadStatus = 'All';
  selectedPeriod = 'All';
  isLoading = true;
  loadError = '';
  actionError = '';
  isMarkingAllRead = false;
  updatingNotificationId: number | null = null;

  constructor(
    private notificationService: NotificationService,
    private router: Router,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.loadNotifications();
  }

  get unreadCount(): number {
    return this.notifications.filter((notification) => !notification.isRead).length;
  }

  get filteredNotifications(): AppNotification[] {
    return this.notifications.filter(
      (notification) =>
        this.matchesReadStatusFilter(notification) && this.matchesPeriodFilter(notification),
    );
  }

  loadNotifications(): void {
    this.isLoading = true;
    this.loadError = '';
    this.actionError = '';

    this.notificationService.getNotifications().subscribe({
      next: (notifications) => {
        this.notifications = [...notifications];
        this.isLoading = false;
        this.notificationService.refreshUnreadCount();
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.loadError = getApiErrorMessage(error, 'Failed to load notifications.');
        this.isLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  markAsRead(notification: AppNotification): void {
    if (notification.isRead) {
      return;
    }

    this.actionError = '';
    this.updatingNotificationId = notification.id;

    this.notificationService.markAsRead(notification.id).subscribe({
      next: (updatedNotification) => {
        this.notifications = this.notifications.map((item) =>
          item.id === updatedNotification.id ? updatedNotification : item,
        );
        this.updatingNotificationId = null;
        this.notificationService.refreshUnreadCount();
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.actionError = getApiErrorMessage(error, 'Could not update this notification.');
        this.updatingNotificationId = null;
        this.cdr.detectChanges();
      },
    });
  }

  markAsUnread(notification: AppNotification): void {
    if (!notification.isRead) {
      return;
    }

    this.actionError = '';
    this.updatingNotificationId = notification.id;

    this.notificationService.markAsUnread(notification.id).subscribe({
      next: (updatedNotification) => {
        this.notifications = this.notifications.map((item) =>
          item.id === updatedNotification.id ? updatedNotification : item,
        );
        this.updatingNotificationId = null;
        this.notificationService.refreshUnreadCount();
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.actionError = getApiErrorMessage(error, 'Could not update this notification.');
        this.updatingNotificationId = null;
        this.cdr.detectChanges();
      },
    });
  }

  markAllAsRead(): void {
    if (this.unreadCount === 0) {
      return;
    }

    this.actionError = '';
    this.isMarkingAllRead = true;

    this.notificationService.markAllAsRead().subscribe({
      next: () => {
        this.notifications = this.notifications.map((notification) => ({
          ...notification,
          isRead: true,
        }));
        this.isMarkingAllRead = false;
        this.notificationService.refreshUnreadCount();
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.actionError = getApiErrorMessage(error, 'Could not mark notifications as read.');
        this.isMarkingAllRead = false;
        this.cdr.detectChanges();
      },
    });
  }

  getNotificationDate(notification: AppNotification): string {
    const date = new Date(notification.createdAt);

    if (Number.isNaN(date.getTime())) {
      return notification.createdAt;
    }

    return date.toLocaleString();
  }

  getRelatedLabel(notification: AppNotification): string {
    if (!notification.relatedEntityType || notification.relatedEntityId == null) {
      return '';
    }

    if (notification.relatedEntityType === 'task') {
      return `Task #${notification.relatedEntityId}`;
    }

    if (notification.relatedEntityType === 'order') {
      return `Order #${notification.relatedEntityId}`;
    }

    if (notification.relatedEntityType === 'productionJob') {
      return `Production job #${notification.relatedEntityId}`;
    }

    if (notification.relatedEntityType === 'request') {
      return `Request #${notification.relatedEntityId}`;
    }

    if (notification.relatedEntityType === 'item') {
      return `Item #${notification.relatedEntityId}`;
    }

    if (notification.relatedEntityType === 'supplier') {
      return `Supplier #${notification.relatedEntityId}`;
    }

    if (notification.relatedEntityType === 'purchaseOrder') {
      return `Purchase order #${notification.relatedEntityId}`;
    }

    return '';
  }

  hasRelatedPage(notification: AppNotification): boolean {
    return ['task', 'order', 'productionJob', 'request', 'item', 'supplier', 'purchaseOrder'].includes(
      notification.relatedEntityType ?? '',
    );
  }

  openRelatedItem(notification: AppNotification): void {
    if (!this.hasRelatedPage(notification) || notification.relatedEntityId == null) {
      return;
    }

    const queryParams = { focus: notification.relatedEntityId };

    if (notification.relatedEntityType === 'task') {
      this.router.navigate(['/tasks'], { queryParams });
      return;
    }

    if (notification.relatedEntityType === 'order') {
      this.router.navigate(['/orders'], { queryParams });
      return;
    }

    if (notification.relatedEntityType === 'productionJob') {
      this.router.navigate(['/production-jobs'], { queryParams });
      return;
    }

    if (notification.relatedEntityType === 'request') {
      this.router.navigate(['/requests'], { queryParams });
      return;
    }

    if (notification.relatedEntityType === 'item') {
      this.router.navigate(['/items'], { queryParams });
      return;
    }

    if (notification.relatedEntityType === 'supplier') {
      this.router.navigate(['/suppliers'], { queryParams });
      return;
    }

    if (notification.relatedEntityType === 'purchaseOrder') {
      this.router.navigate(['/purchase-orders'], { queryParams });
    }
  }

  private matchesReadStatusFilter(notification: AppNotification): boolean {
    if (this.selectedReadStatus === 'Unread') {
      return !notification.isRead;
    }

    if (this.selectedReadStatus === 'Read') {
      return notification.isRead;
    }

    return true;
  }

  private matchesPeriodFilter(notification: AppNotification): boolean {
    if (this.selectedPeriod === 'All') {
      return true;
    }

    const createdDate = new Date(notification.createdAt);

    if (Number.isNaN(createdDate.getTime())) {
      return true;
    }

    const now = new Date();
    const periodStart = new Date(now);

    if (this.selectedPeriod === '7') {
      periodStart.setDate(now.getDate() - 7);
    } else if (this.selectedPeriod === '30') {
      periodStart.setDate(now.getDate() - 30);
    } else if (this.selectedPeriod === '180') {
      periodStart.setMonth(now.getMonth() - 6);
    }

    return createdDate >= periodStart;
  }
}
