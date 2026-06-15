import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  PurchaseOrder,
  PurchaseOrderPayload,
  PurchaseOrderStatus,
  ReceivePurchaseOrderPayload,
  ReceivePurchaseOrderResponse,
  RecordPurchasePaymentPayload,
  ReversePurchaseReceivingPayload,
} from '../../shared/interfaces/purchase-order.interface';

export type PurchaseOrderStatusFilter = 'All' | PurchaseOrderStatus;

@Injectable({
  providedIn: 'root',
})
export class PurchaseOrderService {
  private readonly apiUrl = `${environment.apiBaseUrl}/purchase-orders`;

  constructor(private http: HttpClient) {}

  getPurchaseOrders(
    status: PurchaseOrderStatusFilter = 'All',
    search = '',
  ): Observable<PurchaseOrder[]> {
    let params = new HttpParams();

    if (status !== 'All') {
      params = params.set('status', status);
    }

    if (search.trim()) {
      params = params.set('search', search.trim());
    }

    return this.http.get<PurchaseOrder[]>(this.apiUrl, { params });
  }

  addPurchaseOrder(payload: PurchaseOrderPayload): Observable<PurchaseOrder> {
    return this.http.post<PurchaseOrder>(this.apiUrl, payload);
  }

  updatePurchaseOrder(
    id: number,
    payload: PurchaseOrderPayload,
  ): Observable<PurchaseOrder> {
    return this.http.put<PurchaseOrder>(`${this.apiUrl}/${id}`, payload);
  }

  submitForApproval(id: number): Observable<PurchaseOrder> {
    return this.http.post<PurchaseOrder>(`${this.apiUrl}/${id}/submit-approval`, {});
  }

  approvePurchaseOrder(id: number, note = ''): Observable<PurchaseOrder> {
    return this.http.post<PurchaseOrder>(`${this.apiUrl}/${id}/approve`, { note });
  }

  rejectPurchaseOrder(id: number, reason: string): Observable<PurchaseOrder> {
    return this.http.post<PurchaseOrder>(`${this.apiUrl}/${id}/reject`, { reason });
  }

  reopenPurchaseOrder(id: number): Observable<PurchaseOrder> {
    return this.http.post<PurchaseOrder>(`${this.apiUrl}/${id}/reopen`, {});
  }

  markPurchaseOrderOrdered(id: number): Observable<PurchaseOrder> {
    return this.http.post<PurchaseOrder>(`${this.apiUrl}/${id}/mark-ordered`, {});
  }

  receivePurchaseOrder(
    id: number,
    payload: ReceivePurchaseOrderPayload,
  ): Observable<ReceivePurchaseOrderResponse> {
    return this.http.post<ReceivePurchaseOrderResponse>(
      `${this.apiUrl}/${id}/receive`,
      payload,
    );
  }

  reverseReceiving(
    id: number,
    payload: ReversePurchaseReceivingPayload,
  ): Observable<ReceivePurchaseOrderResponse> {
    return this.http.post<ReceivePurchaseOrderResponse>(
      `${this.apiUrl}/${id}/reverse-receiving`,
      payload,
    );
  }

  recordPayment(
    id: number,
    payload: RecordPurchasePaymentPayload,
  ): Observable<ReceivePurchaseOrderResponse> {
    return this.http.post<ReceivePurchaseOrderResponse>(
      `${this.apiUrl}/${id}/record-payment`,
      payload,
    );
  }

  deletePurchaseOrder(id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.apiUrl}/${id}`);
  }
}
