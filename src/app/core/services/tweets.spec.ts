import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Tweets } from './tweets';

describe('Tweets', () => {
  let service: Tweets;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(Tweets);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('creates a tweet with rawContent', () => {
    service.createTweet('Hello subscribers').subscribe();

    const request = httpTestingController.expectOne('http://localhost:8000/api/v1/tweets');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ rawContent: 'Hello subscribers' });
    request.flush({
      data: {
        _id: 'tweet-id',
        content: 'Hello subscribers',
        owner: 'user-id',
        createdAt: '2026-12-30T00:00:00.000Z',
        updatedAt: '2026-12-30T00:00:00.000Z',
      },
    });
  });

  it('requests a paginated feed and forwards a non-empty search query', () => {
    service.getAllTweets({ page: 2, limit: 12, query: 'Angular' }).subscribe();

    const request = httpTestingController.expectOne(
      (candidate) =>
        candidate.url === 'http://localhost:8000/api/v1/tweets/retrieveAllTweets' &&
        candidate.params.get('page') === '2' &&
        candidate.params.get('limit') === '12' &&
        candidate.params.get('query') === 'Angular',
    );
    expect(request.request.method).toBe('GET');
    request.flush({ data: { docs: [], page: 2, totalPages: 2, hasNextPage: false } });
  });

  it('uses the subscribed feed, user tweets, and tweet mutation endpoints', () => {
    service.getSubscribedTweets().subscribe();
    const subscribedRequest = httpTestingController.expectOne(
      'http://localhost:8000/api/v1/tweets/retrieveSubscribed',
    );
    expect(subscribedRequest.request.method).toBe('GET');
    subscribedRequest.flush({ data: [] });

    service.getUserTweets('user-id').subscribe();
    const userRequest = httpTestingController.expectOne(
      'http://localhost:8000/api/v1/tweets/user-id',
    );
    expect(userRequest.request.method).toBe('GET');
    userRequest.flush({ data: [] });

    service.updateTweet('tweet-id', 'Updated').subscribe();
    const updateRequest = httpTestingController.expectOne(
      'http://localhost:8000/api/v1/tweets/tweet-id',
    );
    expect(updateRequest.request.method).toBe('PATCH');
    expect(updateRequest.request.body).toEqual({ rawContent: 'Updated' });
    updateRequest.flush({
      data: {
        _id: 'tweet-id',
        content: 'Updated',
        owner: 'user-id',
        createdAt: '2026-12-30T00:00:00.000Z',
        updatedAt: '2026-12-30T00:00:00.000Z',
      },
    });

    service.deleteTweet('tweet-id').subscribe();
    const deleteRequest = httpTestingController.expectOne(
      'http://localhost:8000/api/v1/tweets/tweet-id',
    );
    expect(deleteRequest.request.method).toBe('DELETE');
    deleteRequest.flush({
      data: {
        _id: 'tweet-id',
        content: 'Updated',
        owner: 'user-id',
        createdAt: '2026-12-30T00:00:00.000Z',
        updatedAt: '2026-12-30T00:00:00.000Z',
      },
    });
  });

  it('toggles a tweet like', () => {
    service.toggleLike('tweet-id').subscribe();

    const request = httpTestingController.expectOne(
      'http://localhost:8000/api/v1/tweets/toggleLike/tweet-id',
    );
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({});
    request.flush({ success: true, message: 'Liked tweet successfully' });
  });
});
