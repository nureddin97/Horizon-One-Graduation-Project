import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ActivityEntityType,
  ActivityLogEntry,
} from '../../shared/interfaces/activity-log.interface';

export interface ActivityLogFilters {
  entityType?: ActivityEntityType | 'all';
  since?: string;
  limit?: number;
}

@Injectable({
  providedIn: 'root',
})
export class ActivityLogService {
  private apiUrl = `${environment.apiBaseUrl}/activity-log`;

  constructor(private http: HttpClient) {}

  getRecentActivity(filters: ActivityLogFilters = {}): Observable<ActivityLogEntry[]> {
    let params = new HttpParams();

    if (filters.entityType && filters.entityType !== 'all') {
      params = params.set('entityType', filters.entityType);
    }

    if (filters.since) {
      params = params.set('since', filters.since);
    }

    if (filters.limit) {
      params = params.set('limit', String(filters.limit));
    }

    return this.http.get<ActivityLogEntry[]>(this.apiUrl, { params });
  }

  getDashboardActivity(): Observable<ActivityLogEntry[]> {
    return this.http.get<ActivityLogEntry[]>(`${this.apiUrl}/summary`);
  }

  getEntityActivity(
    entityType: ActivityEntityType,
    entityId: number,
    limit = 10,
  ): Observable<ActivityLogEntry[]> {
    const params = new HttpParams().set('limit', String(limit));

    return this.http.get<ActivityLogEntry[]>(`${this.apiUrl}/entity/${entityType}/${entityId}`, {
      params,
    });
  }
}
