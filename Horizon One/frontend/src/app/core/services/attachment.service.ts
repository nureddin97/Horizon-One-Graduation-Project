import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CollaborationEntityType,
  RecordAttachment,
} from '../../shared/interfaces/collaboration.interface';

@Injectable({ providedIn: 'root' })
export class AttachmentService {
  private readonly apiUrl = `${environment.apiBaseUrl}/attachments`;

  constructor(private http: HttpClient) {}

  getAttachments(
    entityType: CollaborationEntityType,
    entityId: number,
  ): Observable<RecordAttachment[]> {
    const params = new HttpParams()
      .set('entityType', entityType)
      .set('entityId', String(entityId));

    return this.http.get<RecordAttachment[]>(this.apiUrl, { params });
  }

  uploadAttachment(
    entityType: CollaborationEntityType,
    entityId: number,
    file: File,
    options: { description?: string; isProof?: boolean } = {},
  ): Observable<RecordAttachment> {
    let params = new HttpParams()
      .set('entityType', entityType)
      .set('entityId', String(entityId))
      .set('isProof', String(Boolean(options.isProof)));
    const formData = new FormData();

    if (options.description?.trim()) {
      params = params.set('description', options.description.trim());
    }

    formData.append('file', file);

    return this.http.post<RecordAttachment>(this.apiUrl, formData, { params });
  }

  deleteAttachment(id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.apiUrl}/${id}`);
  }

  downloadAttachment(id: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/${id}/download`, {
      responseType: 'blob',
    });
  }
}
