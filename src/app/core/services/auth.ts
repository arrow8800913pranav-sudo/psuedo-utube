import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';

@Service()
export class Auth {
  private readonly http = inject(HttpClient);

  private readonly usersApiUrl = 'http://localhost:8000/api/v1/users';

  login(credentials: LoginCredentials): Observable<ApiResponse<LoginData>> {
    return this.http.post<ApiResponse<LoginData>>(
      `${this.usersApiUrl}/login`,
      credentials,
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

    return this.http.post<ApiResponse<RegisteredUser>>(
      `${this.usersApiUrl}/register`,
      formData,
    );
  }
}

export type LoginCredentials = {
  password: string;
} & (
  | { email: string; username?: string }
  | { username: string; email?: string }
);

export interface RegistrationDetails {
  fullname: string;
  email: string;
  password: string;
  username: string;
  avatar: File;
  coverImage?: File;
}

interface ApiResponse<T> {
  statusCode: number;
  message: string;
  data: T;
  success: boolean;
}

interface UserMedia {
  url: string;
  public_id?: string;
  resource_type?: string;
}

interface RegisteredUser {
  _id: string;
  username: string;
  email: string;
  fullname: string;
  avatar: UserMedia;
  coverImage?: UserMedia | null;
}

interface LoginData {
  user: RegisteredUser;
  accessToken: string;
  refreshToken: string;
}
