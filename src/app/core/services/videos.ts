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
  VideoUploadInput,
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

    return this.http.get<ApiResponse<VideoPage>>(this.videosApiUrl, { params });
  }

  getPublishedVideo(videoId: string): Observable<ApiResponse<VideoDetails>> {
    return this.http.get<ApiResponse<VideoDetails>>(`${this.videosApiUrl}/${videoId}`);
  }

  uploadVideo(video: VideoUploadInput): Observable<ApiResponse<VideoDetails>> {
    const formData = new FormData();
    formData.append('title', video.title);
    formData.append('description', video.description);
    formData.append('videoFile', video.videoFile);
    formData.append('thumbnail', video.thumbnail);

    return this.http.post<ApiResponse<VideoDetails>>(this.videosApiUrl, formData);
  }
}
