import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Auth } from '../../../core/services/auth';
import { Subscriptions } from '../../../core/services/subscriptions';
import { Videos } from '../../../core/services/videos';
import { WatchVideo } from './watch-video';

describe('WatchVideo', () => {
  let component: WatchVideo;
  let fixture: ComponentFixture<WatchVideo>;
  let toggleSubscription: ReturnType<typeof vi.fn>;
  let toggleLike: ReturnType<typeof vi.fn>;
  let toggleFromWatchList: ReturnType<typeof vi.fn>;
  let getPublishedVideo: ReturnType<typeof vi.fn>;
  const channel = {
    _id: 'channel-id',
    username: 'creator',
    fullname: 'Creator Name',
    avatar: { url: 'https://example.com/avatar.png' },
    subscribersCount: 24,
    subscribedToCount: 3,
    isSubscribed: false,
  };

  beforeEach(async () => {
    toggleSubscription = vi.fn().mockReturnValue(of({ success: true }));
    toggleLike = vi.fn().mockReturnValue(of({ message: 'Liked video successfully' }));
    toggleFromWatchList = vi.fn().mockReturnValue(of({ success: true }));
    getPublishedVideo = vi.fn().mockReturnValue(
      of({
        data: {
          _id: 'video-id',
          title: 'A video',
          description: 'A description',
          videoFile: { url: 'https://example.com/video.mp4' },
          thumbnail: { url: 'https://example.com/thumbnail.jpg' },
          duration: 100,
          views: 42,
          createdAt: '2026-12-29T00:00:00.000Z',
          ownerDetails: {
            username: 'creator',
            avatar: { url: 'https://example.com/avatar.png' },
            subscriberCount: 24,
          },
        },
      }),
    );

    await TestBed.configureTestingModule({
      imports: [WatchVideo],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ videoId: 'video-id' }) } },
        },
        {
          provide: Auth,
          useValue: {
            currentUser: signal({
              _id: 'viewer-id',
              username: 'viewer',
              email: 'viewer@example.com',
              fullname: 'Viewer',
              avatar: { url: 'https://example.com/viewer.png' },
            }),
            getChannelDetails: vi.fn().mockReturnValue(of({ data: channel })),
          },
        },
        { provide: Subscriptions, useValue: { toggleSubscription } },
        { provide: Videos, useValue: { getPublishedVideo, toggleLike, toggleFromWatchList } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(WatchVideo);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('shows the channel owner, subscriber count, and subscribe action', () => {
    expect(component).toBeTruthy();
    expect(getPublishedVideo).toHaveBeenCalledWith('video-id');
    expect(toggleFromWatchList).toHaveBeenCalledWith('add', 'video-id');

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Creator Name');
    expect(compiled.textContent).toContain('24 subscribers');
    expect(compiled.querySelector('button.subscribe-button')?.textContent).toContain('Subscribe');
  });

  it('toggles subscription state and subscriber count after success', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    compiled.querySelector<HTMLButtonElement>('.subscribe-button')?.click();
    fixture.detectChanges();

    expect(toggleSubscription).toHaveBeenCalledWith('channel-id');
    expect(compiled.querySelector('button.subscribe-button')?.textContent).toContain('Subscribed');
    expect(compiled.textContent).toContain('25 subscribers');
  });

  it('toggles the video like and reflects the server result', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const likeButton = compiled.querySelector<HTMLButtonElement>('.like-button');

    likeButton?.click();
    fixture.detectChanges();

    expect(toggleLike).toHaveBeenCalledWith('video-id');
    expect(likeButton?.getAttribute('aria-pressed')).toBe('true');
    expect(likeButton?.textContent).toContain('Liked');

    toggleLike.mockReturnValueOnce(of({ message: 'Like removed successfully' }));
    likeButton?.click();
    fixture.detectChanges();

    expect(likeButton?.getAttribute('aria-pressed')).toBe('false');
    expect(likeButton?.textContent).toContain('Like');
  });
});
