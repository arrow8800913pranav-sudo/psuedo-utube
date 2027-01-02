import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, computed, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatDialog } from '@angular/material/dialog';
import { MatMenuModule } from '@angular/material/menu';
import { ActivatedRoute, RouterLink } from '@angular/router';
import type {
  UploadDialogData,
  UploadDialogResult,
} from '../../shared/components/upload-dialog/upload-dialog';
import { UploadDialog } from '../../shared/components/upload-dialog/upload-dialog';
import type { ChannelDetails } from '../../core/models/user.model';
import type { Tweet } from '../../core/models/tweet.model';
import type { PublishedVideo, VideoDetails } from '../../core/models/video.model';
import { Auth } from '../../core/services/auth';
import { ContentChanges } from '../../core/services/content-changes';
import { Tweets } from '../../core/services/tweets';
import { Videos } from '../../core/services/videos';

type ChannelPlaylistId = 'history' | 'liked';

interface ChannelPlaylistCard {
  id: ChannelPlaylistId;
  title: string;
  description: string;
  videos: VideoDetails[];
}

@Component({
  imports: [DatePipe, DecimalPipe, MatMenuModule, RouterLink],
  selector: 'app-channel',
  styleUrls: ['./channel.scss', './channel-playlists.scss'],
  templateUrl: './channel.html',
})
export class Channel implements OnInit {
  private readonly auth = inject(Auth);
  private readonly contentChanges = inject(ContentChanges);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialog = inject(MatDialog);
  private readonly route = inject(ActivatedRoute);
  private readonly tweetsService = inject(Tweets);
  private readonly videosService = inject(Videos);
  private readonly pageSize = 12;
  private requestedUsername = '';
  private currentPage = 0;
  private requestSequence = 0;

  protected readonly channel = signal<ChannelDetails | null>(null);
  protected readonly videos = signal<PublishedVideo[]>([]);
  protected readonly tweets = signal<Tweet[]>([]);
  protected readonly loading = signal(true);
  protected readonly tweetsLoading = signal(true);
  protected readonly loadingMore = signal(false);
  protected readonly hasMore = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly tweetsErrorMessage = signal('');
  protected readonly activeTab = signal<'videos' | 'tweets' | 'playlists'>('videos');
  protected readonly watchHistory = signal<VideoDetails[]>([]);
  protected readonly likedVideos = signal<VideoDetails[]>([]);
  protected readonly selectedPlaylist = signal<ChannelPlaylistId | null>(null);
  protected readonly removingHistoryVideoId = signal<string | null>(null);
  protected readonly historyActionError = signal('');
  protected readonly playlistCards = computed<ChannelPlaylistCard[]>(() => [
    {
      id: 'history',
      title: 'History',
      description: 'Videos you’ve watched',
      videos: this.watchHistory(),
    },
    {
      id: 'liked',
      title: 'Liked videos',
      description: 'Videos you’ve liked',
      videos: this.likedVideos(),
    },
  ]);
  protected readonly selectedPlaylistVideos = computed(() => {
    const playlist = this.selectedPlaylist();
    if (playlist === 'history') {
      return this.watchHistory();
    }
    if (playlist === 'liked') {
      return this.likedVideos();
    }
    return [];
  });
  protected readonly selectedPlaylistTitle = computed(() =>
    this.selectedPlaylist() === 'history' ? 'History' : 'Liked videos',
  );
  protected readonly playlistsLoading = signal(false);
  protected readonly playlistsErrorMessage = signal('');
  protected readonly skeletonCards = Array.from({ length: 8 }, (_, index) => index);

  ngOnInit(): void {
    this.contentChanges.changes
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(({ resource, action }) => {
        if (action !== 'created' || !this.isOwnChannel()) {
          return;
        }

        if (resource === 'tweet') {
          this.loadTweets(this.requestSequence);
        } else {
          this.loadVideos(true, this.requestSequence);
        }
      });

    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const username = params.get('username') ?? this.auth.currentUser()?.username;
      if (!username) {
        this.errorMessage.set('We couldn’t identify this channel. Please try again.');
        this.loading.set(false);
        return;
      }

      this.loadChannel(username);
    });
  }

  protected isOwnChannel(): boolean {
    return (
      this.channel()?.username.toLowerCase() === this.auth.currentUser()?.username.toLowerCase()
    );
  }

  protected retry(): void {
    if (this.channel()) {
      this.loadVideos(this.videos().length === 0);
    } else if (this.requestedUsername) {
      this.loadChannel(this.requestedUsername);
    }
  }

  protected retryTweets(): void {
    this.loadTweets(this.requestSequence);
  }

  protected setTab(tab: 'videos' | 'tweets' | 'playlists'): void {
    if (tab === 'playlists') {
      this.selectedPlaylist.set(null);
      this.historyActionError.set('');
    }
    this.activeTab.set(tab);
  }

  protected openPlaylist(playlist: ChannelPlaylistId): void {
    this.selectedPlaylist.set(playlist);
    this.historyActionError.set('');
  }

  protected closePlaylist(): void {
    this.selectedPlaylist.set(null);
    this.historyActionError.set('');
  }

  protected retryPlaylists(): void {
    this.loadPlaylists(this.requestSequence);
  }

  protected removeFromWatchHistory(video: VideoDetails): void {
    if (!this.isOwnChannel() || this.removingHistoryVideoId()) {
      return;
    }

    this.removingHistoryVideoId.set(video._id);
    this.historyActionError.set('');
    this.videosService
      .toggleFromWatchList('delete', video._id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.watchHistory.update((history) =>
            history.filter((historyVideo) => historyVideo._id !== video._id),
          );
          this.removingHistoryVideoId.set(null);
        },
        error: (error: unknown) => {
          this.historyActionError.set(this.getHistoryActionErrorMessage(error));
          this.removingHistoryVideoId.set(null);
        },
      });
  }

  protected loadMore(): void {
    if (this.loadingMore() || this.loading() || !this.hasMore()) {
      return;
    }

    this.loadVideos(false);
  }

  protected openVideoOptions(video: PublishedVideo): void {
    const dialogRef = this.dialog.open<UploadDialog, UploadDialogData, UploadDialogResult>(
      UploadDialog,
      {
        width: 'min(32rem, calc(100vw - 2rem))',
        maxHeight: '90dvh',
        data: { mode: 'edit', video },
      },
    );

    dialogRef.afterClosed().subscribe((result) => {
      if (!result) {
        return;
      }

      if (result.action === 'deleted') {
        const wasLastLoadedVideo = this.videos().length === 1;
        this.videos.update((currentVideos) =>
          currentVideos.filter((currentVideo) => currentVideo._id !== video._id),
        );
        if (wasLastLoadedVideo && this.hasMore()) {
          this.loadVideos(false);
        }
        return;
      }

      if ('video' in result) {
        this.videos.update((currentVideos) =>
          currentVideos.map((currentVideo) =>
            currentVideo._id === video._id
              ? { ...currentVideo, ...result.video, ownerDetails: currentVideo.ownerDetails }
              : currentVideo,
          ),
        );
      }
    });
  }

  protected openTweetOptions(tweet: Tweet): void {
    const dialogRef = this.dialog.open<UploadDialog, UploadDialogData, UploadDialogResult>(
      UploadDialog,
      {
        width: 'min(32rem, calc(100vw - 2rem))',
        maxHeight: '90dvh',
        data: { mode: 'edit', tweet },
      },
    );

    dialogRef.afterClosed().subscribe((result) => {
      if (!result) {
        return;
      }

      if (result.action === 'deleted') {
        this.tweets.update((currentTweets) =>
          currentTweets.filter((currentTweet) => currentTweet._id !== tweet._id),
        );
        return;
      }

      if ('tweet' in result) {
        this.tweets.update((currentTweets) =>
          currentTweets.map((currentTweet) =>
            currentTweet._id === tweet._id ? { ...currentTweet, ...result.tweet } : currentTweet,
          ),
        );
      }
    });
  }

  protected formatDuration(duration: number): string {
    if (!Number.isFinite(duration) || duration < 0) {
      return '0:00';
    }

    const totalSeconds = Math.floor(duration);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    if (hours > 0) {
      return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    }

    return `${minutes}:${String(seconds).padStart(2, '0')}`;
  }

  private loadChannel(username: string): void {
    const requestSequence = ++this.requestSequence;
    this.requestedUsername = username;
    this.channel.set(null);
    this.videos.set([]);
    this.tweets.set([]);
    this.activeTab.set('videos');
    this.watchHistory.set([]);
    this.likedVideos.set([]);
    this.selectedPlaylist.set(null);
    this.removingHistoryVideoId.set(null);
    this.historyActionError.set('');
    this.playlistsLoading.set(false);
    this.playlistsErrorMessage.set('');
    this.currentPage = 0;
    this.hasMore.set(false);
    this.loading.set(true);
    this.tweetsLoading.set(true);
    this.errorMessage.set('');
    this.tweetsErrorMessage.set('');

    this.auth.getChannelDetails(username).subscribe({
      next: ({ data }) => {
        if (requestSequence !== this.requestSequence) {
          return;
        }

        this.channel.set(data);
        if (data._id === this.auth.currentUser()?._id) {
          this.activeTab.set('playlists');
          this.loadPlaylists(requestSequence);
        }
        this.loadTweets(requestSequence);
        this.loadVideos(true, requestSequence);
      },
      error: (error: unknown) => {
        if (requestSequence !== this.requestSequence) {
          return;
        }

        this.errorMessage.set(this.getErrorMessage(error));
        this.loading.set(false);
        this.tweetsLoading.set(false);
      },
    });
  }

  private loadPlaylists(requestSequence: number): void {
    this.playlistsLoading.set(true);
    this.playlistsErrorMessage.set('');
    this.watchHistory.set([]);
    this.likedVideos.set([]);
    let remainingRequests = 2;
    const finishRequest = (): void => {
      remainingRequests -= 1;
      if (remainingRequests === 0 && requestSequence === this.requestSequence) {
        this.playlistsLoading.set(false);
      }
    };

    this.auth.getWatchHistory().subscribe({
      next: ({ data }) => {
        if (requestSequence === this.requestSequence) {
          this.watchHistory.set(data);
        }
        finishRequest();
      },
      error: (error: unknown) => {
        if (requestSequence === this.requestSequence) {
          this.playlistsErrorMessage.set(this.getErrorMessage(error));
        }
        finishRequest();
      },
    });

    this.videosService.getLikedVideos().subscribe({
      next: ({ data }) => {
        if (requestSequence === this.requestSequence) {
          this.likedVideos.set(data);
        }
        finishRequest();
      },
      error: (error: unknown) => {
        if (requestSequence === this.requestSequence) {
          this.playlistsErrorMessage.set(this.getErrorMessage(error));
        }
        finishRequest();
      },
    });
  }

  private loadTweets(requestSequence: number): void {
    const channel = this.channel();
    if (!channel) {
      return;
    }

    this.tweetsLoading.set(true);
    this.tweetsErrorMessage.set('');
    this.tweetsService.getUserTweets(channel._id).subscribe({
      next: ({ data }) => {
        if (requestSequence !== this.requestSequence) {
          return;
        }

        this.tweets.set(data);
        this.tweetsLoading.set(false);
      },
      error: (error: unknown) => {
        if (requestSequence !== this.requestSequence) {
          return;
        }

        this.tweetsErrorMessage.set(this.getErrorMessage(error));
        this.tweetsLoading.set(false);
      },
    });
  }

  private loadVideos(reset: boolean, requestSequence = this.requestSequence): void {
    const channel = this.channel();
    if (!channel) {
      return;
    }

    if (reset) {
      this.loading.set(true);
      this.videos.set([]);
      this.currentPage = 0;
      this.hasMore.set(false);
    } else {
      this.loadingMore.set(true);
    }
    this.errorMessage.set('');

    const query = {
      page: this.currentPage + 1,
      limit: this.pageSize,
      sortBy: 'createdAt' as const,
      sortType: 'desc' as const,
    };
    const request = this.isOwnChannel()
      ? this.videosService.getMyChannelVideos(query)
      : this.videosService.getPublishedVideos({ ...query, userId: channel._id });

    request.subscribe({
      next: ({ data }) => {
        if (requestSequence !== this.requestSequence) {
          return;
        }

        this.videos.update((currentVideos) =>
          reset ? data.docs : [...currentVideos, ...data.docs],
        );
        this.currentPage = data.page;
        this.hasMore.set(data.hasNextPage);
        this.loading.set(false);
        this.loadingMore.set(false);
      },
      error: (error: unknown) => {
        if (requestSequence !== this.requestSequence) {
          return;
        }

        this.errorMessage.set(this.getErrorMessage(error));
        this.loading.set(false);
        this.loadingMore.set(false);
      },
    });
  }

  private getErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.status === 0) {
      return 'We couldn’t connect to the channel. Check your connection and try again.';
    }

    return 'We couldn’t load this channel right now. Please try again.';
  }

  private getHistoryActionErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.status === 0) {
      return 'We couldn’t connect to remove this video from your history. Try again.';
    }

    if (
      error instanceof HttpErrorResponse &&
      typeof error.error === 'object' &&
      error.error !== null &&
      'message' in error.error &&
      typeof error.error.message === 'string'
    ) {
      return error.error.message;
    }

    return 'We couldn’t remove this video from your history. Please try again.';
  }
}
