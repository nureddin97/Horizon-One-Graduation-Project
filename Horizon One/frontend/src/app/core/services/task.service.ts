import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Task, TaskPayload } from '../../shared/interfaces/task.interface';

@Injectable({
  providedIn: 'root',
})
export class TaskService {
  private apiUrl = `${environment.apiBaseUrl}/tasks`;

  constructor(private http: HttpClient) {}

  getTasks(): Observable<Task[]> {
    return this.http.get<Task[]>(this.apiUrl);
  }

  getTaskReopenCheck(id: number): Observable<{ blocked: boolean; message: string }> {
    return this.http.get<{ blocked: boolean; message: string }>(
      `${this.apiUrl}/${id}/reopen-check`,
    );
  }

  addTask(task: TaskPayload): Observable<Task> {
    return this.http.post<Task>(this.apiUrl, task);
  }

  updateTask(id: number, task: TaskPayload): Observable<Task> {
    return this.http.put<Task>(`${this.apiUrl}/${id}`, task);
  }

  startTask(id: number): Observable<Task> {
    return this.http.post<Task>(`${this.apiUrl}/${id}/start`, {});
  }

  completeTask(id: number): Observable<Task> {
    return this.http.post<Task>(`${this.apiUrl}/${id}/complete`, {});
  }

  undoTaskStart(id: number): Observable<Task> {
    return this.http.post<Task>(`${this.apiUrl}/${id}/undo-start`, {});
  }

  reopenTask(id: number): Observable<Task> {
    return this.http.post<Task>(`${this.apiUrl}/${id}/reopen`, {});
  }

  deleteTask(id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.apiUrl}/${id}`);
  }
}
