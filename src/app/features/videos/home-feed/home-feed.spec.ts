import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ContentChanges } from '../../../core/services/content-changes';
import { Videos } from '../../../core/services/videos';
import { HomeFeed } from './home-feed';

describe('HomeFeed', () => {
  let fixture: ComponentFixture<HomeFeed>;
  let getPublishedVideos: ReturnType<typeof vi.fn>;
  let getSubscribedVideos: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    getPublishedVideos = vi.fn().mockReturnValue(
      of({
        data: {
          docs: [
            {
              _id: 'video-1',
              title: 'A thoughtful video',
              description: 'A description',
              videoFile: { url: 'https://example.com/video.mp4' },
              thumbnail: { url: 'https://example.com/thumbnail.jpg' },
              duration: 125,
              views: 42,
              createdAt: '2026-12-29T00:00:00.000Z',
              ownerDetails: {
                username: 'creator',
                avatar: { url: 'https://example.com/avatar.jpg' },
              },
            },
          ],
          page: 1,
          totalPages: 1,
          hasNextPage: false,
        },
      }),
    );
    getSubscribedVideos = vi.fn().mockReturnValue(
      of({
        data: {
          docs: [],
          page: 1,
          totalPages: 0,
          hasNextPage: false,
        },
      }),
    );

    await TestBed.configureTestingModule({
      imports: [HomeFeed],
      providers: [
        provideRouter([]),
        { provide: Videos, useValue: { getPublishedVideos, getSubscribedVideos } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(HomeFeed);
  });

  it('loads published videos and renders accessible video cards', () => {
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(getPublishedVideos).toHaveBeenCalledWith({
      page: 1,
      limit: 12,
      query: '',
      sortBy: 'createdAt',
      sortType: 'desc',
    });
    expect(compiled.querySelector('h1')?.textContent).toContain('Explore videos');
    expect(compiled.textContent).toContain('A thoughtful video');
    expect(compiled.textContent).toContain('creator');
    expect(compiled.querySelector('a[href="/watch/video-1"]')).toBeTruthy();
  });

  it('requests the next page when more videos are available', () => {
    getPublishedVideos.mockReturnValue(
      of({
        data: {
          docs: [
            {
              _id: 'video-1',
              title: 'A thoughtful video',
              description: 'A description',
              videoFile: { url: 'https://example.com/video.mp4' },
              thumbnail: { url: 'https://example.com/thumbnail.jpg' },
              duration: 125,
              views: 42,
              createdAt: '2026-12-29T00:00:00.000Z',
              ownerDetails: {
                username: 'creator',
                avatar: { url: 'https://example.com/avatar.jpg' },
              },
            },
          ],
          page: 1,
          totalPages: 2,
          hasNextPage: true,
        },
      }),
    );
    fixture.detectChanges();
    (fixture.nativeElement as HTMLElement)
      .querySelector<HTMLButtonElement>('.load-more-button')
      ?.click();
    fixture.detectChanges();

    expect(getPublishedVideos).toHaveBeenLastCalledWith({
      page: 2,
      limit: 12,
      query: '',
      sortBy: 'createdAt',
      sortType: 'desc',
    });
  });

  it('loads the subscribed videos when the Subscribed tab is selected', () => {
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const subscribedTab = Array.from(
      compiled.querySelectorAll<HTMLButtonElement>('.feed-tabs button'),
    ).find((button) => button.textContent?.includes('Subscribed'));
    subscribedTab?.click();
    fixture.detectChanges();

    expect(getSubscribedVideos).toHaveBeenCalledWith({
      page: 1,
      limit: 12,
      query: '',
      sortBy: 'createdAt',
      sortType: 'desc',
    });
    expect(subscribedTab?.getAttribute('aria-pressed')).toBe('true');
    expect(getPublishedVideos).toHaveBeenCalledTimes(1);
  });

  it('refreshes the video list after a video is updated', () => {
    fixture.detectChanges();
    const updatedVideo = {
      _id: 'video-1',
      title: 'Updated video title',
      description: 'A description',
      videoFile: { url: 'https://example.com/video.mp4' },
      thumbnail: { url: 'https://example.com/thumbnail.jpg' },
      duration: 125,
      views: 42,
      createdAt: '2026-12-29T00:00:00.000Z',
      ownerDetails: {
        username: 'creator',
        avatar: { url: 'https://example.com/avatar.jpg' },
      },
    };
    getPublishedVideos.mockReturnValueOnce(
      of({
        data: {
          docs: [updatedVideo],
          page: 1,
          totalPages: 1,
          hasNextPage: false,
        },
      }),
    );

    TestBed.inject(ContentChanges).notify({
      resource: 'video',
      id: 'video-1',
      action: 'updated',
    });
    fixture.detectChanges();

    expect(getPublishedVideos).toHaveBeenCalledTimes(2);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Updated video title');
  });
});
