import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import type { ApiResponse } from '../models/api-response.model';
import type { CommentPage, CommentRecord, CommentTargetType } from '../models/comment.model';

@Service()
export class Comments {
  private readonly http = inject(HttpClient);
  private readonly commentsApiUrl = `${environment.LOCAL_BE_URL}/comments`;

  getComments(
    targetType: CommentTargetType,
    targetId: string,
  ): Observable<ApiResponse<CommentPage>> {
    const params = new HttpParams().set('page', 1).set('limit', 100);
    return this.http.get<ApiResponse<CommentPage>>(
      `${this.commentsApiUrl}/${targetType}/${targetId}`,
      { params },
    );
  }

  createComment(
    targetType: CommentTargetType,
    targetId: string,
    rawContent: string,
  ): Observable<ApiResponse<CommentRecord>> {
    const target = targetType === 'video' ? { videoId: targetId } : { tweetId: targetId };
    return this.http.post<ApiResponse<CommentRecord>>(`${this.commentsApiUrl}/${targetType}`, {
      ...target,
      rawContent,
    });
  }

  updateComment(commentId: string, rawContent: string): Observable<ApiResponse<CommentRecord>> {
    return this.http.patch<ApiResponse<CommentRecord>>(this.commentsApiUrl, {
      commentId,
      rawContent,
    });
  }

  deleteComment(commentId: string): Observable<ApiResponse<unknown>> {
    return this.http.delete<ApiResponse<unknown>>(`${this.commentsApiUrl}/${commentId}`);
  }

  toggleLike(commentId: string): Observable<ApiResponse<unknown>> {
    return this.http.post<ApiResponse<unknown>>(
      `${this.commentsApiUrl}/toggleLike/${commentId}`,
      {},
    );
  }
}
