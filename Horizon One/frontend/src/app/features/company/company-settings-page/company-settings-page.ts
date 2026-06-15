import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, HostListener, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { CompanyService } from '../../../core/services/company.service';
import { ExchangeRateService } from '../../../core/services/exchange-rate.service';
import { AuthService } from '../../../core/services/auth.service';
import {
  Company,
  CustomerLabelSetting,
  LocationLabelSetting,
} from '../../../shared/interfaces/user.interface';
import {
  ExchangeRate,
  SUPPORTED_CURRENCIES,
  SupportedCurrency,
} from '../../../shared/interfaces/currency.interface';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';
import { UNSAVED_CHANGES_MESSAGE } from '../../../core/guards/unsaved-changes.guard';

@Component({
  selector: 'app-company-settings-page',
  imports: [CommonModule, FormsModule],
  templateUrl: './company-settings-page.html',
  styleUrl: './company-settings-page.scss',
})
export class CompanySettingsPage implements OnInit {
  company: Company | null = null;
  name = '';
  slug = '';
  baseCurrency: SupportedCurrency = 'TRY';
  readonly supportedCurrencies = SUPPORTED_CURRENCIES;
  exchangeRates: ExchangeRate[] = [];
  customerLabels: CustomerLabelSetting[] = [];
  locationLabels: LocationLabelSetting[] = [];
  labelForm = {
    label: '',
    color: '#1d4ed8',
  };
  locationLabelForm = {
    label: '',
    color: '#0f766e',
  };
  labelToDelete: CustomerLabelSetting | null = null;
  locationLabelToDelete: LocationLabelSetting | null = null;
  rateForm = {
    fromCurrency: 'USD' as SupportedCurrency,
    toCurrency: 'TRY' as SupportedCurrency,
    rate: 0,
    effectiveDate: new Date().toISOString().slice(0, 10),
    source: 'Manual',
  };
  pageError = '';
  pageMessage = '';
  isLoading = false;
  isSaving = false;
  isSavingRate = false;
  isSavingLabel = false;
  isDeletingLabel = false;
  isSavingLocationLabel = false;
  isDeletingLocationLabel = false;

  constructor(
    private companyService: CompanyService,
    private exchangeRateService: ExchangeRateService,
    private authService: AuthService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    void this.loadCompany();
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
    if (!this.company || this.isSaving) {
      return false;
    }

    return (
      this.name !== this.company.name ||
      this.slug !== this.company.slug ||
      this.baseCurrency !== (this.company.baseCurrency ?? 'TRY')
    );
  }

  async loadCompany(): Promise<void> {
    this.isLoading = true;
    this.pageError = '';
    this.cdr.detectChanges();

    try {
      this.company = await firstValueFrom(this.companyService.getCurrentCompany());
      this.name = this.company.name;
      this.slug = this.company.slug;
      this.baseCurrency = (this.company.baseCurrency ?? 'TRY') as SupportedCurrency;
      await Promise.all([
        this.loadExchangeRates(),
        this.loadCustomerLabels(),
        this.loadLocationLabels(),
      ]);
    } catch (error: any) {
      this.pageError = getApiErrorMessage(error, 'Company details could not be loaded.');
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }

  async saveCompany(): Promise<void> {
    if (this.isSaving || !this.canManageCompany) {
      return;
    }

    this.pageError = '';
    this.pageMessage = '';
    this.isSaving = true;
    this.cdr.detectChanges();

    try {
      this.company = await firstValueFrom(
        this.companyService.updateCurrentCompany({
          name: this.name.trim(),
          slug: this.slug.trim(),
          baseCurrency: this.baseCurrency,
        }),
      );
      this.name = this.company.name;
      this.slug = this.company.slug;
      this.baseCurrency = (this.company.baseCurrency ?? 'TRY') as SupportedCurrency;
      this.updateStoredCompany(this.company);
      this.pageMessage = 'Company settings saved.';
    } catch (error: any) {
      this.pageError = getApiErrorMessage(error, 'Company settings could not be saved.');
    } finally {
      this.isSaving = false;
      this.cdr.detectChanges();
    }
  }

  async loadExchangeRates(): Promise<void> {
    if (!this.canManageExchangeRates) {
      this.exchangeRates = [];
      return;
    }

    this.exchangeRates = await firstValueFrom(
      this.exchangeRateService.getExchangeRates(),
    );
  }

  async loadCustomerLabels(): Promise<void> {
    if (!this.canReadCustomerLabels) {
      this.customerLabels = [];
      return;
    }

    this.customerLabels = await firstValueFrom(this.companyService.getCustomerLabels());
  }

  async loadLocationLabels(): Promise<void> {
    if (!this.canReadLocationLabels) {
      this.locationLabels = [];
      return;
    }

    this.locationLabels = await firstValueFrom(this.companyService.getLocationLabels());
  }

  async saveCustomerLabel(): Promise<void> {
    if (this.isSavingLabel || !this.canManageCustomerLabels) {
      return;
    }

    const label = this.labelForm.label.trim();

    if (!label) {
      this.pageError = 'Customer label is required.';
      return;
    }

    this.pageError = '';
    this.pageMessage = '';
    this.isSavingLabel = true;
    this.cdr.detectChanges();

    try {
      this.customerLabels = await firstValueFrom(
        this.companyService.addCustomerLabel({
          label,
          color: this.labelForm.color,
        }),
      );
      this.labelForm = { label: '', color: '#1d4ed8' };
      this.pageMessage = 'Customer label saved.';
    } catch (error: any) {
      this.pageError = getApiErrorMessage(error, 'Customer label could not be saved.');
    } finally {
      this.isSavingLabel = false;
      this.cdr.detectChanges();
    }
  }

  requestDeleteCustomerLabel(label: CustomerLabelSetting): void {
    if (!this.canManageCustomerLabels) {
      return;
    }

    if ((label.usageCount ?? 0) > 0) {
      this.labelToDelete = label;
      this.pageError = '';
      this.pageMessage = '';
      this.cdr.detectChanges();
      return;
    }

    void this.deleteCustomerLabel(label, false);
  }

  closeDeleteLabelModal(): void {
    if (this.isDeletingLabel) {
      return;
    }

    this.labelToDelete = null;
    this.cdr.detectChanges();
  }

  async confirmDeleteCustomerLabel(): Promise<void> {
    if (!this.labelToDelete) {
      return;
    }

    await this.deleteCustomerLabel(this.labelToDelete, true);
  }

  private async deleteCustomerLabel(
    label: CustomerLabelSetting,
    removeFromCustomers: boolean,
  ): Promise<void> {
    this.pageError = '';
    this.pageMessage = '';
    this.isDeletingLabel = true;
    this.cdr.detectChanges();

    try {
      this.customerLabels = await firstValueFrom(
        this.companyService.deleteCustomerLabel(label.label, removeFromCustomers),
      );
      this.pageMessage =
        removeFromCustomers && (label.usageCount ?? 0) > 0
          ? 'Customer label removed from customers and deleted.'
          : 'Customer label deleted.';
      this.labelToDelete = null;
    } catch (error: any) {
      this.pageError = getApiErrorMessage(error, 'Customer label could not be deleted.');
    } finally {
      this.isDeletingLabel = false;
      this.cdr.detectChanges();
    }
  }

  async saveLocationLabel(): Promise<void> {
    if (this.isSavingLocationLabel || !this.canManageLocationLabels) {
      return;
    }

    const label = this.locationLabelForm.label.trim();

    if (!label) {
      this.pageError = 'Location label is required.';
      return;
    }

    this.pageError = '';
    this.pageMessage = '';
    this.isSavingLocationLabel = true;
    this.cdr.detectChanges();

    try {
      this.locationLabels = await firstValueFrom(
        this.companyService.addLocationLabel({
          label,
          color: this.locationLabelForm.color,
        }),
      );
      this.locationLabelForm = { label: '', color: '#0f766e' };
      this.pageMessage = 'Location label saved.';
    } catch (error: any) {
      this.pageError = getApiErrorMessage(error, 'Location label could not be saved.');
    } finally {
      this.isSavingLocationLabel = false;
      this.cdr.detectChanges();
    }
  }

  requestDeleteLocationLabel(label: LocationLabelSetting): void {
    if (!this.canManageLocationLabels) {
      return;
    }

    if ((label.usageCount ?? 0) > 0) {
      this.locationLabelToDelete = label;
      this.pageError = '';
      this.pageMessage = '';
      this.cdr.detectChanges();
      return;
    }

    void this.deleteLocationLabel(label, false);
  }

  closeDeleteLocationLabelModal(): void {
    if (this.isDeletingLocationLabel) {
      return;
    }

    this.locationLabelToDelete = null;
    this.cdr.detectChanges();
  }

  async confirmDeleteLocationLabel(): Promise<void> {
    if (!this.locationLabelToDelete) {
      return;
    }

    await this.deleteLocationLabel(this.locationLabelToDelete, true);
  }

  private async deleteLocationLabel(
    label: LocationLabelSetting,
    removeFromLocations: boolean,
  ): Promise<void> {
    this.pageError = '';
    this.pageMessage = '';
    this.isDeletingLocationLabel = true;
    this.cdr.detectChanges();

    try {
      this.locationLabels = await firstValueFrom(
        this.companyService.deleteLocationLabel(label.label, removeFromLocations),
      );
      this.pageMessage =
        removeFromLocations && (label.usageCount ?? 0) > 0
          ? 'Location label removed from locations and deleted.'
          : 'Location label deleted.';
      this.locationLabelToDelete = null;
    } catch (error: any) {
      this.pageError = getApiErrorMessage(error, 'Location label could not be deleted.');
    } finally {
      this.isDeletingLocationLabel = false;
      this.cdr.detectChanges();
    }
  }

  async saveExchangeRate(): Promise<void> {
    if (this.isSavingRate || !this.canManageExchangeRates) {
      return;
    }

    this.pageError = '';
    this.pageMessage = '';
    this.isSavingRate = true;
    this.cdr.detectChanges();

    try {
      await firstValueFrom(
        this.exchangeRateService.addExchangeRate({
          ...this.rateForm,
          rate: Number(this.rateForm.rate),
        }),
      );
      this.pageMessage = 'Exchange rate saved.';
      await this.loadExchangeRates();
    } catch (error: any) {
      this.pageError = getApiErrorMessage(error, 'Exchange rate could not be saved.');
    } finally {
      this.isSavingRate = false;
      this.cdr.detectChanges();
    }
  }

  async deleteExchangeRate(rate: ExchangeRate): Promise<void> {
    if (!this.canManageExchangeRates) {
      return;
    }

    if (!confirm(`Delete ${rate.fromCurrency} to ${rate.toCurrency} rate?`)) {
      return;
    }

    try {
      await firstValueFrom(this.exchangeRateService.deleteExchangeRate(rate.id));
      this.pageMessage = 'Exchange rate deleted.';
      await this.loadExchangeRates();
    } catch (error: any) {
      this.pageError = getApiErrorMessage(error, 'Exchange rate could not be deleted.');
    } finally {
      this.cdr.detectChanges();
    }
  }

  private updateStoredCompany(company: Company): void {
    const storedUser = localStorage.getItem('horizonOneCurrentUser');

    if (!storedUser) {
      return;
    }

    try {
      const user = JSON.parse(storedUser);
      localStorage.setItem('horizonOneCurrentUser', JSON.stringify({ ...user, company }));
    } catch {
      // Keep the saved company intact even if an old browser value cannot be parsed.
    }
  }

  get canManageCompany(): boolean {
    return this.authService.getCurrentUser()?.role === 'Admin';
  }

  get canManageExchangeRates(): boolean {
    const role = this.authService.getCurrentUser()?.role;
    return role === 'Admin' || role === 'Manager';
  }

  get canReadCustomerLabels(): boolean {
    const role = this.authService.getCurrentUser()?.role;
    return role === 'Admin' || role === 'Manager';
  }

  get canManageCustomerLabels(): boolean {
    return this.authService.getCurrentUser()?.role === 'Admin';
  }

  get canReadLocationLabels(): boolean {
    const role = this.authService.getCurrentUser()?.role;
    return role === 'Admin' || role === 'Manager';
  }

  get canManageLocationLabels(): boolean {
    return this.authService.getCurrentUser()?.role === 'Admin';
  }

  get isWorkspaceBlocked(): boolean {
    return !!this.company && !['Active', 'Trial'].includes(this.company.status);
  }

  get isSubscriptionBlocked(): boolean {
    return (
      !!this.company &&
      !['Active', 'Trial'].includes(this.company.subscriptionStatus)
    );
  }

  get workspaceStatusMessage(): string {
    if (this.isWorkspaceBlocked || this.isSubscriptionBlocked) {
      return 'This workspace is paused. An admin can review the status here.';
    }

    return 'This workspace can use Horizon One normally.';
  }
}
