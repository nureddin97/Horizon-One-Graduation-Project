import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { OrderService } from '../../../core/services/order.service';
import { ProductionJobService } from '../../../core/services/production-job.service';
import { TaskService } from '../../../core/services/task.service';
import { UserService } from '../../../core/services/user.service';
import { ProductionJob } from '../../../shared/interfaces/production-job.interface';
import { Order } from '../../../shared/interfaces/order.interface';
import { Task } from '../../../shared/interfaces/task.interface';
import { User } from '../../../shared/interfaces/user.interface';
import {
  formatDisplayDate,
  formatDisplayDateTime,
  formatDisplayCurrencyMoney,
} from '../../../shared/utils/display-format.util';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';
import { formatQuantityWithUnit } from '../../../shared/utils/quantity-format.util';

@Component({
  selector: 'app-order-print-page',
  imports: [CommonModule, RouterLink],
  templateUrl: './order-print-page.html',
})
export class OrderPrintPage implements OnInit {
  order: Order | null = null;
  productionJob: ProductionJob | null = null;
  relatedTasks: Task[] = [];
  users: User[] = [];
  isLoading = true;
  loadError = '';

  constructor(
    private route: ActivatedRoute,
    private orderService: OrderService,
    private userService: UserService,
    private productionJobService: ProductionJobService,
    private taskService: TaskService,
    private authService: AuthService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    const orderId = Number(this.route.snapshot.paramMap.get('id'));

    if (!Number.isInteger(orderId) || orderId <= 0) {
      this.handleLoadError('This order could not be opened.');
      return;
    }

    const showLinkedWork = this.canShowLinkedWork;

    forkJoin({
      orders: this.orderService.getOrders(),
      users: this.userService.getUserLookup(),
      productionJobs: showLinkedWork
        ? this.productionJobService.getProductionJobs()
        : of<ProductionJob[]>([]),
      tasks: showLinkedWork ? this.taskService.getTasks() : of<Task[]>([]),
    }).subscribe({
      next: ({ orders, users, productionJobs, tasks }) => {
        const matchedOrder = orders.find((item) => item.id === orderId) ?? null;

        if (!matchedOrder || !this.canViewOrder(matchedOrder)) {
          this.handleLoadError('This order is no longer available or you do not have access to it.');
          return;
        }

        this.order = matchedOrder;
        this.users = [...users];
        this.productionJob =
          productionJobs.find((job) => job.orderId === matchedOrder.id) ?? null;
        this.relatedTasks = this.getRelatedTasksForOrder(matchedOrder, tasks, this.productionJob);
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.handleLoadError(getApiErrorMessage(error, 'Failed to load this order summary.'));
      },
    });
  }

  get canShowLinkedWork(): boolean {
    return ['Admin', 'Manager'].includes(this.authService.getCurrentUser()?.role ?? '');
  }

  get generatedAtLabel(): string {
    return formatDisplayDateTime(new Date());
  }

  printRecord(): void {
    window.print();
  }

  formatDate(value: string | null | undefined): string {
    return formatDisplayDate(value);
  }

  formatDateTime(value: string | Date | null | undefined): string {
    return formatDisplayDateTime(value);
  }

  formatMoney(value: number | null | undefined, currency?: string | null): string {
    return formatDisplayCurrencyMoney(value, currency, this.order?.currency ?? 'TRY');
  }

  formatQuantity(value: number | null | undefined, unit: string | null | undefined): string {
    return formatQuantityWithUnit(value, unit);
  }

  getCreatedByUserName(createdByUserId: number): string {
    return this.users.find((user) => user.id === createdByUserId)?.name ?? `User #${createdByUserId}`;
  }

  getAssignedUserName(assignedUserId: number): string {
    return this.getCreatedByUserName(assignedUserId);
  }

  getCompletedTaskCount(): number {
    return this.relatedTasks.filter((task) => task.status === 'Completed').length;
  }

  getIncompleteTaskCount(): number {
    return this.relatedTasks.length - this.getCompletedTaskCount();
  }

  getReadinessReasons(): string[] {
    if (!this.order) {
      return [];
    }

    const reasons: string[] = [];

    if (this.productionJob && this.productionJob.status !== 'Completed') {
      reasons.push('Production is still in progress.');
    }

    if (this.getIncompleteTaskCount() > 0) {
      reasons.push(`${this.getIncompleteTaskCount()} task(s) still need follow-up.`);
    }

    return reasons;
  }

  isReadyToComplete(): boolean {
    return this.getReadinessReasons().length === 0;
  }

  private canViewOrder(order: Order): boolean {
    const currentUser = this.authService.getCurrentUser();

    if (!currentUser) {
      return false;
    }

    if (currentUser?.role === 'Sales') {
      return order.createdByUserId === currentUser.id;
    }

    return true;
  }

  private getRelatedTasksForOrder(
    order: Order,
    tasks: Task[],
    productionJob: ProductionJob | null,
  ): Task[] {
    const relatedTasks = new Map<number, Task>();

    for (const task of tasks) {
      const isDirectlyLinked = task.orderId === order.id;
      const isLinkedThroughProduction =
        productionJob != null && task.productionJobId === productionJob.id;

      if (isDirectlyLinked || isLinkedThroughProduction) {
        relatedTasks.set(task.id, task);
      }
    }

    return Array.from(relatedTasks.values()).sort((left, right) => left.id - right.id);
  }

  private handleLoadError(message: string): void {
    this.loadError = message;
    this.order = null;
    this.productionJob = null;
    this.relatedTasks = [];
    this.isLoading = false;
    this.cdr.detectChanges();
  }
}
