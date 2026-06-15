import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { OrderService } from '../../../core/services/order.service';
import { ProductionJobService } from '../../../core/services/production-job.service';
import { TaskService } from '../../../core/services/task.service';
import { UserService } from '../../../core/services/user.service';
import { Order } from '../../../shared/interfaces/order.interface';
import { ProductionJob } from '../../../shared/interfaces/production-job.interface';
import { Task } from '../../../shared/interfaces/task.interface';
import { User } from '../../../shared/interfaces/user.interface';
import {
  formatDisplayDate,
  formatDisplayDateTime,
} from '../../../shared/utils/display-format.util';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';

@Component({
  selector: 'app-task-print-page',
  imports: [CommonModule, RouterLink],
  templateUrl: './task-print-page.html',
})
export class TaskPrintPage implements OnInit {
  task: Task | null = null;
  orders: Order[] = [];
  productionJobs: ProductionJob[] = [];
  users: User[] = [];
  isLoading = true;
  loadError = '';

  constructor(
    private route: ActivatedRoute,
    private taskService: TaskService,
    private orderService: OrderService,
    private productionJobService: ProductionJobService,
    private userService: UserService,
    private authService: AuthService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    const taskId = Number(this.route.snapshot.paramMap.get('id'));

    if (!Number.isInteger(taskId) || taskId <= 0) {
      this.handleLoadError('This task could not be opened.');
      return;
    }

    forkJoin({
      tasks: this.taskService.getTasks(),
      orders: this.orderService.getOrders(),
      productionJobs: this.productionJobService.getProductionJobs(),
      users: this.userService.getUserLookup(),
    }).subscribe({
      next: ({ tasks, orders, productionJobs, users }) => {
        const matchedTask = tasks.find((item) => item.id === taskId) ?? null;

        if (!matchedTask || !this.canViewTask(matchedTask)) {
          this.handleLoadError('This task is no longer available or you do not have access to it.');
          return;
        }

        this.task = matchedTask;
        this.orders = [...orders];
        this.productionJobs = [...productionJobs];
        this.users = [...users];
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.handleLoadError(getApiErrorMessage(error, 'Failed to load this task summary.'));
      },
    });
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

  getAssignedUserName(userId: number): string {
    return this.users.find((user) => user.id === userId)?.name ?? `User #${userId}`;
  }

  getRelatedOrder(): Order | null {
    if (!this.task?.orderId) {
      return null;
    }

    return this.orders.find((order) => order.id === this.task?.orderId) ?? null;
  }

  getRelatedProductionJob(): ProductionJob | null {
    if (!this.task?.productionJobId) {
      return null;
    }

    return this.productionJobs.find((job) => job.id === this.task?.productionJobId) ?? null;
  }

  getTaskOrderLabel(): string {
    if (!this.task) {
      return '-';
    }

    if (this.task.orderId == null) {
      return 'No related order';
    }

    const productionJob = this.getRelatedProductionJob();

    if (productionJob?.orderId === this.task.orderId) {
      return productionJob.orderNumber;
    }

    return this.getRelatedOrder()?.orderNumber ?? `Order #${this.task.orderId}`;
  }

  getTaskProductionJobLabel(): string {
    if (!this.task?.productionJobId) {
      return 'No production job';
    }

    return this.getRelatedProductionJob()?.jobNumber ?? `Production job #${this.task.productionJobId}`;
  }

  getConnectionSummary(): string {
    if (this.task?.productionJobId != null) {
      return 'Production job and order';
    }

    if (this.task?.orderId != null) {
      return 'Order only';
    }

    return 'No connected order or production job';
  }

  getOrderStatus(): string {
    return this.getRelatedOrder()?.status ?? 'Status unavailable';
  }

  getProductionStatus(): string {
    return this.getRelatedProductionJob()?.status ?? 'No production job';
  }

  getProductionDueDate(): string {
    return this.getRelatedProductionJob()?.dueDate ?? '-';
  }

  getDueDateGuidance(): string {
    if (!this.task?.productionJobId) {
      return 'No production due date applies because this task is not connected to production.';
    }

    return `Production due date is ${formatDisplayDate(this.getProductionDueDate())}.`;
  }

  private canViewTask(task: Task): boolean {
    const currentUser = this.authService.getCurrentUser();

    if (!currentUser) {
      return false;
    }

    if (['Admin', 'Manager'].includes(currentUser.role)) {
      return true;
    }

    return task.assignedUserId === currentUser.id;
  }

  private handleLoadError(message: string): void {
    this.loadError = message;
    this.task = null;
    this.isLoading = false;
    this.cdr.detectChanges();
  }
}
