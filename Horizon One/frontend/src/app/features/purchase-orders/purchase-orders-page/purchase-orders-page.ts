import { ChangeDetectorRef, Component, HostListener, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { ExportService } from '../../../core/services/export.service';
import { ActivityLogService } from '../../../core/services/activity-log.service';
import { ItemService } from '../../../core/services/item.service';
import { PurchaseOrderService } from '../../../core/services/purchase-order.service';
import { StockLocationService } from '../../../core/services/stock-location.service';
import { ExchangeRateService } from '../../../core/services/exchange-rate.service';
import { FinancialRecordService } from '../../../core/services/financial-record.service';
import { SupplierService } from '../../../core/services/supplier.service';
import { UserService } from '../../../core/services/user.service';
import { AuthService } from '../../../core/services/auth.service';
import { ActivityList } from '../../../shared/components/activity-list/activity-list';
import { CollaborationPanel } from '../../../shared/components/collaboration-panel/collaboration-panel';
import { ScrollIntoViewOnOpenDirective } from '../../../shared/directives/scroll-into-view-on-open.directive';
import { ActivityLogEntry } from '../../../shared/interfaces/activity-log.interface';
import { FinancialRecord } from '../../../shared/interfaces/financial-record.interface';
import { Item } from '../../../shared/interfaces/item.interface';
import {
  PurchaseOrder,
  PurchaseOrderLineItem,
  PurchaseOrderPayload,
  PurchaseOrderStatus,
} from '../../../shared/interfaces/purchase-order.interface';
import { Supplier } from '../../../shared/interfaces/supplier.interface';
import { SupplierMaterialLink } from '../../../shared/interfaces/supplier-material-link.interface';
import { StockLocation } from '../../../shared/interfaces/stock-location.interface';
import { User } from '../../../shared/interfaces/user.interface';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';
import {
  formatDisplayDate,
  formatDisplayDateTime,
  formatDisplayCurrencyMoney,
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
import { UNSAVED_CHANGES_MESSAGE } from '../../../core/guards/unsaved-changes.guard';
import {
  ExchangeRate,
  SUPPORTED_CURRENCIES,
  SupportedCurrency,
} from '../../../shared/interfaces/currency.interface';

@Component({
  selector: 'app-purchase-orders-page',
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    ActivityList,
    CollaborationPanel,
    ScrollIntoViewOnOpenDirective,
  ],
  templateUrl: './purchase-orders-page.html',
  styleUrl: './purchase-orders-page.scss',
})
export class PurchaseOrdersPage implements OnInit {
  readonly supportedCurrencies = SUPPORTED_CURRENCIES;
  searchTerm = '';
  selectedStatus: 'All' | PurchaseOrderStatus = 'All';
  selectedLocationId: number | 'All' = 'All';
  purchaseOrders: PurchaseOrder[] = [];
  suppliers: Supplier[] = [];
  materials: Item[] = [];
  users: User[] = [];
  stockLocations: StockLocation[] = [];
  exchangeRates: ExchangeRate[] = [];
  financialRecords: FinancialRecord[] = [];

  showAddForm = false;
  formError = '';
  deleteError = '';
  receiveSuccess = '';
  isSaving = false;
  isEditMode = false;
  editingPurchaseOrderId: number | null = null;
  deletingPurchaseOrderId: number | null = null;
  receivingPurchaseOrderId: number | null = null;
  receivingFormPurchaseOrderId: number | null = null;
  reverseReceivingPurchaseOrder: PurchaseOrder | null = null;
  reverseReceivingReason = '';
  reverseReceivingError = '';
  reverseReceivingLoadingId: number | null = null;
  receiveLineQuantities: Record<number, number | null> = {};
  receiveLocationId: number | null = null;
  receiveError = '';
  unpaidReceivingPurchaseOrder: PurchaseOrder | null = null;
  pendingReceivePurchaseOrder: PurchaseOrder | null = null;
  approvalAction:
    | 'submit'
    | 'approve'
    | 'reject'
    | 'reopen'
    | 'markOrdered'
    | null = null;
  approvalActionPurchaseOrder: PurchaseOrder | null = null;
  approvalNote = '';
  rejectionReason = '';
  approvalActionError = '';
  approvalActionSuccess = '';
  approvalActionLoadingId: number | null = null;
  paymentPurchaseOrder: PurchaseOrder | null = null;
  paymentAmount: number | null = null;
  paymentCurrency: SupportedCurrency = 'TRY';
  paymentMethod = '';
  paymentDate = '';
  paymentNote = '';
  paymentError = '';
  paymentLoadingId: number | null = null;

  purchaseOrderForm!: FormGroup;
  lineItemForm!: FormGroup;
  purchaseOrderLineItems: PurchaseOrderLineItem[] = [];
  selectedMaterialStock: number | null = null;
  lineItemNotice = '';
  lineItemWarning = '';

  expandedPurchaseOrderId: number | null = null;
  focusedPurchaseOrderId: number | null = null;
  focusNotice = '';
  activityByPurchaseOrderId = new Map<number, ActivityLogEntry[]>();
  loadingActivityPurchaseOrderIds = new Set<number>();

  isLoading = true;
  loadError = '';

  readonly statusOptions: Array<'All' | PurchaseOrderStatus> = [
    'All',
    'Draft',
    'Pending Approval',
    'Approved',
    'Rejected',
    'Ordered',
    'Partially Received',
    'Received',
    'Cancelled',
  ];

  constructor(
    private purchaseOrderService: PurchaseOrderService,
    private supplierService: SupplierService,
    private itemService: ItemService,
    private stockLocationService: StockLocationService,
    private exchangeRateService: ExchangeRateService,
    private financialRecordService: FinancialRecordService,
    private authService: AuthService,
    private userService: UserService,
    private activityLogService: ActivityLogService,
    private exportService: ExportService,
    private route: ActivatedRoute,
    private cdr: ChangeDetectorRef,
    private fb: FormBuilder,
  ) {
    this.purchaseOrderForm = this.fb.group({
      supplierId: [null, [Validators.required]],
      orderDate: ['', [Validators.required]],
      expectedDate: [''],
      status: ['Draft', [Validators.required]],
      currency: [this.companyBaseCurrency, [Validators.required]],
      receivingLocationId: [null, [Validators.required]],
      notes: [''],
    });

    this.lineItemForm = this.fb.group({
      materialItemId: [null, [Validators.required]],
      quantity: [1, [Validators.required, Validators.min(0.000001)]],
      unitPrice: [null, [Validators.required, Validators.min(0.000001)]],
    });
  }

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      const focusId = Number(params.get('focus'));
      this.focusedPurchaseOrderId =
        Number.isInteger(focusId) && focusId > 0 ? focusId : null;

      if (this.focusedPurchaseOrderId !== null) {
        this.searchTerm = '';
        this.selectedStatus = 'All';
        this.expandedPurchaseOrderId = this.focusedPurchaseOrderId;
        this.focusNotice = '';
      }

      this.cdr.detectChanges();
    });

    this.loadPageData();

    this.lineItemForm.get('materialItemId')?.valueChanges.subscribe((materialItemId) => {
      this.updateSelectedMaterialStock(materialItemId);
      this.applyMaterialBuyingDefaults(materialItemId);
    });
    this.purchaseOrderForm.get('receivingLocationId')?.valueChanges.subscribe(() => {
      this.updateSelectedMaterialStock(this.lineItemForm.get('materialItemId')?.value);
    });

    this.purchaseOrderForm.get('supplierId')?.valueChanges.subscribe(() => {
      this.applyMaterialBuyingDefaults(this.lineItemForm.get('materialItemId')?.value);
    });
    this.purchaseOrderForm.get('currency')?.valueChanges.subscribe(() => {
      this.applyMaterialBuyingDefaults(this.lineItemForm.get('materialItemId')?.value);
      this.updateCurrencyChangeWarning();
    });
    this.lineItemForm.get('unitPrice')?.valueChanges.subscribe((unitPrice) => {
      this.handleUnitPriceChange(unitPrice);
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
      (this.purchaseOrderForm.dirty ||
        this.lineItemForm.dirty ||
        this.purchaseOrderLineItems.length > 0)
    );
  }

  get filteredPurchaseOrders(): PurchaseOrder[] {
    const term = this.searchTerm.toLowerCase().trim();

    return this.purchaseOrders.filter((purchaseOrder) => {
      const matchesStatus =
        this.selectedStatus === 'All' || purchaseOrder.status === this.selectedStatus;
      const matchesLocation =
        this.selectedLocationId === 'All' ||
        purchaseOrder.receivingLocationId === Number(this.selectedLocationId);
      const matchesSearch =
        !term ||
        purchaseOrder.purchaseOrderNumber.toLowerCase().includes(term) ||
        purchaseOrder.supplierName.toLowerCase().includes(term) ||
        purchaseOrder.notes.toLowerCase().includes(term) ||
        purchaseOrder.lineItems.some(
          (lineItem) =>
            lineItem.materialName.toLowerCase().includes(term) ||
            lineItem.sku.toLowerCase().includes(term),
        );

      return matchesStatus && matchesSearch && matchesLocation;
    });
  }

  get orderTotal(): number {
    return this.purchaseOrderLineItems.reduce((sum, lineItem) => sum + lineItem.lineTotal, 0);
  }

  getTodayDate(): string {
    return new Date().toISOString().split('T')[0];
  }

  getDefaultReceivingLocationId(): number | null {
    return this.stockLocations.find((location) => location.isDefault)?.id ?? this.stockLocations[0]?.id ?? null;
  }

  loadPageData(): void {
    this.isLoading = true;
    this.loadError = '';
    this.deleteError = '';

    forkJoin({
      purchaseOrders: this.purchaseOrderService.getPurchaseOrders(),
      suppliers: this.supplierService.getSupplierLookup(),
      materials: this.itemService.getItems('Material'),
      users: this.userService.getUserLookup(),
      stockLocations: this.stockLocationService.getLocationLookup(),
      exchangeRates: this.exchangeRateService.getExchangeRates(),
      financialRecords: this.financialRecordService.getRecords().pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ purchaseOrders, suppliers, materials, users, stockLocations, exchangeRates, financialRecords }) => {
        this.purchaseOrders = [...purchaseOrders];
        this.suppliers = [...suppliers];
        this.materials = [...materials];
        this.users = [...users];
        this.stockLocations = stockLocations.filter((location) => location.status === 'Active');
        if (!this.purchaseOrderForm.get('receivingLocationId')?.value) {
          this.purchaseOrderForm.patchValue(
            { receivingLocationId: this.getDefaultReceivingLocationId() },
            { emitEvent: false },
          );
        }
        this.exchangeRates = [...exchangeRates];
        this.financialRecords = [...financialRecords];
        this.isLoading = false;
        this.updateFocusedPurchaseOrderState();
        if (this.expandedPurchaseOrderId !== null) {
          this.loadPurchaseOrderActivity(this.expandedPurchaseOrderId);
        }
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.loadError = getApiErrorMessage(error, 'Failed to load purchase orders.');
        this.isLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  toggleAddForm(): void {
    if (!this.canManagePurchaseOrders) {
      return;
    }

    this.showAddForm = !this.showAddForm;
    this.formError = '';
    this.lineItemNotice = '';
    this.receiveSuccess = '';
    this.approvalActionSuccess = '';

    if (this.showAddForm) {
      this.isEditMode = false;
      this.editingPurchaseOrderId = null;
      this.resetForms();
    } else {
      this.isEditMode = false;
      this.editingPurchaseOrderId = null;
    }

    this.cdr.detectChanges();
  }

  startEdit(purchaseOrder: PurchaseOrder): void {
    if (!this.canEditPurchaseOrder(purchaseOrder)) {
      return;
    }

    this.showAddForm = true;
    this.isEditMode = true;
    this.editingPurchaseOrderId = purchaseOrder.id;
    this.formError = '';
    this.receiveSuccess = '';

    this.purchaseOrderForm.patchValue({
      supplierId: purchaseOrder.supplierId,
      orderDate: purchaseOrder.orderDate,
      expectedDate: purchaseOrder.expectedDate || '',
      status: 'Draft',
      currency: purchaseOrder.currency ?? 'TRY',
      receivingLocationId: purchaseOrder.receivingLocationId ?? this.getDefaultReceivingLocationId(),
      notes: purchaseOrder.notes,
    });
    this.purchaseOrderLineItems = purchaseOrder.lineItems.map((lineItem) => ({ ...lineItem }));
    this.lineItemForm.reset({
      materialItemId: null,
      quantity: 1,
      unitPrice: null,
    });
    this.selectedMaterialStock = null;
    this.purchaseOrderForm.markAsDirty();
    this.cdr.detectChanges();
  }

  addLineItem(): void {
    this.formError = '';

    if (this.lineItemForm.invalid) {
      this.lineItemForm.markAllAsTouched();
      this.cdr.detectChanges();
      return;
    }

    const formValue = this.lineItemForm.getRawValue();
    const material = this.materials.find((item) => item.id === formValue.materialItemId);

    if (!material) {
      this.formError = 'Choose a material item first.';
      this.cdr.detectChanges();
      return;
    }

    if (this.purchaseOrderLineItems.some((lineItem) => lineItem.materialItemId === material.id)) {
      this.formError = 'Add each material only once in a purchase order.';
      this.cdr.detectChanges();
      return;
    }

    const selectedSupplierLink = this.getSelectedSupplierLink();
    let quantity = Number(formValue.quantity);
    const unitPrice = Number(formValue.unitPrice);
    const sourceUnitPrice =
      selectedSupplierLink?.defaultUnitPrice ?? Number(material.price ?? 0);
    const sourceCurrency =
      selectedSupplierLink?.defaultUnitPriceCurrency ?? material.priceCurrency ?? 'TRY';
    const defaultPriceConversion = this.convertMoney(
      sourceUnitPrice,
      sourceCurrency,
      this.purchaseOrderCurrency,
      String(this.purchaseOrderForm.get('orderDate')?.value ?? ''),
    );
    const convertedDefaultUnitPrice =
      defaultPriceConversion.missing ? null : defaultPriceConversion.amount;
    const isConvertedDefault =
      convertedDefaultUnitPrice != null &&
      Math.abs(unitPrice - convertedDefaultUnitPrice) < 0.000001 &&
      sourceCurrency !== this.purchaseOrderCurrency;

    if (unitPrice <= 0) {
      this.formError = 'Enter a unit price greater than 0.';
      this.lineItemForm.get('unitPrice')?.markAsTouched();
      this.cdr.detectChanges();
      return;
    }

    if (!isValidQuantityForUnit(quantity, material.unit)) {
      this.formError = getQuantityUnitError(material.unit);
      this.cdr.detectChanges();
      return;
    }

    quantity = normalizeQuantityForUnit(quantity, material.unit);

    if (
      selectedSupplierLink?.minimumOrderQuantity != null &&
      quantity < selectedSupplierLink.minimumOrderQuantity
    ) {
      const minimumQuantity = normalizeQuantityForUnit(
        Number(selectedSupplierLink.minimumOrderQuantity),
        material.unit,
      );
      const confirmed = window.confirm(
        `This supplier requires a minimum order quantity of ${this.formatQuantity(minimumQuantity, material.unit)}. Do you want to update the quantity to ${this.formatQuantity(minimumQuantity, material.unit)}?`,
      );

      if (!confirmed) {
        this.lineItemNotice = '';
        this.cdr.detectChanges();
        return;
      }

      quantity = minimumQuantity;
      this.lineItemForm.patchValue({ quantity });
      this.lineItemNotice = `Quantity updated to the supplier minimum of ${this.formatQuantity(quantity, material.unit)}.`;
    }

    this.purchaseOrderLineItems = [
      ...this.purchaseOrderLineItems,
      {
        materialItemId: material.id,
        materialName: material.name,
        sku: material.sku,
        materialUnit: material.unit,
        quantity,
        receivedQuantity: 0,
        unitPrice,
        lineTotal: Math.round(quantity * unitPrice * 100) / 100,
        currency: this.purchaseOrderCurrency,
        originalUnitPrice: isConvertedDefault ? sourceUnitPrice : null,
        originalCurrency: isConvertedDefault ? sourceCurrency : null,
      },
    ];

    this.lineItemForm.reset({
      materialItemId: null,
      quantity: 1,
      unitPrice: null,
    });
    this.selectedMaterialStock = null;
    this.lineItemWarning = '';
    this.purchaseOrderForm.markAsDirty();
    this.cdr.detectChanges();
  }

  removeLineItem(index: number): void {
    this.purchaseOrderLineItems = this.purchaseOrderLineItems.filter((_, itemIndex) => itemIndex !== index);
    this.cdr.detectChanges();
  }

  savePurchaseOrder(): void {
    this.formError = '';
    this.receiveSuccess = '';

    if (this.purchaseOrderForm.invalid) {
      this.purchaseOrderForm.markAllAsTouched();
      this.cdr.detectChanges();
      return;
    }

    if (this.purchaseOrderLineItems.length === 0) {
      this.formError = 'Add at least one material line.';
      this.cdr.detectChanges();
      return;
    }

    if (this.hasLineCurrencyMismatch()) {
      this.formError =
        'Purchase order currency changed. Remove and add materials again, or keep the original currency so prices stay clear.';
      this.cdr.detectChanges();
      return;
    }

    this.isSaving = true;
    this.cdr.detectChanges();

    const formValue = this.purchaseOrderForm.getRawValue();
    const payload: PurchaseOrderPayload = {
      supplierId: Number(formValue.supplierId),
      orderDate: formValue.orderDate,
      expectedDate: formValue.expectedDate || '',
      notes: formValue.notes || '',
      status: formValue.status as 'Draft' | 'Cancelled',
      currency: formValue.currency as SupportedCurrency,
      receivingLocationId: Number(formValue.receivingLocationId) || this.getDefaultReceivingLocationId(),
      lineItems: this.purchaseOrderLineItems.map((lineItem) => ({
        materialItemId: lineItem.materialItemId,
        quantity: Number(lineItem.quantity),
        unitPrice: Number(lineItem.unitPrice),
      })),
    };

    const request$ =
      this.isEditMode && this.editingPurchaseOrderId !== null
        ? this.purchaseOrderService.updatePurchaseOrder(this.editingPurchaseOrderId, payload)
        : this.purchaseOrderService.addPurchaseOrder(payload);

    request$.subscribe({
      next: () => {
        this.resetForms();
        this.showAddForm = false;
        this.isSaving = false;
        this.isEditMode = false;
        this.editingPurchaseOrderId = null;
        this.loadPageData();
      },
      error: (error) => {
        this.formError = getApiErrorMessage(
          error,
          this.isEditMode
            ? 'Could not update this purchase order.'
            : 'Could not save this purchase order.',
        );
        this.isSaving = false;
        this.cdr.detectChanges();
      },
    });
  }

  deletePurchaseOrder(purchaseOrder: PurchaseOrder): void {
    if (!window.confirm(`Delete ${purchaseOrder.purchaseOrderNumber}?`)) {
      return;
    }

    this.deleteError = '';
    this.deletingPurchaseOrderId = purchaseOrder.id;
    this.cdr.detectChanges();

    this.purchaseOrderService.deletePurchaseOrder(purchaseOrder.id).subscribe({
      next: () => {
        this.deletingPurchaseOrderId = null;
        this.loadPageData();
      },
      error: (error) => {
        this.deleteError = getApiErrorMessage(error, 'Could not delete this purchase order.');
        this.deletingPurchaseOrderId = null;
        this.cdr.detectChanges();
      },
    });
  }

  startReceivePurchaseOrder(purchaseOrder: PurchaseOrder): void {
    this.formError = '';
    this.deleteError = '';
    this.receiveSuccess = '';
    this.receiveError = '';
    this.receivingFormPurchaseOrderId = purchaseOrder.id;
    this.expandedPurchaseOrderId = purchaseOrder.id;
    this.receiveLineQuantities = {};
    this.receiveLocationId = purchaseOrder.receivingLocationId ?? this.getDefaultReceivingLocationId();

    for (const lineItem of purchaseOrder.lineItems) {
      const remainingQuantity = this.getRemainingQuantity(lineItem);
      this.receiveLineQuantities[lineItem.materialItemId] =
        remainingQuantity > 0 ? remainingQuantity : null;
    }

    this.cdr.detectChanges();
  }

  cancelReceivePurchaseOrder(): void {
    this.receivingFormPurchaseOrderId = null;
    this.receiveLineQuantities = {};
    this.receiveLocationId = null;
    this.receiveError = '';
    this.cdr.detectChanges();
  }

  receivePurchaseOrder(purchaseOrder: PurchaseOrder, forceReceive = false): void {
    this.formError = '';
    this.deleteError = '';
    this.receiveSuccess = '';
    this.receiveError = '';

    const payload = {
      lineItems: purchaseOrder.lineItems
        .map((lineItem) => ({
          materialItemId: lineItem.materialItemId,
          quantityReceived: Number(
            this.receiveLineQuantities[lineItem.materialItemId] ?? 0,
          ),
        }))
        .filter((lineItem) => lineItem.quantityReceived > 0),
    };

    if (payload.lineItems.length === 0) {
      this.receiveError = 'Enter at least one quantity to receive.';
      this.cdr.detectChanges();
      return;
    }

    for (const lineItem of purchaseOrder.lineItems) {
      const quantityReceived = Number(
        this.receiveLineQuantities[lineItem.materialItemId] ?? 0,
      );
      const remainingQuantity = this.getRemainingQuantity(lineItem);

      if (!Number.isFinite(quantityReceived)) {
        this.receiveError = 'Enter a valid receive quantity.';
        this.cdr.detectChanges();
        return;
      }

      if (quantityReceived < 0) {
        this.receiveError = 'Receive quantity cannot be negative.';
        this.cdr.detectChanges();
        return;
      }

      if (quantityReceived > 0 && !isValidQuantityForUnit(quantityReceived, lineItem.materialUnit)) {
        this.receiveError = getQuantityUnitError(lineItem.materialUnit);
        this.cdr.detectChanges();
        return;
      }

      if (quantityReceived > remainingQuantity) {
        this.receiveError = `Cannot receive more than the remaining quantity for ${lineItem.materialName}.`;
        this.cdr.detectChanges();
        return;
      }

      if (quantityReceived > 0) {
        this.receiveLineQuantities[lineItem.materialItemId] = normalizeQuantityForUnit(
          quantityReceived,
          lineItem.materialUnit,
        );
      }
    }

    payload.lineItems = purchaseOrder.lineItems
      .map((lineItem) => ({
        materialItemId: lineItem.materialItemId,
        quantityReceived: Number(this.receiveLineQuantities[lineItem.materialItemId] ?? 0),
      }))
      .filter((lineItem) => lineItem.quantityReceived > 0);

    if (!forceReceive && this.getPurchaseOrderPaymentStatus(purchaseOrder) !== 'Paid') {
      this.pendingReceivePurchaseOrder = purchaseOrder;
      this.unpaidReceivingPurchaseOrder = purchaseOrder;
      this.cdr.detectChanges();
      return;
    }

    this.receivingPurchaseOrderId = purchaseOrder.id;
    this.cdr.detectChanges();

    this.purchaseOrderService.receivePurchaseOrder(purchaseOrder.id, payload).subscribe({
      next: (response) => {
        this.purchaseOrders = this.purchaseOrders.map((item) =>
          item.id === response.purchaseOrder.id ? response.purchaseOrder : item,
        );
        this.receiveSuccess = response.message;
        this.receivingPurchaseOrderId = null;
        this.receivingFormPurchaseOrderId = null;
        this.receiveLineQuantities = {};
        if (this.expandedPurchaseOrderId === purchaseOrder.id) {
          this.loadPurchaseOrderActivity(purchaseOrder.id);
        }
        this.loadPageData();
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.receiveError = getApiErrorMessage(error, 'Could not receive this purchase order.');
        this.receivingPurchaseOrderId = null;
        this.cdr.detectChanges();
      },
    });
  }

  toggleExpandedPurchaseOrder(purchaseOrderId: number): void {
    if (this.expandedPurchaseOrderId === purchaseOrderId) {
      this.expandedPurchaseOrderId = null;
      this.cdr.detectChanges();
      return;
    }

    this.expandedPurchaseOrderId = purchaseOrderId;
    this.loadPurchaseOrderActivity(purchaseOrderId);
    this.cdr.detectChanges();
  }

  loadPurchaseOrderActivity(purchaseOrderId: number): void {
    if (this.loadingActivityPurchaseOrderIds.has(purchaseOrderId)) {
      return;
    }

    this.loadingActivityPurchaseOrderIds.add(purchaseOrderId);

    this.activityLogService.getEntityActivity('purchaseOrder', purchaseOrderId, 10).subscribe({
      next: (activity) => {
        this.activityByPurchaseOrderId.set(purchaseOrderId, activity);
        this.loadingActivityPurchaseOrderIds.delete(purchaseOrderId);
        this.cdr.detectChanges();
      },
      error: () => {
        this.activityByPurchaseOrderId.set(purchaseOrderId, []);
        this.loadingActivityPurchaseOrderIds.delete(purchaseOrderId);
        this.cdr.detectChanges();
      },
    });
  }

  getPurchaseOrderActivity(purchaseOrderId: number): ActivityLogEntry[] {
    return this.activityByPurchaseOrderId.get(purchaseOrderId) ?? [];
  }

  getPurchasePaymentRecords(purchaseOrder: PurchaseOrder): FinancialRecord[] {
    return this.financialRecords.filter(
      (record) =>
        record.sourceType === 'Purchase Order' &&
        record.sourceId === purchaseOrder.id &&
        record.type === 'Purchase' &&
        record.status !== 'Cancelled',
    );
  }

  getPurchaseOrderPaidAmount(purchaseOrder: PurchaseOrder): number {
    return Math.round(
      this.getPurchasePaymentRecords(purchaseOrder).reduce((sum, record) => {
        const conversion = this.convertMoney(
          record.amount,
          record.currency,
          purchaseOrder.currency,
          record.recordDate,
        );

        return conversion.missing ? sum : sum + conversion.amount;
      }, 0) * 100,
    ) / 100;
  }

  getPurchaseOrderRemainingAmount(purchaseOrder: PurchaseOrder): number {
    return Math.max(
      Math.round(
        (Number(purchaseOrder.totalAmount ?? 0) -
          this.getPurchaseOrderPaidAmount(purchaseOrder)) *
          100,
      ) / 100,
      0,
    );
  }

  getPurchaseOrderPaymentStatus(purchaseOrder: PurchaseOrder): 'Not paid' | 'Partially paid' | 'Paid' {
    const paidAmount = this.getPurchaseOrderPaidAmount(purchaseOrder);
    const totalAmount = Number(purchaseOrder.totalAmount ?? 0);

    if (paidAmount <= 0) {
      return 'Not paid';
    }

    return paidAmount + 0.000001 >= totalAmount ? 'Paid' : 'Partially paid';
  }

  shouldShowPaymentStatus(purchaseOrder: PurchaseOrder): boolean {
    return ['Ordered', 'Partially Received', 'Received'].includes(purchaseOrder.status);
  }

  canRecordPayment(purchaseOrder: PurchaseOrder): boolean {
    return (
      this.canApprovePurchasing &&
      ['Ordered', 'Partially Received', 'Received'].includes(purchaseOrder.status) &&
      this.getPurchaseOrderPaymentStatus(purchaseOrder) !== 'Paid'
    );
  }

  openPaymentModal(purchaseOrder: PurchaseOrder): void {
    this.paymentPurchaseOrder = purchaseOrder;
    this.paymentAmount = this.getPurchaseOrderRemainingAmount(purchaseOrder);
    this.paymentCurrency = normalizeDisplayCurrency(
      purchaseOrder.currency,
      this.companyBaseCurrency,
    ) as SupportedCurrency;
    this.paymentDate = this.getTodayDate();
    this.paymentMethod = '';
    this.paymentNote = '';
    this.paymentError = '';
    this.cdr.detectChanges();
  }

  cancelPaymentModal(): void {
    this.paymentPurchaseOrder = null;
    this.paymentAmount = null;
    this.paymentCurrency = this.companyBaseCurrency;
    this.paymentMethod = '';
    this.paymentDate = '';
    this.paymentNote = '';
    this.paymentError = '';
    this.cdr.detectChanges();
  }

  recordPayment(): void {
    const purchaseOrder = this.paymentPurchaseOrder;

    if (!purchaseOrder || this.paymentLoadingId === purchaseOrder.id) {
      return;
    }

    const amount = Number(this.paymentAmount ?? 0);

    if (!Number.isFinite(amount) || amount <= 0) {
      this.paymentError = 'Payment amount must be greater than 0.';
      this.cdr.detectChanges();
      return;
    }

    this.paymentCurrency = normalizeDisplayCurrency(
      purchaseOrder.currency,
      this.companyBaseCurrency,
    ) as SupportedCurrency;
    const paymentInPurchaseCurrency = this.convertMoney(
      amount,
      this.paymentCurrency,
      purchaseOrder.currency,
      this.paymentDate,
    );

    if (paymentInPurchaseCurrency.missing) {
      this.paymentError = `Exchange rate from ${this.paymentCurrency} to ${purchaseOrder.currency ?? this.companyBaseCurrency} is missing.`;
      this.cdr.detectChanges();
      return;
    }

    if (paymentInPurchaseCurrency.amount > this.getPurchaseOrderRemainingAmount(purchaseOrder) + 0.000001) {
      this.paymentError = 'Payment amount cannot be greater than the remaining amount.';
      this.cdr.detectChanges();
      return;
    }

    this.paymentLoadingId = purchaseOrder.id;
    this.paymentError = '';
    this.cdr.detectChanges();

    this.purchaseOrderService.recordPayment(purchaseOrder.id, {
      amount,
      currency: this.paymentCurrency,
      paymentDate: this.paymentDate,
      paymentMethod: this.paymentMethod,
      note: this.paymentNote,
    }).subscribe({
      next: () => {
        this.receiveSuccess = 'Payment recorded.';
        this.paymentLoadingId = null;
        this.cancelPaymentModal();
        this.loadPageData();
      },
      error: (error) => {
        this.paymentError = getApiErrorMessage(error, 'Could not record this payment.');
        this.paymentLoadingId = null;
        this.cdr.detectChanges();
      },
    });
  }

  getSelectedMaterial(): Item | undefined {
    const materialItemId = Number(this.lineItemForm.get('materialItemId')?.value);

    return this.materials.find((material) => material.id === materialItemId);
  }

  cancelUnpaidReceivingWarning(): void {
    this.unpaidReceivingPurchaseOrder = null;
    this.pendingReceivePurchaseOrder = null;
    this.cdr.detectChanges();
  }

  continueUnpaidReceiving(): void {
    const purchaseOrder = this.pendingReceivePurchaseOrder;

    if (!purchaseOrder) {
      return;
    }

    this.unpaidReceivingPurchaseOrder = null;
    this.pendingReceivePurchaseOrder = null;
    this.receivePurchaseOrder(purchaseOrder, true);
  }

  startReverseReceiving(purchaseOrder: PurchaseOrder): void {
    this.reverseReceivingPurchaseOrder = purchaseOrder;
    this.reverseReceivingReason = '';
    this.reverseReceivingError = '';
    this.expandedPurchaseOrderId = purchaseOrder.id;
    this.cdr.detectChanges();
  }

  cancelReverseReceiving(): void {
    this.reverseReceivingPurchaseOrder = null;
    this.reverseReceivingReason = '';
    this.reverseReceivingError = '';
    this.cdr.detectChanges();
  }

  getReceivedLineItems(purchaseOrder: PurchaseOrder): PurchaseOrderLineItem[] {
    return purchaseOrder.lineItems.filter(
      (lineItem) => Number(lineItem.receivedQuantity ?? 0) > 0,
    );
  }

  reverseReceiving(): void {
    if (!this.reverseReceivingPurchaseOrder) {
      return;
    }

    const reason = this.reverseReceivingReason.trim();

    if (reason.length < 3) {
      this.reverseReceivingError = 'Enter a reversal reason.';
      this.cdr.detectChanges();
      return;
    }

    const purchaseOrder = this.reverseReceivingPurchaseOrder;
    this.reverseReceivingLoadingId = purchaseOrder.id;
    this.reverseReceivingError = '';

    this.purchaseOrderService.reverseReceiving(purchaseOrder.id, { reason }).subscribe({
      next: (response) => {
        this.purchaseOrders = this.purchaseOrders.map((item) =>
          item.id === response.purchaseOrder.id ? response.purchaseOrder : item,
        );
        this.receiveSuccess = response.message;
        this.reverseReceivingLoadingId = null;
        this.cancelReverseReceiving();
        if (this.expandedPurchaseOrderId === purchaseOrder.id) {
          this.loadPurchaseOrderActivity(purchaseOrder.id);
        }
        this.loadPageData();
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.reverseReceivingError = getApiErrorMessage(
          error,
          'Could not reverse this receiving.',
        );
        this.reverseReceivingLoadingId = null;
        this.cdr.detectChanges();
      },
    });
  }

  getSelectedSupplier(): Supplier | undefined {
    const supplierId = Number(this.purchaseOrderForm.get('supplierId')?.value);

    if (!Number.isInteger(supplierId)) {
      return undefined;
    }

    return this.suppliers.find((supplier) => supplier.id === supplierId);
  }

  getSelectedSupplierContext(): string {
    const supplier = this.getSelectedSupplier();
    const analytics = supplier?.analytics;

    if (!supplier || !analytics) {
      return '';
    }

    const lastOrder = analytics.lastPurchaseOrderDate
      ? `Last order: ${analytics.lastPurchaseOrderDate}`
      : 'No purchases yet';

    return `${analytics.linkedMaterialCount} linked material(s), ${analytics.preferredMaterialCount} preferred - ${lastOrder}.`;
  }

  getSelectedSupplierWarning(): string {
    const analytics = this.getSelectedSupplier()?.analytics;

    if (!analytics) {
      return '';
    }

    if (analytics.pendingApprovalPurchaseOrders > 0) {
      return `${analytics.pendingApprovalPurchaseOrders} purchase order(s) are waiting for approval.`;
    }

    if (analytics.lateReceivedCount > 0) {
      return `${analytics.lateReceivedCount} late delivery record(s) found for this supplier.`;
    }

    return '';
  }

  getSelectedSupplierLink(): SupplierMaterialLink | null {
    const selectedMaterial = this.getSelectedMaterial();
    const supplierId = Number(this.purchaseOrderForm.get('supplierId')?.value);

    if (!selectedMaterial || !Number.isInteger(supplierId)) {
      return selectedMaterial?.preferredSupplierLink ?? null;
    }

    return (
      (selectedMaterial.supplierLinks ?? []).find(
        (link) => link.supplierId === supplierId,
      ) ??
      selectedMaterial.preferredSupplierLink ??
      null
    );
  }

  getSelectedMaterialBuyingNote(): string {
    const selectedMaterial = this.getSelectedMaterial();

    if (!selectedMaterial) {
      return '';
    }

    const supplierLink = this.getSelectedSupplierLink();

    if (!supplierLink && (selectedMaterial.supplierLinks?.length ?? 0) === 0) {
      return 'No supplier has been added for this material yet.';
    }

    if (!supplierLink) {
      return 'Choose a supplier to see usual buying details for this material.';
    }

    const pieces = [
      supplierLink.preferredSupplier ? 'Preferred supplier' : '',
      supplierLink.defaultUnitPrice != null
        ? `Usual price: ${this.formatMoney(
            supplierLink.defaultUnitPrice,
            supplierLink.defaultUnitPriceCurrency,
          )}`
        : '',
      supplierLink.minimumOrderQuantity != null
        ? `Minimum order quantity: ${this.formatQuantity(supplierLink.minimumOrderQuantity, selectedMaterial.unit)}`
        : '',
      supplierLink.leadTimeDays != null
        ? `Lead time: ${supplierLink.leadTimeDays} ${supplierLink.leadTimeDays === 1 ? 'day' : 'days'}`
        : '',
    ].filter(Boolean);

    return pieces.length > 0
      ? pieces.join(' - ')
      : `${supplierLink.supplierName} can provide this material.`;
  }

  updateSelectedMaterialStock(materialItemId: number | null): void {
    const receivingLocationId = Number(this.purchaseOrderForm.get('receivingLocationId')?.value) || null;

    if (materialItemId == null || receivingLocationId == null) {
      this.selectedMaterialStock = null;
      return;
    }

    const material = this.materials.find((item) => item.id === Number(materialItemId));
    this.selectedMaterialStock =
      material?.locationBalances?.find((balance) => balance.locationId === receivingLocationId)?.quantity ??
      0;
    this.cdr.detectChanges();
  }

  formatQuantity(value: number | null | undefined, unit: string | null | undefined): string {
    return formatQuantityWithUnit(value, unit);
  }

  openApprovalAction(
    purchaseOrder: PurchaseOrder,
    action: 'submit' | 'approve' | 'reject' | 'reopen' | 'markOrdered',
  ): void {
    this.approvalAction = action;
    this.approvalActionPurchaseOrder = purchaseOrder;
    this.approvalNote = '';
    this.rejectionReason = '';
    this.approvalActionError = '';
    this.cdr.detectChanges();
  }

  cancelApprovalAction(): void {
    this.approvalAction = null;
    this.approvalActionPurchaseOrder = null;
    this.approvalNote = '';
    this.rejectionReason = '';
    this.approvalActionError = '';
    this.cdr.detectChanges();
  }

  confirmApprovalAction(): void {
    const purchaseOrder = this.approvalActionPurchaseOrder;

    if (!purchaseOrder || !this.approvalAction) {
      return;
    }

    if (this.approvalAction === 'reject' && !this.rejectionReason.trim()) {
      this.approvalActionError = 'Rejection reason is required.';
      this.cdr.detectChanges();
      return;
    }

    this.approvalActionError = '';
    this.approvalActionSuccess = '';
    this.approvalActionLoadingId = purchaseOrder.id;
    this.cdr.detectChanges();

    const request$ =
      this.approvalAction === 'submit'
        ? this.purchaseOrderService.submitForApproval(purchaseOrder.id)
        : this.approvalAction === 'approve'
          ? this.purchaseOrderService.approvePurchaseOrder(
              purchaseOrder.id,
              this.approvalNote,
            )
          : this.approvalAction === 'reject'
            ? this.purchaseOrderService.rejectPurchaseOrder(
                purchaseOrder.id,
                this.rejectionReason,
              )
            : this.approvalAction === 'reopen'
              ? this.purchaseOrderService.reopenPurchaseOrder(purchaseOrder.id)
              : this.purchaseOrderService.markPurchaseOrderOrdered(purchaseOrder.id);

    request$.subscribe({
      next: (updatedPurchaseOrder) => {
        this.purchaseOrders = this.purchaseOrders.map((item) =>
          item.id === updatedPurchaseOrder.id ? updatedPurchaseOrder : item,
        );
        this.approvalActionSuccess = this.getApprovalActionSuccessMessage(
          updatedPurchaseOrder,
        );
        this.approvalActionLoadingId = null;
        this.cancelApprovalAction();
        this.loadPurchaseOrderActivity(updatedPurchaseOrder.id);
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.approvalActionError = getApiErrorMessage(
          error,
          'Could not update approval status.',
        );
        this.approvalActionLoadingId = null;
        this.cdr.detectChanges();
      },
    });
  }

  formatMoney(value: number | null | undefined, currency?: string | null): string {
    return formatDisplayCurrencyMoney(value, currency, this.purchaseOrderCurrency);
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

  get purchaseOrderCurrency(): string {
    return String(this.purchaseOrderForm.get('currency')?.value ?? 'TRY');
  }

  get companyBaseCurrency(): SupportedCurrency {
    return normalizeDisplayCurrency(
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

  canAddLineItem(): boolean {
    return this.lineItemForm.valid;
  }

  private handleUnitPriceChange(unitPrice: unknown): void {
    const price = Number(unitPrice);

    if (Number.isFinite(price) && price > 0 && this.lineItemWarning) {
      this.lineItemWarning = '';
      this.lineItemNotice = `Manual price entered in ${this.purchaseOrderCurrency}.`;
      this.cdr.detectChanges();
    }
  }

  private hasLineCurrencyMismatch(): boolean {
    return this.purchaseOrderLineItems.some(
      (lineItem) =>
        (lineItem.currency ?? this.purchaseOrderCurrency) !==
        this.purchaseOrderCurrency,
    );
  }

  private updateCurrencyChangeWarning(): void {
    if (!this.hasLineCurrencyMismatch()) {
      if (this.formError.startsWith('Purchase order currency changed.')) {
        this.formError = '';
      }
      return;
    }

    this.formError =
      'Purchase order currency changed. Existing material lines keep their saved prices. Remove and add materials again before saving in the new currency.';
    this.cdr.detectChanges();
  }


  getQuantityStep(unit?: string | null): string {
    return getQuantityStep(unit);
  }

  getQuantityInputMode(unit?: string | null): 'numeric' | 'decimal' {
    return getQuantityInputMode(unit);
  }

  formatDate(value: string | null | undefined): string {
    return value ? formatDisplayDate(value) : '-';
  }

  formatDateTime(value: string | null | undefined): string {
    return value ? formatDisplayDateTime(value) : '-';
  }

  getCreatedByUserName(createdByUserId: number): string {
    const user = this.users.find((item) => item.id === createdByUserId);

    return user?.name ?? `User #${createdByUserId}`;
  }

  canEditPurchaseOrder(purchaseOrder: PurchaseOrder): boolean {
    return (
      this.canManagePurchaseOrders &&
      !['Cancelled', 'Received', 'Partially Received'].includes(purchaseOrder.status)
    );
  }

  getEditingPurchaseOrder(): PurchaseOrder | null {
    if (!this.isEditMode || this.editingPurchaseOrderId === null) {
      return null;
    }

    return this.purchaseOrders.find((item) => item.id === this.editingPurchaseOrderId) ?? null;
  }

  getPurchaseOrderFormStatusLabel(): string {
    return this.getEditingPurchaseOrder()?.status ?? 'Draft';
  }

  isReceivingLocationLocked(): boolean {
    const purchaseOrder = this.getEditingPurchaseOrder();

    return !!purchaseOrder?.lineItems.some((lineItem) => Number(lineItem.receivedQuantity ?? 0) > 0);
  }

  canDeletePurchaseOrder(purchaseOrder: PurchaseOrder): boolean {
    return (
      this.canManagePurchaseOrders &&
      ['Draft', 'Cancelled'].includes(purchaseOrder.status)
    );
  }

  canReceivePurchaseOrder(purchaseOrder: PurchaseOrder): boolean {
    return (
      this.authService.canEditModule('purchaseOrders') &&
      ['Ordered', 'Partially Received'].includes(purchaseOrder.status)
    );
  }

  canReverseReceiving(purchaseOrder: PurchaseOrder): boolean {
    return (
      this.canReceivePurchasing &&
      ['Partially Received', 'Received'].includes(purchaseOrder.status) &&
      purchaseOrder.lineItems.some((lineItem) => Number(lineItem.receivedQuantity ?? 0) > 0)
    );
  }

  canSubmitForApproval(purchaseOrder: PurchaseOrder): boolean {
    return (
      this.canManagePurchaseOrders &&
      purchaseOrder.status === 'Draft' &&
      purchaseOrder.lineItems.length > 0 &&
      !purchaseOrder.exchangeRateMissing
    );
  }

  canApprovePurchaseOrder(purchaseOrder: PurchaseOrder): boolean {
    return purchaseOrder.status === 'Pending Approval' && this.canApprovePurchasing;
  }

  canRejectPurchaseOrder(purchaseOrder: PurchaseOrder): boolean {
    return purchaseOrder.status === 'Pending Approval' && this.canApprovePurchasing;
  }

  canRevisePurchaseOrder(purchaseOrder: PurchaseOrder): boolean {
    return (
      purchaseOrder.status === 'Rejected' &&
      this.canManagePurchaseOrders &&
      (this.canApprovePurchasing ||
        purchaseOrder.createdByUserId === this.authService.getCurrentUser()?.id)
    );
  }

  canMarkOrdered(purchaseOrder: PurchaseOrder): boolean {
    return purchaseOrder.status === 'Approved' && this.canApprovePurchasing;
  }

  get canApprovePurchasing(): boolean {
    const role = this.authService.getCurrentUser()?.role;
    return this.authService.canEditModule('purchaseOrders') && (role === 'Admin' || role === 'Manager');
  }

  get canManagePurchaseOrders(): boolean {
    const role = this.authService.getCurrentUser()?.role;
    return this.authService.canEditModule('purchaseOrders') && (role === 'Admin' || role === 'Manager');
  }

  get canReceivePurchasing(): boolean {
    const role = this.authService.getCurrentUser()?.role;
    return (
      this.authService.canEditModule('purchaseOrders') &&
      (role === 'Admin' || role === 'Manager' || role === 'Worker')
    );
  }

  get canEditPurchaseOrders(): boolean {
    return this.canManagePurchaseOrders;
  }

  getApprovalActionTitle(): string {
    if (this.approvalAction === 'submit') {
      return 'Submit for approval';
    }

    if (this.approvalAction === 'approve') {
      return 'Approve purchase order';
    }

    if (this.approvalAction === 'reject') {
      return 'Reject purchase order';
    }

    if (this.approvalAction === 'reopen') {
      return 'Revise purchase order';
    }

    if (this.approvalAction === 'markOrdered') {
      return 'Mark as ordered';
    }

    return 'Purchase order approval';
  }

  getApprovalActionMessage(): string {
    if (!this.approvalActionPurchaseOrder) {
      return '';
    }

    const purchaseOrder = this.approvalActionPurchaseOrder;

    if (this.approvalAction === 'submit') {
      return `${purchaseOrder.purchaseOrderNumber} will be sent to managers for approval.`;
    }

    if (this.approvalAction === 'approve') {
      return `${purchaseOrder.purchaseOrderNumber} will be approved and can then be marked as ordered.`;
    }

    if (this.approvalAction === 'reject') {
      return `${purchaseOrder.purchaseOrderNumber} will be rejected and returned for revision.`;
    }

    if (this.approvalAction === 'reopen') {
      return `${purchaseOrder.purchaseOrderNumber} will return to Draft so it can be revised.`;
    }

    if (this.approvalAction === 'markOrdered') {
      return `${purchaseOrder.purchaseOrderNumber} will become an official ordered purchase order.`;
    }

    return '';
  }

  getApprovalActionButtonLabel(): string {
    if (this.approvalAction === 'submit') {
      return 'Submit for approval';
    }

    if (this.approvalAction === 'approve') {
      return 'Approve';
    }

    if (this.approvalAction === 'reject') {
      return 'Reject';
    }

    if (this.approvalAction === 'reopen') {
      return 'Revise purchase order';
    }

    if (this.approvalAction === 'markOrdered') {
      return 'Mark as ordered';
    }

    return 'Confirm';
  }

  getApprovalActionSuccessMessage(purchaseOrder: PurchaseOrder): string {
    if (this.approvalAction === 'submit') {
      return `${purchaseOrder.purchaseOrderNumber} was submitted for approval.`;
    }

    if (this.approvalAction === 'approve') {
      return `${purchaseOrder.purchaseOrderNumber} was approved.`;
    }

    if (this.approvalAction === 'reject') {
      return `${purchaseOrder.purchaseOrderNumber} was rejected.`;
    }

    if (this.approvalAction === 'reopen') {
      return `${purchaseOrder.purchaseOrderNumber} was reopened for revision.`;
    }

    if (this.approvalAction === 'markOrdered') {
      return `${purchaseOrder.purchaseOrderNumber} was marked as ordered.`;
    }

    return 'Purchase order updated.';
  }

  getApprovalStatusText(purchaseOrder: PurchaseOrder): string {
    if (purchaseOrder.exchangeRateMissing) {
      return `Missing exchange rate from ${purchaseOrder.currency} to ${purchaseOrder.baseCurrency}.`;
    }

    if (
      purchaseOrder.baseCurrencyAmount != null &&
      purchaseOrder.baseCurrency !== purchaseOrder.currency
    ) {
      return `In base currency: ${this.formatMoney(
        purchaseOrder.baseCurrencyAmount,
        purchaseOrder.baseCurrency,
      )}`;
    }

    return '';
  }

  getRemainingQuantity(lineItem: PurchaseOrderLineItem): number {
    return Math.max(
      Number(lineItem.quantity ?? 0) - Number(lineItem.receivedQuantity ?? 0),
      0,
    );
  }

  isReceiveFormOpen(purchaseOrder: PurchaseOrder): boolean {
    return this.receivingFormPurchaseOrderId === purchaseOrder.id;
  }

  getStatusClass(status: PurchaseOrderStatus): string {
    return status.toLowerCase().replace(/\s+/g, '-');
  }

  exportPurchaseOrders(): void {
    this.exportService.exportRows(
      'purchase-orders',
      this.filteredPurchaseOrders,
      [
        {
          label: 'Purchase order',
          value: (purchaseOrder: PurchaseOrder) => purchaseOrder.purchaseOrderNumber,
        },
        {
          label: 'Supplier',
          value: (purchaseOrder: PurchaseOrder) => purchaseOrder.supplierName,
        },
        {
          label: 'Status',
          value: (purchaseOrder: PurchaseOrder) =>
            `${purchaseOrder.status} (${this.getPurchaseOrderPaymentStatus(purchaseOrder)})`,
        },
        {
          label: 'Order date',
          value: (purchaseOrder: PurchaseOrder) => purchaseOrder.orderDate,
        },
        {
          label: 'Expected date',
          value: (purchaseOrder: PurchaseOrder) => purchaseOrder.expectedDate || '-',
        },
        {
          label: 'Materials',
          value: (purchaseOrder: PurchaseOrder) =>
            purchaseOrder.lineItems
              .map(
                (lineItem) =>
                  `${lineItem.materialName} (${this.formatQuantity(lineItem.quantity, lineItem.materialUnit)})`,
              )
              .join('; '),
        },
        {
          label: 'Already received',
          value: (purchaseOrder: PurchaseOrder) =>
            purchaseOrder.lineItems
              .map((lineItem) =>
                this.formatQuantity(lineItem.receivedQuantity, lineItem.materialUnit),
              )
              .join('; '),
        },
        {
          label: 'Total',
          value: (purchaseOrder: PurchaseOrder) =>
            this.formatMoney(purchaseOrder.totalAmount, purchaseOrder.currency),
        },
        {
          label: 'Submitted',
          value: (purchaseOrder: PurchaseOrder) =>
            purchaseOrder.submittedAt ? this.formatDateTime(purchaseOrder.submittedAt) : '-',
        },
        {
          label: 'Approved',
          value: (purchaseOrder: PurchaseOrder) =>
            purchaseOrder.approvedAt ? this.formatDateTime(purchaseOrder.approvedAt) : '-',
        },
        {
          label: 'Approver',
          value: (purchaseOrder: PurchaseOrder) => purchaseOrder.approvedByName || '-',
        },
        {
          label: 'Rejected',
          value: (purchaseOrder: PurchaseOrder) =>
            purchaseOrder.rejectedAt ? this.formatDateTime(purchaseOrder.rejectedAt) : '-',
        },
        {
          label: 'Rejected by',
          value: (purchaseOrder: PurchaseOrder) => purchaseOrder.rejectedByName || '-',
        },
        {
          label: 'Rejection reason',
          value: (purchaseOrder: PurchaseOrder) => purchaseOrder.rejectionReason || '-',
        },
      ],
    );
  }

  trackPurchaseOrder(_index: number, purchaseOrder: PurchaseOrder): number {
    return purchaseOrder.id;
  }

  private updateFocusedPurchaseOrderState(): void {
    if (this.focusedPurchaseOrderId == null) {
      this.focusNotice = '';
      return;
    }

    const purchaseOrder = this.purchaseOrders.find(
      (item) => item.id === this.focusedPurchaseOrderId,
    );
    this.focusNotice = purchaseOrder
      ? `Showing purchase order ${purchaseOrder.purchaseOrderNumber}.`
      : 'The purchase order you opened could not be found.';
  }

  private resetForms(): void {
    this.purchaseOrderForm.reset({
      supplierId: null,
      orderDate: this.getTodayDate(),
      expectedDate: '',
      status: 'Draft',
      currency: this.companyBaseCurrency,
      receivingLocationId: this.getDefaultReceivingLocationId(),
      notes: '',
    });
    this.lineItemForm.reset({
      materialItemId: null,
      quantity: 1,
      unitPrice: null,
    });
    this.purchaseOrderLineItems = [];
    this.selectedMaterialStock = null;
    this.lineItemNotice = '';
    this.lineItemWarning = '';
  }

  private applyMaterialBuyingDefaults(materialItemId: number | null): void {
    this.lineItemNotice = '';
    this.lineItemWarning = '';

    if (materialItemId == null) {
      return;
    }

    const material = this.materials.find((item) => item.id === Number(materialItemId));

    if (!material) {
      return;
    }

    const preferredSupplier = material.preferredSupplierLink;

    if (preferredSupplier && !this.purchaseOrderForm.get('supplierId')?.value) {
      this.purchaseOrderForm.patchValue(
        { supplierId: preferredSupplier.supplierId },
        { emitEvent: false },
      );
    }

    const supplierLink = this.getSelectedSupplierLink();

    if (supplierLink?.defaultUnitPrice != null) {
      const sourceCurrency = supplierLink.defaultUnitPriceCurrency ?? 'TRY';
      const conversion = this.convertMoney(
        supplierLink.defaultUnitPrice,
        sourceCurrency,
        this.purchaseOrderCurrency,
        String(this.purchaseOrderForm.get('orderDate')?.value ?? ''),
      );

      if (conversion.missing) {
        this.lineItemWarning = `Exchange rate from ${sourceCurrency} to ${this.purchaseOrderCurrency} is missing. Add the rate, change the purchase order currency, or enter the unit price manually in ${this.purchaseOrderCurrency}.`;
        this.lineItemForm.patchValue(
          { unitPrice: null },
          { emitEvent: false },
        );
      } else {
        const notice =
          sourceCurrency === this.purchaseOrderCurrency
            ? ''
            : `Usual price converted from ${this.formatMoney(supplierLink.defaultUnitPrice, sourceCurrency)}.`;
        this.lineItemNotice = notice;
        this.lineItemForm.patchValue(
          { unitPrice: conversion.amount },
          { emitEvent: false },
        );
      }
    } else if (material.price != null) {
      const sourceCurrency = material.priceCurrency ?? 'TRY';
      const conversion = this.convertMoney(
        material.price,
        sourceCurrency,
        this.purchaseOrderCurrency,
        String(this.purchaseOrderForm.get('orderDate')?.value ?? ''),
      );

      if (!conversion.missing) {
        this.lineItemForm.patchValue(
          { unitPrice: conversion.amount },
          { emitEvent: false },
        );
      } else if (sourceCurrency !== this.purchaseOrderCurrency) {
        this.lineItemWarning = `Exchange rate from ${sourceCurrency} to ${this.purchaseOrderCurrency} is missing. Add the rate, change the purchase order currency, or enter the unit price manually in ${this.purchaseOrderCurrency}.`;
        this.lineItemForm.patchValue(
          { unitPrice: null },
          { emitEvent: false },
        );
      }
    }

    const suggestedQuantity = material.suggestedPurchaseQuantity ?? 0;
    const minimumOrderQuantity = supplierLink?.minimumOrderQuantity ?? 0;
    const nextQuantity = Math.max(
      Number(this.lineItemForm.get('quantity')?.value ?? 0),
      suggestedQuantity,
      minimumOrderQuantity,
    );

    if (nextQuantity > 0) {
      this.lineItemForm.patchValue({ quantity: nextQuantity }, { emitEvent: false });
    }

    if (supplierLink?.leadTimeDays != null && !this.purchaseOrderForm.get('expectedDate')?.value) {
      this.purchaseOrderForm.patchValue(
        { expectedDate: this.addDays(this.getTodayDate(), supplierLink.leadTimeDays) },
        { emitEvent: false },
      );
    }
  }

  private addDays(dateString: string, days: number): string {
    const date = new Date(dateString);

    if (Number.isNaN(date.getTime())) {
      return dateString;
    }

    date.setDate(date.getDate() + days);
    return date.toISOString().split('T')[0];
  }
}
