import { Injectable } from '@angular/core';
import { map, Observable, tap } from 'rxjs';
import { Company, User } from '../../shared/interfaces/user.interface';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import {
  AccessLevel,
  canEditModule,
  canViewModule,
  getModuleAccess,
  ModuleKey,
} from '../../shared/utils/accessibility.util';

interface LoginResponse {
  accessToken: string;
  user: User;
  company?: Company;
}

interface MeResponse {
  user: User;
  company?: Company;
}

export interface SignupPayload {
  companyName: string;
  adminName: string;
  email: string;
  password: string;
  confirmPassword: string;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly userStorageKey = 'horizonOneCurrentUser';
  private readonly tokenStorageKey = 'horizonOneAccessToken';
  private readonly apiUrl = `${environment.apiBaseUrl}/auth`;

  constructor(private http: HttpClient) {}

  login(email: string, password: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/login`, { email, password }).pipe(
      tap((response) => {
        localStorage.setItem(
          this.userStorageKey,
          JSON.stringify({ ...response.user, company: response.company }),
        );
        localStorage.setItem(this.tokenStorageKey, response.accessToken);
      }),
    );
  }

  signup(payload: SignupPayload): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/signup`, payload).pipe(
      tap((response) => {
        localStorage.setItem(
          this.userStorageKey,
          JSON.stringify({ ...response.user, company: response.company }),
        );
        localStorage.setItem(this.tokenStorageKey, response.accessToken);
      }),
    );
  }

  loadCurrentUser(): Observable<User> {
    return this.http.get<MeResponse>(`${this.apiUrl}/me`).pipe(
      tap((response) => {
        localStorage.setItem(
          this.userStorageKey,
          JSON.stringify({ ...response.user, company: response.company }),
        );
      }),
      map((response) => ({ ...response.user, company: response.company })),
    );
  }

  logout(): void {
    localStorage.removeItem(this.userStorageKey);
    localStorage.removeItem(this.tokenStorageKey);
  }

  getAccessToken(): string | null {
    return localStorage.getItem(this.tokenStorageKey);
  }

  getCurrentUser(): User | null {
    const storedUser = localStorage.getItem(this.userStorageKey);

    if (!storedUser) {
      return null;
    }

    try {
      return JSON.parse(storedUser) as User;
    } catch {
      this.logout();
      return null;
    }
  }

  isLoggedIn(): boolean {
    return this.getAccessToken() !== null && this.getCurrentUser() !== null;
  }

  hasAnyRole(roles: string[]): boolean {
    const currentUser = this.getCurrentUser();

    return !!currentUser && roles.includes(currentUser.role);
  }

  getModuleAccess(moduleKey: ModuleKey): AccessLevel {
    return getModuleAccess(this.getCurrentUser(), moduleKey);
  }

  canViewModule(moduleKey: ModuleKey): boolean {
    return canViewModule(this.getCurrentUser(), moduleKey);
  }

  canEditModule(moduleKey: ModuleKey): boolean {
    return canEditModule(this.getCurrentUser(), moduleKey);
  }
}
