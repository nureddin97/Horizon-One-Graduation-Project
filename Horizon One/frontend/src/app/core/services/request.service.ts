import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AppRequest,
  AuthorizedRequestTarget,
  CreateRequestPayload,
  ForwardRequestPayload,
  RelatedRequestEntityType,
  ResolveRequestPayload,
} from '../../shared/interfaces/request.interface';

@Injectable({
  providedIn: 'root',
})
export class RequestService {
  private apiUrl = `${environment.apiBaseUrl}/requests`;
  private pendingReviewCountSubject = new BehaviorSubject<number>(0);

  pendingReviewCount$ = this.pendingReviewCountSubject.asObservable();

  constructor(private http: HttpClient) {}

  createRequest(payload: CreateRequestPayload): Observable<AppRequest> {
    return this.http.post<AppRequest>(this.apiUrl, payload).pipe(
      tap(() => this.refreshPendingReviewCount()),
    );
  }

  getSentRequests(): Observable<AppRequest[]> {
    return this.http.get<AppRequest[]>(`${this.apiUrl}/sent`);
  }

  getReceivedRequests(): Observable<AppRequest[]> {
    return this.http.get<AppRequest[]>(`${this.apiUrl}/received`);
  }

  getRelatedRequests(
    entityType: RelatedRequestEntityType,
    entityId: number,
    limit = 5,
  ): Observable<AppRequest[]> {
    return this.http.get<AppRequest[]>(
      `${this.apiUrl}/related/${entityType}/${entityId}?limit=${limit}`,
    );
  }

  refreshPendingReviewCount(): void {
    this.getPendingReviewCount().subscribe({
      next: ({ count }) => this.pendingReviewCountSubject.next(count),
      error: () => this.pendingReviewCountSubject.next(0),
    });
  }

  resetPendingReviewCount(): void {
    this.pendingReviewCountSubject.next(0);
  }

  getPendingReviewCount(): Observable<{ count: number }> {
    return this.http.get<{ count: number }>(`${this.apiUrl}/received/pending-count`);
  }

  getAuthorizedForwardTargets(id: number): Observable<AuthorizedRequestTarget[]> {
    return this.http.get<AuthorizedRequestTarget[]>(
      `${this.apiUrl}/${id}/authorized-forward-targets`,
    );
  }

  forwardRequest(
    id: number,
    payload: ForwardRequestPayload,
  ): Observable<AppRequest> {
    return this.http.patch<AppRequest>(`${this.apiUrl}/${id}/forward`, payload).pipe(
      tap(() => this.refreshPendingReviewCount()),
    );
  }

  approveRequest(
    id: number,
    payload: ResolveRequestPayload,
  ): Observable<AppRequest> {
    return this.http.patch<AppRequest>(`${this.apiUrl}/${id}/approve`, payload).pipe(
      tap(() => this.refreshPendingReviewCount()),
    );
  }

  rejectRequest(
    id: number,
    payload: ResolveRequestPayload,
  ): Observable<AppRequest> {
    return this.http.patch<AppRequest>(`${this.apiUrl}/${id}/reject`, payload).pipe(
      tap(() => this.refreshPendingReviewCount()),
    );
  }
}
