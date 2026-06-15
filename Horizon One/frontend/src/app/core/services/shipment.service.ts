import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  Shipment,
  ShipmentPayload,
} from '../../shared/interfaces/shipment.interface';

@Injectable({ providedIn: 'root' })
export class ShipmentService {
  private readonly apiUrl = `${environment.apiBaseUrl}/shipments`;

  constructor(private http: HttpClient) {}

  getShipments(orderId?: number): Observable<Shipment[]> {
    let params = new HttpParams();

    if (orderId) {
      params = params.set('orderId', String(orderId));
    }

    return this.http.get<Shipment[]>(this.apiUrl, { params });
  }

  addShipment(payload: ShipmentPayload): Observable<Shipment> {
    return this.http.post<Shipment>(this.apiUrl, payload);
  }

  updateShipment(id: number, payload: ShipmentPayload): Observable<Shipment> {
    return this.http.put<Shipment>(`${this.apiUrl}/${id}`, payload);
  }

  markReady(id: number, note = ''): Observable<Shipment> {
    return this.http.post<Shipment>(`${this.apiUrl}/${id}/ready`, { note });
  }

  markShipped(id: number, note = ''): Observable<Shipment> {
    return this.http.post<Shipment>(`${this.apiUrl}/${id}/shipped`, { note });
  }

  markDelivered(
    id: number,
    note = '',
    proofAttachmentIds: number[] = [],
  ): Observable<Shipment> {
    return this.http.post<Shipment>(`${this.apiUrl}/${id}/delivered`, {
      note,
      proofAttachmentIds,
    });
  }

  markIssue(id: number, note: string): Observable<Shipment> {
    return this.http.post<Shipment>(`${this.apiUrl}/${id}/issue`, { note });
  }

  cancelShipment(id: number, note = ''): Observable<Shipment> {
    return this.http.post<Shipment>(`${this.apiUrl}/${id}/cancel`, { note });
  }

  undoLatestAction(id: number, note = ''): Observable<Shipment> {
    return this.http.post<Shipment>(`${this.apiUrl}/${id}/undo-latest-action`, { note });
  }
}
