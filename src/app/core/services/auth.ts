import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Service, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import type { ApiResponse } from '../models/api-response.model';
import type { LoginCredentials, LoginData } from '../models/auth.model';
import type { ChannelDetails, RegisteredUser } from '../models/user.model';
import type { VideoDetails } from '../models/video.model';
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
      .get<ApiResponse<RegisteredUser>>(`${this.usersApiUrl}/current-user`, {
        context: new HttpContext().set(SKIP_SESSION_RENEWAL, true),
      })
      .pipe(tap((response) => this.currentUser.set(response.data)));
  }

  getChannelDetails(username: string): Observable<ApiResponse<ChannelDetails>> {
    return this.http.get<ApiResponse<ChannelDetails>>(
      `${this.usersApiUrl}/${encodeURIComponent(username)}`,
    );
  }

  updateAccount(
    details: Pick<RegisteredUser, 'fullname' | 'username' | 'email'>,
  ): Observable<ApiResponse<RegisteredUser>> {
    return this.http
      .patch<ApiResponse<RegisteredUser>>(`${this.usersApiUrl}/update-account`, details)
      .pipe(tap(({ data }) => this.currentUser.set(data)));
  }

  updateAvatar(file: File): Observable<ApiResponse<Pick<RegisteredUser, 'avatar'>>> {
    const formData = new FormData();
    formData.append('avatar', file);

    return this.http
      .patch<ApiResponse<Pick<RegisteredUser, 'avatar'>>>(`${this.usersApiUrl}/avatar`, formData)
      .pipe(
        tap(({ data }) =>
          this.currentUser.update((user) => (user ? { ...user, avatar: data.avatar } : user)),
        ),
      );
  }

  updateCoverImage(file: File): Observable<ApiResponse<Pick<RegisteredUser, 'coverImage'>>> {
    const formData = new FormData();
    formData.append('coverImage', file);

    return this.http
      .patch<ApiResponse<Pick<RegisteredUser, 'coverImage'>>>(
        `${this.usersApiUrl}/cover-image`,
        formData,
      )
      .pipe(
        tap(({ data }) =>
          this.currentUser.update((user) =>
            user ? { ...user, coverImage: data.coverImage } : user,
          ),
        ),
      );
  }

  getWatchHistory(): Observable<ApiResponse<VideoDetails[]>> {
    return this.http.get<ApiResponse<VideoDetails[]>>(`${this.usersApiUrl}/watch-history`);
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

  changePassword(oldPassword: string, newPassword: string): Observable<ApiResponse<unknown>> {
    return this.http.post<ApiResponse<unknown>>(`${this.usersApiUrl}/change-password`, {
      oldPassword,
      newPassword,
    });
  }

  register(formData: FormData): Observable<ApiResponse<RegisteredUser>> {
    return this.http.post<ApiResponse<RegisteredUser>>(`${this.usersApiUrl}/register`, formData);
  }

  logout(): Observable<ApiResponse<unknown>> {
    return this.http
      .post<ApiResponse<unknown>>(`${this.usersApiUrl}/logout`, {})
      .pipe(tap(() => this.currentUser.set(null)));
  }
}
