import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import type { ChannelDetails } from '../../../core/models/user.model';
import type { VideoDetails } from '../../../core/models/video.model';
import { CommentThread } from '../../../shared/components/comment-thread/comment-thread';
import { Auth } from '../../../core/services/auth';
import { ContentChanges } from '../../../core/services/content-changes';
import { Subscriptions } from '../../../core/services/subscriptions';
import { Videos } from '../../../core/services/videos';

@Component({
  imports: [CommentThread, DatePipe, DecimalPipe, RouterLink],
  selector: 'app-watch-video',
  styleUrl: './watch-video.scss',
  templateUrl: './watch-video.html',
})
export class WatchVideo implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(Auth);
  private readonly contentChanges = inject(ContentChanges);
  private readonly destroyRef = inject(DestroyRef);
  private readonly subscriptionsService = inject(Subscriptions);
  private readonly videosService = inject(Videos);

  protected readonly video = signal<VideoDetails | null>(null);
  protected readonly channel = signal<ChannelDetails | null>(null);
  protected readonly loading = signal(true);
  protected readonly loadingSubscription = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly channelErrorMessage = signal('');
  protected readonly subscriptionErrorMessage = signal('');
  protected readonly videoLiked = signal<boolean | null>(null);
  protected readonly likingVideo = signal(false);
  protected readonly likeErrorMessage = signal('');
  protected readonly watchHistoryErrorMessage = signal('');

  ngOnInit(): void {
    const videoId = this.route.snapshot.paramMap.get('videoId');
    if (!videoId) {
      this.errorMessage.set(
        'This video link is incomplete. Return to the home feed to choose a video.',
      );
      this.loading.set(false);
      return;
    }

    this.loadVideo(videoId);
    this.contentChanges.changes
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((change) => {
        if (
          change.resource === 'video' &&
          change.id === videoId &&
          change.action === 'updated'
        ) {
          this.loadVideo(videoId);
        }
      });
  }

  protected retry(): void {
    const videoId = this.route.snapshot.paramMap.get('videoId');
    if (videoId) {
      this.loadVideo(videoId);
    }
  }

  protected isOwnChannel(channel: ChannelDetails): boolean {
    return channel._id === this.auth.currentUser()?._id;
  }

  protected toggleSubscription(): void {
    const channel = this.channel();
    if (!channel || this.isOwnChannel(channel) || this.loadingSubscription()) {
      return;
    }

    this.loadingSubscription.set(true);
    this.subscriptionErrorMessage.set('');
    this.subscriptionsService.toggleSubscription(channel._id).subscribe({
      next: () => {
        this.channel.update((currentChannel) => {
          if (!currentChannel) {
            return currentChannel;
          }

          const isSubscribed = !currentChannel.isSubscribed;
          return {
            ...currentChannel,
            isSubscribed,
            subscribersCount: Math.max(
              0,
              currentChannel.subscribersCount + (isSubscribed ? 1 : -1),
            ),
          };
        });
        this.loadingSubscription.set(false);
      },
      error: (error: unknown) => {
        this.subscriptionErrorMessage.set(this.getChannelErrorMessage(error));
        this.loadingSubscription.set(false);
      },
    });
  }

  protected toggleVideoLike(): void {
    const video = this.video();
    if (!video || this.likingVideo()) {
      return;
    }

    this.likingVideo.set(true);
    this.likeErrorMessage.set('');
    this.videosService.toggleLike(video._id).subscribe({
      next: ({ message }) => {
        this.videoLiked.set(message.startsWith('Liked '));
        this.likingVideo.set(false);
      },
      error: (error: unknown) => {
        this.likeErrorMessage.set(this.getLikeErrorMessage(error));
        this.likingVideo.set(false);
      },
    });
  }

  private loadVideo(videoId: string): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.channel.set(null);
    this.channelErrorMessage.set('');
    this.videoLiked.set(null);
    this.watchHistoryErrorMessage.set('');
    this.videosService.getPublishedVideo(videoId).subscribe({
      next: ({ data }) => {
        this.video.set(data);
        this.loading.set(false);
        this.videosService.toggleFromWatchList('add', videoId).subscribe({
          error: (error: unknown) => {
            this.watchHistoryErrorMessage.set(this.getHistoryErrorMessage(error));
          },
        });
        const ownerUsername = data.ownerDetails?.username;
        if (ownerUsername) {
          this.loadChannel(ownerUsername);
        }
      },
      error: (error: unknown) => {
        this.errorMessage.set(
          error instanceof HttpErrorResponse && error.status === 0
            ? 'We couldn’t connect to the video. Check your connection and try again.'
            : 'This video couldn’t be loaded. It may have been removed or unpublished.',
        );
        this.loading.set(false);
      },
    });
  }

  private loadChannel(username: string): void {
    this.auth.getChannelDetails(username).subscribe({
      next: ({ data }) => this.channel.set(data),
      error: (error: unknown) => {
        this.channelErrorMessage.set(this.getChannelErrorMessage(error));
      },
    });
  }

  private getChannelErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.status === 0) {
      return 'Unable to reach the server. Check your connection and try again.';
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

    return 'Channel information is unavailable right now. Please try again.';
  }

  private getLikeErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.status === 0) {
      return 'Unable to update this like. Check your connection and try again.';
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

    return 'Unable to update this like right now. Please try again.';
  }

  private getHistoryErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.status === 0) {
      return 'We couldn’t save this video to your watch history. Check your connection and try again.';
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

    return 'We couldn’t save this video to your watch history right now.';
  }
}
