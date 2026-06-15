import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  MaterialRequirement,
  MaterialRequirementPayload,
} from '../../shared/interfaces/material-requirement.interface';

@Injectable({
  providedIn: 'root',
})
export class MaterialRequirementService {
  private apiUrl = environment.apiBaseUrl;

  constructor(private http: HttpClient) {}

  getProductRequirements(productItemId: number): Observable<MaterialRequirement[]> {
    return this.http.get<MaterialRequirement[]>(
      `${this.apiUrl}/items/${productItemId}/material-requirements`,
    );
  }

  addProductRequirement(
    productItemId: number,
    payload: MaterialRequirementPayload,
  ): Observable<MaterialRequirement> {
    return this.http.post<MaterialRequirement>(
      `${this.apiUrl}/items/${productItemId}/material-requirements`,
      payload,
    );
  }

  updateProductRequirement(
    productItemId: number,
    requirementId: number,
    payload: MaterialRequirementPayload,
  ): Observable<MaterialRequirement> {
    return this.http.patch<MaterialRequirement>(
      `${this.apiUrl}/items/${productItemId}/material-requirements/${requirementId}`,
      payload,
    );
  }

  deleteProductRequirement(
    productItemId: number,
    requirementId: number,
  ): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(
      `${this.apiUrl}/items/${productItemId}/material-requirements/${requirementId}`,
    );
  }
}
