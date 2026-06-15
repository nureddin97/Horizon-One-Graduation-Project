import { ChangeDetectorRef, Component, HostListener, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { ExportService } from '../../../core/services/export.service';
import {
  CreateProductionJobPayload,
  ProductionConnectionMode,
  ProductionFinishedItemSummary,
  ProductionJob,
  ProductionOutputLine,
  ProductionOrderAllocation,
  ProductionRelatedOrder,
} from '../../../shared/interfaces/production-job.interface';
import { User } from '../../../shared/interfaces/user.interface';
import { Order } from '../../../shared/interfaces/order.interface';
import { Item } from '../../../shared/interfaces/item.interface';
import { ProductionJobService } from '../../../core/services/production-job.service';
import { UserService } from '../../../core/services/user.service';
import { OrderService } from '../../../core/services/order.service';
import { TaskService } from '../../../core/services/task.service';
import { ItemService } from '../../../core/services/item.service';
import { AuthService } from '../../../core/services/auth.service';
import { StockLocationService } from '../../../core/services/stock-location.service';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';
import { Task } from '../../../shared/interfaces/task.interface';
import { ActivityLogService } from '../../../core/services/activity-log.service';
import { ActivityLogEntry } from '../../../shared/interfaces/activity-log.interface';
import { ActivityList } from '../../../shared/components/activity-list/activity-list';
import { CollaborationPanel } from '../../../shared/components/collaboration-panel/collaboration-panel';
import { ScrollIntoViewOnOpenDirective } from '../../../shared/directives/scroll-into-view-on-open.directive';
import { ProductionMaterialRequirementSummary } from '../../../shared/interfaces/material-requirement.interface';
import { RequestService } from '../../../core/services/request.service';
import { AppRequest } from '../../../shared/interfaces/request.interface';
import { StockLocation } from '../../../shared/interfaces/stock-location.interface';
import { formatDisplayDate } from '../../../shared/utils/display-format.util';
import { formatQuantityWithUnit } from '../../../shared/utils/quantity-format.util';
import { UNSAVED_CHANGES_MESSAGE } from '../../../core/guards/unsaved-changes.guard';
import {
  getQuantityInputMode,
  getQuantityStep,
  getQuantityUnitError,
  isValidQuantityForUnit,
  normalizeQuantityForUnit,
} from '../../../shared/utils/quantity-input.util';

interface OrderRemainingProductionLine {
  order: Order;
  productId: number;
  productName: string;
  sku: string;
  unit: string;
  orderedQuantity: number;
  assignedQuantity: number;
  currentAllocation: number;
  remainingQuantity: number;
}

@Component({
  selector: 'app-production-jobs-page',
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    ActivityList,
    CollaborationPanel,
    ScrollIntoViewOnOpenDirective,
  ],
  templateUrl: './production-jobs-page.html',
  styleUrl: './production-jobs-page.scss',
})
export class ProductionJobsPage implements OnInit {
  searchTerm = '';
  selectedStatus = 'All';
  selectedLocationId: number | 'All' = 'All';
  selectedSort:
    | 'oldest'
    | 'newest'
    | 'job-asc'
    | 'job-desc'
    | 'status'
    | 'due-asc'
    | 'due-desc' = 'oldest';
  productionJobs: ProductionJob[] = [];
  users: User[] = [];
  orders: Order[] = [];
  products: Item[] = [];
  stockLocations: StockLocation[] = [];
  tasksByProductionJobId = new Map<number, Task[]>();
  currentUser: User | null = null;

  showAddForm = false;
  formError = '';
  deleteError = '';
  isSaving = false;
  editingJobId: number | null = null;
  editFormError = '';
  isUpdating = false;
  expandedProductionJobId: number | null = null;
  focusedProductionJobId: number | null = null;
  focusNotice = '';
  activityByProductionJobId = new Map<number, ActivityLogEntry[]>();
  loadingActivityProductionJobIds = new Set<number>();
  requestsByProductionJobId = new Map<number, AppRequest[]>();
  loadingRequestProductionJobIds = new Set<number>();
  materialsByProductionJobId = new Map<number, ProductionMaterialRequirementSummary[]>();
  loadingMaterialProductionJobIds = new Set<number>();
  materialErrorsByProductionJobId = new Map<number, string>();
  finishedItemsByProductionJobId = new Map<number, ProductionFinishedItemSummary[]>();
  loadingFinishedItemProductionJobIds = new Set<number>();
  finishedItemErrorsByProductionJobId = new Map<number, string>();
  blockedReopenProductionJobId: number | null = null;
  requestFormProductionJobId: number | null = null;
  requestMessage = '';
  requestError = '';
  requestSuccess = '';
  isSendingRequest = false;
  isExporting = false;
  outputLines: ProductionOutputLine[] = [];
  editOutputLines: ProductionOutputLine[] = [];
  connectionMode: ProductionConnectionMode = 'Internal';
  editConnectionMode: ProductionConnectionMode = 'Internal';
  selectedOrderIds: number[] = [];
  editSelectedOrderIds: number[] = [];
  orderSearch = '';
  editOrderSearch = '';
  outputProductId: number | null = null;
  outputQuantity = 1;
  outputLocationId: number | null = null;
  editOutputProductId: number | null = null;
  editOutputQuantity = 1;
  editOutputLocationId: number | null = null;
  completingJob: ProductionJob | null = null;
  completionNote = '';
  completionProofName = '';
  completionError = '';
  isCompleting = false;
  cancellingJob: ProductionJob | null = null;
  cancellationReason = '';
  cancellationError = '';
  isCancellingProduction = false;
  deletingProductionJob: ProductionJob | null = null;
  deleteProductionJobError = '';
  deletingProductionJobId: number | null = null;

  isLoading = true;
  loadError = '';

  productionJobForm!: FormGroup;
  editProductionJobForm!: FormGroup;

  constructor(
    private productionJobService: ProductionJobService,
    private userService: UserService,
    private orderService: OrderService,
    private taskService: TaskService,
    private itemService: ItemService,
    private authService: AuthService,
    private stockLocationService: StockLocationService,
    private requestService: RequestService,
    private activityLogService: ActivityLogService,
    private route: ActivatedRoute,
    private router: Router,
    private exportService: ExportService,
    private cdr: ChangeDetectorRef,
    private fb: FormBuilder,
  ) {
    this.productionJobForm = this.fb.group({
      orderId: [null],
      startDate: [this.getTodayDate(), [Validators.required]],
      dueDate: ['', [Validators.required]],
      materialSourceLocationId: [null],
      outputLocationId: [null],
      notes: [''],
    });

    this.editProductionJobForm = this.fb.group({
      startDate: ['', [Validators.required]],
      dueDate: ['', [Validators.required]],
      materialSourceLocationId: [null],
      outputLocationId: [null],
      notes: [''],
    });
  }

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();
    this.route.queryParamMap.subscribe((params) => {
      const focusId = Number(params.get('focus'));
      this.focusedProductionJobId = Number.isInteger(focusId) && focusId > 0 ? focusId : null;

      if (this.focusedProductionJobId !== null) {
        this.searchTerm = '';
        this.selectedStatus = 'All';
        this.expandedProductionJobId = this.focusedProductionJobId;
        this.focusNotice = '';
      }

      this.cdr.detectChanges();
    });
    this.loadPageData();

    this.productionJobForm.get('materialSourceLocationId')?.valueChanges.subscribe(() => {
      this.syncOutputLineLocations(false);
    });
    this.editProductionJobForm.get('materialSourceLocationId')?.valueChanges.subscribe(() => {
      this.syncOutputLineLocations(true);
    });
  }

  @HostListener('window:beforeunload', ['$event'])
  warnBeforeUnload(event: BeforeUnloadEvent): void {
    if (!this.hasUnsavedChanges()) {
      return;
    }

    event.preventDefault();
    event.returnValue = UNSAVED_CHANGES_MESSAGE;
  }

  hasUnsavedChanges(): boolean {
    return (
      this.showAddForm &&
      !this.isSaving &&
      (this.productionJobForm.dirty || this.outputLines.length > 0)
    );
  }

  getTodayDate(): string {
    return new Date().toISOString().split('T')[0];
  }

  get canCreateProductionJobs(): boolean {
    return (
      this.authService.canEditModule('productionJobs') &&
      ['Admin', 'Manager'].includes(this.currentUser?.role ?? '')
    );
  }

  get canProcessProductionJobs(): boolean {
    return (
      this.authService.canEditModule('productionJobs') &&
      ['Admin', 'Manager', 'Worker'].includes(this.currentUser?.role ?? '')
    );
  }

  get editingJob(): ProductionJob | null {
    if (this.editingJobId === null) {
      return null;
    }

    return this.productionJobs.find((job) => job.id === this.editingJobId) ?? null;
  }

  get availableOrders(): Order[] {
    const selectedIds = new Set(this.selectedOrderIds);

    return this.orders.filter(
      (order) =>
        (selectedIds.has(order.id) || this.canCreateJobForOrder(order)) &&
        this.getOrderRemainingLines(order, false).some((line) => line.remainingQuantity > 0),
    );
  }

  private canCreateJobForOrder(order: Order): boolean {
    return !['Completed', 'Cancelled'].includes(order.status);
  }

  getJobRelatedOrders(job: ProductionJob): ProductionRelatedOrder[] {
    if (job.relatedOrders?.length) {
      return job.relatedOrders;
    }

    return job.orderId
      ? [
          {
            orderId: job.orderId,
            orderNumber: job.orderNumber,
            customerName: job.customerName,
          },
        ]
      : [];
  }

  getJobRelatedOrderIds(job: ProductionJob): number[] {
    return this.getJobRelatedOrders(job).map((order) => order.orderId);
  }

  setConnectionMode(mode: ProductionConnectionMode, editMode = false): void {
    if (editMode) {
      this.editFormError = 'Production mode cannot be changed after the job is created.';
      return;
    }

    this.connectionMode = mode;
    this.outputLines = [];
    this.selectedOrderIds = mode === 'Internal' ? [] : this.selectedOrderIds;
    this.productionJobForm.patchValue({ orderId: null });
    this.productionJobForm.markAsDirty();
  }

  getAvailableOrderOptions(editMode = false): Order[] {
    const term = (editMode ? this.editOrderSearch : this.orderSearch).toLowerCase().trim();
    const selectedIds = new Set(editMode ? this.editSelectedOrderIds : this.selectedOrderIds);
    const excludeJobId = editMode ? this.editingJobId ?? undefined : undefined;

    return this.orders
      .filter((order) => selectedIds.has(order.id) || this.canCreateJobForOrder(order))
      .filter((order) => this.getOrderRemainingLines(order, editMode, excludeJobId).some((line) => line.remainingQuantity > 0))
      .filter(
        (order) =>
          !term ||
          order.orderNumber.toLowerCase().includes(term) ||
          order.customerName.toLowerCase().includes(term),
      )
      .slice(0, 10);
  }

  getSelectedOrders(editMode = false): Order[] {
    const selectedIds = editMode ? this.editSelectedOrderIds : this.selectedOrderIds;

    return selectedIds
      .map((orderId) => this.orders.find((order) => order.id === orderId))
      .filter((order): order is Order => order !== undefined);
  }

  addSelectedOrder(order: Order, editMode = false): void {
    const selectedIds = editMode ? this.editSelectedOrderIds : this.selectedOrderIds;

    if (selectedIds.includes(order.id)) {
      return;
    }

    const nextOrders = [...this.getSelectedOrders(editMode), order];
    if (this.hasMixedOrderLocations(nextOrders)) {
      const message = 'Selected orders use different locations. Create separate production jobs for each location.';
      if (editMode) {
        this.editFormError = message;
      } else {
        this.formError = message;
      }
      this.cdr.detectChanges();
      return;
    }

    selectedIds.push(order.id);

    if (editMode) {
      this.editOrderSearch = '';
      this.editProductionJobForm.markAsDirty();
      this.syncProductionLocationToLockedOrders(true);
    } else {
      this.orderSearch = '';
      this.productionJobForm.patchValue({ orderId: this.selectedOrderIds[0] ?? null });
      this.productionJobForm.markAsDirty();
      this.syncProductionLocationToLockedOrders(false);
    }
  }

  removeSelectedOrder(orderId: number, editMode = false): void {
    if (editMode) {
      this.editSelectedOrderIds = this.editSelectedOrderIds.filter((id) => id !== orderId);
      this.editOutputLines = this.removeAllocationsForOrder(this.editOutputLines, orderId);
      this.syncProductionLocationToLockedOrders(true);
      this.editProductionJobForm.markAsDirty();
      return;
    }

    this.selectedOrderIds = this.selectedOrderIds.filter((id) => id !== orderId);
    this.outputLines = this.removeAllocationsForOrder(this.outputLines, orderId);
    this.productionJobForm.patchValue({ orderId: this.selectedOrderIds[0] ?? null });
    this.syncProductionLocationToLockedOrders(false);
    this.productionJobForm.markAsDirty();
  }

  private removeAllocationsForOrder(lines: ProductionOutputLine[], orderId: number): ProductionOutputLine[] {
    return lines
      .map((line) => {
        const allocations = (line.allocations ?? []).filter((allocation) => allocation.orderId !== orderId);
        const quantity = allocations.reduce((sum, allocation) => sum + allocation.quantity, 0);

        return { ...line, allocations, quantity };
      })
      .filter((line) => (line.allocations?.length ?? 0) > 0 || line.quantity > 0);
  }

  getAssignedQuantity(orderId: number, productId: number, excludeProductionJobId?: number | null): number {
    return this.productionJobs
      .filter((job) => job.id !== excludeProductionJobId && job.status !== 'Cancelled')
      .reduce((sum, job) => {
        const outputLines = this.getOutputLinesForJob(job).filter((line) => line.itemId === productId);
        let assigned = 0;

        for (const line of outputLines) {
          const allocations = line.allocations ?? [];

          if (allocations.length > 0) {
            assigned += allocations
              .filter((allocation) => allocation.orderId === orderId)
              .reduce((lineSum, allocation) => lineSum + allocation.quantity, 0);
          } else if (job.orderId === orderId || this.getJobRelatedOrderIds(job).includes(orderId)) {
            assigned += line.quantity;
          }
        }

        return sum + assigned;
      }, 0);
  }

  getOrderRemainingLines(
    order: Order,
    editMode = false,
    excludeProductionJobId?: number | null,
  ): OrderRemainingProductionLine[] {
    const currentLines = editMode ? this.editOutputLines : this.outputLines;

    return order.items.map((item) => {
      const alreadyAssigned = this.getAssignedQuantity(order.id, item.productId, excludeProductionJobId);
      const currentAllocation = currentLines
        .filter((line) => line.itemId === item.productId)
        .flatMap((line) => line.allocations ?? [])
        .filter((allocation) => allocation.orderId === order.id)
        .reduce((sum, allocation) => sum + allocation.quantity, 0);
      const remainingQuantity = Math.max(item.quantity - alreadyAssigned - currentAllocation, 0);

      return {
        order,
        productId: item.productId,
        productName: item.productName,
        sku: item.sku,
        unit: item.productUnit,
        orderedQuantity: item.quantity,
        assignedQuantity: alreadyAssigned,
        currentAllocation,
        remainingQuantity,
      };
    });
  }

  getSelectedOrderRemainingLines(editMode = false) {
    const selectedOrders = this.getSelectedOrders(editMode);
    const excludeJobId = editMode ? this.editingJobId : null;

    return selectedOrders.flatMap((order) => this.getOrderRemainingLines(order, editMode, excludeJobId));
  }

  addOrderAllocatedOutput(
    line: OrderRemainingProductionLine,
    rawQuantity: unknown,
    editMode = false,
  ): void {
    const quantity = Number(rawQuantity);

    if (quantity <= 0 || quantity > line.remainingQuantity || !isValidQuantityForUnit(quantity, line.unit)) {
      this.setOutputLineError(
        quantity > line.remainingQuantity
          ? `Quantity cannot exceed the remaining amount for ${line.order.orderNumber}.`
          : getQuantityUnitError(line.unit),
        editMode,
      );
      return;
    }

    const normalizedQuantity = normalizeQuantityForUnit(quantity, line.unit);
    const targetLines = editMode ? this.editOutputLines : this.outputLines;
    const locationId = this.getProductionLocationId(editMode);
    const existing = targetLines.find(
      (item) => item.itemId === line.productId && (item.outputLocationId ?? null) === (locationId ?? null),
    );
    const allocation: ProductionOrderAllocation = {
      orderId: line.order.id,
      orderNumber: line.order.orderNumber,
      quantity: normalizedQuantity,
    };

    if (existing) {
      const existingAllocation = existing.allocations?.find((item) => item.orderId === line.order.id);
      existing.quantity = normalizeQuantityForUnit(existing.quantity + normalizedQuantity, line.unit);
      existing.allocations = existing.allocations ?? [];

      if (existingAllocation) {
        existingAllocation.quantity = normalizeQuantityForUnit(
          existingAllocation.quantity + normalizedQuantity,
          line.unit,
        );
      } else {
        existing.allocations.push(allocation);
      }
    } else {
      targetLines.push({
        itemId: line.productId,
        itemName: line.productName,
        sku: line.sku,
        unit: line.unit,
        quantity: normalizedQuantity,
        outputLocationId: locationId,
        outputLocationName: this.getLocationName(locationId),
        allocations: [allocation],
      });
    }

    this.setOutputLineError('', editMode);
    if (editMode) {
      this.editProductionJobForm.markAsDirty();
    } else {
      this.productionJobForm.markAsDirty();
    }
  }

  getLocationName(locationId: number | null | undefined): string {
    if (locationId == null) {
      return this.stockLocations.find((location) => location.isDefault)?.name ?? 'Default location';
    }

    return this.stockLocations.find((location) => location.id === locationId)?.name ?? 'Selected location';
  }

  getProductionLocationId(editMode = false): number | null {
    const form = editMode ? this.editProductionJobForm : this.productionJobForm;
    return Number(form.get('materialSourceLocationId')?.value) || this.getDefaultLocationId();
  }

  getProductionLocationName(job?: ProductionJob): string {
    if (job) {
      return (
        job.materialSourceLocationName ||
        job.outputLocationName ||
        this.getLocationName(job.materialSourceLocationId ?? job.outputLocationId)
      );
    }

    return this.getLocationName(this.getProductionLocationId(false));
  }

  getProductionLocationLockMessage(editMode = false): string {
    return this.isProductionLocationLocked(editMode)
      ? 'Location is locked to the selected order location.'
      : 'This is where materials are used and finished items are added to stock.';
  }

  isProductionLocationLocked(editMode = false): boolean {
    return this.getLockedProductionLocationId(editMode) !== null;
  }

  private getLockedProductionLocationId(editMode = false): number | null {
    const selectedOrders = this.getSelectedOrders(editMode);
    if (selectedOrders.length === 0) {
      return null;
    }

    const locationIds = Array.from(
      new Set(
        selectedOrders
          .map((order) => order.fulfillmentLocationId ?? null)
          .filter((locationId): locationId is number => locationId != null && locationId > 0),
      ),
    );

    return locationIds.length === 1 ? locationIds[0] : null;
  }

  private hasMixedOrderLocations(orders: Order[]): boolean {
    const locationIds = Array.from(
      new Set(
        orders
          .map((order) => order.fulfillmentLocationId ?? null)
          .filter((locationId): locationId is number => locationId != null && locationId > 0),
      ),
    );

    return locationIds.length > 1;
  }

  private syncProductionLocationToLockedOrders(editMode = false): void {
    const lockedLocationId = this.getLockedProductionLocationId(editMode);

    if (lockedLocationId == null) {
      return;
    }

    const form = editMode ? this.editProductionJobForm : this.productionJobForm;
    form.patchValue(
      {
        materialSourceLocationId: lockedLocationId,
        outputLocationId: lockedLocationId,
      },
      { emitEvent: false },
    );

    if (editMode) {
      this.editOutputLocationId = lockedLocationId;
    } else {
      this.outputLocationId = lockedLocationId;
    }

    this.syncOutputLineLocations(editMode);
  }

  private syncOutputLineLocations(editMode = false): void {
    const locationId = this.getProductionLocationId(editMode);
    const locationName = this.getLocationName(locationId);
    const lines = editMode ? this.editOutputLines : this.outputLines;

    lines.forEach((line) => {
      line.outputLocationId = locationId;
      line.outputLocationName = locationName;
    });
  }

  getProduct(productId: number | null | undefined): Item | undefined {
    if (productId == null) {
      return undefined;
    }

    return this.products.find((product) => product.id === Number(productId));
  }

  getOutputQuantityStep(productId: number | null): string {
    return getQuantityStep(this.getProduct(productId)?.unit ?? null);
  }

  getOutputQuantityInputMode(productId: number | null): 'numeric' | 'decimal' {
    return getQuantityInputMode(this.getProduct(productId)?.unit ?? null);
  }

  getQuantityStep(unit: string | null | undefined): string {
    return getQuantityStep(unit ?? null);
  }

  getQuantityInputMode(unit: string | null | undefined): 'numeric' | 'decimal' {
    return getQuantityInputMode(unit ?? null);
  }

  getOutputLinesForJob(job: ProductionJob): ProductionOutputLine[] {
    return job.outputLines ?? [];
  }

  getProducedItemsLabel(job: ProductionJob): string {
    const outputLines = this.getOutputLinesForJob(job);

    if (outputLines.length === 0) {
      return 'No produced items added';
    }

    return outputLines
      .map((line) => `${line.itemName}: ${this.formatQuantity(line.quantity, line.unit)}`)
      .join(' | ');
  }

  getProductionModeLabel(job: ProductionJob): string {
    const hasOrders = this.getJobRelatedOrderIds(job).length > 0;
    return (job.connectionMode ?? (hasOrders ? 'Orders' : 'Internal')) === 'Orders'
      ? 'Production for orders'
      : 'Internal production';
  }

  getRelatedOrdersLabel(job: ProductionJob): string {
    const relatedOrders = this.getJobRelatedOrders(job);

    if (relatedOrders.length === 0) {
      return 'No connected order';
    }

    return relatedOrders
      .map((order) => `${order.orderNumber}${order.customerName ? ` - ${order.customerName}` : ''}`)
      .join(' | ');
  }

  getOrderOptionDescription(order: Order, editMode = false): string {
    const excludeJobId = editMode ? this.editingJobId : null;
    const remainingLines = this.getOrderRemainingLines(order, editMode, excludeJobId).filter(
      (line) => line.remainingQuantity > 0,
    );

    if (remainingLines.length === 0) {
      return 'No remaining items';
    }

    return remainingLines
      .map((line) => `${line.productName}: ${this.formatQuantity(line.remainingQuantity, line.unit)}`)
      .join(' | ');
  }

  getAllocationLabel(line: ProductionOutputLine): string {
    const allocations = line.allocations ?? [];

    if (allocations.length === 0) {
      return 'Internal production';
    }

    return allocations
      .map((allocation) => {
        const orderNumber = allocation.orderNumber || this.getOrderNumber(allocation.orderId);
        return `${orderNumber}: ${this.formatQuantity(allocation.quantity, line.unit)}`;
      })
      .join(' | ');
  }

  onOrderSelectionChange(): void {
    const orderId = Number(this.productionJobForm.get('orderId')?.value);
    const order = this.availableOrders.find((item) => item.id === orderId);

    if (!order) {
      return;
    }

    this.outputLines = order.items.map((item) => ({
      itemId: item.productId,
      itemName: item.productName,
      sku: item.sku,
      unit: item.productUnit,
      quantity: item.quantity,
      outputLocationId: this.getProductionLocationId(false),
      outputLocationName: this.getLocationName(this.getProductionLocationId(false)),
    }));
    this.productionJobForm.markAsDirty();
  }

  addOutputLine(editMode = false): void {
    if ((editMode ? this.editConnectionMode : this.connectionMode) === 'Orders') {
      this.setOutputLineError('Choose quantities from selected orders.', editMode);
      return;
    }

    const productId = Number(editMode ? this.editOutputProductId : this.outputProductId);
    const rawQuantity = Number(editMode ? this.editOutputQuantity : this.outputQuantity);
    const product = this.getProduct(productId);
    const locationId = this.getProductionLocationId(editMode);

    if (!product) {
      this.setOutputLineError('Choose a product to produce.', editMode);
      return;
    }

    if (rawQuantity <= 0 || !isValidQuantityForUnit(rawQuantity, product.unit)) {
      this.setOutputLineError(getQuantityUnitError(product.unit), editMode);
      return;
    }

    const quantity = normalizeQuantityForUnit(rawQuantity, product.unit);
    const targetLines = editMode ? this.editOutputLines : this.outputLines;
    const existing = targetLines.find(
      (line) => line.itemId === product.id && (line.outputLocationId ?? null) === (locationId ?? null),
    );

    if (existing) {
      existing.quantity = normalizeQuantityForUnit(existing.quantity + quantity, product.unit);
    } else {
      targetLines.push({
        itemId: product.id,
        itemName: product.name,
        sku: product.sku,
        unit: product.unit,
        quantity,
        outputLocationId: locationId,
        outputLocationName: this.getLocationName(locationId),
      });
    }

    if (editMode) {
      this.editOutputProductId = null;
      this.editOutputQuantity = 1;
      this.editOutputLocationId = this.getProductionLocationId(true);
      this.editProductionJobForm.markAsDirty();
      this.editFormError = '';
    } else {
      this.outputProductId = null;
      this.outputQuantity = 1;
      this.outputLocationId = this.getProductionLocationId(false);
      this.productionJobForm.markAsDirty();
      this.formError = '';
    }
  }

  removeOutputLine(index: number, editMode = false): void {
    if (editMode) {
      this.editOutputLines.splice(index, 1);
      this.editProductionJobForm.markAsDirty();
      return;
    }

    this.outputLines.splice(index, 1);
    this.productionJobForm.markAsDirty();
  }

  private setOutputLineError(message: string, editMode: boolean): void {
    if (editMode) {
      this.editFormError = message;
      return;
    }

    this.formError = message;
  }

  loadPageData(): void {
    this.isLoading = true;
    this.loadError = '';
    this.deleteError = '';

    forkJoin({
      productionJobs: this.productionJobService.getProductionJobs(),
      users: this.userService.getUserLookup(),
      orders: this.orderService.getOrders().pipe(catchError(() => of([]))),
      products: this.itemService.getItems('Product'),
      tasks: this.taskService.getTasks().pipe(catchError(() => of([]))),
      stockLocations: this.stockLocationService.getLocationLookup(),
    }).subscribe({
      next: ({ productionJobs, users, orders, products, tasks, stockLocations }) => {
        this.productionJobs = [...productionJobs];
        this.users = [...users];
        this.orders = [...orders];
        this.products = [...products];
        this.stockLocations = stockLocations.filter((location) => location.status === 'Active');
        this.tasksByProductionJobId = this.buildTasksByProductionJobId(tasks);
        this.updateFocusedProductionJobState();
        this.isLoading = false;
        if (this.expandedProductionJobId !== null) {
          this.loadProductionJobActivity(this.expandedProductionJobId);
          this.loadProductionJobRequests(this.expandedProductionJobId);
          this.loadProductionJobMaterials(this.expandedProductionJobId);
          this.loadProductionJobFinishedItems(this.expandedProductionJobId);
        }
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.loadError = getApiErrorMessage(error, 'Failed to load production jobs page.');
        this.isLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  buildTasksByProductionJobId(tasks: Task[]): Map<number, Task[]> {
    const tasksByProductionJobId = new Map<number, Task[]>();

    for (const task of tasks) {
      if (task.productionJobId == null) {
        continue;
      }

      const linkedTasks = tasksByProductionJobId.get(task.productionJobId) ?? [];
      linkedTasks.push(task);
      tasksByProductionJobId.set(task.productionJobId, linkedTasks);
    }

    return tasksByProductionJobId;
  }

  getLinkedTasks(productionJobId: number): Task[] {
    return this.tasksByProductionJobId.get(productionJobId) ?? [];
  }

  getCompletedLinkedTaskCount(productionJobId: number): number {
    return this.getLinkedTasks(productionJobId).filter((task) => task.status === 'Completed')
      .length;
  }

  getIncompleteLinkedTaskCount(productionJobId: number): number {
    return (
      this.getLinkedTasks(productionJobId).length -
      this.getCompletedLinkedTaskCount(productionJobId)
    );
  }

  getProductionCompletionReadinessReasons(job: ProductionJob): string[] {
    const reasons: string[] = [];
    const incompleteTaskCount = this.getIncompleteLinkedTaskCount(job.id);

    if (incompleteTaskCount > 0) {
      reasons.push(`This production job needs ${incompleteTaskCount} task(s) finished first.`);
    }

    if (this.getOutputLinesForJob(job).length === 0) {
      reasons.push('No produced items added yet.');
    }

    if (!job.materialSourceLocationId) {
      reasons.push('Missing material source location.');
    }

    if (this.getOutputLinesForJob(job).some((line) => !line.outputLocationId) && !job.outputLocationId) {
      reasons.push('Missing output location.');
    }

    if (job.status !== 'Completed' && this.hasMaterialShortage(job.id)) {
      reasons.push('Some required materials are missing.');
    }

    return reasons;
  }

  isProductionJobReadyForCompletion(job: ProductionJob): boolean {
    return this.getProductionCompletionReadinessReasons(job).length === 0;
  }

  getLatestLinkedTaskDueDate(productionJobId: number): string | null {
    return this.getLinkedTasks(productionJobId).reduce<string | null>((latestDueDate, task) => {
      if (!latestDueDate || task.dueDate > latestDueDate) {
        return task.dueDate;
      }

      return latestDueDate;
    }, null);
  }

  getEditDueDateMin(): string | null {
    const startDate = this.editProductionJobForm.get('startDate')?.value || null;
    const latestTaskDueDate =
      this.editingJobId === null ? null : this.getLatestLinkedTaskDueDate(this.editingJobId);

    if (!startDate) {
      return latestTaskDueDate;
    }

    if (!latestTaskDueDate) {
      return startDate;
    }

    return latestTaskDueDate > startDate ? latestTaskDueDate : startDate;
  }

  isEditDueDateBeforeLinkedTasks(): boolean {
    if (this.editingJobId === null) {
      return false;
    }

    const dueDate = this.editProductionJobForm.get('dueDate')?.value;
    const latestTaskDueDate = this.getLatestLinkedTaskDueDate(this.editingJobId);

    return !!dueDate && !!latestTaskDueDate && dueDate < latestTaskDueDate;
  }

  getLinkedTaskDueDateMessage(): string {
    if (this.editingJobId === null) {
      return '';
    }

    const latestTaskDueDate = this.getLatestLinkedTaskDueDate(this.editingJobId);

    if (!latestTaskDueDate) {
      return '';
    }

    return `Production due date must be on or after the latest task due date: ${latestTaskDueDate}.`;
  }

  toggleTaskDetails(productionJobId: number): void {
    this.expandedProductionJobId =
      this.expandedProductionJobId === productionJobId ? null : productionJobId;
    if (this.expandedProductionJobId === productionJobId) {
      this.loadProductionJobActivity(productionJobId);
      this.loadProductionJobRequests(productionJobId);
      this.loadProductionJobMaterials(productionJobId);
      this.loadProductionJobFinishedItems(productionJobId);
    }
    this.cdr.detectChanges();
  }

  loadProductionJobMaterials(productionJobId: number): void {
    this.loadingMaterialProductionJobIds.add(productionJobId);
    this.materialErrorsByProductionJobId.delete(productionJobId);

    this.productionJobService.getProductionJobMaterialRequirements(productionJobId).subscribe({
      next: (materials) => {
        this.materialsByProductionJobId.set(productionJobId, [...materials]);
        this.loadingMaterialProductionJobIds.delete(productionJobId);
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.materialsByProductionJobId.set(productionJobId, []);
        this.loadingMaterialProductionJobIds.delete(productionJobId);
        this.materialErrorsByProductionJobId.set(
          productionJobId,
          getApiErrorMessage(error, 'Failed to load materials needed.'),
        );
        this.cdr.detectChanges();
      },
    });
  }

  getProductionJobMaterials(productionJobId: number): ProductionMaterialRequirementSummary[] {
    return this.materialsByProductionJobId.get(productionJobId) ?? [];
  }

  isProductionJobMaterialsLoading(productionJobId: number): boolean {
    return this.loadingMaterialProductionJobIds.has(productionJobId);
  }

  loadProductionJobRequests(productionJobId: number): void {
    this.loadingRequestProductionJobIds.add(productionJobId);

    this.requestService.getRelatedRequests('productionJob', productionJobId, 5).subscribe({
      next: (requests) => {
        this.requestsByProductionJobId.set(productionJobId, [...requests]);
        this.loadingRequestProductionJobIds.delete(productionJobId);
        this.cdr.detectChanges();
      },
      error: () => {
        this.requestsByProductionJobId.set(productionJobId, []);
        this.loadingRequestProductionJobIds.delete(productionJobId);
        this.cdr.detectChanges();
      },
    });
  }

  getProductionJobRequests(productionJobId: number): AppRequest[] {
    return this.requestsByProductionJobId.get(productionJobId) ?? [];
  }

  isProductionJobRequestsLoading(productionJobId: number): boolean {
    return this.loadingRequestProductionJobIds.has(productionJobId);
  }

  getPendingProductionJobRequest(productionJobId: number): AppRequest | null {
    return (
      this.getProductionJobRequests(productionJobId).find((request) => request.status === 'Pending') ??
      null
    );
  }

  canShowProductionRequestEntry(job: ProductionJob): boolean {
    return job.status === 'Completed' && job.createdByUserId !== this.currentUser?.id;
  }

  openProductionReopenRequestForm(productionJobId: number): void {
    this.requestFormProductionJobId = productionJobId;
    this.requestError = '';
    this.requestSuccess = '';

    if (!this.requestMessage.trim()) {
      this.requestMessage = 'More work is needed on this production job.';
    }

    this.cdr.detectChanges();
  }

  cancelProductionReopenRequestForm(): void {
    this.requestFormProductionJobId = null;
    this.requestError = '';
    this.cdr.detectChanges();
  }

  sendProductionReopenRequest(): void {
    if (this.requestFormProductionJobId === null || this.isSendingRequest) {
      return;
    }

    const message = this.requestMessage.trim();

    if (!message) {
      this.requestError = 'Add a short reason before sending the request.';
      this.cdr.detectChanges();
      return;
    }

    this.requestError = '';
    this.requestSuccess = '';
    this.isSendingRequest = true;
    this.cdr.detectChanges();

    this.requestService
      .createRequest({
        type: 'ProductionJobReopen',
        relatedProductionJobId: this.requestFormProductionJobId,
        message,
      })
      .subscribe({
        next: () => {
          const jobId = this.requestFormProductionJobId;
          this.isSendingRequest = false;
          this.requestFormProductionJobId = null;
          this.requestMessage = '';
          this.requestSuccess = 'Request sent for review.';
          this.blockedReopenProductionJobId = jobId;

          if (jobId != null) {
            this.loadProductionJobRequests(jobId);
          }

          this.cdr.detectChanges();
        },
        error: (error) => {
          this.isSendingRequest = false;
          this.requestError = getApiErrorMessage(error, 'Could not send this request.');
          this.cdr.detectChanges();
        },
      });
  }

  openRequestDetails(requestId: number): void {
    this.router.navigate(['/requests'], { queryParams: { focus: requestId } });
  }

  getRequestStatusMessage(request: AppRequest): string {
    if (request.status === 'Approved') {
      return 'This request was approved.';
    }

    if (request.status === 'Rejected') {
      return 'This request was rejected.';
    }

    return 'This request is still waiting for review.';
  }

  getRequestDate(request: AppRequest): string {
    const date = new Date(request.createdAt);

    if (Number.isNaN(date.getTime())) {
      return request.createdAt;
    }

    return date.toLocaleString();
  }

  getProductionJobMaterialsError(productionJobId: number): string {
    return this.materialErrorsByProductionJobId.get(productionJobId) ?? '';
  }

  formatQuantity(value: number | null | undefined, unit: string | null | undefined): string {
    return formatQuantityWithUnit(value, unit);
  }

  hasMaterialShortage(productionJobId: number): boolean {
    return this.getProductionJobMaterials(productionJobId).some(
      (material) => !material.isEnoughStock,
    );
  }

  hasDeductedMaterials(productionJobId: number): boolean {
    return this.getProductionJobMaterials(productionJobId).some(
      (material) => material.hasBeenDeducted || (material.deductedQuantity ?? 0) > 0,
    );
  }

  loadProductionJobFinishedItems(productionJobId: number): void {
    this.loadingFinishedItemProductionJobIds.add(productionJobId);
    this.finishedItemErrorsByProductionJobId.delete(productionJobId);

    this.productionJobService.getProductionJobFinishedItems(productionJobId).subscribe({
      next: (finishedItems) => {
        this.finishedItemsByProductionJobId.set(productionJobId, [...finishedItems]);
        this.loadingFinishedItemProductionJobIds.delete(productionJobId);
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.finishedItemsByProductionJobId.set(productionJobId, []);
        this.loadingFinishedItemProductionJobIds.delete(productionJobId);
        this.finishedItemErrorsByProductionJobId.set(
          productionJobId,
          getApiErrorMessage(error, 'Failed to load finished items.'),
        );
        this.cdr.detectChanges();
      },
    });
  }

  getProductionJobFinishedItems(productionJobId: number): ProductionFinishedItemSummary[] {
    return this.finishedItemsByProductionJobId.get(productionJobId) ?? [];
  }

  isProductionJobFinishedItemsLoading(productionJobId: number): boolean {
    return this.loadingFinishedItemProductionJobIds.has(productionJobId);
  }

  getProductionJobFinishedItemsError(productionJobId: number): string {
    return this.finishedItemErrorsByProductionJobId.get(productionJobId) ?? '';
  }

  hasAddedFinishedItems(productionJobId: number): boolean {
    return this.getProductionJobFinishedItems(productionJobId).some(
      (item) => item.hasBeenAdded || (item.quantityAdded ?? 0) > 0,
    );
  }

  getFinishedItemsMessage(job: ProductionJob): string {
    const finishedItems = this.getProductionJobFinishedItems(job.id);

    if (finishedItems.length === 0) {
      return 'No finished products are linked to this production job.';
    }

    if (this.hasAddedFinishedItems(job.id)) {
      return 'Finished items added to stock.';
    }

    if (job.status === 'Completed') {
      return 'Finished items have not been added to stock yet.';
    }

    return 'Finished items will be added to stock when this production is completed.';
  }

  getMaterialsReadinessMessage(job: ProductionJob): string {
    const materials = this.getProductionJobMaterials(job.id);
    const shortageLineCount = this.getMaterialShortageCount(job.id);
    const lowStockLineCount = this.getLowStockMaterialCount(job.id);

    if (materials.length === 0) {
      return "No required materials have been added for this order's products yet.";
    }

    if (this.hasDeductedMaterials(job.id)) {
      return 'Materials were used when this production was completed.';
    }

    if (shortageLineCount > 0) {
      return shortageLineCount === 1
        ? 'Production cannot be completed yet because 1 material is missing.'
        : `Production cannot be completed yet because ${shortageLineCount} materials are missing.`;
    }

    if (lowStockLineCount > 0) {
      return lowStockLineCount === 1
        ? 'All materials are ready, but 1 material is running low.'
        : `All materials are ready, but ${lowStockLineCount} materials are running low.`;
    }

    return 'All materials are ready.';
  }

  getMaterialShortageCount(productionJobId: number): number {
    return this.getProductionJobMaterials(productionJobId).filter(
      (material) => material.shortageQuantity > 0,
    ).length;
  }

  getLowStockMaterialCount(productionJobId: number): number {
    return this.getProductionJobMaterials(productionJobId).filter(
      (material) =>
        !material.hasBeenDeducted && material.shortageQuantity === 0 && material.isLowStock,
    ).length;
  }

  getTotalMissingQuantitySummary(productionJobId: number): string {
    const shortageMaterials = this.getProductionJobMaterials(productionJobId).filter(
      (material) => material.shortageQuantity > 0,
    );

    if (shortageMaterials.length === 0) {
      return '-';
    }

    const units = new Set(shortageMaterials.map((material) => material.materialUnit));

    if (units.size === 1) {
      const totalShortage = shortageMaterials.reduce(
        (sum, material) => sum + material.shortageQuantity,
        0,
      );

      return this.formatQuantity(totalShortage, shortageMaterials[0].materialUnit);
    }

    return `${shortageMaterials.length} lines`;
  }

  getMaterialStatusLabel(material: ProductionMaterialRequirementSummary): string {
    if (material.hasBeenDeducted) {
      return 'Used for this job';
    }

    if (material.shortageQuantity > 0) {
      return material.isOutOfStock ? 'Out of stock' : 'Missing quantity';
    }

    if (material.isLowStock) {
      return 'Low stock';
    }

    return 'Enough';
  }

  loadProductionJobActivity(productionJobId: number): void {
    this.loadingActivityProductionJobIds.add(productionJobId);

    this.activityLogService.getEntityActivity('productionJob', productionJobId, 10).subscribe({
      next: (activities) => {
        this.activityByProductionJobId.set(productionJobId, [...activities]);
        this.loadingActivityProductionJobIds.delete(productionJobId);
        this.cdr.detectChanges();
      },
      error: () => {
        this.activityByProductionJobId.set(productionJobId, []);
        this.loadingActivityProductionJobIds.delete(productionJobId);
        this.cdr.detectChanges();
      },
    });
  }

  getProductionJobActivity(productionJobId: number): ActivityLogEntry[] {
    return this.activityByProductionJobId.get(productionJobId) ?? [];
  }

  isProductionJobActivityLoading(productionJobId: number): boolean {
    return this.loadingActivityProductionJobIds.has(productionJobId);
  }

  isFocusedProductionJob(productionJobId: number): boolean {
    return this.focusedProductionJobId === productionJobId;
  }

  private updateFocusedProductionJobState(): void {
    if (this.focusedProductionJobId === null) {
      this.focusNotice = '';
      return;
    }

    const focusedProductionJob = this.productionJobs.find(
      (job) => job.id === this.focusedProductionJobId,
    );

    if (!focusedProductionJob) {
      this.expandedProductionJobId = null;
      this.focusNotice =
        'The production job you opened is no longer available or you do not have access to it.';
      return;
    }

    this.focusNotice = '';
  }

  getOrderNumber(orderId: number | null | undefined): string {
    if (orderId == null) {
      return '-';
    }

    const order = this.orders.find((item) => item.id === orderId);

    if (!order) {
      return `Order #${orderId}`;
    }

    return order.orderNumber;
  }

  getLinkedOrder(orderId: number | null | undefined): Order | null {
    if (orderId == null) {
      return null;
    }

    return this.orders.find((item) => item.id === orderId) ?? null;
  }

  getLinkedOrderStatus(orderId: number | null | undefined): string {
    if (orderId == null) {
      return 'No connected order';
    }

    return this.getLinkedOrder(orderId)?.status ?? 'Status unavailable';
  }

  isProductionTimelineAligned(job: ProductionJob): boolean {
    const latestTaskDueDate = this.getLatestLinkedTaskDueDate(job.id);

    return !latestTaskDueDate || latestTaskDueDate <= job.dueDate;
  }

  getProductionTimelineMessage(job: ProductionJob): string {
    const latestTaskDueDate = this.getLatestLinkedTaskDueDate(job.id);

    if (!latestTaskDueDate) {
      return 'On track: no task due dates are later than the production due date.';
    }

    if (latestTaskDueDate <= job.dueDate) {
      return 'On track: task due dates fit within the production due date.';
    }

    return 'Needs review: a task due date is later than the production due date.';
  }

  getReopenConfirmationMessage(job: ProductionJob, newStatus: string): string {
    const linkedOrder = this.getLinkedOrder(job.orderId);
    const orderRollbackMessage =
      linkedOrder?.status === 'Completed'
        ? ` Order ${linkedOrder.orderNumber} is completed and will automatically be changed back to Pending.`
        : '';
    const materialRestoreMessage =
      this.hasDeductedMaterials(job.id) || job.status === 'Completed'
        ? ' Materials used for this production will be returned to stock.'
        : '';
    const finishedStockMessage =
      this.hasAddedFinishedItems(job.id) || job.status === 'Completed'
        ? ' Finished items added by this production will be removed from stock.'
        : '';

    return `Reopen production job ${job.jobNumber} as ${newStatus}?${materialRestoreMessage}${finishedStockMessage}${orderRollbackMessage}`;
  }

  getCreatedByUserName(createdByUserId: number): string {
    const user = this.users.find((item) => item.id === createdByUserId);

    if (!user) {
      return `User #${createdByUserId}`;
    }

    return user.name;
  }

  getAssignedUserName(assignedUserId: number): string {
    return this.getCreatedByUserName(assignedUserId);
  }

  get filteredProductionJobs(): ProductionJob[] {
    const term = this.searchTerm.toLowerCase().trim();

    const filteredJobs = this.productionJobs.filter((job) => {
      const matchesSearch =
        !term ||
        job.jobNumber.toLowerCase().includes(term) ||
        (job.orderNumber || 'No connected order').toLowerCase().includes(term) ||
        (job.customerName || '').toLowerCase().includes(term) ||
        job.status.toLowerCase().includes(term) ||
        this.getCreatedByUserName(job.createdByUserId).toLowerCase().includes(term);

      const matchesStatus = this.selectedStatus === 'All' || job.status === this.selectedStatus;
      const matchesLocation =
        this.selectedLocationId === 'All' ||
        job.materialSourceLocationId === Number(this.selectedLocationId) ||
        job.outputLocationId === Number(this.selectedLocationId);

      return matchesSearch && matchesStatus && matchesLocation;
    });

    return this.sortProductionJobs(filteredJobs);
  }

  private sortProductionJobs(productionJobs: ProductionJob[]): ProductionJob[] {
    const statusOrder: Record<string, number> = {
      Pending: 0,
      'In Progress': 1,
      Completed: 2,
      Cancelled: 3,
    };
    const indexedJobs = productionJobs.map((job, index) => ({ job, index }));

    indexedJobs.sort((left, right) => {
      let comparison = 0;

      switch (this.selectedSort) {
        case 'newest':
          comparison = this.getProductionJobTime(right.job) - this.getProductionJobTime(left.job);
          break;
        case 'job-asc':
          comparison = left.job.jobNumber.localeCompare(right.job.jobNumber);
          break;
        case 'job-desc':
          comparison = right.job.jobNumber.localeCompare(left.job.jobNumber);
          break;
        case 'status':
          comparison =
            (statusOrder[left.job.status] ?? 99) - (statusOrder[right.job.status] ?? 99);
          break;
        case 'due-asc':
          comparison = this.getDateTime(left.job.dueDate) - this.getDateTime(right.job.dueDate);
          break;
        case 'due-desc':
          comparison = this.getDateTime(right.job.dueDate) - this.getDateTime(left.job.dueDate);
          break;
        case 'oldest':
        default:
          comparison = this.getProductionJobTime(left.job) - this.getProductionJobTime(right.job);
          break;
      }

      return comparison || left.index - right.index;
    });

    return indexedJobs.map((entry) => entry.job);
  }

  private getProductionJobTime(job: ProductionJob): number {
    const createdAt = job.createdAt ? new Date(job.createdAt).getTime() : Number.NaN;

    if (!Number.isNaN(createdAt)) {
      return createdAt;
    }

    return Number(job.id ?? 0);
  }

  private getDateTime(value: string | null | undefined): number {
    if (!value) {
      return Number.MAX_SAFE_INTEGER;
    }

    const parsed = new Date(value).getTime();

    return Number.isNaN(parsed) ? Number.MAX_SAFE_INTEGER : parsed;
  }

  getCancelledLinkedOrderNotes(job: ProductionJob): string[] {
    const notes = (job.cancelledLinkedOrders ?? []).map((order) =>
      order.reason
        ? `Order ${order.orderNumber} was cancelled. Reason: ${order.reason}`
        : `Order ${order.orderNumber} was cancelled.`,
    );

    if (
      notes.length === 0 &&
      job.status === 'Completed' &&
      job.orderId != null &&
      this.getLinkedOrderStatus(job.orderId) === 'Cancelled'
    ) {
      notes.push(`Order ${job.orderNumber || `#${job.orderId}`} was cancelled.`);
    }

    return notes;
  }

  exportProductionJobs(): void {
    if (this.filteredProductionJobs.length === 0 || this.isExporting) {
      return;
    }

    this.isExporting = true;

    forkJoin(
      this.filteredProductionJobs.map((job) =>
        this.productionJobService.getProductionJobMaterialRequirements(job.id),
      ),
    ).subscribe({
      next: (materialLists) => {
        const materialsByJobId = new Map<number, ProductionMaterialRequirementSummary[]>();

        this.filteredProductionJobs.forEach((job, index) => {
          materialsByJobId.set(job.id, materialLists[index] ?? []);
        });

        this.exportService.exportRows(
          'production-jobs',
          this.filteredProductionJobs,
          [
            {
              label: 'Job number',
              value: (job: ProductionJob) => job.jobNumber,
            },
            {
              label: 'Connected order',
              value: (job: ProductionJob) => job.orderNumber || 'No connected order',
            },
            {
              label: 'Produced items',
              value: (job: ProductionJob) => this.getProducedItemsLabel(job),
            },
            {
              label: 'Status',
              value: (job: ProductionJob) => job.status,
            },
            {
              label: 'Start date',
              value: (job: ProductionJob) => formatDisplayDate(job.startDate),
            },
            {
              label: 'Due date',
              value: (job: ProductionJob) => formatDisplayDate(job.dueDate),
            },
            {
              label: 'Created by',
              value: (job: ProductionJob) => this.getCreatedByUserName(job.createdByUserId),
            },
            {
              label: 'Task progress',
              value: (job: ProductionJob) =>
                `${this.getCompletedLinkedTaskCount(job.id)} complete / ${this.getIncompleteLinkedTaskCount(job.id)} open`,
            },
            {
              label: 'Completion',
              value: (job: ProductionJob) =>
                this.isProductionJobReadyForCompletion(job)
                  ? 'Ready to complete'
                  : this.getProductionCompletionReadinessReasons(job).join(' '),
            },
            {
              label: 'Materials',
              value: (job: ProductionJob) => {
                const materials = materialsByJobId.get(job.id) ?? [];

                if (materials.length === 0) {
                  return 'No material lines yet';
                }

                if (materials.some((material) => !material.isEnoughStock)) {
                  return 'Some materials are missing';
                }

                if (
                  materials.some(
                    (material) =>
                      material.hasBeenDeducted || (material.deductedQuantity ?? 0) > 0,
                  )
                ) {
                  return 'Materials already used';
                }

                if (materials.some((material) => material.stockStatus === 'Low Stock')) {
                  return 'Materials ready, but running low';
                }

                return 'Materials are ready';
              },
            },
          ],
        );
        this.isExporting = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.formError = getApiErrorMessage(error, 'Failed to prepare this export.');
        this.isExporting = false;
        this.cdr.detectChanges();
      },
    });
  }

  openProductionPrint(productionJobId: number): void {
    const printUrl = this.router.serializeUrl(
      this.router.createUrlTree(['/print/production-jobs', productionJobId]),
    );

    window.open(printUrl, '_blank', 'noopener');
  }

  toggleAddForm(): void {
    if (!this.canCreateProductionJobs) {
      return;
    }

    this.showAddForm = !this.showAddForm;
    this.formError = '';
    this.deleteError = '';
    this.clearReopenRequestState();

    if (this.showAddForm) {
      this.cancelEditJob();
      this.resetForm();
    }
  }

  resetForm(): void {
    const defaultLocationId = this.getDefaultLocationId();
    this.productionJobForm.reset({
      orderId: null,
      startDate: this.getTodayDate(),
      dueDate: '',
      materialSourceLocationId: defaultLocationId,
      outputLocationId: defaultLocationId,
      notes: '',
    });
    this.connectionMode = 'Internal';
    this.selectedOrderIds = [];
    this.orderSearch = '';
    this.outputLines = [];
    this.outputProductId = null;
    this.outputQuantity = 1;
    this.outputLocationId = defaultLocationId;
  }

  getDefaultLocationId(): number | null {
    return this.stockLocations.find((location) => location.isDefault)?.id ?? this.stockLocations[0]?.id ?? null;
  }

  saveProductionJob(): void {
    this.formError = '';

    if (!this.canCreateProductionJobs) {
      return;
    }

    if (this.productionJobForm.invalid) {
      this.productionJobForm.markAllAsTouched();
      return;
    }

    const formValue = this.productionJobForm.getRawValue();

    if (formValue.dueDate < formValue.startDate) {
      this.formError = 'Due date cannot be before start date.';
      return;
    }

    if (this.connectionMode === 'Orders' && this.selectedOrderIds.length === 0) {
      this.formError = 'Select at least one related order.';
      return;
    }

    this.syncProductionLocationToLockedOrders(false);
    const productionLocationId =
      this.getLockedProductionLocationId(false) ??
      (Number(formValue.materialSourceLocationId) || this.getDefaultLocationId());
    const payload: CreateProductionJobPayload = {
      connectionMode: this.connectionMode,
      relatedOrderIds: this.connectionMode === 'Orders' ? [...this.selectedOrderIds] : [],
      orderId: this.connectionMode === 'Orders' ? this.selectedOrderIds[0] ?? null : null,
      startDate: formValue.startDate,
      dueDate: formValue.dueDate,
      materialSourceLocationId: productionLocationId,
      outputLocationId: productionLocationId,
      outputLines: this.outputLines.map((line) => ({
        itemId: line.itemId,
        quantity: line.quantity,
        outputLocationId: productionLocationId,
        allocations: this.connectionMode === 'Orders'
          ? (line.allocations ?? []).map((allocation) => ({
              orderId: allocation.orderId,
              quantity: allocation.quantity,
            }))
          : [],
      })),
      notes: formValue.notes?.trim() || '',
    };

    this.isSaving = true;

    this.productionJobService.createProductionJob(payload).subscribe({
      next: () => {
        this.isSaving = false;
        this.showAddForm = false;
        this.resetForm();
        this.loadPageData();
      },
      error: (error) => {
        this.formError = getApiErrorMessage(error, 'Failed to save production job.');
        this.isSaving = false;
        this.cdr.detectChanges();
      },
    });
  }

  startEditJob(job: ProductionJob): void {
    if (!this.canCreateProductionJobs) {
      return;
    }

    this.showAddForm = false;
    this.formError = '';
    this.deleteError = '';
    this.editFormError = '';
    this.clearReopenRequestState(false);
    this.editingJobId = job.id;
    this.editConnectionMode =
      job.connectionMode ?? (this.getJobRelatedOrderIds(job).length > 0 ? 'Orders' : 'Internal');
    this.editSelectedOrderIds = this.getJobRelatedOrderIds(job);
    this.editOrderSearch = '';
    this.editOutputLines = this.getOutputLinesForJob(job).map((line) => ({ ...line }));
    this.editOutputProductId = null;
    this.editOutputQuantity = 1;
    this.editOutputLocationId =
      job.materialSourceLocationId ?? job.outputLocationId ?? this.getDefaultLocationId();
    this.editProductionJobForm.reset({
      startDate: job.startDate,
      dueDate: job.dueDate,
      materialSourceLocationId:
        job.materialSourceLocationId ?? job.outputLocationId ?? this.getDefaultLocationId(),
      outputLocationId:
        job.materialSourceLocationId ?? job.outputLocationId ?? this.getDefaultLocationId(),
      notes: job.notes ?? '',
    });
  }

  cancelEditJob(): void {
    this.editingJobId = null;
    this.editFormError = '';
    this.editConnectionMode = 'Internal';
    this.editSelectedOrderIds = [];
    this.editOrderSearch = '';
    this.editOutputLines = [];
    this.editOutputProductId = null;
    this.editOutputQuantity = 1;
    this.editOutputLocationId = null;
    this.editProductionJobForm.reset({
      startDate: '',
      dueDate: '',
      materialSourceLocationId: null,
      outputLocationId: null,
      notes: '',
    });
  }

  saveProductionJobChanges(): void {
    this.editFormError = '';

    if (!this.canCreateProductionJobs || this.editingJobId === null) {
      return;
    }

    if (this.editProductionJobForm.invalid) {
      this.editProductionJobForm.markAllAsTouched();
      return;
    }

    const formValue = this.editProductionJobForm.getRawValue();

    if (formValue.dueDate < formValue.startDate) {
      this.editFormError = 'Due date cannot be before start date.';
      return;
    }

    if (this.isEditDueDateBeforeLinkedTasks()) {
      this.editProductionJobForm.get('dueDate')?.markAsTouched();
      this.editFormError = this.getLinkedTaskDueDateMessage();
      return;
    }

    this.syncProductionLocationToLockedOrders(true);
    const productionLocationId =
      this.getLockedProductionLocationId(true) ??
      (Number(formValue.materialSourceLocationId) || this.getDefaultLocationId());
    const payload = {
      startDate: formValue.startDate,
      dueDate: formValue.dueDate,
      connectionMode: this.editConnectionMode,
      relatedOrderIds: this.editConnectionMode === 'Orders' ? [...this.editSelectedOrderIds] : [],
      materialSourceLocationId: productionLocationId,
      outputLocationId: productionLocationId,
      outputLines: this.editOutputLines.map((line) => ({
        itemId: line.itemId,
        quantity: line.quantity,
        outputLocationId: productionLocationId,
        allocations: this.editConnectionMode === 'Orders'
          ? (line.allocations ?? []).map((allocation) => ({
              orderId: allocation.orderId,
              quantity: allocation.quantity,
            }))
          : [],
      })),
      notes: formValue.notes?.trim() || '',
    };

    this.isUpdating = true;

    this.productionJobService.updateProductionJob(this.editingJobId, payload).subscribe({
      next: (updatedJob) => {
        const index = this.productionJobs.findIndex((item) => item.id === updatedJob.id);

        if (index !== -1) {
          this.productionJobs[index] = updatedJob;
        }

        this.isUpdating = false;
        this.cancelEditJob();
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.editFormError = getApiErrorMessage(error, 'Failed to update production job.');
        this.isUpdating = false;
        this.cdr.detectChanges();
      },
    });
  }

  startProduction(job: ProductionJob): void {
    if (!this.canCreateProductionJobs) {
      return;
    }

    if (job.status !== 'Pending') {
      return;
    }

    this.submitProductionJobStatusUpdate(job, 'In Progress', job.status);
  }

  reopenProduction(job: ProductionJob): void {
    if (!this.canCreateProductionJobs || job.status !== 'Completed') {
      return;
    }

    this.productionJobService.getProductionJobReopenCheck(job.id).subscribe({
      next: (check) => {
        if (check.requiresRequest) {
          this.showBlockedReopenRequestStep(job, check.message);
          return;
        }

        const confirmed = window.confirm(this.getReopenConfirmationMessage(job, 'Pending'));

        if (!confirmed) {
          this.cdr.detectChanges();
          return;
        }

        this.submitProductionJobStatusUpdate(job, 'Pending', job.status);
      },
      error: (error) => {
        this.formError = getApiErrorMessage(error, 'Failed to check this production job.');
        this.cdr.detectChanges();
      },
    });
  }

  openCompleteProduction(job: ProductionJob): void {
    this.completingJob = job;
    this.completionNote = '';
    this.completionProofName = '';
    this.completionError = '';

    if (this.expandedProductionJobId !== job.id) {
      this.expandedProductionJobId = job.id;
      this.loadProductionJobMaterials(job.id);
      this.loadProductionJobFinishedItems(job.id);
      this.loadProductionJobActivity(job.id);
    }

    this.cdr.detectChanges();
  }

  cancelCompleteProduction(): void {
    this.completingJob = null;
    this.completionNote = '';
    this.completionProofName = '';
    this.completionError = '';
    this.isCompleting = false;
  }

  openCancelProduction(job: ProductionJob): void {
    if (!this.canCreateProductionJobs || ['Completed', 'Cancelled'].includes(job.status)) {
      return;
    }

    this.cancellingJob = job;
    this.cancellationReason = '';
    this.cancellationError = '';
    this.cdr.detectChanges();
  }

  closeCancelProduction(): void {
    this.cancellingJob = null;
    this.cancellationReason = '';
    this.cancellationError = '';
    this.isCancellingProduction = false;
    this.cdr.detectChanges();
  }

  confirmCancelProduction(): void {
    const job = this.cancellingJob;

    if (!job || this.isCancellingProduction) {
      return;
    }

    this.isCancellingProduction = true;
    this.cancellationError = '';

    this.productionJobService
      .updateProductionJobStatus(job.id, 'Cancelled', this.cancellationReason.trim())
      .subscribe({
        next: (updatedJob) => {
          const index = this.productionJobs.findIndex((item) => item.id === updatedJob.id);

          if (index !== -1) {
            this.productionJobs = this.productionJobs.map((item) =>
              item.id === updatedJob.id ? updatedJob : item,
            );
          }

          this.closeCancelProduction();
          this.loadPageData();
        },
        error: (error) => {
          this.cancellationError = getApiErrorMessage(
            error,
            'Could not cancel this production job.',
          );
          this.isCancellingProduction = false;
          this.cdr.detectChanges();
        },
      });
  }

  confirmCompleteProduction(): void {
    if (!this.completingJob || this.isCompleting) {
      return;
    }

    const reasons = this.getProductionCompletionReadinessReasons(this.completingJob);

    if (reasons.length > 0) {
      this.completionError = reasons.join(' ');
      this.cdr.detectChanges();
      return;
    }

    this.isCompleting = true;
    this.completionError = '';

    this.productionJobService
      .completeProductionJob(this.completingJob.id, {
        completionNote: this.completionNote.trim(),
        completionProofName: this.completionProofName.trim(),
      })
      .subscribe({
        next: (updatedJob) => {
          const index = this.productionJobs.findIndex((item) => item.id === updatedJob.id);

          if (index !== -1) {
            this.productionJobs[index] = updatedJob;
          }

          this.isCompleting = false;
          this.completingJob = null;
          this.completionNote = '';
          this.completionProofName = '';
          this.loadProductionJobMaterials(updatedJob.id);
          this.loadProductionJobFinishedItems(updatedJob.id);
          this.loadProductionJobActivity(updatedJob.id);
          this.loadPageData();
        },
        error: (error) => {
          this.completionError = getApiErrorMessage(error, 'Could not complete production.');
          this.isCompleting = false;
          this.cdr.detectChanges();
        },
      });
  }

  private submitProductionJobStatusUpdate(
    job: ProductionJob,
    newStatus: string,
    previousStatus: string,
  ): void {
    const isReopeningCompletedJob = previousStatus === 'Completed' && newStatus !== 'Completed';
    job.status = newStatus;
    this.formError = '';
    this.deleteError = '';
    this.clearReopenRequestState(false);

    this.productionJobService.updateProductionJobStatus(job.id, newStatus).subscribe({
      next: (updatedJob) => {
        const index = this.productionJobs.findIndex((item) => item.id === updatedJob.id);

        if (index !== -1) {
          this.productionJobs[index] = updatedJob;
        }

        if (isReopeningCompletedJob) {
          const linkedOrder = this.getLinkedOrder(updatedJob.orderId);

          if (linkedOrder?.status === 'Completed') {
            linkedOrder.status = 'Pending';
          }
        }

        if (this.expandedProductionJobId === updatedJob.id) {
          this.loadProductionJobRequests(updatedJob.id);
          this.loadProductionJobMaterials(updatedJob.id);
          this.loadProductionJobFinishedItems(updatedJob.id);
          this.loadProductionJobActivity(updatedJob.id);
        }

        this.cdr.detectChanges();
      },
      error: (error) => {
        job.status = previousStatus;
        this.formError = getApiErrorMessage(error, 'Failed to update production job status.');

        if (this.isBlockedReopenError(this.formError)) {
          this.showBlockedReopenRequestStep(job, this.formError);
        }

        this.cdr.detectChanges();
      },
    });
  }

  openDeleteProductionJob(job: ProductionJob): void {
    if (!this.canCreateProductionJobs || job.status !== 'Cancelled') {
      return;
    }

    this.deletingProductionJob = job;
    this.deleteProductionJobError = '';
    this.deleteError = '';
    this.cdr.detectChanges();
  }

  closeDeleteProductionJob(): void {
    this.deletingProductionJob = null;
    this.deleteProductionJobError = '';
    this.deletingProductionJobId = null;
    this.cdr.detectChanges();
  }

  confirmDeleteProductionJob(): void {
    const job = this.deletingProductionJob;

    if (!job || this.deletingProductionJobId !== null) {
      return;
    }

    this.formError = '';
    this.deleteError = '';
    this.deleteProductionJobError = '';
    this.deletingProductionJobId = job.id;

    this.productionJobService.deleteProductionJob(job.id).subscribe({
      next: () => {
        this.productionJobs = this.productionJobs.filter((item) => item.id !== job.id);

        if (this.editingJobId === job.id) {
          this.cancelEditJob();
        }

        if (this.expandedProductionJobId === job.id) {
          this.expandedProductionJobId = null;
        }

        this.requestsByProductionJobId.delete(job.id);
        this.loadingRequestProductionJobIds.delete(job.id);
        this.materialsByProductionJobId.delete(job.id);
        this.loadingMaterialProductionJobIds.delete(job.id);
        this.materialErrorsByProductionJobId.delete(job.id);
        this.finishedItemsByProductionJobId.delete(job.id);
        this.loadingFinishedItemProductionJobIds.delete(job.id);
        this.finishedItemErrorsByProductionJobId.delete(job.id);

        if (this.showAddForm) {
          this.resetForm();
        }

        this.deleteError = '';
        this.closeDeleteProductionJob();
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.deleteProductionJobError = getApiErrorMessage(
          error,
          'Failed to delete production job.',
        );
        this.deletingProductionJobId = null;
        this.cdr.detectChanges();
      },
    });
  }

  private showBlockedReopenRequestStep(job: ProductionJob, message: string): void {
    this.blockedReopenProductionJobId = job.id;
    this.requestFormProductionJobId = job.id;
    this.requestError = '';
    this.requestSuccess = '';
    this.formError = message;

    if (!this.requestMessage.trim()) {
      this.requestMessage = 'More work is needed on this production job.';
    }

    this.cdr.detectChanges();
  }

  private isBlockedReopenError(message: string): boolean {
    return message
      .toLowerCase()
      .includes('production job creator can review reopening this completed job');
  }

  private clearReopenRequestState(clearMessage = true): void {
    this.blockedReopenProductionJobId = null;
    this.requestFormProductionJobId = null;
    this.requestError = '';
    this.requestSuccess = '';
    this.isSendingRequest = false;

    if (clearMessage) {
      this.requestMessage = '';
    }
  }
}
