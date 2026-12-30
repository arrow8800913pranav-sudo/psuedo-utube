import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import type { VideoDetails } from '../../../core/models/video.model';
import { Videos } from '../../../core/services/videos';

@Component({
  imports: [DatePipe, DecimalPipe, RouterLink],
  selector: 'app-watch-video',
  styleUrl: './watch-video.scss',
  templateUrl: './watch-video.html',
})
export class WatchVideo implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly videosService = inject(Videos);

  protected readonly video = signal<VideoDetails | null>(null);
  protected readonly loading = signal(true);
  protected readonly errorMessage = signal('');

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
  }

  protected retry(): void {
    const videoId = this.route.snapshot.paramMap.get('videoId');
    if (videoId) {
      this.loadVideo(videoId);
    }
  }

  private loadVideo(videoId: string): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.videosService.getPublishedVideo(videoId).subscribe({
      next: ({ data }) => {
        this.video.set(data);
        this.loading.set(false);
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
}
