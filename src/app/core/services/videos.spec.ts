import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Videos } from './videos';

describe('Videos', () => {
  let service: Videos;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(Videos);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('requests published videos with pagination, search, and sort options', () => {
    service
      .getPublishedVideos({
        page: 2,
        limit: 12,
        query: 'angular',
        sortBy: 'views',
        sortType: 'desc',
      })
      .subscribe();

    const request = httpTestingController.expectOne(
      (request) =>
        request.url === 'http://localhost:8000/api/v1/videos' &&
        request.params.get('page') === '2' &&
        request.params.get('limit') === '12' &&
        request.params.get('query') === 'angular' &&
        request.params.get('sortBy') === 'views' &&
        request.params.get('sortType') === 'desc',
    );
    expect(request.request.method).toBe('GET');
    request.flush({ data: { docs: [], page: 2, totalPages: 2, hasNextPage: false } });
  });

  it('requests a published video by id', () => {
    service.getPublishedVideo('video-id').subscribe();

    const request = httpTestingController.expectOne('http://localhost:8000/api/v1/videos/video-id');
    expect(request.request.method).toBe('GET');
    request.flush({ data: { _id: 'video-id' } });
  });
});
