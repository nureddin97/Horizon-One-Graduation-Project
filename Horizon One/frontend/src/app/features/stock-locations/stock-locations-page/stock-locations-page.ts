import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, Optional } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { StockLocationService } from '../../../core/services/stock-location.service';
import { CompanyService } from '../../../core/services/company.service';
import { StockLocation, StockLocationPayload } from '../../../shared/interfaces/stock-location.interface';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';
import { LocationLabelSetting, User } from '../../../shared/interfaces/user.interface';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { UserService } from '../../../core/services/user.service';
import { formatDisplayDateTime } from '../../../shared/utils/display-format.util';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-stock-locations-page',
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './stock-locations-page.html',
  styleUrl: './stock-locations-page.scss',
})
export class StockLocationsPage implements OnInit {
  locations: StockLocation[] = [];
  locationLabels: LocationLabelSetting[] = [];
  users: User[] = [];
  searchTerm = '';
  selectedLabel = 'All';
  selectedLocationLabels: string[] = [];
  expandedLocationId: number | null = null;
  focusedLocationId: number | null = null;
  locationForm!: FormGroup;
  showForm = false;
  editingLocationId: number | null = null;
  isLoading = true;
  isSaving = false;
  loadError = '';
  formError = '';
  successMessage = '';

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

  constructor(
    private stockLocationService: StockLocationService,
    private companyService: CompanyService,
    private authService: AuthService,
    private userService: UserService,
    @Optional() private route: ActivatedRoute | null,
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
  ) {
    this.locationForm = this.fb.group({
      name: ['', [Validators.required]],
      code: [''],
      country: ['Turkey'],
      state: ['Istanbul'],
      address: [''],
      phone: [''],
      notes: [''],
      isDefault: [false],
      status: ['Active'],
    });
  }

  ngOnInit(): void {
    this.route?.queryParamMap.subscribe((params) => {
      const search = params.get('search');
      const selectedId = Number(params.get('selectedId') ?? params.get('focus'));
      const fromGlobalSearch = params.get('fromGlobalSearch') === 'true';

      if (search !== null && !fromGlobalSearch) {
        this.searchTerm = search;
      }

      if (Number.isInteger(selectedId) && selectedId > 0) {
        this.focusGlobalLocation(selectedId);
      }
    });
    this.loadLocations();
  }

  loadLocations(): void {
    this.isLoading = true;
    this.loadError = '';

    forkJoin({
      locations: this.stockLocationService.getLocations(),
      labels: this.companyService.getLocationLabels(),
      users: this.userService.getUserLookup(),
    }).subscribe({
      next: ({ locations, labels, users }) => {
        this.locations = [...locations];
        this.locationLabels = [...labels];
        this.users = [...users];
        this.isLoading = false;
        this.scrollToFocusedLocation();
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.loadError = getApiErrorMessage(error, 'Failed to load stock locations.');
        this.isLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  get canEditStockLocations(): boolean {
    return this.authService.canEditModule('stockLocations');
  }

  openAddForm(): void {
    if (!this.canEditStockLocations) {
      return;
    }

    this.showForm = true;
    this.editingLocationId = null;
    this.successMessage = '';
    this.formError = '';
    this.locationForm.reset({
      name: '',
      code: '',
      country: 'Turkey',
      state: 'Istanbul',
      address: '',
      phone: '',
      notes: '',
      isDefault: false,
      status: 'Active',
    });
    this.selectedLocationLabels = [];
  }

  startEdit(location: StockLocation): void {
    if (!this.canEditStockLocations) {
      return;
    }

    this.showForm = true;
    this.editingLocationId = location.id;
    this.successMessage = '';
    this.formError = '';
    this.locationForm.reset({
      name: location.name,
      code: location.code ?? '',
      country: location.country ?? 'Turkey',
      state: this.getLocationState(location),
      address: location.address ?? '',
      phone: location.phone ?? '',
      notes: location.notes ?? '',
      isDefault: location.isDefault,
      status: location.status,
    });
    this.selectedLocationLabels = [...(location.labels ?? [])];
  }

  cancelForm(): void {
    this.showForm = false;
    this.editingLocationId = null;
    this.formError = '';
    this.selectedLocationLabels = [];
  }

  saveLocation(): void {
    if (!this.canEditStockLocations) {
      this.formError = 'You can view this module but cannot perform this action.';
      return;
    }

    if (this.locationForm.invalid) {
      this.locationForm.markAllAsTouched();
      return;
    }

    const formValue = this.locationForm.getRawValue();
    const payload: StockLocationPayload = {
      name: String(formValue.name ?? '').trim(),
      code: String(formValue.code ?? '').trim(),
      country: String(formValue.country ?? '').trim(),
      state: String(formValue.state ?? '').trim(),
      address: String(formValue.address ?? '').trim(),
      phone: String(formValue.phone ?? '').trim(),
      notes: String(formValue.notes ?? '').trim(),
      isDefault: !!formValue.isDefault,
      status: formValue.status,
      labels: [...this.selectedLocationLabels],
    };

    this.isSaving = true;
    this.formError = '';

    const request$ =
      this.editingLocationId == null
        ? this.stockLocationService.createLocation(payload)
        : this.stockLocationService.updateLocation(this.editingLocationId, payload);

    request$.subscribe({
      next: () => {
        this.successMessage =
          this.editingLocationId == null
            ? 'Stock location created.'
            : 'Stock location updated.';
        this.isSaving = false;
        this.showForm = false;
        this.editingLocationId = null;
        this.loadLocations();
      },
      error: (error) => {
        this.formError = getApiErrorMessage(error, 'Could not save this stock location.');
        this.isSaving = false;
        this.cdr.detectChanges();
      },
    });
  }

  deactivateLocation(location: StockLocation): void {
    if (!this.canEditStockLocations) {
      this.formError = 'You can view this module but cannot perform this action.';
      return;
    }

    if (!window.confirm(`Deactivate ${location.name}?`)) {
      return;
    }

    this.stockLocationService.deactivateLocation(location.id).subscribe({
      next: () => {
        this.successMessage = 'Stock location deactivated.';
        this.loadLocations();
      },
      error: (error) => {
        this.formError = getApiErrorMessage(error, 'Could not deactivate this stock location.');
        this.cdr.detectChanges();
      },
    });
  }

  get availableLabels(): string[] {
    return Array.from(
      new Set([
        ...this.locationLabels.map((label) => label.label),
        ...this.locations.flatMap((location) => location.labels ?? []),
      ]),
    ).sort((left, right) => left.localeCompare(right));
  }

  get filteredLocations(): StockLocation[] {
    const term = this.searchTerm.toLowerCase().trim();

    return this.locations.filter((location) => {
      const labels = (location.labels ?? []).join(' ').toLowerCase();
      const matchesSearch =
        !term ||
        location.name.toLowerCase().includes(term) ||
        (location.code ?? '').toLowerCase().includes(term) ||
        (location.country ?? '').toLowerCase().includes(term) ||
        this.getLocationState(location).toLowerCase().includes(term) ||
        (location.address ?? '').toLowerCase().includes(term) ||
        (location.phone ?? '').toLowerCase().includes(term) ||
        labels.includes(term);
      const matchesLabel =
        this.selectedLabel === 'All' ||
        (location.labels ?? []).includes(this.selectedLabel);

      return matchesSearch && matchesLabel;
    });
  }

  toggleLocationDetails(location: StockLocation): void {
    this.expandedLocationId =
      this.expandedLocationId === location.id ? null : location.id;
  }

  private focusGlobalLocation(locationId: number): void {
    this.focusedLocationId = locationId;
    this.expandedLocationId = locationId;
    this.scrollToFocusedLocation();
  }

  private scrollToFocusedLocation(): void {
    if (this.focusedLocationId === null) {
      return;
    }

    window.setTimeout(() => {
      document
        .getElementById(`stock-location-row-${this.focusedLocationId}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }

  getAssignedUsers(location: StockLocation): User[] {
    return this.users
      .filter((user) => (user.assignedLocationIds ?? []).includes(location.id))
      .sort((left, right) => left.name.localeCompare(right.name));
  }

  getAssignedUsersLabel(location: StockLocation): string {
    const users = this.getAssignedUsers(location);

    if (users.length === 0) {
      return '-';
    }

    return users.map((user) => `${user.name} (${user.role})`).join(', ');
  }

  getCreatedByLabel(location: StockLocation): string {
    if (!location.createdByUserId) {
      return '-';
    }

    return (
      this.users.find((user) => user.id === location.createdByUserId)?.name ??
      `User #${location.createdByUserId}`
    );
  }

  formatDateTime(value?: string | null): string {
    return value ? formatDisplayDateTime(value) : '-';
  }

  toggleLocationLabel(label: string): void {
    this.selectedLocationLabels = this.selectedLocationLabels.includes(label)
      ? this.selectedLocationLabels.filter((item) => item !== label)
      : [...this.selectedLocationLabels, label].slice(0, 12);
    this.locationForm.markAsDirty();
  }

  getLocationLabelColor(label: string): string {
    return this.locationLabels.find((item) => item.label === label)?.color ?? '#0f766e';
  }

  getAvailableStates(country: string): string[] {
    return this.countryStates[country] ?? this.countryStates['Other'];
  }

  onLocationCountryChange(): void {
    const country = this.locationForm.get('country')?.value ?? 'Other';
    const stateControl = this.locationForm.get('state');
    const states = this.getAvailableStates(country);
    const currentState = String(stateControl?.value ?? '');

    if (!states.includes(currentState)) {
      stateControl?.setValue(states[0] ?? 'Other');
    }
  }

  getLocationState(location: StockLocation): string {
    return location.state || '';
  }
}
