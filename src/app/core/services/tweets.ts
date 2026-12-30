import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import type { ApiResponse } from '../models/api-response.model';
import type { Tweet } from '../models/tweet.model';

@Service()
export class Tweets {
  private readonly http = inject(HttpClient);
  private readonly tweetsApiUrl = `${environment.LOCAL_BE_URL}/tweets`;

  createTweet(rawContent: string): Observable<ApiResponse<Tweet>> {
    return this.http.post<ApiResponse<Tweet>>(this.tweetsApiUrl, { rawContent });
  }
}
