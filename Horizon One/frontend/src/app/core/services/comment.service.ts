import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CollaborationEntityType,
  RecordComment,
} from '../../shared/interfaces/collaboration.interface';

@Injectable({ providedIn: 'root' })
export class CommentService {
  private readonly apiUrl = `${environment.apiBaseUrl}/comments`;

  constructor(private http: HttpClient) {}

  getComments(
    entityType: CollaborationEntityType,
    entityId: number,
  ): Observable<RecordComment[]> {
    const params = new HttpParams()
      .set('entityType', entityType)
      .set('entityId', String(entityId));

    return this.http.get<RecordComment[]>(this.apiUrl, { params });
  }

  addComment(
    entityType: CollaborationEntityType,
    entityId: number,
    message: string,
  ): Observable<RecordComment> {
    return this.http.post<RecordComment>(this.apiUrl, {
      entityType,
      entityId,
      message,
    });
  }

  deleteComment(id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.apiUrl}/${id}`);
  }
}
