import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CreateProductionJobPayload,
  ProductionFinishedItemSummary,
  ProductionJob,
  ProductionJobStats,
} from '../../shared/interfaces/production-job.interface';
import { ProductionMaterialRequirementSummary } from '../../shared/interfaces/material-requirement.interface';

type UpdateProductionJobPayload = Pick<
  CreateProductionJobPayload,
  'startDate' | 'dueDate' | 'notes' | 'materialSourceLocationId' | 'outputLocationId' | 'outputLines'
>;

@Injectable({
  providedIn: 'root',
})
export class ProductionJobService {
  private apiUrl = `${environment.apiBaseUrl}/production-jobs`;

  constructor(private http: HttpClient) {}

  getProductionJobs(): Observable<ProductionJob[]> {
    return this.http.get<ProductionJob[]>(this.apiUrl);
  }

  getProductionJobReopenCheck(
    id: number,
  ): Observable<{ requiresRequest: boolean; message: string }> {
    return this.http.get<{ requiresRequest: boolean; message: string }>(
      `${this.apiUrl}/${id}/reopen-check`,
    );
  }

  getProductionJobStats(): Observable<ProductionJobStats> {
    return this.http.get<ProductionJobStats>(`${this.apiUrl}/stats`);
  }

  getProductionJobMaterialRequirements(
    id: number,
  ): Observable<ProductionMaterialRequirementSummary[]> {
    return this.http.get<ProductionMaterialRequirementSummary[]>(
      `${this.apiUrl}/${id}/material-requirements`,
    );
  }

  getProductionJobFinishedItems(id: number): Observable<ProductionFinishedItemSummary[]> {
    return this.http.get<ProductionFinishedItemSummary[]>(
      `${this.apiUrl}/${id}/finished-items`,
    );
  }

  createProductionJob(payload: CreateProductionJobPayload): Observable<ProductionJob> {
    return this.http.post<ProductionJob>(this.apiUrl, payload);
  }

  updateProductionJobStatus(
    id: number,
    status: string,
    reason?: string,
  ): Observable<ProductionJob> {
    return this.http.patch<ProductionJob>(`${this.apiUrl}/${id}/status`, {
      status,
      reason,
    });
  }

  completeProductionJob(
    id: number,
    payload: { completionNote?: string; completionProofName?: string },
  ): Observable<ProductionJob> {
    return this.http.post<ProductionJob>(`${this.apiUrl}/${id}/complete`, payload);
  }

  updateProductionJob(
    id: number,
    payload: UpdateProductionJobPayload,
  ): Observable<ProductionJob> {
    return this.http.patch<ProductionJob>(`${this.apiUrl}/${id}`, payload);
  }

  deleteProductionJob(id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.apiUrl}/${id}`);
  }
}
