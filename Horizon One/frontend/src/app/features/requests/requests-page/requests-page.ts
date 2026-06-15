import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { RequestService } from '../../../core/services/request.service';
import { UserService } from '../../../core/services/user.service';
import {
  AppRequest,
  AuthorizedRequestTarget,
  RelatedRequestEntityType,
  RequestType,
} from '../../../shared/interfaces/request.interface';
import { User } from '../../../shared/interfaces/user.interface';
import { AuthService } from '../../../core/services/auth.service';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';
import { ActivityLogService } from '../../../core/services/activity-log.service';
import { ActivityLogEntry } from '../../../shared/interfaces/activity-log.interface';
import { ActivityList } from '../../../shared/components/activity-list/activity-list';
import { ExportService } from '../../../core/services/export.service';

type RequestViewFilter =
  | 'All'
  | 'Waiting for my review'
  | 'Sent by me'
  | 'Pending'
  | 'Approved'
  | 'Rejected';

type RequestTypeFilter = 'All' | 'Tasks' | 'Production Jobs' | 'Orders';

@Component({
  selector: 'app-requests-page',
  imports: [CommonModule, FormsModule, ActivityList],
  templateUrl: './requests-page.html',
  styleUrl: './requests-page.scss',
})
export class RequestsPage implements OnInit {
  selectedViewFilter: RequestViewFilter = 'Waiting for my review';
  selectedTypeFilter: RequestTypeFilter = 'All';
  sentRequests: AppRequest[] = [];
  receivedRequests: AppRequest[] = [];
  users: User[] = [];
  isLoading = true;
  loadError = '';
  actionError = '';
  actionSuccess = '';
  updatingRequestId: number | null = null;
  resolutionNotes: Record<number, string> = {};
  expandedRequestId: number | null = null;
  focusedRequestId: number | null = null;
  focusNotice = '';
  activityByRequestId = new Map<number, ActivityLogEntry[]>();
  loadingActivityRequestIds = new Set<number>();
  currentUser: User | null = null;
  authorizedTargetsByRequestId = new Map<number, AuthorizedRequestTarget[]>();
  loadingTargetsRequestIds = new Set<number>();
  forwardRequestTarget: AppRequest | null = null;
  forwardTargetUserId: number | null = null;
  forwardNote = '';
  forwardError = '';
  forwardingRequestId: number | null = null;

  constructor(
    private requestService: RequestService,
    private userService: UserService,
    private authService: AuthService,
    private activityLogService: ActivityLogService,
    private exportService: ExportService,
    private router: Router,
    private route: ActivatedRoute,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();
    this.route.queryParamMap.subscribe((params) => {
      const focusId = Number(params.get('focus'));
      this.focusedRequestId = Number.isInteger(focusId) && focusId > 0 ? focusId : null;

      if (this.focusedRequestId !== null) {
        this.expandedRequestId = this.focusedRequestId;
        this.loadRequestActivity(this.focusedRequestId);
        this.focusNotice = '';
      }

      this.cdr.detectChanges();
    });
    this.loadRequests();
  }

  get waitingReviewCount(): number {
    return this.receivedRequests.filter((request) => request.status === 'Pending').length;
  }

  get combinedRequests(): AppRequest[] {
    const uniqueRequests = new Map<number, AppRequest>();

    for (const request of [...this.receivedRequests, ...this.sentRequests]) {
      uniqueRequests.set(request.id, request);
    }

    return Array.from(uniqueRequests.values()).sort(
      (a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id,
    );
  }

  get visibleRequests(): AppRequest[] {
    return this.combinedRequests.filter(
      (request) =>
        this.matchesViewFilter(request) &&
        this.matchesTypeFilter(request, this.selectedTypeFilter),
    );
  }

  getEmptyRequestMessage(): string {
    if (this.combinedRequests.length === 0) {
      return 'No requests yet. Reopen requests will appear here when work needs review.';
    }

    if (this.selectedViewFilter === 'Waiting for my review') {
      return 'Nothing to review right now.';
    }

    if (this.selectedViewFilter === 'Sent by me') {
      return 'You have not sent any requests in this view yet.';
    }

    return 'No results found. Try another view or type.';
  }

  exportRequests(): void {
    this.exportService.exportRows(
      'requests',
      this.visibleRequests,
      [
        {
          label: 'Title',
          value: (request: AppRequest) => request.title,
        },
        {
          label: 'Type',
          value: (request: AppRequest) => this.getRequestTypeLabel(request.type),
        },
        {
          label: 'Status',
          value: (request: AppRequest) => request.status,
        },
        {
          label: 'Requester',
          value: (request: AppRequest) => this.getUserName(request.requesterUserId),
        },
        {
          label: 'Target',
          value: (request: AppRequest) => this.getUserName(request.targetUserId),
        },
        {
          label: 'Related record',
          value: (request: AppRequest) => this.getRelatedLabel(request),
        },
        {
          label: 'View',
          value: (request: AppRequest) => this.getRequestAudienceLabel(request),
        },
        {
          label: 'Created',
          value: (request: AppRequest) => this.getRequestDate(request),
        },
        {
          label: 'Message',
          value: (request: AppRequest) => request.message,
        },
      ],
    );
  }

  loadRequests(): void {
    this.isLoading = true;
    this.loadError = '';
    this.actionError = '';
    this.actionSuccess = '';

    forkJoin({
      sentRequests: this.requestService.getSentRequests(),
      receivedRequests: this.requestService.getReceivedRequests(),
      users: this.userService.getUserLookup(),
    }).subscribe({
      next: ({ sentRequests, receivedRequests, users }) => {
        this.sentRequests = [...sentRequests];
        this.receivedRequests = [...receivedRequests];
        this.users = [...users].sort((a, b) => a.name.localeCompare(b.name));
        this.applyFocusedRequestFilter();
        this.applyDefaultViewFilter();
        this.updateFocusedRequestState();
        this.isLoading = false;
        this.requestService.refreshPendingReviewCount();
        this.loadForwardTargetsForVisiblePendingRequests();
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.loadError = getApiErrorMessage(error, 'Failed to load requests.');
        this.isLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  setViewFilter(filter: RequestViewFilter): void {
    this.selectedViewFilter = filter;
  }

  setTypeFilter(filter: RequestTypeFilter): void {
    this.selectedTypeFilter = filter;
  }

  toggleRequestActivity(requestId: number): void {
    this.expandedRequestId = this.expandedRequestId === requestId ? null : requestId;

    if (this.expandedRequestId === requestId) {
      this.loadRequestActivity(requestId);
    }
  }

  loadRequestActivity(requestId: number): void {
    this.loadingActivityRequestIds.add(requestId);

    this.activityLogService.getEntityActivity('request', requestId, 10).subscribe({
      next: (activities) => {
        this.activityByRequestId.set(requestId, [...activities]);
        this.loadingActivityRequestIds.delete(requestId);
        this.cdr.detectChanges();
      },
      error: () => {
        this.activityByRequestId.set(requestId, []);
        this.loadingActivityRequestIds.delete(requestId);
        this.cdr.detectChanges();
      },
    });
  }

  getRequestActivity(requestId: number): ActivityLogEntry[] {
    return this.activityByRequestId.get(requestId) ?? [];
  }

  isRequestActivityLoading(requestId: number): boolean {
    return this.loadingActivityRequestIds.has(requestId);
  }

  isFocusedRequest(requestId: number): boolean {
    return this.focusedRequestId === requestId;
  }

  isWaitingForMyReview(request: AppRequest): boolean {
    return request.targetUserId === this.currentUser?.id;
  }

  isSentByMe(request: AppRequest): boolean {
    return request.requesterUserId === this.currentUser?.id;
  }

  canReviewRequest(request: AppRequest): boolean {
    return (
      this.isWaitingForMyReview(request) &&
      request.status === 'Pending' &&
      request.requesterUserId !== request.targetUserId
    );
  }

  isTaskReopenRequest(request: AppRequest): boolean {
    return request.type === 'TaskReopen';
  }

  getAuthorizedTargets(request: AppRequest): AuthorizedRequestTarget[] {
    return this.authorizedTargetsByRequestId.get(request.id) ?? [];
  }

  isLoadingForwardTargets(request: AppRequest): boolean {
    return this.loadingTargetsRequestIds.has(request.id);
  }

  currentReviewerHasAuthority(request: AppRequest): boolean {
    if (!this.isTaskReopenRequest(request)) {
      return true;
    }

    return this.getAuthorizedTargets(request).some(
      (target) => target.id === request.targetUserId,
    );
  }

  canApproveRequest(request: AppRequest): boolean {
    return this.canReviewRequest(request) && this.currentReviewerHasAuthority(request);
  }

  canForwardRequest(request: AppRequest): boolean {
    return (
      this.canReviewRequest(request) &&
      this.isTaskReopenRequest(request) &&
      !this.currentReviewerHasAuthority(request) &&
      this.getForwardTargetOptions(request).length > 0
    );
  }

  getForwardTargetOptions(request: AppRequest): AuthorizedRequestTarget[] {
    return this.getAuthorizedTargets(request).filter(
      (target) => target.id !== request.requesterUserId && target.id !== request.targetUserId,
    );
  }

  getAuthorityWarning(request: AppRequest): string {
    if (!this.isTaskReopenRequest(request) || this.currentReviewerHasAuthority(request)) {
      return '';
    }

    const linkedLabel = request.relatedProductionJobNumber
      ? `Production Job ${request.relatedProductionJobNumber}`
      : request.relatedOrderNumber
        ? `Order ${request.relatedOrderNumber}`
        : 'linked record';

    if (this.isLoadingForwardTargets(request)) {
      return `Checking who can reopen the linked ${linkedLabel}...`;
    }

    if (this.getForwardTargetOptions(request).length === 0) {
      return `You cannot reopen the linked ${linkedLabel} because you do not have authority for this record. No authorized user was found to reopen this linked record.`;
    }

    return `You cannot reopen the linked ${linkedLabel} because you do not have authority for this record. Forward this request to an authorized user.`;
  }

  approveRequest(request: AppRequest): void {
    this.resolveRequest(request, 'approve');
  }

  rejectRequest(request: AppRequest): void {
    this.resolveRequest(request, 'reject');
  }

  openForwardModal(request: AppRequest): void {
    if (!this.canForwardRequest(request)) {
      return;
    }

    const options = this.getForwardTargetOptions(request);
    this.forwardRequestTarget = request;
    this.forwardTargetUserId = options[0]?.id ?? null;
    this.forwardNote = '';
    this.forwardError = '';
    this.cdr.detectChanges();
  }

  closeForwardModal(): void {
    if (this.forwardingRequestId !== null) {
      return;
    }

    this.forwardRequestTarget = null;
    this.forwardTargetUserId = null;
    this.forwardNote = '';
    this.forwardError = '';
    this.cdr.detectChanges();
  }

  confirmForwardRequest(): void {
    if (!this.forwardRequestTarget || this.forwardTargetUserId === null) {
      return;
    }

    this.forwardingRequestId = this.forwardRequestTarget.id;
    this.forwardError = '';
    this.requestService
      .forwardRequest(this.forwardRequestTarget.id, {
        targetUserId: this.forwardTargetUserId,
        note: this.forwardNote.trim() || undefined,
      })
      .subscribe({
        next: (updatedRequest) => {
          this.receivedRequests = this.receivedRequests.filter(
            (item) => item.id !== updatedRequest.id,
          );
          this.sentRequests = this.sentRequests.map((item) =>
            item.id === updatedRequest.id ? updatedRequest : item,
          );
          if (!this.sentRequests.some((item) => item.id === updatedRequest.id)) {
            this.sentRequests = [updatedRequest, ...this.sentRequests];
          }
          this.forwardingRequestId = null;
          this.actionSuccess = `Request forwarded to ${this.getUserName(updatedRequest.targetUserId)}.`;
          this.closeForwardModal();
          this.requestService.refreshPendingReviewCount();
          this.cdr.detectChanges();
        },
        error: (error) => {
          this.forwardError = getApiErrorMessage(error, 'Could not forward this request.');
          this.forwardingRequestId = null;
          this.cdr.detectChanges();
        },
      });
  }

  openRelatedRecord(request: AppRequest): void {
    const entityType = request.relatedEntityType as RelatedRequestEntityType;
    const focusId = this.getRelatedFocusId(request);

    if (!focusId) {
      return;
    }

    if (entityType === 'task') {
      this.router.navigate(['/tasks'], { queryParams: { focus: focusId } });
      return;
    }

    if (entityType === 'productionJob') {
      this.router.navigate(['/production-jobs'], { queryParams: { focus: focusId } });
      return;
    }

    if (entityType === 'order') {
      this.router.navigate(['/orders'], { queryParams: { focus: focusId } });
    }
  }

  getUserName(userId: number): string {
    return this.users.find((user) => user.id === userId)?.name ?? `User #${userId}`;
  }

  getRequestTypeLabel(type: RequestType): string {
    if (type === 'ProductionJobReopen') {
      return 'Production reopen';
    }

    if (type === 'OrderReopen') {
      return 'Order reopen';
    }

    return 'Task reopen';
  }

  getRequestAudienceLabel(request: AppRequest): string {
    if (this.isWaitingForMyReview(request)) {
      return 'Waiting for my review';
    }

    if (this.isSentByMe(request)) {
      return 'Sent by me';
    }

    return 'Related to me';
  }

  getRequestDate(request: AppRequest): string {
    const date = new Date(request.createdAt);

    if (Number.isNaN(date.getTime())) {
      return request.createdAt;
    }

    return date.toLocaleString();
  }

  getResolvedDate(request: AppRequest): string {
    if (!request.resolvedAt) {
      return '';
    }

    const date = new Date(request.resolvedAt);

    if (Number.isNaN(date.getTime())) {
      return request.resolvedAt;
    }

    return date.toLocaleString();
  }

  getRelatedLabel(request: AppRequest): string {
    const entityType = request.relatedEntityType as RelatedRequestEntityType;

    if (entityType === 'task') {
      return request.relatedTaskTitle?.trim() || `Task #${request.relatedTaskId ?? request.relatedEntityId}`;
    }

    if (entityType === 'productionJob') {
      return (
        request.relatedProductionJobNumber?.trim() ||
        `Production job #${request.relatedEntityId}`
      );
    }

    if (entityType === 'order') {
      return request.relatedOrderNumber?.trim() || `Order #${request.relatedEntityId}`;
    }

    return '';
  }

  getForwardRequestSummary(request: AppRequest | null): string {
    if (!request) {
      return '-';
    }

    if (request.relatedProductionJobNumber) {
      return `Production Job ${request.relatedProductionJobNumber}`;
    }

    if (request.relatedOrderNumber) {
      return `Order ${request.relatedOrderNumber}`;
    }

    return this.getRelatedLabel(request);
  }

  trackByRequestId(_index: number, request: AppRequest): number {
    return request.id;
  }

  private applyFocusedRequestFilter(): void {
    if (this.focusedRequestId === null) {
      return;
    }

    if (this.receivedRequests.some((request) => request.id === this.focusedRequestId)) {
      this.selectedViewFilter = 'Waiting for my review';
      return;
    }

    if (this.sentRequests.some((request) => request.id === this.focusedRequestId)) {
      this.selectedViewFilter = 'Sent by me';
    }
  }

  private applyDefaultViewFilter(): void {
    if (this.focusedRequestId !== null) {
      return;
    }

    if (
      this.selectedViewFilter === 'Waiting for my review' &&
      this.receivedRequests.length === 0 &&
      this.sentRequests.length > 0
    ) {
      this.selectedViewFilter = 'Sent by me';
    }
  }

  private updateFocusedRequestState(): void {
    if (this.focusedRequestId === null) {
      this.focusNotice = '';
      return;
    }

    const focusedRequest = this.combinedRequests.find(
      (request) => request.id === this.focusedRequestId,
    );

    if (!focusedRequest) {
      this.expandedRequestId = null;
      this.focusNotice =
        'The request you opened is no longer available or you do not have access to it.';
      return;
    }

    this.focusNotice = '';
  }

  private loadForwardTargetsForVisiblePendingRequests(): void {
    const pendingTaskRequests = this.combinedRequests.filter(
      (request) =>
        request.type === 'TaskReopen' &&
        request.status === 'Pending' &&
        !this.authorizedTargetsByRequestId.has(request.id),
    );

    for (const request of pendingTaskRequests) {
      this.loadForwardTargets(request);
    }
  }

  private loadForwardTargets(request: AppRequest): void {
    if (this.loadingTargetsRequestIds.has(request.id)) {
      return;
    }

    this.loadingTargetsRequestIds.add(request.id);
    this.requestService.getAuthorizedForwardTargets(request.id).subscribe({
      next: (targets) => {
        this.authorizedTargetsByRequestId.set(request.id, [...targets]);
        this.loadingTargetsRequestIds.delete(request.id);
        this.cdr.detectChanges();
      },
      error: () => {
        this.authorizedTargetsByRequestId.set(request.id, []);
        this.loadingTargetsRequestIds.delete(request.id);
        this.cdr.detectChanges();
      },
    });
  }

  private matchesViewFilter(request: AppRequest): boolean {
    if (this.selectedViewFilter === 'All') {
      return true;
    }

    if (this.selectedViewFilter === 'Waiting for my review') {
      return this.isWaitingForMyReview(request);
    }

    if (this.selectedViewFilter === 'Sent by me') {
      return this.isSentByMe(request);
    }

    return request.status === this.selectedViewFilter;
  }

  private matchesTypeFilter(request: AppRequest, filter: RequestTypeFilter): boolean {
    if (filter === 'All') {
      return true;
    }

    if (filter === 'Tasks') {
      return request.type === 'TaskReopen';
    }

    if (filter === 'Production Jobs') {
      return request.type === 'ProductionJobReopen';
    }

    return request.type === 'OrderReopen';
  }

  private getRelatedFocusId(request: AppRequest): number | null {
    const entityType = request.relatedEntityType as RelatedRequestEntityType;

    if (entityType === 'task') {
      return request.relatedTaskId ?? request.relatedEntityId ?? null;
    }

    if (entityType === 'productionJob') {
      return request.relatedProductionJobId ?? request.relatedEntityId ?? null;
    }

    if (entityType === 'order') {
      return request.relatedOrderId ?? request.relatedEntityId ?? null;
    }

    return null;
  }

  private resolveRequest(request: AppRequest, action: 'approve' | 'reject'): void {
    if (request.status !== 'Pending') {
      return;
    }

    this.actionError = '';
    this.actionSuccess = '';
    this.updatingRequestId = request.id;
    const payload = {
      resolutionNote: this.resolutionNotes[request.id]?.trim() || undefined,
    };

    const requestAction =
      action === 'approve'
        ? this.requestService.approveRequest(request.id, payload)
        : this.requestService.rejectRequest(request.id, payload);

    requestAction.subscribe({
      next: (updatedRequest) => {
        this.receivedRequests = this.receivedRequests.map((item) =>
          item.id === updatedRequest.id ? updatedRequest : item,
        );
        this.sentRequests = this.sentRequests.map((item) =>
          item.id === updatedRequest.id ? updatedRequest : item,
        );
        this.resolutionNotes[request.id] = '';
        this.updatingRequestId = null;
        this.actionSuccess =
          action === 'approve'
            ? 'Request approved and the related work was updated.'
            : 'Request rejected.';
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.actionError = getApiErrorMessage(
          error,
          action === 'approve'
            ? 'Could not approve this request.'
            : 'Could not reject this request.',
        );
        this.updatingRequestId = null;
        this.cdr.detectChanges();
      },
    });
  }
}
