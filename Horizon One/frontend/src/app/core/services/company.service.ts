import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  Company,
  CustomerLabelSetting,
  LocationLabelSetting,
} from '../../shared/interfaces/user.interface';

export interface UpdateCompanyPayload {
  name: string;
  slug?: string;
  baseCurrency?: string;
}

export interface CustomerLabelPayload {
  label: string;
  color?: string;
}

export interface LocationLabelPayload {
  label: string;
  color?: string;
}

@Injectable({
  providedIn: 'root',
})
export class CompanyService {
  private readonly apiUrl = `${environment.apiBaseUrl}/companies`;

  constructor(private http: HttpClient) {}

  getCurrentCompany(): Observable<Company> {
    return this.http.get<Company>(`${this.apiUrl}/current`);
  }

  updateCurrentCompany(payload: UpdateCompanyPayload): Observable<Company> {
    return this.http.put<Company>(`${this.apiUrl}/current`, payload);
  }

  getCustomerLabels(): Observable<CustomerLabelSetting[]> {
    return this.http.get<CustomerLabelSetting[]>(`${this.apiUrl}/current/customer-labels`);
  }

  addCustomerLabel(payload: CustomerLabelPayload): Observable<CustomerLabelSetting[]> {
    return this.http.post<CustomerLabelSetting[]>(`${this.apiUrl}/current/customer-labels`, payload);
  }

  deleteCustomerLabel(label: string, removeFromCustomers = false): Observable<CustomerLabelSetting[]> {
    return this.http.delete<CustomerLabelSetting[]>(
      `${this.apiUrl}/current/customer-labels/${encodeURIComponent(label)}`,
      {
        params: {
          removeFromCustomers: String(removeFromCustomers),
        },
      },
    );
  }

  getLocationLabels(): Observable<LocationLabelSetting[]> {
    return this.http.get<LocationLabelSetting[]>(`${this.apiUrl}/current/location-labels`);
  }

  addLocationLabel(payload: LocationLabelPayload): Observable<LocationLabelSetting[]> {
    return this.http.post<LocationLabelSetting[]>(`${this.apiUrl}/current/location-labels`, payload);
  }

  deleteLocationLabel(label: string, removeFromLocations = false): Observable<LocationLabelSetting[]> {
    return this.http.delete<LocationLabelSetting[]>(
      `${this.apiUrl}/current/location-labels/${encodeURIComponent(label)}`,
      {
        params: {
          removeFromLocations: String(removeFromLocations),
        },
      },
    );
  }
}
