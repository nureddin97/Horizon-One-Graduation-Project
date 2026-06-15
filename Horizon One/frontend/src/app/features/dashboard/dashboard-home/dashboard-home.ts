import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, Observable, of } from 'rxjs';
import { CustomerService } from '../../../core/services/customer.service';
import { ItemService } from '../../../core/services/item.service';
import { Item } from '../../../shared/interfaces/item.interface';
import { OrderService } from '../../../core/services/order.service';
import { Order } from '../../../shared/interfaces/order.interface';
import { TaskService } from '../../../core/services/task.service';
import { Task } from '../../../shared/interfaces/task.interface';
import { AuthService } from '../../../core/services/auth.service';
import { UserService } from '../../../core/services/user.service';
import { User } from '../../../shared/interfaces/user.interface';
import { Customer } from '../../../shared/interfaces/customer.interface';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';
import { ProductionJobService } from '../../../core/services/production-job.service';
import {
  ProductionJob,
  ProductionJobStats,
} from '../../../shared/interfaces/production-job.interface';
import { ActivityLogService } from '../../../core/services/activity-log.service';
import { ActivityLogEntry } from '../../../shared/interfaces/activity-log.interface';
import { ActivityList } from '../../../shared/components/activity-list/activity-list';
import { InventoryMovementService } from '../../../core/services/inventory-movement.service';
import { InventoryMovement } from '../../../shared/interfaces/inventory-movement.interface';
import { RequestService } from '../../../core/services/request.service';
import { AppRequest } from '../../../shared/interfaces/request.interface';
import { PurchaseOrderService } from '../../../core/services/purchase-order.service';
import { SupplierService } from '../../../core/services/supplier.service';
import { ReturnService } from '../../../core/services/return.service';
import { ExchangeRateService } from '../../../core/services/exchange-rate.service';
import { PurchaseOrder } from '../../../shared/interfaces/purchase-order.interface';
import { Supplier } from '../../../shared/interfaces/supplier.interface';
import { CustomerReturn } from '../../../shared/interfaces/return.interface';
import { ExchangeRate } from '../../../shared/interfaces/currency.interface';
import {
  formatQuantityWithUnit,
  formatSignedQuantityWithUnit,
} from '../../../shared/utils/quantity-format.util';
import {
  formatDisplayCurrencyMoney,
  normalizeDisplayCurrency,
} from '../../../shared/utils/display-format.util';

type StatCard = {
  label: string;
  value: number | string;
  details?: string[];
  warning?: string;
};

type TopMetricCard = {
  label: string;
  value: number | string;
  detail: string;
  tone?: 'featured' | 'warning' | 'success';
  trend?: string;
};

type RevenueBreakdownItem = {
  currency: string;
  amount: number;
};

type MissingExchangeRate = {
  fromCurrency: string;
  toCurrency: string;
};

type DashboardChartSegment = {
  label: string;
  value: number;
  percent: number;
  valueLabel: string;
};

type DashboardChartId = 'revenue-trend' | 'order-status' | 'stock-health';

type DashboardChartConfig = {
  id: DashboardChartId;
  title: string;
  type: 'line' | 'columns' | 'donut';
  defaultVisible: boolean;
  roles: Array<'Admin' | 'Manager' | 'Sales'>;
};

type TrendPoint = {
  label: string;
  amount: number;
  x: number;
  y: number;
};

@Component({
  selector: 'app-dashboard-home',
  imports: [CommonModule, RouterLink, ActivityList],
  templateUrl: './dashboard-home.html',
  styleUrl: './dashboard-home.scss',
})
export class DashboardHome implements OnInit {
  readonly dashboardChartConfigs: DashboardChartConfig[] = [
    {
      id: 'revenue-trend',
      title: 'Revenue trend',
      type: 'line',
      defaultVisible: true,
      roles: ['Admin', 'Sales'],
    },
    {
      id: 'order-status',
      title: 'Orders by status',
      type: 'columns',
      defaultVisible: true,
      roles: ['Admin', 'Manager', 'Sales'],
    },
    {
      id: 'stock-health',
      title: 'Stock health',
      type: 'donut',
      defaultVisible: true,
      roles: ['Admin', 'Manager', 'Sales'],
    },
  ];

  isLoading = true;
  loadError = '';

  totalCustomers = 0;
  totalItems = 0;
  totalProducts = 0;
  totalMaterials = 0;
  totalOrders = 0;
  pendingOrders = 0;
  completedOrders = 0;
  totalRevenue = 0;
  dashboardBaseCurrency = 'TRY';
  revenueBreakdownByCurrency: RevenueBreakdownItem[] = [];
  missingRevenueExchangeRates: MissingExchangeRate[] = [];
  canCalculateTotalRevenue = true;
  activeSuppliers = 0;
  purchaseOrdersWaitingApproval = 0;
  purchaseOrdersWaitingToReceive = 0;
  openReturns = 0;
  pendingRefunds = 0;

  totalTasks = 0;
  notStartedTasks = 0;
  inProgressTasks = 0;
  completedTasks = 0;

  totalProductionJobs = 0;
  pendingProductionJobs = 0;
  inProgressProductionJobs = 0;
  completedProductionJobs = 0;
  jobsMissingMaterials = 0;

  recentOrders: Order[] = [];
  upcomingTasks: Task[] = [];
  dashboardOrders: Order[] = [];
  dashboardTasks: Task[] = [];
  dashboardProductionJobs: ProductionJob[] = [];
  recentActivity: ActivityLogEntry[] = [];
  lowStockItems: Item[] = [];
  lowStockMaterials: Item[] = [];
  outOfStockItems: Item[] = [];
  recentStockMovements: InventoryMovement[] = [];
  receivedRequests: AppRequest[] = [];
  recentRequestDecisions: AppRequest[] = [];
  purchaseOrdersWaitingToReceiveList: PurchaseOrder[] = [];
  recentReceivedPurchaseOrders: PurchaseOrder[] = [];
  lowStockMaterialsWithoutIncomingOrders: Item[] = [];
  lowStockMaterialsWithoutSupplier: Item[] = [];
  dashboardPurchaseOrders: PurchaseOrder[] = [];
  dashboardSuppliers: Supplier[] = [];
  dashboardReturns: CustomerReturn[] = [];
  dashboardExchangeRates: ExchangeRate[] = [];
  users: User[] = [];
  currentUser: User | null = null;

  get isAdmin(): boolean {
    return this.currentUser?.role === 'Admin';
  }

  get isManager(): boolean {
    return this.currentUser?.role === 'Manager';
  }

  get isSales(): boolean {
    return this.currentUser?.role === 'Sales';
  }

  get isWorker(): boolean {
    return this.currentUser?.role === 'Worker';
  }

  get canViewProductionStats(): boolean {
    return this.isAdmin || this.isManager;
  }

  get canViewNeedsAttention(): boolean {
    return this.isAdmin || this.isManager;
  }

  get showManagementOverviewShortcut(): boolean {
    return this.isAdmin || this.isManager;
  }

  get requestsWaitingForReview(): AppRequest[] {
    return this.receivedRequests.filter((request) => request.status === 'Pending');
  }

  get dashboardSubtitle(): string {
    if (this.isAdmin) {
      return 'Full business overview across customers, items, orders, and tasks.';
    }

    if (this.isManager) {
      return 'Operational overview across orders, production, tasks, and stock.';
    }

    if (this.isSales) {
      return 'Sales overview for customers, orders, revenue, and your tasks.';
    }

    return 'Personal work overview for your assigned tasks.';
  }

  get overviewMetricCards(): TopMetricCard[] {
    const cards: TopMetricCard[] = [
      {
        label: 'Total Revenue',
        value: this.totalRevenueCard.value,
        detail: this.totalRevenueCard.warning || this.revenueBreakdownDetails.join(', ') || `In ${this.dashboardBaseCurrency}`,
        tone: 'featured',
        trend: this.canCalculateTotalRevenue ? 'Converted safely' : 'Rate needed',
      },
      {
        label: 'Total Customers',
        value: this.totalCustomers,
        detail: `${this.totalOrders} order(s) recorded`,
        trend: 'Customer base',
      },
      {
        label: 'Total Products',
        value: this.totalProducts,
        detail: `${this.totalMaterials} material(s) tracked`,
        trend: 'Catalog',
      },
      {
        label: 'Total Transactions',
        value: this.totalOrders,
        detail: `${this.completedOrders} completed`,
        trend: `${this.pendingOrders} pending`,
      },
      {
        label: 'Productions',
        value: this.totalProductionJobs,
        detail: `${this.jobsMissingMaterials} waiting for materials`,
        tone: this.jobsMissingMaterials > 0 ? 'warning' : 'success',
        trend: `${this.completedProductionJobs} completed`,
      },
      {
        label: 'Active Orders',
        value: this.pendingOrders,
        detail: `${this.openReturns} open return(s)`,
        tone: this.pendingOrders > 0 ? undefined : 'success',
        trend: 'Needs follow-up',
      },
    ];

    if (this.isSales) {
      return cards.filter((card) =>
        ['Total Revenue', 'Total Customers', 'Total Transactions', 'Active Orders'].includes(
          card.label,
        ),
      );
    }

    if (this.isWorker) {
      return [
        {
          label: 'Your Tasks',
          value: this.totalTasks,
          detail: `${this.inProgressTasks} in progress`,
          trend: `${this.completedTasks} completed`,
        },
      ];
    }

    return cards;
  }

  get totalRevenueCard(): StatCard {
    return {
      label: 'Total Revenue',
      value: this.canCalculateTotalRevenue
        ? this.formatMoney(this.totalRevenue, this.dashboardBaseCurrency)
        : 'Rate missing',
      details: this.revenueBreakdownDetails,
      warning: this.revenueMissingRateMessage,
    };
  }

  get revenueBreakdownDetails(): string[] {
    if (
      this.revenueBreakdownByCurrency.length <= 1 &&
      this.canCalculateTotalRevenue
    ) {
      return [];
    }

    return this.revenueBreakdownByCurrency.map((item) =>
      this.formatMoney(item.amount, item.currency),
    );
  }

  get revenueMissingRateMessage(): string {
    if (this.canCalculateTotalRevenue || this.missingRevenueExchangeRates.length === 0) {
      return '';
    }

    const missingRates = this.missingRevenueExchangeRates
      .map((rate) => `${rate.fromCurrency} to ${rate.toCurrency}`)
      .join(', ');

    return `Missing exchange rates: ${missingRates}. Please add them in Company Settings.`;
  }

  formatMoney(value: number | null | undefined, currency?: string | null): string {
    return formatDisplayCurrencyMoney(
      value,
      currency,
      this.dashboardBaseCurrency,
    );
  }

  get stockStatusCounts(): Array<{ label: string; value: number }> {
    const outOfStock = this.outOfStockItems.length;
    const lowStock = this.lowStockItems.filter((item) => !item.isOutOfStock).length;
    const inStock = Math.max(this.totalItems - outOfStock - lowStock, 0);

    return [
      { label: 'In stock', value: inStock },
      { label: 'Low stock', value: lowStock },
      { label: 'Out of stock', value: outOfStock },
    ];
  }

  get visibleDashboardChartConfigs(): DashboardChartConfig[] {
    const role = this.currentUser?.role;

    if (!role || !['Admin', 'Manager', 'Sales'].includes(role)) {
      return [];
    }

    return this.dashboardChartConfigs.filter(
      (chart) =>
        chart.defaultVisible &&
        chart.roles.includes(role as 'Admin' | 'Manager' | 'Sales'),
    );
  }

  get revenueTrendPoints(): TrendPoint[] {
    const months = this.getRecentMonthBuckets(6);
    const totals = new Map(months.map((month) => [month.key, 0]));

    if (!this.canCalculateTotalRevenue) {
      return months.map((month, index) => this.buildTrendPoint(month.label, 0, index, months.length, 1));
    }

    for (const order of this.dashboardOrders.filter((item) => item.status !== 'Cancelled')) {
      for (const payment of this.getOrderPaymentEntries(order)) {
        const key = String(payment.date).slice(0, 7);

        if (!totals.has(key)) {
          continue;
        }

        const convertedAmount = this.convertAmountToBase(
          payment.amount,
          payment.currency,
          payment.date,
        );

        if (convertedAmount == null) {
          continue;
        }

        totals.set(key, this.roundMoney((totals.get(key) ?? 0) + convertedAmount));
      }
    }

    const amounts = months.map((month) => totals.get(month.key) ?? 0);
    const maxAmount = Math.max(...amounts, 1);

    return months.map((month, index) =>
      this.buildTrendPoint(month.label, amounts[index], index, months.length, maxAmount),
    );
  }

  get revenueTrendPolyline(): string {
    return this.revenueTrendPoints.map((point) => `${point.x},${point.y}`).join(' ');
  }

  get revenueTrendAreaPolyline(): string {
    const points = this.revenueTrendPoints;

    if (points.length === 0) {
      return '';
    }

    return `0,112 ${this.revenueTrendPolyline} 300,112`;
  }

  get revenueTrendTotalLabel(): string {
    return this.canCalculateTotalRevenue
      ? this.formatMoney(this.totalRevenue, this.dashboardBaseCurrency)
      : 'Rate missing';
  }

  get orderStatusSegments(): DashboardChartSegment[] {
    return this.buildVisualSegments(this.countByStatus(this.dashboardOrders));
  }

  get stockHealthSegments(): DashboardChartSegment[] {
    return this.buildVisualSegments(this.stockStatusCounts);
  }

  get stockHealthDonutBackground(): string {
    return this.buildDonutBackground(this.stockHealthSegments);
  }

  get stockHealthTotal(): number {
    return this.stockStatusCounts.reduce((total, item) => total + item.value, 0);
  }

  get dashboardChartSummary(): string {
    if (!this.canCalculateTotalRevenue && this.missingRevenueExchangeRates.length > 0) {
      return 'Revenue trend needs exchange rates before every currency can be converted.';
    }

    const topOrderStatus = this.getTopStatus(this.countByStatus(this.dashboardOrders));

    return topOrderStatus
      ? `${topOrderStatus.label} orders are the largest group right now.`
      : 'Charts are ready once daily work starts.';
  }

  get salesTargetAmount(): number {
    return Math.max(500000, Math.ceil((this.totalRevenue || 0) * 1.25));
  }

  get salesTargetPercent(): number {
    if (this.salesTargetAmount <= 0 || !this.canCalculateTotalRevenue) {
      return 0;
    }

    return Math.min(100, Math.round((this.totalRevenue / this.salesTargetAmount) * 100));
  }

  get salesTargetMarkerPercent(): number {
    return Math.min(96, Math.max(4, this.salesTargetPercent));
  }

  get showRecentOrdersSection(): boolean {
    return !this.isWorker;
  }

  get recentOrdersSectionTitle(): string {
    if (this.isManager) {
      return 'Orders Overview';
    }

    if (this.isSales) {
      return 'Your Recent Orders';
    }

    return 'Recent Orders';
  }

  constructor(
    private customerService: CustomerService,
    private itemService: ItemService,
    private orderService: OrderService,
    private taskService: TaskService,
    private authService: AuthService,
    private productionJobService: ProductionJobService,
    private userService: UserService,
    private activityLogService: ActivityLogService,
    private inventoryMovementService: InventoryMovementService,
    private requestService: RequestService,
    private purchaseOrderService: PurchaseOrderService,
    private supplierService: SupplierService,
    private returnService: ReturnService,
    private exchangeRateService: ExchangeRateService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();
    this.dashboardBaseCurrency = normalizeDisplayCurrency(
      this.currentUser?.company?.baseCurrency,
      'TRY',
    );
    this.loadDashboardData();
  }

  loadDashboardData(): void {
    this.isLoading = true;
    this.loadError = '';

    const isWorker = this.currentUser?.role === 'Worker';
    const canViewProductionStats = ['Admin', 'Manager'].includes(this.currentUser?.role ?? '');

    forkJoin({
      customers: isWorker
        ? of<Customer[]>([])
        : this.optionalData(this.customerService.getCustomerLookup(), [] as Customer[]),
      items: isWorker ? of<Item[]>([]) : this.optionalData(this.itemService.getItems(), [] as Item[]),
      orders: isWorker ? of<Order[]>([]) : this.optionalData(this.orderService.getOrders(), [] as Order[]),
      tasks: this.optionalData(this.taskService.getTasks(), [] as Task[]),
      productionStats: canViewProductionStats
        ? this.optionalData(
            this.productionJobService.getProductionJobStats(),
            null as ProductionJobStats | null,
          )
        : of<ProductionJobStats | null>(null),
      productionJobs: canViewProductionStats
        ? this.optionalData(
            this.productionJobService.getProductionJobs(),
            [] as ProductionJob[],
          )
        : of<ProductionJob[]>([]),
      activity: canViewProductionStats
        ? this.optionalData(
            this.activityLogService.getDashboardActivity(),
            [] as ActivityLogEntry[],
          )
        : of<ActivityLogEntry[]>([]),
      purchaseOrders: canViewProductionStats
        ? this.optionalData(
            this.purchaseOrderService.getPurchaseOrders(),
            [] as PurchaseOrder[],
          )
        : of<PurchaseOrder[]>([]),
      suppliers: canViewProductionStats
        ? this.optionalData(this.supplierService.getSupplierLookup(), [] as Supplier[])
        : of<Supplier[]>([]),
      returns: isWorker
        ? of<CustomerReturn[]>([])
        : this.optionalData(this.returnService.getReturns(), [] as CustomerReturn[]),
      exchangeRates: isWorker
        ? of<ExchangeRate[]>([])
        : this.optionalData(
            this.exchangeRateService.getExchangeRates(),
            [] as ExchangeRate[],
          ),
      stockMovements: canViewProductionStats
        ? this.optionalData(
            this.inventoryMovementService.getMovements({ limit: 5 }),
            [] as InventoryMovement[],
          )
        : of<InventoryMovement[]>([]),
      receivedRequests: canViewProductionStats
        ? this.optionalData(this.requestService.getReceivedRequests(), [] as AppRequest[])
        : of<AppRequest[]>([]),
      sentRequests: canViewProductionStats
        ? this.optionalData(this.requestService.getSentRequests(), [] as AppRequest[])
        : of<AppRequest[]>([]),
      users: this.optionalData(this.userService.getUserLookup(), [] as User[]),
    }).subscribe({
      next: ({
        customers,
        items,
        orders,
        tasks,
        productionStats,
        productionJobs,
        activity,
        purchaseOrders,
        suppliers,
        returns,
        exchangeRates,
        stockMovements,
        receivedRequests,
        sentRequests,
        users,
      }) => {
        this.users = [...users];
        this.dashboardOrders = [...orders];
        this.dashboardTasks = [...tasks];
        this.dashboardProductionJobs = [...productionJobs];
        this.dashboardPurchaseOrders = [...purchaseOrders];
        this.dashboardSuppliers = [...suppliers];
        this.dashboardReturns = [...returns];
        this.dashboardExchangeRates = [...exchangeRates];
        this.recentActivity = [...activity];
        this.recentStockMovements = [...stockMovements];
        this.receivedRequests = [...receivedRequests];
        this.recentRequestDecisions = [...new Map(
          [...receivedRequests, ...sentRequests]
            .filter((request) => request.status !== 'Pending')
            .sort((a, b) =>
              String(b.resolvedAt ?? b.createdAt).localeCompare(String(a.resolvedAt ?? a.createdAt)) ||
              b.id - a.id,
            )
            .map((request) => [request.id, request]),
        ).values()].slice(0, 4);

        const visibleTasks = this.getRoleVisibleTasks(tasks);

        this.totalCustomers = customers.length;
        this.totalItems = items.length;
        this.totalProducts = items.filter((item) => item.itemType === 'Product').length;
        this.totalMaterials = items.filter((item) => item.itemType === 'Material').length;
        this.totalOrders = orders.length;
        this.pendingOrders = orders.filter((order) => order.status === 'Pending').length;
        this.completedOrders = orders.filter((order) => order.status === 'Completed').length;
        this.calculateRevenueSummary(
          orders.filter((order) => order.status !== 'Cancelled'),
          exchangeRates,
        );
        this.activeSuppliers = suppliers.filter((supplier) => supplier.status === 'Active').length;
        this.purchaseOrdersWaitingApproval = purchaseOrders.filter(
          (purchaseOrder) => purchaseOrder.status === 'Pending Approval',
        ).length;
        this.purchaseOrdersWaitingToReceiveList = purchaseOrders.filter(
          (purchaseOrder) => purchaseOrder.status === 'Ordered',
        );
        this.purchaseOrdersWaitingToReceive = this.purchaseOrdersWaitingToReceiveList.length;
        this.openReturns = returns.filter((item) =>
          ['Requested', 'Approved', 'Received'].includes(item.status),
        ).length;
        this.pendingRefunds = returns.filter((item) =>
          ['Pending', 'Partially Refunded'].includes(item.refundStatus),
        ).length;

        this.totalTasks = visibleTasks.length;
        this.notStartedTasks = visibleTasks.filter((task) => task.status === 'Not Started').length;
        this.inProgressTasks = visibleTasks.filter((task) => task.status === 'In Progress').length;
        this.completedTasks = visibleTasks.filter((task) => task.status === 'Completed').length;

        this.totalProductionJobs = productionStats?.totalProductionJobs ?? 0;
        this.pendingProductionJobs = productionStats?.pendingProductionJobs ?? 0;
        this.inProgressProductionJobs = productionStats?.inProgressProductionJobs ?? 0;
        this.completedProductionJobs = productionStats?.completedProductionJobs ?? 0;
        this.jobsMissingMaterials = productionStats?.jobsMissingMaterials ?? 0;
        this.lowStockItems = [...items]
          .filter((item) => item.isLowStock)
          .sort((a, b) => a.stock - b.stock || a.minimumStockLevel - b.minimumStockLevel);
        this.outOfStockItems = [...items]
          .filter((item) => item.isOutOfStock)
          .sort((a, b) => a.name.localeCompare(b.name));
        this.lowStockMaterials = [...items]
          .filter((item) => item.itemType === 'Material' && (item.isLowStock || item.isOutOfStock))
          .sort((a, b) => a.stock - b.stock || a.minimumStockLevel - b.minimumStockLevel);
        const incomingMaterialIds = new Set(
          purchaseOrders
            .filter((purchaseOrder) => purchaseOrder.status === 'Ordered')
            .flatMap((purchaseOrder) =>
              purchaseOrder.lineItems.map((lineItem) => lineItem.materialItemId),
            ),
        );
        this.lowStockMaterialsWithoutIncomingOrders = this.lowStockMaterials.filter(
          (item) => !incomingMaterialIds.has(item.id),
        );
        this.lowStockMaterialsWithoutSupplier = this.lowStockMaterials.filter(
          (item) => (item.supplierLinks?.length ?? 0) === 0,
        );
        this.recentReceivedPurchaseOrders = [...purchaseOrders]
          .filter((purchaseOrder) => !!purchaseOrder.receivedAt)
          .sort((a, b) => (b.receivedAt ?? '').localeCompare(a.receivedAt ?? ''))
          .slice(0, 3);

        this.recentOrders = [...orders].sort((a, b) => b.id - a.id).slice(0, 5);

        this.upcomingTasks = [...visibleTasks]
          .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
          .slice(0, 5);

        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.handleLoadError(error, 'Failed to load dashboard.');
      },
    });
  }

  private optionalData<T>(request: Observable<T>, fallback: T): Observable<T> {
    return request.pipe(catchError(() => of(fallback)));
  }

  getRoleVisibleTasks(tasks: Task[]): Task[] {
    if (!this.currentUser) {
      return [];
    }

    if (this.currentUser.role === 'Admin') {
      return tasks;
    }

    if (this.currentUser.role === 'Manager') {
      return tasks;
    }

    return tasks.filter((task) => task.assignedUserId === this.currentUser?.id);
  }

  private calculateRevenueSummary(
    revenueOrders: Order[],
    exchangeRates: ExchangeRate[],
  ): void {
    const totalsByCurrency = new Map<string, number>();

    for (const order of revenueOrders) {
      for (const payment of this.getOrderPaymentEntries(order)) {
        const currency = normalizeDisplayCurrency(payment.currency, this.dashboardBaseCurrency);
        const amount = Number(payment.amount ?? 0);

        if (!Number.isFinite(amount)) {
          continue;
        }

        totalsByCurrency.set(
          currency,
          this.roundMoney((totalsByCurrency.get(currency) ?? 0) + amount),
        );
      }
    }

    this.revenueBreakdownByCurrency = Array.from(totalsByCurrency.entries())
      .map(([currency, amount]) => ({ currency, amount: this.roundMoney(amount) }))
      .sort((a, b) => {
        if (a.currency === this.dashboardBaseCurrency) {
          return -1;
        }

        if (b.currency === this.dashboardBaseCurrency) {
          return 1;
        }

        return a.currency.localeCompare(b.currency);
      });

    const missingRates: MissingExchangeRate[] = [];
    let convertedTotal = 0;

    for (const item of this.revenueBreakdownByCurrency) {
      if (item.currency === this.dashboardBaseCurrency) {
        convertedTotal += item.amount;
        continue;
      }

      const rate = this.findLatestExchangeRate(
        exchangeRates,
        item.currency,
        this.dashboardBaseCurrency,
      );

      if (!rate) {
        missingRates.push({
          fromCurrency: item.currency,
          toCurrency: this.dashboardBaseCurrency,
        });
        continue;
      }

      convertedTotal += item.amount * Number(rate.rate);
    }

    this.missingRevenueExchangeRates = missingRates;
    this.canCalculateTotalRevenue = missingRates.length === 0;
    this.totalRevenue = this.canCalculateTotalRevenue
      ? this.roundMoney(convertedTotal)
      : 0;
  }

  private findLatestExchangeRate(
    exchangeRates: ExchangeRate[],
    fromCurrency: string,
    toCurrency: string,
    asOfDate?: string,
  ): ExchangeRate | undefined {
    const effectiveLimit = String(asOfDate ?? new Date().toISOString()).slice(0, 10);

    return [...exchangeRates]
      .filter(
        (rate) =>
          normalizeDisplayCurrency(rate.fromCurrency) === fromCurrency &&
          normalizeDisplayCurrency(rate.toCurrency) === toCurrency &&
          String(rate.effectiveDate).slice(0, 10) <= effectiveLimit,
      )
      .sort((a, b) => {
        const dateCompare = String(b.effectiveDate).localeCompare(String(a.effectiveDate));

        if (dateCompare !== 0) {
          return dateCompare;
        }

        return b.id - a.id;
      })[0];
  }

  private roundMoney(value: number): number {
    return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
  }

  private getOrderPaymentEntries(order: Order): Array<{ amount: number; currency?: string | null; date?: string | null }> {
    const paymentHistory = (order.paymentHistory ?? []).filter(
      (record) =>
        record.type === 'Income' &&
        record.status !== 'Cancelled' &&
        record.sourceType === 'Order' &&
        record.sourceId === order.id,
    );

    if (paymentHistory.length > 0) {
      return paymentHistory.map((record) => ({
        amount: record.amount,
        currency: record.currency,
        date: record.recordDate,
      }));
    }

    const paidAmount = Number(order.paidAmount ?? 0);

    return paidAmount > 0
      ? [{ amount: paidAmount, currency: order.currency, date: order.orderDate }]
      : [];
  }

  private convertAmountToBase(
    rawAmount: number,
    rawCurrency?: string | null,
    effectiveDate?: string | null,
  ): number | null {
    const currency = normalizeDisplayCurrency(rawCurrency, this.dashboardBaseCurrency);
    const amount = Number(rawAmount ?? 0);

    if (!Number.isFinite(amount)) {
      return null;
    }

    if (currency === this.dashboardBaseCurrency) {
      return amount;
    }

    const rate = this.findLatestExchangeRate(
      this.dashboardExchangeRates,
      currency,
      this.dashboardBaseCurrency,
      effectiveDate ?? undefined,
    );

    return rate ? this.roundMoney(amount * Number(rate.rate)) : null;
  }

  private getRecentMonthBuckets(count: number): Array<{ key: string; label: string }> {
    const now = new Date();
    const formatter = new Intl.DateTimeFormat('en-US', { month: 'short' });
    const months: Array<{ key: string; label: string }> = [];

    for (let offset = count - 1; offset >= 0; offset--) {
      const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

      months.push({
        key,
        label: formatter.format(date),
      });
    }

    return months;
  }

  private buildTrendPoint(
    label: string,
    amount: number,
    index: number,
    totalPoints: number,
    maxAmount: number,
  ): TrendPoint {
    const width = 300;
    const top = 18;
    const height = 92;
    const x = totalPoints <= 1 ? 0 : Math.round((index / (totalPoints - 1)) * width);
    const y = Math.round(top + height - (amount / maxAmount) * height);

    return {
      label,
      amount: this.roundMoney(amount),
      x,
      y,
    };
  }

  private buildVisualSegments(values: Array<{ label: string; value: number }>): DashboardChartSegment[] {
    const total = values.reduce((sum, item) => sum + item.value, 0);

    if (total === 0) {
      return [];
    }

    return values
      .filter((item) => item.value > 0)
      .map((item) => ({
        label: item.label,
        value: item.value,
        valueLabel: String(item.value),
        percent: Math.max(4, Math.round((item.value / total) * 100)),
      }));
  }

  private buildDonutBackground(segments: DashboardChartSegment[]): string {
    if (segments.length === 0) {
      return 'conic-gradient(#e5e7eb 0deg 360deg)';
    }

    const colors = ['#1B787F', '#F79126', '#28BDBA', '#212A47'];
    let cursor = 0;
    const slices = segments.map((segment, index) => {
      const start = cursor;
      const end = cursor + (segment.percent / 100) * 360;
      cursor = end;

      return `${colors[index % colors.length]} ${start}deg ${end}deg`;
    });

    if (cursor < 360) {
      slices.push(`#e5e7eb ${cursor}deg 360deg`);
    }

    return `conic-gradient(${slices.join(', ')})`;
  }

  private countByStatus(items: Array<{ status: string }>): Array<{ label: string; value: number }> {
    const counts = new Map<string, number>();

    for (const item of items) {
      counts.set(item.status, (counts.get(item.status) ?? 0) + 1);
    }

    return Array.from(counts.entries())
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value || a.label.localeCompare(b.label));
  }

  private getTopStatus(
    values: Array<{ label: string; value: number }>,
  ): { label: string; value: number } | undefined {
    return [...values].filter((item) => item.value > 0).sort((a, b) => b.value - a.value)[0];
  }

  get ordersNotReadyForCompletion(): Order[] {
    return this.dashboardOrders.filter(
      (order) => order.status !== 'Completed' && this.getOrderReadinessReasons(order).length > 0,
    );
  }

  get productionJobsNotReadyForCompletion(): ProductionJob[] {
    return this.dashboardProductionJobs.filter(
      (job) => job.status !== 'Completed' && this.getIncompleteLinkedTaskCount(job.id) > 0,
    );
  }

  get tasksLockedByCompletedParents(): Task[] {
    return this.dashboardTasks.filter((task) => {
      const productionJob = this.getProductionJobById(task.productionJobId);
      const order = this.getRelatedOrderForTask(task);

      return productionJob?.status === 'Completed' || order?.status === 'Completed';
    });
  }

  getOrderReadinessReasons(order: Order): string[] {
    const reasons: string[] = [];
    const productionJob = this.dashboardProductionJobs.find((job) => job.orderId === order.id);
    const incompleteTaskCount = this.getRelatedTasksForOrder(order).filter(
      (task) => task.status !== 'Completed',
    ).length;

    if (productionJob && productionJob.status !== 'Completed') {
      reasons.push('Production job is not finished.');
    }

    if (incompleteTaskCount > 0) {
      reasons.push(`${incompleteTaskCount} task(s) are unfinished.`);
    }

    return reasons;
  }

  getIncompleteLinkedTaskCount(productionJobId: number): number {
    return this.dashboardTasks.filter(
      (task) => task.productionJobId === productionJobId && task.status !== 'Completed',
    ).length;
  }

  getTaskLockedParentLabel(task: Task): string {
    const productionJob = this.getProductionJobById(task.productionJobId);
    const order = this.getRelatedOrderForTask(task);

    if (productionJob?.status === 'Completed') {
      return `Completed production job ${productionJob.jobNumber}`;
    }

    if (order?.status === 'Completed') {
      return `Completed order ${order.orderNumber}`;
    }

    return 'Completed work';
  }

  formatStockChange(movement: InventoryMovement): string {
    return formatSignedQuantityWithUnit(
      movement.quantityChange,
      movement.itemUnit,
    );
  }

  formatQuantity(value: number | null | undefined, unit: string | null | undefined): string {
    return formatQuantityWithUnit(value, unit);
  }

  getStockChangeClass(movement: InventoryMovement): string {
    return movement.quantityChange >= 0 ? 'positive' : 'negative';
  }

  getRequestTypeLabel(request: AppRequest): string {
    if (request.type === 'ProductionJobReopen') {
      return 'Production reopen';
    }

    if (request.type === 'OrderReopen') {
      return 'Order reopen';
    }

    return 'Task reopen';
  }

  getRequestRelatedLabel(request: AppRequest): string {
    if (request.relatedEntityType === 'productionJob') {
      return request.relatedProductionJobNumber?.trim() || 'Production job';
    }

    if (request.relatedEntityType === 'order') {
      return request.relatedOrderNumber?.trim() || 'Order';
    }

    return request.relatedTaskTitle?.trim() || 'Task';
  }

  private getRelatedTasksForOrder(order: Order): Task[] {
    const productionJobIds = new Set(
      this.dashboardProductionJobs.filter((job) => job.orderId === order.id).map((job) => job.id),
    );
    const relatedTasks = new Map<number, Task>();

    for (const task of this.dashboardTasks) {
      if (
        task.orderId === order.id ||
        (task.productionJobId != null && productionJobIds.has(task.productionJobId))
      ) {
        relatedTasks.set(task.id, task);
      }
    }

    return Array.from(relatedTasks.values());
  }

  private getProductionJobById(
    productionJobId: number | null | undefined,
  ): ProductionJob | undefined {
    if (productionJobId == null) {
      return undefined;
    }

    return this.dashboardProductionJobs.find((job) => job.id === productionJobId);
  }

  private getRelatedOrderForTask(task: Task): Order | undefined {
    const productionJob = this.getProductionJobById(task.productionJobId);
    const orderId = productionJob?.orderId ?? task.orderId;

    if (orderId == null) {
      return undefined;
    }

    return this.dashboardOrders.find((order) => order.id === orderId);
  }

  getAssignedUserName(assignedUserId: number): string {
    const user = this.users.find((item) => item.id === assignedUserId);

    if (!user) {
      return `User #${assignedUserId}`;
    }

    return user.name;
  }

  get taskSectionTitle(): string {
    if (!this.currentUser) {
      return 'Tasks';
    }

    if (this.currentUser.role === 'Admin') {
      return 'Upcoming Tasks';
    }

    if (this.currentUser.role === 'Manager') {
      return 'Open Tasks';
    }

    return 'Your Tasks';
  }

  getRoleVisibleOrders(orders: Order[]): Order[] {
    if (!this.currentUser) {
      return [];
    }

    if (this.currentUser.role === 'Sales') {
      return orders.filter((order) => order.createdByUserId === this.currentUser?.id);
    }

    return orders;
  }

  getRoleVisibleCustomers(customers: Customer[]): Customer[] {
    if (!this.currentUser) {
      return [];
    }

    if (this.currentUser.role === 'Sales') {
      return customers.filter((customer) => customer.createdByUserId === this.currentUser?.id);
    }

    if (this.currentUser.role === 'Worker') {
      return [];
    }

    return customers;
  }

  private handleLoadError(error: any, fallbackMessage: string): void {
    console.error('Error loading dashboard:', error);
    this.loadError = getApiErrorMessage(error, fallbackMessage);
    this.isLoading = false;
    this.cdr.detectChanges();
  }
}
