import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import type { ApiResponse } from '../models/api-response.model';
import type {
  PublishedVideo,
  PublishedVideoQuery,
  VideoDetails,
  VideoPage,
} from '../models/video.model';

@Service()
export class Videos {
  private readonly http = inject(HttpClient);
  private readonly videosApiUrl = `${environment.LOCAL_BE_URL}/videos`;

  getPublishedVideos(query: PublishedVideoQuery): Observable<ApiResponse<VideoPage>> {
    let params = new HttpParams()
      .set('page', query.page)
      .set('limit', query.limit)
      .set('sortBy', query.sortBy)
      .set('sortType', query.sortType);

    if (query.query) {
      params = params.set('query', query.query);
    }

    if (query.userId) {
      params = params.set('userId', query.userId);
    }

    return this.http.get<ApiResponse<VideoPage>>(this.videosApiUrl, { params });
  }

  getSubscribedVideos(
    query: Omit<PublishedVideoQuery, 'userId'>,
  ): Observable<ApiResponse<VideoPage>> {
    let params = new HttpParams()
      .set('page', query.page)
      .set('limit', query.limit)
      .set('sortBy', query.sortBy)
      .set('sortType', query.sortType);

    if (query.query) {
      params = params.set('query', query.query);
    }

    return this.http.get<ApiResponse<VideoPage>>(`${this.videosApiUrl}/subscribed-videos`, {
      params,
    });
  }

  getMyChannelVideos(
    query: Omit<PublishedVideoQuery, 'userId'>,
  ): Observable<ApiResponse<VideoPage>> {
    let params = new HttpParams()
      .set('page', query.page)
      .set('limit', query.limit)
      .set('sortBy', query.sortBy)
      .set('sortType', query.sortType);

    if (query.query) {
      params = params.set('query', query.query);
    }

    return this.http.get<ApiResponse<VideoPage>>(`${this.videosApiUrl}/my-channel`, { params });
  }

  getLikedVideos(): Observable<ApiResponse<VideoDetails[]>> {
    return this.http.get<ApiResponse<VideoDetails[]>>(`${this.videosApiUrl}/liked-videos`);
  }

  getPublishedVideo(videoId: string): Observable<ApiResponse<VideoDetails>> {
    return this.http.get<ApiResponse<VideoDetails>>(`${this.videosApiUrl}/${videoId}`);
  }

  toggleFromWatchList(action: 'add' | 'delete', videoId: string): Observable<ApiResponse<unknown>> {
    return this.http.patch<ApiResponse<unknown>>(
      `${this.videosApiUrl}/${action}/${encodeURIComponent(videoId)}`,
      {},
    );
  }

  toggleLike(videoId: string): Observable<ApiResponse<unknown>> {
    return this.http.post<ApiResponse<unknown>>(`${this.videosApiUrl}/toggleLike/${videoId}`, {});
  }

  updateVideo(videoId: string, formData: FormData): Observable<ApiResponse<VideoDetails>> {
    return this.http.patch<ApiResponse<VideoDetails>>(`${this.videosApiUrl}/${videoId}`, formData);
  }

  deleteVideo(videoId: string): Observable<ApiResponse<unknown>> {
    return this.http.delete<ApiResponse<unknown>>(`${this.videosApiUrl}/${videoId}`);
  }

  uploadVideo(formData: FormData): Observable<ApiResponse<VideoDetails>> {
    return this.http.post<ApiResponse<VideoDetails>>(this.videosApiUrl, formData);
  }
}
