import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Service, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import type { ApiResponse } from '../models/api-response.model';
import type { LoginCredentials, LoginData, RegistrationDetails } from '../models/auth.model';
import type { RegisteredUser } from '../models/user.model';
import { SKIP_SESSION_RENEWAL } from '../interceptors/session-renewal-context';

@Service()
export class Auth {
  private readonly http = inject(HttpClient);

  private readonly usersApiUrl = `${environment.LOCAL_BE_URL}/users`;

  readonly currentUser = signal<RegisteredUser | null>(null);

  login(credentials: LoginCredentials): Observable<ApiResponse<LoginData>> {
    return this.http
      .post<ApiResponse<LoginData>>(`${this.usersApiUrl}/login`, credentials)
      .pipe(tap((response) => this.currentUser.set(response.data.user)));
  }

  getCurrentUser(): Observable<ApiResponse<RegisteredUser>> {
    return this.http
      .get<ApiResponse<RegisteredUser>>(`${this.usersApiUrl}/current-user`)
      .pipe(tap((response) => this.currentUser.set(response.data)));
  }

  renewSession(): Observable<ApiResponse<Pick<LoginData, 'accessToken' | 'refreshToken'>>> {
    return this.http.post<ApiResponse<Pick<LoginData, 'accessToken' | 'refreshToken'>>>(
      `${this.usersApiUrl}/refresh-token`,
      {},
      { context: new HttpContext().set(SKIP_SESSION_RENEWAL, true) },
    );
  }

  forgotPassword(email: string): Observable<ApiResponse<string>> {
    return this.http.get<ApiResponse<string>>(
      `${this.usersApiUrl}/forgot-password/${encodeURIComponent(email)}`,
    );
  }

  resetPassword(rawToken: string, password: string): Observable<ApiResponse<unknown>> {
    return this.http.post<ApiResponse<unknown>>(
      `${this.usersApiUrl}/reset-password/${encodeURIComponent(rawToken)}`,
      { password },
    );
  }

  register(details: RegistrationDetails): Observable<ApiResponse<RegisteredUser>> {
    const formData = new FormData();
    formData.append('fullname', details.fullname);
    formData.append('email', details.email);
    formData.append('password', details.password);
    formData.append('username', details.username);
    formData.append('avatar', details.avatar);
    if (details.coverImage) {
      formData.append('coverImage', details.coverImage);
    }

    return this.http.post<ApiResponse<RegisteredUser>>(`${this.usersApiUrl}/register`, formData);
  }

  logout(): Observable<ApiResponse<unknown>> {
    return this.http
      .post<ApiResponse<unknown>>(`${this.usersApiUrl}/logout`, {})
      .pipe(tap(() => this.currentUser.set(null)));
  }
}
