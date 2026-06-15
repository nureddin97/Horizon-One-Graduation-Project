import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  Quotation,
  QuotationPayload,
} from '../../shared/interfaces/quotation.interface';
import { Order } from '../../shared/interfaces/order.interface';

@Injectable({
  providedIn: 'root',
})
export class QuotationService {
  private readonly apiUrl = `${environment.apiBaseUrl}/quotations`;

  constructor(private http: HttpClient) {}

  getQuotations(): Observable<Quotation[]> {
    return this.http.get<Quotation[]>(this.apiUrl);
  }

  addQuotation(payload: QuotationPayload): Observable<Quotation> {
    return this.http.post<Quotation>(this.apiUrl, payload);
  }

  updateQuotation(id: number, payload: QuotationPayload): Observable<Quotation> {
    return this.http.put<Quotation>(`${this.apiUrl}/${id}`, payload);
  }

  sendQuotation(id: number, note = ''): Observable<Quotation> {
    return this.http.post<Quotation>(`${this.apiUrl}/${id}/send`, { note });
  }

  acceptQuotation(id: number, note = ''): Observable<Quotation> {
    return this.http.post<Quotation>(`${this.apiUrl}/${id}/accept`, { note });
  }

  rejectQuotation(id: number, reason: string): Observable<Quotation> {
    return this.http.post<Quotation>(`${this.apiUrl}/${id}/reject`, { reason });
  }

  cancelQuotation(id: number, note = ''): Observable<Quotation> {
    return this.http.post<Quotation>(`${this.apiUrl}/${id}/cancel`, { note });
  }

  convertToOrder(
    id: number,
  ): Observable<{ quotation: Quotation; order: Order }> {
    return this.http.post<{ quotation: Quotation; order: Order }>(
      `${this.apiUrl}/${id}/convert-to-order`,
      {},
    );
  }
}
