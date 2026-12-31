import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import type { ApiResponse } from '../models/api-response.model';

@Service()
export class Subscriptions {
  private readonly http = inject(HttpClient);
  private readonly subscriptionsApiUrl = `${environment.LOCAL_BE_URL}/subscribe`;

  toggleSubscription(channelId: string): Observable<ApiResponse<unknown>> {
    return this.http.post<ApiResponse<unknown>>(this.subscriptionsApiUrl, { channelId });
  }
}
