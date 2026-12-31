import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { convertToParamMap, provideRouter } from '@angular/router';
import { ActivatedRoute, ParamMap } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';
import type { ChannelDetails } from '../../core/models/user.model';
import { Auth } from '../../core/services/auth';
import { Tweets } from '../../core/services/tweets';
import { Videos } from '../../core/services/videos';
import { UploadDialog } from '../../shared/components/upload-dialog/upload-dialog';
import { Channel } from './channel';

describe('Channel', () => {
  let fixture: ComponentFixture<Channel>;
  let routeParams: BehaviorSubject<ParamMap>;
  let getChannelDetails: ReturnType<typeof vi.fn>;
  let getMyChannelVideos: ReturnType<typeof vi.fn>;
  let getPublishedVideos: ReturnType<typeof vi.fn>;
  let getUserTweets: ReturnType<typeof vi.fn>;
  let openDialog: ReturnType<typeof vi.fn>;

  const channelDetails: ChannelDetails = {
    _id: 'channel-id',
    username: 'example',
    fullname: 'Example Creator',
    avatar: { url: 'https://example.com/avatar.png' },
    subscribersCount: 14,
    subscribedToCount: 3,
    isSubscribed: false,
  };
  const videoPage = {
    docs: [
      {
        _id: 'video-id',
        title: 'My video',
        description: 'A video description',
        videoFile: { url: 'https://example.com/video.mp4' },
        thumbnail: { url: 'https://example.com/thumbnail.jpg' },
        duration: 100,
        views: 42,
        isPublished: true,
        createdAt: '2026-12-29T00:00:00.000Z',
        ownerDetails: {
          username: 'example',
          avatar: { url: 'https://example.com/avatar.png' },
        },
      },
    ],
    page: 1,
    totalPages: 1,
    hasNextPage: false,
  };
  const tweet = {
    _id: 'tweet-id',
    content: 'A channel update',
    owner: 'channel-id',
    createdAt: '2026-12-29T00:00:00.000Z',
    updatedAt: '2026-12-29T00:00:00.000Z',
  };

  beforeEach(async () => {
    routeParams = new BehaviorSubject(convertToParamMap({}));
    getChannelDetails = vi.fn().mockReturnValue(of({ data: channelDetails }));
    getMyChannelVideos = vi.fn().mockReturnValue(of({ data: videoPage }));
    getPublishedVideos = vi.fn().mockReturnValue(of({ data: videoPage }));
    getUserTweets = vi.fn().mockReturnValue(of({ data: [tweet] }));
    openDialog = vi.fn().mockReturnValue({ afterClosed: () => of(undefined) });

    await TestBed.configureTestingModule({
      imports: [Channel],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { paramMap: routeParams.asObservable() },
        },
        {
          provide: Auth,
          useValue: {
            currentUser: signal({
              _id: 'channel-id',
              username: 'example',
              email: 'example@example.com',
              fullname: 'Example Creator',
              avatar: { url: 'https://example.com/avatar.png' },
            }),
            getChannelDetails,
          },
        },
        {
          provide: Videos,
          useValue: {
            getMyChannelVideos,
            getPublishedVideos,
          },
        },
        { provide: Tweets, useValue: { getUserTweets } },
        { provide: MatDialog, useValue: { open: openDialog } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Channel);
  });

  it('loads the signed-in user channel and its private channel-video endpoint', () => {
    fixture.detectChanges();

    expect(getChannelDetails).toHaveBeenCalledWith('example');
    expect(getMyChannelVideos).toHaveBeenCalledWith({
      page: 1,
      limit: 12,
      sortBy: 'createdAt',
      sortType: 'desc',
    });
    expect(getPublishedVideos).not.toHaveBeenCalled();
    expect(getUserTweets).toHaveBeenCalledWith('channel-id');

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Example Creator');
    expect(compiled.textContent).toContain('14 subscribers');
    expect(compiled.textContent).toContain('Your channel');
    expect(compiled.querySelector('.video-grid')).toBeTruthy();
    expect(compiled.querySelector('.channel-tweet-card')).toBeNull();
  });

  it('switches between the channel video and tweet tabs', () => {
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    const tabs = compiled.querySelectorAll<HTMLButtonElement>('.channel-content-tabs button');

    tabs[1].click();
    fixture.detectChanges();
    expect(tabs[1].getAttribute('aria-pressed')).toBe('true');
    expect(compiled.querySelector('.video-grid')).toBeNull();
    expect(compiled.querySelector('.channel-tweet-card')).toBeTruthy();

    tabs[0].click();
    fixture.detectChanges();
    expect(tabs[0].getAttribute('aria-pressed')).toBe('true');
    expect(compiled.querySelector('.video-grid')).toBeTruthy();
    expect(compiled.querySelector('.channel-tweet-card')).toBeNull();
  });

  it('loads a foreign channel and filters its videos by channel id', () => {
    const foreignChannel = { ...channelDetails, _id: 'foreign-id', username: 'another-creator' };
    getChannelDetails.mockReturnValue(of({ data: foreignChannel }));
    routeParams.next(convertToParamMap({ username: 'another-creator' }));
    fixture.detectChanges();

    expect(getChannelDetails).toHaveBeenCalledWith('another-creator');
    expect(getPublishedVideos).toHaveBeenCalledWith({
      page: 1,
      limit: 12,
      sortBy: 'createdAt',
      sortType: 'desc',
      userId: 'foreign-id',
    });
    expect(getMyChannelVideos).not.toHaveBeenCalled();
    expect(getUserTweets).toHaveBeenCalledWith('foreign-id');

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Creator channel');
    expect(compiled.textContent).not.toContain('Your channel');
    expect(compiled.querySelector('.video-options-button')).toBeNull();
  });

  it('opens the shared edit and delete dialog for an owner video', () => {
    openDialog.mockReturnValue({ afterClosed: () => of({ action: 'deleted' }) });
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    compiled.querySelector<HTMLButtonElement>('.video-options-button')?.click();
    fixture.detectChanges();

    expect(openDialog).toHaveBeenCalledWith(
      UploadDialog,
      expect.objectContaining({
        data: { mode: 'edit', video: videoPage.docs[0] },
      }),
    );
    expect(compiled.textContent).toContain('No videos here just yet');
  });

  it('opens the shared edit dialog for an owner tweet and removes deleted tweets', () => {
    openDialog.mockReturnValue({ afterClosed: () => of({ action: 'deleted' }) });
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    compiled.querySelector<HTMLButtonElement>('.channel-content-tabs button:last-child')?.click();
    fixture.detectChanges();
    compiled.querySelector<HTMLButtonElement>('.channel-tweet-card .video-options-button')?.click();
    fixture.detectChanges();

    expect(openDialog).toHaveBeenCalledWith(
      UploadDialog,
      expect.objectContaining({
        data: { mode: 'edit', tweet },
      }),
    );
    expect(compiled.querySelector('.channel-tweet-card')).toBeNull();
  });
});
