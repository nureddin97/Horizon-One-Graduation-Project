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
import { ExportService } from '../../../core/services/export.service';
import { Customer } from '../../../shared/interfaces/customer.interface';
import { Item } from '../../../shared/interfaces/item.interface';
import { Order, OrderItem, OrderPayload } from '../../../shared/interfaces/order.interface';
import { FinancialRecord } from '../../../shared/interfaces/financial-record.interface';
import { CustomerService } from '../../../core/services/customer.service';
import { ItemService } from '../../../core/services/item.service';
import { OrderService } from '../../../core/services/order.service';
import { ShipmentService } from '../../../core/services/shipment.service';
import { User } from '../../../shared/interfaces/user.interface';
import { UserService } from '../../../core/services/user.service';
import { AuthService } from '../../../core/services/auth.service';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';
import { catchError, finalize, forkJoin, of } from 'rxjs';
import { ProductionJobService } from '../../../core/services/production-job.service';
import { ProductionJob } from '../../../shared/interfaces/production-job.interface';
import { TaskService } from '../../../core/services/task.service';
import { Task } from '../../../shared/interfaces/task.interface';
import { ActivityLogService } from '../../../core/services/activity-log.service';
import { ActivityLogEntry } from '../../../shared/interfaces/activity-log.interface';
import { ActivityList } from '../../../shared/components/activity-list/activity-list';
import { CollaborationPanel } from '../../../shared/components/collaboration-panel/collaboration-panel';
import { ScrollIntoViewOnOpenDirective } from '../../../shared/directives/scroll-into-view-on-open.directive';
import { RequestService } from '../../../core/services/request.service';
import { AppRequest } from '../../../shared/interfaces/request.interface';
import { ReturnService } from '../../../core/services/return.service';
import { StockLocationService } from '../../../core/services/stock-location.service';
import { ExchangeRateService } from '../../../core/services/exchange-rate.service';
import { CustomerReturn } from '../../../shared/interfaces/return.interface';
import { Shipment } from '../../../shared/interfaces/shipment.interface';
import { StockLocation } from '../../../shared/interfaces/stock-location.interface';
import {
  formatDisplayCurrencyMoney,
  formatDisplayDate,
  normalizeDisplayCurrency,
} from '../../../shared/utils/display-format.util';
import { formatQuantityWithUnit } from '../../../shared/utils/quantity-format.util';
import {
  getQuantityInputMode,
  getQuantityStep,
  getQuantityUnitError,
  isValidQuantityForUnit,
  normalizeQuantityForUnit,
} from '../../../shared/utils/quantity-input.util';
import {
  ExchangeRate,
  SUPPORTED_CURRENCIES,
  SupportedCurrency,
} from '../../../shared/interfaces/currency.interface';
import { UNSAVED_CHANGES_MESSAGE } from '../../../core/guards/unsaved-changes.guard';

interface LocationStockReadiness {
  locationId: number | null;
  locationName: string;
  quantity: number;
  hasEnough: boolean;
  isSelected: boolean;
}

interface OrderStockReadiness {
  productId: number;
  productName: string;
  unit: string;
  locationId: number | null;
  locationName: string;
  requestedQuantity: number;
  availableHere: number;
  missingQuantity: number;
  totalAvailable: number;
  hasEnoughHere: boolean;
  locationBreakdown: LocationStockReadiness[];
  enoughLocation: LocationStockReadiness | null;
}

@Component({
  selector: 'app-orders-page',
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    ActivityList,
    CollaborationPanel,
    ScrollIntoViewOnOpenDirective,
  ],
  templateUrl: './orders-page.html',
  styleUrl: './orders-page.scss',
})
export class OrdersPage implements OnInit {
  readonly supportedCurrencies = SUPPORTED_CURRENCIES;
  searchTerm = '';
  selectedStatus = 'All';
  selectedPaymentStatus: 'All' | 'Not paid' | 'Partially paid' | 'Paid' = 'All';
  selectedLocationId: number | 'All' = 'All';
  selectedSort:
    | 'oldest'
    | 'newest'
    | 'total-asc'
    | 'total-desc'
    | 'customer-asc'
    | 'customer-desc' = 'oldest';
  selectedCustomerId: number | null = null;
  orders: Order[] = [];
  customers: Customer[] = [];
  products: Item[] = [];
  users: User[] = [];
  stockLocations: StockLocation[] = [];
  exchangeRates: ExchangeRate[] = [];
  tasks: Task[] = [];
  productionJobsByOrderId = new Map<number, ProductionJob[]>();
  tasksByProductionJobId = new Map<number, Task[]>();
  currentUser: User | null = null;

  showAddForm = false;
  formError = '';
  deleteError = '';
  isSaving = false;
  isEditMode = false;
  editingOrderId: number | null = null;
  deletingOrderId: number | null = null;

  orderItems: OrderItem[] = [];
  selectedProductStock: number | null = null;
  customerSearch = '';

  orderForm!: FormGroup;
  itemForm!: FormGroup;

  expandedOrderId: number | null = null;
  focusedOrderId: number | null = null;
  focusNotice = '';
  activityByOrderId = new Map<number, ActivityLogEntry[]>();
  loadingActivityOrderIds = new Set<number>();
  requestsByOrderId = new Map<number, AppRequest[]>();
  returnsByOrderId = new Map<number, CustomerReturn[]>();
  shipmentsByOrderId = new Map<number, Shipment[]>();
  loadingRequestOrderIds = new Set<number>();
  blockedReopenOrderId: number | null = null;
  requestFormOrderId: number | null = null;
  requestMessage = '';
  requestError = '';
  requestSuccess = '';
  isSendingRequest = false;
  paymentOrder: Order | null = null;
  paymentAmount: number | null = null;
  paymentCurrency = '';
  paymentDate = '';
  paymentMethod = '';
  paymentNote = '';
  paymentError = '';
  paymentActionSuccess = '';
  paymentLoadingId: number | null = null;
  cancelPaymentOrder: Order | null = null;
  cancelPaymentRecord: FinancialRecord | null = null;
  cancelPaymentError = '';
  cancelPaymentLoadingId: number | null = null;
  readyOrder: Order | null = null;
  readyError = '';
  readyLoadingId: number | null = null;
  completeOrderTarget: Order | null = null;
  completeError = '';
  completeLoadingId: number | null = null;
  cancelOrderTarget: Order | null = null;
  cancelOrderReason = '';
  cancelOrderError = '';
  cancelOrderLoadingId: number | null = null;
  undoCancelOrderTarget: Order | null = null;
  undoCancelOrderError = '';
  undoCancelOrderLoadingId: number | null = null;
  deleteOrderTarget: Order | null = null;
  deleteOrderError = '';

  isLoading = true;
  loadError = '';
  customerLookupError = '';

  constructor(
    private orderService: OrderService,
    private shipmentService: ShipmentService,
    private customerService: CustomerService,
    private itemService: ItemService,
    private userService: UserService,
    private authService: AuthService,
    private productionJobService: ProductionJobService,
    private taskService: TaskService,
    private requestService: RequestService,
    private returnService: ReturnService,
    private stockLocationService: StockLocationService,
    private exchangeRateService: ExchangeRateService,
    private activityLogService: ActivityLogService,
    private route: ActivatedRoute,
    private router: Router,
    private exportService: ExportService,
    private cdr: ChangeDetectorRef,
    private fb: FormBuilder,
  ) {
    this.orderForm = this.fb.group({
      customerId: [null, [Validators.required]],
      orderDate: ['', [Validators.required]],
      currency: [this.companyBaseCurrency, [Validators.required]],
      fulfillmentLocationId: [null],
    });

    this.itemForm = this.fb.group({
      productId: [null, [Validators.required]],
      quantity: [1, [Validators.required, Validators.min(0.000001)]],
    });
  }

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();
    this.route.queryParamMap.subscribe((params) => {
      const focusId = Number(params.get('focus'));
      this.focusedOrderId = Number.isInteger(focusId) && focusId > 0 ? focusId : null;

      if (this.focusedOrderId !== null) {
        this.searchTerm = '';
        this.selectedStatus = 'All';
        this.selectedPaymentStatus = 'All';
        this.selectedSort = 'oldest';
        this.selectedCustomerId = null;
        this.expandedOrderId = this.focusedOrderId;
        this.focusNotice = '';
      }

      this.cdr.detectChanges();
    });
    this.loadPageData();

    this.itemForm.get('productId')?.valueChanges.subscribe((productId) => {
      this.updateSelectedProductStock(productId);
    });
    this.orderForm.get('currency')?.valueChanges.subscribe(() => {
      this.repriceOrderItemsForCurrency();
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
    if (!this.showAddForm || this.isSaving) {
      return false;
    }

    return this.orderForm.dirty || this.itemForm.dirty || this.orderItems.length > 0;
  }

  getTodayDate(): string {
    return new Date().toISOString().split('T')[0];
  }

  get isSales(): boolean {
    return this.currentUser?.role === 'Sales';
  }

  get showProductionColumn(): boolean {
    return ['Admin', 'Manager'].includes(this.currentUser?.role ?? '');
  }

  canViewOrder(order: Order): boolean {
    return !!this.currentUser && !!order;
  }

  getCreatedByUserName(createdByUserId: number): string {
    const user = this.users.find((item) => item.id === createdByUserId);

    if (!user) {
      return `User #${createdByUserId}`;
    }

    return user.name;
  }

  loadPageData(): void {
    this.isLoading = true;
    this.loadError = '';
    this.deleteError = '';
    this.customerLookupError = '';

    forkJoin({
      users: this.userService.getUserLookup(),
      orders: this.orderService.getOrders(),
      customers: this.customerService.getCustomerLookup().pipe(
        catchError((error) => {
          this.customerLookupError = getApiErrorMessage(
            error,
            'Customer lookup could not be loaded.',
          );
          return of<Customer[]>([]);
        }),
      ),
      products: this.itemService.getItems('Product'),
      productionJobs: this.showProductionColumn
        ? this.productionJobService.getProductionJobs().pipe(catchError(() => of<ProductionJob[]>([])))
        : of<ProductionJob[]>([]),
      tasks: this.showProductionColumn
        ? this.taskService.getTasks().pipe(catchError(() => of<Task[]>([])))
        : of<Task[]>([]),
      returns: this.returnService.getReturns().pipe(catchError(() => of([]))),
      shipments: this.shipmentService.getShipments().pipe(catchError(() => of([]))),
      stockLocations: this.stockLocationService.getLocationLookup().pipe(catchError(() => of([]))),
      exchangeRates: this.exchangeRateService.getExchangeRates(),
    }).subscribe({
      next: ({
        users,
        orders,
        customers,
        products,
        productionJobs,
        tasks,
        returns,
        shipments,
        stockLocations,
        exchangeRates,
      }) => {
        this.users = [...users];
        this.orders = [...orders];
        this.stockLocations = stockLocations.filter((location) => location.status === 'Active');
        this.exchangeRates = [...exchangeRates];
        this.customers = this.getRoleVisibleCustomers(customers);
        this.products = [...products];
        this.tasks = [...tasks];
        this.productionJobsByOrderId = this.buildProductionJobsByOrderId(productionJobs);
        this.tasksByProductionJobId = this.buildTasksByProductionJobId(tasks);
        this.returnsByOrderId = this.buildReturnsByOrderId(returns);
        this.shipmentsByOrderId = this.buildShipmentsByOrderId(shipments);
        this.updateFocusedOrderState();
        this.isLoading = false;
        if (this.expandedOrderId !== null) {
          this.loadOrderActivity(this.expandedOrderId);
          this.loadOrderRequests(this.expandedOrderId);
        }
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.handleLoadError(error, 'Failed to load orders page.');
      },
    });
  }

  buildProductionJobsByOrderId(productionJobs: ProductionJob[]): Map<number, ProductionJob[]> {
    const jobsByOrderId = new Map<number, ProductionJob[]>();

    for (const job of productionJobs) {
      const relatedOrderIds = this.getProductionJobRelatedOrderIds(job);

      for (const orderId of relatedOrderIds) {
        const linkedJobs = jobsByOrderId.get(orderId) ?? [];
        linkedJobs.push(job);
        jobsByOrderId.set(orderId, linkedJobs);
      }
    }

    return jobsByOrderId;
  }

  getProductionJobRelatedOrderIds(job: ProductionJob): number[] {
    const relatedOrderIds = (job.relatedOrders ?? [])
      .map((order) => Number(order.orderId))
      .filter((orderId) => Number.isInteger(orderId) && orderId > 0);

    if (relatedOrderIds.length > 0) {
      return Array.from(new Set(relatedOrderIds));
    }

    return job.orderId != null ? [Number(job.orderId)] : [];
  }

  getLinkedProductionJobs(orderId: number): ProductionJob[] {
    return this.productionJobsByOrderId.get(orderId) ?? [];
  }

  getLinkedProductionJob(orderId: number): ProductionJob | null {
    return this.getLinkedProductionJobs(orderId)[0] ?? null;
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

  buildReturnsByOrderId(returns: CustomerReturn[]): Map<number, CustomerReturn[]> {
    const returnsByOrderId = new Map<number, CustomerReturn[]>();

    returns.forEach((customerReturn) => {
      const linkedReturns = returnsByOrderId.get(customerReturn.orderId) ?? [];
      linkedReturns.push(customerReturn);
      returnsByOrderId.set(customerReturn.orderId, linkedReturns);
    });

    return returnsByOrderId;
  }

  getOrderReturns(orderId: number): CustomerReturn[] {
    return this.returnsByOrderId.get(orderId) ?? [];
  }

  getOrderReturnedQuantity(orderId: number): number {
    return this.getOrderReturns(orderId)
      .filter((customerReturn) => !['Rejected', 'Cancelled'].includes(customerReturn.status))
      .reduce(
        (sum, customerReturn) =>
          sum +
          customerReturn.lineItems.reduce(
            (lineSum, line) => lineSum + line.returnQuantity,
            0,
          ),
        0,
      );
  }

  getActiveReturnCount(orderId: number): number {
    return this.getOrderReturns(orderId).filter((customerReturn) =>
      ['Requested', 'Approved', 'Received'].includes(customerReturn.status),
    ).length;
  }

  createReturnForOrder(order: Order): void {
    this.router.navigate(['/returns'], { queryParams: { orderId: order.id } });
  }

  getLinkedTaskCount(productionJobId: number): number {
    return this.tasksByProductionJobId.get(productionJobId)?.length ?? 0;
  }

  getCompletedLinkedTaskCount(productionJobId: number): number {
    return (
      this.tasksByProductionJobId
        .get(productionJobId)
        ?.filter((task) => task.status === 'Completed').length ?? 0
    );
  }

  getRelatedTasksForOrder(order: Order): Task[] {
    const linkedProductionJobIds = new Set(
      this.getLinkedProductionJobs(order.id).map((job) => job.id),
    );
    const relatedTasks = new Map<number, Task>();

    for (const task of this.tasks) {
      const isDirectlyLinked = task.orderId === order.id;
      const isLinkedThroughProduction =
        task.productionJobId != null && linkedProductionJobIds.has(task.productionJobId);

      if (isDirectlyLinked || isLinkedThroughProduction) {
        relatedTasks.set(task.id, task);
      }
    }

    return Array.from(relatedTasks.values());
  }

  getActiveRelatedTasksForOrder(order: Order): Task[] {
    return this.getRelatedTasksForOrder(order).filter(
      (task) => !['Completed', 'Cancelled'].includes(task.status),
    );
  }

  orderHasPreparedStockForCancel(order: Order | null): boolean {
    return order?.status === 'Ready to Ship' && !order.preparedStockReversedAt;
  }

  getProductionJobsToCancel(order: Order | null): ProductionJob[] {
    if (!order) {
      return [];
    }

    return this.getLinkedProductionJobs(order.id).filter(
      (job) => !['Completed', 'Cancelled'].includes(job.status),
    );
  }

  getCompletedProductionJobsKeptOnCancel(order: Order | null): ProductionJob[] {
    if (!order) {
      return [];
    }

    return this.getLinkedProductionJobs(order.id).filter((job) => job.status === 'Completed');
  }

  getProductionJobsWithMaterialsToReverse(order: Order | null): ProductionJob[] {
    return this.getProductionJobsToCancel(order).filter(
      (job) => job.status === 'In Progress',
    );
  }

  getRelatedTaskCount(order: Order): number {
    return this.getRelatedTasksForOrder(order).length;
  }

  getCompletedRelatedTaskCount(order: Order): number {
    return this.getRelatedTasksForOrder(order).filter((task) => task.status === 'Completed').length;
  }

  getIncompleteRelatedTaskCount(order: Order): number {
    return this.getRelatedTaskCount(order) - this.getCompletedRelatedTaskCount(order);
  }

  getOrderReadinessMessages(order: Order): string[] {
    const reasons: string[] = [];
    const visibleStatus = this.getOrderDisplayStatus(order);

    if (visibleStatus === 'Pending') {
      reasons.push('Mark Ready to Ship is available because this order has no production.');
    } else if (visibleStatus === 'Pending Production') {
      reasons.push('Waiting for production jobs to start.');
    } else if (visibleStatus === 'In Production') {
      reasons.push('Waiting for production jobs to complete.');
    } else if (visibleStatus === 'Production Done') {
      reasons.push('Production is done. Mark Ready to Ship when the order is checked and prepared.');
    } else if (visibleStatus === 'Ready to Ship') {
      reasons.push(order.hasActiveShipment ? 'Waiting for shipment progress.' : 'Ready to create shipment.');
    } else if (visibleStatus === 'Shipped') {
      reasons.push('Waiting for delivery.');
    } else if (visibleStatus === 'Delivered') {
      reasons.push(
        this.getOrderPaymentStatus(order) === 'Paid'
          ? 'Complete Order is available after payment and delivery.'
          : 'Complete Order will be available after the order is fully paid.',
      );
    } else if (visibleStatus === 'Completed') {
      reasons.push('Order is finalized.');
    } else if (visibleStatus === 'Cancelled') {
      reasons.push('Order is cancelled.');
    }

    return reasons;
  }

  loadOrders(): void {
    forkJoin({
      orders: this.orderService.getOrders(),
      shipments: this.shipmentService.getShipments(),
    }).subscribe({
      next: ({ orders, shipments }) => {
        this.orders = [...orders];
        this.shipmentsByOrderId = this.buildShipmentsByOrderId(shipments);
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading orders:', error);
      },
    });
  }

  loadCustomers(): void {
    this.customerLookupError = '';
    this.customerService.getCustomerLookup().subscribe({
      next: (data) => {
        this.customers = this.getRoleVisibleCustomers(data);
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.customerLookupError = getApiErrorMessage(
          error,
          'Customer lookup could not be loaded.',
        );
        this.customers = [];
        this.cdr.detectChanges();
      },
    });
  }

  loadProducts(): void {
    this.itemService.getItems('Product').subscribe({
      next: (data) => {
        this.products = [...data];
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading products:', error);
      },
    });
  }

  loadUsers(): void {
    this.userService.getUserLookup().subscribe({
      next: (data) => {
        this.users = [...data];
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading users:', error);
      },
    });
  }

  get filteredOrders(): Order[] {
    const term = this.searchTerm.toLowerCase().trim();

    const filteredOrders = this.orders
      .filter((order) => this.canViewOrder(order))
      .filter((order) => {
        const displayStatus = this.getOrderDisplayStatus(order);
        const matchesStatus = this.selectedStatus === 'All' || displayStatus === this.selectedStatus;
        const matchesPaymentStatus =
          this.selectedPaymentStatus === 'All' ||
          this.getOrderPaymentStatus(order) === this.selectedPaymentStatus;
        const matchesCustomer =
          this.selectedCustomerId === null || order.customerId === this.selectedCustomerId;
        const matchesLocation =
          this.selectedLocationId === 'All' ||
          order.fulfillmentLocationId === Number(this.selectedLocationId);

        if (!term) {
          return matchesStatus && matchesPaymentStatus && matchesCustomer && matchesLocation;
        }

        const matchesSearch =
          order.orderNumber.toLowerCase().includes(term) ||
          order.customerName.toLowerCase().includes(term) ||
          this.getOrderLocationName(order).toLowerCase().includes(term) ||
          displayStatus.toLowerCase().includes(term) ||
          this.getCreatedByUserName(order.createdByUserId).toLowerCase().includes(term);

        return matchesStatus && matchesPaymentStatus && matchesCustomer && matchesLocation && matchesSearch;
      });

    return this.sortOrders(filteredOrders);
  }

  private sortOrders(orders: Order[]): Order[] {
    const indexedOrders = orders.map((order, index) => ({ order, index }));

    indexedOrders.sort((left, right) => {
      let comparison = 0;

      switch (this.selectedSort) {
        case 'newest':
          comparison = this.getOrderTime(right.order) - this.getOrderTime(left.order);
          break;
        case 'total-asc':
          comparison = Number(left.order.totalAmount ?? 0) - Number(right.order.totalAmount ?? 0);
          break;
        case 'total-desc':
          comparison = Number(right.order.totalAmount ?? 0) - Number(left.order.totalAmount ?? 0);
          break;
        case 'customer-asc':
          comparison = left.order.customerName.localeCompare(right.order.customerName);
          break;
        case 'customer-desc':
          comparison = right.order.customerName.localeCompare(left.order.customerName);
          break;
        case 'oldest':
        default:
          comparison = this.getOrderTime(left.order) - this.getOrderTime(right.order);
          break;
      }

      return comparison || left.index - right.index;
    });

    return indexedOrders.map((entry) => entry.order);
  }

  private getOrderTime(order: Order): number {
    const createdAt = order.createdAt ? new Date(order.createdAt).getTime() : Number.NaN;

    if (!Number.isNaN(createdAt)) {
      return createdAt;
    }

    const orderDate = new Date(order.orderDate).getTime();

    if (!Number.isNaN(orderDate)) {
      return orderDate + Number(order.id ?? 0);
    }

    return Number(order.id ?? 0);
  }

  exportOrders(): void {
    const columns = [
      {
        label: 'Order number',
        value: (order: Order) => order.orderNumber,
      },
      {
        label: 'Customer',
        value: (order: Order) => order.customerName,
      },
      {
        label: 'Created by',
        value: (order: Order) => this.getCreatedByUserName(order.createdByUserId),
      },
      {
        label: 'Order date',
        value: (order: Order) => formatDisplayDate(order.orderDate),
      },
      {
        label: 'Location',
        value: (order: Order) => this.getOrderLocationName(order),
      },
      {
        label: 'Status',
        value: (order: Order) => this.getOrderDisplayStatus(order),
      },
      {
        label: 'Items',
        value: (order: Order) => order.items.length,
      },
      {
        label: 'Item summary',
        value: (order: Order) =>
          order.items
            .map(
              (item) =>
                `${item.productName}: ${this.formatQuantity(item.quantity, item.productUnit)} at ${this.formatMoney(item.unitPrice, item.currency ?? order.currency)}`,
            )
            .join(' | '),
      },
      {
        label: 'Total amount',
        value: (order: Order) =>
          this.formatMoney(order.totalAmount, order.currency),
      },
    ];

    if (this.showProductionColumn) {
      columns.push(
        {
          label: 'Production job',
          value: (order: Order) => {
            const jobs = this.getLinkedProductionJobs(order.id);
            return jobs.length > 0
              ? jobs.map((job) => job.jobNumber).join(' | ')
              : 'No production job';
          },
        },
        {
          label: 'Production status',
          value: (order: Order) => {
            const jobs = this.getLinkedProductionJobs(order.id);
            return jobs.length > 0 ? jobs.map((job) => `${job.jobNumber}: ${job.status}`).join(' | ') : '-';
          },
        },
        {
          label: 'Production due date',
          value: (order: Order) => {
            const jobs = this.getLinkedProductionJobs(order.id);
            return jobs.length > 0
              ? jobs.map((job) => `${job.jobNumber}: ${formatDisplayDate(job.dueDate)}`).join(' | ')
              : '-';
          },
        },
        {
          label: 'Task progress',
          value: (order: Order) =>
            `${this.getCompletedRelatedTaskCount(order)} complete / ${this.getIncompleteRelatedTaskCount(order)} open`,
        },
        {
          label: 'Next step',
          value: (order: Order) =>
            this.getOrderReadinessMessages(order).join(' '),
        },
      );
    }

    this.exportService.exportRows('orders', this.filteredOrders, columns);
  }

  openOrderPrint(orderId: number): void {
    const printUrl = this.router.serializeUrl(this.router.createUrlTree(['/print/orders', orderId]));

    window.open(printUrl, '_blank', 'noopener');
  }

  get orderTotal(): number {
    return this.orderItems.reduce((sum, item) => sum + item.lineTotal, 0);
  }

  formatQuantity(value: number | null | undefined, unit: string | null | undefined): string {
    return formatQuantityWithUnit(value, unit);
  }

  buildShipmentsByOrderId(shipments: Shipment[]): Map<number, Shipment[]> {
    const shipmentsByOrderId = new Map<number, Shipment[]>();

    shipments.forEach((shipment) => {
      const linkedShipments = shipmentsByOrderId.get(shipment.orderId) ?? [];
      linkedShipments.push(shipment);
      shipmentsByOrderId.set(shipment.orderId, linkedShipments);
    });

    return shipmentsByOrderId;
  }

  getLinkedShipments(orderId: number): Shipment[] {
    return this.shipmentsByOrderId.get(orderId) ?? [];
  }

  getOrderDisplayStatus(order: Order): string {
    return order.visibleStatus || order.status;
  }

  getOrderDisplayStatusClass(order: Order): string {
    switch (this.getOrderDisplayStatus(order)) {
      case 'Pending Production':
        return 'pending';
      case 'In Production':
      case 'Ready to Ship':
      case 'Shipped':
        return 'in-progress';
      case 'Production Done':
        return 'approved';
      case 'Delivered':
      case 'Completed':
        return 'completed';
      case 'Cancelled':
        return 'cancelled';
      default:
        return 'pending';
    }
  }

  getOrderShipmentNote(order: Order): string {
    const shipment = this.getPrimaryShipment(order.id);

    if (order.hasShipmentIssue || shipment?.status === 'Failed / Issue') {
      return 'Delivery issue';
    }

    if (shipment?.status === 'Cancelled') {
      return 'Shipment cancelled';
    }

    if (shipment?.status === 'Draft') {
      return 'Shipment created';
    }

    return '';
  }

  isOrderStockPrepared(order: Order): boolean {
    return (
      order.status === 'Ready to Ship' ||
      order.status === 'Completed' ||
      ['Ready to Ship', 'Shipped', 'Delivered', 'Completed'].includes(this.getOrderDisplayStatus(order))
    );
  }

  getOrderPaymentStatus(order: Order): 'Not paid' | 'Partially paid' | 'Paid' {
    if (order.paymentStatus) {
      return order.paymentStatus;
    }

    const paidAmount = this.getOrderPaidAmount(order);
    const totalAmount = Number(order.totalAmount ?? 0);

    if (paidAmount <= 0) {
      return 'Not paid';
    }

    return paidAmount + 0.000001 >= totalAmount ? 'Paid' : 'Partially paid';
  }

  shouldShowOrderPaymentBadge(order: Order): boolean {
    return this.getOrderDisplayStatus(order) !== 'Completed';
  }

  getOrderPaymentBadgeClass(order: Order): string {
    const status = this.getOrderPaymentStatus(order);

    if (status === 'Paid') {
      return 'paid';
    }

    if (status === 'Partially paid') {
      return 'partial';
    }

    return 'unpaid';
  }

  getOrderPaymentRecords(order: Order): FinancialRecord[] {
    return (order.paymentHistory ?? []).filter(
      (record) =>
        record.sourceType === 'Order' &&
        record.sourceId === order.id &&
        record.type === 'Income',
    );
  }

  getActiveOrderPaymentRecords(order: Order): FinancialRecord[] {
    return this.getOrderPaymentRecords(order).filter(
      (record) => record.status !== 'Cancelled',
    );
  }

  getOrderPaidAmount(order: Order): number {
    if (typeof order.paidAmount === 'number') {
      return Math.round(order.paidAmount * 100) / 100;
    }

    return Math.round(
      this.getActiveOrderPaymentRecords(order).reduce((sum, record) => {
        if ((record.currency || order.currency) !== order.currency) {
          return sum;
        }

        return sum + Number(record.amount ?? 0);
      }, 0) * 100,
    ) / 100;
  }

  getOrderRemainingAmount(order: Order): number {
    if (typeof order.remainingAmount === 'number') {
      return Math.max(0, Math.round(order.remainingAmount * 100) / 100);
    }

    return Math.max(
      0,
      Math.round((Number(order.totalAmount ?? 0) - this.getOrderPaidAmount(order)) * 100) / 100,
    );
  }

  canManageOrderPayments(): boolean {
    return (
      this.authService.canEditModule('orders') &&
      (this.currentUser?.role === 'Admin' || this.currentUser?.role === 'Manager')
    );
  }

  canRecordPayment(order: Order): boolean {
    return (
      this.canManageOrderPayments() &&
      order.status !== 'Cancelled' &&
      this.getOrderRemainingAmount(order) > 0
    );
  }

  canMarkReadyToShip(order: Order): boolean {
    return (
      this.canEditOrder(order) &&
      order.status !== 'Cancelled' &&
      order.status !== 'Completed' &&
      order.canMarkReadyToShip === true
    );
  }

  canCreateShipmentForOrder(order: Order): boolean {
    return (
      this.canEditOrder(order) &&
      this.getOrderDisplayStatus(order) === 'Ready to Ship' &&
      !this.getPrimaryShipment(order.id)
    );
  }

  canCompleteOrder(order: Order): boolean {
    return (
      this.canEditOrder(order) &&
      order.status !== 'Cancelled' &&
      order.status !== 'Completed' &&
      this.getOrderPaymentStatus(order) === 'Paid' &&
      this.getOrderDisplayStatus(order) === 'Delivered' &&
      order.canCompleteOrder !== false
    );
  }

  canCancelOrder(order: Order): boolean {
    return (
      this.canEditOrder(order) &&
      order.status !== 'Cancelled' &&
      order.status !== 'Completed' &&
      !this.getPrimaryShipment(order.id) &&
      this.getActiveOrderPaymentRecords(order).length === 0 &&
      this.getOrderReturns(order.id).length === 0
    );
  }

  canUndoCancelOrder(order: Order): boolean {
    return (
      this.canEditOrder(order) &&
      order.status === 'Cancelled' &&
      !!order.cancellationPreviousStatus &&
      order.cancellationPreviousStatus !== 'Completed'
    );
  }

  canDeleteOrder(order: Order): boolean {
    return this.canEditOrder(order) && order.status === 'Cancelled';
  }

  openReadyModal(order: Order): void {
    if (!this.canMarkReadyToShip(order)) {
      return;
    }

    this.clearOrderActionModals();
    this.readyOrder = order;
    this.readyError = '';
    this.cdr.detectChanges();
  }

  closeReadyModal(): void {
    this.readyOrder = null;
    this.readyError = '';
    this.cdr.detectChanges();
  }

  confirmMarkReadyToShip(): void {
    const order = this.readyOrder;

    if (!order || this.readyLoadingId === order.id) {
      return;
    }

    this.readyLoadingId = order.id;
    this.readyError = '';
    this.cdr.detectChanges();

    this.orderService.markReadyToShip(order.id).pipe(
      finalize(() => {
        this.readyLoadingId = null;
        this.cdr.detectChanges();
      }),
    ).subscribe({
      next: (response) => {
        const replaced = this.replaceOrder(response.order);
        this.paymentActionSuccess = response.message;
        this.clearOrderActionModals();

        if (
          !replaced ||
          !response.order.visibleStatus ||
          response.order.canMarkReadyToShip === undefined ||
          response.order.canCreateShipment === undefined ||
          response.order.canCompleteOrder === undefined
        ) {
          this.loadOrders();
        }

        this.loadOrderActivity(order.id);
        this.loadProducts();
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.readyError = getApiErrorMessage(error, 'Could not mark this order ready to ship.');
        this.cdr.detectChanges();
      },
    });
  }

  openCompleteModal(order: Order): void {
    if (!this.canCompleteOrder(order)) {
      return;
    }

    this.clearOrderActionModals();
    this.completeOrderTarget = order;
    this.completeError = '';
    this.cdr.detectChanges();
  }

  closeCompleteModal(): void {
    this.completeOrderTarget = null;
    this.completeError = '';
    this.cdr.detectChanges();
  }

  confirmCompleteOrder(): void {
    const order = this.completeOrderTarget;

    if (!order || this.completeLoadingId === order.id) {
      return;
    }

    this.completeLoadingId = order.id;
    this.completeError = '';
    this.cdr.detectChanges();

    this.orderService.completeOrder(order.id).pipe(
      finalize(() => {
        this.completeLoadingId = null;
        this.cdr.detectChanges();
      }),
    ).subscribe({
      next: (response) => {
        this.replaceOrder(response.order);
        this.paymentActionSuccess = response.message;
        this.clearOrderActionModals();
        this.loadOrderActivity(order.id);
        this.loadPageData();
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.completeError = getApiErrorMessage(error, 'Could not complete this order.');
        this.cdr.detectChanges();
      },
    });
  }

  openCancelOrderModal(order: Order): void {
    if (!this.canCancelOrder(order)) {
      return;
    }

    this.clearOrderActionModals();
    this.cancelOrderTarget = order;
    this.cancelOrderReason = '';
    this.cancelOrderError = '';
    this.cdr.detectChanges();
  }

  closeCancelOrderModal(): void {
    this.cancelOrderTarget = null;
    this.cancelOrderReason = '';
    this.cancelOrderError = '';
    this.cdr.detectChanges();
  }

  confirmCancelOrder(): void {
    const order = this.cancelOrderTarget;

    if (!order || this.cancelOrderLoadingId === order.id) {
      return;
    }

    this.cancelOrderLoadingId = order.id;
    this.cancelOrderError = '';
    this.cdr.detectChanges();

    this.orderService.cancelOrder(order.id, { reason: this.cancelOrderReason }).pipe(
      finalize(() => {
        this.cancelOrderLoadingId = null;
        this.cdr.detectChanges();
      }),
    ).subscribe({
      next: (response) => {
        this.replaceOrder(response.order);
        this.paymentActionSuccess = response.message;
        this.clearOrderActionModals();
        this.loadOrderActivity(order.id);
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.cancelOrderError = getApiErrorMessage(error, 'Could not cancel this order.');
        this.cdr.detectChanges();
      },
    });
  }

  openUndoCancelOrderModal(order: Order): void {
    if (!this.canUndoCancelOrder(order)) {
      return;
    }

    this.clearOrderActionModals();
    this.undoCancelOrderTarget = order;
    this.undoCancelOrderError = '';
    this.cdr.detectChanges();
  }

  closeUndoCancelOrderModal(): void {
    this.undoCancelOrderTarget = null;
    this.undoCancelOrderError = '';
    this.cdr.detectChanges();
  }

  confirmUndoCancelOrder(): void {
    const order = this.undoCancelOrderTarget;

    if (!order || this.undoCancelOrderLoadingId === order.id) {
      return;
    }

    this.undoCancelOrderLoadingId = order.id;
    this.undoCancelOrderError = '';
    this.cdr.detectChanges();

    this.orderService.undoCancelOrder(order.id).pipe(
      finalize(() => {
        this.undoCancelOrderLoadingId = null;
        this.cdr.detectChanges();
      }),
    ).subscribe({
      next: (response) => {
        this.replaceOrder(response.order);
        this.paymentActionSuccess = response.message;
        this.clearOrderActionModals();
        this.loadOrderActivity(order.id);
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.undoCancelOrderError = getApiErrorMessage(error, 'Could not undo this cancellation.');
        this.cdr.detectChanges();
      },
    });
  }

  openDeleteOrderModal(order: Order): void {
    if (!this.canDeleteOrder(order)) {
      return;
    }

    this.clearOrderActionModals();
    this.deleteOrderTarget = order;
    this.deleteOrderError = '';
    this.cdr.detectChanges();
  }

  closeDeleteOrderModal(): void {
    this.deleteOrderTarget = null;
    this.deleteOrderError = '';
    this.cdr.detectChanges();
  }

  openPaymentModal(order: Order): void {
    if (!this.canRecordPayment(order)) {
      return;
    }

    this.clearOrderActionModals();
    this.paymentOrder = order;
    this.paymentAmount = this.getOrderRemainingAmount(order);
    this.paymentCurrency = order.currency || this.companyBaseCurrency;
    this.paymentDate = this.getTodayDate();
    this.paymentMethod = '';
    this.paymentNote = '';
    this.paymentError = '';
    this.paymentActionSuccess = '';
    this.cdr.detectChanges();
  }

  cancelPaymentModal(): void {
    this.clearOrderActionModals();
    this.cdr.detectChanges();
  }

  recordPayment(): void {
    const order = this.paymentOrder;

    if (!order || this.paymentLoadingId === order.id) {
      return;
    }

    const amount = Number(this.paymentAmount ?? 0);
    const remainingAmount = this.getOrderRemainingAmount(order);

    if (!Number.isFinite(amount) || amount <= 0) {
      this.paymentError = 'Payment amount must be greater than 0.';
      this.cdr.detectChanges();
      return;
    }

    if (amount > remainingAmount + 0.000001) {
      this.paymentError = 'Payment amount cannot be greater than the remaining amount.';
      this.cdr.detectChanges();
      return;
    }

    if (!this.paymentDate) {
      this.paymentError = 'Payment date is required.';
      this.cdr.detectChanges();
      return;
    }

    this.paymentCurrency = order.currency || this.companyBaseCurrency;
    this.paymentLoadingId = order.id;
    this.paymentError = '';
    this.cdr.detectChanges();

    this.orderService.recordPayment(order.id, {
      amount,
      currency: this.paymentCurrency,
      paymentDate: this.paymentDate,
      paymentMethod: this.paymentMethod,
      note: this.paymentNote,
    }).subscribe({
      next: (response) => {
        this.replaceOrder(response.order);
        this.paymentActionSuccess = response.message;
        this.paymentLoadingId = null;
        this.cancelPaymentModal();
        this.loadOrderActivity(order.id);
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.paymentError = getApiErrorMessage(error, 'Could not record this payment.');
        this.paymentLoadingId = null;
        this.cdr.detectChanges();
      },
    });
  }

  openCancelPaymentModal(order: Order, record: FinancialRecord): void {
    if (!this.canManageOrderPayments() || record.status === 'Cancelled') {
      return;
    }

    this.clearOrderActionModals();
    this.cancelPaymentOrder = order;
    this.cancelPaymentRecord = record;
    this.cancelPaymentError = '';
    this.paymentActionSuccess = '';
    this.cdr.detectChanges();
  }

  closeCancelPaymentModal(): void {
    this.cancelPaymentOrder = null;
    this.cancelPaymentRecord = null;
    this.cancelPaymentError = '';
    this.cdr.detectChanges();
  }

  confirmCancelPayment(): void {
    const order = this.cancelPaymentOrder;
    const record = this.cancelPaymentRecord;

    if (!order || !record || this.cancelPaymentLoadingId === record.id) {
      return;
    }

    this.cancelPaymentLoadingId = record.id;
    this.cancelPaymentError = '';
    this.cdr.detectChanges();

    this.orderService.cancelPayment(order.id, record.id).subscribe({
      next: (response) => {
        this.replaceOrder(response.order);
        this.paymentActionSuccess = response.message;
        this.cancelPaymentLoadingId = null;
        this.closeCancelPaymentModal();
        this.loadOrderActivity(order.id);
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.cancelPaymentError = getApiErrorMessage(error, 'Could not cancel this payment.');
        this.cancelPaymentLoadingId = null;
        this.cdr.detectChanges();
      },
    });
  }

  getOrderItemsSummary(order: Order): string {
    return order.items
      .map((item) => `${item.productName} x ${this.formatQuantity(item.quantity, item.productUnit)}`)
      .join(', ');
  }

  formatPaymentDateTime(value: string | null | undefined): string {
    if (!value) {
      return '-';
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return value;
    }

    return date.toLocaleString();
  }

  openShipmentForOrder(order: Order): void {
    this.router.navigate(['/shipments'], { queryParams: { orderId: order.id } });
  }

  formatMoney(value: number | null | undefined, currency?: string | null): string {
    return formatDisplayCurrencyMoney(value, currency, this.orderCurrency);
  }

  formatConvertedFrom(
    originalUnitPrice?: number | null,
    originalCurrency?: string | null,
  ): string {
    if (originalUnitPrice == null || !originalCurrency) {
      return '';
    }

    return `Converted from ${this.formatMoney(originalUnitPrice, originalCurrency)}`;
  }

  get orderCurrency(): string {
    return String(this.orderForm.get('currency')?.value ?? 'TRY');
  }

  get companyBaseCurrency(): SupportedCurrency {
    return normalizeDisplayCurrency(
      this.currentUser?.company?.baseCurrency ??
        this.authService.getCurrentUser()?.company?.baseCurrency,
      'TRY',
    ) as SupportedCurrency;
  }

  private convertMoney(
    amount: number,
    fromCurrency?: string | null,
    toCurrency?: string | null,
    effectiveDate?: string | null,
  ): { amount: number; rate: number; missing: false } | { missing: true } {
    const sourceCurrency = normalizeDisplayCurrency(fromCurrency, 'TRY');
    const targetCurrency = normalizeDisplayCurrency(toCurrency, 'TRY');

    if (sourceCurrency === targetCurrency) {
      return { amount: Math.round(Number(amount ?? 0) * 100) / 100, rate: 1, missing: false };
    }

    const rate = this.findExchangeRate(sourceCurrency, targetCurrency, effectiveDate);

    if (!rate) {
      return { missing: true };
    }

    return {
      amount: Math.round(Number(amount ?? 0) * rate.rate * 100) / 100,
      rate: rate.rate,
      missing: false,
    };
  }

  private findExchangeRate(
    fromCurrency: string,
    toCurrency: string,
    effectiveDate?: string | null,
  ): ExchangeRate | null {
    const date = effectiveDate || new Date().toISOString().slice(0, 10);

    return (
      this.exchangeRates
        .filter(
          (rate) =>
            rate.fromCurrency === fromCurrency &&
            rate.toCurrency === toCurrency &&
            rate.effectiveDate <= date,
        )
        .sort((left, right) => {
          const dateCompare = right.effectiveDate.localeCompare(left.effectiveDate);
          return dateCompare !== 0 ? dateCompare : right.id - left.id;
        })[0] ?? null
    );
  }

  private repriceOrderItemsForCurrency(): void {
    if (this.orderItems.length === 0) {
      return;
    }

    const targetCurrency = this.orderCurrency;
    const orderDate = String(this.orderForm.get('orderDate')?.value ?? '');
    const repricedItems: OrderItem[] = [];

    for (const orderItem of this.orderItems) {
      const product = this.products.find((item) => item.id === orderItem.productId);

      if (!product) {
        repricedItems.push(orderItem);
        continue;
      }

      const productCurrency = product.priceCurrency ?? 'TRY';
      const conversion = this.convertMoney(
        product.price,
        productCurrency,
        targetCurrency,
        orderDate,
      );

      if (conversion.missing) {
        this.formError = `Exchange rate from ${productCurrency} to ${targetCurrency} is missing.`;
        this.cdr.detectChanges();
        return;
      }

      repricedItems.push({
        ...orderItem,
        unitPrice: conversion.amount,
        lineTotal: Math.round(orderItem.quantity * conversion.amount * 100) / 100,
        currency: targetCurrency,
        originalUnitPrice: productCurrency === targetCurrency ? null : product.price,
        originalCurrency: productCurrency === targetCurrency ? null : productCurrency,
      });
    }

    this.formError = '';
    this.orderItems = repricedItems;
    this.orderForm.markAsDirty();
    this.cdr.detectChanges();
  }

  getDefaultLocationId(): number | null {
    return this.stockLocations.find((location) => location.isDefault)?.id ?? this.stockLocations[0]?.id ?? null;
  }

  getSelectedFulfillmentLocationId(): number | null {
    return Number(this.orderForm.get('fulfillmentLocationId')?.value) || this.getDefaultLocationId();
  }

  getLocationName(locationId: number | null | undefined): string {
    if (locationId == null) {
      return this.stockLocations.find((location) => location.isDefault)?.name ?? 'Default location';
    }

    return this.stockLocations.find((location) => location.id === locationId)?.name ?? 'Selected warehouse';
  }

  getOrderLocationName(order: Order): string {
    if (order.fulfillmentLocationId != null) {
      return this.getLocationName(order.fulfillmentLocationId);
    }

    return order.fulfillmentLocationName || this.getLocationName(null);
  }

  getSelectedProduct(): Item | undefined {
    const productId = Number(this.itemForm.get('productId')?.value);
    return this.products.find((product) => product.id === productId);
  }

  getAvailableStockForSelectedProduct(): number {
    const selectedProduct = this.getSelectedProduct();

    if (!selectedProduct) {
      return 0;
    }

    const alreadyAddedQuantity = this.orderItems
      .filter((item) => item.productId === selectedProduct.id)
      .reduce((sum, item) => sum + item.quantity, 0);

    return selectedProduct.stock - alreadyAddedQuantity;
  }

  updateSelectedProductStock(productId: unknown): void {
    const quantityControl = this.itemForm.get('quantity');
    const product = this.products.find((item) => item.id === Number(productId));

    if (!product || !quantityControl) {
      this.selectedProductStock = null;
      quantityControl?.setValidators([Validators.required, Validators.min(0.000001)]);
      quantityControl?.updateValueAndValidity();
      this.cdr.detectChanges();
      return;
    }

    const availableStock = this.getAvailableStockForSelectedProduct();
    this.selectedProductStock = availableStock;

    quantityControl.setValidators([Validators.required, Validators.min(0.000001)]);
    quantityControl.updateValueAndValidity();

    this.cdr.detectChanges();
  }

  getSelectedProductStockReadiness(): OrderStockReadiness | null {
    const selectedProduct = this.getSelectedProduct();
    const rawQuantity = Number(this.itemForm.get('quantity')?.value);

    if (!selectedProduct || !Number.isFinite(rawQuantity) || rawQuantity <= 0) {
      return null;
    }

    const normalizedQuantity = normalizeQuantityForUnit(rawQuantity, selectedProduct.unit);
    const alreadyAddedQuantity = this.orderItems
      .filter((item) => item.productId === selectedProduct.id)
      .reduce((sum, item) => sum + item.quantity, 0);

    return this.getStockReadiness(
      selectedProduct,
      normalizeQuantityForUnit(alreadyAddedQuantity + normalizedQuantity, selectedProduct.unit),
      this.getSelectedFulfillmentLocationId(),
    );
  }

  getOrderItemStockReadiness(item: OrderItem): OrderStockReadiness | null {
    const product = this.products.find((productItem) => productItem.id === item.productId);

    if (!product) {
      return null;
    }

    return this.getStockReadiness(product, item.quantity, this.getSelectedFulfillmentLocationId());
  }

  getOrderDetailsStockReadiness(order: Order, item: OrderItem): OrderStockReadiness | null {
    const product = this.products.find((productItem) => productItem.id === item.productId);

    if (!product) {
      return null;
    }

    return this.getStockReadiness(
      product,
      item.quantity,
      order.fulfillmentLocationId ?? this.getDefaultLocationId(),
    );
  }

  getOrderProductionAssignedQuantity(order: Order, item: OrderItem): number {
    return this.getLinkedProductionJobs(order.id)
      .filter((job) => job.status !== 'Cancelled')
      .reduce((sum, job) => {
        const matchingLines = (job.outputLines ?? []).filter((line) => line.itemId === item.productId);

        return (
          sum +
          matchingLines.reduce((lineSum, line) => {
            const allocations = line.allocations ?? [];

            if (allocations.length > 0) {
              return (
                lineSum +
                allocations
                  .filter((allocation) => allocation.orderId === order.id)
                  .reduce((allocationSum, allocation) => allocationSum + allocation.quantity, 0)
              );
            }

            return lineSum + line.quantity;
          }, 0)
        );
      }, 0);
  }

  getOrderProductionRemainingQuantity(order: Order, item: OrderItem): number {
    return Math.max(item.quantity - this.getOrderProductionAssignedQuantity(order, item), 0);
  }

  getOrderStockWarnings(): OrderStockReadiness[] {
    const quantitiesByProduct = new Map<number, number>();

    for (const item of this.orderItems) {
      quantitiesByProduct.set(
        item.productId,
        normalizeQuantityForUnit(
          (quantitiesByProduct.get(item.productId) ?? 0) + item.quantity,
          item.productUnit,
        ),
      );
    }

    return Array.from(quantitiesByProduct.entries())
      .map(([productId, quantity]) => {
        const product = this.products.find((productItem) => productItem.id === productId);
        return product ? this.getStockReadiness(product, quantity, this.getSelectedFulfillmentLocationId()) : null;
      })
      .filter((readiness): readiness is OrderStockReadiness => readiness !== null && !readiness.hasEnoughHere);
  }

  hasOrderStockWarnings(): boolean {
    return this.getOrderStockWarnings().length > 0;
  }

  getOrderStockWarningConfirmationMessage(warnings: OrderStockReadiness[]): string {
    const lines = warnings
      .map(
        (warning) =>
          `${warning.productName} at ${warning.locationName}: available ${this.formatQuantity(
            warning.availableHere,
            warning.unit,
          )}, needed ${this.formatQuantity(warning.requestedQuantity, warning.unit)}, missing ${this.formatQuantity(
            warning.missingQuantity,
            warning.unit,
          )}.`,
      )
      .join('\n');

    return `Some products do not have enough stock in the selected warehouse. You can still save the order, but it cannot be completed until stock is transferred, produced, or added.\n\n${lines}\n\nContinue saving anyway?`;
  }

  canManageStockTransfers(): boolean {
    return this.currentUser?.role === 'Admin' || this.currentUser?.role === 'Manager';
  }

  canOpenStockTransferShortcut(readiness: OrderStockReadiness): boolean {
    return this.canManageStockTransfers() && !readiness.hasEnoughHere && readiness.enoughLocation !== null;
  }

  openStockTransferShortcut(readiness: OrderStockReadiness): void {
    if (!this.canOpenStockTransferShortcut(readiness) || !readiness.enoughLocation) {
      return;
    }

    // A full transfer request workflow is intentionally left for a later roadmap phase.
    this.router.navigate(['/stock-transfers'], {
      queryParams: {
        itemId: readiness.productId,
        fromLocationId: readiness.enoughLocation.locationId,
        toLocationId: readiness.locationId,
        quantity: readiness.missingQuantity,
      },
    });
  }

  private getStockReadiness(
    product: Item,
    requestedQuantity: number,
    locationId: number | null,
  ): OrderStockReadiness {
    const selectedLocationId = locationId ?? this.getDefaultLocationId();
    const selectedLocationName = this.getLocationName(selectedLocationId);
    const balances = product.locationBalances ?? [];
    const activeLocations = this.stockLocations.length > 0
      ? this.stockLocations
      : balances.map((balance) => ({
          id: balance.locationId,
          name: balance.locationName,
          isDefault: balance.isDefault,
          status: balance.status,
        } as StockLocation));

    const locationBreakdown = activeLocations.map((location) => {
      const quantity = balances.find((balance) => balance.locationId === location.id)?.quantity ?? 0;

      return {
        locationId: location.id,
        locationName: location.name,
        quantity,
        hasEnough: quantity >= requestedQuantity,
        isSelected: location.id === selectedLocationId,
      };
    });

    const availableHere =
      locationBreakdown.find((location) => location.locationId === selectedLocationId)?.quantity ?? 0;
    const totalAvailable =
      balances.length > 0
        ? balances.reduce((sum, balance) => sum + balance.quantity, 0)
        : product.stock;
    const missingQuantity = Math.max(requestedQuantity - availableHere, 0);
    const enoughLocation =
      locationBreakdown.find(
        (location) => !location.isSelected && location.quantity >= missingQuantity && missingQuantity > 0,
      ) ?? null;

    return {
      productId: product.id,
      productName: product.name,
      unit: product.unit,
      locationId: selectedLocationId,
      locationName: selectedLocationName,
      requestedQuantity,
      availableHere,
      missingQuantity,
      totalAvailable,
      hasEnoughHere: missingQuantity <= 0,
      locationBreakdown,
      enoughLocation,
    };
  }

  toggleAddForm(): void {
    if (!this.canCreateOrders) {
      return;
    }

    this.showAddForm = !this.showAddForm;
    this.formError = '';
    this.deleteError = '';
    this.clearReopenRequestState();

    if (this.showAddForm) {
      this.isEditMode = false;
      this.editingOrderId = null;
      this.orderItems = [];
      this.selectedProductStock = null;

      this.orderForm.reset({
        customerId: null,
        orderDate: this.getTodayDate(),
        currency: this.companyBaseCurrency,
        fulfillmentLocationId: this.getDefaultLocationId(),
      });

      this.itemForm.reset({
        productId: null,
        quantity: 1,
      });
      this.customerSearch = '';
      this.orderForm.markAsPristine();
      this.itemForm.markAsPristine();
    } else {
      this.isEditMode = false;
      this.editingOrderId = null;
      this.orderItems = [];
      this.selectedProductStock = null;
      this.customerSearch = '';
    }

    this.cdr.detectChanges();
  }

  addItem(): void {
    this.formError = '';

    if (this.itemForm.invalid) {
      this.itemForm.markAllAsTouched();
      this.cdr.detectChanges();
      return;
    }

    const productId = Number(this.itemForm.get('productId')?.value);
    const rawQuantity = Number(this.itemForm.get('quantity')?.value);

    const selectedProduct = this.products.find((product) => product.id === productId);

    if (!selectedProduct) {
      this.formError = 'Selected product was not found.';
      this.cdr.detectChanges();
      return;
    }

    if (!isValidQuantityForUnit(rawQuantity, selectedProduct.unit)) {
      this.formError = getQuantityUnitError(selectedProduct.unit);
      this.cdr.detectChanges();
      return;
    }

    const quantity = normalizeQuantityForUnit(rawQuantity, selectedProduct.unit);
    const productCurrency = selectedProduct.priceCurrency ?? 'TRY';
    const linePriceConversion = this.convertMoney(
      selectedProduct.price,
      productCurrency,
      this.orderCurrency,
      String(this.orderForm.get('orderDate')?.value ?? ''),
    );

    if (linePriceConversion.missing) {
      this.formError = `Exchange rate from ${productCurrency} to ${this.orderCurrency} is missing.`;
      this.cdr.detectChanges();
      return;
    }

    const unitPrice = linePriceConversion.amount;
    const originalUnitPrice =
      productCurrency === this.orderCurrency ? null : selectedProduct.price;
    const originalCurrency =
      productCurrency === this.orderCurrency ? null : productCurrency;

    const existingItem = this.orderItems.find((item) => item.productId === selectedProduct.id);

    if (existingItem) {
      existingItem.quantity = normalizeQuantityForUnit(
        existingItem.quantity + quantity,
        selectedProduct.unit,
      );
      existingItem.lineTotal =
        Math.round(existingItem.quantity * existingItem.unitPrice * 100) / 100;
      existingItem.currency = this.orderCurrency;
      existingItem.originalUnitPrice = originalUnitPrice;
      existingItem.originalCurrency = originalCurrency;
    } else {
      this.orderItems.push({
        productId: selectedProduct.id,
        productName: selectedProduct.name,
        sku: selectedProduct.sku,
        productUnit: selectedProduct.unit,
        quantity,
        unitPrice,
        lineTotal: Math.round(quantity * unitPrice * 100) / 100,
        currency: this.orderCurrency,
        originalUnitPrice,
        originalCurrency,
      });
    }

    this.itemForm.reset({
      productId: null,
      quantity: 1,
    });

    this.selectedProductStock = null;
    this.orderForm.markAsDirty();
    this.cdr.detectChanges();
  }

  removeItem(index: number): void {
    const removedProductId = this.orderItems[index]?.productId ?? null;
    this.orderItems.splice(index, 1);

    const currentSelectedProductId = Number(this.itemForm.get('productId')?.value);
    if (removedProductId !== null && removedProductId === currentSelectedProductId) {
      this.updateSelectedProductStock(currentSelectedProductId);
    }

    this.cdr.detectChanges();
  }

  startEdit(order: Order): void {
    if (!this.canEditOrder(order)) {
      return;
    }

    this.showAddForm = true;
    this.isEditMode = true;
    this.editingOrderId = order.id;
    this.formError = '';
    this.deleteError = '';
    this.clearReopenRequestState(false);

    this.orderForm.patchValue(
      {
        customerId: order.customerId,
        orderDate: order.orderDate,
        currency: order.currency ?? 'TRY',
        fulfillmentLocationId: order.fulfillmentLocationId ?? this.getDefaultLocationId(),
      },
      { emitEvent: false },
    );
    const customer = this.customers.find((item) => item.id === order.customerId);
    this.customerSearch = customer ? this.getCustomerOptionLabel(customer) : order.customerName;

    this.itemForm.reset({
      productId: null,
      quantity: 1,
    });

    this.selectedProductStock = null;
    this.orderItems = order.items.map((item) => ({ ...item }));
    this.orderForm.markAsPristine();
    this.itemForm.markAsPristine();
    this.cdr.detectChanges();
  }

  saveOrder(): void {
    if (!this.currentUser) {
      this.formError = 'Please sign in again before saving this order.';
      this.cdr.detectChanges();
      return;
    }

    if (!this.isEditMode && !this.canCreateOrders) {
      this.formError = 'You do not have permission to create orders.';
      this.cdr.detectChanges();
      return;
    }

    if (this.isEditMode && this.editingOrderId !== null) {
      const existingOrder = this.orders.find((item) => item.id === this.editingOrderId);

      if (!existingOrder || !this.canEditOrder(existingOrder)) {
        this.formError = 'You do not have permission to edit this order.';
        this.cdr.detectChanges();
        return;
      }
    }

    this.formError = '';
    this.deleteError = '';

    if (this.orderForm.invalid) {
      this.orderForm.markAllAsTouched();
      this.cdr.detectChanges();
      return;
    }

    if (this.orderItems.length === 0) {
      this.formError = 'Add at least one order item.';
      this.cdr.detectChanges();
      return;
    }

    const customerId = Number(this.orderForm.get('customerId')?.value);
    const selectedCustomer = this.customers.find((customer) => customer.id === customerId);

    if (!selectedCustomer) {
      this.formError = 'Selected customer was not found.';
      this.cdr.detectChanges();
      return;
    }

    const existingOrder = this.orders.find((order) => order.id === this.editingOrderId);

    if (
      selectedCustomer.status !== 'Active' &&
      (!this.isEditMode || existingOrder?.customerId !== selectedCustomer.id)
    ) {
      this.formError = 'Choose an active customer for this order.';
      this.cdr.detectChanges();
      return;
    }

    if (!this.currentUser) {
      this.formError = 'Please sign in again before updating this order.';
      this.cdr.detectChanges();
      return;
    }

    const orderPayload: OrderPayload = {
      customerId: selectedCustomer.id,
      customerName: this.getCustomerFullName(selectedCustomer),
      orderDate: String(this.orderForm.get('orderDate')?.value ?? ''),
      currency: String(this.orderForm.get('currency')?.value ?? 'TRY') as SupportedCurrency,
      createdByUserId: existingOrder?.createdByUserId ?? this.currentUser.id,
      fulfillmentLocationId:
        Number(this.orderForm.get('fulfillmentLocationId')?.value) ||
        this.getDefaultLocationId(),
      items: this.orderItems.map((item) => ({
        productId: item.productId,
        productName: item.productName,
        sku: item.sku,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
      })),
    };

    const stockWarnings = this.getOrderStockWarnings();

    if (stockWarnings.length > 0) {
      const confirmed = window.confirm(this.getOrderStockWarningConfirmationMessage(stockWarnings));

      if (!confirmed) {
        this.cdr.detectChanges();
        return;
      }
    }

    this.submitOrderPayload(orderPayload, existingOrder);
  }

  confirmDeleteOrder(): void {
    const order = this.deleteOrderTarget;

    if (!order || !this.canDeleteOrder(order) || this.deletingOrderId === order.id) {
      return;
    }

    this.deletingOrderId = order.id;
    this.deleteOrderError = '';
    this.cdr.detectChanges();

    this.orderService.deleteOrder(order.id).pipe(
      finalize(() => {
        this.deletingOrderId = null;
        this.cdr.detectChanges();
      }),
    ).subscribe({
      next: () => {
        if (this.editingOrderId === order.id) {
          this.resetOrderFormState();
        }

        this.orders = this.orders.filter((item) => item.id !== order.id);
        this.closeDeleteOrderModal();
        this.cdr.detectChanges();
        this.loadProducts();
      },
      error: (error) => {
        this.deleteOrderError = getApiErrorMessage(
          error,
          'Something went wrong while deleting the order.',
        );
        this.cdr.detectChanges();
      },
    });
  }

  private resetOrderFormState(): void {
    this.orderForm.reset({
      customerId: null,
      orderDate: this.getTodayDate(),
      currency: this.companyBaseCurrency,
      fulfillmentLocationId: this.getDefaultLocationId(),
    });

    this.itemForm.reset({
      productId: null,
      quantity: 1,
    });

    this.selectedProductStock = null;
    this.orderItems = [];
    this.customerSearch = '';
    this.showAddForm = false;
    this.isSaving = false;
    this.isEditMode = false;
    this.editingOrderId = null;
    this.formError = '';
    this.deleteError = '';
    this.paymentActionSuccess = '';
    this.clearReopenRequestState();
  }

  private submitOrderPayload(
    orderPayload: OrderPayload,
    existingOrder?: Order,
    attemptedStatus?: string,
  ): void {
    this.isSaving = true;
    this.cdr.detectChanges();

    if (this.isEditMode && this.editingOrderId !== null) {
      this.orderService.updateOrder(this.editingOrderId, orderPayload).subscribe({
        next: () => {
          this.resetOrderFormState();
          this.cdr.detectChanges();
          this.loadOrders();
          this.loadProducts();
        },
        error: (error) => {
          this.handleSaveError(
            error,
            'Something went wrong while updating the order.',
            existingOrder,
            attemptedStatus,
          );
        },
      });

      return;
    }

    this.orderService.addOrder(orderPayload).subscribe({
      next: () => {
        this.resetOrderFormState();
        this.cdr.detectChanges();
        this.loadOrders();
        this.loadProducts();
      },
      error: (error) => {
        this.handleSaveError(error, 'Something went wrong while saving the order.');
      },
    });
  }

  private handleSaveError(
    error: any,
    fallbackMessage: string,
    existingOrder?: Order,
    attemptedStatus?: string,
  ): void {
    this.isSaving = false;
    this.formError = getApiErrorMessage(error, fallbackMessage);

    if (
      existingOrder?.status === 'Completed' &&
      attemptedStatus !== undefined &&
      attemptedStatus !== 'Completed' &&
      this.isBlockedReopenError(this.formError)
    ) {
      this.showBlockedReopenRequestStep(existingOrder, this.formError);
      return;
    }

    this.cdr.detectChanges();
  }

  toggleOrderDetails(orderId: number): void {
    this.expandedOrderId = this.expandedOrderId === orderId ? null : orderId;
    if (this.expandedOrderId === orderId) {
      this.loadOrderActivity(orderId);
      this.loadOrderRequests(orderId);
    }
    this.cdr.detectChanges();
  }

  loadOrderActivity(orderId: number): void {
    this.loadingActivityOrderIds.add(orderId);

    this.activityLogService.getEntityActivity('order', orderId, 10).subscribe({
      next: (activities) => {
        this.activityByOrderId.set(orderId, [...activities]);
        this.loadingActivityOrderIds.delete(orderId);
        this.cdr.detectChanges();
      },
      error: () => {
        this.activityByOrderId.set(orderId, []);
        this.loadingActivityOrderIds.delete(orderId);
        this.cdr.detectChanges();
      },
    });
  }

  getOrderActivity(orderId: number): ActivityLogEntry[] {
    return this.activityByOrderId.get(orderId) ?? [];
  }

  isOrderActivityLoading(orderId: number): boolean {
    return this.loadingActivityOrderIds.has(orderId);
  }

  loadOrderRequests(orderId: number): void {
    this.loadingRequestOrderIds.add(orderId);

    this.requestService.getRelatedRequests('order', orderId, 5).subscribe({
      next: (requests) => {
        this.requestsByOrderId.set(orderId, [...requests]);
        this.loadingRequestOrderIds.delete(orderId);
        this.cdr.detectChanges();
      },
      error: () => {
        this.requestsByOrderId.set(orderId, []);
        this.loadingRequestOrderIds.delete(orderId);
        this.cdr.detectChanges();
      },
    });
  }

  getOrderRequests(orderId: number): AppRequest[] {
    return this.requestsByOrderId.get(orderId) ?? [];
  }

  isOrderRequestsLoading(orderId: number): boolean {
    return this.loadingRequestOrderIds.has(orderId);
  }

  getPendingOrderRequest(orderId: number): AppRequest | null {
    return this.getOrderRequests(orderId).find((request) => request.status === 'Pending') ?? null;
  }

  canShowOrderRequestEntry(order: Order): boolean {
    return (
      order.status === 'Completed' &&
      this.canEditOrder(order) &&
      order.createdByUserId !== this.currentUser?.id
    );
  }

  openOrderReopenRequestForm(orderId: number): void {
    this.requestFormOrderId = orderId;
    this.requestError = '';
    this.requestSuccess = '';

    if (!this.requestMessage.trim()) {
      this.requestMessage = 'More work is needed on this order.';
    }

    this.cdr.detectChanges();
  }

  cancelOrderReopenRequestForm(): void {
    this.requestFormOrderId = null;
    this.requestError = '';
    this.cdr.detectChanges();
  }

  sendOrderReopenRequest(): void {
    if (this.requestFormOrderId === null || this.isSendingRequest) {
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
        type: 'OrderReopen',
        relatedOrderId: this.requestFormOrderId,
        message,
      })
      .subscribe({
        next: () => {
          const orderId = this.requestFormOrderId;
          this.isSendingRequest = false;
          this.requestFormOrderId = null;
          this.requestMessage = '';
          this.requestSuccess = 'Request sent for review.';
          this.blockedReopenOrderId = orderId;

          if (orderId != null) {
            this.loadOrderRequests(orderId);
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

  canShowReopenRequestAction(): boolean {
    return (
      this.isEditMode &&
      this.editingOrderId !== null &&
      this.blockedReopenOrderId === this.editingOrderId
    );
  }

  isFocusedOrder(orderId: number): boolean {
    return this.focusedOrderId === orderId;
  }

  private updateFocusedOrderState(): void {
    if (this.focusedOrderId === null) {
      this.focusNotice = '';
      return;
    }

    const focusedOrder = this.orders.find(
      (order) => order.id === this.focusedOrderId && this.canViewOrder(order),
    );

    if (!focusedOrder) {
      this.expandedOrderId = null;
      this.focusNotice =
        'The order you opened is no longer available or you do not have access to it.';
      return;
    }

    this.focusNotice = '';
  }

  getRoleVisibleCustomers(customers: Customer[]): Customer[] {
    return customers;
  }

  get activeCustomers(): Customer[] {
    return this.customers.filter((customer) => customer.status === 'Active');
  }

  get orderCustomerOptions(): Customer[] {
    const selectedCustomerId = Number(this.orderForm.get('customerId')?.value);
    const selectedCustomer = this.customers.find((customer) => customer.id === selectedCustomerId);
    const options = [...this.activeCustomers];

    if (selectedCustomer && !options.some((customer) => customer.id === selectedCustomer.id)) {
      options.unshift(selectedCustomer);
    }

    return options;
  }

  get filteredCustomerOptions(): Customer[] {
    const term = this.customerSearch.toLowerCase().trim();

    if (!term) {
      return this.orderCustomerOptions.slice(0, 12);
    }

    return this.orderCustomerOptions
      .filter(
        (customer) =>
          customer.name.toLowerCase().includes(term) ||
          (customer.surname ?? '').toLowerCase().includes(term) ||
          this.getCustomerFullName(customer).toLowerCase().includes(term) ||
          (customer.companyName || customer.company || '').toLowerCase().includes(term) ||
          customer.email.toLowerCase().includes(term) ||
          customer.phone.toLowerCase().includes(term) ||
          (customer.labels ?? []).join(' ').toLowerCase().includes(term),
      )
      .slice(0, 12);
  }

  getCustomerOptionLabel(customer: Customer): string {
    const contact = customer.email || customer.phone;
    const shortName = this.getCustomerShortName(customer);

    return contact ? `${shortName} - ${contact}` : shortName;
  }

  getCustomerShortName(customer: Customer): string {
    return customer.name || this.getCustomerFullName(customer);
  }

  getCustomerFullName(customer: Customer): string {
    return [customer.name, customer.surname].filter(Boolean).join(' ').trim() || customer.companyName || customer.company || '-';
  }

  selectCustomer(customer: Customer): void {
    if (this.isEditMode) {
      return;
    }

    this.orderForm.patchValue({ customerId: customer.id });
    this.customerSearch = this.getCustomerOptionLabel(customer);
    this.orderForm.markAsDirty();
    this.cdr.detectChanges();
  }

  clearSelectedCustomer(): void {
    if (this.isEditMode) {
      return;
    }

    this.orderForm.patchValue({ customerId: null });
    this.customerSearch = '';
    this.orderForm.markAsDirty();
    this.cdr.detectChanges();
  }

  onCustomerSearchChange(): void {
    if (this.isEditMode) {
      return;
    }

    const normalizedSearch = this.customerSearch.toLowerCase().trim();
    const exactMatch = this.orderCustomerOptions.find(
      (customer) =>
        this.getCustomerOptionLabel(customer).toLowerCase() === normalizedSearch ||
        customer.name.toLowerCase() === normalizedSearch ||
        this.getCustomerFullName(customer).toLowerCase() === normalizedSearch,
    );

    this.orderForm.patchValue({ customerId: exactMatch?.id ?? null }, { emitEvent: false });
    this.orderForm.markAsDirty();
  }

  getQuantityStepForSelectedProduct(): string {
    return getQuantityStep(this.getSelectedProduct()?.unit ?? null);
  }

  getQuantityInputModeForSelectedProduct(): 'numeric' | 'decimal' {
    return getQuantityInputMode(this.getSelectedProduct()?.unit ?? null);
  }

  get canCreateOrders(): boolean {
    return (
      this.authService.canEditModule('orders') &&
      (this.currentUser?.role === 'Admin' ||
        this.currentUser?.role === 'Manager' ||
        this.currentUser?.role === 'Sales')
    );
  }

  canEditOrder(order: Order): boolean {
    if (!this.authService.canEditModule('orders')) {
      return false;
    }

    if (!this.currentUser) {
      return false;
    }

    if (this.currentUser.role === 'Admin' || this.currentUser.role === 'Manager') {
      return true;
    }

    return this.currentUser.role === 'Sales' && order.createdByUserId === this.currentUser.id;
  }

  private showBlockedReopenRequestStep(order: Order, message: string): void {
    this.isSaving = false;
    this.blockedReopenOrderId = order.id;
    this.requestFormOrderId = order.id;
    this.requestError = '';
    this.requestSuccess = '';
    this.formError = message;

    if (!this.requestMessage.trim()) {
      this.requestMessage = 'More work is needed on this order.';
    }

    this.cdr.detectChanges();
  }

  private isBlockedReopenError(message: string): boolean {
    return message.toLowerCase().includes('order creator can review reopening this completed order');
  }

  private clearReopenRequestState(clearMessage = true): void {
    this.blockedReopenOrderId = null;
    this.requestFormOrderId = null;
    this.requestError = '';
    this.requestSuccess = '';
    this.isSendingRequest = false;

    if (clearMessage) {
      this.requestMessage = '';
    }
  }

  private replaceOrder(updatedOrder: Order): boolean {
    if (!updatedOrder?.id) {
      return false;
    }

    const nextOrder = { ...updatedOrder };
    const orderExists = this.orders.some((order) => order.id === nextOrder.id);

    this.orders = [
      ...this.orders.map((order) => (order.id === nextOrder.id ? nextOrder : order)),
    ];

    if (this.paymentOrder?.id === nextOrder.id) {
      this.paymentOrder = nextOrder;
    }

    if (this.cancelPaymentOrder?.id === nextOrder.id) {
      this.cancelPaymentOrder = nextOrder;
    }

    if (this.readyOrder?.id === nextOrder.id) {
      this.readyOrder = nextOrder;
    }

    if (this.completeOrderTarget?.id === nextOrder.id) {
      this.completeOrderTarget = nextOrder;
    }

    if (this.cancelOrderTarget?.id === nextOrder.id) {
      this.cancelOrderTarget = nextOrder;
    }

    if (this.undoCancelOrderTarget?.id === nextOrder.id) {
      this.undoCancelOrderTarget = nextOrder;
    }

    if (this.deleteOrderTarget?.id === nextOrder.id) {
      this.deleteOrderTarget = nextOrder;
    }

    return orderExists;
  }

  private clearOrderActionModals(): void {
    this.paymentOrder = null;
    this.paymentAmount = null;
    this.paymentCurrency = '';
    this.paymentDate = '';
    this.paymentMethod = '';
    this.paymentNote = '';
    this.paymentError = '';
    this.cancelPaymentOrder = null;
    this.cancelPaymentRecord = null;
    this.cancelPaymentError = '';
    this.readyOrder = null;
    this.readyError = '';
    this.completeOrderTarget = null;
    this.completeError = '';
    this.cancelOrderTarget = null;
    this.cancelOrderReason = '';
    this.cancelOrderError = '';
    this.undoCancelOrderTarget = null;
    this.undoCancelOrderError = '';
    this.deleteOrderTarget = null;
    this.deleteOrderError = '';
  }

  private getPrimaryShipment(orderId: number): Shipment | null {
    const shipments = this.getLinkedShipments(orderId);

    if (shipments.length === 0) {
      return null;
    }

    return shipments.find((shipment) => shipment.status !== 'Cancelled') ?? shipments[0];
  }

  private handleLoadError(error: any, fallbackMessage: string): void {
    console.error('Error loading orders page:', error);
    this.loadError = getApiErrorMessage(error, fallbackMessage);
    this.isLoading = false;
    this.cdr.detectChanges();
  }
}
