import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Tweet } from '../../../core/models/tweet.model';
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
  protected readonly skeletonCards = Array.from({ length: 6 }, (_, index) => index);

  ngOnInit(): void {
    this.loadTweets(true);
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

  protected getErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.status === 0) {
      return 'We couldn’t connect to the tweet feed. Check your connection and try again.';
    }

    return 'We couldn’t load tweets right now. Please try again.';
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
