import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ExchangeRate,
  ExchangeRatePayload,
} from '../../shared/interfaces/currency.interface';

@Injectable({
  providedIn: 'root',
})
export class ExchangeRateService {
  private readonly apiUrl = `${environment.apiBaseUrl}/exchange-rates`;

  constructor(private http: HttpClient) {}

  getExchangeRates(): Observable<ExchangeRate[]> {
    return this.http.get<ExchangeRate[]>(this.apiUrl);
  }

  addExchangeRate(payload: ExchangeRatePayload): Observable<ExchangeRate> {
    return this.http.post<ExchangeRate>(this.apiUrl, payload);
  }

  deleteExchangeRate(id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.apiUrl}/${id}`);
  }
}
