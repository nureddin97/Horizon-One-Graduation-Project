import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { User, UserPayload } from '../../shared/interfaces/user.interface';
import { AccessLevel, ModuleKey } from '../../shared/utils/accessibility.util';

@Injectable({
  providedIn: 'root',
})
export class UserService {
  private apiUrl = `${environment.apiBaseUrl}/users`;

  constructor(private http: HttpClient) {}

  getUsers(): Observable<User[]> {
    return this.http.get<User[]>(this.apiUrl);
  }

  getUserLookup(): Observable<User[]> {
    return this.http.get<User[]>(`${this.apiUrl}/lookup`);
  }

  addUser(user: UserPayload): Observable<User> {
    return this.http.post<User>(this.apiUrl, user);
  }

  updateUser(id: number, user: UserPayload): Observable<User> {
    return this.http.put<User>(`${this.apiUrl}/${id}`, user);
  }

  updateAccessibility(
    id: number,
    accessibility: Array<{ moduleKey: ModuleKey; accessLevel: AccessLevel }>,
  ): Observable<User> {
    return this.http.patch<User>(`${this.apiUrl}/${id}/accessibility`, {
      accessibility,
    });
  }

  resetAccessibility(id: number): Observable<User> {
    return this.http.post<User>(`${this.apiUrl}/${id}/accessibility/reset`, {});
  }

  deactivateUser(id: number, password: string): Observable<User> {
    return this.http.patch<User>(`${this.apiUrl}/${id}/deactivate`, { password });
  }

  activateUser(id: number, password: string): Observable<User> {
    return this.http.patch<User>(`${this.apiUrl}/${id}/activate`, { password });
  }
}
