import { ChangeDetectorRef, Component, HostListener, OnInit, Optional } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  Customer,
  CustomerAddress,
  CustomerPayload,
  CustomerType,
} from '../../../shared/interfaces/customer.interface';
import { CustomerLabelSetting } from '../../../shared/interfaces/user.interface';
import { CustomerService } from '../../../core/services/customer.service';
import { CompanyService } from '../../../core/services/company.service';
import { AuthService } from '../../../core/services/auth.service';
import { UserService } from '../../../core/services/user.service';
import { User } from '../../../shared/interfaces/user.interface';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';
import { catchError, forkJoin, Observable, of } from 'rxjs';
import { UNSAVED_CHANGES_MESSAGE } from '../../../core/guards/unsaved-changes.guard';
import { OrderService } from '../../../core/services/order.service';
import { QuotationService } from '../../../core/services/quotation.service';
import { ReturnService } from '../../../core/services/return.service';
import { ShipmentService } from '../../../core/services/shipment.service';
import { ExportService } from '../../../core/services/export.service';
import { Order } from '../../../shared/interfaces/order.interface';
import { Quotation } from '../../../shared/interfaces/quotation.interface';
import { CustomerReturn } from '../../../shared/interfaces/return.interface';
import { Shipment } from '../../../shared/interfaces/shipment.interface';
import { ActivatedRoute } from '@angular/router';

type CustomerSort =
  | 'oldest'
  | 'newest'
  | 'name-asc'
  | 'name-desc';

interface MoneyBucket {
  currency: string;
  total: number;
  paid: number;
  remaining: number;
}

@Component({
  selector: 'app-customers-page',
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './customers-page.html',
  styleUrl: './customers-page.scss',
})
export class CustomersPage implements OnInit {
  searchTerm = '';
  selectedStatus: 'All' | 'Active' | 'Inactive' = 'All';
  selectedType: 'All' | CustomerType = 'All';
  selectedLabel = 'All';
  selectedSort: CustomerSort = 'oldest';

  customers: Customer[] = [];
  users: User[] = [];
  orders: Order[] = [];
  quotations: Quotation[] = [];
  returns: CustomerReturn[] = [];
  shipments: Shipment[] = [];
  currentUser: User | null = null;

  showAddForm = false;
  formError = '';
  isSaving = false;
  isEditMode = false;
  editingCustomerId: number | null = null;
  deletingCustomerId: number | null = null;
  expandedCustomerId: number | null = null;
  focusedCustomerId: number | null = null;
  customerLabels: string[] = [];
  managedLabels: CustomerLabelSetting[] = [];
  customerAddresses: CustomerAddress[] = [];
  addressDraft: CustomerAddress = this.getEmptyAddress();
  readonly countryStates: Record<string, string[]> = {
    Turkey: [
      'Istanbul',
      'Ankara',
      'Izmir',
      'Bursa',
      'Antalya',
      'Konya',
      'Gaziantep',
      'Adana',
      'Mersin',
      'Kayseri',
      'Kocaeli',
      'Sakarya',
      'Trabzon',
      'Samsun',
      'Diyarbakir',
    ],
    'Saudi Arabia': ['Riyadh', 'Jeddah', 'Makkah', 'Madinah', 'Dammam', 'Khobar'],
    'United Arab Emirates': ['Dubai', 'Abu Dhabi', 'Sharjah', 'Ajman'],
    'United States': ['California', 'New York', 'Texas', 'Florida', 'Illinois'],
    Other: ['Other'],
  };
  readonly countries = Object.keys(this.countryStates);

  isLoading = true;
  loadError = '';

  customerForm!: FormGroup<{
    name: FormControl<string>;
    surname: FormControl<string>;
    customerType: FormControl<CustomerType>;
    companyName: FormControl<string>;
    taxNumber: FormControl<string>;
    email: FormControl<string>;
    phone: FormControl<string>;
    secondaryPhone: FormControl<string>;
    website: FormControl<string>;
    notes: FormControl<string>;
    defaultPaymentTerms: FormControl<string>;
    status: FormControl<string>;
  }>;

  get isSales(): boolean {
    return this.currentUser?.role === 'Sales';
  }

  get showCreatedByColumn(): boolean {
    return !this.isSales;
  }

  constructor(
    private customerService: CustomerService,
    private companyService: CompanyService,
    private authService: AuthService,
    private userService: UserService,
    private orderService: OrderService,
    private quotationService: QuotationService,
    private returnService: ReturnService,
    private shipmentService: ShipmentService,
    private exportService: ExportService,
    @Optional() private route: ActivatedRoute | null,
    private cdr: ChangeDetectorRef,
    private fb: FormBuilder,
  ) {
    this.customerForm = this.fb.nonNullable.group({
      name: ['', [Validators.required]],
      surname: [''],
      customerType: ['Company' as CustomerType, [Validators.required]],
      companyName: [''],
      taxNumber: [''],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.required]],
      secondaryPhone: [''],
      website: [''],
      notes: [''],
      defaultPaymentTerms: [''],
      status: ['Active', [Validators.required]],
    });
  }

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();
    this.route?.queryParamMap.subscribe((params) => {
      const search = params.get('search');
      const selectedId = Number(params.get('selectedId') ?? params.get('focus'));
      const fromGlobalSearch = params.get('fromGlobalSearch') === 'true';

      if (search !== null && !fromGlobalSearch) {
        this.searchTerm = search;
      }

      if (Number.isInteger(selectedId) && selectedId > 0) {
        this.focusGlobalCustomer(selectedId);
      }
    });
    this.loadPageData();
  }

  get canEditCustomers(): boolean {
    return this.authService.canEditModule('customers');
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
      (this.customerForm.dirty || this.customerLabels.length > 0 || this.customerAddresses.length > 0)
    );
  }

  loadPageData(): void {
    this.isLoading = true;
    this.loadError = '';

    forkJoin({
      users: this.userService.getUserLookup(),
      customers: this.customerService.getCustomers(),
      customerLabels: this.optionalData(
        this.companyService.getCustomerLabels(),
        [] as CustomerLabelSetting[],
      ),
      orders: this.optionalData(this.orderService.getOrders(), [] as Order[]),
      quotations: this.optionalData(
        this.quotationService.getQuotations(),
        [] as Quotation[],
      ),
      returns: this.optionalData(
        this.returnService.getReturns(),
        [] as CustomerReturn[],
      ),
      shipments: this.optionalData(
        this.shipmentService.getShipments(),
        [] as Shipment[],
      ),
    }).subscribe({
      next: ({ users, customers, customerLabels, orders, quotations, returns, shipments }) => {
        this.users = [...users];
        this.customers = [...customers];
        this.managedLabels = [...customerLabels];
        this.orders = [...orders];
        this.quotations = [...quotations];
        this.returns = [...returns];
        this.shipments = [...shipments];
        this.isLoading = false;
        this.scrollToFocusedCustomer();
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.handleLoadError(error, 'Failed to load customers page.');
      },
    });
  }

  private optionalData<T>(request: Observable<T>, fallback: T): Observable<T> {
    return request.pipe(catchError(() => of(fallback)));
  }

  loadCustomers(): void {
    this.customerService.getCustomers().subscribe({
      next: (data) => {
        this.customers = [...data];
        this.cdr.detectChanges();
      },
      error: () => {},
    });
  }

  get visibleCustomers(): Customer[] {
    return this.customers;
  }

  get availableLabels(): string[] {
    return Array.from(
      new Set([
        ...this.managedLabels.map((label) => label.label),
        ...this.visibleCustomers.flatMap((customer) => customer.labels ?? []),
      ]),
    ).sort((a, b) => a.localeCompare(b));
  }

  get filteredCustomers(): Customer[] {
    const term = this.searchTerm.toLowerCase().trim();
    const filtered = this.visibleCustomers.filter((customer) => {
      const labels = (customer.labels ?? []).join(' ').toLowerCase();
      const addresses = (customer.addresses ?? [])
        .map(
          (address) =>
            `${address.title} ${this.getAddressLine(address)} ${this.getAddressState(address)} ${address.country} ${this.getAddressPhone(address)}`,
        )
        .join(' ')
        .toLowerCase();
      const fullName = this.getCustomerFullName(customer).toLowerCase();
      const matchesSearch =
        !term ||
        customer.name.toLowerCase().includes(term) ||
        (customer.surname ?? '').toLowerCase().includes(term) ||
        fullName.includes(term) ||
        (customer.companyName || customer.company || '').toLowerCase().includes(term) ||
        customer.email.toLowerCase().includes(term) ||
        customer.phone.toLowerCase().includes(term) ||
        labels.includes(term) ||
        addresses.includes(term);
      const matchesStatus = this.selectedStatus === 'All' || customer.status === this.selectedStatus;
      const matchesType =
        this.selectedType === 'All' || this.getCustomerType(customer) === this.selectedType;
      const matchesLabel =
        this.selectedLabel === 'All' || (customer.labels ?? []).includes(this.selectedLabel);

      return matchesSearch && matchesStatus && matchesType && matchesLabel;
    });

    return this.sortCustomers(filtered);
  }

  private sortCustomers(customers: Customer[]): Customer[] {
    const indexed = customers.map((customer, index) => ({ customer, index }));

    indexed.sort((left, right) => {
      let comparison = 0;

      switch (this.selectedSort) {
        case 'newest':
          comparison = right.customer.id - left.customer.id;
          break;
        case 'name-asc':
          comparison = this
            .getCustomerFullName(left.customer)
            .localeCompare(this.getCustomerFullName(right.customer));
          break;
        case 'name-desc':
          comparison = this
            .getCustomerFullName(right.customer)
            .localeCompare(this.getCustomerFullName(left.customer));
          break;
        case 'oldest':
        default:
          comparison = left.customer.id - right.customer.id;
          break;
      }

      return comparison || left.index - right.index;
    });

    return indexed.map((entry) => entry.customer);
  }

  getCustomerType(customer: Customer): CustomerType {
    return customer.customerType ?? (customer.company ? 'Company' : 'Individual');
  }

  getCustomerShortName(customer: Customer): string {
    return customer.name || this.getCustomerFullName(customer) || this.getCustomerCompanyName(customer);
  }

  getCustomerFullName(customer: Customer): string {
    return [customer.name, customer.surname].filter(Boolean).join(' ').trim() || customer.companyName || customer.company || '-';
  }

  getCustomerCompanyName(customer: Customer): string {
    return customer.companyName || customer.company || '-';
  }

  getDefaultAddress(customer: Customer): CustomerAddress | null {
    return (
      (customer.addresses ?? []).find((address) => address.isDefault) ??
      (customer.addresses ?? [])[0] ??
      null
    );
  }

  getAddressSummary(address: CustomerAddress | null): string {
    if (!address) {
      return '-';
    }

    return [this.getAddressLine(address), this.getAddressState(address), address.country]
      .filter(Boolean)
      .join(', ');
  }

  getAddressLine(address: CustomerAddress): string {
    return address.address || address.addressLine || '';
  }

  getAddressState(address: CustomerAddress): string {
    return address.state || address.stateProvince || address.city || '';
  }

  getAddressPhone(address: CustomerAddress): string {
    return address.phone || address.contactPhone || '';
  }

  getLabelColor(label: string): string {
    return (
      this.managedLabels.find((item) => item.label === label)?.color ??
      '#1d4ed8'
    );
  }

  getCreatedByUserName(createdByUserId: number): string {
    return this.users.find((item) => item.id === createdByUserId)?.name ?? `User #${createdByUserId}`;
  }

  toggleCustomerDetails(customerId: number): void {
    this.expandedCustomerId = this.expandedCustomerId === customerId ? null : customerId;
  }

  private focusGlobalCustomer(customerId: number): void {
    this.focusedCustomerId = customerId;
    this.expandedCustomerId = customerId;
    this.scrollToFocusedCustomer();
  }

  private scrollToFocusedCustomer(): void {
    if (this.focusedCustomerId === null) {
      return;
    }

    window.setTimeout(() => {
      document
        .getElementById(`customer-row-${this.focusedCustomerId}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }

  getCustomerOrders(customer: Customer): Order[] {
    return this.orders.filter((order) => order.customerId === customer.id);
  }

  getCustomerQuotations(customer: Customer): Quotation[] {
    return this.quotations.filter((quotation) => quotation.customerId === customer.id);
  }

  getCustomerReturns(customer: Customer): CustomerReturn[] {
    return this.returns.filter((customerReturn) => customerReturn.customerId === customer.id);
  }

  getCustomerShipments(customer: Customer): Shipment[] {
    return this.shipments.filter((shipment) => shipment.customerId === customer.id);
  }

  getPaymentSummary(customer: Customer): MoneyBucket[] {
    const buckets = new Map<string, MoneyBucket>();

    for (const order of this.getCustomerOrders(customer)) {
      const currency = order.currency || 'TRY';
      const bucket = buckets.get(currency) ?? { currency, total: 0, paid: 0, remaining: 0 };

      bucket.total += Number(order.totalAmount ?? 0);
      bucket.paid += Number(order.paidAmount ?? 0);
      bucket.remaining += Number(order.remainingAmount ?? 0);
      buckets.set(currency, bucket);
    }

    return Array.from(buckets.values()).map((bucket) => ({
      currency: bucket.currency,
      total: this.roundMoney(bucket.total),
      paid: this.roundMoney(bucket.paid),
      remaining: this.roundMoney(bucket.remaining),
    }));
  }

  getPaymentStatusCounts(customer: Customer): string {
    const counts = this.getCustomerOrders(customer).reduce(
      (summary, order) => {
        const status = order.paymentStatus ?? 'Not paid';
        summary[status] = (summary[status] ?? 0) + 1;
        return summary;
      },
      {} as Record<string, number>,
    );

    return ['Paid', 'Partially paid', 'Not paid']
      .map((status) => `${status}: ${counts[status] ?? 0}`)
      .join(' / ');
  }

  formatMoney(value: number, currency: string): string {
    return `${this.roundMoney(value).toLocaleString()} ${currency}`;
  }

  private roundMoney(value: number): number {
    return Math.round(Number(value ?? 0) * 100) / 100;
  }

  toggleAddForm(): void {
    if (!this.canEditCustomers) {
      return;
    }

    this.showAddForm = !this.showAddForm;
    this.formError = '';

    if (this.showAddForm) {
      this.resetFormState();
    } else {
      this.isEditMode = false;
      this.editingCustomerId = null;
    }

    this.cdr.detectChanges();
  }

  startEdit(customer: Customer): void {
    if (!this.canEditCustomers) {
      return;
    }

    this.showAddForm = true;
    this.isEditMode = true;
    this.editingCustomerId = customer.id;
    this.formError = '';

    this.customerForm.patchValue({
      name: customer.name,
      surname: customer.surname ?? '',
      customerType: this.getCustomerType(customer),
      companyName: this.getCustomerCompanyName(customer) === '-' ? '' : this.getCustomerCompanyName(customer),
      taxNumber: customer.taxNumber ?? '',
      email: customer.email,
      phone: customer.phone,
      secondaryPhone: customer.secondaryPhone ?? '',
      website: customer.website ?? '',
      notes: customer.notes ?? '',
      defaultPaymentTerms: customer.defaultPaymentTerms ?? '',
      status: customer.status,
    });
    this.customerLabels = [...(customer.labels ?? [])];
    this.customerAddresses = (customer.addresses ?? []).map((address) => ({ ...address }));
    this.addressDraft = this.getEmptyAddress();

    this.cdr.detectChanges();
  }

  toggleLabel(label: string): void {
    if (this.customerLabels.includes(label)) {
      this.removeLabel(label);
      return;
    }

    this.customerLabels = [...this.customerLabels, label].slice(0, 12);
    this.customerForm.markAsDirty();
  }

  removeLabel(label: string): void {
    this.customerLabels = this.customerLabels.filter((item) => item !== label);
    this.customerForm.markAsDirty();
  }

  addAddress(): void {
    const draft = {
      ...this.addressDraft,
      title: this.addressDraft.title.trim() || 'Address',
      address: this.getAddressLine(this.addressDraft).trim(),
      state: this.getAddressState(this.addressDraft).trim(),
      country: this.addressDraft.country.trim(),
      phone: this.getAddressPhone(this.addressDraft).trim(),
    };

    if (!draft.address || !draft.state || !draft.country) {
      this.formError = 'Address, state, and country are required before adding an address.';
      return;
    }

    const nextAddress = {
      ...draft,
      addressLine: draft.address,
      city: draft.state,
      stateProvince: draft.state,
      contactPhone: draft.phone,
      isDefault: this.customerAddresses.length === 0,
    };

    this.customerAddresses = [
      ...this.customerAddresses.map((address, index) => ({
        ...address,
        isDefault: index === 0,
      })),
      nextAddress,
    ];
    this.addressDraft = this.getEmptyAddress();
    this.formError = '';
    this.customerForm.markAsDirty();
  }

  removeAddress(index: number): void {
    this.customerAddresses = this.customerAddresses.filter((_, addressIndex) => addressIndex !== index);

    if (this.customerAddresses.length > 0 && !this.customerAddresses.some((address) => address.isDefault)) {
      this.customerAddresses = this.customerAddresses.map((address, addressIndex) => ({
        ...address,
        isDefault: addressIndex === 0,
      }));
    }

    this.customerForm.markAsDirty();
  }

  markDefaultAddress(index: number): void {
    this.customerAddresses = this.customerAddresses.map((address, addressIndex) => ({
      ...address,
      isDefault: addressIndex === index,
    }));
    this.customerForm.markAsDirty();
  }

  getAvailableStates(country: string): string[] {
    return this.countryStates[country] ?? this.countryStates['Other'];
  }

  onAddressCountryChange(): void {
    const states = this.getAvailableStates(this.addressDraft.country);

    if (!states.includes(this.addressDraft.state)) {
      this.addressDraft = {
        ...this.addressDraft,
        state: states[0] ?? 'Other',
        city: states[0] ?? 'Other',
        stateProvince: states[0] ?? 'Other',
      };
    }
  }

  saveCustomer(): void {
    if (!this.canEditCustomers) {
      this.formError = 'You can view customers but cannot perform this action.';
      return;
    }

    this.formError = '';

    if (this.customerForm.invalid) {
      this.customerForm.markAllAsTouched();
      this.cdr.detectChanges();
      return;
    }

    if (!this.currentUser) {
      this.formError = 'Please sign in again before saving this customer.';
      this.cdr.detectChanges();
      return;
    }

    this.isSaving = true;
    this.cdr.detectChanges();

    const formValue = this.customerForm.getRawValue();
    const existingCustomer =
      this.isEditMode && this.editingCustomerId !== null
        ? this.customers.find((customer) => customer.id === this.editingCustomerId)
        : null;
    const companyName = formValue.companyName.trim();
    const customerPayload: CustomerPayload = {
      ...formValue,
      company: companyName || formValue.name,
      companyName,
      labels: [...this.customerLabels],
      addresses: this.customerAddresses.map((address) => ({ ...address })),
      createdByUserId: existingCustomer?.createdByUserId ?? this.currentUser.id,
    };

    const request =
      this.isEditMode && this.editingCustomerId !== null
        ? this.customerService.updateCustomer(this.editingCustomerId, customerPayload)
        : this.customerService.addCustomer(customerPayload);

    request.subscribe({
      next: () => {
        this.showAddForm = false;
        this.isSaving = false;
        this.isEditMode = false;
        this.editingCustomerId = null;
        this.formError = '';
        this.resetFormState();
        this.cdr.detectChanges();
        this.loadCustomers();
      },
      error: (error) => {
        this.handleSaveError(error, 'Something went wrong while saving the customer.');
      },
    });
  }

  deleteCustomer(customer: Customer): void {
    if (!this.canEditCustomers) {
      return;
    }

    const confirmed = window.confirm(`Are you sure you want to delete ${this.getCustomerFullName(customer)}?`);

    if (!confirmed) {
      return;
    }

    this.deletingCustomerId = customer.id;
    this.cdr.detectChanges();

    this.customerService.deleteCustomer(customer.id).subscribe({
      next: () => {
        if (this.editingCustomerId === customer.id) {
          this.showAddForm = false;
          this.isEditMode = false;
          this.editingCustomerId = null;
          this.resetFormState();
        }

        this.deletingCustomerId = null;
        this.cdr.detectChanges();
        this.loadCustomers();
      },
      error: (error) => {
        this.deletingCustomerId = null;
        this.formError = getApiErrorMessage(error, 'Could not delete this customer.');
        this.cdr.detectChanges();
      },
    });
  }

  exportCustomers(): void {
    this.exportService.exportRows('customers', this.filteredCustomers, [
      { label: 'Name', value: (customer) => customer.name },
      { label: 'Surname', value: (customer) => customer.surname ?? '' },
      { label: 'Full name', value: (customer) => this.getCustomerFullName(customer) },
      { label: 'Customer type', value: (customer) => this.getCustomerType(customer) },
      { label: 'Status', value: (customer) => customer.status },
      { label: 'Email', value: (customer) => customer.email },
      { label: 'Phone', value: (customer) => customer.phone },
      { label: 'State', value: (customer) => {
        const address = this.getDefaultAddress(customer);
        return address ? this.getAddressState(address) : '';
      } },
      { label: 'Country', value: (customer) => this.getDefaultAddress(customer)?.country ?? '' },
      { label: 'Address', value: (customer) => this.getAddressSummary(this.getDefaultAddress(customer)) },
      { label: 'Labels', value: (customer) => (customer.labels ?? []).join('; ') },
      { label: 'Orders', value: (customer) => this.getCustomerOrders(customer).length },
      {
        label: 'Payment summary',
        value: (customer) =>
          this.getPaymentSummary(customer)
            .map(
              (bucket) =>
                `${bucket.currency} total ${bucket.total}, paid ${bucket.paid}, remaining ${bucket.remaining}`,
            )
            .join(' | '),
      },
    ]);
  }

  private resetFormState(): void {
    this.isEditMode = false;
    this.editingCustomerId = null;
    this.customerLabels = [];
    this.customerAddresses = [];
    this.addressDraft = this.getEmptyAddress();
    this.customerForm.reset({
      name: '',
      surname: '',
      customerType: 'Company',
      companyName: '',
      taxNumber: '',
      email: '',
      phone: '',
      secondaryPhone: '',
      website: '',
      notes: '',
      defaultPaymentTerms: '',
      status: 'Active',
    });
  }

  private getEmptyAddress(): CustomerAddress {
    return {
      title: '',
      address: '',
      state: 'Istanbul',
      country: 'Turkey',
      phone: '',
      addressLine: '',
      city: 'Istanbul',
      stateProvince: 'Istanbul',
      contactPhone: '',
      isDefault: false,
    };
  }

  private handleSaveError(error: any, fallbackMessage: string): void {
    this.isSaving = false;
    this.formError = getApiErrorMessage(error, fallbackMessage);
    this.cdr.detectChanges();
  }

  private handleLoadError(error: any, fallbackMessage: string): void {
    this.loadError = getApiErrorMessage(error, fallbackMessage);
    this.isLoading = false;
    this.cdr.detectChanges();
  }
}
