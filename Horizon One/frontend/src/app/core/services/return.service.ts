import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CustomerReturn,
  RecordReturnRefundPayload,
  ReceiveReturnPayload,
  RefundStatus,
  ReturnPayload,
  ReturnStatus,
} from '../../shared/interfaces/return.interface';

@Injectable({ providedIn: 'root' })
export class ReturnService {
  private readonly apiUrl = `${environment.apiBaseUrl}/returns`;

  constructor(private http: HttpClient) {}

  getReturns(
    status: ReturnStatus | 'All' = 'All',
    refundStatus: RefundStatus | 'All' = 'All',
    search = '',
  ): Observable<CustomerReturn[]> {
    let params = new HttpParams().set('status', status).set('refundStatus', refundStatus);

    if (search.trim()) {
      params = params.set('search', search.trim());
    }

    return this.http.get<CustomerReturn[]>(this.apiUrl, { params });
  }

  getReturnsForOrder(orderId: number): Observable<CustomerReturn[]> {
    return this.http.get<CustomerReturn[]>(`${this.apiUrl}/order/${orderId}`);
  }

  createReturn(payload: ReturnPayload): Observable<CustomerReturn> {
    return this.http.post<CustomerReturn>(this.apiUrl, payload);
  }

  updateReturn(id: number, payload: ReturnPayload): Observable<CustomerReturn> {
    return this.http.put<CustomerReturn>(`${this.apiUrl}/${id}`, payload);
  }

  approveReturn(id: number): Observable<CustomerReturn> {
    return this.http.post<CustomerReturn>(`${this.apiUrl}/${id}/approve`, {});
  }

  rejectReturn(id: number): Observable<CustomerReturn> {
    return this.http.post<CustomerReturn>(`${this.apiUrl}/${id}/reject`, {});
  }

  receiveReturn(
    id: number,
    payload: ReceiveReturnPayload = {},
  ): Observable<CustomerReturn> {
    return this.http.post<CustomerReturn>(`${this.apiUrl}/${id}/receive`, payload);
  }

  reverseRestock(id: number, reason: string): Observable<CustomerReturn> {
    return this.http.post<CustomerReturn>(`${this.apiUrl}/${id}/reverse-restock`, { reason });
  }

  completeReturn(id: number): Observable<CustomerReturn> {
    return this.http.post<CustomerReturn>(`${this.apiUrl}/${id}/complete`, {});
  }

  cancelReturn(id: number): Observable<CustomerReturn> {
    return this.http.post<CustomerReturn>(`${this.apiUrl}/${id}/cancel`, {});
  }

  updateRefund(
    id: number,
    refundStatus: RefundStatus,
    refundAmount: number,
    refundCurrency?: string,
  ): Observable<CustomerReturn> {
    return this.http.post<CustomerReturn>(`${this.apiUrl}/${id}/refund`, {
      refundStatus,
      refundAmount,
      refundCurrency,
    });
  }

  recordRefund(
    id: number,
    payload: RecordReturnRefundPayload,
  ): Observable<CustomerReturn> {
    return this.http.post<CustomerReturn>(`${this.apiUrl}/${id}/record-refund`, payload);
  }

  cancelRefundRecord(id: number, recordId: number): Observable<CustomerReturn> {
    return this.http.post<CustomerReturn>(
      `${this.apiUrl}/${id}/refund-records/${recordId}/cancel`,
      {},
    );
  }

  deleteReturn(id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.apiUrl}/${id}`);
  }
}
