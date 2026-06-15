import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  FinancialRecord,
  FinancialRecordPayload,
  FinancialSummary,
} from '../../shared/interfaces/financial-record.interface';

@Injectable({ providedIn: 'root' })
export class FinancialRecordService {
  private readonly apiUrl = `${environment.apiBaseUrl}/financial-records`;

  constructor(private http: HttpClient) {}

  getRecords(): Observable<FinancialRecord[]> {
    return this.http.get<FinancialRecord[]>(this.apiUrl);
  }

  getSummary(): Observable<FinancialSummary> {
    return this.http.get<FinancialSummary>(`${this.apiUrl}/summary`);
  }

  createRecord(payload: FinancialRecordPayload): Observable<FinancialRecord> {
    return this.http.post<FinancialRecord>(this.apiUrl, payload);
  }

  confirmRecord(id: number): Observable<FinancialRecord> {
    return this.http.post<FinancialRecord>(`${this.apiUrl}/${id}/confirm`, {});
  }

  cancelRecord(id: number): Observable<FinancialRecord> {
    return this.http.post<FinancialRecord>(`${this.apiUrl}/${id}/cancel`, {});
  }
}
