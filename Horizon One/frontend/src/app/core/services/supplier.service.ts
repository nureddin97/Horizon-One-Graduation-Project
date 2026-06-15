import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  Supplier,
  SupplierPayload,
  SupplierStatus,
} from '../../shared/interfaces/supplier.interface';

export type SupplierStatusFilter = 'All' | SupplierStatus;

@Injectable({
  providedIn: 'root',
})
export class SupplierService {
  private readonly apiUrl = `${environment.apiBaseUrl}/suppliers`;

  constructor(private http: HttpClient) {}

  getSuppliers(
    search = '',
    status: SupplierStatusFilter = 'All',
  ): Observable<Supplier[]> {
    let params = new HttpParams();

    if (search.trim()) {
      params = params.set('search', search.trim());
    }

    if (status !== 'All') {
      params = params.set('status', status);
    }

    return this.http.get<Supplier[]>(this.apiUrl, { params });
  }

  getSupplierLookup(): Observable<Supplier[]> {
    return this.http.get<Supplier[]>(`${this.apiUrl}/lookup`);
  }

  addSupplier(payload: SupplierPayload): Observable<Supplier> {
    return this.http.post<Supplier>(this.apiUrl, payload);
  }

  updateSupplier(id: number, payload: SupplierPayload): Observable<Supplier> {
    return this.http.put<Supplier>(`${this.apiUrl}/${id}`, payload);
  }

  deleteSupplier(id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.apiUrl}/${id}`);
  }
}
