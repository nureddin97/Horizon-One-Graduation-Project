import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  Order,
  OrderPayload,
  OrderPaymentResponse,
  RecordOrderPaymentPayload,
} from '../../shared/interfaces/order.interface';

@Injectable({
  providedIn: 'root',
})
export class OrderService {
  private apiUrl = `${environment.apiBaseUrl}/orders`;

  constructor(private http: HttpClient) {}

  getOrders(): Observable<Order[]> {
    return this.http.get<Order[]>(this.apiUrl);
  }

  getOrderReopenCheck(
    id: number,
  ): Observable<{ requiresRequest: boolean; message: string }> {
    return this.http.get<{ requiresRequest: boolean; message: string }>(
      `${this.apiUrl}/${id}/reopen-check`,
    );
  }

  addOrder(order: OrderPayload): Observable<Order> {
    return this.http.post<Order>(this.apiUrl, order);
  }

  updateOrder(id: number, order: OrderPayload): Observable<Order> {
    return this.http.put<Order>(`${this.apiUrl}/${id}`, order);
  }

  recordPayment(
    id: number,
    payload: RecordOrderPaymentPayload,
  ): Observable<OrderPaymentResponse> {
    return this.http.post<OrderPaymentResponse>(
      `${this.apiUrl}/${id}/record-payment`,
      payload,
    );
  }

  cancelPayment(
    id: number,
    financialRecordId: number,
  ): Observable<OrderPaymentResponse> {
    return this.http.post<OrderPaymentResponse>(
      `${this.apiUrl}/${id}/payments/${financialRecordId}/cancel`,
      {},
    );
  }

  markReadyToShip(id: number): Observable<{ message: string; order: Order }> {
    return this.http.post<{ message: string; order: Order }>(
      `${this.apiUrl}/${id}/mark-ready-to-ship`,
      {},
    );
  }

  completeOrder(id: number): Observable<{ message: string; order: Order }> {
    return this.http.post<{ message: string; order: Order }>(
      `${this.apiUrl}/${id}/complete`,
      {},
    );
  }

  cancelOrder(
    id: number,
    payload: { reason?: string },
  ): Observable<{ message: string; order: Order }> {
    return this.http.post<{ message: string; order: Order }>(
      `${this.apiUrl}/${id}/cancel`,
      payload,
    );
  }

  undoCancelOrder(id: number): Observable<{ message: string; order: Order }> {
    return this.http.post<{ message: string; order: Order }>(
      `${this.apiUrl}/${id}/undo-cancel`,
      {},
    );
  }

  deleteOrder(id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.apiUrl}/${id}`);
  }
}
