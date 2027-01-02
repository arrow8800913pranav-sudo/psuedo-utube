import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { PublishedVideo, PublishedVideoQuery } from '../../../core/models/video.model';
import { ContentChanges } from '../../../core/services/content-changes';
import { Videos } from '../../../core/services/videos';

type VideoFeedTab = 'latest' | 'popular' | 'subscribed';

@Component({
  imports: [DatePipe, DecimalPipe, ReactiveFormsModule, RouterLink],
  selector: 'app-home-feed',
  styleUrl: './home-feed.scss',
  templateUrl: './home-feed.html',
})
export class HomeFeed implements OnInit {
  private readonly contentChanges = inject(ContentChanges);
  private readonly destroyRef = inject(DestroyRef);
  private readonly videosService = inject(Videos);
  private readonly pageSize = 12;

  protected readonly videos = signal<PublishedVideo[]>([]);
  protected readonly loading = signal(true);
  protected readonly loadingMore = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly hasMore = signal(false);
  protected readonly activeTab = signal<VideoFeedTab>('latest');
  protected readonly searchControl = new FormControl('', { nonNullable: true });
  protected readonly skeletonCards = Array.from({ length: 8 }, (_, index) => index);
  protected readonly searchQuery = signal('');
  private currentPage = 0;
  private requestSequence = 0;

  ngOnInit(): void {
    this.loadVideos(true);
    this.contentChanges.changes
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(({ resource }) => {
        if (resource === 'video') {
          this.loadVideos(true);
        }
      });
  }

  protected search(): void {
    this.searchQuery.set(this.searchControl.value.trim());
    this.loadVideos(true);
  }

  protected setTab(tab: VideoFeedTab): void {
    if (this.activeTab() === tab) {
      return;
    }

    this.activeTab.set(tab);
    this.loadVideos(true);
  }

  protected retry(): void {
    this.loadVideos(this.videos().length === 0);
  }

  protected loadMore(): void {
    if (this.loadingMore() || this.loading() || !this.hasMore()) {
      return;
    }

    this.loadVideos(false);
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

  protected getErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.status === 0) {
      return 'We couldn’t connect to the video library. Check your connection and try again.';
    }

    return 'We couldn’t load videos right now. Please try again.';
  }

  protected searchQueryLabel(): string {
    const query = this.searchQuery();
    return query ? `No videos found for “${query}”` : 'No videos here just yet';
  }

  private loadVideos(reset: boolean): void {
    const requestSequence = ++this.requestSequence;
    if (reset) {
      this.loading.set(true);
      this.videos.set([]);
      this.currentPage = 0;
      this.hasMore.set(false);
    } else {
      this.loadingMore.set(true);
    }
    this.errorMessage.set('');

    const nextPage = this.currentPage + 1;
    const query = {
      page: nextPage,
      limit: this.pageSize,
      query: this.searchQuery(),
      sortBy: this.activeTab() === 'popular' ? 'views' : 'createdAt',
      sortType: 'desc',
    } satisfies Omit<PublishedVideoQuery, 'userId'>;
    const request =
      this.activeTab() === 'subscribed'
        ? this.videosService.getSubscribedVideos(query)
        : this.videosService.getPublishedVideos(query);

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
}
