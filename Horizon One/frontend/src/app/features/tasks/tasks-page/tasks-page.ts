import { ChangeDetectorRef, Component, HostListener, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Task, TaskPayload } from '../../../shared/interfaces/task.interface';
import { TaskService } from '../../../core/services/task.service';
import { forkJoin, Observable, of } from 'rxjs';
import { ExportService } from '../../../core/services/export.service';
import { Order } from '../../../shared/interfaces/order.interface';
import { OrderService } from '../../../core/services/order.service';
import { User } from '../../../shared/interfaces/user.interface';
import { UserService } from '../../../core/services/user.service';
import { AuthService } from '../../../core/services/auth.service';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';
import { ProductionJobService } from '../../../core/services/production-job.service';
import { ProductionJob } from '../../../shared/interfaces/production-job.interface';
import { StockLocationService } from '../../../core/services/stock-location.service';
import { StockLocation } from '../../../shared/interfaces/stock-location.interface';
import { RequestService } from '../../../core/services/request.service';
import { ActivityLogService } from '../../../core/services/activity-log.service';
import { ActivityLogEntry } from '../../../shared/interfaces/activity-log.interface';
import { ActivityList } from '../../../shared/components/activity-list/activity-list';
import { CollaborationPanel } from '../../../shared/components/collaboration-panel/collaboration-panel';
import { ScrollIntoViewOnOpenDirective } from '../../../shared/directives/scroll-into-view-on-open.directive';
import { AppRequest } from '../../../shared/interfaces/request.interface';
import { formatDisplayDate } from '../../../shared/utils/display-format.util';
import { UNSAVED_CHANGES_MESSAGE } from '../../../core/guards/unsaved-changes.guard';

@Component({
  selector: 'app-tasks-page',
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    ActivityList,
    CollaborationPanel,
    ScrollIntoViewOnOpenDirective,
  ],
  templateUrl: './tasks-page.html',
  styleUrl: './tasks-page.scss',
})
export class TasksPage implements OnInit {
  searchTerm = '';
  selectedStatus = 'All';
  selectedPriority = 'All';
  selectedProductionJobStatus = 'All';
  selectedAdminLocationTab: number | 'All' | 'Unassigned' = 'All';
  selectedAssignedToMeLocationTab: number | 'All' | 'Unassigned' = 'All';
  selectedAssignedByMeLocationTab: number | 'All' | 'Unassigned' = 'All';

  tasks: Task[] = [];
  orders: Order[] = [];
  productionJobs: ProductionJob[] = [];
  stockLocations: StockLocation[] = [];
  users: User[] = [];
  currentUser: User | null = null;
  showAddForm = false;
  formError = '';
  deleteError = '';
  isSaving = false;
  isEditMode = false;
  editingTaskId: number | null = null;
  deletingTaskId: number | null = null;
  expandedTaskId: number | null = null;
  focusedTaskId: number | null = null;
  focusNotice = '';
  activityByTaskId = new Map<number, ActivityLogEntry[]>();
  loadingActivityTaskIds = new Set<number>();
  requestsByTaskId = new Map<number, AppRequest[]>();
  loadingRequestTaskIds = new Set<number>();
  private isSyncingProductionOrder = false;
  private previousProductionJobId: number | null = null;

  isLoading = true;
  loadError = '';
  blockedReopenTaskId: number | null = null;
  requestFormTaskId: number | null = null;
  requestMessage = '';
  requestError = '';
  requestSuccess = '';
  isSendingRequest = false;
  processTaskTarget: Task | null = null;
  processTaskAction: 'start' | 'complete' | 'undo' | 'reopen' | 'request-reopen' | null = null;
  processTaskReason = '';
  processTaskError = '';
  processTaskLoadingId: number | null = null;
  adminStatusConfirmTaskId: number | null = null;
  adminStatusConfirmData: TaskPayload | null = null;
  adminStatusOldStatus = '';
  adminStatusNewStatus = '';
  adminStatusConfirmError = '';

  taskForm!: FormGroup<{
    title: FormControl<string>;
    description: FormControl<string>;
    assignedUserId: FormControl<number>;
    assignedByUserId: FormControl<number>;
    dueDate: FormControl<string>;
    status: FormControl<string>;
    priority: FormControl<string>;
    orderId: FormControl<number | null>;
    productionJobId: FormControl<number | null>;
    locationId: FormControl<number | null>;
  }>;

  constructor(
    private taskService: TaskService,
    private orderService: OrderService,
    private productionJobService: ProductionJobService,
    private stockLocationService: StockLocationService,
    private requestService: RequestService,
    private userService: UserService,
    private authService: AuthService,
    private activityLogService: ActivityLogService,
    private route: ActivatedRoute,
    private router: Router,
    private exportService: ExportService,
    private cdr: ChangeDetectorRef,
    private fb: FormBuilder,
  ) {
    this.taskForm = new FormGroup({
      title: this.fb.nonNullable.control('', [Validators.required]),
      description: this.fb.nonNullable.control('', [Validators.required]),
      assignedUserId: this.fb.nonNullable.control(1, [Validators.required]),
      assignedByUserId: this.fb.nonNullable.control(1, [Validators.required]),
      dueDate: this.fb.nonNullable.control('', [Validators.required]),
      status: this.fb.nonNullable.control('Not Started', [Validators.required]),
      priority: this.fb.nonNullable.control('Medium', [Validators.required]),
      orderId: this.fb.control<number | null>(null),
      productionJobId: this.fb.control<number | null>(null),
      locationId: this.fb.control<number | null>(null, [Validators.required]),
    });

    this.taskForm.controls.productionJobId.valueChanges.subscribe(() => {
      this.handleProductionJobSelectionChange();
    });
    this.taskForm.controls.orderId.valueChanges.subscribe(() => {
      if (!this.isSyncingProductionOrder) {
        this.syncTaskLocationToLinkedRecord();
      }
    });
    this.taskForm.controls.assignedUserId.valueChanges.subscribe(() => {
      this.syncTaskLocationToAssignee();
    });
  }

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();
    this.route.queryParamMap.subscribe((params) => {
      const focusId = Number(params.get('focus'));
      this.focusedTaskId = Number.isInteger(focusId) && focusId > 0 ? focusId : null;

      if (this.focusedTaskId !== null) {
        this.selectedStatus = 'All';
        this.selectedPriority = 'All';
        this.selectedProductionJobStatus = 'All';
        this.searchTerm = '';
        this.expandedTaskId = this.focusedTaskId;
        this.focusNotice = '';
      }

      this.cdr.detectChanges();
    });
    this.loadPageData();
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
    return this.showAddForm && !this.isSaving && this.taskForm.dirty;
  }

  getTodayDate(): string {
    return new Date().toISOString().split('T')[0];
  }

  get isAdmin(): boolean {
    return this.currentUser?.role === 'Admin';
  }

  get isManager(): boolean {
    return this.currentUser?.role === 'Manager';
  }

  get isWorker(): boolean {
    return this.currentUser?.role === 'Worker';
  }

  get isSales(): boolean {
    return this.currentUser?.role === 'Sales';
  }

  get canCreateTasks(): boolean {
    return (
      this.authService.canEditModule('tasks') &&
      (this.isAdmin || this.isManager || this.isSales)
    );
  }

  get canFilterByProductionJob(): boolean {
    return this.canCreateTasks;
  }

  get selectableOrders(): Order[] {
    const selectedOrderId = this.taskForm.getRawValue().orderId;
    const originalDirectOrderId = this.getEditingTaskDirectOrderId();

    return this.orders.filter(
      (order) =>
        this.canDirectlyLinkOrder(order) ||
        order.id === selectedOrderId ||
        order.id === originalDirectOrderId,
    );
  }

  get selectableProductionJobs(): ProductionJob[] {
    const selectedProductionJobId = this.taskForm.getRawValue().productionJobId;

    return this.productionJobs.filter(
      (productionJob) =>
        this.canLinkProductionJob(productionJob) || productionJob.id === selectedProductionJobId,
    );
  }

  get assignableUsers(): User[] {
    if (this.isAdmin) {
      return this.users;
    }

    if (this.isManager) {
      return this.users.filter((user) => ['Worker', 'Sales'].includes(user.role));
    }

    if (this.isSales) {
      return this.users.filter(
        (user) => user.role === 'Worker' && this.getAssignableTaskLocationsForUser(user).length > 0,
      );
    }

    return [];
  }

  get selectedAssignedUser(): User | null {
    const assignedUserId = Number(this.taskForm.getRawValue().assignedUserId);

    return this.users.find((user) => user.id === assignedUserId) ?? null;
  }

  get taskLocationOptions(): StockLocation[] {
    const assignedUser = this.selectedAssignedUser;

    if (!assignedUser) {
      return [];
    }

    return this.getAssignableTaskLocationsForUser(assignedUser);
  }

  get isTaskLocationLocked(): boolean {
    return this.taskLocationOptions.length === 1;
  }

  getTaskLocationHelperText(): string {
    if (!this.selectedAssignedUser) {
      return 'Select an assigned user before choosing task location.';
    }

    if (this.isTaskLocationLocked) {
      return this.isSales
        ? 'Location is locked because this is the only shared task location.'
        : 'Location is locked because this user has one assigned location.';
    }

    if (this.getTaskUserLocationIds(this.selectedAssignedUser).length === 0) {
      return 'This user has no assigned locations, so all locations are available for Tasks only.';
    }

    if (this.isSales) {
      return 'Only locations shared with the selected worker are available.';
    }

    return 'Choose one of the assigned user task locations.';
  }

  private normalizeId(value: unknown): number | null {
    const normalized = Number(value);

    return Number.isInteger(normalized) && normalized > 0 ? normalized : null;
  }

  private getTaskUserLocationIds(user: User | null): number[] {
    if (!user) {
      return [];
    }

    const rawIds = [
      ...(user.assignedLocationIds ?? []),
      ...(user.assignedLocations ?? []).map((location) => location.id),
    ];

    return Array.from(
      new Set(
        rawIds
          .map((locationId) => this.normalizeId(locationId))
          .filter((locationId): locationId is number => locationId !== null),
      ),
    );
  }

  private getUserTaskLocationScope(user: User | null): StockLocation[] {
    if (!user) {
      return [];
    }

    const assignedLocationIds = this.getTaskUserLocationIds(user);

    if (assignedLocationIds.length === 0) {
      return this.stockLocations;
    }

    return this.stockLocations.filter((location) => assignedLocationIds.includes(location.id));
  }

  private getAssignableTaskLocationsForUser(assignedUser: User): StockLocation[] {
    const assignedUserLocations = this.getUserTaskLocationScope(assignedUser);

    if (!this.isSales || !this.currentUser) {
      return assignedUserLocations;
    }

    const currentUserLocations = this.getUserTaskLocationScope(this.currentUser);
    const currentUserLocationIds = new Set(currentUserLocations.map((location) => location.id));

    return assignedUserLocations.filter((location) => currentUserLocationIds.has(location.id));
  }

  private syncTaskLocationToAssignee(): void {
    const options = this.taskLocationOptions;
    const currentLocationId = Number(this.taskForm.controls.locationId.value);

    if (options.length === 0) {
      this.taskForm.controls.locationId.patchValue(null, { emitEvent: false });
      return;
    }

    if (
      options.length === 1 ||
      !options.some((location) => location.id === currentLocationId)
    ) {
      this.taskForm.controls.locationId.patchValue(options[0].id, { emitEvent: false });
    }

    this.syncTaskLocationToLinkedRecord();
  }

  private canDirectlyLinkOrder(order: Order): boolean {
    return ['Pending', 'Pending Production', 'In Production'].includes(
      this.getOrderWorkflowStatus(order),
    );
  }

  private canLinkProductionJob(productionJob: ProductionJob): boolean {
    return ['Pending', 'In Progress'].includes(productionJob.status);
  }

  private getOrderWorkflowStatus(order: Order): string {
    return order.visibleStatus || order.status;
  }

  private getEditingTaskDirectOrderId(): number | null {
    if (!this.isEditMode || this.editingTaskId === null) {
      return null;
    }

    const editingTask = this.tasks.find((task) => task.id === this.editingTaskId);

    if (!editingTask || editingTask.productionJobId != null) {
      return null;
    }

    return editingTask.orderId ?? null;
  }

  canViewTask(task: Task): boolean {
    if (!this.currentUser) {
      return false;
    }

    if (this.isAdmin) {
      return true;
    }

    return (
      task.assignedUserId === this.currentUser.id ||
      task.assignedByUserId === this.currentUser.id
    );
  }

  canEditTask(task: Task): boolean {
    if (!this.authService.canEditModule('tasks')) {
      return false;
    }

    if (this.isAdmin) {
      return true;
    }

    if (this.isManager || this.isSales) {
      return task.assignedByUserId === this.currentUser?.id;
    }

    return false;
  }

  canDeleteTask(task: Task): boolean {
    if (!this.authService.canEditModule('tasks')) {
      return false;
    }

    if (this.isAdmin) {
      return true;
    }

    if (this.isManager || this.isSales) {
      return task.assignedByUserId === this.currentUser?.id;
    }

    return false;
  }

  canProcessTask(task: Task): boolean {
    return (
      this.authService.canEditModule('tasks') &&
      task.assignedUserId === this.currentUser?.id
    );
  }

  canDirectlyReopenTask(task: Task): boolean {
    return !this.hasCompletedLinkedObject(task);
  }

  hasCompletedLinkedObject(task: Task): boolean {
    const productionJob = this.getProductionJobById(task.productionJobId);

    if (productionJob?.status === 'Completed') {
      return true;
    }

    if (task.productionJobId == null) {
      return this.getRelatedOrderForTask(task)?.status === 'Completed';
    }

    return false;
  }

  openTaskProcessModal(
    task: Task,
    action: 'start' | 'complete' | 'undo' | 'reopen' | 'request-reopen',
  ): void {
    if (!this.canProcessTask(task)) {
      return;
    }

    this.processTaskTarget = task;
    this.processTaskAction = action;
    this.processTaskReason =
      action === 'request-reopen'
        ? 'More work is needed on this task, but the linked record is completed.'
        : '';
    this.processTaskError = '';
    if (action === 'request-reopen') {
      this.loadTaskRequests(task.id);
    }
    this.cdr.detectChanges();
  }

  closeTaskProcessModal(): void {
    if (this.processTaskLoadingId !== null) {
      return;
    }

    this.processTaskTarget = null;
    this.processTaskAction = null;
    this.processTaskReason = '';
    this.processTaskError = '';
    this.cdr.detectChanges();
  }

  getTaskProcessModalTitle(): string {
    switch (this.processTaskAction) {
      case 'start':
        return 'Start task';
      case 'complete':
        return 'Complete task';
      case 'undo':
        return 'Undo task progress';
      case 'reopen':
        return 'Re-open task';
      case 'request-reopen':
        return 'Request related record re-open';
      default:
        return 'Task action';
    }
  }

  getTaskProcessModalMessage(): string {
    const title = this.processTaskTarget?.title ?? 'this task';

    switch (this.processTaskAction) {
      case 'start':
        return `Start "${title}" and move it to In Progress?`;
      case 'complete':
        return `Mark "${title}" as Completed?`;
      case 'undo':
        return `Move "${title}" back to Not Started?`;
      case 'reopen':
        return `Re-open "${title}" and move it back to In Progress?`;
      case 'request-reopen':
        return `The linked order or production job is Completed. Send a request so the related record can be reviewed before this task is reopened.`;
      default:
        return '';
    }
  }

  getTaskProcessConfirmLabel(): string {
    switch (this.processTaskAction) {
      case 'start':
        return 'Start Task';
      case 'complete':
        return 'Complete Task';
      case 'undo':
        return 'Undo to Not Started';
      case 'reopen':
        return 'Re-open Task';
      case 'request-reopen':
        return 'Send Request';
      default:
        return 'Confirm';
    }
  }

  confirmTaskProcessAction(): void {
    if (!this.processTaskTarget || !this.processTaskAction) {
      return;
    }

    if (this.processTaskAction === 'request-reopen') {
      this.sendTaskProcessReopenRequest();
      return;
    }

    this.processTaskLoadingId = this.processTaskTarget.id;
    this.processTaskError = '';
    this.cdr.detectChanges();

    this.getTaskProcessRequest(this.processTaskTarget.id, this.processTaskAction).subscribe({
      next: () => {
        this.processTaskLoadingId = null;
        this.closeTaskProcessModal();
        this.loadPageData();
      },
      error: (error) => {
        this.processTaskLoadingId = null;
        this.processTaskError = getApiErrorMessage(error, 'Could not update this task.');
        this.cdr.detectChanges();
      },
    });
  }

  private getTaskProcessRequest(
    taskId: number,
    action: 'start' | 'complete' | 'undo' | 'reopen' | 'request-reopen',
  ): Observable<Task> {
    switch (action) {
      case 'start':
        return this.taskService.startTask(taskId);
      case 'reopen':
        return this.taskService.reopenTask(taskId);
      case 'complete':
        return this.taskService.completeTask(taskId);
      case 'undo':
        return this.taskService.undoTaskStart(taskId);
      default:
        throw new Error('Unsupported task action.');
    }
  }

  private sendTaskProcessReopenRequest(): void {
    if (!this.processTaskTarget) {
      return;
    }

    const message = this.processTaskReason.trim();

    if (!message) {
      this.processTaskError = 'Add a short reason before sending the request.';
      this.cdr.detectChanges();
      return;
    }

    this.processTaskLoadingId = this.processTaskTarget.id;
    this.processTaskError = '';
    this.cdr.detectChanges();

    this.requestService
      .createRequest({
        type: 'TaskReopen',
        relatedTaskId: this.processTaskTarget.id,
        message,
      })
      .subscribe({
        next: () => {
          const taskId = this.processTaskTarget?.id;
          this.processTaskLoadingId = null;
          this.closeTaskProcessModal();
          if (taskId != null) {
            this.loadTaskRequests(taskId);
          }
          this.loadPageData();
        },
        error: (error) => {
          this.processTaskLoadingId = null;
          this.processTaskError = getApiErrorMessage(error, 'Could not send this request.');
          this.cdr.detectChanges();
        },
      });
  }

  toggleTaskDetails(taskId: number): void {
    this.expandedTaskId = this.expandedTaskId === taskId ? null : taskId;
    if (this.expandedTaskId === taskId) {
      this.loadTaskActivity(taskId);
      this.loadTaskRequests(taskId);
    }
  }

  loadTaskActivity(taskId: number): void {
    this.loadingActivityTaskIds.add(taskId);

    this.activityLogService.getEntityActivity('task', taskId, 10).subscribe({
      next: (activities) => {
        this.activityByTaskId.set(taskId, [...activities]);
        this.loadingActivityTaskIds.delete(taskId);
        this.cdr.detectChanges();
      },
      error: () => {
        this.activityByTaskId.set(taskId, []);
        this.loadingActivityTaskIds.delete(taskId);
        this.cdr.detectChanges();
      },
    });
  }

  getTaskActivity(taskId: number): ActivityLogEntry[] {
    return this.activityByTaskId.get(taskId) ?? [];
  }

  isTaskActivityLoading(taskId: number): boolean {
    return this.loadingActivityTaskIds.has(taskId);
  }

  loadTaskRequests(taskId: number): void {
    this.loadingRequestTaskIds.add(taskId);

    this.requestService.getRelatedRequests('task', taskId, 5).subscribe({
      next: (requests) => {
        this.requestsByTaskId.set(taskId, [...requests]);
        this.loadingRequestTaskIds.delete(taskId);
        this.cdr.detectChanges();
      },
      error: () => {
        this.requestsByTaskId.set(taskId, []);
        this.loadingRequestTaskIds.delete(taskId);
        this.cdr.detectChanges();
      },
    });
  }

  getTaskRequests(taskId: number): AppRequest[] {
    return this.requestsByTaskId.get(taskId) ?? [];
  }

  isTaskRequestsLoading(taskId: number): boolean {
    return this.loadingRequestTaskIds.has(taskId);
  }

  getPendingTaskRequest(taskId: number): AppRequest | null {
    return this.getTaskRequests(taskId).find((request) => request.status === 'Pending') ?? null;
  }

  getRejectedTaskRequest(taskId: number): AppRequest | null {
    return this.getTaskRequests(taskId).find((request) => request.status === 'Rejected') ?? null;
  }

  getApprovedTaskRequest(taskId: number): AppRequest | null {
    return this.getTaskRequests(taskId).find((request) => request.status === 'Approved') ?? null;
  }

  hasPendingTaskReopenRequest(task: Task): boolean {
    return this.getPendingTaskRequest(task.id) !== null;
  }

  hasRejectedTaskReopenRequest(task: Task): boolean {
    return this.getRejectedTaskRequest(task.id) !== null;
  }

  shouldShowRequestReopenButton(task: Task): boolean {
    return (
      task.status === 'Completed' &&
      !this.canDirectlyReopenTask(task) &&
      !this.canManageLinkedCompletedObject(task) &&
      !this.hasPendingTaskReopenRequest(task) &&
      !this.hasRejectedTaskReopenRequest(task)
    );
  }

  shouldShowLinkedRecordGuidance(task: Task): boolean {
    return (
      task.status === 'Completed' &&
      !this.canDirectlyReopenTask(task) &&
      this.canManageLinkedCompletedObject(task) &&
      !this.hasPendingTaskReopenRequest(task) &&
      !this.hasRejectedTaskReopenRequest(task)
    );
  }

  private canManageLinkedCompletedObject(task: Task): boolean {
    if (this.isAdmin || this.isManager) {
      return true;
    }

    const order = this.getRelatedOrderForTask(task);

    return this.isSales && order?.createdByUserId === this.currentUser?.id;
  }

  getTaskReopenRecipientName(task: Task | null): string {
    if (!task) {
      return 'the reviewer';
    }

    if (task.assignedByUserId !== this.currentUser?.id) {
      return this.getAssignedByUserName(task.assignedByUserId);
    }

    const reviewer = this.users.find(
      (user) =>
        user.id !== this.currentUser?.id &&
        user.status === 'Active' &&
        ['Admin', 'Manager'].includes(user.role),
    );

    return reviewer?.name ?? 'an Admin or Manager reviewer';
  }

  getTaskLinkedObjectSummary(task: Task | null): string {
    if (!task) {
      return '-';
    }

    const productionJob = this.getProductionJobById(task.productionJobId);

    if (productionJob?.status === 'Completed') {
      return `Production Job ${productionJob.jobNumber} (${productionJob.status})`;
    }

    const order = this.getRelatedOrderForTask(task);

    if (order?.status === 'Completed') {
      return `Order ${order.orderNumber} (${order.status})`;
    }

    if (productionJob) {
      return `Production Job ${productionJob.jobNumber} (${productionJob.status})`;
    }

    if (order) {
      return `Order ${order.orderNumber} (${order.status})`;
    }

    return '-';
  }

  openRequestDetails(requestId: number): void {
    this.router.navigate(['/requests'], { queryParams: { focus: requestId } });
  }

  getRequestStatusMessage(request: AppRequest): string {
    if (request.status === 'Approved') {
      return 'This request was approved.';
    }

    if (request.status === 'Rejected') {
      return 'This request was rejected.';
    }

    return 'This request is still waiting for review.';
  }

  getRequestDate(request: AppRequest): string {
    const date = new Date(request.createdAt);

    if (Number.isNaN(date.getTime())) {
      return request.createdAt;
    }

    return date.toLocaleString();
  }

  isFocusedTask(taskId: number): boolean {
    return this.focusedTaskId === taskId;
  }

  private updateFocusedTaskState(): void {
    if (this.focusedTaskId === null) {
      this.focusNotice = '';
      return;
    }

    const focusedTask = this.tasks.find(
      (task) => task.id === this.focusedTaskId && this.canViewTask(task),
    );

    if (!focusedTask) {
      this.expandedTaskId = null;
      this.focusNotice =
        'The task you opened is no longer available or you do not have access to it.';
      return;
    }

    this.focusNotice = '';
  }

  getOrderLabel(orderId: number | null): string {
    if (orderId === null) {
      return 'No order';
    }

    const order = this.orders.find((item) => item.id === orderId);

    if (!order) {
      return `Order #${orderId}`;
    }

    return `${order.orderNumber} - ${order.customerName}`;
  }

  getProductionJobLabel(productionJobId: number | null | undefined): string {
    if (productionJobId === null || productionJobId === undefined) {
      return '-';
    }

    const productionJob = this.productionJobs.find((item) => item.id === productionJobId);

    if (!productionJob) {
      return `Production Job #${productionJobId}`;
    }

    return productionJob.jobNumber;
  }

  getProductionJobStatus(productionJobId: number | null | undefined): string | null {
    if (productionJobId === null || productionJobId === undefined) {
      return null;
    }

    const productionJob = this.productionJobs.find((item) => item.id === productionJobId);

    return productionJob?.status ?? null;
  }

  getTaskOrderNumber(task: Task): string {
    if (task.orderId == null) {
      return 'No related order';
    }

    const productionJob = this.getProductionJobById(task.productionJobId);

    if (productionJob?.orderId === task.orderId) {
      return productionJob.orderNumber;
    }

    const order = this.orders.find((item) => item.id === task.orderId);

    return order?.orderNumber ?? `Order #${task.orderId}`;
  }

  getTaskProductionJobNumber(task: Task): string {
    if (task.productionJobId == null) {
      return 'No production job';
    }

    return this.getProductionJobLabel(task.productionJobId);
  }

  getTaskProductionJobStatus(task: Task): string {
    if (task.productionJobId == null) {
      return 'No production job';
    }

    return this.getProductionJobStatus(task.productionJobId) ?? '-';
  }

  getTaskLinkPathSummary(task: Task): string {
    if (task.productionJobId != null) {
      return 'Production job and order';
    }

    if (task.orderId != null) {
      return 'Order only';
    }

    return 'No connected order or production job';
  }

  getTaskOrderStatus(task: Task): string {
    return this.getRelatedOrderForTask(task)?.status ?? '-';
  }

  getTaskProductionDueDate(task: Task): string {
    if (task.productionJobId == null) {
      return '-';
    }

    return this.getProductionJobById(task.productionJobId)?.dueDate ?? '-';
  }

  getTaskDueDateParentNote(task: Task): string {
    if (task.productionJobId == null) {
      return 'No production due date applies because this task is not connected to production.';
    }

    return `Production due date is ${this.getTaskProductionDueDate(task)}. Task due date cannot be later than this date.`;
  }

  getTaskLockReasonNote(task: Task): string {
    const productionJob = this.getProductionJobById(task.productionJobId);
    const relatedOrder = this.getRelatedOrderForTask(task);

    if (productionJob?.status === 'Completed') {
      return 'This action is not allowed because the production job is completed.';
    }

    if (task.productionJobId == null && relatedOrder?.status === 'Completed') {
      return 'This action is not allowed because the order is completed.';
    }

    if (relatedOrder?.status === 'Completed') {
      return 'Please review carefully: this task is connected to a completed order.';
    }

    return '';
  }

  getTaskLinkageNote(task: Task): string {
    if (task.productionJobId != null) {
      return 'The order is filled automatically from the selected production job.';
    }

    if (task.orderId != null) {
      return 'This task is connected to the order only.';
    }

    return 'This task is not connected to an order or production job.';
  }

  getProductionJobOrderLockMessage(): string {
    return 'Order is filled automatically from the selected production job.';
  }

  getSelectedProductionJobDueDate(): string | null {
    return this.getSelectedProductionJob()?.dueDate ?? null;
  }

  isTaskDueDateLaterThanProductionJob(): boolean {
    const taskData = this.taskForm.getRawValue();
    const productionJob = this.getSelectedProductionJob();

    return !!productionJob && !!taskData.dueDate && taskData.dueDate > productionJob.dueDate;
  }

  getTaskDueDateProductionJobMessage(): string {
    const productionJob = this.getSelectedProductionJob();

    if (!productionJob) {
      return '';
    }

    return `Task due date must be on or before ${productionJob.dueDate} for ${productionJob.jobNumber}.`;
  }

  getSelectedOrderNumber(): string {
    const order = this.getSelectedOrder();

    if (!order) {
      return '-';
    }

    return order.orderNumber;
  }

  getSelectedOrderStatus(): string {
    const order = this.getSelectedOrder();

    if (!order) {
      return 'No order selected';
    }

    return order.status;
  }

  getSelectedProductionJobNumber(): string {
    return this.getSelectedProductionJob()?.jobNumber ?? '-';
  }

  getSelectedProductionJobStatus(): string {
    return this.getSelectedProductionJob()?.status ?? 'No production job selected';
  }

  getSelectedProductionJobParentOrderNumber(): string {
    return this.getSelectedProductionJob()?.orderNumber ?? '-';
  }

  getSelectedProductionJobParentOrderStatus(): string {
    const productionJob = this.getSelectedProductionJob();

    if (!productionJob) {
      return 'No production job selected';
    }

    const order = this.orders.find((item) => item.id === productionJob.orderId);

    return order?.status ?? '-';
  }

  hasSelectedProductionJob(): boolean {
    return this.taskForm.getRawValue().productionJobId != null;
  }

  hasSelectedParentLink(): boolean {
    const taskData = this.taskForm.getRawValue();

    return taskData.orderId != null || taskData.productionJobId != null;
  }

  private getSelectedOrder(): Order | undefined {
    const orderId = this.taskForm.getRawValue().orderId;

    if (orderId == null) {
      return undefined;
    }

    return this.orders.find((item) => item.id === orderId);
  }

  private getSelectedProductionJob(): ProductionJob | undefined {
    return this.getProductionJobById(this.taskForm.getRawValue().productionJobId);
  }

  private getSelectedLinkedLocationId(): number | null {
    const productionJob = this.getSelectedProductionJob();

    if (productionJob?.outputLocationId != null) {
      return productionJob.outputLocationId;
    }

    if (productionJob?.materialSourceLocationId != null) {
      return productionJob.materialSourceLocationId;
    }

    return this.getSelectedOrder()?.fulfillmentLocationId ?? null;
  }

  private syncTaskLocationToLinkedRecord(): void {
    const linkedLocationId = this.getSelectedLinkedLocationId();

    if (linkedLocationId == null) {
      return;
    }

    if (this.taskLocationOptions.some((location) => location.id === linkedLocationId)) {
      this.taskForm.controls.locationId.patchValue(linkedLocationId, { emitEvent: false });
    }
  }

  private getProductionJobById(
    productionJobId: number | null | undefined,
  ): ProductionJob | undefined {
    if (productionJobId === null || productionJobId === undefined) {
      return undefined;
    }

    return this.productionJobs.find((item) => item.id === productionJobId);
  }

  private getProductionOrderAlignmentMessage(productionJob: ProductionJob): string {
    return `Production job ${productionJob.jobNumber} belongs to ${productionJob.orderNumber}. The related order will be changed to match this production job. Continue?`;
  }

  private rememberProductionJobSelection(): void {
    this.previousProductionJobId = this.taskForm.getRawValue().productionJobId ?? null;
  }

  private applyProductionJobOrderControl(): void {
    const productionJobId = this.taskForm.getRawValue().productionJobId;

    if (productionJobId != null) {
      this.taskForm.controls.orderId.disable({ emitEvent: false });
      return;
    }

    if (this.canCreateTasks) {
      this.taskForm.controls.orderId.enable({ emitEvent: false });
    }
  }

  private alignOrderToSelectedProductionJob(warnOnConflict: boolean): boolean {
    const taskData = this.taskForm.getRawValue();
    const productionJob = this.getProductionJobById(taskData.productionJobId);

    if (!productionJob) {
      this.applyProductionJobOrderControl();
      this.rememberProductionJobSelection();
      return true;
    }

    if (warnOnConflict && taskData.orderId != null && taskData.orderId !== productionJob.orderId) {
      const confirmed = window.confirm(this.getProductionOrderAlignmentMessage(productionJob));

      if (!confirmed) {
        return false;
      }
    }

    this.taskForm.patchValue({ orderId: productionJob.orderId }, { emitEvent: false });
    this.syncTaskLocationToLinkedRecord();
    this.applyProductionJobOrderControl();
    this.rememberProductionJobSelection();
    return true;
  }

  private handleProductionJobSelectionChange(): void {
    if (this.isSyncingProductionOrder) {
      return;
    }

    const currentOrderId = this.taskForm.getRawValue().orderId ?? null;

    if (!this.alignOrderToSelectedProductionJob(true)) {
      this.isSyncingProductionOrder = true;
      this.taskForm.patchValue(
        {
          orderId: currentOrderId,
          productionJobId: this.previousProductionJobId,
        },
        { emitEvent: false },
      );
      this.isSyncingProductionOrder = false;
      this.applyProductionJobOrderControl();
    }

    this.cdr.detectChanges();
  }

  private getRelatedOrderForTask(task: Task): Order | undefined {
    const productionJob = this.getProductionJobById(task.productionJobId);
    const orderId = productionJob?.orderId ?? task.orderId;

    if (orderId == null) {
      return undefined;
    }

    return this.orders.find((order) => order.id === orderId);
  }

  getUncompleteTaskConfirmationMessage(task: Task, nextStatus: string): string {
    const relatedOrder = this.getRelatedOrderForTask(task);
    const productionJob = this.getProductionJobById(task.productionJobId);

    if (relatedOrder?.status === 'Completed') {
      if (productionJob) {
        return `Change task "${task.title}" from Completed to ${nextStatus}? This task is connected through production job ${productionJob.jobNumber} to completed order ${relatedOrder.orderNumber}. Reopening it should only be done intentionally.`;
      }

      return `Change task "${task.title}" from Completed to ${nextStatus}? This task belongs to completed order ${relatedOrder.orderNumber}. Reopening it should only be done intentionally.`;
    }

    return `Change task "${task.title}" from Completed to ${nextStatus}? This reverses a completed task status and should only be done intentionally.`;
  }

  canShowReopenRequestAction(): boolean {
    return (
      this.isEditMode &&
      this.editingTaskId !== null &&
      this.blockedReopenTaskId === this.editingTaskId
    );
  }

  openReopenRequestForm(): void {
    if (!this.canShowReopenRequestAction() || this.editingTaskId === null) {
      return;
    }

    this.requestFormTaskId = this.editingTaskId;
    this.requestError = '';
    this.requestSuccess = '';

    if (!this.requestMessage.trim()) {
      this.requestMessage = 'More work is needed on this task.';
    }

    this.cdr.detectChanges();
  }

  cancelReopenRequestForm(): void {
    this.requestFormTaskId = null;
    this.requestError = '';
    this.cdr.detectChanges();
  }

  sendReopenRequest(): void {
    if (this.requestFormTaskId === null || this.isSendingRequest) {
      return;
    }

    const message = this.requestMessage.trim();

    if (!message) {
      this.requestError = 'Add a short reason before sending the request.';
      this.cdr.detectChanges();
      return;
    }

    this.requestError = '';
    this.requestSuccess = '';
    this.isSendingRequest = true;
    this.cdr.detectChanges();

    this.requestService
      .createRequest({
        type: 'TaskReopen',
        relatedTaskId: this.requestFormTaskId,
        message,
      })
      .subscribe({
        next: () => {
          this.isSendingRequest = false;
          this.requestFormTaskId = null;
          this.requestMessage = '';
          this.requestSuccess = 'Request sent for review.';
          this.cdr.detectChanges();
        },
        error: (error) => {
          this.isSendingRequest = false;
          this.requestError = getApiErrorMessage(error, 'Could not send this request.');
          this.cdr.detectChanges();
        },
      });
  }

  getAssignedUserName(assignedUserId: number): string {
    const user = this.users.find((item) => item.id === assignedUserId);

    if (!user) {
      return `User #${assignedUserId}`;
    }

    return user.name;
  }

  getAssignedByUserName(assignedByUserId: number): string {
    const user = this.users.find((item) => item.id === assignedByUserId);

    if (!user) {
      return `User #${assignedByUserId}`;
    }

    return user.name;
  }

  loadPageData(): void {
    this.isLoading = true;
    this.loadError = '';

    forkJoin({
      tasks: this.taskService.getTasks(),
      orders: this.orderService.getOrders(),
      productionJobs: this.productionJobService.getProductionJobs(),
      stockLocations: this.stockLocationService.getLocationLookup(),
      users: this.userService.getUserLookup(),
    }).subscribe({
      next: ({ tasks, orders, productionJobs, stockLocations, users }) => {
        this.tasks = [...tasks];
        this.orders = [...orders].sort((a, b) => b.id - a.id);
        this.productionJobs = [...productionJobs].sort((a, b) => b.id - a.id);
        this.stockLocations = [...stockLocations].sort((a, b) => a.name.localeCompare(b.name));
        this.users = [...users].sort((a, b) => a.name.localeCompare(b.name));
        const freshCurrentUser = this.users.find((user) => user.id === this.currentUser?.id);
        if (freshCurrentUser && this.currentUser) {
          this.currentUser = { ...this.currentUser, ...freshCurrentUser };
        }
        this.normalizeSelectedLocationTabs();
        this.syncTaskLocationToAssignee();
        this.updateFocusedTaskState();
        this.isLoading = false;
        if (this.expandedTaskId !== null) {
          this.loadTaskActivity(this.expandedTaskId);
          this.loadTaskRequests(this.expandedTaskId);
        }
        this.tasks
          .filter((task) => task.status === 'Completed' && this.hasCompletedLinkedObject(task))
          .forEach((task) => this.loadTaskRequests(task.id));
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.handleLoadError(error, 'Failed to load tasks page.');
      },
    });
  }

  get filteredTasks(): Task[] {
    const term = this.searchTerm.toLowerCase().trim();

    return this.tasks
      .filter((task) => this.canViewTask(task))
      .filter((task) => {
        const matchesSearch =
          !term ||
          task.title.toLowerCase().includes(term) ||
          task.description.toLowerCase().includes(term) ||
          this.getAssignedUserName(task.assignedUserId).toLowerCase().includes(term) ||
          this.getAssignedByUserName(task.assignedByUserId).toLowerCase().includes(term) ||
          task.status.toLowerCase().includes(term) ||
          task.priority.toLowerCase().includes(term) ||
          this.getTaskLocationName(task).toLowerCase().includes(term) ||
          this.getOrderLabel(task.orderId).toLowerCase().includes(term) ||
          this.getProductionJobLabel(task.productionJobId).toLowerCase().includes(term);

        const matchesStatus = this.selectedStatus === 'All' || task.status === this.selectedStatus;

        const matchesPriority =
          this.selectedPriority === 'All' || task.priority === this.selectedPriority;

        const matchesProductionJob =
          this.selectedProductionJobStatus === 'All' ||
          (this.selectedProductionJobStatus === 'No Production Job' &&
            task.productionJobId == null) ||
          this.getProductionJobStatus(task.productionJobId) === this.selectedProductionJobStatus;

        return matchesSearch && matchesStatus && matchesPriority && matchesProductionJob;
      });
  }

  get adminVisibleTasks(): Task[] {
    return this.filterTasksByLocation(this.filteredTasks, this.selectedAdminLocationTab);
  }

  get assignedToMeTasks(): Task[] {
    const currentUserId = this.currentUser?.id;
    return this.filterTasksByLocation(
      this.filteredTasks.filter((task) => task.assignedUserId === currentUserId),
      this.selectedAssignedToMeLocationTab,
    );
  }

  get assignedByMeTasks(): Task[] {
    const currentUserId = this.currentUser?.id;
    return this.filterTasksByLocation(
      this.filteredTasks.filter(
        (task) => task.assignedByUserId === currentUserId && task.assignedUserId !== currentUserId,
      ),
      this.selectedAssignedByMeLocationTab,
    );
  }

  get adminLocationTabs(): Array<{ id: number | 'All' | 'Unassigned'; name: string }> {
    return [
      { id: 'All', name: 'All locations' },
      ...this.stockLocations.map((location) => ({ id: location.id, name: location.name })),
      { id: 'Unassigned', name: 'Unassigned location' },
    ];
  }

  get userLocationTabs(): Array<{ id: number | 'All' | 'Unassigned'; name: string }> {
    const assignedIds = this.getTaskUserLocationIds(this.currentUser);
    const assignedLocations = this.stockLocations.filter((location) =>
      assignedIds.includes(location.id),
    );

    if (assignedLocations.length === 0) {
      return [
        { id: 'All', name: 'All locations' },
        { id: 'Unassigned', name: 'Unassigned location' },
      ];
    }

    return [
      ...assignedLocations.map((location) => ({ id: location.id, name: location.name })),
      { id: 'Unassigned', name: 'Unassigned location' },
    ];
  }

  getTaskLocationId(task: Task): number | null {
    if (task.locationId != null) {
      return task.locationId;
    }

    const productionJob = this.getProductionJobById(task.productionJobId);

    if (productionJob?.outputLocationId != null) {
      return productionJob.outputLocationId;
    }

    if (productionJob?.materialSourceLocationId != null) {
      return productionJob.materialSourceLocationId;
    }

    const order = this.getRelatedOrderForTask(task);

    return order?.fulfillmentLocationId ?? null;
  }

  getTaskLocationName(task: Task): string {
    const locationId = this.getTaskLocationId(task);

    if (locationId == null) {
      return 'Unassigned location';
    }

    return this.stockLocations.find((location) => location.id === locationId)?.name ?? `Location #${locationId}`;
  }

  getTaskTableColumnCount(showAssignedBy: boolean, showAssignedTo: boolean): number {
    return 9 + (showAssignedBy ? 1 : 0) + (showAssignedTo ? 1 : 0);
  }

  private filterTasksByLocation(
    tasks: Task[],
    selectedLocation: number | 'All' | 'Unassigned',
  ): Task[] {
    if (selectedLocation === 'All') {
      return tasks;
    }

    return tasks.filter((task) => {
      const locationId = this.getTaskLocationId(task);

      if (selectedLocation === 'Unassigned') {
        return locationId == null;
      }

      return locationId === selectedLocation;
    });
  }

  private normalizeSelectedLocationTabs(): void {
    if (this.isAdmin) {
      return;
    }

    const tabIds = this.userLocationTabs.map((tab) => tab.id);
    const fallbackTab = tabIds[0] ?? 'All';

    if (!tabIds.includes(this.selectedAssignedToMeLocationTab)) {
      this.selectedAssignedToMeLocationTab = fallbackTab;
    }

    if (!tabIds.includes(this.selectedAssignedByMeLocationTab)) {
      this.selectedAssignedByMeLocationTab = fallbackTab;
    }
  }

  exportTasks(): void {
    this.exportService.exportRows(
      'tasks',
      this.filteredTasks,
      [
        {
          label: 'Task',
          value: (task: Task) => task.title,
        },
        {
          label: 'Assigned to',
          value: (task: Task) => this.getAssignedUserName(task.assignedUserId),
        },
        {
          label: 'Assigned by',
          value: (task: Task) => this.getAssignedByUserName(task.assignedByUserId),
        },
        {
          label: 'Status',
          value: (task: Task) => task.status,
        },
        {
          label: 'Priority',
          value: (task: Task) => task.priority,
        },
        {
          label: 'Due date',
          value: (task: Task) => formatDisplayDate(task.dueDate),
        },
        {
          label: 'Location',
          value: (task: Task) => this.getTaskLocationName(task),
        },
        {
          label: 'Order',
          value: (task: Task) => this.getOrderLabel(task.orderId),
        },
        {
          label: 'Production job',
          value: (task: Task) => this.getProductionJobLabel(task.productionJobId),
        },
        {
          label: 'Production status',
          value: (task: Task) => this.getProductionJobStatus(task.productionJobId) ?? '-',
        },
        {
          label: 'Connection',
          value: (task: Task) => this.getTaskLinkPathSummary(task),
        },
      ],
    );
  }

  openTaskPrint(taskId: number): void {
    const printUrl = this.router.serializeUrl(this.router.createUrlTree(['/print/tasks', taskId]));

    window.open(printUrl, '_blank', 'noopener');
  }

  toggleAddForm(): void {
    if (!this.canCreateTasks) {
      return;
    }
    this.showAddForm = !this.showAddForm;
    this.formError = '';

    if (this.showAddForm) {
      this.isEditMode = false;
      this.editingTaskId = null;
      this.isSyncingProductionOrder = true;
      this.taskForm.reset(
        {
          title: '',
          description: '',
          assignedUserId: this.assignableUsers[0]?.id ?? this.users[0]?.id ?? 1,
          assignedByUserId: this.currentUser?.id ?? 1,
          dueDate: this.getTodayDate(),
          status: 'Not Started',
          priority: 'Medium',
          orderId: null,
          productionJobId: null,
          locationId: null,
        },
        { emitEvent: false },
      );
      this.alignOrderToSelectedProductionJob(false);
      this.syncTaskLocationToAssignee();
      this.isSyncingProductionOrder = false;

      this.applyTaskFormPermissions();
      this.rememberProductionJobSelection();
    } else {
      this.isEditMode = false;
      this.editingTaskId = null;
    }

    this.cdr.detectChanges();
  }

  startEdit(task: Task): void {
    if (!this.canEditTask(task)) {
      return;
    }
    this.showAddForm = true;
    this.isEditMode = true;
    this.editingTaskId = task.id;
    this.formError = '';
    this.clearReopenRequestState();

    this.isSyncingProductionOrder = true;
    this.taskForm.patchValue(
      {
        title: task.title,
        description: task.description,
        assignedUserId: task.assignedUserId,
        assignedByUserId: task.assignedByUserId,
        dueDate: task.dueDate,
        status: task.status,
        priority: task.priority ?? 'Medium',
        orderId: task.orderId ?? null,
        productionJobId: task.productionJobId ?? null,
        locationId: task.locationId ?? this.getTaskLocationId(task),
      },
      { emitEvent: false },
    );
    this.alignOrderToSelectedProductionJob(false);
    this.syncTaskLocationToAssignee();
    this.isSyncingProductionOrder = false;

    this.applyTaskFormPermissions();
    this.rememberProductionJobSelection();

    this.cdr.detectChanges();
  }

  applyTaskFormPermissions(): void {
    this.taskForm.enable();

    this.taskForm.controls.assignedByUserId.disable();

    const editingTask =
      this.isEditMode && this.editingTaskId !== null
        ? this.tasks.find((task) => task.id === this.editingTaskId)
        : null;
    const canManageFullForm =
      this.isAdmin ||
      this.isManager ||
      (this.isSales && (!editingTask || editingTask.assignedByUserId === this.currentUser?.id));

    if (canManageFullForm) {
      this.applyProductionJobOrderControl();
    } else {
      this.taskForm.controls.title.disable();
      this.taskForm.controls.description.disable();
      this.taskForm.controls.assignedUserId.disable();
      this.taskForm.controls.dueDate.disable();
      this.taskForm.controls.priority.disable();
      this.taskForm.controls.orderId.disable();
      this.taskForm.controls.productionJobId.disable();
      this.taskForm.controls.locationId.disable();
    }

    if (this.isEditMode && this.isAdmin) {
      this.taskForm.controls.status.enable();
    } else {
      this.taskForm.controls.status.disable();
    }
  }

  saveTask(): void {
    this.formError = '';
    this.clearReopenRequestState(false);

    if (this.taskForm.invalid) {
      this.taskForm.markAllAsTouched();
      this.cdr.detectChanges();
      return;
    }

    if (this.isTaskDueDateLaterThanProductionJob()) {
      this.taskForm.controls.dueDate.markAsTouched();
      this.formError = this.getTaskDueDateProductionJobMessage();
      this.cdr.detectChanges();
      return;
    }

    const taskData = this.taskForm.getRawValue();
    if (!this.isEditMode) {
      taskData.status = 'Not Started';
    }

    if (this.isEditMode && this.editingTaskId !== null) {
      const existingTask = this.tasks.find((task) => task.id === this.editingTaskId);

      if (
        this.isAdmin &&
        existingTask &&
        existingTask.status !== taskData.status
      ) {
        this.openAdminStatusConfirm(existingTask, taskData);
        return;
      }

      if (existingTask?.status === 'Completed' && taskData.status !== 'Completed') {
        this.checkReopenBeforeUpdatingTask(existingTask, taskData);
        return;
      }

      this.updateExistingTask(this.editingTaskId, taskData, existingTask);

      return;
    }

    this.isSaving = true;
    this.cdr.detectChanges();

    this.taskService.addTask(taskData).subscribe({
      next: () => {
        this.resetTaskFormState();
        this.cdr.detectChanges();
        this.loadPageData();
      },
      error: (error) => {
        this.handleSaveError(error, 'Something went wrong while saving the task.');
      },
    });
  }

  deleteTask(task: Task): void {
    if (!this.canDeleteTask(task)) {
      return;
    }
    const confirmed = window.confirm(`Are you sure you want to delete ${task.title}?`);

    if (!confirmed) {
      return;
    }

    this.deleteError = '';
    this.deletingTaskId = task.id;
    this.cdr.detectChanges();

    this.taskService.deleteTask(task.id).subscribe({
      next: () => {
        if (this.editingTaskId === task.id) {
          this.resetTaskFormState();
        }

        this.deletingTaskId = null;
        this.deleteError = '';
        this.cdr.detectChanges();
        this.loadPageData();
      },
      error: (error) => {
        this.deletingTaskId = null;
        this.deleteError = getApiErrorMessage(
          error,
          'Something went wrong while deleting the task.',
        );
        console.error('Error deleting task:', error);
        this.cdr.detectChanges();
      },
    });
  }

  private resetTaskFormState(): void {
    this.isSyncingProductionOrder = true;
    this.taskForm.reset(
      {
        title: '',
        description: '',
        assignedUserId: this.assignableUsers[0]?.id ?? this.users[0]?.id ?? 1,
        assignedByUserId: this.currentUser?.id ?? 1,
        dueDate: this.getTodayDate(),
        status: 'Not Started',
        priority: 'Medium',
        orderId: null,
        productionJobId: null,
        locationId: null,
      },
      { emitEvent: false },
    );
    this.alignOrderToSelectedProductionJob(false);
    this.syncTaskLocationToAssignee();
    this.isSyncingProductionOrder = false;

    this.showAddForm = false;
    this.isSaving = false;
    this.isEditMode = false;
    this.editingTaskId = null;
    this.formError = '';
    this.clearReopenRequestState();
    this.applyTaskFormPermissions();
    this.rememberProductionJobSelection();
  }

  private handleSaveError(
    error: any,
    fallbackMessage: string,
    existingTask?: Task,
    attemptedStatus?: string,
  ): void {
    this.isSaving = false;
    this.formError = getApiErrorMessage(error, fallbackMessage);
    if (
      existingTask?.status === 'Completed' &&
      attemptedStatus !== undefined &&
      attemptedStatus !== 'Completed' &&
      this.isBlockedReopenError(this.formError)
    ) {
      this.showBlockedReopenRequestStep(existingTask, this.formError);
      return;
    }

    this.cdr.detectChanges();
  }

  private checkReopenBeforeUpdatingTask(existingTask: Task, taskData: TaskPayload): void {
    this.isSaving = true;
    this.cdr.detectChanges();

    this.taskService.getTaskReopenCheck(existingTask.id).subscribe({
      next: (check) => {
        this.isSaving = false;

        if (check.blocked) {
          this.showBlockedReopenRequestStep(existingTask, check.message);
          return;
        }

        const confirmed = window.confirm(
          this.getUncompleteTaskConfirmationMessage(existingTask, taskData.status),
        );

        if (!confirmed) {
          this.taskForm.patchValue({ status: existingTask.status });
          this.cdr.detectChanges();
          return;
        }

        this.updateExistingTask(existingTask.id, taskData, existingTask);
      },
      error: (error) => {
        this.handleSaveError(
          error,
          'Something went wrong while checking this task.',
          existingTask,
          taskData.status,
        );
      },
    });
  }

  private updateExistingTask(taskId: number, taskData: TaskPayload, existingTask?: Task): void {
    this.isSaving = true;
    this.cdr.detectChanges();

    this.taskService.updateTask(taskId, taskData).subscribe({
      next: () => {
        this.resetTaskFormState();
        this.cdr.detectChanges();
        this.loadPageData();
      },
      error: (error) => {
        this.handleSaveError(
          error,
          'Something went wrong while updating the task.',
          existingTask,
          taskData.status,
        );
      },
    });
  }

  private openAdminStatusConfirm(existingTask: Task, taskData: TaskPayload): void {
    this.adminStatusConfirmTaskId = existingTask.id;
    this.adminStatusConfirmData = taskData;
    this.adminStatusOldStatus = existingTask.status;
    this.adminStatusNewStatus = taskData.status;
    this.adminStatusConfirmError = '';
    this.cdr.detectChanges();
  }

  closeAdminStatusConfirm(): void {
    if (this.isSaving) {
      return;
    }

    this.adminStatusConfirmTaskId = null;
    this.adminStatusConfirmData = null;
    this.adminStatusOldStatus = '';
    this.adminStatusNewStatus = '';
    this.adminStatusConfirmError = '';
    this.cdr.detectChanges();
  }

  confirmAdminStatusChange(): void {
    if (this.adminStatusConfirmTaskId === null || !this.adminStatusConfirmData) {
      return;
    }

    const taskId = this.adminStatusConfirmTaskId;
    const taskData = this.adminStatusConfirmData;
    const existingTask = this.tasks.find((task) => task.id === taskId);
    this.adminStatusConfirmError = '';

    if (existingTask?.status === 'Completed' && taskData.status !== 'Completed') {
      this.adminStatusConfirmTaskId = null;
      this.adminStatusConfirmData = null;
      this.checkReopenBeforeUpdatingTask(existingTask, taskData);
      return;
    }

    this.updateExistingTask(taskId, taskData, existingTask);
    this.adminStatusConfirmTaskId = null;
    this.adminStatusConfirmData = null;
  }

  private showBlockedReopenRequestStep(task: Task, message: string): void {
    this.isSaving = false;
    this.blockedReopenTaskId = task.id;
    this.formError = message;
    this.taskForm.patchValue({ status: task.status });
    this.cdr.detectChanges();
  }

  private isBlockedReopenError(message: string): boolean {
    const normalizedMessage = message.toLowerCase();

    return (
      normalizedMessage.includes('linked production job is completed') ||
      normalizedMessage.includes('linked order is completed')
    );
  }

  private clearReopenRequestState(clearMessage = true): void {
    this.blockedReopenTaskId = null;
    this.requestFormTaskId = null;
    this.requestError = '';
    this.requestSuccess = '';
    this.isSendingRequest = false;

    if (clearMessage) {
      this.requestMessage = '';
    }
  }

  private handleLoadError(error: any, fallbackMessage: string): void {
    console.error('Error loading tasks page:', error);
    this.loadError = getApiErrorMessage(error, fallbackMessage);
    this.isLoading = false;
    this.cdr.detectChanges();
  }
}
