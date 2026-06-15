import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  StockLocation,
  StockLocationPayload,
  StockTransfer,
  StockTransferPayload,
  ReverseStockTransferPayload,
} from '../../shared/interfaces/stock-location.interface';

@Injectable({ providedIn: 'root' })
export class StockLocationService {
  private readonly apiUrl = environment.apiBaseUrl;

  constructor(private http: HttpClient) {}

  getLocations(): Observable<StockLocation[]> {
    return this.http.get<StockLocation[]>(`${this.apiUrl}/stock-locations`);
  }

  getLocationLookup(): Observable<StockLocation[]> {
    return this.http.get<StockLocation[]>(`${this.apiUrl}/stock-locations/lookup`);
  }

  getAssignedLocationLookup(): Observable<StockLocation[]> {
    return this.http.get<StockLocation[]>(`${this.apiUrl}/stock-locations/lookup/assigned`);
  }

  createLocation(payload: StockLocationPayload): Observable<StockLocation> {
    return this.http.post<StockLocation>(`${this.apiUrl}/stock-locations`, payload);
  }

  updateLocation(id: number, payload: StockLocationPayload): Observable<StockLocation> {
    return this.http.patch<StockLocation>(`${this.apiUrl}/stock-locations/${id}`, payload);
  }

  deactivateLocation(id: number): Observable<StockLocation> {
    return this.http.patch<StockLocation>(`${this.apiUrl}/stock-locations/${id}/deactivate`, {});
  }

  getTransfers(): Observable<StockTransfer[]> {
    return this.http.get<StockTransfer[]>(`${this.apiUrl}/stock-transfers`);
  }

  createTransfer(payload: StockTransferPayload): Observable<StockTransfer> {
    return this.http.post<StockTransfer>(`${this.apiUrl}/stock-transfers`, payload);
  }

  reverseTransfer(
    id: number,
    payload: ReverseStockTransferPayload,
  ): Observable<{ message: string; transfer: StockTransfer }> {
    return this.http.post<{ message: string; transfer: StockTransfer }>(
      `${this.apiUrl}/stock-transfers/${id}/reverse`,
      payload,
    );
  }
}
