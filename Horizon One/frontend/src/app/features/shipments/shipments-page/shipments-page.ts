import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { forkJoin, Observable, of, Subscription } from 'rxjs';
import { catchError, finalize, switchMap, take, timeout } from 'rxjs/operators';
import { AttachmentService } from '../../../core/services/attachment.service';
import { AuthService } from '../../../core/services/auth.service';
import { ExportService } from '../../../core/services/export.service';
import { CustomerService } from '../../../core/services/customer.service';
import { OrderService } from '../../../core/services/order.service';
import { ShipmentService } from '../../../core/services/shipment.service';
import { StockLocationService } from '../../../core/services/stock-location.service';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';
import { Order } from '../../../shared/interfaces/order.interface';
import { Customer } from '../../../shared/interfaces/customer.interface';
import { StockLocation } from '../../../shared/interfaces/stock-location.interface';
import { User } from '../../../shared/interfaces/user.interface';
import {
  Shipment,
  ShipmentPayload,
  ShipmentStatus,
} from '../../../shared/interfaces/shipment.interface';
import { ScrollIntoViewOnOpenDirective } from '../../../shared/directives/scroll-into-view-on-open.directive';
import { CollaborationPanel } from '../../../shared/components/collaboration-panel/collaboration-panel';

type ShipmentStatusFilter = ShipmentStatus | 'All';
type ShipmentAction = 'ready' | 'shipped' | 'delivered' | 'issue' | 'cancel' | 'undo';

@Component({
  selector: 'app-shipments-page',
  imports: [CommonModule, FormsModule, ScrollIntoViewOnOpenDirective, CollaborationPanel],
  templateUrl: './shipments-page.html',
  styleUrl: './shipments-page.scss',
})
export class ShipmentsPage implements OnInit, OnDestroy {
  readonly statuses: ShipmentStatusFilter[] = [
    'All',
    'Draft',
    'Ready to Ship',
    'Shipped',
    'Delivered',
    'Failed / Issue',
    'Cancelled',
  ];

  shipments: Shipment[] = [];
  orders: Order[] = [];
  customers: Customer[] = [];
  stockLocations: StockLocation[] = [];
  isLoading = true;
  loadError = '';
  actionError = '';
  actionSuccess = '';
  isSaving = false;
  isUploadingProof = false;
  isActionRunning = false;
  showForm = false;
  isEditMode = false;
  editingShipmentId: number | null = null;
  expandedShipmentId: number | null = null;
  focusedShipmentId: number | null = null;
  orderSearch = '';
  selectedStatus: ShipmentStatusFilter = 'All';
  selectedLocationId: number | 'All' = 'All';
  searchTerm = '';
  dateFrom = '';
  dateTo = '';
  actionModalShipment: Shipment | null = null;
  actionModalAction: ShipmentAction | null = null;
  actionModalNote = '';
  actionModalError = '';
  actionModalProofFile: File | null = null;
  private loadSubscription?: Subscription;
  private saveSubscription?: Subscription;
  private actionSubscription?: Subscription;
  private proofUploadSubscription?: Subscription;

  form: ShipmentPayload = {
    orderId: 0,
    deliveryAddress: '',
    contactName: '',
    contactPhone: '',
    carrierName: '',
    driverName: '',
    trackingNumber: '',
    plannedShipDate: '',
    deliveryNote: '',
  };

  constructor(
    private shipmentService: ShipmentService,
    private orderService: OrderService,
    private customerService: CustomerService,
    private stockLocationService: StockLocationService,
    private attachmentService: AttachmentService,
    private exportService: ExportService,
    private authService: AuthService,
    private route: ActivatedRoute,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      const orderId = Number(params.get('orderId'));
      const focusId = Number(params.get('selectedId') ?? params.get('focus'));

      if (Number.isInteger(orderId) && orderId > 0) {
        this.form.orderId = orderId;
        this.showForm = true;
      }

      if (Number.isInteger(focusId) && focusId > 0) {
        this.focusedShipmentId = focusId;
        this.expandedShipmentId = focusId;
        this.searchTerm = '';
        this.selectedStatus = 'All';
        this.selectedLocationId = 'All';
        this.dateFrom = '';
        this.dateTo = '';
        this.scrollToFocusedShipment();
      }
    });
    this.loadData();
  }

  ngOnDestroy(): void {
    this.loadSubscription?.unsubscribe();
    this.saveSubscription?.unsubscribe();
    this.actionSubscription?.unsubscribe();
    this.proofUploadSubscription?.unsubscribe();
  }

  get filteredShipments(): Shipment[] {
    const search = this.searchTerm.trim().toLowerCase();

    return this.shipments.filter((shipment) => {
      const matchesSearch =
        !search ||
        shipment.shipmentNumber.toLowerCase().includes(search) ||
        shipment.orderNumber.toLowerCase().includes(search) ||
        shipment.customerName.toLowerCase().includes(search);
      const matchesStatus =
        this.selectedStatus === 'All' || shipment.status === this.selectedStatus;
      const matchesDateFrom =
        !this.dateFrom || (shipment.plannedShipDate ?? shipment.createdAt) >= this.dateFrom;
      const matchesDateTo =
        !this.dateTo || (shipment.plannedShipDate ?? shipment.createdAt) <= this.dateTo;
      const order = this.getOrderForShipment(shipment);
      const matchesLocation =
        this.selectedLocationId === 'All' ||
        order?.fulfillmentLocationId === Number(this.selectedLocationId);

      return matchesSearch && matchesStatus && matchesDateFrom && matchesDateTo && matchesLocation;
    });
  }

  get shipmentLocationOptions(): Array<{ id: number; name: string }> {
    const locations = new Map<number, string>();
    for (const order of this.orders) {
      if (order.fulfillmentLocationId) {
        locations.set(
          order.fulfillmentLocationId,
          this.getLocationName(order.fulfillmentLocationId),
        );
      }
    }

    return Array.from(locations.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((left, right) => left.name.localeCompare(right.name));
  }

  getOrderForShipment(shipment: Shipment): Order | undefined {
    return this.orders.find((order) => order.id === shipment.orderId);
  }

  getShipmentLocationName(shipment: Shipment): string {
    const order = this.getOrderForShipment(shipment);
    return order?.fulfillmentLocationId ? this.getLocationName(order.fulfillmentLocationId) : '-';
  }

  getLocationName(locationId: number | null | undefined): string {
    if (locationId == null) {
      return '-';
    }

    return this.stockLocations.find((location) => location.id === locationId)?.name ?? `Location #${locationId}`;
  }

  get orderOptions(): Order[] {
    const search = this.orderSearch.trim().toLowerCase();
    const activeShipmentOrderIds = new Set(
      this.shipments
        .filter((shipment) => shipment.status !== 'Cancelled')
        .map((shipment) => shipment.orderId),
    );

    return this.orders.filter((order) => {
      const isSelected = order.id === this.form.orderId;
      const matchesSearch =
        !search ||
        order.orderNumber.toLowerCase().includes(search) ||
        order.customerName.toLowerCase().includes(search) ||
        this.getOrderWorkflowStatus(order).toLowerCase().includes(search);

      return (
        this.getOrderWorkflowStatus(order) === 'Ready to Ship' &&
        (isSelected || !activeShipmentOrderIds.has(order.id)) &&
        matchesSearch
      );
    });
  }

  loadData(): void {
    this.loadSubscription?.unsubscribe();
    this.isLoading = true;
    this.loadError = '';

    this.loadSubscription = this.getShipmentContext().pipe(
      take(1),
      switchMap(() => this.loadShipmentBatch()),
      timeout(18000),
      catchError(() => {
        this.loadError = 'Shipments could not be loaded. Please try again.';

        return of(null);
      }),
      finalize(() => {
        this.isLoading = false;
        this.cdr.detectChanges();
      }),
    ).subscribe({
      next: (data) => {
        if (!data) {
          return;
        }

        const { shipments, orders, customers, stockLocations } = data;
        this.shipments = shipments;
        this.orders = orders;
        this.customers = customers;
        this.stockLocations = stockLocations;
        const selectedOrder = this.orders.find((order) => order.id === this.form.orderId);

        if (selectedOrder && !this.orderSearch) {
          this.selectOrder(selectedOrder);
        }

        this.scrollToFocusedShipment();
      },
    });
  }

  private scrollToFocusedShipment(): void {
    if (this.focusedShipmentId === null) {
      return;
    }

    window.setTimeout(() => {
      document
        .getElementById(`shipment-row-${this.focusedShipmentId}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }

  toggleForm(): void {
    this.showForm = !this.showForm;

    if (this.showForm && !this.isEditMode) {
      this.resetForm();
    }
  }

  selectOrder(order: Order): void {
    this.form.orderId = order.id;
    this.orderSearch = `${order.orderNumber} - ${order.customerName}`;
    const customer = this.customers.find((item) => item.id === order.customerId);
    const defaultAddress =
      (customer?.addresses ?? []).find((address) => address.isDefault) ??
      (customer?.addresses ?? [])[0] ??
      null;

    if (!this.form.deliveryAddress.trim()) {
      this.form.deliveryAddress = defaultAddress
        ? [
            defaultAddress.address || defaultAddress.addressLine,
            defaultAddress.state || defaultAddress.stateProvince || defaultAddress.city,
            defaultAddress.country,
          ]
            .filter(Boolean)
            .join(', ')
        : `${order.customerName} delivery address`;
    }

    if (!this.form.contactName?.trim()) {
      this.form.contactName = customer ? this.getCustomerFullName(customer) : order.customerName;
    }

    if (!this.form.contactPhone?.trim()) {
      this.form.contactPhone = defaultAddress?.phone || defaultAddress?.contactPhone || customer?.phone || '';
    }
  }

  private getCustomerFullName(customer: Customer): string {
    return [customer.name, customer.surname].filter(Boolean).join(' ').trim() || customer.companyName || customer.company || customer.name;
  }

  clearOrder(): void {
    this.form.orderId = 0;
    this.orderSearch = '';
  }

  saveShipment(): void {
    if (this.isSaving) {
      return;
    }

    this.actionError = '';
    this.actionSuccess = '';

    if (!this.form.orderId) {
      this.actionError = 'Choose an order.';
      return;
    }

    const selectedOrder = this.orders.find((order) => order.id === this.form.orderId);

    if (this.getOrderWorkflowStatus(selectedOrder) !== 'Ready to Ship') {
      this.actionError = 'Only ready to ship orders can be added to shipment.';
      return;
    }

    if (!this.form.deliveryAddress.trim()) {
      this.actionError = 'Delivery address is required.';
      return;
    }

    this.isSaving = true;
    const request: Observable<Shipment> =
      this.isEditMode && this.editingShipmentId
        ? this.shipmentService.updateShipment(this.editingShipmentId, this.form)
        : this.shipmentService.addShipment(this.form);

    this.saveSubscription?.unsubscribe();
    this.saveSubscription = request.pipe(
      finalize(() => {
        this.isSaving = false;
      }),
    ).subscribe({
      next: () => {
        this.actionSuccess = this.isEditMode ? 'Shipment updated.' : 'Shipment created.';
        this.showForm = false;
        this.resetForm();
        this.loadData();
      },
      error: (error: unknown) => {
        this.actionError = getApiErrorMessage(error, 'Shipment could not be saved.');
      },
    });
  }

  editShipment(shipment: Shipment): void {
    if (!['Draft', 'Ready to Ship'].includes(shipment.status)) {
      this.actionError = 'Only draft or ready shipments can be edited.';
      return;
    }

    this.showForm = true;
    this.isEditMode = true;
    this.editingShipmentId = shipment.id;
    this.form = {
      orderId: shipment.orderId,
      deliveryAddress: shipment.deliveryAddress,
      contactName: shipment.contactName ?? '',
      contactPhone: shipment.contactPhone ?? '',
      carrierName: shipment.carrierName ?? '',
      driverName: shipment.driverName ?? '',
      trackingNumber: shipment.trackingNumber ?? '',
      plannedShipDate: shipment.plannedShipDate ?? '',
      deliveryNote: shipment.deliveryNote ?? '',
    };
    this.orderSearch = `${shipment.orderNumber} - ${shipment.customerName}`;
  }

  openActionModal(shipment: Shipment, action: ShipmentAction): void {
    this.actionError = '';
    this.actionSuccess = '';
    this.actionModalError = '';
    this.actionModalShipment = shipment;
    this.actionModalAction = action;
    this.actionModalNote = '';
    this.actionModalProofFile = null;
  }

  closeActionModal(): void {
    if (this.isActionRunning || this.isUploadingProof) {
      return;
    }

    this.actionModalShipment = null;
    this.actionModalAction = null;
    this.actionModalNote = '';
    this.actionModalError = '';
    this.actionModalProofFile = null;
  }

  confirmAction(): void {
    if (!this.actionModalShipment || !this.actionModalAction || this.isActionRunning) {
      return;
    }

    const shipment = this.actionModalShipment;
    const action = this.actionModalAction;
    const note = this.actionModalNote.trim();
    this.actionModalError = '';

    if ((action === 'issue' || action === 'cancel') && !note) {
      this.actionModalError =
        action === 'issue'
          ? 'Delivery issue note is required.'
          : 'Cancellation reason is required.';
      return;
    }

    if (action === 'delivered') {
      this.markDelivered(shipment, note);
      return;
    }

    const request =
      action === 'undo'
        ? this.shipmentService.undoLatestAction(shipment.id, note)
        : action === 'ready'
        ? this.shipmentService.markReady(shipment.id, note)
        : action === 'shipped'
          ? this.shipmentService.markShipped(shipment.id, note)
          : action === 'issue'
            ? this.shipmentService.markIssue(shipment.id, note)
            : this.shipmentService.cancelShipment(shipment.id, note);

    this.isActionRunning = true;
    this.actionSubscription?.unsubscribe();
    this.actionSubscription = request.pipe(
      finalize(() => {
        this.isActionRunning = false;
      }),
    ).subscribe({
      next: () => {
        this.actionSuccess = this.getActionSuccessMessage(action);
        this.closeActionAfterSuccess();
        this.loadData();
      },
      error: (error: unknown) => {
        this.actionModalError = getApiErrorMessage(error, 'Shipment action failed.');
      },
    });
  }

  onProofFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.actionModalProofFile = input.files?.[0] ?? null;
  }

  markDelivered(shipment: Shipment, note: string): void {
    this.isUploadingProof = true;
    const complete = (proofAttachmentIds: number[]) => {
      this.actionSubscription?.unsubscribe();
      this.actionSubscription = this.shipmentService
        .markDelivered(shipment.id, note, proofAttachmentIds)
        .pipe(
          finalize(() => {
            this.isUploadingProof = false;
          }),
        )
        .subscribe({
          next: () => {
            this.actionSuccess = 'Shipment delivered.';
            this.closeActionAfterSuccess();
            this.loadData();
          },
          error: (error: unknown) => {
            this.actionModalError = getApiErrorMessage(error, 'Shipment could not be delivered.');
          },
        });
    };

    if (!this.actionModalProofFile) {
      complete([]);
      return;
    }

    this.proofUploadSubscription?.unsubscribe();
    this.proofUploadSubscription = this.attachmentService
      .uploadAttachment('shipment', shipment.id, this.actionModalProofFile, {
        description: note,
        isProof: true,
      })
      .pipe(
        finalize(() => {
          if (!this.actionSubscription) {
            this.isUploadingProof = false;
          }
        }),
      )
      .subscribe({
        next: (attachment) => complete([attachment.id]),
        error: (error: unknown) => {
          this.actionModalError = getApiErrorMessage(error, 'Delivery proof could not be uploaded.');
          this.isUploadingProof = false;
        },
      });
  }

  exportShipments(): void {
    this.exportService.exportRows('shipments', this.filteredShipments, [
      { label: 'Shipment number', value: (row) => row.shipmentNumber },
      { label: 'Order number', value: (row) => row.orderNumber },
      { label: 'Customer', value: (row) => row.customerName },
      { label: 'Status', value: (row) => row.status },
      { label: 'Planned ship date', value: (row) => row.plannedShipDate || '-' },
      { label: 'Shipped date', value: (row) => row.shippedAt || '-' },
      { label: 'Delivered date', value: (row) => row.deliveredAt || '-' },
      { label: 'Carrier', value: (row) => row.carrierName || '-' },
      { label: 'Driver', value: (row) => row.driverName || '-' },
      { label: 'Tracking number', value: (row) => row.trackingNumber || '-' },
    ]);
  }

  formatDate(value?: string | null): string {
    return value ? new Date(value).toLocaleDateString() : '-';
  }

  getStatusCount(status: ShipmentStatus): number {
    return this.shipments.filter((shipment) => shipment.status === status).length;
  }

  getOrderOptionMeta(order: Order): string {
    return `${order.customerName} - ${this.getOrderWorkflowStatus(order)} - ${order.orderDate}`;
  }

  getOrderWorkflowStatus(order: Order | undefined): string {
    return order?.visibleStatus || order?.status || '';
  }

  canUndoShipment(shipment: Shipment): boolean {
    const latest = this.getLatestUndoableHistory(shipment);

    return !!latest && shipment.status === latest.toStatus;
  }

  getUndoLabel(shipment: Shipment): string {
    const latest = this.getLatestUndoableHistory(shipment);

    return latest
      ? `Undo ${this.formatStatusForUndo(latest.toStatus)}`
      : 'This action cannot be undone.';
  }

  getUndoDescription(shipment: Shipment): string {
    const latest = this.getLatestUndoableHistory(shipment);

    if (!latest) {
      return 'This action cannot be undone.';
    }

    return `This will move the shipment back from ${latest.toStatus} to ${latest.fromStatus}.`;
  }

  get actionModalTitle(): string {
    switch (this.actionModalAction) {
      case 'undo':
        return 'Undo shipment action';
      case 'ready':
        return 'Mark ready to ship';
      case 'shipped':
        return 'Mark shipped';
      case 'delivered':
        return 'Mark delivered';
      case 'issue':
        return 'Report delivery issue';
      case 'cancel':
        return 'Cancel shipment';
      default:
        return '';
    }
  }

  get actionModalDescription(): string {
    const shipment = this.actionModalShipment;

    if (!shipment) {
      return '';
    }

    switch (this.actionModalAction) {
      case 'undo':
        return this.getUndoDescription(shipment);
      case 'ready':
        return `${shipment.shipmentNumber} will be marked ready to ship.`;
      case 'shipped':
        return `${shipment.shipmentNumber} will be marked shipped and the ship date will be recorded.`;
      case 'delivered':
        return `${shipment.shipmentNumber} will be marked delivered. Delivery proof is optional.`;
      case 'issue':
        return `${shipment.shipmentNumber} will be marked as having a delivery issue.`;
      case 'cancel':
        return `${shipment.shipmentNumber} will be cancelled.`;
      default:
        return '';
    }
  }

  get actionModalNoteLabel(): string {
    if (this.actionModalAction === 'issue') {
      return 'Issue note';
    }

    if (this.actionModalAction === 'cancel') {
      return 'Cancellation reason';
    }

    if (this.actionModalAction === 'delivered') {
      return 'Delivery note';
    }

    if (this.actionModalAction === 'undo') {
      return 'Undo reason';
    }

    return 'Note';
  }

  get actionModalConfirmLabel(): string {
    switch (this.actionModalAction) {
      case 'undo':
        return 'Confirm undo';
      case 'ready':
        return 'Mark ready';
      case 'shipped':
        return 'Mark shipped';
      case 'delivered':
        return 'Mark delivered';
      case 'issue':
        return 'Report issue';
      case 'cancel':
        return 'Cancel shipment';
      default:
        return 'Confirm';
    }
  }

  get isDestructiveAction(): boolean {
    return (
      this.actionModalAction === 'issue' ||
      this.actionModalAction === 'cancel' ||
      this.actionModalAction === 'undo'
    );
  }

  get isActionNoteRequired(): boolean {
    return this.actionModalAction === 'issue' || this.actionModalAction === 'cancel';
  }

  private getShipmentContext(): Observable<User | null> {
    const cachedUser = this.authService.getCurrentUser();

    if (cachedUser?.company) {
      return of(cachedUser);
    }

    if (!this.authService.getAccessToken()) {
      return of(cachedUser);
    }

    return this.authService.loadCurrentUser().pipe(
      timeout(8000),
      catchError(() => of(this.authService.getCurrentUser())),
    );
  }

  private loadShipmentBatch(): Observable<{
    shipments: Shipment[];
    orders: Order[];
    customers: Customer[];
    stockLocations: StockLocation[];
  }> {
    return forkJoin({
      shipments: this.shipmentService.getShipments().pipe(
        timeout(12000),
        catchError((error: unknown) => {
          this.loadError = getApiErrorMessage(error, 'Shipments could not be loaded.');
          return of<Shipment[]>([]);
        }),
      ),
      orders: this.orderService.getOrders().pipe(
        timeout(12000),
        catchError(() => of<Order[]>([])),
      ),
      customers: this.customerService.getCustomerLookup().pipe(
        timeout(12000),
        catchError(() => of<Customer[]>([])),
      ),
      stockLocations: this.stockLocationService.getLocationLookup().pipe(
        timeout(12000),
        catchError(() => of<StockLocation[]>([])),
      ),
    });
  }

  private closeActionAfterSuccess(): void {
    this.actionModalShipment = null;
    this.actionModalAction = null;
    this.actionModalNote = '';
    this.actionModalError = '';
    this.actionModalProofFile = null;
  }

  private getActionSuccessMessage(action: ShipmentAction): string {
    switch (action) {
      case 'ready':
        return 'Shipment marked ready to ship.';
      case 'undo':
        return 'Shipment action undone.';
      case 'shipped':
        return 'Shipment marked shipped.';
      case 'delivered':
        return 'Shipment marked delivered.';
      case 'issue':
        return 'Delivery issue reported.';
      case 'cancel':
        return 'Shipment cancelled.';
    }
  }

  private getLatestUndoableHistory(shipment: Shipment) {
    const history = shipment.statusHistory ?? [];

    for (let index = history.length - 1; index >= 0; index -= 1) {
      const entry = history[index];

      if (!entry.undoneAt) {
        return entry;
      }
    }

    return null;
  }

  private formatStatusForUndo(status: ShipmentStatus): string {
    switch (status) {
      case 'Ready to Ship':
        return 'Ready';
      case 'Failed / Issue':
        return 'Issue';
      default:
        return status;
    }
  }

  private resetForm(): void {
    this.isEditMode = false;
    this.editingShipmentId = null;
    this.orderSearch = '';
    this.form = {
      orderId: 0,
      deliveryAddress: '',
      contactName: '',
      contactPhone: '',
      carrierName: '',
      driverName: '',
      trackingNumber: '',
      plannedShipDate: '',
      deliveryNote: '',
    };
  }
}
