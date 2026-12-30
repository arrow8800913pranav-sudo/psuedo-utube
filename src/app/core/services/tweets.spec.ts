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
});
