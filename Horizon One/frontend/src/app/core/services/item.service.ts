import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  Item,
  ItemPayload,
  ItemType,
  PriceHistoryEntry,
} from '../../shared/interfaces/item.interface';

export type ItemTypeFilter = 'All' | ItemType;

@Injectable({
  providedIn: 'root',
})
export class ItemService {
  private apiUrl = `${environment.apiBaseUrl}/items`;

  constructor(private http: HttpClient) {}

  getItems(itemType: ItemTypeFilter = 'All', search = ''): Observable<Item[]> {
    let params = new HttpParams();

    if (itemType !== 'All') {
      params = params.set('itemType', itemType);
    }

    if (search.trim()) {
      params = params.set('search', search.trim());
    }

    return this.http.get<Item[]>(this.apiUrl, { params });
  }

  getItemLookup(): Observable<Item[]> {
    return this.http.get<Item[]>(`${this.apiUrl}/lookup`);
  }

  addItem(item: ItemPayload): Observable<Item> {
    return this.http.post<Item>(this.apiUrl, item);
  }

  updateItem(id: number, item: ItemPayload): Observable<Item> {
    return this.http.put<Item>(`${this.apiUrl}/${id}`, item);
  }

  getPriceHistory(id: number, limit = 25): Observable<PriceHistoryEntry[]> {
    const params = new HttpParams().set('limit', String(limit));

    return this.http.get<PriceHistoryEntry[]>(
      `${this.apiUrl}/${id}/price-history`,
      { params },
    );
  }

  deleteItem(id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.apiUrl}/${id}`);
  }
}
