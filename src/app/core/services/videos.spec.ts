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

  it('requests published videos for a specific channel', () => {
    service
      .getPublishedVideos({
        page: 1,
        limit: 12,
        userId: 'channel-id',
        sortBy: 'createdAt',
        sortType: 'desc',
      })
      .subscribe();

    const request = httpTestingController.expectOne(
      (request) =>
        request.url === 'http://localhost:8000/api/v1/videos' &&
        request.params.get('userId') === 'channel-id',
    );
    expect(request.request.method).toBe('GET');
    request.flush({ data: { docs: [], page: 1, totalPages: 0, hasNextPage: false } });
  });

  it('requests the current user subscribed videos with paging, search, and sorting', () => {
    service
      .getSubscribedVideos({
        page: 2,
        limit: 12,
        query: 'angular',
        sortBy: 'createdAt',
        sortType: 'desc',
      })
      .subscribe();

    const request = httpTestingController.expectOne(
      (request) =>
        request.url === 'http://localhost:8000/api/v1/videos/subscribed-videos' &&
        request.params.get('page') === '2' &&
        request.params.get('limit') === '12' &&
        request.params.get('query') === 'angular' &&
        request.params.get('sortBy') === 'createdAt' &&
        request.params.get('sortType') === 'desc',
    );
    expect(request.request.method).toBe('GET');
    request.flush({ data: { docs: [], page: 2, totalPages: 2, hasNextPage: false } });
  });

  it('requests the current user channel videos with paging and sorting', () => {
    service
      .getMyChannelVideos({
        page: 2,
        limit: 12,
        sortBy: 'views',
        sortType: 'desc',
      })
      .subscribe();

    const request = httpTestingController.expectOne(
      (request) =>
        request.url === 'http://localhost:8000/api/v1/videos/my-channel' &&
        request.params.get('page') === '2' &&
        request.params.get('limit') === '12' &&
        request.params.get('sortBy') === 'views' &&
        request.params.get('sortType') === 'desc',
    );
    expect(request.request.method).toBe('GET');
    request.flush({ data: { docs: [], page: 2, totalPages: 2, hasNextPage: false } });
  });

  it('requests the authenticated user liked videos', () => {
    service.getLikedVideos().subscribe();

    const request = httpTestingController.expectOne(
      'http://localhost:8000/api/v1/videos/liked-videos',
    );
    expect(request.request.method).toBe('GET');
    request.flush({ data: [] });
  });

  it('requests a published video by id', () => {
    service.getPublishedVideo('video-id').subscribe();

    const request = httpTestingController.expectOne('http://localhost:8000/api/v1/videos/video-id');
    expect(request.request.method).toBe('GET');
    request.flush({ data: { _id: 'video-id' } });
  });

  it('adds or removes a video from the current user watch history', () => {
    service.toggleFromWatchList('add', 'video-id').subscribe();

    const request = httpTestingController.expectOne(
      'http://localhost:8000/api/v1/videos/add/video-id',
    );
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({});
    request.flush({ data: { watchhistory: ['video-id'] } });
  });

  it('removes a video from the current user watch history', () => {
    service.toggleFromWatchList('delete', 'video-id').subscribe();

    const request = httpTestingController.expectOne(
      'http://localhost:8000/api/v1/videos/delete/video-id',
    );
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({});
    request.flush({ data: { watchhistory: [] } });
  });

  it('toggles a video like', () => {
    service.toggleLike('video-id').subscribe();

    const request = httpTestingController.expectOne(
      'http://localhost:8000/api/v1/videos/toggleLike/video-id',
    );
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({});
    request.flush({ success: true, message: 'Liked video successfully' });
  });

  it('updates a video using multipart form data', () => {
    const thumbnail = new File(['image content'], 'thumbnail.jpg', { type: 'image/jpeg' });
    const formData = new FormData();
    formData.append('title', 'Updated title');
    formData.append('description', 'Updated description');
    formData.append('thumbnail', thumbnail);

    service.updateVideo('video-id', formData).subscribe();

    const request = httpTestingController.expectOne('http://localhost:8000/api/v1/videos/video-id');
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toBeInstanceOf(FormData);
    expect(request.request.body.get('title')).toBe('Updated title');
    expect(request.request.body.get('description')).toBe('Updated description');
    expect(request.request.body.get('thumbnail')).toBe(thumbnail);
    request.flush({ data: { _id: 'video-id' } });
  });

  it('deletes a video by id', () => {
    service.deleteVideo('video-id').subscribe();

    const request = httpTestingController.expectOne('http://localhost:8000/api/v1/videos/video-id');
    expect(request.request.method).toBe('DELETE');
    request.flush({ success: true });
  });

  it('uploads video details and files as multipart form data', () => {
    const videoFile = new File(['video content'], 'video.mp4', { type: 'video/mp4' });
    const thumbnail = new File(['image content'], 'thumbnail.jpg', { type: 'image/jpeg' });
    const formData = new FormData();
    formData.append('title', 'A video');
    formData.append('description', 'A video description');
    formData.append('videoFile', videoFile);
    formData.append('thumbnail', thumbnail);

    service.uploadVideo(formData).subscribe();

    const request = httpTestingController.expectOne('http://localhost:8000/api/v1/videos');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toBeInstanceOf(FormData);
    expect(request.request.body.get('title')).toBe('A video');
    expect(request.request.body.get('description')).toBe('A video description');
    expect(request.request.body.get('videoFile')).toBe(videoFile);
    expect(request.request.body.get('thumbnail')).toBe(thumbnail);
    request.flush({ data: { _id: 'video-id' } });
  });
});
