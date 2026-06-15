import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { concatMap, finalize, forkJoin, from, toArray } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { ItemService } from '../../../core/services/item.service';
import { StockLocationService } from '../../../core/services/stock-location.service';
import { Item } from '../../../shared/interfaces/item.interface';
import {
  StockLocation,
  StockTransfer,
  StockTransferPayload,
} from '../../../shared/interfaces/stock-location.interface';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';
import { formatDisplayDateTime } from '../../../shared/utils/display-format.util';
import { formatQuantityWithUnit } from '../../../shared/utils/quantity-format.util';
import {
  getQuantityInputMode,
  getQuantityStep,
  getQuantityUnitError,
  isValidQuantityForUnit,
  normalizeQuantityForUnit,
} from '../../../shared/utils/quantity-input.util';

interface TransferLine {
  itemId: number | null;
  quantity: number | null;
}

@Component({
  selector: 'app-stock-transfers-page',
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './stock-transfers-page.html',
  styleUrl: './stock-transfers-page.scss',
})
export class StockTransfersPage implements OnInit {
  items: Item[] = [];
  locations: StockLocation[] = [];
  transfers: StockTransfer[] = [];
  searchTerm = '';
  selectedLocationId: number | 'All' = 'All';
  transferForm!: FormGroup;
  transferLines: TransferLine[] = [{ itemId: null, quantity: 1 }];
  isLoading = true;
  isSaving = false;
  reversingTransferId: number | null = null;
  reversePanelTransfer: StockTransfer | null = null;
  reversalReason = '';
  reversalError = '';
  loadError = '';
  formError = '';
  successMessage = '';
  focusedTransferId: number | null = null;
  private pendingPrefill: Partial<StockTransferPayload> | null = null;

  constructor(
    private itemService: ItemService,
    private stockLocationService: StockLocationService,
    private authService: AuthService,
    private route: ActivatedRoute,
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
  ) {
    this.transferForm = this.fb.group({
      fromLocationId: [null, [Validators.required]],
      toLocationId: [null, [Validators.required]],
      reason: [''],
    });
  }

  ngOnInit(): void {
    const params = this.route.snapshot.queryParamMap;
    const search = params.get('search');
    const selectedId = Number(params.get('selectedId') ?? params.get('focus'));
    const fromGlobalSearch = params.get('fromGlobalSearch') === 'true';
    const itemId = Number(params.get('itemId'));
    const fromLocationId = Number(params.get('fromLocationId'));
    const toLocationId = Number(params.get('toLocationId'));
    const quantity = Number(params.get('quantity'));

    if (search !== null && !fromGlobalSearch) {
      this.searchTerm = search;
    }

    if (Number.isInteger(selectedId) && selectedId > 0) {
      this.focusedTransferId = selectedId;
    }

    if (itemId > 0 || fromLocationId > 0 || toLocationId > 0 || quantity > 0) {
      this.pendingPrefill = {
        itemId: itemId > 0 ? itemId : undefined,
        fromLocationId: fromLocationId > 0 ? fromLocationId : undefined,
        toLocationId: toLocationId > 0 ? toLocationId : undefined,
        quantity: quantity > 0 ? quantity : undefined,
        reason: 'Needed for order fulfillment',
      };
    }

    this.loadData();
  }

  loadData(): void {
    this.isLoading = true;
    this.loadError = '';

    forkJoin({
      items: this.itemService.getItemLookup(),
      locations: this.stockLocationService.getLocationLookup(),
      transfers: this.stockLocationService.getTransfers(),
    }).subscribe({
      next: ({ items, locations, transfers }) => {
        this.items = [...items];
        this.locations = locations.filter((location) => location.status === 'Active');
        this.transfers = [...transfers];
        this.applyPendingPrefill();
        this.isLoading = false;
        this.scrollToFocusedTransfer();
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.loadError = getApiErrorMessage(error, 'Failed to load stock transfers.');
        this.isLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  get filteredTransfers(): StockTransfer[] {
    const term = this.searchTerm.trim().toLowerCase();
    const locationId = Number(this.selectedLocationId);
    return this.transfers.filter((transfer) => {
      const matchesLocation =
        this.selectedLocationId === 'All' ||
        transfer.fromLocationId === locationId ||
        transfer.toLocationId === locationId;
      const matchesSearch =
        !term ||
        String(transfer.id).includes(term) ||
        (transfer.itemName ?? '').toLowerCase().includes(term) ||
        (transfer.fromLocationName ?? '').toLowerCase().includes(term) ||
        (transfer.toLocationName ?? '').toLowerCase().includes(term) ||
        (transfer.reason ?? '').toLowerCase().includes(term) ||
        (transfer.status ?? '').toLowerCase().includes(term);

      return matchesLocation && matchesSearch;
    });
  }

  private scrollToFocusedTransfer(): void {
    if (this.focusedTransferId === null) {
      return;
    }

    window.setTimeout(() => {
      document
        .getElementById(`stock-transfer-row-${this.focusedTransferId}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }

  private applyPendingPrefill(): void {
    if (!this.pendingPrefill || !this.canEditStockTransfers) {
      return;
    }

    const itemExists = this.pendingPrefill.itemId
      ? this.items.some((item) => item.id === this.pendingPrefill?.itemId)
      : false;
    const fromLocationExists = this.pendingPrefill.fromLocationId
      ? this.locations.some((location) => location.id === this.pendingPrefill?.fromLocationId)
      : false;
    const toLocationExists = this.pendingPrefill.toLocationId
      ? this.locations.some((location) => location.id === this.pendingPrefill?.toLocationId)
      : false;

    this.transferForm.patchValue({
      fromLocationId: fromLocationExists ? this.pendingPrefill.fromLocationId : null,
      toLocationId: toLocationExists ? this.pendingPrefill.toLocationId : null,
      reason: this.pendingPrefill.reason ?? '',
    });
    if (itemExists || this.pendingPrefill.quantity) {
      this.transferLines = [
        {
          itemId: itemExists ? this.pendingPrefill.itemId ?? null : null,
          quantity: this.pendingPrefill.quantity ?? 1,
        },
      ];
    }
    this.transferForm.markAsDirty();
    this.pendingPrefill = null;
  }

  get selectedSourceLocationId(): number | null {
    return Number(this.transferForm.get('fromLocationId')?.value) || null;
  }

  get selectedDestinationLocationId(): number | null {
    return Number(this.transferForm.get('toLocationId')?.value) || null;
  }

  getLineItem(line: TransferLine): Item | undefined {
    const itemId = Number(line.itemId);
    return this.items.find((item) => item.id === itemId);
  }

  getAvailableAtSource(line: TransferLine): number | null {
    const item = this.getLineItem(line);
    const sourceLocationId = this.selectedSourceLocationId;

    if (!item || sourceLocationId == null) {
      return null;
    }

    return (
      item.locationBalances?.find(
        (balance) => Number(balance.locationId) === Number(sourceLocationId),
      )?.quantity ?? 0
    );
  }

  addTransferLine(): void {
    this.transferLines = [...this.transferLines, { itemId: null, quantity: 1 }];
  }

  removeTransferLine(index: number): void {
    if (this.transferLines.length === 1) {
      this.transferLines = [{ itemId: null, quantity: 1 }];
      return;
    }

    this.transferLines = this.transferLines.filter((_, lineIndex) => lineIndex !== index);
  }

  getLocationName(locationId: number | null): string {
    if (locationId == null) {
      return '-';
    }

    return this.locations.find((location) => location.id === locationId)?.name ?? `Location #${locationId}`;
  }

  get hasValidTransferSummary(): boolean {
    return (
      this.selectedSourceLocationId != null &&
      this.selectedDestinationLocationId != null &&
      this.selectedSourceLocationId !== this.selectedDestinationLocationId &&
      this.transferLines.some((line) => Number(line.itemId) > 0 && Number(line.quantity) > 0)
    );
  }

  createTransfer(): void {
    if (!this.canEditStockTransfers) {
      return;
    }

    this.formError = '';
    this.successMessage = '';

    if (this.transferForm.invalid) {
      this.transferForm.markAllAsTouched();
      return;
    }

    const formValue = this.transferForm.getRawValue();

    if (Number(formValue.fromLocationId) === Number(formValue.toLocationId)) {
      this.formError = 'Choose two different stock locations.';
      return;
    }

    const seenItemIds = new Set<number>();
    const payloads: StockTransferPayload[] = [];

    for (const line of this.transferLines) {
      const item = this.getLineItem(line);
      const quantity = Number(line.quantity);

      if (!item) {
        this.formError = 'Choose an item for every transfer line.';
        return;
      }

      if (seenItemIds.has(item.id)) {
        this.formError = 'Merge duplicate item lines before transferring.';
        return;
      }

      if (!isValidQuantityForUnit(quantity, item.unit)) {
        this.formError = getQuantityUnitError(item.unit);
        return;
      }

      const normalizedQuantity = normalizeQuantityForUnit(quantity, item.unit);
      const availableAtSource = this.getAvailableAtSource(line);

      if (availableAtSource != null && normalizedQuantity > availableAtSource) {
        this.formError = `${item.name} exceeds available stock at the source location.`;
        return;
      }

      seenItemIds.add(item.id);
      payloads.push({
        itemId: item.id,
        fromLocationId: Number(formValue.fromLocationId),
        toLocationId: Number(formValue.toLocationId),
        quantity: normalizedQuantity,
        reason: String(formValue.reason ?? '').trim(),
      });
    }

    if (payloads.length === 0) {
      this.formError = 'Add at least one transfer line.';
      return;
    }

    this.isSaving = true;

    from(payloads).pipe(
      concatMap((payload) => this.stockLocationService.createTransfer(payload)),
      toArray(),
      finalize(() => {
        this.isSaving = false;
        this.cdr.detectChanges();
      }),
    ).subscribe({
      next: () => {
        this.successMessage =
          payloads.length === 1 ? 'Stock transferred.' : `${payloads.length} stock transfers created.`;
        this.transferForm.reset({
          fromLocationId: null,
          toLocationId: null,
          reason: '',
        });
        this.transferLines = [{ itemId: null, quantity: 1 }];
        this.loadData();
      },
      error: (error) => {
        this.formError = getApiErrorMessage(error, 'Could not transfer stock.');
      },
    });
  }

  canReverseTransfer(transfer: StockTransfer): boolean {
    return this.canEditStockTransfers && (transfer.status ?? 'Active') !== 'Reversed';
  }

  startReverseTransfer(transfer: StockTransfer): void {
    this.reversePanelTransfer = transfer;
    this.reversalReason = '';
    this.reversalError = '';
    this.cdr.detectChanges();
  }

  cancelReverseTransfer(): void {
    this.reversePanelTransfer = null;
    this.reversalReason = '';
    this.reversalError = '';
    this.cdr.detectChanges();
  }

  reverseTransfer(): void {
    if (!this.reversePanelTransfer) {
      return;
    }

    const reason = this.reversalReason.trim();

    if (reason.length < 3) {
      this.reversalError = 'Enter a reversal reason.';
      this.cdr.detectChanges();
      return;
    }

    const transfer = this.reversePanelTransfer;
    this.reversingTransferId = transfer.id;
    this.reversalError = '';

    this.stockLocationService.reverseTransfer(transfer.id, { reason }).subscribe({
      next: (response) => {
        this.successMessage = response.message;
        this.transfers = this.transfers.map((item) =>
          item.id === response.transfer.id ? response.transfer : item,
        );
        this.reversingTransferId = null;
        this.cancelReverseTransfer();
        this.loadData();
      },
      error: (error) => {
        this.reversalError = getApiErrorMessage(error, 'Could not reverse this transfer.');
        this.reversingTransferId = null;
        this.cdr.detectChanges();
      },
    });
  }

  formatQuantity(value: number | null | undefined, unit: string | null | undefined): string {
    return formatQuantityWithUnit(value, unit);
  }

  formatDateTime(value: string): string {
    return formatDisplayDateTime(value);
  }

  getTransferStatusLabel(transfer: StockTransfer): string {
    return transfer.status === 'Reversed' ? 'Reversed' : 'Active';
  }

  getQuantityStep(unit?: string | null): string {
    return getQuantityStep(unit);
  }

  getQuantityInputMode(unit?: string | null): 'numeric' | 'decimal' {
    return getQuantityInputMode(unit);
  }

  get canEditStockTransfers(): boolean {
    return this.authService.canEditModule('stockTransfers');
  }
}
