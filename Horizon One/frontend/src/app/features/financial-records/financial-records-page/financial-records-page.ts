import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnDestroy, OnInit, Optional } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin, of, Subscription } from 'rxjs';
import { catchError, finalize, timeout } from 'rxjs/operators';
import { AuthService } from '../../../core/services/auth.service';
import { ActivityLogService } from '../../../core/services/activity-log.service';
import { ExportService } from '../../../core/services/export.service';
import { FinancialRecordService } from '../../../core/services/financial-record.service';
import { ActivityLogEntry } from '../../../shared/interfaces/activity-log.interface';
import {
  FinancialRecord,
  FinancialRecordDirection,
  FinancialRecordPayload,
  FinancialRecordStatus,
  FinancialSummaryBucket,
  FinancialRecordType,
  FinancialSummary,
} from '../../../shared/interfaces/financial-record.interface';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';
import {
  formatDisplayCurrencyMoney,
  formatDisplayDate,
  formatDisplayDateTime,
  normalizeDisplayCurrency,
} from '../../../shared/utils/display-format.util';
import { ScrollIntoViewOnOpenDirective } from '../../../shared/directives/scroll-into-view-on-open.directive';
import { ActivatedRoute } from '@angular/router';

type FilterValue = 'All';

@Component({
  selector: 'app-financial-records-page',
  imports: [CommonModule, FormsModule, ScrollIntoViewOnOpenDirective],
  templateUrl: './financial-records-page.html',
  styleUrl: './financial-records-page.scss',
})
export class FinancialRecordsPage implements OnInit, OnDestroy {
  readonly types: Array<FinancialRecordType | FilterValue> = [
    'All',
    'Income',
    'Expense',
    'Purchase',
    'Refund',
    'Adjustment',
  ];
  readonly statuses: Array<FinancialRecordStatus | FilterValue> = [
    'All',
    'Draft',
    'Confirmed',
    'Cancelled',
  ];
  readonly directions: Array<FinancialRecordDirection | FilterValue> = [
    'All',
    'Money In',
    'Money Out',
  ];
  readonly currencies = ['All', 'TRY', 'USD', 'EUR', 'GBP'];

  records: FinancialRecord[] = [];
  baseCurrency = 'TRY';
  summary: FinancialSummary = {
    totalIncome: this.createEmptySummaryBucket(),
    totalExpenses: this.createEmptySummaryBucket(),
    netBalance: this.createEmptySummaryBucket(),
    missingExchangeRates: [],
  };
  isLoading = true;
  loadError = '';
  actionError = '';
  actionSuccess = '';
  isSaving = false;
  formErrors: Record<string, string> = {};
  showForm = false;
  expandedRecordId: number | null = null;
  focusedRecordId: number | null = null;
  historyRecord: FinancialRecord | null = null;
  historyEntries: ActivityLogEntry[] = [];
  historyError = '';
  isHistoryLoading = false;

  searchTerm = '';
  selectedType: FinancialRecordType | FilterValue = 'All';
  selectedStatus: FinancialRecordStatus | FilterValue = 'All';
  selectedDirection: FinancialRecordDirection | FilterValue = 'All';
  selectedCurrency = 'All';
  dateFrom = '';
  dateTo = '';

  form: FinancialRecordPayload = this.createEmptyForm();
  private loadSubscription?: Subscription;
  private actionSubscription?: Subscription;

  constructor(
    private financialRecordService: FinancialRecordService,
    private activityLogService: ActivityLogService,
    private exportService: ExportService,
    private authService: AuthService,
    @Optional() private route: ActivatedRoute | null,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    const currentUser = this.authService.getCurrentUser();
    this.baseCurrency = normalizeDisplayCurrency(
      currentUser?.company?.baseCurrency,
      'TRY',
    );
    this.form.currency = this.baseCurrency;
    this.route?.queryParamMap.subscribe((params) => {
      const search = params.get('search');
      const selectedId = Number(params.get('selectedId') ?? params.get('focus'));
      const fromGlobalSearch = params.get('fromGlobalSearch') === 'true';

      if (search !== null && !fromGlobalSearch) {
        this.searchTerm = search;
      }

      if (Number.isInteger(selectedId) && selectedId > 0) {
        this.focusedRecordId = selectedId;
        this.expandedRecordId = selectedId;
        this.scrollToFocusedRecord();
      }
    });
    this.loadRecords();
  }

  ngOnDestroy(): void {
    this.loadSubscription?.unsubscribe();
    this.actionSubscription?.unsubscribe();
  }

  get filteredRecords(): FinancialRecord[] {
    const search = this.searchTerm.trim().toLowerCase();

    return this.records.filter((record) => {
      const matchesSearch =
        !search ||
        record.recordNumber.toLowerCase().includes(search) ||
        record.title.toLowerCase().includes(search) ||
        (record.sourceNumber ?? '').toLowerCase().includes(search) ||
        (record.customerName ?? '').toLowerCase().includes(search) ||
        (record.supplierName ?? '').toLowerCase().includes(search);
      const matchesType = this.selectedType === 'All' || record.type === this.selectedType;
      const matchesStatus =
        this.selectedStatus === 'All' || record.status === this.selectedStatus;
      const matchesDirection =
        this.selectedDirection === 'All' || record.direction === this.selectedDirection;
      const matchesCurrency =
        this.selectedCurrency === 'All' ||
        normalizeDisplayCurrency(record.currency, this.baseCurrency) === this.selectedCurrency;
      const matchesDateFrom = !this.dateFrom || record.recordDate >= this.dateFrom;
      const matchesDateTo = !this.dateTo || record.recordDate <= this.dateTo;

      return (
        matchesSearch &&
        matchesType &&
        matchesStatus &&
        matchesDirection &&
        matchesCurrency &&
        matchesDateFrom &&
        matchesDateTo
      );
    });
  }

  loadRecords(): void {
    this.loadSubscription?.unsubscribe();
    this.isLoading = true;
    this.loadError = '';

    this.loadSubscription = forkJoin({
      records: this.financialRecordService.getRecords().pipe(timeout(12000)),
      summary: this.financialRecordService.getSummary().pipe(timeout(12000)),
    })
      .pipe(
        catchError((error: unknown) => {
          this.loadError = getApiErrorMessage(
            error,
            'Financial records could not be loaded.',
          );
          return of(null);
        }),
        finalize(() => {
          this.isLoading = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe((data) => {
        if (!data) {
          return;
        }

        this.records = data.records;
        this.summary = data.summary;
        this.scrollToFocusedRecord();
      });
  }

  private scrollToFocusedRecord(): void {
    if (this.focusedRecordId === null) {
      return;
    }

    window.setTimeout(() => {
      document
        .getElementById(`financial-record-row-${this.focusedRecordId}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }

  toggleForm(): void {
    this.showForm = !this.showForm;
    this.actionError = '';
    this.actionSuccess = '';

    if (this.showForm) {
      this.form = this.createEmptyForm();
    }
  }

  onTypeChange(): void {
    if (this.form.type !== 'Adjustment') {
      this.form.adjustmentDirection = undefined;
    }
  }

  saveRecord(): void {
    if (this.isSaving) {
      return;
    }

    this.actionError = '';
    this.actionSuccess = '';
    this.formErrors = {};

    this.formErrors = this.validateForm();

    if (Object.keys(this.formErrors).length > 0) {
      this.actionError = 'Check the highlighted fields before saving.';
      return;
    }

    this.isSaving = true;
    this.actionSubscription?.unsubscribe();
    this.actionSubscription = this.financialRecordService
      .createRecord({ ...this.form, amount: Number(this.form.amount) })
      .pipe(finalize(() => (this.isSaving = false)))
      .subscribe({
        next: () => {
          this.actionSuccess = 'Financial record saved.';
          this.showForm = false;
          this.form = this.createEmptyForm();
          this.loadRecords();
        },
        error: (error: unknown) => {
          this.actionError = getApiErrorMessage(error, 'Financial record could not be saved.');
        },
      });
  }

  openHistory(record: FinancialRecord): void {
    this.historyRecord = record;
    this.historyEntries = [];
    this.historyError = '';
    this.isHistoryLoading = true;

    this.activityLogService
      .getEntityActivity('financialRecord', Number(record.id), 50)
      .pipe(
        timeout(10000),
        catchError((error: unknown) => {
          this.historyError = getApiErrorMessage(
            error,
            'History could not be loaded. Please try again.',
          );
          return of([]);
        }),
        finalize(() => {
          this.isHistoryLoading = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe((entries) => {
        this.historyEntries = [...entries].reverse();
      });
  }

  closeHistory(): void {
    this.historyRecord = null;
    this.historyEntries = [];
    this.historyError = '';
    this.isHistoryLoading = false;
  }

  confirmRecord(record: FinancialRecord): void {
    this.runRecordAction(record, 'confirm');
  }

  cancelRecord(record: FinancialRecord): void {
    this.runRecordAction(record, 'cancel');
  }

  exportRecords(): void {
    this.exportService.exportRows('financial-records', this.filteredRecords, [
      { label: 'Record number', value: (row) => row.recordNumber },
      { label: 'Type', value: (row) => row.type },
      { label: 'Category', value: (row) => row.category },
      { label: 'Direction', value: (row) => row.direction },
      { label: 'Amount', value: (row) => row.amount },
      { label: 'Currency', value: (row) => row.currency },
      { label: 'Base amount', value: (row) => row.baseCurrencyAmount ?? '' },
      { label: 'Base currency', value: (row) => row.baseCurrency ?? '' },
      { label: 'Status', value: (row) => row.status },
      { label: 'Date', value: (row) => row.recordDate },
      { label: 'Source', value: (row) => row.sourceType ?? 'Manual' },
      { label: 'Source number', value: (row) => row.sourceNumber ?? '' },
      { label: 'Customer', value: (row) => row.customerName ?? '' },
      { label: 'Supplier', value: (row) => row.supplierName ?? '' },
    ]);
  }

  formatMoney(amount?: number | null, currency?: string | null): string {
    return formatDisplayCurrencyMoney(amount, currency, this.baseCurrency);
  }

  formatSummaryMain(bucket: FinancialSummaryBucket): string {
    return bucket.canCalculate
      ? this.formatMoney(bucket.baseTotal ?? 0, bucket.baseCurrency)
      : 'Rate missing';
  }

  get visibleMissingRateCount(): number {
    return this.filteredRecords.filter(
      (record) => record.status !== 'Cancelled' && !!record.missingExchangeRateMessage,
    ).length;
  }

  getDerivedDirection(type: FinancialRecordType, direction?: FinancialRecordDirection): FinancialRecordDirection {
    if (type === 'Income') {
      return 'Money In';
    }

    if (['Expense', 'Purchase', 'Refund'].includes(type)) {
      return 'Money Out';
    }

    return direction === 'Money Out' ? 'Money Out' : 'Money In';
  }

  formatDate(value?: string | null): string {
    return formatDisplayDate(value);
  }

  formatDateTime(value?: string | null): string {
    return formatDisplayDateTime(value);
  }

  private runRecordAction(record: FinancialRecord, action: 'confirm' | 'cancel'): void {
    this.actionError = '';
    this.actionSuccess = '';
    const request =
      action === 'confirm'
        ? this.financialRecordService.confirmRecord(record.id)
        : this.financialRecordService.cancelRecord(record.id);

    this.actionSubscription?.unsubscribe();
    this.actionSubscription = request.subscribe({
      next: () => {
        this.actionSuccess =
          action === 'confirm'
            ? 'Financial record confirmed.'
            : 'Financial record cancelled.';
        this.loadRecords();
      },
      error: (error: unknown) => {
        this.actionError = getApiErrorMessage(error, 'Financial record action failed.');
      },
    });
  }

  private createEmptyForm(): FinancialRecordPayload {
    return {
      type: 'Expense',
      category: '',
      amount: 0,
      currency: this.baseCurrency,
      recordDate: new Date().toISOString().slice(0, 10),
      title: '',
      description: '',
      paymentMethod: '',
      status: 'Draft',
    };
  }

  private validateForm(): Record<string, string> {
    const errors: Record<string, string> = {};

    if (!this.form.title.trim()) {
      errors['title'] = 'Title is required.';
    }

    if (!this.form.category.trim()) {
      errors['category'] = 'Category is required.';
    }

    if (!this.form.type) {
      errors['type'] = 'Type is required.';
    }

    if (!Number.isFinite(Number(this.form.amount)) || Number(this.form.amount) <= 0) {
      errors['amount'] = 'Amount must be greater than 0.';
    }

    if (!this.form.currency) {
      errors['currency'] = 'Currency is required.';
    }

    if (!this.form.recordDate) {
      errors['recordDate'] = 'Date is required.';
    }

    return errors;
  }

  private createEmptySummaryBucket(): FinancialSummaryBucket {
    return {
      baseCurrency: this.baseCurrency,
      baseTotal: 0,
      canCalculate: true,
      breakdown: [],
      missingExchangeRates: [],
    };
  }
}
