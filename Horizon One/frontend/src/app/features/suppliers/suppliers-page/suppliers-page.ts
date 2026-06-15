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
import { forkJoin } from 'rxjs';
import { Supplier, SupplierPayload } from '../../../shared/interfaces/supplier.interface';
import { SupplierService } from '../../../core/services/supplier.service';
import { UserService } from '../../../core/services/user.service';
import { ExportService } from '../../../core/services/export.service';
import { AuthService } from '../../../core/services/auth.service';
import { User } from '../../../shared/interfaces/user.interface';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';
import { CollaborationPanel } from '../../../shared/components/collaboration-panel/collaboration-panel';
import { UNSAVED_CHANGES_MESSAGE } from '../../../core/guards/unsaved-changes.guard';
import {
  formatDisplayCurrencyMoney,
  formatDisplayDate,
  formatDisplayDateTime,
} from '../../../shared/utils/display-format.util';
import { formatQuantityWithUnit } from '../../../shared/utils/quantity-format.util';

@Component({
  selector: 'app-suppliers-page',
  imports: [CommonModule, FormsModule, ReactiveFormsModule, CollaborationPanel],
  templateUrl: './suppliers-page.html',
  styleUrl: './suppliers-page.scss',
})
export class SuppliersPage implements OnInit {
  searchTerm = '';
  selectedStatus = 'All';
  suppliers: Supplier[] = [];
  users: User[] = [];
  focusedSupplierId: number | null = null;
  expandedSupplierId: number | null = null;
  focusNotice = '';

  showAddForm = false;
  formError = '';
  isSaving = false;
  isEditMode = false;
  editingSupplierId: number | null = null;
  deletingSupplierId: number | null = null;

  isLoading = true;
  loadError = '';

  supplierForm!: FormGroup;

  readonly statusOptions = ['All', 'Active', 'Inactive'];

  constructor(
    private supplierService: SupplierService,
    private userService: UserService,
    private exportService: ExportService,
    private authService: AuthService,
    private route: ActivatedRoute,
    private cdr: ChangeDetectorRef,
    private fb: FormBuilder,
  ) {
    this.supplierForm = this.fb.group({
      name: ['', [Validators.required]],
      contactPerson: [''],
      email: ['', [Validators.email]],
      phone: [''],
      address: [''],
      notes: [''],
      status: ['Active', [Validators.required]],
    });
  }

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      const focusId = Number(params.get('focus'));
      this.focusedSupplierId = Number.isInteger(focusId) && focusId > 0 ? focusId : null;

      if (this.focusedSupplierId !== null) {
        this.searchTerm = '';
        this.selectedStatus = 'All';
        this.focusNotice = '';
      }

      this.cdr.detectChanges();
    });

    this.loadPageData();
  }

  get canEditSuppliers(): boolean {
    return this.authService.canEditModule('suppliers');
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
    return this.showAddForm && !this.isSaving && this.supplierForm.dirty;
  }

  get filteredSuppliers(): Supplier[] {
    const term = this.searchTerm.toLowerCase().trim();

    return this.suppliers.filter((supplier) => {
      const matchesStatus =
        this.selectedStatus === 'All' || supplier.status === this.selectedStatus;
      const matchesSearch =
        !term ||
        supplier.name.toLowerCase().includes(term) ||
        supplier.contactPerson.toLowerCase().includes(term) ||
        supplier.email.toLowerCase().includes(term) ||
        supplier.phone.toLowerCase().includes(term) ||
        supplier.notes.toLowerCase().includes(term);

      return matchesStatus && matchesSearch;
    });
  }

  loadPageData(): void {
    this.isLoading = true;
    this.loadError = '';

    forkJoin({
      suppliers: this.supplierService.getSuppliers(),
      users: this.userService.getUserLookup(),
    }).subscribe({
      next: ({ suppliers, users }) => {
        this.suppliers = [...suppliers];
        this.users = [...users];
        this.isLoading = false;
        this.updateFocusState();
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.loadError = getApiErrorMessage(error, 'Failed to load suppliers.');
        this.isLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  toggleAddForm(): void {
    if (!this.canEditSuppliers) {
      return;
    }

    this.showAddForm = !this.showAddForm;
    this.formError = '';

    if (this.showAddForm) {
      this.isEditMode = false;
      this.editingSupplierId = null;
      this.resetForm();
    } else {
      this.isEditMode = false;
      this.editingSupplierId = null;
    }

    this.cdr.detectChanges();
  }

  startEdit(supplier: Supplier): void {
    if (!this.canEditSuppliers) {
      return;
    }

    this.showAddForm = true;
    this.isEditMode = true;
    this.editingSupplierId = supplier.id;
    this.formError = '';

    this.supplierForm.patchValue({
      name: supplier.name,
      contactPerson: supplier.contactPerson,
      email: supplier.email,
      phone: supplier.phone,
      address: supplier.address,
      notes: supplier.notes,
      status: supplier.status,
    });

    this.cdr.detectChanges();
  }

  saveSupplier(): void {
    if (!this.canEditSuppliers) {
      this.formError = 'You can view suppliers but cannot perform this action.';
      return;
    }

    this.formError = '';

    if (this.supplierForm.invalid) {
      this.supplierForm.markAllAsTouched();
      this.cdr.detectChanges();
      return;
    }

    this.isSaving = true;
    this.cdr.detectChanges();

    const formValue = this.supplierForm.getRawValue();
    const payload: SupplierPayload = {
      name: formValue.name,
      contactPerson: formValue.contactPerson?.trim() || undefined,
      email: formValue.email?.trim() || undefined,
      phone: formValue.phone?.trim() || undefined,
      address: formValue.address?.trim() || undefined,
      notes: formValue.notes?.trim() || undefined,
      status: formValue.status || 'Active',
    };

    const request$ =
      this.isEditMode && this.editingSupplierId !== null
        ? this.supplierService.updateSupplier(this.editingSupplierId, payload)
        : this.supplierService.addSupplier(payload);

    request$.subscribe({
      next: () => {
        this.resetForm();
        this.showAddForm = false;
        this.isSaving = false;
        this.isEditMode = false;
        this.editingSupplierId = null;
        this.formError = '';
        this.loadPageData();
      },
      error: (error) => {
        this.formError = getApiErrorMessage(
          error,
          this.isEditMode
            ? 'Could not update this supplier.'
            : 'Could not save this supplier.',
        );
        this.isSaving = false;
        this.cdr.detectChanges();
      },
    });
  }

  deleteSupplier(supplier: Supplier): void {
    if (!this.canEditSuppliers) {
      return;
    }

    if (!window.confirm(`Delete ${supplier.name}?`)) {
      return;
    }

    this.deletingSupplierId = supplier.id;
    this.cdr.detectChanges();

    this.supplierService.deleteSupplier(supplier.id).subscribe({
      next: () => {
        this.deletingSupplierId = null;
        this.loadPageData();
      },
      error: (error) => {
        this.loadError = getApiErrorMessage(error, 'Could not delete this supplier.');
        this.deletingSupplierId = null;
        this.cdr.detectChanges();
      },
    });
  }

  getCreatedByUserName(createdByUserId: number): string {
    const user = this.users.find((item) => item.id === createdByUserId);

    return user?.name ?? `User #${createdByUserId}`;
  }

  formatMoney(value: number | null | undefined, currency?: string | null): string {
    return formatDisplayCurrencyMoney(value, currency, 'TRY');
  }

  formatDate(value: string | null | undefined): string {
    return value ? formatDisplayDate(value) : '-';
  }

  formatDateTime(value: string | null | undefined): string {
    return value ? formatDisplayDateTime(value) : '-';
  }

  formatQuantity(value: number | null | undefined, unit: string | null | undefined): string {
    return formatQuantityWithUnit(value, unit);
  }

  formatMoneyTotals(totals: Array<{ amount: number; currency: string }> | undefined): string {
    if (!totals || totals.length === 0) {
      return '-';
    }

    return totals.map((total) => this.formatMoney(total.amount, total.currency)).join(', ');
  }

  getSupplierBadge(supplier: Supplier): string {
    return supplier.analytics?.performanceLabel ?? 'No purchases yet';
  }

  getSupplierBadgeClass(supplier: Supplier): string {
    const badge = this.getSupplierBadge(supplier).toLowerCase().replace(/\s+/g, '-');
    return `supplier-badge ${badge}`;
  }

  getMissingRateText(supplier: Supplier): string {
    const missingRates = supplier.analytics?.missingExchangeRates ?? [];

    if (missingRates.length === 0) {
      return '';
    }

    return `Missing exchange rate: ${missingRates
      .map((rate) => `${rate.fromCurrency} to ${rate.toCurrency}`)
      .join(', ')}`;
  }

  getBaseEquivalentText(supplier: Supplier): string {
    const analytics = supplier.analytics;

    if (!analytics || analytics.orderedBaseCurrencyAmount == null) {
      return '';
    }

    return `Base equivalent: ${this.formatMoney(
      analytics.orderedBaseCurrencyAmount,
      analytics.baseCurrency,
    )}`;
  }

  exportSuppliers(): void {
    this.exportService.exportRows('suppliers', this.filteredSuppliers, [
      { label: 'Supplier', value: (supplier: Supplier) => supplier.name },
      { label: 'Status', value: (supplier: Supplier) => supplier.status },
      {
        label: 'Linked materials',
        value: (supplier: Supplier) => supplier.analytics?.linkedMaterialCount ?? 0,
      },
      {
        label: 'Preferred materials',
        value: (supplier: Supplier) => supplier.analytics?.preferredMaterialCount ?? 0,
      },
      {
        label: 'Total POs',
        value: (supplier: Supplier) => supplier.analytics?.totalPurchaseOrders ?? 0,
      },
      {
        label: 'Open POs',
        value: (supplier: Supplier) => supplier.analytics?.openPurchaseOrders ?? 0,
      },
      {
        label: 'Pending approval',
        value: (supplier: Supplier) =>
          supplier.analytics?.pendingApprovalPurchaseOrders ?? 0,
      },
      {
        label: 'Last order',
        value: (supplier: Supplier) => supplier.analytics?.lastPurchaseOrderDate ?? '-',
      },
      {
        label: 'Last received',
        value: (supplier: Supplier) => supplier.analytics?.lastReceivedDate ?? '-',
      },
      {
        label: 'Ordered amount',
        value: (supplier: Supplier) =>
          this.formatMoneyTotals(supplier.analytics?.totalOrderedByCurrency),
      },
    ]);
  }

  toggleSupplierDetails(supplierId: number): void {
    this.expandedSupplierId = this.expandedSupplierId === supplierId ? null : supplierId;
  }

  trackSupplier(_index: number, supplier: Supplier): number {
    return supplier.id;
  }

  private updateFocusState(): void {
    if (this.focusedSupplierId == null) {
      this.focusNotice = '';
      return;
    }

    const focusedSupplier = this.suppliers.find((supplier) => supplier.id === this.focusedSupplierId);
    this.focusNotice = focusedSupplier
      ? `Showing supplier ${focusedSupplier.name}.`
      : 'The supplier you opened could not be found.';
  }

  private resetForm(): void {
    this.supplierForm.reset({
      name: '',
      contactPerson: '',
      email: '',
      phone: '',
      address: '',
      notes: '',
      status: 'Active',
    });
  }
}
