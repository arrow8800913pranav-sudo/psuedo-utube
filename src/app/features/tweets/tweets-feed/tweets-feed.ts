import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import type { Tweet } from '../../../core/models/tweet.model';
import { ContentChanges } from '../../../core/services/content-changes';
import { CommentThread } from '../../../shared/components/comment-thread/comment-thread';
import { Tweets } from '../../../core/services/tweets';

type TweetFeedTab = 'latest' | 'subscribed';

@Component({
  imports: [CommentThread, DatePipe, DecimalPipe, RouterLink],
  selector: 'app-tweets-feed',
  styleUrl: './tweets-feed.scss',
  templateUrl: './tweets-feed.html',
})
export class TweetsFeed implements OnInit {
  private readonly contentChanges = inject(ContentChanges);
  private readonly destroyRef = inject(DestroyRef);
  private readonly tweetsService = inject(Tweets);
  private readonly pageSize = 12;
  private currentPage = 0;
  private requestSequence = 0;

  protected readonly tweets = signal<Tweet[]>([]);
  protected readonly loading = signal(true);
  protected readonly loadingMore = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly hasMore = signal(false);
  protected readonly activeTab = signal<TweetFeedTab>('latest');
  protected readonly activeCommentTweetId = signal<string | null>(null);
  protected readonly tweetLikeStates = signal<Record<string, boolean>>({});
  protected readonly likingTweetIds = signal<Set<string>>(new Set());
  protected readonly likeErrorMessage = signal('');
  protected readonly skeletonCards = Array.from({ length: 6 }, (_, index) => index);

  ngOnInit(): void {
    this.loadTweets(true);
    this.contentChanges.changes
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(({ resource }) => {
        if (resource === 'tweet') {
          this.loadTweets(true);
        }
      });
  }

  protected setTab(tab: TweetFeedTab): void {
    if (this.activeTab() === tab) {
      return;
    }

    this.activeTab.set(tab);
    this.activeCommentTweetId.set(null);
    this.loadTweets(true);
  }

  protected retry(): void {
    this.loadTweets(this.tweets().length === 0);
  }

  protected loadMore(): void {
    if (this.loadingMore() || this.loading() || !this.hasMore()) {
      return;
    }

    this.loadTweets(false);
  }

  protected toggleComments(tweetId: string): void {
    this.activeCommentTweetId.update((activeTweetId) =>
      activeTweetId === tweetId ? null : tweetId,
    );
  }

  protected isTweetLiked(tweetId: string): boolean | null {
    return this.tweetLikeStates()[tweetId] ?? null;
  }

  protected isLikingTweet(tweetId: string): boolean {
    return this.likingTweetIds().has(tweetId);
  }

  protected toggleTweetLike(tweetId: string): void {
    if (this.isLikingTweet(tweetId)) {
      return;
    }

    this.likingTweetIds.update((ids) => new Set(ids).add(tweetId));
    this.likeErrorMessage.set('');
    this.tweetsService.toggleLike(tweetId).subscribe({
      next: ({ message }) => {
        this.tweetLikeStates.update((states) => ({
          ...states,
          [tweetId]: message.startsWith('Liked '),
        }));
        this.likingTweetIds.update((ids) => {
          const nextIds = new Set(ids);
          nextIds.delete(tweetId);
          return nextIds;
        });
      },
      error: (error: unknown) => {
        this.likeErrorMessage.set(this.getLikeErrorMessage(error));
        this.likingTweetIds.update((ids) => {
          const nextIds = new Set(ids);
          nextIds.delete(tweetId);
          return nextIds;
        });
      },
    });
  }

  protected getErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.status === 0) {
      return 'We couldn’t connect to the tweet feed. Check your connection and try again.';
    }

    return 'We couldn’t load tweets right now. Please try again.';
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

  private loadTweets(reset: boolean): void {
    const requestSequence = ++this.requestSequence;
    if (reset) {
      this.loading.set(true);
      this.tweets.set([]);
      this.currentPage = 0;
      this.hasMore.set(false);
    } else {
      this.loadingMore.set(true);
    }
    this.errorMessage.set('');

    const handleError = (error: unknown): void => {
      if (requestSequence !== this.requestSequence) {
        return;
      }

      this.errorMessage.set(this.getErrorMessage(error));
      this.loading.set(false);
      this.loadingMore.set(false);
    };

    if (this.activeTab() === 'subscribed') {
      this.tweetsService.getSubscribedTweets().subscribe({
        next: ({ data }) => {
          if (requestSequence !== this.requestSequence) {
            return;
          }

          this.tweets.set(data);
          this.hasMore.set(false);
          this.loading.set(false);
          this.loadingMore.set(false);
        },
        error: handleError,
      });
      return;
    }

    this.tweetsService
      .getAllTweets({
        page: this.currentPage + 1,
        limit: this.pageSize,
      })
      .subscribe({
        next: ({ data }) => {
          if (requestSequence !== this.requestSequence) {
            return;
          }

          this.tweets.update((currentTweets) =>
            reset ? data.docs : [...currentTweets, ...data.docs],
          );
          this.currentPage = data.page;
          this.hasMore.set(data.hasNextPage);
          this.loading.set(false);
          this.loadingMore.set(false);
        },
        error: handleError,
      });
  }
}
