import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnDestroy, OnInit, Optional } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin, Observable, of, Subscription } from 'rxjs';
import { catchError, finalize, switchMap, take, timeout } from 'rxjs/operators';
import { CustomerService } from '../../../core/services/customer.service';
import { ExchangeRateService } from '../../../core/services/exchange-rate.service';
import { ExportService } from '../../../core/services/export.service';
import { ItemService } from '../../../core/services/item.service';
import { QuotationService } from '../../../core/services/quotation.service';
import { AuthService } from '../../../core/services/auth.service';
import { CanWarnUnsavedChanges } from '../../../core/guards/unsaved-changes.guard';
import { Customer } from '../../../shared/interfaces/customer.interface';
import { ExchangeRate, SUPPORTED_CURRENCIES } from '../../../shared/interfaces/currency.interface';
import { Item } from '../../../shared/interfaces/item.interface';
import { User } from '../../../shared/interfaces/user.interface';
import {
  Quotation,
  QuotationLine,
  QuotationPayload,
  QuotationStatus,
} from '../../../shared/interfaces/quotation.interface';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';
import {
  formatDisplayCurrencyMoney,
  formatDisplayDate,
  normalizeDisplayCurrency,
} from '../../../shared/utils/display-format.util';
import {
  getQuantityInputMode,
  getQuantityStep,
  getQuantityUnitError,
  isValidQuantityForUnit,
  normalizeQuantityForUnit,
} from '../../../shared/utils/quantity-input.util';
import { ActivatedRoute } from '@angular/router';
import { CollaborationPanel } from '../../../shared/components/collaboration-panel/collaboration-panel';

type QuotationStatusFilter = QuotationStatus | 'All';

@Component({
  selector: 'app-quotations-page',
  imports: [CommonModule, FormsModule, CollaborationPanel],
  templateUrl: './quotations-page.html',
  styleUrl: './quotations-page.scss',
})
export class QuotationsPage implements OnInit, OnDestroy, CanWarnUnsavedChanges {
  readonly supportedCurrencies = SUPPORTED_CURRENCIES;
  readonly statuses: QuotationStatusFilter[] = [
    'All',
    'Draft',
    'Sent',
    'Accepted',
    'Rejected',
    'Converted',
    'Cancelled',
    'Expired',
  ];

  quotations: Quotation[] = [];
  customers: Customer[] = [];
  products: Item[] = [];
  exchangeRates: ExchangeRate[] = [];
  isLoading = true;
  loadError = '';
  loadWarnings: string[] = [];
  formError = '';
  actionError = '';
  actionSuccess = '';
  isSaving = false;
  showForm = false;
  isEditMode = false;
  editingQuotationId: number | null = null;
  expandedQuotationId: number | null = null;
  focusedQuotationId: number | null = null;
  expandedQuotation: Quotation | null = null;
  searchTerm = '';
  selectedStatus: QuotationStatusFilter = 'All';
  selectedCurrency = 'All';
  customerSearch = '';
  activeCustomerOptions: Customer[] = [];
  productSearch = '';
  productOptions: Item[] = [];
  selectedProductId: number | null = null;
  outputQuantity = 1;
  manualUnitPrice: number | null = null;
  lineEntryError = '';
  quotationLines: QuotationLine[] = [];
  private baseCurrency = 'TRY';
  private loadSubscription?: Subscription;
  private readonly sourceCount = 4;

  form = {
    customerId: null as number | null,
    quotationDate: this.today(),
    validUntil: '',
    currency: 'TRY',
    discountAmount: 0,
    notes: '',
    terms: '',
  };

  constructor(
    private quotationService: QuotationService,
    private customerService: CustomerService,
    private itemService: ItemService,
    private exchangeRateService: ExchangeRateService,
    private exportService: ExportService,
    private authService: AuthService,
    @Optional() private route: ActivatedRoute | null,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.route?.queryParamMap.subscribe((params) => {
      const search = params.get('search');
      const selectedId = Number(params.get('selectedId') ?? params.get('focus'));
      const fromGlobalSearch = params.get('fromGlobalSearch') === 'true';

      if (search !== null && !fromGlobalSearch) {
        this.searchTerm = search;
      }

      if (Number.isInteger(selectedId) && selectedId > 0) {
        this.focusedQuotationId = selectedId;
        this.expandedQuotationId = selectedId;
        this.syncExpandedQuotation();
        this.scrollToFocusedQuotation();
      }
    });
    this.loadData();
  }

  ngOnDestroy(): void {
    this.loadSubscription?.unsubscribe();
  }

  get companyBaseCurrency(): string {
    return this.baseCurrency;
  }

  get filteredQuotations(): Quotation[] {
    const search = this.searchTerm.trim().toLowerCase();

    return this.quotations.filter((quotation) => {
      const matchesSearch =
        !search ||
        quotation.quotationNumber.toLowerCase().includes(search) ||
        quotation.customerName.toLowerCase().includes(search);
      const matchesStatus =
        this.selectedStatus === 'All' || quotation.status === this.selectedStatus;
      const currency = normalizeDisplayCurrency(
        quotation.currency,
        this.companyBaseCurrency,
      );
      const matchesCurrency =
        this.selectedCurrency === 'All' || currency === this.selectedCurrency;

      return matchesSearch && matchesStatus && matchesCurrency;
    });
  }

  onCustomerSearchChange(): void {
    this.refreshCustomerOptions();
  }

  onProductSearchChange(): void {
    this.refreshProductOptions();
  }

  private refreshCustomerOptions(): void {
    const search = this.customerSearch.trim().toLowerCase();

    this.activeCustomerOptions = this.customers.filter((customer) => {
      const isSelected = customer.id === this.form.customerId;
      const isActive = customer.status === 'Active';
      const matchesSearch =
        !search ||
        customer.name.toLowerCase().includes(search) ||
        (customer.surname ?? '').toLowerCase().includes(search) ||
        this.getCustomerFullName(customer).toLowerCase().includes(search) ||
        (customer.companyName || customer.company || '').toLowerCase().includes(search) ||
        customer.email.toLowerCase().includes(search) ||
        customer.phone.toLowerCase().includes(search) ||
        (customer.labels ?? []).join(' ').toLowerCase().includes(search);

      return (isActive || isSelected) && matchesSearch;
    });
  }

  private refreshProductOptions(): void {
    const search = this.productSearch.trim().toLowerCase();

    this.productOptions = this.products.filter((product) => {
      const matchesSearch =
        !search ||
        product.name.toLowerCase().includes(search) ||
        product.sku.toLowerCase().includes(search);

      return product.itemType === 'Product' && product.status === 'Active' && matchesSearch;
    });
  }

  get subtotal(): number {
    return this.roundMoney(
      this.quotationLines.reduce((sum, line) => sum + line.lineTotal, 0),
    );
  }

  get totalAmount(): number {
    return this.roundMoney(this.subtotal - Number(this.form.discountAmount || 0));
  }

  loadData(): void {
    this.loadSubscription?.unsubscribe();
    this.isLoading = true;
    this.loadError = '';
    this.loadWarnings = [];

    this.loadSubscription = this.getQuotationContext().pipe(
      take(1),
      switchMap((user) => {
        this.baseCurrency = normalizeDisplayCurrency(
          user?.company?.baseCurrency,
          'TRY',
        );

        if (!this.showForm && !this.isEditMode) {
          this.form.currency = this.baseCurrency;
        }

        return this.loadQuotationBatch();
      }),
      timeout(18000),
      catchError(() => {
        this.loadError = 'Quotations could not be loaded. Please try again.';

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

        const { quotations, customers, products, exchangeRates } = data;
        this.quotations = quotations;
        this.customers = customers;
        this.products = products;
        this.exchangeRates = exchangeRates;
        this.refreshCustomerOptions();
        this.refreshProductOptions();
        this.syncExpandedQuotation();
        this.scrollToFocusedQuotation();
        this.loadError =
          this.loadWarnings.length === this.sourceCount
            ? 'Quotations could not be loaded. Please try again.'
            : '';
      },
    });
  }

  toggleForm(): void {
    this.showForm = !this.showForm;

    if (this.showForm && !this.isEditMode) {
      this.resetForm();
    }
  }

  selectCustomer(customer: Customer): void {
    this.form.customerId = customer.id;
    this.customerSearch = this.getCustomerShortName(customer);
    this.refreshCustomerOptions();
  }

  getSelectedCustomer(): Customer | null {
    return this.customers.find((customer) => customer.id === this.form.customerId) ?? null;
  }

  getCustomerAddressSummary(customer: Customer | null): string {
    const address =
      (customer?.addresses ?? []).find((item) => item.isDefault) ??
      (customer?.addresses ?? [])[0] ??
      null;

    if (!address) {
      return 'No address saved.';
    }

    return [
      address.address || address.addressLine,
      address.state || address.stateProvince || address.city,
      address.country,
    ]
      .filter(Boolean)
      .join(', ');
  }

  getCustomerShortName(customer: Customer): string {
    return customer.name || this.getCustomerFullName(customer);
  }

  getCustomerFullName(customer: Customer): string {
    return [customer.name, customer.surname].filter(Boolean).join(' ').trim() || customer.companyName || customer.company || '-';
  }

  clearCustomer(): void {
    this.form.customerId = null;
    this.customerSearch = '';
    this.refreshCustomerOptions();
  }

  selectProduct(product: Item): void {
    this.selectedProductId = product.id;
    this.productSearch = product.name;
    this.lineEntryError = '';
    this.refreshProductOptions();
  }

  clearSelectedProduct(): void {
    this.selectedProductId = null;
    this.productSearch = '';
    this.manualUnitPrice = null;
    this.refreshProductOptions();
  }

  onCurrencyChange(): void {
    if (this.quotationLines.length > 0) {
      this.quotationLines = [];
      this.lineEntryError =
        'Item lines were cleared so prices can be added in the selected currency.';
    }
  }

  addLine(): void {
    this.lineEntryError = '';
    const product = this.products.find((item) => item.id === Number(this.selectedProductId));

    if (!product) {
      this.lineEntryError = 'Choose a product.';
      return;
    }

    const quantity = normalizeQuantityForUnit(this.outputQuantity, product.unit);

    if (!isValidQuantityForUnit(quantity, product.unit)) {
      this.lineEntryError = getQuantityUnitError(product.unit);
      return;
    }

    const quoteCurrency = normalizeDisplayCurrency(
      this.form.currency,
      this.companyBaseCurrency,
    );
    const productCurrency = normalizeDisplayCurrency(
      product.priceCurrency,
      this.companyBaseCurrency,
    );
    const manualPrice = Number(this.manualUnitPrice || 0);
    let unitPrice = manualPrice > 0 ? this.roundMoney(manualPrice) : 0;
    let originalUnitPrice: number | null = null;
    let originalCurrency: string | null = null;
    let priceSource = manualPrice > 0 ? 'Manual' : 'Item price';

    if (unitPrice <= 0) {
      const itemPrice = this.roundMoney(Number(product.price || 0));

      if (productCurrency === quoteCurrency) {
        unitPrice = itemPrice;
      } else {
        const rate = this.findLatestExchangeRate(productCurrency, quoteCurrency);

        if (!rate) {
          this.lineEntryError = `Exchange rate from ${productCurrency} to ${quoteCurrency} is missing. Add the rate, change the quotation currency, or enter the unit price manually in ${quoteCurrency}.`;
          return;
        }

        unitPrice = this.roundMoney(itemPrice * Number(rate.rate));
        originalUnitPrice = itemPrice;
        originalCurrency = productCurrency;
        priceSource = 'Converted';
      }
    }

    const existingIndex = this.quotationLines.findIndex(
      (line) => line.itemId === product.id && line.unitPrice === unitPrice,
    );

    if (existingIndex >= 0) {
      const existing = this.quotationLines[existingIndex];
      const nextQuantity = this.roundQuantity(existing.quantity + quantity);
      this.quotationLines[existingIndex] = {
        ...existing,
        quantity: nextQuantity,
        lineTotal: this.roundMoney(nextQuantity * existing.unitPrice),
      };
    } else {
      this.quotationLines.push({
        itemId: product.id,
        itemName: product.name,
        itemType: 'Product',
        sku: product.sku,
        unit: product.unit,
        quantity,
        unitPrice,
        lineTotal: this.roundMoney(quantity * unitPrice),
        currency: quoteCurrency,
        originalUnitPrice,
        originalCurrency,
        priceSource,
      });
    }

    this.selectedProductId = null;
    this.productSearch = '';
    this.outputQuantity = 1;
    this.manualUnitPrice = null;
    this.refreshProductOptions();
  }

  removeLine(index: number): void {
    this.quotationLines.splice(index, 1);
  }

  toggleQuotationDetails(quotation: Quotation): void {
    const shouldClose = this.expandedQuotationId === quotation.id;
    this.expandedQuotationId = shouldClose ? null : quotation.id;
    this.expandedQuotation = shouldClose ? null : quotation;
  }

  private scrollToFocusedQuotation(): void {
    if (this.focusedQuotationId === null) {
      return;
    }

    window.setTimeout(() => {
      document
        .getElementById(`quotation-row-${this.focusedQuotationId}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }

  saveQuotation(): void {
    this.formError = '';

    if (!this.form.customerId) {
      this.formError = 'Customer is required.';
      return;
    }

    if (this.quotationLines.length === 0) {
      this.formError = 'Add at least one item.';
      return;
    }

    if (this.totalAmount < 0) {
      this.formError = 'Discount cannot be greater than subtotal.';
      return;
    }

    this.isSaving = true;
    const payload: QuotationPayload = {
      customerId: this.form.customerId,
      quotationDate: this.form.quotationDate,
      validUntil: this.form.validUntil || null,
      currency: this.form.currency,
      discountAmount: Number(this.form.discountAmount || 0),
      notes: this.form.notes,
      terms: this.form.terms,
      lineItems: this.quotationLines.map((line) => ({
        itemId: line.itemId,
        quantity: line.quantity,
        unitPrice: line.unitPrice,
        originalUnitPrice: line.originalUnitPrice,
        originalCurrency: line.originalCurrency,
        priceSource: line.priceSource,
      })),
    };
    const request =
      this.isEditMode && this.editingQuotationId
        ? this.quotationService.updateQuotation(this.editingQuotationId, payload)
        : this.quotationService.addQuotation(payload);

    (request as Observable<unknown>).subscribe({
      next: () => {
        this.isSaving = false;
        this.showForm = false;
        this.resetForm();
        this.loadData();
      },
      error: (error: unknown) => {
        this.formError = getApiErrorMessage(error, 'Quotation could not be saved.');
        this.isSaving = false;
      },
    });
  }

  editQuotation(quotation: Quotation): void {
    if (quotation.status !== 'Draft') {
      this.actionError = 'Only draft quotations can be edited.';
      return;
    }

    this.showForm = true;
    this.isEditMode = true;
    this.editingQuotationId = quotation.id;
    this.form = {
      customerId: quotation.customerId,
      quotationDate: quotation.quotationDate,
      validUntil: quotation.validUntil ?? '',
      currency: normalizeDisplayCurrency(quotation.currency, this.companyBaseCurrency),
      discountAmount: quotation.discountAmount ?? 0,
      notes: quotation.notes ?? '',
      terms: quotation.terms ?? '',
    };
    this.customerSearch = quotation.customerName;
    this.quotationLines = quotation.lineItems.map((line) => ({ ...line }));
    this.refreshCustomerOptions();
  }

  runAction(
    quotation: Quotation,
    action: 'send' | 'accept' | 'reject' | 'cancel' | 'convert',
  ): void {
    this.actionError = '';
    this.actionSuccess = '';
    let request: Observable<unknown>;

    if (action === 'reject') {
      const reason = window.prompt('Rejection reason');

      if (!reason?.trim()) {
        return;
      }

      request = this.quotationService.rejectQuotation(quotation.id, reason.trim());
    } else if (action === 'send') {
      request = this.quotationService.sendQuotation(quotation.id);
    } else if (action === 'accept') {
      request = this.quotationService.acceptQuotation(quotation.id);
    } else if (action === 'cancel') {
      const note = window.prompt('Cancellation note') ?? '';
      request = this.quotationService.cancelQuotation(quotation.id, note);
    } else {
      if (!window.confirm(`Convert ${quotation.quotationNumber} to an order?`)) {
        return;
      }
      request = this.quotationService.convertToOrder(quotation.id);
    }

    request.subscribe({
      next: () => {
        this.actionSuccess =
          action === 'convert'
            ? 'Quotation converted to order.'
            : 'Quotation updated.';
        this.loadData();
      },
      error: (error: unknown) => {
        this.actionError = getApiErrorMessage(error, 'Action could not be completed.');
      },
    });
  }

  exportQuotations(): void {
    this.exportService.exportRows('quotations', this.filteredQuotations, [
      { label: 'Quotation number', value: (row) => row.quotationNumber },
      { label: 'Customer', value: (row) => row.customerName },
      { label: 'Status', value: (row) => row.status },
      { label: 'Quotation date', value: (row) => row.quotationDate },
      { label: 'Valid until', value: (row) => row.validUntil || '-' },
      { label: 'Currency', value: (row) => normalizeDisplayCurrency(row.currency, this.companyBaseCurrency) },
      { label: 'Total', value: (row) => row.totalAmount },
      { label: 'Converted order', value: (row) => row.convertedOrderNumber || '-' },
    ]);
  }

  canSend(quotation: Quotation): boolean {
    return quotation.status === 'Draft';
  }

  canAcceptReject(quotation: Quotation): boolean {
    return quotation.status === 'Sent';
  }

  canConvert(quotation: Quotation): boolean {
    return quotation.status === 'Accepted' && !quotation.convertedOrderId;
  }

  canCancel(quotation: Quotation): boolean {
    return !['Converted', 'Cancelled'].includes(quotation.status);
  }

  formatMoney(amount: number | null | undefined, currency?: string | null): string {
    return formatDisplayCurrencyMoney(amount, currency, this.companyBaseCurrency);
  }

  formatDate(value: string | null | undefined): string {
    return formatDisplayDate(value);
  }

  getQuantityStep(unit: string): string {
    return getQuantityStep(unit);
  }

  getQuantityInputMode(unit: string): string {
    return getQuantityInputMode(unit);
  }

  getSelectedProduct(): Item | null {
    return this.products.find((product) => product.id === Number(this.selectedProductId)) ?? null;
  }

  getProductResultMeta(product: Item): string {
    const stockLabel =
      product.stockStatus || (product.stock > 0 ? 'In Stock' : 'Out of Stock');

    return `${product.sku || 'No SKU'} - ${this.formatMoney(product.price, product.priceCurrency)} - ${stockLabel}`;
  }

  getConvertedFromLabel(line: QuotationLine): string {
    if (!line.originalCurrency || line.originalUnitPrice == null) {
      return line.priceSource === 'Manual'
        ? `Manual price entered in ${normalizeDisplayCurrency(line.currency, this.companyBaseCurrency)}`
        : '';
    }

    return `Converted from ${this.formatMoney(line.originalUnitPrice, line.originalCurrency)}`;
  }

  resetForm(): void {
    this.isEditMode = false;
    this.editingQuotationId = null;
    this.formError = '';
    this.lineEntryError = '';
    this.customerSearch = '';
    this.productSearch = '';
    this.selectedProductId = null;
    this.outputQuantity = 1;
    this.manualUnitPrice = null;
    this.quotationLines = [];
    this.form = {
      customerId: null,
      quotationDate: this.today(),
      validUntil: '',
      currency: this.companyBaseCurrency,
      discountAmount: 0,
      notes: '',
      terms: '',
    };
    this.refreshCustomerOptions();
    this.refreshProductOptions();
  }

  hasUnsavedChanges(): boolean {
    return this.showForm && (this.quotationLines.length > 0 || !!this.form.customerId);
  }

  private findLatestExchangeRate(fromCurrency: string, toCurrency: string): ExchangeRate | null {
    const from = normalizeDisplayCurrency(
      fromCurrency,
      this.companyBaseCurrency,
    ) as ExchangeRate['fromCurrency'];
    const to = normalizeDisplayCurrency(
      toCurrency,
      this.companyBaseCurrency,
    ) as ExchangeRate['toCurrency'];

    if (from === to) {
      return {
        id: 0,
        companyId: 0,
        fromCurrency: from,
        toCurrency: to,
        rate: 1,
        effectiveDate: this.form.quotationDate,
        source: 'Same currency',
        createdAt: '',
        createdByUserId: 0,
      };
    }

    return [...this.exchangeRates]
      .filter(
        (rate) =>
          normalizeDisplayCurrency(rate.fromCurrency, this.companyBaseCurrency) === from &&
          normalizeDisplayCurrency(rate.toCurrency, this.companyBaseCurrency) === to &&
          rate.effectiveDate <= this.form.quotationDate,
      )
      .sort((a, b) => b.effectiveDate.localeCompare(a.effectiveDate))[0] ?? null;
  }

  private today(): string {
    return new Date().toISOString().slice(0, 10);
  }

  private roundMoney(value: number): number {
    return Math.round(Number(value || 0) * 100) / 100;
  }

  private roundQuantity(value: number): number {
    return Math.round(Number(value || 0) * 1000000) / 1000000;
  }

  private getQuotationContext(): Observable<User | null> {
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

  private loadQuotationBatch(): Observable<{
    quotations: Quotation[];
    customers: Customer[];
    products: Item[];
    exchangeRates: ExchangeRate[];
  }> {
    return forkJoin({
      quotations: this.loadSource(
        'Quotations',
        this.quotationService.getQuotations(),
        [],
      ),
      customers: this.loadSource(
        'Customers',
        this.customerService.getCustomerLookup(),
        [],
      ),
      products: this.loadSource(
        'Products',
        this.itemService.getItems('Product'),
        [],
      ),
      exchangeRates: this.loadSource(
        'Exchange rates',
        this.exchangeRateService.getExchangeRates(),
        [],
      ),
    });
  }

  private loadSource<T>(
    label: string,
    source$: Observable<T>,
    fallback: T,
  ): Observable<T> {
    return source$.pipe(
      timeout(12000),
      catchError((error: unknown) => {
        this.loadWarnings.push(
          `${label} could not be loaded. ${getApiErrorMessage(error, 'Please try again.')}`,
        );

        return of(fallback);
      }),
    );
  }

  private syncExpandedQuotation(): void {
    if (!this.expandedQuotationId) {
      this.expandedQuotation = null;
      return;
    }

    this.expandedQuotation =
      this.quotations.find((quotation) => quotation.id === this.expandedQuotationId) ?? null;

    if (!this.expandedQuotation) {
      this.expandedQuotationId = null;
    }
  }
}
