import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { OrderService } from '../../../core/services/order.service';
import { ProductionJobService } from '../../../core/services/production-job.service';
import { TaskService } from '../../../core/services/task.service';
import { UserService } from '../../../core/services/user.service';
import { ProductionMaterialRequirementSummary } from '../../../shared/interfaces/material-requirement.interface';
import {
  ProductionFinishedItemSummary,
  ProductionJob,
} from '../../../shared/interfaces/production-job.interface';
import { Order } from '../../../shared/interfaces/order.interface';
import { Task } from '../../../shared/interfaces/task.interface';
import { User } from '../../../shared/interfaces/user.interface';
import {
  formatDisplayDate,
  formatDisplayDateTime,
} from '../../../shared/utils/display-format.util';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';
import { formatQuantityWithUnit } from '../../../shared/utils/quantity-format.util';

@Component({
  selector: 'app-production-job-print-page',
  imports: [CommonModule, RouterLink],
  templateUrl: './production-job-print-page.html',
})
export class ProductionJobPrintPage implements OnInit {
  productionJob: ProductionJob | null = null;
  linkedOrder: Order | null = null;
  linkedTasks: Task[] = [];
  materials: ProductionMaterialRequirementSummary[] = [];
  finishedItems: ProductionFinishedItemSummary[] = [];
  users: User[] = [];
  isLoading = true;
  loadError = '';

  constructor(
    private route: ActivatedRoute,
    private productionJobService: ProductionJobService,
    private orderService: OrderService,
    private taskService: TaskService,
    private userService: UserService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    const productionJobId = Number(this.route.snapshot.paramMap.get('id'));

    if (!Number.isInteger(productionJobId) || productionJobId <= 0) {
      this.handleLoadError('This production job could not be opened.');
      return;
    }

    forkJoin({
      productionJobs: this.productionJobService.getProductionJobs(),
      orders: this.orderService.getOrders(),
      tasks: this.taskService.getTasks(),
      users: this.userService.getUserLookup(),
      materials: this.productionJobService.getProductionJobMaterialRequirements(productionJobId),
      finishedItems: this.productionJobService.getProductionJobFinishedItems(productionJobId),
    }).subscribe({
      next: ({ productionJobs, orders, tasks, users, materials, finishedItems }) => {
        const matchedJob = productionJobs.find((job) => job.id === productionJobId) ?? null;

        if (!matchedJob) {
          this.handleLoadError(
            'This production job is no longer available or you do not have access to it.',
          );
          return;
        }

        this.productionJob = matchedJob;
        this.linkedOrder = orders.find((order) => order.id === matchedJob.orderId) ?? null;
        this.linkedTasks = tasks
          .filter((task) => task.productionJobId === matchedJob.id)
          .sort((left, right) => left.id - right.id);
        this.materials = [...materials];
        this.finishedItems = [...finishedItems];
        this.users = [...users];
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.handleLoadError(
          getApiErrorMessage(error, 'Failed to load this production job summary.'),
        );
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

  formatDateTime(value: string | Date | null | undefined): string {
    return formatDisplayDateTime(value);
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
    return this.linkedTasks.filter((task) => task.status === 'Completed').length;
  }

  getIncompleteTaskCount(): number {
    return this.linkedTasks.length - this.getCompletedTaskCount();
  }

  getLatestTaskDueDate(): string | null {
    return this.linkedTasks.reduce<string | null>((latestDueDate, task) => {
      if (!latestDueDate || task.dueDate > latestDueDate) {
        return task.dueDate;
      }

      return latestDueDate;
    }, null);
  }

  isTimelineAligned(): boolean {
    if (!this.productionJob) {
      return true;
    }

    const latestTaskDueDate = this.getLatestTaskDueDate();

    return !latestTaskDueDate || latestTaskDueDate <= this.productionJob.dueDate;
  }

  hasMaterialShortage(): boolean {
    return this.materials.some((material) => !material.isEnoughStock);
  }

  hasDeductedMaterials(): boolean {
    return this.materials.some(
      (material) => material.hasBeenDeducted || (material.deductedQuantity ?? 0) > 0,
    );
  }

  hasAddedFinishedItems(): boolean {
    return this.finishedItems.some(
      (item) => item.hasBeenAdded || (item.quantityAdded ?? 0) > 0,
    );
  }

  getMaterialShortageCount(): number {
    return this.materials.filter((material) => !material.isEnoughStock).length;
  }

  getLowStockMaterialCount(): number {
    return this.materials.filter(
      (material) => material.isEnoughStock && material.stockStatus === 'Low Stock',
    ).length;
  }

  getTotalMissingQuantitySummary(): string {
    const shortageMaterials = this.materials.filter((material) => material.shortageQuantity > 0);

    if (shortageMaterials.length === 0) {
      return '-';
    }

    const units = new Set(shortageMaterials.map((material) => material.materialUnit));

    if (units.size === 1) {
      const totalShortage = shortageMaterials.reduce(
        (total, material) => total + material.shortageQuantity,
        0,
      );

      return this.formatQuantity(totalShortage, shortageMaterials[0].materialUnit);
    }

    return `${shortageMaterials.length} lines`;
  }

  getCompletionReadinessReasons(): string[] {
    const reasons: string[] = [];

    if (this.getIncompleteTaskCount() > 0) {
      reasons.push(`${this.getIncompleteTaskCount()} task(s) are still unfinished.`);
    }

    if (this.productionJob?.status !== 'Completed' && this.hasMaterialShortage()) {
      reasons.push('Some required materials are missing.');
    }

    return reasons;
  }

  isReadyToComplete(): boolean {
    return this.getCompletionReadinessReasons().length === 0;
  }

  getTimelineMessage(): string {
    if (!this.productionJob) {
      return '-';
    }

    const latestTaskDueDate = this.getLatestTaskDueDate();

    if (!latestTaskDueDate) {
      return 'On track: no task due dates are later than the production due date.';
    }

    if (latestTaskDueDate <= this.productionJob.dueDate) {
      return 'On track: task due dates fit within the production due date.';
    }

    return 'Needs review: a task due date is later than the production due date.';
  }

  getMaterialsMessage(): string {
    if (this.materials.length === 0) {
      return "No required materials have been added for this order's products yet.";
    }

    if (this.hasDeductedMaterials()) {
      return 'Materials were already used when this production was completed.';
    }

    if (this.getMaterialShortageCount() > 0) {
      return this.getMaterialShortageCount() === 1
        ? 'Production cannot be completed yet because 1 material is missing.'
        : `Production cannot be completed yet because ${this.getMaterialShortageCount()} materials are missing.`;
    }

    if (this.getLowStockMaterialCount() > 0) {
      return this.getLowStockMaterialCount() === 1
        ? 'All materials are ready, but 1 material is running low.'
        : `All materials are ready, but ${this.getLowStockMaterialCount()} materials are running low.`;
    }

    return 'All materials are ready.';
  }

  getFinishedItemsMessage(): string {
    if (this.finishedItems.length === 0) {
      return 'No finished items are linked to this production job.';
    }

    if (this.hasAddedFinishedItems()) {
      return 'Finished items have already been added to stock.';
    }

    if (this.productionJob?.status === 'Completed') {
      return 'Finished items have not been added to stock yet.';
    }

    return 'Finished items will be added to stock when this production is completed.';
  }

  private handleLoadError(message: string): void {
    this.loadError = message;
    this.productionJob = null;
    this.linkedOrder = null;
    this.linkedTasks = [];
    this.materials = [];
    this.finishedItems = [];
    this.isLoading = false;
    this.cdr.detectChanges();
  }
}
