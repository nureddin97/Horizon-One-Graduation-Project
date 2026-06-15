import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable, Subscription, forkJoin, of } from 'rxjs';
import { catchError, finalize, switchMap, take, timeout } from 'rxjs/operators';
import { AuthService } from '../../../core/services/auth.service';
import { ExchangeRateService } from '../../../core/services/exchange-rate.service';
import { ExportService } from '../../../core/services/export.service';
import { InventoryMovementService } from '../../../core/services/inventory-movement.service';
import { ItemService } from '../../../core/services/item.service';
import { OrderService } from '../../../core/services/order.service';
import { ProductionJobService } from '../../../core/services/production-job.service';
import { PurchaseOrderService } from '../../../core/services/purchase-order.service';
import { ReturnService } from '../../../core/services/return.service';
import { StockLocationService } from '../../../core/services/stock-location.service';
import { SupplierService } from '../../../core/services/supplier.service';
import { ExchangeRate } from '../../../shared/interfaces/currency.interface';
import { InventoryMovement } from '../../../shared/interfaces/inventory-movement.interface';
import { Item } from '../../../shared/interfaces/item.interface';
import { Order } from '../../../shared/interfaces/order.interface';
import { ProductionJob } from '../../../shared/interfaces/production-job.interface';
import { PurchaseOrder } from '../../../shared/interfaces/purchase-order.interface';
import { CustomerReturn } from '../../../shared/interfaces/return.interface';
import { StockLocation } from '../../../shared/interfaces/stock-location.interface';
import { Supplier } from '../../../shared/interfaces/supplier.interface';
import { User } from '../../../shared/interfaces/user.interface';
import {
  formatDisplayCurrencyMoney,
  formatDisplayDate,
  normalizeDisplayCurrency,
} from '../../../shared/utils/display-format.util';
import { formatQuantityWithUnit } from '../../../shared/utils/quantity-format.util';

type ReportKey = 'orders' | 'purchases' | 'production' | 'inventory' | 'suppliers' | 'returns';

interface ReportTab {
  key: ReportKey;
  label: string;
}

interface SummaryCard {
  label: string;
  value: string;
  note?: string;
  warning?: string;
}

interface MoneyTotal {
  currency: string;
  amount: number;
}

interface MissingRate {
  fromCurrency: string;
  toCurrency: string;
}

interface MoneySummary {
  totals: MoneyTotal[];
  baseCurrencyAmount: number | null;
  missingRates: MissingRate[];
}

@Component({
  selector: 'app-reports-page',
  imports: [CommonModule, FormsModule],
  templateUrl: './reports-page.html',
  styleUrl: './reports-page.scss',
})
export class ReportsPage implements OnInit, OnDestroy {
  readonly reportTabs: ReportTab[] = [
    { key: 'orders', label: 'Orders' },
    { key: 'purchases', label: 'Purchase Orders' },
    { key: 'production', label: 'Production' },
    { key: 'inventory', label: 'Inventory' },
    { key: 'suppliers', label: 'Suppliers' },
    { key: 'returns', label: 'Returns' },
  ];

  activeReport: ReportKey = 'orders';
  baseCurrency = 'TRY';
  isLoading = true;
  loadError = '';
  exportMessage = '';
  reportWarnings: string[] = [];

  dateFrom = '';
  dateTo = '';
  statusFilter = 'All';
  currencyFilter = 'All';
  supplierFilter = 'All';
  itemTypeFilter = 'All';
  stockLevelFilter = 'All';
  locationFilter = 'All';

  orders: Order[] = [];
  purchaseOrders: PurchaseOrder[] = [];
  productionJobs: ProductionJob[] = [];
  items: Item[] = [];
  suppliers: Supplier[] = [];
  returns: CustomerReturn[] = [];
  stockMovements: InventoryMovement[] = [];
  stockLocations: StockLocation[] = [];
  exchangeRates: ExchangeRate[] = [];
  private loadSubscription?: Subscription;
  private readonly reportSourceCount = 9;

  constructor(
    private authService: AuthService,
    private orderService: OrderService,
    private purchaseOrderService: PurchaseOrderService,
    private productionJobService: ProductionJobService,
    private itemService: ItemService,
    private supplierService: SupplierService,
    private returnService: ReturnService,
    private inventoryMovementService: InventoryMovementService,
    private stockLocationService: StockLocationService,
    private exchangeRateService: ExchangeRateService,
    private exportService: ExportService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.loadReports();
  }

  ngOnDestroy(): void {
    this.loadSubscription?.unsubscribe();
  }

  loadReports(): void {
    this.loadSubscription?.unsubscribe();
    this.isLoading = true;
    this.loadError = '';
    this.reportWarnings = [];
    this.exportMessage = '';

    this.loadSubscription = this.getReportContext().pipe(
      take(1),
      switchMap((user) => {
        this.baseCurrency = normalizeDisplayCurrency(user?.company?.baseCurrency, 'TRY');

        return this.loadReportBatch();
      }),
      timeout(18000),
      catchError(() => {
        this.loadError = 'Reports could not be loaded. Please try again.';

        return of(null);
      }),
      finalize(() => {
        this.isLoading = false;
        this.cdr.detectChanges();
      }),
    ).subscribe({
      next: (data) => {
        if (!data) {
          return;
        }

        this.orders = data.orders;
        this.purchaseOrders = data.purchaseOrders;
        this.productionJobs = data.productionJobs;
        this.items = data.items;
        this.suppliers = data.suppliers;
        this.returns = data.returns;
        this.stockMovements = data.stockMovements;
        this.stockLocations = data.stockLocations;
        this.exchangeRates = data.exchangeRates;
        this.loadError =
          this.reportWarnings.length === this.reportSourceCount
            ? 'Reports could not be loaded. Please try again.'
            : '';
      },
    });
  }

  selectReport(report: ReportKey): void {
    this.activeReport = report;
    this.statusFilter = 'All';
    this.currencyFilter = 'All';
    this.supplierFilter = 'All';
    this.itemTypeFilter = 'All';
    this.stockLevelFilter = 'All';
    this.locationFilter = 'All';
    this.exportMessage = '';
  }

  get activeReportLabel(): string {
    return this.reportTabs.find((tab) => tab.key === this.activeReport)?.label ?? 'Reports';
  }

  get showDateFilters(): boolean {
    return ['orders', 'purchases', 'production', 'returns'].includes(this.activeReport);
  }

  get showStatusFilter(): boolean {
    return ['orders', 'purchases', 'production', 'returns'].includes(this.activeReport);
  }

  get showCurrencyFilter(): boolean {
    return ['orders', 'purchases', 'returns'].includes(this.activeReport);
  }

  get showSupplierFilter(): boolean {
    return ['purchases', 'suppliers'].includes(this.activeReport);
  }

  get showInventoryFilters(): boolean {
    return this.activeReport === 'inventory';
  }

  get statusOptions(): string[] {
    const values = new Set<string>();
    const source =
      this.activeReport === 'orders'
        ? this.orders.map((item) => item.status)
        : this.activeReport === 'purchases'
          ? this.purchaseOrders.map((item) => item.status)
          : this.activeReport === 'production'
            ? this.productionJobs.map((item) => item.status)
            : this.activeReport === 'returns'
              ? this.returns.map((item) => item.status)
              : [];

    source.forEach((status) => values.add(status));

    return ['All', ...Array.from(values).sort()];
  }

  get currencyOptions(): string[] {
    const values = new Set<string>([this.baseCurrency]);

    this.orders.forEach((item) => values.add(normalizeDisplayCurrency(item.currency, this.baseCurrency)));
    this.purchaseOrders.forEach((item) =>
      values.add(normalizeDisplayCurrency(item.currency, this.baseCurrency)),
    );
    this.returns.forEach((item) =>
      values.add(normalizeDisplayCurrency(item.refundCurrency, this.baseCurrency)),
    );

    return ['All', ...Array.from(values).sort()];
  }

  get filteredOrders(): Order[] {
    return this.orders.filter((order) => {
      const currency = normalizeDisplayCurrency(order.currency, this.baseCurrency);

      return (
        this.matchesDateRange(order.orderDate) &&
        this.matchesOption(this.statusFilter, order.status) &&
        this.matchesOption(this.currencyFilter, currency)
      );
    });
  }

  get filteredPurchaseOrders(): PurchaseOrder[] {
    return this.purchaseOrders.filter((purchaseOrder) => {
      const currency = normalizeDisplayCurrency(purchaseOrder.currency, this.baseCurrency);

      return (
        this.matchesDateRange(purchaseOrder.orderDate) &&
        this.matchesOption(this.statusFilter, purchaseOrder.status) &&
        this.matchesOption(this.currencyFilter, currency) &&
        this.matchesOption(this.supplierFilter, String(purchaseOrder.supplierId))
      );
    });
  }

  get filteredProductionJobs(): ProductionJob[] {
    return this.productionJobs.filter(
      (job) =>
        this.matchesDateRange(job.startDate) &&
        this.matchesOption(this.statusFilter, job.status) &&
        this.matchesOption(this.locationFilter, String(job.outputLocationId ?? '')),
    );
  }

  get filteredItems(): Item[] {
    return this.items.filter((item) => {
      const locationMatch =
        this.locationFilter === 'All' ||
        (item.locationBalances ?? []).some(
          (balance) => String(balance.locationId) === this.locationFilter,
        );

      return (
        this.matchesOption(this.itemTypeFilter, item.itemType) &&
        this.matchesOption(this.stockLevelFilter, item.stockStatus) &&
        locationMatch
      );
    });
  }

  get filteredSuppliers(): Supplier[] {
    return this.suppliers.filter((supplier) =>
      this.matchesOption(this.supplierFilter, String(supplier.id)),
    );
  }

  get filteredReturns(): CustomerReturn[] {
    return this.returns.filter((item) => {
      const currency = normalizeDisplayCurrency(item.refundCurrency, this.baseCurrency);

      return (
        this.matchesDateRange(item.createdAt) &&
        this.matchesOption(this.statusFilter, item.status) &&
        this.matchesOption(this.currencyFilter, currency)
      );
    });
  }

  get orderMoneySummary(): MoneySummary {
    return this.buildMoneySummary(
      this.filteredOrders.map((order) => ({
        amount: order.paidAmount ?? 0,
        currency: order.currency,
      })),
    );
  }

  get purchaseMoneySummary(): MoneySummary {
    return this.buildMoneySummary(
      this.filteredPurchaseOrders.map((purchaseOrder) => ({
        amount: purchaseOrder.totalAmount,
        currency: purchaseOrder.currency,
      })),
    );
  }

  get returnMoneySummary(): MoneySummary {
    return this.buildMoneySummary(
      this.filteredReturns.map((item) => ({
        amount: item.refundAmount,
        currency: item.refundCurrency,
      })),
    );
  }

  get supplierMoneySummary(): MoneySummary {
    const entries = this.filteredSuppliers.flatMap((supplier) =>
      supplier.analytics?.totalOrderedByCurrency ?? [],
    );

    return this.buildMoneySummary(entries);
  }

  get activeSummaryCards(): SummaryCard[] {
    switch (this.activeReport) {
      case 'orders':
        return [
          { label: 'Orders', value: String(this.filteredOrders.length) },
          {
            label: 'Completed',
            value: String(this.filteredOrders.filter((order) => order.status === 'Completed').length),
          },
          this.moneySummaryCard('Paid amount', this.orderMoneySummary),
        ];
      case 'purchases':
        return [
          { label: 'Purchase orders', value: String(this.filteredPurchaseOrders.length) },
          {
            label: 'Waiting approval',
            value: String(
              this.filteredPurchaseOrders.filter((item) => item.status === 'Pending Approval').length,
            ),
          },
          this.moneySummaryCard('Ordered amount', this.purchaseMoneySummary),
        ];
      case 'production':
        return [
          { label: 'Production jobs', value: String(this.filteredProductionJobs.length) },
          {
            label: 'Completed',
            value: String(this.filteredProductionJobs.filter((job) => job.status === 'Completed').length),
          },
          {
            label: 'Waiting for materials',
            value: String(
              this.filteredProductionJobs.filter((job) => this.getReadinessLabel(job).includes('materials')).length,
            ),
          },
        ];
      case 'inventory':
        return [
          { label: 'Items', value: String(this.filteredItems.length) },
          {
            label: 'Low stock',
            value: String(this.filteredItems.filter((item) => item.stockStatus === 'Low Stock').length),
          },
          {
            label: 'Out of stock',
            value: String(this.filteredItems.filter((item) => item.stockStatus === 'Out of Stock').length),
          },
        ];
      case 'suppliers':
        return [
          { label: 'Suppliers', value: String(this.filteredSuppliers.length) },
          {
            label: 'Pending approvals',
            value: String(
              this.filteredSuppliers.reduce(
                (total, supplier) => total + (supplier.analytics?.pendingApprovalPurchaseOrders ?? 0),
                0,
              ),
            ),
          },
          this.moneySummaryCard('Ordered amount', this.supplierMoneySummary),
        ];
      case 'returns':
        return [
          { label: 'Returns', value: String(this.filteredReturns.length) },
          {
            label: 'Pending refunds',
            value: String(
              this.filteredReturns.filter((item) =>
                ['Pending', 'Partially Refunded'].includes(item.refundStatus),
              ).length,
            ),
          },
          this.moneySummaryCard('Refund amount', this.returnMoneySummary),
        ];
    }
  }

  get activeMoneySummary(): MoneySummary | null {
    if (this.activeReport === 'orders') {
      return this.orderMoneySummary;
    }

    if (this.activeReport === 'purchases') {
      return this.purchaseMoneySummary;
    }

    if (this.activeReport === 'suppliers') {
      return this.supplierMoneySummary;
    }

    if (this.activeReport === 'returns') {
      return this.returnMoneySummary;
    }

    return null;
  }

  get hasActiveReportData(): boolean {
    if (this.activeReport === 'orders') {
      return this.filteredOrders.length > 0;
    }

    if (this.activeReport === 'purchases') {
      return this.filteredPurchaseOrders.length > 0;
    }

    if (this.activeReport === 'production') {
      return this.filteredProductionJobs.length > 0;
    }

    if (this.activeReport === 'inventory') {
      return this.filteredItems.length > 0;
    }

    if (this.activeReport === 'suppliers') {
      return this.filteredSuppliers.length > 0;
    }

    return this.filteredReturns.length > 0;
  }

  exportActiveReport(): void {
    const dateStamp = new Date().toISOString().slice(0, 10);
    const filename = `${this.activeReportLabel} report ${dateStamp}`;
    let exported = false;

    if (this.activeReport === 'orders') {
      exported = this.exportService.exportRows(filename, this.filteredOrders, [
        { label: 'Order number', value: (row) => row.orderNumber },
        { label: 'Customer', value: (row) => row.customerName },
        { label: 'Order date', value: (row) => row.orderDate },
        { label: 'Status', value: (row) => row.status },
        { label: 'Payment status', value: (row) => this.getOrderPaymentStatus(row) },
        { label: 'Total amount', value: (row) => row.totalAmount },
        { label: 'Paid amount', value: (row) => row.paidAmount ?? 0 },
        { label: 'Remaining amount', value: (row) => row.remainingAmount ?? row.totalAmount },
        { label: 'Currency', value: (row) => normalizeDisplayCurrency(row.currency, this.baseCurrency) },
      ]);
    } else if (this.activeReport === 'purchases') {
      exported = this.exportService.exportRows(filename, this.filteredPurchaseOrders, [
        { label: 'PO number', value: (row) => row.purchaseOrderNumber },
        { label: 'Supplier', value: (row) => row.supplierName },
        { label: 'Order date', value: (row) => row.orderDate },
        { label: 'Expected date', value: (row) => row.expectedDate },
        { label: 'Status', value: (row) => row.status },
        { label: 'Submitted date', value: (row) => row.submittedAt },
        { label: 'Approved date', value: (row) => row.approvedAt },
        { label: 'Rejected date', value: (row) => row.rejectedAt },
        { label: 'Approval note', value: (row) => row.approvalNote },
        { label: 'Rejection reason', value: (row) => row.rejectionReason },
        { label: 'Total amount', value: (row) => row.totalAmount },
        { label: 'Currency', value: (row) => normalizeDisplayCurrency(row.currency, this.baseCurrency) },
      ]);
    } else if (this.activeReport === 'production') {
      exported = this.exportService.exportRows(filename, this.filteredProductionJobs, [
        { label: 'Production job', value: (row) => row.jobNumber },
        { label: 'Status', value: (row) => row.status },
        { label: 'Readiness', value: (row) => this.getReadinessLabel(row) },
        { label: 'Related orders', value: (row) => this.getRelatedOrdersLabel(row) },
        { label: 'Produced items', value: (row) => this.getProducedItemsLabel(row) },
        { label: 'Production location', value: (row) => row.outputLocationName ?? '-' },
        { label: 'Start date', value: (row) => row.startDate },
        { label: 'Due date', value: (row) => row.dueDate },
        { label: 'Completed date', value: (row) => row.completedAt },
      ]);
    } else if (this.activeReport === 'inventory') {
      exported = this.exportService.exportRows(filename, this.filteredItems, [
        { label: 'Item', value: (row) => row.name },
        { label: 'SKU', value: (row) => row.sku },
        { label: 'Item type', value: (row) => row.itemType },
        { label: 'Unit', value: (row) => row.unit },
        { label: 'Total stock', value: (row) => row.stock },
        { label: 'Minimum stock', value: (row) => row.minimumStockLevel },
        { label: 'Stock status', value: (row) => row.stockStatus },
        { label: 'Stock by location', value: (row) => this.getLocationStockLabel(row) },
      ]);
    } else if (this.activeReport === 'suppliers') {
      exported = this.exportService.exportRows(filename, this.filteredSuppliers, [
        { label: 'Supplier', value: (row) => row.name },
        { label: 'Status', value: (row) => row.status },
        { label: 'Linked materials', value: (row) => row.analytics?.linkedMaterialCount ?? 0 },
        { label: 'Preferred materials', value: (row) => row.analytics?.preferredMaterialCount ?? 0 },
        { label: 'Total POs', value: (row) => row.analytics?.totalPurchaseOrders ?? 0 },
        { label: 'Open POs', value: (row) => row.analytics?.openPurchaseOrders ?? 0 },
        { label: 'Pending approvals', value: (row) => row.analytics?.pendingApprovalPurchaseOrders ?? 0 },
        { label: 'Late deliveries', value: (row) => row.analytics?.lateReceivedCount ?? 0 },
        { label: 'Last order', value: (row) => row.analytics?.lastPurchaseOrderDate },
        { label: 'Last received', value: (row) => row.analytics?.lastReceivedDate },
        { label: 'Ordered totals', value: (row) => this.formatMoneyTotals(row.analytics?.totalOrderedByCurrency ?? []) },
      ]);
    } else if (this.activeReport === 'returns') {
      exported = this.exportService.exportRows(filename, this.filteredReturns, [
        { label: 'Return number', value: (row) => row.returnNumber },
        { label: 'Order number', value: (row) => row.orderNumber },
        { label: 'Customer', value: (row) => row.customerName },
        { label: 'Status', value: (row) => row.status },
        { label: 'Refund status', value: (row) => row.refundStatus },
        { label: 'Refund amount', value: (row) => row.refundAmount },
        { label: 'Refund currency', value: (row) => normalizeDisplayCurrency(row.refundCurrency, this.baseCurrency) },
        { label: 'Created date', value: (row) => row.createdAt },
        { label: 'Received date', value: (row) => row.receivedAt },
        { label: 'Completed date', value: (row) => row.completedAt },
      ]);
    }

    this.exportMessage = exported
      ? 'Report exported with the current filters.'
      : 'There is no report data to export.';
  }

  formatMoney(amount: number | null | undefined, currency?: string | null): string {
    return formatDisplayCurrencyMoney(amount, currency, this.baseCurrency);
  }

  formatDate(value: string | null | undefined): string {
    return formatDisplayDate(value);
  }

  formatQuantity(amount: number | null | undefined, unit?: string | null): string {
    return formatQuantityWithUnit(amount, unit);
  }

  formatMoneyTotals(totals: MoneyTotal[]): string {
    if (totals.length === 0) {
      return '-';
    }

    return totals.map((item) => this.formatMoney(item.amount, item.currency)).join(', ');
  }

  getLocationStockLabel(item: Item): string {
    const balances = item.locationBalances ?? [];

    if (balances.length === 0) {
      return '-';
    }

    return balances
      .map((balance) => `${balance.locationName}: ${this.formatQuantity(balance.quantity, item.unit)}`)
      .join('; ');
  }

  getReadinessLabel(job: ProductionJob): string {
    if ((job.outputLines?.length ?? 0) === 0) {
      return 'Missing produced items';
    }

    if (!job.outputLocationId) {
      return 'Missing production location';
    }

    if (job.status === 'Completed') {
      return 'Completed';
    }

    return 'Ready to review';
  }

  getRelatedOrdersLabel(job: ProductionJob): string {
    if (job.connectionMode === 'Internal' || (job.relatedOrders?.length ?? 0) === 0) {
      return 'Internal production';
    }

    return job.relatedOrders?.map((order) => order.orderNumber).join(', ') ?? '-';
  }

  getProducedItemsLabel(job: ProductionJob): string {
    const lines = job.outputLines ?? [];

    if (lines.length === 0) {
      return '-';
    }

    return lines
      .map((line) => `${line.itemName}: ${this.formatQuantity(line.quantity, line.unit)}`)
      .join(', ');
  }

  getSupplierName(supplierId: number): string {
    return this.suppliers.find((supplier) => supplier.id === supplierId)?.name ?? `Supplier #${supplierId}`;
  }

  getOrderPaymentStatus(order: Order): string {
    if (order.paymentStatus) {
      return order.paymentStatus;
    }

    const paidAmount = Number(order.paidAmount ?? 0);
    const totalAmount = Number(order.totalAmount ?? 0);

    if (paidAmount <= 0) {
      return 'Not paid';
    }

    return paidAmount + 0.000001 >= totalAmount ? 'Paid' : 'Partially paid';
  }

  private matchesDateRange(value: string | null | undefined): boolean {
    if (!value) {
      return true;
    }

    const date = String(value).slice(0, 10);

    if (this.dateFrom && date < this.dateFrom) {
      return false;
    }

    return !(this.dateTo && date > this.dateTo);
  }

  private matchesOption(filter: string, value: string): boolean {
    return filter === 'All' || filter === value;
  }

  private moneySummaryCard(label: string, summary: MoneySummary): SummaryCard {
    if (summary.missingRates.length > 0) {
      return {
        label,
        value: 'Rate missing',
        note: this.formatMoneyTotals(summary.totals),
        warning: this.getMissingRateMessage(summary.missingRates),
      };
    }

    return {
      label,
      value: this.formatMoney(summary.baseCurrencyAmount ?? 0, this.baseCurrency),
      note: this.formatMoneyTotals(summary.totals),
    };
  }

  private buildMoneySummary(entries: Array<{ amount?: number | null; currency?: string | null }>): MoneySummary {
    const totalsMap = new Map<string, number>();

    for (const entry of entries) {
      const amount = Number(entry.amount ?? 0);

      if (!Number.isFinite(amount)) {
        continue;
      }

      const currency = normalizeDisplayCurrency(entry.currency, this.baseCurrency);
      totalsMap.set(currency, this.roundMoney((totalsMap.get(currency) ?? 0) + amount));
    }

    const totals = Array.from(totalsMap.entries())
      .map(([currency, amount]) => ({ currency, amount: this.roundMoney(amount) }))
      .sort((a, b) => a.currency.localeCompare(b.currency));

    const missingRates: MissingRate[] = [];
    let baseAmount = 0;

    for (const total of totals) {
      if (total.currency === this.baseCurrency) {
        baseAmount += total.amount;
        continue;
      }

      const rate = this.findLatestExchangeRate(total.currency, this.baseCurrency);

      if (!rate) {
        missingRates.push({ fromCurrency: total.currency, toCurrency: this.baseCurrency });
        continue;
      }

      baseAmount += total.amount * Number(rate.rate);
    }

    return {
      totals,
      baseCurrencyAmount: missingRates.length === 0 ? this.roundMoney(baseAmount) : null,
      missingRates,
    };
  }

  private getMissingRateMessage(missingRates: MissingRate[]): string {
    const rates = missingRates
      .map((rate) => `${rate.fromCurrency} to ${rate.toCurrency}`)
      .join(', ');

    return `Missing exchange rates: ${rates}.`;
  }

  private findLatestExchangeRate(fromCurrency: string, toCurrency: string): ExchangeRate | undefined {
    if (fromCurrency === toCurrency) {
      return undefined;
    }

    const today = new Date().toISOString().slice(0, 10);

    return [...this.exchangeRates]
      .filter(
        (rate) =>
          normalizeDisplayCurrency(rate.fromCurrency) === fromCurrency &&
          normalizeDisplayCurrency(rate.toCurrency) === toCurrency &&
          String(rate.effectiveDate).slice(0, 10) <= today,
      )
      .sort((a, b) => String(b.effectiveDate).localeCompare(String(a.effectiveDate)) || b.id - a.id)[0];
  }

  private roundMoney(value: number): number {
    return Math.round((value + Number.EPSILON) * 100) / 100;
  }

  private getReportContext(): Observable<User | null> {
    const cachedUser = this.authService.getCurrentUser();

    if (cachedUser?.company) {
      return of(cachedUser);
    }

    if (!this.authService.getAccessToken()) {
      return of(cachedUser);
    }

    return this.authService.loadCurrentUser().pipe(
      timeout(8000),
      catchError(() => of(this.authService.getCurrentUser())),
    );
  }

  private loadReportBatch(): Observable<{
    orders: Order[];
    purchaseOrders: PurchaseOrder[];
    productionJobs: ProductionJob[];
    items: Item[];
    suppliers: Supplier[];
    returns: CustomerReturn[];
    stockMovements: InventoryMovement[];
    stockLocations: StockLocation[];
    exchangeRates: ExchangeRate[];
  }> {
    return forkJoin({
      orders: this.loadReportSource('Orders', this.orderService.getOrders(), []),
      purchaseOrders: this.loadReportSource(
        'Purchase orders',
        this.purchaseOrderService.getPurchaseOrders(),
        [],
      ),
      productionJobs: this.loadReportSource(
        'Production jobs',
        this.productionJobService.getProductionJobs(),
        [],
      ),
      items: this.loadReportSource('Inventory', this.itemService.getItems(), []),
      suppliers: this.loadReportSource('Suppliers', this.supplierService.getSupplierLookup(), []),
      returns: this.loadReportSource('Returns', this.returnService.getReturns(), []),
      stockMovements: this.loadReportSource(
        'Stock history',
        this.inventoryMovementService.getMovements({ limit: 250 }),
        [],
      ),
      stockLocations: this.loadReportSource(
        'Stock locations',
        this.stockLocationService.getLocationLookup(),
        [],
      ),
      exchangeRates: this.loadReportSource(
        'Exchange rates',
        this.exchangeRateService.getExchangeRates(),
        [],
      ),
    });
  }

  private loadReportSource<T>(
    label: string,
    source$: Observable<T>,
    fallback: T,
  ): Observable<T> {
    return source$.pipe(
      timeout(12000),
      catchError(() => {
        this.reportWarnings.push(`${label} could not be loaded. Showing an empty section.`);

        return of(fallback);
      }),
    );
  }
}
