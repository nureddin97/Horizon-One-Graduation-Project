import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ManagementOverviewResponse,
  OverviewPeriod,
} from '../../shared/interfaces/management-overview.interface';

@Injectable({
  providedIn: 'root',
})
export class ManagementOverviewService {
  private readonly apiUrl = `${environment.apiBaseUrl}/management-overview`;

  constructor(private http: HttpClient) {}

  getOverview(period: OverviewPeriod): Observable<ManagementOverviewResponse> {
    const params = new HttpParams().set('period', period);

    return this.http.get<ManagementOverviewResponse>(this.apiUrl, { params });
  }
}
