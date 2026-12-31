import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import type { ApiResponse } from '../models/api-response.model';
import type { Tweet, TweetPage, TweetQuery } from '../models/tweet.model';

@Service()
export class Tweets {
  private readonly http = inject(HttpClient);
  private readonly tweetsApiUrl = `${environment.LOCAL_BE_URL}/tweets`;

  createTweet(rawContent: string): Observable<ApiResponse<Tweet>> {
    return this.http.post<ApiResponse<Tweet>>(this.tweetsApiUrl, { rawContent });
  }

  getAllTweets(query: TweetQuery): Observable<ApiResponse<TweetPage>> {
    let params = new HttpParams().set('page', query.page).set('limit', query.limit);
    if (query.query) {
      params = params.set('query', query.query);
    }

    return this.http.get<ApiResponse<TweetPage>>(`${this.tweetsApiUrl}/retrieveAllTweets`, {
      params,
    });
  }

  getSubscribedTweets(): Observable<ApiResponse<Tweet[]>> {
    return this.http.get<ApiResponse<Tweet[]>>(`${this.tweetsApiUrl}/retrieveSubscribed`);
  }

  getUserTweets(userId: string): Observable<ApiResponse<Tweet[]>> {
    return this.http.get<ApiResponse<Tweet[]>>(`${this.tweetsApiUrl}/${userId}`);
  }

  toggleLike(tweetId: string): Observable<ApiResponse<unknown>> {
    return this.http.post<ApiResponse<unknown>>(`${this.tweetsApiUrl}/toggleLike/${tweetId}`, {});
  }

  updateTweet(tweetId: string, rawContent: string): Observable<ApiResponse<Tweet>> {
    return this.http.patch<ApiResponse<Tweet>>(`${this.tweetsApiUrl}/${tweetId}`, { rawContent });
  }

  deleteTweet(tweetId: string): Observable<ApiResponse<Tweet>> {
    return this.http.delete<ApiResponse<Tweet>>(`${this.tweetsApiUrl}/${tweetId}`);
  }
}
