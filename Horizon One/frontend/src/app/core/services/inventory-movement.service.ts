import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ItemType } from '../../shared/interfaces/item.interface';
import {
  InventoryMovement,
  InventoryMovementGroup,
  StockAdjustmentPayload,
  StockAdjustmentResponse,
} from '../../shared/interfaces/inventory-movement.interface';

export type InventoryItemTypeFilter = 'All' | ItemType;

export interface InventoryMovementFilters {
  itemType?: InventoryItemTypeFilter;
  movementGroup?: InventoryMovementGroup;
  since?: string;
  search?: string;
  limit?: number;
  locationId?: number | 'All';
}

@Injectable({
  providedIn: 'root',
})
export class InventoryMovementService {
  private readonly apiUrl = `${environment.apiBaseUrl}`;

  constructor(private http: HttpClient) {}

  getMovements(filters: InventoryMovementFilters = {}): Observable<InventoryMovement[]> {
    let params = new HttpParams();

    if (filters.itemType && filters.itemType !== 'All') {
      params = params.set('itemType', filters.itemType);
    }

    if (filters.movementGroup && filters.movementGroup !== 'All') {
      params = params.set('movementGroup', filters.movementGroup);
    }

    if (filters.since) {
      params = params.set('since', filters.since);
    }

    if (filters.search?.trim()) {
      params = params.set('search', filters.search.trim());
    }

    if (filters.limit != null) {
      params = params.set('limit', String(filters.limit));
    }

    if (filters.locationId != null && filters.locationId !== 'All') {
      params = params.set('locationId', String(filters.locationId));
    }

    return this.http.get<InventoryMovement[]>(`${this.apiUrl}/inventory-movements`, {
      params,
    });
  }

  getItemHistory(itemId: number, limit = 10): Observable<InventoryMovement[]> {
    const params = new HttpParams().set('limit', String(limit));

    return this.http.get<InventoryMovement[]>(
      `${this.apiUrl}/items/${itemId}/stock-history`,
      { params },
    );
  }

  adjustStock(
    itemId: number,
    payload: StockAdjustmentPayload,
  ): Observable<StockAdjustmentResponse> {
    return this.http.patch<StockAdjustmentResponse>(
      `${this.apiUrl}/items/${itemId}/adjust-stock`,
      payload,
    );
  }
}
