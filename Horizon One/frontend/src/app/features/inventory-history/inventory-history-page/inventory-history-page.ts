import { ChangeDetectorRef, Component, OnInit, Optional } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  InventoryMovement,
  InventoryMovementGroup,
  InventoryPeriodFilter,
} from '../../../shared/interfaces/inventory-movement.interface';
import {
  InventoryItemTypeFilter,
  InventoryMovementService,
} from '../../../core/services/inventory-movement.service';
import { StockLocationService } from '../../../core/services/stock-location.service';
import { ExportService } from '../../../core/services/export.service';
import { StockLocation } from '../../../shared/interfaces/stock-location.interface';
import { formatDisplayDateTime } from '../../../shared/utils/display-format.util';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';
import {
  formatQuantityWithUnit,
  formatSignedQuantityWithUnit,
} from '../../../shared/utils/quantity-format.util';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-inventory-history-page',
  imports: [CommonModule, FormsModule],
  templateUrl: './inventory-history-page.html',
  styleUrl: './inventory-history-page.scss',
})
export class InventoryHistoryPage implements OnInit {
  movements: InventoryMovement[] = [];
  locations: StockLocation[] = [];
  selectedItemType: InventoryItemTypeFilter = 'All';
  selectedMovementGroup: InventoryMovementGroup = 'All';
  selectedPeriod: InventoryPeriodFilter = '30';
  selectedLocationId: number | 'All' = 'All';
  searchTerm = '';
  focusedMovementId: number | null = null;
  isLoading = true;
  loadError = '';

  readonly itemTypeOptions: Array<{ value: InventoryItemTypeFilter; label: string }> = [
    { value: 'All', label: 'All' },
    { value: 'Product', label: 'Products' },
    { value: 'Material', label: 'Materials' },
  ];

  readonly movementGroupOptions: Array<{ value: InventoryMovementGroup; label: string }> = [
    { value: 'All', label: 'All' },
    { value: 'Manual', label: 'Manual changes' },
    { value: 'Order', label: 'Order changes' },
    { value: 'Production', label: 'Production changes' },
    { value: 'Purchasing', label: 'Purchase receiving' },
    { value: 'Returns', label: 'Customer returns' },
    { value: 'Transfers', label: 'Stock transfers' },
  ];

  readonly periodOptions: Array<{ value: InventoryPeriodFilter; label: string }> = [
    { value: 'all', label: 'All time' },
    { value: '7', label: 'Last 7 days' },
    { value: '30', label: 'Last 30 days' },
    { value: '180', label: 'Last 6 months' },
  ];

  constructor(
    private inventoryMovementService: InventoryMovementService,
    private stockLocationService: StockLocationService,
    private exportService: ExportService,
    @Optional() private route: ActivatedRoute | null,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    const params = this.route?.snapshot.queryParamMap;
    const search = params?.get('search');
    const selectedId = Number(params?.get('selectedId') ?? params?.get('focus'));
    const fromGlobalSearch = params?.get('fromGlobalSearch') === 'true';

    if (search != null && !fromGlobalSearch) {
      this.searchTerm = search;
      this.selectedPeriod = 'all';
    }

    if (Number.isInteger(selectedId) && selectedId > 0) {
      this.focusedMovementId = selectedId;
      this.selectedPeriod = 'all';
    }

    this.loadLocations();
    this.loadMovements();
  }

  loadLocations(): void {
    this.stockLocationService.getLocationLookup().subscribe({
      next: (locations) => {
        this.locations = [...locations];
        this.cdr.detectChanges();
      },
      error: () => {
        this.locations = [];
        this.cdr.detectChanges();
      },
    });
  }

  loadMovements(): void {
    this.isLoading = true;
    this.loadError = '';

    this.inventoryMovementService
      .getMovements({
        itemType: this.selectedItemType,
        movementGroup: this.selectedMovementGroup,
        since: this.getSinceDate(),
        search: this.searchTerm,
        limit: 150,
        locationId: this.selectedLocationId,
      })
      .subscribe({
        next: (movements) => {
          this.movements = [...movements];
          this.isLoading = false;
          this.scrollToFocusedMovement();
          this.cdr.detectChanges();
        },
        error: (error) => {
          this.loadError = getApiErrorMessage(error, 'Failed to load stock history.');
          this.isLoading = false;
          this.cdr.detectChanges();
        },
      });
  }

  private scrollToFocusedMovement(): void {
    if (this.focusedMovementId === null) {
      return;
    }

    window.setTimeout(() => {
      document
        .getElementById(`stock-history-row-${this.focusedMovementId}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }

  getQuantityClass(movement: InventoryMovement): string {
    return movement.quantityChange >= 0 ? 'positive' : 'negative';
  }

  formatQuantityChange(movement: InventoryMovement): string {
    return formatSignedQuantityWithUnit(
      movement.quantityChange,
      movement.itemUnit,
    );
  }

  formatQuantity(value: number | null | undefined, unit: string | null | undefined): string {
    return formatQuantityWithUnit(value, unit);
  }

  getRelatedLabel(movement: InventoryMovement): string {
    if (!movement.relatedEntityType || movement.relatedEntityId == null) {
      return '-';
    }

    if (movement.relatedEntityType === 'order') {
      return `Order #${movement.relatedEntityId}`;
    }

    if (movement.relatedEntityType === 'productionJob') {
      return `Production #${movement.relatedEntityId}`;
    }

    if (movement.relatedEntityType === 'purchaseOrder') {
      return `Purchase order #${movement.relatedEntityId}`;
    }

    if (movement.relatedEntityType === 'return') {
      return `Return #${movement.relatedEntityId}`;
    }

    if (movement.relatedEntityType === 'stockTransfer') {
      return `Stock transfer #${movement.relatedEntityId}`;
    }

    return `Item #${movement.relatedEntityId}`;
  }

  getMovementActionLabel(movement: InventoryMovement): string {
    return movement.isReversal ? `${movement.reason} - Reversal` : movement.reason;
  }

  getMovementLocationLabel(movement: InventoryMovement): string {
    return movement.locationName || '-';
  }

  getMovementDirectionLabel(movement: InventoryMovement): string {
    if (movement.fromLocationName || movement.toLocationName) {
      return `${movement.fromLocationName || '-'} -> ${movement.toLocationName || '-'}`;
    }

    return '';
  }

  private getSinceDate(): string | undefined {
    if (this.selectedPeriod === 'all') {
      return undefined;
    }

    const date = new Date();
    date.setDate(date.getDate() - Number(this.selectedPeriod));

    return date.toISOString();
  }

  exportMovements(): void {
    this.exportService.exportRows(
      'stock-history',
      this.movements,
      [
        {
          label: 'Item',
          value: (movement: InventoryMovement) => movement.itemName,
        },
        {
          label: 'Item type',
          value: (movement: InventoryMovement) => movement.itemType,
        },
        {
          label: 'Action',
          value: (movement: InventoryMovement) => this.getMovementActionLabel(movement),
        },
        {
          label: 'Quantity change',
          value: (movement: InventoryMovement) =>
            formatSignedQuantityWithUnit(
              movement.quantityChange,
              movement.itemUnit,
            ),
        },
        {
          label: 'Stock before',
          value: (movement: InventoryMovement) =>
            formatQuantityWithUnit(movement.stockBefore, movement.itemUnit),
        },
        {
          label: 'Stock after',
          value: (movement: InventoryMovement) =>
            formatQuantityWithUnit(movement.stockAfter, movement.itemUnit),
        },
        {
          label: 'Location',
          value: (movement: InventoryMovement) => this.getMovementLocationLabel(movement),
        },
        {
          label: 'Direction',
          value: (movement: InventoryMovement) => this.getMovementDirectionLabel(movement) || '-',
        },
        {
          label: 'When',
          value: (movement: InventoryMovement) => formatDisplayDateTime(movement.createdAt),
        },
        {
          label: 'By',
          value: (movement: InventoryMovement) => movement.actorName || '-',
        },
        {
          label: 'Related record',
          value: (movement: InventoryMovement) => this.getRelatedLabel(movement),
        },
        {
          label: 'Reversal reason',
          value: (movement: InventoryMovement) => movement.reversalReason || '-',
        },
      ],
    );
  }
}
