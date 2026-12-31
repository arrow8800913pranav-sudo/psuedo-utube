import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Comments } from './comments';

describe('Comments', () => {
  let service: Comments;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(Comments);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('uses the video and tweet comment endpoints and target request fields', () => {
    service.getComments('video', 'video-id').subscribe();
    const videoRequest = httpTestingController.expectOne(
      (request) =>
        request.url === 'http://localhost:8000/api/v1/comments/video/video-id' &&
        request.params.get('page') === '1' &&
        request.params.get('limit') === '100',
    );
    expect(videoRequest.request.method).toBe('GET');
    videoRequest.flush({ data: { docs: [], page: 1, totalPages: 1, hasNextPage: false } });

    service.createComment('tweet', 'tweet-id', 'A reply').subscribe();
    const tweetRequest = httpTestingController.expectOne(
      'http://localhost:8000/api/v1/comments/tweet',
    );
    expect(tweetRequest.request.method).toBe('POST');
    expect(tweetRequest.request.body).toEqual({ tweetId: 'tweet-id', rawContent: 'A reply' });
    tweetRequest.flush({ data: { _id: 'comment-id' } });
  });

  it('patches and deletes comments by id', () => {
    service.updateComment('comment-id', 'Updated').subscribe();
    const updateRequest = httpTestingController.expectOne('http://localhost:8000/api/v1/comments');
    expect(updateRequest.request.method).toBe('PATCH');
    expect(updateRequest.request.body).toEqual({
      commentId: 'comment-id',
      rawContent: 'Updated',
    });
    updateRequest.flush({ data: { _id: 'comment-id', content: 'Updated' } });

    service.deleteComment('comment-id').subscribe();
    const deleteRequest = httpTestingController.expectOne(
      'http://localhost:8000/api/v1/comments/comment-id',
    );
    expect(deleteRequest.request.method).toBe('DELETE');
    deleteRequest.flush({ success: true });
  });

  it('toggles a comment like', () => {
    service.toggleLike('comment-id').subscribe();

    const request = httpTestingController.expectOne(
      'http://localhost:8000/api/v1/comments/toggleLike/comment-id',
    );
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({});
    request.flush({ success: true, message: 'Liked comment successfully' });
  });
});
