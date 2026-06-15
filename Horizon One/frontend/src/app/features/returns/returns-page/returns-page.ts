import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, HostListener, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AttachmentService } from '../../../core/services/attachment.service';
import { AuthService } from '../../../core/services/auth.service';
import { ExportService } from '../../../core/services/export.service';
import { OrderService } from '../../../core/services/order.service';
import { ReturnService } from '../../../core/services/return.service';
import { StockLocationService } from '../../../core/services/stock-location.service';
import { CollaborationPanel } from '../../../shared/components/collaboration-panel/collaboration-panel';
import { ScrollIntoViewOnOpenDirective } from '../../../shared/directives/scroll-into-view-on-open.directive';
import { Order } from '../../../shared/interfaces/order.interface';
import { StockLocation } from '../../../shared/interfaces/stock-location.interface';
import {
  CustomerReturn,
  RefundStatus,
  ReturnLineItemPayload,
  ReturnPayload,
  ReturnStatus,
} from '../../../shared/interfaces/return.interface';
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
  SUPPORTED_CURRENCIES,
  SupportedCurrency,
} from '../../../shared/interfaces/currency.interface';

type DraftReturnLine = ReturnLineItemPayload & {
  itemName: string;
  sku: string;
  unit: string;
  orderedQuantity: number;
  unitPrice: number;
  lineTotal: number;
  currency?: string;
};

@Component({
  selector: 'app-returns-page',
  imports: [CommonModule, FormsModule, CollaborationPanel, ScrollIntoViewOnOpenDirective],
  templateUrl: './returns-page.html',
  styleUrl: './returns-page.scss',
})
export class ReturnsPage implements OnInit {
  readonly supportedCurrencies = SUPPORTED_CURRENCIES;
  readonly statusOptions: Array<ReturnStatus | 'All'> = [
    'All',
    'Requested',
    'Approved',
    'Rejected',
    'Received',
    'Completed',
    'Cancelled',
  ];
  readonly refundStatusOptions: Array<RefundStatus | 'All'> = [
    'All',
    'Not Required',
    'Pending',
    'Refunded',
    'Partially Refunded',
  ];

  returns: CustomerReturn[] = [];
  allReturns: CustomerReturn[] = [];
  orders: Order[] = [];
  stockLocations: StockLocation[] = [];
  currentUser: User | null = null;
  searchTerm = '';
  selectedStatus: ReturnStatus | 'All' = 'All';
  selectedRefundStatus: RefundStatus | 'All' = 'All';
  selectedLocationId: number | 'All' = 'All';
  expandedReturnId: number | null = null;
  focusedReturnId: number | null = null;
  showForm = false;
  isLoading = true;
  isSaving = false;
  actionError = '';
  formError = '';
  reverseRestockReturn: CustomerReturn | null = null;
  reverseRestockReason = '';
  reverseRestockError = '';
  refundPaymentReturn: CustomerReturn | null = null;
  refundPaymentAmount: number | null = null;
  refundPaymentCurrency: SupportedCurrency = 'TRY';
  refundPaymentMethod = '';
  refundPaymentDate = '';
  refundPaymentNote = '';
  refundPaymentError = '';
  refundPaymentLoadingId: number | null = null;
  actionLoadingKey = '';
  deleteReturnTarget: CustomerReturn | null = null;
  deleteReturnError = '';
  deleteReturnLoadingId: number | null = null;
  cancelReturnTarget: CustomerReturn | null = null;
  cancelReturnError = '';
  cancelReturnLoadingId: number | null = null;
  receiveReturnTarget: CustomerReturn | null = null;
  receiveNote = '';
  receiveProofFile: File | null = null;
  receiveError = '';
  receiveLoadingId: number | null = null;
  isUploadingReceiveProof = false;
  cancelRefundTarget:
    | { customerReturn: CustomerReturn; paymentId: number; recordNumber: string }
    | null = null;
  cancelRefundReason = '';
  cancelRefundError = '';
  cancelRefundLoadingId: number | null = null;

  draftOrderId: number | null = null;
  draftRestockLocationId: number | null = null;
  draftNotes = '';
  draftRefundCurrency: SupportedCurrency = 'TRY';
  draftLines: DraftReturnLine[] = [];

  constructor(
    private returnService: ReturnService,
    private orderService: OrderService,
    private stockLocationService: StockLocationService,
    private attachmentService: AttachmentService,
    private authService: AuthService,
    private exportService: ExportService,
    private route: ActivatedRoute,
    private router: Router,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();
    this.route.queryParamMap.subscribe((params) => {
      const orderId = Number(params.get('orderId'));
      const focusId = Number(params.get('selectedId') ?? params.get('focus'));

      if (Number.isInteger(orderId) && orderId > 0) {
        this.showForm = true;
        this.draftOrderId = orderId;
      }

      if (Number.isInteger(focusId) && focusId > 0) {
        this.focusedReturnId = focusId;
        this.expandedReturnId = focusId;
        this.searchTerm = '';
        this.selectedStatus = 'All';
        this.selectedRefundStatus = 'All';
        this.selectedLocationId = 'All';
        this.scrollToFocusedReturn();
      }
    });
    this.loadLocations();
    this.loadPage();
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
      this.showForm &&
      !this.isSaving &&
      (this.draftOrderId !== null ||
        this.draftNotes.trim().length > 0 ||
        this.draftLines.some(
          (line) =>
            Number(line.returnQuantity) > 0 ||
            Number(line.refundAmount ?? 0) > 0 ||
            (line.reason ?? '').trim().length > 0 ||
            line.restock !== true,
        ))
    );
  }

  get canManageReturns(): boolean {
    return (
      this.authService.canEditModule('returns') &&
      ['Admin', 'Manager'].includes(this.currentUser?.role ?? '')
    );
  }

  get canCreateReturns(): boolean {
    return (
      this.authService.canEditModule('returns') &&
      ['Admin', 'Manager', 'Sales'].includes(this.currentUser?.role ?? '')
    );
  }

  get canReceiveReturns(): boolean {
    return (
      this.authService.canEditModule('returns') &&
      ['Admin', 'Manager', 'Worker'].includes(this.currentUser?.role ?? '')
    );
  }

  get canRefundReturns(): boolean {
    return (
      this.authService.canEditModule('returns') &&
      ['Admin', 'Manager', 'Sales'].includes(this.currentUser?.role ?? '')
    );
  }

  get canCompleteReturns(): boolean {
    return (
      this.authService.canEditModule('returns') &&
      ['Admin', 'Manager', 'Sales', 'Worker'].includes(this.currentUser?.role ?? '')
    );
  }

  get completedOrders(): Order[] {
    const activeReturnOrderIds = new Set(
      this.allReturns
        .filter((item) => ['Requested', 'Approved', 'Received', 'Completed'].includes(item.status))
        .map((item) => item.orderId),
    );

    return this.orders.filter(
      (order) => order.status === 'Completed' && !activeReturnOrderIds.has(order.id),
    );
  }

  get filteredReturns(): CustomerReturn[] {
    if (this.selectedLocationId === 'All') {
      return this.returns;
    }

    const locationId = Number(this.selectedLocationId);
    return this.returns.filter((customerReturn) => {
      const order = this.orders.find((item) => item.id === customerReturn.orderId);
      return (
        customerReturn.restockLocationId === locationId ||
        order?.fulfillmentLocationId === locationId
      );
    });
  }

  get selectedOrder(): Order | null {
    return this.orders.find((item) => item.id === Number(this.draftOrderId)) ?? null;
  }

  get draftTotalRefund(): number {
    return this.draftLines.reduce((sum, line) => sum + Number(line.refundAmount ?? 0), 0);
  }

  loadPage(): void {
    this.isLoading = true;
    this.actionError = '';

    this.returnService
      .getReturns(this.selectedStatus, this.selectedRefundStatus, this.searchTerm)
      .subscribe({
        next: (returns) => {
          this.returns = returns;
          if (
            this.selectedStatus === 'All' &&
            this.selectedRefundStatus === 'All' &&
            !this.searchTerm.trim()
          ) {
            this.allReturns = returns;
            this.loadOrders();
            return;
          }

          this.returnService.getReturns('All', 'All', '').subscribe({
            next: (allReturns) => {
              this.allReturns = allReturns;
              this.loadOrders();
            },
            error: () => {
              this.allReturns = returns;
              this.loadOrders();
            },
          });
        },
        error: (error) => {
          this.actionError = getApiErrorMessage(error, 'Returns could not be loaded.');
          this.isLoading = false;
          this.cdr.detectChanges();
        },
      });
  }

  loadOrders(): void {
    this.orderService.getOrders().subscribe({
      next: (orders) => {
        this.orders = orders;
        if (this.draftOrderId) {
          this.selectOrder();
        }
        this.isLoading = false;
        this.scrollToFocusedReturn();
        this.cdr.detectChanges();
      },
      error: () => {
        this.orders = [];
        this.isLoading = false;
        this.scrollToFocusedReturn();
        this.cdr.detectChanges();
      },
    });
  }

  private scrollToFocusedReturn(): void {
    if (this.focusedReturnId === null) {
      return;
    }

    window.setTimeout(() => {
      document
        .getElementById(`return-row-${this.focusedReturnId}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }

  loadLocations(): void {
    this.stockLocationService.getLocationLookup().subscribe({
      next: (locations) => {
        this.stockLocations = locations.filter((location) => location.status === 'Active');
        if (this.draftRestockLocationId == null) {
          this.draftRestockLocationId = this.getDefaultLocationId();
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.stockLocations = [];
        this.cdr.detectChanges();
      },
    });
  }

  toggleForm(): void {
    if (!this.canCreateReturns) {
      return;
    }

    this.showForm = !this.showForm;
    this.formError = '';

    if (this.showForm) {
      this.resetDraft();
    }
  }

  selectOrder(): void {
    const order = this.orders.find((item) => item.id === Number(this.draftOrderId));
    this.draftRefundCurrency = normalizeDisplayCurrency(
      order?.currency,
      this.companyBaseCurrency,
    ) as SupportedCurrency;
    this.draftLines =
      order?.items.map((item) => ({
        itemId: item.productId,
        itemName: item.productName,
        sku: item.sku,
        unit: item.productUnit,
        orderedQuantity: item.quantity,
        unitPrice: item.unitPrice,
        lineTotal: item.lineTotal,
        currency: item.currency ?? order.currency,
        returnQuantity: 0,
        reason: '',
        restock: true,
        refundAmount: 0,
      })) ?? [];
  }

  saveReturn(): void {
    if (!this.draftOrderId) {
      this.formError = 'Choose an order.';
      return;
    }

    const lineItems: ReturnLineItemPayload[] = [];

    for (const line of this.draftLines) {
      const returnQuantity = Number(line.returnQuantity);

      if (returnQuantity <= 0) {
        continue;
      }

      if (!isValidQuantityForUnit(returnQuantity, line.unit)) {
        this.formError = getQuantityUnitError(line.unit);
        return;
      }

      lineItems.push({
        itemId: line.itemId,
        returnQuantity: normalizeQuantityForUnit(returnQuantity, line.unit),
        reason: line.reason,
        restock: line.restock,
        refundAmount: Number(line.refundAmount ?? 0),
      });
    }

    if (lineItems.length === 0) {
      this.formError = 'Add at least one returned item.';
      return;
    }

    const payload: ReturnPayload = {
      orderId: Number(this.draftOrderId),
      reason: this.draftNotes || 'Return requested',
      notes: this.draftNotes,
      refundCurrency: this.draftRefundCurrency,
      restockLocationId: this.draftRestockLocationId ?? this.getDefaultLocationId(),
      lineItems,
    };

    this.isSaving = true;
    this.formError = '';
    this.returnService.createReturn(payload).pipe(
      finalize(() => {
        this.isSaving = false;
        this.cdr.detectChanges();
      }),
    ).subscribe({
      next: () => {
        this.showForm = false;
        this.resetDraft();
        this.loadPage();
      },
      error: (error) => {
        this.formError = getApiErrorMessage(error, 'Return could not be saved.');
      },
    });
  }

  runAction(customerReturn: CustomerReturn, action: 'approve' | 'reject' | 'receive' | 'complete' | 'cancel'): void {
    if (action === 'complete' && !this.canCompleteReturn(customerReturn)) {
      this.actionError =
        `This return cannot be completed until the refund is fully recorded. Total refund: ${this.formatMoney(customerReturn.refundAmount, customerReturn.refundCurrency)}. Already refunded: ${this.formatMoney(this.getRefundPaidAmount(customerReturn), customerReturn.refundCurrency)}. Remaining: ${this.formatMoney(this.getRefundRemainingAmount(customerReturn), customerReturn.refundCurrency)}.`;
      this.cdr.detectChanges();
      return;
    }

    const actions = {
      approve: () => this.returnService.approveReturn(customerReturn.id),
      reject: () => this.returnService.rejectReturn(customerReturn.id),
      receive: () => this.returnService.receiveReturn(customerReturn.id),
      complete: () => this.returnService.completeReturn(customerReturn.id),
      cancel: () => this.returnService.cancelReturn(customerReturn.id),
    };

    const actionKey = `${action}-${customerReturn.id}`;
    if (this.actionLoadingKey) {
      return;
    }

    this.actionLoadingKey = actionKey;
    this.actionError = '';
    actions[action]().pipe(
      finalize(() => {
        this.actionLoadingKey = '';
        this.cdr.detectChanges();
      }),
    ).subscribe({
      next: (updated) => this.applyReturnMutation(updated),
      error: (error) => {
        this.actionError = getApiErrorMessage(error, 'Return could not be updated.');
      },
    });
  }

  canReverseRestock(customerReturn: CustomerReturn): boolean {
    return (
      this.canReceiveReturns &&
      customerReturn.status === 'Received' &&
      customerReturn.stockRestored &&
      customerReturn.lineItems.some((line) => line.restock && Number(line.returnQuantity ?? 0) > 0)
    );
  }

  startReverseRestock(customerReturn: CustomerReturn): void {
    this.reverseRestockReturn = customerReturn;
    this.reverseRestockReason = '';
    this.reverseRestockError = '';
    this.expandedReturnId = customerReturn.id;
    this.cdr.detectChanges();
  }

  cancelReverseRestock(): void {
    this.reverseRestockReturn = null;
    this.reverseRestockReason = '';
    this.reverseRestockError = '';
    this.cdr.detectChanges();
  }

  reverseRestock(): void {
    if (!this.reverseRestockReturn) {
      return;
    }

    const reason = this.reverseRestockReason.trim();

    if (reason.length < 3) {
      this.reverseRestockError = 'Enter a reversal reason.';
      this.cdr.detectChanges();
      return;
    }

    this.isSaving = true;
    this.returnService.reverseRestock(this.reverseRestockReturn.id, reason).pipe(
      finalize(() => {
        this.isSaving = false;
        this.cdr.detectChanges();
      }),
    ).subscribe({
      next: (updated) => {
        this.applyReturnMutation(updated);
        this.cancelReverseRestock();
      },
      error: (error) => {
        this.reverseRestockError = getApiErrorMessage(
          error,
          'Return restock could not be reversed.',
        );
      },
    });
  }

  openRefundPayment(customerReturn: CustomerReturn): void {
    this.refundPaymentReturn = customerReturn;
    this.refundPaymentAmount = this.getRefundRemainingAmount(customerReturn);
    this.refundPaymentCurrency = normalizeDisplayCurrency(
      customerReturn.refundCurrency,
      this.companyBaseCurrency,
    ) as SupportedCurrency;
    this.refundPaymentDate = new Date().toISOString().slice(0, 10);
    this.refundPaymentMethod = '';
    this.refundPaymentNote = '';
    this.refundPaymentError = '';
    this.cdr.detectChanges();
  }

  cancelRefundPayment(): void {
    this.refundPaymentReturn = null;
    this.refundPaymentAmount = null;
    this.refundPaymentCurrency = this.companyBaseCurrency;
    this.refundPaymentMethod = '';
    this.refundPaymentDate = '';
    this.refundPaymentNote = '';
    this.refundPaymentError = '';
    this.cdr.detectChanges();
  }

  recordRefundPayment(): void {
    const customerReturn = this.refundPaymentReturn;

    if (!customerReturn || this.refundPaymentLoadingId === customerReturn.id) {
      return;
    }

    const amount = Number(this.refundPaymentAmount ?? 0);

    if (!Number.isFinite(amount) || amount <= 0) {
      this.refundPaymentError = 'Refund amount must be greater than 0.';
      this.cdr.detectChanges();
      return;
    }

    if (
      this.refundPaymentCurrency ===
        normalizeDisplayCurrency(customerReturn.refundCurrency, this.companyBaseCurrency) &&
      amount > this.getRefundRemainingAmount(customerReturn) + 0.000001
    ) {
      this.refundPaymentError = 'Refund amount cannot be greater than the remaining refund.';
      this.cdr.detectChanges();
      return;
    }

    this.refundPaymentLoadingId = customerReturn.id;
    this.refundPaymentError = '';
    this.returnService.recordRefund(customerReturn.id, {
      amount,
      currency: this.refundPaymentCurrency,
      refundDate: this.refundPaymentDate,
      paymentMethod: this.refundPaymentMethod,
      note: this.refundPaymentNote,
    }).pipe(
      finalize(() => {
        this.refundPaymentLoadingId = null;
        this.cdr.detectChanges();
      }),
    ).subscribe({
      next: (updated) => {
        this.applyReturnMutation(updated);
        this.cancelRefundPayment();
      },
      error: (error) => {
        this.refundPaymentError = getApiErrorMessage(error, 'Refund payment could not be recorded.');
      },
    });
  }

  openDeleteReturn(customerReturn: CustomerReturn): void {
    this.deleteReturnTarget = customerReturn;
    this.deleteReturnError = '';
    this.cdr.detectChanges();
  }

  openCancelReturn(customerReturn: CustomerReturn): void {
    this.cancelReturnTarget = customerReturn;
    this.cancelReturnError = '';
    this.cdr.detectChanges();
  }

  openReceiveReturn(customerReturn: CustomerReturn): void {
    this.receiveReturnTarget = customerReturn;
    this.receiveNote = '';
    this.receiveProofFile = null;
    this.receiveError = '';
    this.cdr.detectChanges();
  }

  closeReceiveReturn(): void {
    this.receiveReturnTarget = null;
    this.receiveNote = '';
    this.receiveProofFile = null;
    this.receiveError = '';
    this.receiveLoadingId = null;
    this.isUploadingReceiveProof = false;
    this.cdr.detectChanges();
  }

  onReceiveProofChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.receiveProofFile = input.files?.[0] ?? null;
  }

  confirmReceiveReturn(): void {
    const customerReturn = this.receiveReturnTarget;

    if (!customerReturn || this.receiveLoadingId === customerReturn.id) {
      return;
    }

    this.receiveLoadingId = customerReturn.id;
    this.receiveError = '';
    this.isUploadingReceiveProof = Boolean(this.receiveProofFile);

    const completeReceive = (proofAttachmentIds: number[]) => {
      this.returnService.receiveReturn(customerReturn.id, {
        receiveNote: this.receiveNote.trim(),
        proofAttachmentIds,
      }).pipe(
        finalize(() => {
          this.receiveLoadingId = null;
          this.isUploadingReceiveProof = false;
          this.cdr.detectChanges();
        }),
      ).subscribe({
        next: (updated) => {
          this.applyReturnMutation(updated);
          this.closeReceiveReturn();
        },
        error: (error) => {
          this.receiveError = getApiErrorMessage(error, 'Return could not be received.');
        },
      });
    };

    if (!this.receiveProofFile) {
      completeReceive([]);
      return;
    }

    this.attachmentService
      .uploadAttachment('return', customerReturn.id, this.receiveProofFile, {
        description: this.receiveNote,
        isProof: true,
      })
      .subscribe({
        next: (attachment) => completeReceive([attachment.id]),
        error: (error) => {
          this.receiveError = getApiErrorMessage(error, 'Receive proof could not be uploaded.');
          this.receiveLoadingId = null;
          this.isUploadingReceiveProof = false;
          this.cdr.detectChanges();
        },
      });
  }

  closeCancelReturn(): void {
    this.cancelReturnTarget = null;
    this.cancelReturnError = '';
    this.cancelReturnLoadingId = null;
    this.cdr.detectChanges();
  }

  confirmCancelReturn(): void {
    const customerReturn = this.cancelReturnTarget;

    if (!customerReturn || this.cancelReturnLoadingId === customerReturn.id) {
      return;
    }

    this.cancelReturnLoadingId = customerReturn.id;
    this.cancelReturnError = '';
    this.returnService.cancelReturn(customerReturn.id).pipe(
      finalize(() => {
        this.cancelReturnLoadingId = null;
        this.cdr.detectChanges();
      }),
    ).subscribe({
      next: (updated) => {
        this.applyReturnMutation(updated);
        this.closeCancelReturn();
      },
      error: (error) => {
        this.cancelReturnError = getApiErrorMessage(error, 'Return could not be cancelled.');
      },
    });
  }

  cancelDeleteReturn(): void {
    this.deleteReturnTarget = null;
    this.deleteReturnError = '';
    this.deleteReturnLoadingId = null;
    this.cdr.detectChanges();
  }

  deleteReturn(): void {
    const customerReturn = this.deleteReturnTarget;

    if (!customerReturn || this.deleteReturnLoadingId === customerReturn.id) {
      return;
    }

    this.deleteReturnLoadingId = customerReturn.id;
    this.deleteReturnError = '';
    this.returnService.deleteReturn(customerReturn.id).pipe(
      finalize(() => {
        this.deleteReturnLoadingId = null;
        this.cdr.detectChanges();
      }),
    ).subscribe({
      next: () => {
        this.returns = this.returns.filter((item) => item.id !== customerReturn.id);
        this.allReturns = this.allReturns.filter((item) => item.id !== customerReturn.id);
        if (this.expandedReturnId === customerReturn.id) {
          this.expandedReturnId = null;
        }
        this.cancelDeleteReturn();
      },
      error: (error) => {
        this.deleteReturnError = getApiErrorMessage(error, 'Return could not be deleted.');
      },
    });
  }

  openCancelRefundPayment(customerReturn: CustomerReturn, paymentId: number, recordNumber: string): void {
    this.cancelRefundTarget = { customerReturn, paymentId, recordNumber };
    this.cancelRefundReason = '';
    this.cancelRefundError = '';
    this.cdr.detectChanges();
  }

  closeCancelRefundPayment(): void {
    this.cancelRefundTarget = null;
    this.cancelRefundReason = '';
    this.cancelRefundError = '';
    this.cancelRefundLoadingId = null;
    this.cdr.detectChanges();
  }

  cancelRefundHistoryPayment(): void {
    const target = this.cancelRefundTarget;

    if (!target || this.cancelRefundLoadingId === target.paymentId) {
      return;
    }

    if (this.cancelRefundReason.trim().length < 3) {
      this.cancelRefundError = 'Enter a short reason for cancelling this refund.';
      this.cdr.detectChanges();
      return;
    }

    this.cancelRefundLoadingId = target.paymentId;
    this.cancelRefundError = '';
    this.returnService.cancelRefundRecord(target.customerReturn.id, target.paymentId).pipe(
      finalize(() => {
        this.cancelRefundLoadingId = null;
        this.cdr.detectChanges();
      }),
    ).subscribe({
      next: (updated) => {
        this.applyReturnMutation(updated);
        this.closeCancelRefundPayment();
      },
      error: (error) => {
        this.cancelRefundError = getApiErrorMessage(error, 'Refund payment could not be cancelled.');
      },
    });
  }

  toggleReturn(customerReturn: CustomerReturn): void {
    this.expandedReturnId =
      this.expandedReturnId === customerReturn.id ? null : customerReturn.id;
  }

  openOrder(customerReturn: CustomerReturn): void {
    this.router.navigate(['/orders'], { queryParams: { focus: customerReturn.orderId } });
  }

  exportReturns(): void {
    this.exportService.exportRows('returns', this.returns, [
      { label: 'Return number', value: (item: CustomerReturn) => item.returnNumber },
      { label: 'Order number', value: (item: CustomerReturn) => item.orderNumber },
      { label: 'Customer', value: (item: CustomerReturn) => item.customerName },
      { label: 'Status', value: (item: CustomerReturn) => item.status },
      { label: 'Refund status', value: (item: CustomerReturn) => item.refundStatus },
      {
        label: 'Refund amount',
        value: (item: CustomerReturn) =>
          this.formatMoney(item.refundAmount, item.refundCurrency),
      },
      { label: 'Created', value: (item: CustomerReturn) => this.formatDate(item.createdAt) },
      { label: 'Received', value: (item: CustomerReturn) => this.formatDate(item.receivedAt) },
      { label: 'Completed', value: (item: CustomerReturn) => this.formatDate(item.completedAt) },
      {
        label: 'Returned items',
        value: (item: CustomerReturn) =>
          item.lineItems
            .map((line) => `${line.itemName} ${this.formatQuantity(line.returnQuantity, line.unit)}`)
            .join('; '),
      },
    ]);
  }

  getTotalReturnedQuantity(customerReturn: CustomerReturn): number {
    return customerReturn.lineItems.reduce((sum, line) => sum + line.returnQuantity, 0);
  }

  getOpenReturnCount(): number {
    return this.returns.filter((item) => ['Requested', 'Approved'].includes(item.status)).length;
  }

  getPendingRefundAmount(): number {
    return this.returns
      .filter((item) => ['Pending', 'Partially Refunded'].includes(item.refundStatus))
      .reduce((sum, item) => sum + item.refundAmount, 0);
  }

  formatDate(value?: string | null): string {
    return formatDisplayDate(value);
  }

  formatDateTime(value?: string | null): string {
    return formatDisplayDateTime(value);
  }

  formatMoney(value: number | null | undefined, currency?: string | null): string {
    return formatDisplayCurrencyMoney(value, currency, this.companyBaseCurrency);
  }

  get companyBaseCurrency(): SupportedCurrency {
    return normalizeDisplayCurrency(
      this.currentUser?.company?.baseCurrency ??
        this.authService.getCurrentUser()?.company?.baseCurrency,
      'TRY',
    ) as SupportedCurrency;
  }

  formatQuantity(value: number, unit: string): string {
    return formatQuantityWithUnit(value, unit);
  }

  getQuantityStep(unit?: string | null): string {
    return getQuantityStep(unit);
  }

  getQuantityInputMode(unit?: string | null): 'numeric' | 'decimal' {
    return getQuantityInputMode(unit);
  }

  getRefundStatusLabel(customerReturn: CustomerReturn): string {
    if (Number(customerReturn.refundAmount ?? 0) <= 0) {
      return 'Not required';
    }

    return customerReturn.refundStatus === 'Pending'
      ? 'Not refunded'
      : customerReturn.refundStatus;
  }

  getRefundPaidAmount(customerReturn: CustomerReturn): number {
    return Number(customerReturn.refundPaidAmount ?? 0);
  }

  getRefundRemainingAmount(customerReturn: CustomerReturn): number {
    return Math.max(
      Number(
        customerReturn.refundRemainingAmount ??
          Number(customerReturn.refundAmount ?? 0) - this.getRefundPaidAmount(customerReturn),
      ),
      0,
    );
  }

  canRecordRefund(customerReturn: CustomerReturn): boolean {
    return (
      this.canRefundReturns &&
      ['Approved', 'Received'].includes(customerReturn.status) &&
      Number(customerReturn.refundAmount ?? 0) > 0 &&
      this.getRefundStatusLabel(customerReturn) !== 'Refunded'
    );
  }

  canDeleteReturn(customerReturn: CustomerReturn): boolean {
    if (!this.canCreateReturns) {
      return false;
    }

    const hasActiveRefund = customerReturn.refundPayments?.some(
      (payment) => payment.status !== 'Cancelled',
    );

    if (hasActiveRefund || customerReturn.stockRestored || customerReturn.receivedAt) {
      return false;
    }

    return ['Rejected', 'Cancelled'].includes(customerReturn.status);
  }

  isActionLoading(customerReturn: CustomerReturn, action: string): boolean {
    return this.actionLoadingKey === `${action}-${customerReturn.id}`;
  }

  getAlreadyReturnedQuantity(itemId: number): number {
    const orderId = Number(this.draftOrderId);
    const sourceReturns = this.allReturns.length > 0 ? this.allReturns : this.returns;
    return sourceReturns
      .filter((item) => item.orderId === orderId && ['Requested', 'Approved', 'Received', 'Completed'].includes(item.status))
      .flatMap((item) => item.lineItems)
      .filter((line) => line.itemId === itemId)
      .reduce((sum, line) => sum + Number(line.returnQuantity ?? 0), 0);
  }

  getRemainingReturnableQuantity(line: DraftReturnLine): number {
    return Math.max(Number(line.orderedQuantity ?? 0) - this.getAlreadyReturnedQuantity(line.itemId), 0);
  }

  getReceiveLocationName(customerReturn: CustomerReturn): string {
    const order = this.orders.find((item) => item.id === customerReturn.orderId);
    const restockLocationId = customerReturn.restockLocationId ?? order?.fulfillmentLocationId ?? null;

    if (restockLocationId != null) {
      return this.stockLocations.find((location) => location.id === restockLocationId)?.name ??
        customerReturn.restockLocationName ??
        'Original fulfillment location';
    }

    return customerReturn.restockLocationName || 'Original fulfillment location';
  }

  getDefaultLocationId(): number | null {
    return this.stockLocations.find((location) => location.isDefault)?.id ?? this.stockLocations[0]?.id ?? null;
  }

  canCompleteReturn(customerReturn: CustomerReturn): boolean {
    return (
      customerReturn.status === 'Received' &&
      (Number(customerReturn.refundAmount ?? 0) <= 0 ||
        this.getRefundStatusLabel(customerReturn) === 'Refunded')
    );
  }

  private replaceReturn(updated: CustomerReturn): void {
    this.returns = this.returns.map((item) => (item.id === updated.id ? updated : item));
    this.allReturns = this.allReturns.some((item) => item.id === updated.id)
      ? this.allReturns.map((item) => (item.id === updated.id ? updated : item))
      : [updated, ...this.allReturns];
    this.cdr.detectChanges();
  }

  private applyReturnMutation(updated: CustomerReturn): void {
    this.expandedReturnId = updated.id;
    this.replaceReturn(updated);
    this.refreshReturnsSilently();
  }

  private refreshReturnsSilently(): void {
    this.returnService
      .getReturns(this.selectedStatus, this.selectedRefundStatus, this.searchTerm)
      .subscribe({
        next: (returns) => {
          this.returns = returns;
          this.cdr.detectChanges();
        },
        error: () => {
          // The already-applied backend response keeps the UI current enough.
        },
      });

    this.returnService.getReturns('All', 'All', '').subscribe({
      next: (returns) => {
        this.allReturns = returns;
        this.cdr.detectChanges();
      },
      error: () => {
        // Selector duplicate prevention falls back to the currently loaded list.
      },
    });
  }

  private resetDraft(): void {
    this.draftOrderId = null;
    this.draftRestockLocationId = this.getDefaultLocationId();
    this.draftNotes = '';
    this.draftRefundCurrency = this.companyBaseCurrency;
    this.draftLines = [];
  }
}
