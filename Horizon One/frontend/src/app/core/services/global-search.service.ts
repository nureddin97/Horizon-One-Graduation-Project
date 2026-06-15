import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { GlobalSearchResponse } from '../../shared/interfaces/global-search.interface';

@Injectable({
  providedIn: 'root',
})
export class GlobalSearchService {
  private readonly apiUrl = `${environment.apiBaseUrl}/global-search`;

  constructor(private readonly http: HttpClient) {}

  search(query: string, module = 'all'): Observable<GlobalSearchResponse> {
    const params = new HttpParams()
      .set('q', query)
      .set('module', module);

    return this.http.get<GlobalSearchResponse>(this.apiUrl, { params });
  }
}
