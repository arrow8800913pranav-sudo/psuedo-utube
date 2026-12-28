import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

@Service()
export class Auth {
  private readonly http = inject(HttpClient);

  private readonly usersApiUrl = `${environment.LOCAL_BE_URL}/users`;

  login(credentials: LoginCredentials): Observable<ApiResponse<LoginData>> {
    return this.http.post<ApiResponse<LoginData>>(
      `${this.usersApiUrl}/login`,
      credentials,
    );
  }

  register(details: RegistrationDetails, formData: any): Observable<ApiResponse<RegisteredUser>> {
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
