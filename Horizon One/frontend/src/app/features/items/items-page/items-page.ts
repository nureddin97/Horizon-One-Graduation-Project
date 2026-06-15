import { ChangeDetectorRef, Component, HostListener, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { EMPTY, forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  Item,
  ITEM_UNIT_OPTIONS,
  ItemPayload,
  ItemType,
  ItemUnit,
  PriceHistoryEntry,
} from '../../../shared/interfaces/item.interface';
import { ItemService } from '../../../core/services/item.service';
import { SupplierService } from '../../../core/services/supplier.service';
import { SupplierMaterialLinkService } from '../../../core/services/supplier-material-link.service';
import { AttachmentService } from '../../../core/services/attachment.service';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';
import {
  MaterialRequirement,
  MaterialRequirementPayload,
} from '../../../shared/interfaces/material-requirement.interface';
import { MaterialRequirementService } from '../../../core/services/material-requirement.service';
import { AuthService } from '../../../core/services/auth.service';
import { User } from '../../../shared/interfaces/user.interface';
import { InventoryMovementService } from '../../../core/services/inventory-movement.service';
import { StockLocationService } from '../../../core/services/stock-location.service';
import {
  InventoryMovement,
  StockAdjustmentPayload,
} from '../../../shared/interfaces/inventory-movement.interface';
import { ExportService } from '../../../core/services/export.service';
import {
  formatDisplayCurrencyMoney,
  normalizeDisplayCurrency,
} from '../../../shared/utils/display-format.util';
import {
  formatQuantityWithUnit,
  formatSignedQuantityWithUnit,
} from '../../../shared/utils/quantity-format.util';
import { Supplier } from '../../../shared/interfaces/supplier.interface';
import { StockLocation } from '../../../shared/interfaces/stock-location.interface';
import {
  SupplierMaterialLink,
  SupplierMaterialLinkPayload,
  SupplierMaterialLinkUpdatePayload,
} from '../../../shared/interfaces/supplier-material-link.interface';
import { CollaborationPanel } from '../../../shared/components/collaboration-panel/collaboration-panel';
import { UNSAVED_CHANGES_MESSAGE } from '../../../core/guards/unsaved-changes.guard';
import {
  getQuantityInputMode,
  getQuantityStep,
  getQuantityUnitError,
  isValidQuantityForUnit,
  normalizeQuantityForUnit,
} from '../../../shared/utils/quantity-input.util';
import {
  SUPPORTED_CURRENCIES,
  SupportedCurrency,
} from '../../../shared/interfaces/currency.interface';

@Component({
  selector: 'app-items-page',
  imports: [CommonModule, FormsModule, ReactiveFormsModule, CollaborationPanel],
  templateUrl: './items-page.html',
  styleUrl: './items-page.scss',
})
export class ItemsPage implements OnInit {
  readonly itemUnits = ITEM_UNIT_OPTIONS;
  readonly supportedCurrencies = SUPPORTED_CURRENCIES;
  searchTerm = '';
  selectedItemTab: ItemType = 'Product';
  selectedStockState: 'All' | 'In Stock' | 'Low Stock' | 'Out of Stock' = 'All';
  focusedItemId: number | null = null;
  focusNotice = '';
  items: Item[] = [];
  suppliers: Supplier[] = [];
  stockLocations: StockLocation[] = [];
  showAddForm = false;
  formError = '';
  actionError = '';
  imageUploadError = '';
  isUploadingItemImage = false;
  selectedItemImageFile: File | null = null;
  isSaving = false;
  isEditMode = false;
  editingItemId: number | null = null;
  deletingItemId: number | null = null;
  expandedRequirementsProductId: number | null = null;
  expandedStockItemId: number | null = null;
  expandedPriceHistoryItemId: number | null = null;
  expandedMaterialSupplierItemId: number | null = null;
  requirementsByProductId = new Map<number, MaterialRequirement[]>();
  stockHistoryByItemId = new Map<number, InventoryMovement[]>();
  priceHistoryByItemId = new Map<number, PriceHistoryEntry[]>();
  supplierLinksByMaterialId = new Map<number, SupplierMaterialLink[]>();
  loadingRequirementProductIds = new Set<number>();
  loadingStockHistoryItemIds = new Set<number>();
  loadingPriceHistoryItemIds = new Set<number>();
  requirementErrors = new Map<number, string>();
  stockHistoryErrors = new Map<number, string>();
  priceHistoryErrors = new Map<number, string>();
  supplierLinkErrors = new Map<number, string>();
  itemImagePreviewUrls = new Map<number, string>();
  failedImageAttachmentIds = new Set<number>();
  editingRequirementId: number | null = null;
  editingSupplierLinkId: number | null = null;
  isSavingRequirement = false;
  isSavingSupplierLink = false;
  isSavingAdjustment = false;
  deletingRequirementId: number | null = null;
  deletingSupplierLinkId: number | null = null;
  adjustmentSuccessMessage = '';
  currentUser: User | null = null;

  itemForm!: FormGroup;
  requirementForm!: FormGroup;
  adjustmentForm!: FormGroup;
  supplierLinkForm!: FormGroup;

  isLoading = true;
  loadError = '';

  constructor(
    private itemService: ItemService,
    private supplierService: SupplierService,
    private supplierMaterialLinkService: SupplierMaterialLinkService,
    private attachmentService: AttachmentService,
    private materialRequirementService: MaterialRequirementService,
    private inventoryMovementService: InventoryMovementService,
    private stockLocationService: StockLocationService,
    private authService: AuthService,
    private route: ActivatedRoute,
    private exportService: ExportService,
    private cdr: ChangeDetectorRef,
    private fb: FormBuilder,
  ) {
    this.itemForm = this.fb.group({
      name: ['', [Validators.required]],
      description: [''],
      itemType: ['Product', [Validators.required]],
      sku: ['', [Validators.required]],
      category: ['', [Validators.required]],
      unit: ['pcs', [Validators.required]],
      price: [0, [Validators.required, Validators.min(0)]],
      priceCurrency: [this.companyBaseCurrency, [Validators.required]],
      priceChangeReason: [''],
      stock: [null, [Validators.required, Validators.min(0)]],
      minimumStockLevel: [5, [Validators.min(0)]],
    });

    this.requirementForm = this.fb.group({
      materialItemId: [null, [Validators.required]],
      quantityPerUnit: [null, [Validators.required, Validators.min(0.000001)]],
    });

    this.adjustmentForm = this.fb.group({
      direction: ['increase', [Validators.required]],
      locationId: [null],
      quantity: [null, [Validators.required, Validators.min(0.000001)]],
      reason: ['', [Validators.required]],
    });

    this.supplierLinkForm = this.fb.group({
      supplierId: [null, [Validators.required]],
      supplierItemCode: [''],
      supplierItemName: [''],
      preferredSupplier: [false],
      defaultUnitPrice: [null, [Validators.min(0)]],
      defaultUnitPriceCurrency: [this.companyBaseCurrency],
      minimumOrderQuantity: [null, [Validators.min(0.000001)]],
      leadTimeDays: [null, [Validators.min(0)]],
      notes: [''],
    });
  }

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();
    this.route.queryParamMap.subscribe((params) => {
      const focusId = Number(params.get('focus'));
      this.focusedItemId = Number.isInteger(focusId) && focusId > 0 ? focusId : null;

      if (this.focusedItemId !== null) {
        this.searchTerm = '';
        this.selectedStockState = 'All';
        this.focusNotice = '';
      }

      this.cdr.detectChanges();
    });
    this.loadItems();

    this.itemForm.get('itemType')?.valueChanges.subscribe(() => {
      this.cdr.detectChanges();
    });
  }

  get isMaterialFormItem(): boolean {
    return this.itemForm.get('itemType')?.value === 'Material';
  }

  get materialItems(): Item[] {
    return this.items
      .filter((item) => item.itemType === 'Material')
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  get canAdjustStock(): boolean {
    return ['Admin', 'Manager'].includes(this.currentUser?.role ?? '');
  }

  get canManageItems(): boolean {
    return ['Admin', 'Manager'].includes(this.currentUser?.role ?? '');
  }

  loadItems(): void {
    this.isLoading = true;
    this.loadError = '';

    forkJoin({
      items: this.itemService.getItems(),
      suppliers: this.canManageItems
        ? this.supplierService.getSuppliers('', 'Active')
        : of([] as Supplier[]),
      stockLocations: this.stockLocationService.getLocationLookup(),
    }).subscribe({
      next: ({ items, suppliers, stockLocations }) => {
        this.items = [...items];
        this.suppliers = [...suppliers];
        this.stockLocations = stockLocations.filter((location) => location.status === 'Active');
        this.supplierLinksByMaterialId = new Map(
          items
            .filter((item) => item.itemType === 'Material')
            .map((item) => [item.id, [...(item.supplierLinks ?? [])]]),
        );
        this.loadItemImagePreviews();
        this.updateFocusedItemState();
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.handleLoadError(error, 'Failed to load items page.');
      },
    });
  }

  get filteredItems(): Item[] {
    const term = this.searchTerm.toLowerCase().trim();

    return this.items.filter((item) => {
      const matchesType = item.itemType === this.selectedItemTab;
      const matchesSearch =
        !term ||
        item.name.toLowerCase().includes(term) ||
        item.sku.toLowerCase().includes(term) ||
        item.category.toLowerCase().includes(term) ||
        item.stockStatus.toLowerCase().includes(term);
      const matchesStockState = this.matchesSelectedStockState(item);

      return matchesType && matchesSearch && matchesStockState;
    });
  }

  switchItemTab(itemType: ItemType): void {
    this.selectedItemTab = itemType;
    this.collapseExpandedRows();
    this.cdr.detectChanges();
  }

  getTabItems(itemType: ItemType): Item[] {
    return this.items.filter((item) => item.itemType === itemType);
  }

  getCurrentTabLabel(): string {
    return this.selectedItemTab === 'Product' ? 'Products' : 'Materials';
  }

  private matchesSelectedStockState(item: Item): boolean {
    if (this.selectedStockState === 'All') {
      return true;
    }

    if (this.selectedStockState === 'In Stock') {
      return Number(item.stock) > 0;
    }

    if (this.selectedStockState === 'Out of Stock') {
      return Number(item.stock) <= 0 || item.stockStatus === 'Out of Stock';
    }

    return item.stockStatus === 'Low Stock';
  }

  exportItems(): void {
    this.exportService.exportRows(
      'items',
      this.filteredItems,
      [
        {
          label: 'Name',
          value: (item: Item) => item.name,
        },
        {
          label: 'Type',
          value: (item: Item) => item.itemType,
        },
        {
          label: 'SKU',
          value: (item: Item) => item.sku,
        },
        {
          label: 'Category',
          value: (item: Item) => item.category,
        },
      {
          label: 'Current price',
          value: (item: Item) =>
            this.formatMoney(item.price, item.priceCurrency),
        },
        {
          label: 'Unit',
          value: (item: Item) => item.unit,
        },
        {
          label: 'Stock',
          value: (item: Item) => this.formatQuantity(item.stock, item.unit),
        },
        {
          label: 'Minimum stock level',
          value: (item: Item) => this.formatQuantity(item.minimumStockLevel, item.unit),
        },
        {
          label: 'Stock state',
          value: (item: Item) => item.stockStatus,
        },
      ],
    );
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
      !this.isUploadingItemImage &&
      (this.itemForm.dirty || this.selectedItemImageFile !== null)
    );
  }

  exportPriceHistory(): void {
    const items = this.filteredItems;

    if (items.length === 0) {
      return;
    }

    forkJoin(items.map((item) => this.itemService.getPriceHistory(item.id, 100))).subscribe({
      next: (historyGroups) => {
        historyGroups.forEach((history, index) => {
          this.priceHistoryByItemId.set(items[index].id, [...history]);
        });
        const rows = items.flatMap((item) =>
          this.getPriceHistory(item.id).map((entry) => ({
            item,
            entry,
          })),
        );

        this.exportService.exportRows('price-history', rows, [
          {
            label: 'Item',
            value: (row) => row.entry.itemName || row.item.name,
          },
          {
            label: 'Type',
            value: (row) => row.entry.priceType,
          },
          {
            label: 'Price',
            value: (row) =>
              this.formatMoney(row.entry.price, row.entry.currency),
          },
          {
            label: 'Effective date',
            value: (row) => row.entry.effectiveFrom,
          },
          {
            label: 'Changed by',
            value: (row) =>
              row.entry.createdByName || `User #${row.entry.createdByUserId}`,
          },
          {
            label: 'Reason',
            value: (row) => row.entry.reason || '',
          },
          {
            label: 'Current',
            value: (row) => row.entry.isCurrent,
          },
        ]);
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.actionError = getApiErrorMessage(
          error,
          'Failed to export price history.',
        );
        this.cdr.detectChanges();
      },
    });
  }

  isFocusedItem(itemId: number): boolean {
    return this.focusedItemId === itemId;
  }

  private updateFocusedItemState(): void {
    if (this.focusedItemId === null) {
      this.focusNotice = '';
      return;
    }

    const focusedItem = this.items.find((item) => item.id === this.focusedItemId);

    if (!focusedItem) {
      this.focusNotice =
        'The item you opened is no longer available or you do not have access to it.';
      return;
    }

    this.selectedItemTab = focusedItem.itemType;
    this.focusNotice = '';
  }

  toggleAddForm(): void {
    if (!this.canManageItems) {
      return;
    }

    this.showAddForm = !this.showAddForm;
    this.formError = '';
    this.actionError = '';

    if (this.showAddForm) {
      this.isEditMode = false;
      this.editingItemId = null;
      this.resetFormValues();
    } else {
      this.isEditMode = false;
      this.editingItemId = null;
    }

    this.cdr.detectChanges();
  }

  startEdit(item: Item): void {
    if (!this.canManageItems) {
      return;
    }

    this.showAddForm = true;
    this.isEditMode = true;
    this.editingItemId = item.id;
    this.selectedItemTab = item.itemType;
    this.formError = '';
    this.actionError = '';

    this.itemForm.patchValue({
      name: item.name,
      description: item.description ?? '',
      itemType: item.itemType,
      sku: item.sku,
      category: item.category,
      unit: item.unit,
      price: item.price,
      priceCurrency: item.priceCurrency ?? 'TRY',
      priceChangeReason: '',
      stock: item.stock,
      minimumStockLevel: item.minimumStockLevel,
    });

    this.cdr.detectChanges();
  }

  saveItem(): void {
    if (!this.canManageItems) {
      return;
    }

    this.formError = '';

    if (this.itemForm.invalid) {
      this.itemForm.markAllAsTouched();
      this.cdr.detectChanges();
      return;
    }

    const itemType = String(this.itemForm.get('itemType')?.value ?? 'Product') as ItemType;
    const minimumStockLevelControlValue = this.itemForm.get('minimumStockLevel')?.value;
    const itemUnit = String(this.itemForm.get('unit')?.value ?? 'pcs') as ItemUnit;
    const stock = Number(this.itemForm.get('stock')?.value);
    const minimumStockLevel =
      minimumStockLevelControlValue === null ||
      minimumStockLevelControlValue === undefined ||
      minimumStockLevelControlValue === ''
        ? undefined
        : Number(minimumStockLevelControlValue);

    if (!isValidQuantityForUnit(stock, itemUnit)) {
      this.formError = getQuantityUnitError(itemUnit);
      this.cdr.detectChanges();
      return;
    }

    if (minimumStockLevel != null && !isValidQuantityForUnit(minimumStockLevel, itemUnit)) {
      this.formError = getQuantityUnitError(itemUnit);
      this.cdr.detectChanges();
      return;
    }

    this.isSaving = true;
    this.cdr.detectChanges();

    const itemData: ItemPayload = {
      name: String(this.itemForm.get('name')?.value ?? ''),
      description: String(this.itemForm.get('description')?.value ?? ''),
      itemType,
      sku: String(this.itemForm.get('sku')?.value ?? ''),
      category: String(this.itemForm.get('category')?.value ?? ''),
      unit: itemUnit,
      price: Number(this.itemForm.get('price')?.value),
      priceCurrency: String(
        this.itemForm.get('priceCurrency')?.value ?? 'TRY',
      ) as SupportedCurrency,
      priceChangeReason: String(this.itemForm.get('priceChangeReason')?.value ?? '').trim() || undefined,
      stock: normalizeQuantityForUnit(stock, itemUnit),
      minimumStockLevel:
        minimumStockLevel == null ? undefined : normalizeQuantityForUnit(minimumStockLevel, itemUnit),
    };

    const request =
      this.isEditMode && this.editingItemId !== null
        ? this.itemService.updateItem(this.editingItemId, itemData)
        : this.itemService.addItem(itemData);

    request.subscribe({
      next: (savedItem) => {
        if (this.selectedItemImageFile) {
          this.uploadSelectedItemImage(savedItem.id);
          return;
        }

        this.resetItemFormState();
        this.cdr.detectChanges();
        this.loadItems();
      },
      error: (error) => {
        this.handleSaveError(
          error,
          this.isEditMode
            ? 'Something went wrong while updating the item.'
            : 'Something went wrong while saving the item.',
        );
      },
    });
  }

  uploadItemImage(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) {
      return;
    }

    this.imageUploadError = '';
    this.selectedItemImageFile = file;
    this.cdr.detectChanges();
  }

  private uploadSelectedItemImage(itemId: number): void {
    if (!this.selectedItemImageFile || this.isUploadingItemImage) {
      return;
    }

    this.isUploadingItemImage = true;
    this.cdr.detectChanges();

    this.attachmentService
      .uploadAttachment('item', itemId, this.selectedItemImageFile, { description: 'Main image' })
      .subscribe({
        next: () => {
          this.resetItemFormState();
          this.cdr.detectChanges();
          this.loadItems();
        },
        error: (error) => {
          this.imageUploadError = getApiErrorMessage(error, 'Image could not be uploaded.');
          this.isSaving = false;
          this.isUploadingItemImage = false;
          this.cdr.detectChanges();
        },
      });
  }

  getItemImageUrl(item: Item): string {
    return this.itemImagePreviewUrls.get(item.id) || 'assets/placeholders/item-placeholder.svg';
  }

  onItemImageError(event: Event): void {
    const image = event.target as HTMLImageElement | null;

    if (!image || image.src.endsWith('/assets/placeholders/item-placeholder.svg')) {
      return;
    }

    image.src = 'assets/placeholders/item-placeholder.svg';
  }

  deleteItem(item: Item): void {
    if (!this.canManageItems) {
      return;
    }

    const confirmed = window.confirm(`Are you sure you want to delete ${item.name}?`);

    if (!confirmed) {
      return;
    }

    this.actionError = '';
    this.deletingItemId = item.id;
    this.cdr.detectChanges();

    this.itemService.deleteItem(item.id).subscribe({
      next: () => {
        if (this.editingItemId === item.id) {
          this.resetItemFormState();
        }

        this.deletingItemId = null;
        this.actionError = '';
        this.cdr.detectChanges();
        this.loadItems();
      },
      error: (error) => {
        this.deletingItemId = null;
        this.actionError = getApiErrorMessage(
          error,
          'Something went wrong while deleting the item.',
        );
        this.cdr.detectChanges();
      },
    });
  }

  getTypeCount(itemType: ItemType): number {
    return this.items.filter((item) => item.itemType === itemType).length;
  }

  getLowStockCount(): number {
    return this.items.filter((item) => item.isLowStock).length;
  }

  getOutOfStockCount(): number {
    return this.items.filter((item) => item.isOutOfStock).length;
  }

  getStockDisplayLines(item: Item): Array<{ locationName: string; quantity: number }> {
    const balances = item.locationBalances ?? [];

    if (this.currentUser?.role === 'Admin') {
      return [{ locationName: 'Total', quantity: item.stock }];
    }

    const assignedIds = new Set(
      (this.currentUser?.assignedLocationIds ?? [])
        .map((id) => Number(id))
        .filter((id) => Number.isInteger(id) && id > 0),
    );
    const visibleBalances = assignedIds.size > 0
      ? balances.filter((balance) => assignedIds.has(Number(balance.locationId)))
      : balances;

    return visibleBalances.length > 0
      ? visibleBalances.map((balance) => ({
          locationName: balance.locationName,
          quantity: balance.quantity,
        }))
      : [{ locationName: 'Total', quantity: item.stock }];
  }

  getTotalLocationStock(item: Item): number {
    return (item.locationBalances ?? []).reduce(
      (sum, balance) => sum + Number(balance.quantity ?? 0),
      0,
    );
  }

  toggleRequiredMaterials(item: Item): void {
    if (item.itemType !== 'Product') {
      return;
    }

    this.expandedRequirementsProductId =
      this.expandedRequirementsProductId === item.id ? null : item.id;
    this.resetRequirementForm();

    if (this.expandedRequirementsProductId === item.id) {
      this.loadRequirements(item.id);
    }

    this.cdr.detectChanges();
  }

  toggleStockHistory(item: Item): void {
    this.expandedStockItemId = this.expandedStockItemId === item.id ? null : item.id;
    this.adjustmentSuccessMessage = '';
    this.resetAdjustmentForm();

    if (this.expandedStockItemId === item.id) {
      this.loadStockHistory(item.id);
    }

    this.cdr.detectChanges();
  }

  togglePriceHistory(item: Item): void {
    this.expandedPriceHistoryItemId =
      this.expandedPriceHistoryItemId === item.id ? null : item.id;

    if (this.expandedPriceHistoryItemId === item.id) {
      this.loadPriceHistory(item.id);
    }

    this.cdr.detectChanges();
  }

  toggleMaterialSuppliers(item: Item): void {
    if (item.itemType !== 'Material') {
      return;
    }

    this.expandedMaterialSupplierItemId =
      this.expandedMaterialSupplierItemId === item.id ? null : item.id;
    this.resetSupplierLinkForm();

    if (this.expandedMaterialSupplierItemId === item.id) {
      this.loadMaterialSuppliers(item.id);
    }

    this.cdr.detectChanges();
  }

  loadMaterialSuppliers(materialItemId: number): void {
    this.supplierLinkErrors.delete(materialItemId);

    this.supplierMaterialLinkService.getMaterialLinks(materialItemId).subscribe({
      next: (links) => {
        this.supplierLinksByMaterialId.set(materialItemId, [...links]);
        this.items = this.items.map((item) =>
          item.id === materialItemId ? { ...item, supplierLinks: [...links] } : item,
        );
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.supplierLinkErrors.set(
          materialItemId,
          getApiErrorMessage(error, 'Failed to load suppliers for this material.'),
        );
        this.cdr.detectChanges();
      },
    });
  }

  getMaterialSupplierLinks(materialItemId: number): SupplierMaterialLink[] {
    return this.supplierLinksByMaterialId.get(materialItemId) ?? [];
  }

  getPreferredSupplierLink(material: Item): SupplierMaterialLink | null {
    return (
      this.getMaterialSupplierLinks(material.id).find((link) => link.preferredSupplier) ??
      material.preferredSupplierLink ??
      null
    );
  }

  getSupplierLinkError(materialItemId: number): string {
    return this.supplierLinkErrors.get(materialItemId) ?? '';
  }

  getAvailableSuppliersForMaterial(materialItemId: number): Supplier[] {
    const linkedSupplierIds = new Set(
      this.getMaterialSupplierLinks(materialItemId)
        .filter((link) => link.id !== this.editingSupplierLinkId)
        .map((link) => link.supplierId),
    );

    return this.suppliers.filter((supplier) => !linkedSupplierIds.has(supplier.id));
  }

  startEditSupplierLink(link: SupplierMaterialLink): void {
    this.editingSupplierLinkId = link.id;
    this.supplierLinkForm.reset({
      supplierId: link.supplierId,
      supplierItemCode: link.supplierItemCode,
      supplierItemName: link.supplierItemName,
      preferredSupplier: link.preferredSupplier,
      defaultUnitPrice: link.defaultUnitPrice ?? null,
      defaultUnitPriceCurrency: link.defaultUnitPriceCurrency ?? 'TRY',
      minimumOrderQuantity: link.minimumOrderQuantity ?? null,
      leadTimeDays: link.leadTimeDays ?? null,
      notes: link.notes,
    });
    this.supplierLinkForm.get('supplierId')?.disable({ emitEvent: false });
    this.cdr.detectChanges();
  }

  cancelSupplierLinkEdit(): void {
    this.resetSupplierLinkForm();
    this.cdr.detectChanges();
  }

  saveSupplierLink(material: Item): void {
    if (material.itemType !== 'Material') {
      return;
    }

    this.supplierLinkErrors.delete(material.id);

    if (this.supplierLinkForm.invalid) {
      this.supplierLinkForm.markAllAsTouched();
      this.cdr.detectChanges();
      return;
    }

    const rawValue = this.supplierLinkForm.getRawValue();
    const payload = {
      supplierItemCode: rawValue.supplierItemCode?.trim() || undefined,
      supplierItemName: rawValue.supplierItemName?.trim() || undefined,
      preferredSupplier: Boolean(rawValue.preferredSupplier),
      defaultUnitPrice: this.optionalNumber(rawValue.defaultUnitPrice),
      defaultUnitPriceCurrency: rawValue.defaultUnitPriceCurrency ?? 'TRY',
      minimumOrderQuantity: this.optionalNumber(rawValue.minimumOrderQuantity),
      leadTimeDays: this.optionalNumber(rawValue.leadTimeDays),
      notes: rawValue.notes?.trim() || undefined,
    };

    this.isSavingSupplierLink = true;
    this.cdr.detectChanges();

    const request =
      this.editingSupplierLinkId === null
        ? this.supplierMaterialLinkService.addLink({
            ...(payload as SupplierMaterialLinkPayload),
            supplierId: Number(rawValue.supplierId),
            materialItemId: material.id,
          })
        : this.supplierMaterialLinkService.updateLink(
            this.editingSupplierLinkId,
            payload as SupplierMaterialLinkUpdatePayload,
          );

    request.subscribe({
      next: () => {
        this.isSavingSupplierLink = false;
        this.resetSupplierLinkForm();
        this.loadMaterialSuppliers(material.id);
      },
      error: (error) => {
        this.isSavingSupplierLink = false;
        this.supplierLinkErrors.set(
          material.id,
          getApiErrorMessage(error, 'Failed to save supplier for this material.'),
        );
        this.cdr.detectChanges();
      },
    });
  }

  deleteSupplierLink(material: Item, link: SupplierMaterialLink): void {
    if (!window.confirm(`Remove ${link.supplierName} from ${material.name}?`)) {
      return;
    }

    this.deletingSupplierLinkId = link.id;
    this.supplierLinkErrors.delete(material.id);
    this.cdr.detectChanges();

    this.supplierMaterialLinkService.deleteLink(link.id).subscribe({
      next: () => {
        this.deletingSupplierLinkId = null;
        this.loadMaterialSuppliers(material.id);
      },
      error: (error) => {
        this.deletingSupplierLinkId = null;
        this.supplierLinkErrors.set(
          material.id,
          getApiErrorMessage(error, 'Failed to remove supplier from this material.'),
        );
        this.cdr.detectChanges();
      },
    });
  }

  loadStockHistory(itemId: number): void {
    this.loadingStockHistoryItemIds.add(itemId);
    this.stockHistoryErrors.delete(itemId);

    this.inventoryMovementService.getItemHistory(itemId, 10).subscribe({
      next: (movements) => {
        this.stockHistoryByItemId.set(itemId, [...movements]);
        this.loadingStockHistoryItemIds.delete(itemId);
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.loadingStockHistoryItemIds.delete(itemId);
        this.stockHistoryErrors.set(
          itemId,
          getApiErrorMessage(error, 'Failed to load stock history.'),
        );
        this.cdr.detectChanges();
      },
    });
  }

  getStockHistory(itemId: number): InventoryMovement[] {
    return this.stockHistoryByItemId.get(itemId) ?? [];
  }

  loadPriceHistory(itemId: number): void {
    this.loadingPriceHistoryItemIds.add(itemId);
    this.priceHistoryErrors.delete(itemId);

    this.itemService.getPriceHistory(itemId, 25).subscribe({
      next: (history) => {
        this.priceHistoryByItemId.set(itemId, [...history]);
        this.loadingPriceHistoryItemIds.delete(itemId);
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.loadingPriceHistoryItemIds.delete(itemId);
        this.priceHistoryErrors.set(
          itemId,
          getApiErrorMessage(error, 'Failed to load price history.'),
        );
        this.cdr.detectChanges();
      },
    });
  }

  getPriceHistory(itemId: number): PriceHistoryEntry[] {
    return this.priceHistoryByItemId.get(itemId) ?? [];
  }

  isLoadingPriceHistory(itemId: number): boolean {
    return this.loadingPriceHistoryItemIds.has(itemId);
  }

  getPriceHistoryError(itemId: number): string {
    return this.priceHistoryErrors.get(itemId) ?? '';
  }

  getCurrentPriceLabel(item: Item): string {
    return item.itemType === 'Material' ? 'Current purchase price' : 'Current selling price';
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

  isLoadingStockHistory(itemId: number): boolean {
    return this.loadingStockHistoryItemIds.has(itemId);
  }

  getStockHistoryError(itemId: number): string {
    return this.stockHistoryErrors.get(itemId) ?? '';
  }

  formatQuantityChange(movement: InventoryMovement): string {
    return formatSignedQuantityWithUnit(
      movement.quantityChange,
      movement.itemUnit,
    );
  }

  getQuantityClass(movement: InventoryMovement): string {
    return movement.quantityChange >= 0 ? 'positive' : 'negative';
  }

  formatQuantity(
    value: number | null | undefined,
    unit: string | null | undefined,
  ): string {
    return formatQuantityWithUnit(value, unit);
  }

  getDefaultLocationId(): number | null {
    return this.stockLocations.find((location) => location.isDefault)?.id ?? this.stockLocations[0]?.id ?? null;
  }

  formatOptionalQuantity(
    value: number | null | undefined,
    unit: string | null | undefined,
  ): string {
    return value == null ? '-' : this.formatQuantity(value, unit);
  }

  getQuantityStep(unit?: string | null): string {
    return getQuantityStep(unit);
  }

  getQuantityInputMode(unit?: string | null): 'numeric' | 'decimal' {
    return getQuantityInputMode(unit);
  }

  formatOptionalNumber(value: number | null | undefined, suffix = ''): string {
    return value == null ? '-' : `${value}${suffix}`;
  }

  getPurchaseHint(item: Item): string {
    if (item.itemType !== 'Material') {
      return '';
    }

    if (item.purchaseSuggestion?.message) {
      return item.purchaseSuggestion.message;
    }

    return item.isLowStock || item.isOutOfStock
      ? 'More purchasing is needed.'
      : 'Stock is above the minimum level.';
  }

  getSelectedRequirementMaterial(): Item | undefined {
    const materialItemId = Number(this.requirementForm.get('materialItemId')?.value);

    return this.materialItems.find((material) => material.id === materialItemId);
  }

  getRequirementQuantityLabel(product: Item): string {
    return `Quantity needed for one ${product.unit}`;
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

    return `Item #${movement.relatedEntityId}`;
  }

  saveStockAdjustment(item: Item): void {
    if (!this.canAdjustStock) {
      return;
    }

    this.stockHistoryErrors.delete(item.id);
    this.adjustmentSuccessMessage = '';

    if (this.adjustmentForm.invalid) {
      this.adjustmentForm.markAllAsTouched();
      this.cdr.detectChanges();
      return;
    }

    const adjustmentQuantity = Number(this.adjustmentForm.get('quantity')?.value);

    if (!isValidQuantityForUnit(adjustmentQuantity, item.unit)) {
      this.stockHistoryErrors.set(item.id, getQuantityUnitError(item.unit));
      this.cdr.detectChanges();
      return;
    }

    const payload: StockAdjustmentPayload = {
      direction: this.adjustmentForm.get('direction')?.value,
      locationId:
        Number(this.adjustmentForm.get('locationId')?.value) ||
        this.getDefaultLocationId(),
      quantity: normalizeQuantityForUnit(adjustmentQuantity, item.unit),
      reason: String(this.adjustmentForm.get('reason')?.value ?? ''),
    };

    this.isSavingAdjustment = true;
    this.cdr.detectChanges();

    this.inventoryMovementService.adjustStock(item.id, payload).subscribe({
      next: (response) => {
        this.isSavingAdjustment = false;
        this.adjustmentSuccessMessage = response.message || 'Stock updated successfully.';
        this.resetAdjustmentForm();
        this.items = this.items.map((currentItem) =>
          currentItem.id === response.item.id ? response.item : currentItem,
        );
        this.loadStockHistory(item.id);
      },
      error: (error) => {
        this.isSavingAdjustment = false;
        this.stockHistoryErrors.set(
          item.id,
          getApiErrorMessage(error, 'Failed to update stock.'),
        );
        this.cdr.detectChanges();
      },
    });
  }

  loadRequirements(productItemId: number): void {
    this.loadingRequirementProductIds.add(productItemId);
    this.requirementErrors.delete(productItemId);

    this.materialRequirementService.getProductRequirements(productItemId).subscribe({
      next: (requirements) => {
        this.requirementsByProductId.set(productItemId, [...requirements]);
        this.loadingRequirementProductIds.delete(productItemId);
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.loadingRequirementProductIds.delete(productItemId);
        this.requirementErrors.set(
          productItemId,
          getApiErrorMessage(error, 'Failed to load required materials.'),
        );
        this.cdr.detectChanges();
      },
    });
  }

  getRequirements(productItemId: number): MaterialRequirement[] {
    return this.requirementsByProductId.get(productItemId) ?? [];
  }

  isLoadingRequirements(productItemId: number): boolean {
    return this.loadingRequirementProductIds.has(productItemId);
  }

  getRequirementError(productItemId: number): string {
    return this.requirementErrors.get(productItemId) ?? '';
  }

  getAvailableMaterialsForProduct(productItemId: number): Item[] {
    const usedMaterialIds = new Set(
      this.getRequirements(productItemId)
        .filter((requirement) => requirement.id !== this.editingRequirementId)
        .map((requirement) => requirement.materialItemId),
    );

    return this.materialItems.filter((material) => !usedMaterialIds.has(material.id));
  }

  startEditRequirement(requirement: MaterialRequirement): void {
    if (!this.canManageItems) {
      return;
    }

    this.editingRequirementId = requirement.id;
    this.requirementForm.reset({
      materialItemId: requirement.materialItemId,
      quantityPerUnit: requirement.quantityPerUnit,
    });
    this.cdr.detectChanges();
  }

  cancelRequirementEdit(): void {
    this.resetRequirementForm();
    this.cdr.detectChanges();
  }

  saveRequirement(product: Item): void {
    if (!this.canManageItems) {
      return;
    }

    if (product.itemType !== 'Product') {
      return;
    }

    this.requirementErrors.delete(product.id);

    if (this.requirementForm.invalid) {
      this.requirementForm.markAllAsTouched();
      this.cdr.detectChanges();
      return;
    }

    const materialItemId = Number(this.requirementForm.get('materialItemId')?.value);
    const selectedMaterial = this.materialItems.find((material) => material.id === materialItemId);
    const quantityPerUnit = Number(this.requirementForm.get('quantityPerUnit')?.value);

    if (!isValidQuantityForUnit(quantityPerUnit, selectedMaterial?.unit)) {
      this.requirementErrors.set(product.id, getQuantityUnitError(selectedMaterial?.unit));
      this.cdr.detectChanges();
      return;
    }

    const payload: MaterialRequirementPayload = {
      materialItemId,
      quantityPerUnit: normalizeQuantityForUnit(quantityPerUnit, selectedMaterial?.unit),
    };

    this.isSavingRequirement = true;
    this.cdr.detectChanges();

    const request =
      this.editingRequirementId === null
        ? this.materialRequirementService.addProductRequirement(product.id, payload)
        : this.materialRequirementService.updateProductRequirement(
            product.id,
            this.editingRequirementId,
            payload,
          );

    request.subscribe({
      next: () => {
        this.isSavingRequirement = false;
        this.resetRequirementForm();
        this.loadRequirements(product.id);
      },
      error: (error) => {
        this.isSavingRequirement = false;
        this.requirementErrors.set(
          product.id,
          getApiErrorMessage(error, 'Failed to save required material.'),
        );
        this.cdr.detectChanges();
      },
    });
  }

  deleteRequirement(productItemId: number, requirement: MaterialRequirement): void {
    if (!this.canManageItems) {
      return;
    }

    const confirmed = window.confirm(`Remove ${requirement.materialName} from required materials?`);

    if (!confirmed) {
      return;
    }

    this.deletingRequirementId = requirement.id;
    this.requirementErrors.delete(productItemId);
    this.cdr.detectChanges();

    this.materialRequirementService
      .deleteProductRequirement(productItemId, requirement.id)
      .subscribe({
        next: () => {
          if (this.editingRequirementId === requirement.id) {
            this.resetRequirementForm();
          }

          this.deletingRequirementId = null;
          this.loadRequirements(productItemId);
        },
        error: (error) => {
          this.deletingRequirementId = null;
          this.requirementErrors.set(
            productItemId,
            getApiErrorMessage(error, 'Failed to remove required material.'),
          );
          this.cdr.detectChanges();
        },
      });
  }

  private resetFormValues(): void {
    this.itemForm.reset({
      name: '',
      description: '',
      itemType: this.selectedItemTab,
      sku: '',
      category: '',
      unit: 'pcs',
      price: 0,
      priceCurrency: this.companyBaseCurrency,
      priceChangeReason: '',
      stock: null,
      minimumStockLevel: 5,
    });
  }

  private resetItemFormState(): void {
    this.resetFormValues();
    this.showAddForm = false;
    this.isSaving = false;
    this.isEditMode = false;
    this.editingItemId = null;
    this.formError = '';
    this.imageUploadError = '';
    this.isUploadingItemImage = false;
    this.selectedItemImageFile = null;
  }

  private collapseExpandedRows(): void {
    this.expandedRequirementsProductId = null;
    this.expandedStockItemId = null;
    this.expandedPriceHistoryItemId = null;
    this.expandedMaterialSupplierItemId = null;
  }

  private loadItemImagePreviews(): void {
    this.itemImagePreviewUrls.forEach((url) => URL.revokeObjectURL(url));
    this.itemImagePreviewUrls.clear();

    this.items.forEach((item) => {
      const attachmentId = this.getAttachmentIdFromUrl(item.imageUrl);

      if (attachmentId === null || this.failedImageAttachmentIds.has(attachmentId)) {
        return;
      }

      this.attachmentService
        .downloadAttachment(attachmentId)
        .pipe(
          catchError(() => {
            this.failedImageAttachmentIds.add(attachmentId);
            this.itemImagePreviewUrls.delete(item.id);
            this.cdr.detectChanges();

            return EMPTY;
          }),
        )
        .subscribe((blob) => {
          this.itemImagePreviewUrls.set(item.id, URL.createObjectURL(blob));
          this.cdr.detectChanges();
        });
    });
  }

  private getAttachmentIdFromUrl(fileUrl?: string): number | null {
    const match = fileUrl?.match(/\/attachments\/(\d+)\/download$/);
    const id = match ? Number(match[1]) : NaN;

    return Number.isInteger(id) && id > 0 ? id : null;
  }

  private resetRequirementForm(): void {
    this.editingRequirementId = null;
    this.requirementForm.reset({
      materialItemId: null,
      quantityPerUnit: null,
    });
  }

  private resetSupplierLinkForm(): void {
    this.editingSupplierLinkId = null;
    this.supplierLinkForm.get('supplierId')?.enable({ emitEvent: false });
    this.supplierLinkForm.reset({
      supplierId: null,
      supplierItemCode: '',
      supplierItemName: '',
      preferredSupplier: false,
      defaultUnitPrice: null,
      defaultUnitPriceCurrency: this.companyBaseCurrency,
      minimumOrderQuantity: null,
      leadTimeDays: null,
      notes: '',
    });
  }

  private resetAdjustmentForm(): void {
    this.adjustmentForm.reset({
      direction: 'increase',
      locationId: this.getDefaultLocationId(),
      quantity: null,
      reason: '',
    });
  }

  private handleSaveError(error: any, fallbackMessage: string): void {
    this.isSaving = false;
    this.formError = getApiErrorMessage(error, fallbackMessage);
    this.cdr.detectChanges();
  }

  private handleLoadError(error: any, fallbackMessage: string): void {
    console.error('Error loading items page:', error);
    this.loadError = getApiErrorMessage(error, fallbackMessage);
    this.isLoading = false;
    this.cdr.detectChanges();
  }

  private optionalNumber(value: number | string | null | undefined): number | null {
    if (value === null || value === undefined || value === '') {
      return null;
    }

    return Number(value);
  }
}
