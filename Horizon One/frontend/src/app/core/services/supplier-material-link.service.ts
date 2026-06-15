import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  SupplierMaterialLink,
  SupplierMaterialLinkPayload,
  SupplierMaterialLinkUpdatePayload,
} from '../../shared/interfaces/supplier-material-link.interface';

@Injectable({
  providedIn: 'root',
})
export class SupplierMaterialLinkService {
  private readonly apiUrl = `${environment.apiBaseUrl}/supplier-material-links`;

  constructor(private http: HttpClient) {}

  getLinks(filters: {
    supplierId?: number;
    materialItemId?: number;
  } = {}): Observable<SupplierMaterialLink[]> {
    let params = new HttpParams();

    if (filters.supplierId != null) {
      params = params.set('supplierId', String(filters.supplierId));
    }

    if (filters.materialItemId != null) {
      params = params.set('materialItemId', String(filters.materialItemId));
    }

    return this.http.get<SupplierMaterialLink[]>(this.apiUrl, { params });
  }

  getMaterialLinks(materialItemId: number): Observable<SupplierMaterialLink[]> {
    return this.http.get<SupplierMaterialLink[]>(
      `${this.apiUrl}/material/${materialItemId}`,
    );
  }

  getSupplierLinks(supplierId: number): Observable<SupplierMaterialLink[]> {
    return this.http.get<SupplierMaterialLink[]>(
      `${this.apiUrl}/supplier/${supplierId}`,
    );
  }

  addLink(payload: SupplierMaterialLinkPayload): Observable<SupplierMaterialLink> {
    return this.http.post<SupplierMaterialLink>(this.apiUrl, payload);
  }

  updateLink(
    id: number,
    payload: SupplierMaterialLinkUpdatePayload,
  ): Observable<SupplierMaterialLink> {
    return this.http.put<SupplierMaterialLink>(`${this.apiUrl}/${id}`, payload);
  }

  deleteLink(id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.apiUrl}/${id}`);
  }
}
