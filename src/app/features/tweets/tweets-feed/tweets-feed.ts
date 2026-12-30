import { DatePipe } from '@angular/common';
import { Component } from '@angular/core';

interface TweetPreview {
  id: string;
  authorName: string;
  username: string;
  avatarInitial: string;
  content: string;
  createdAt: string;
  replyCount: number;
  likeCount: number;
}

@Component({
  imports: [DatePipe],
  selector: 'app-tweets-feed',
  styleUrl: './tweets-feed.scss',
  templateUrl: './tweets-feed.html',
})
export class TweetsFeed {
  protected readonly previewTweets: TweetPreview[] = [
    {
      id: 'sample-tweet-1',
      authorName: 'Maya Chen',
      username: '@mayamakes',
      avatarInitial: 'M',
      content:
        'A small reminder for your next creative project: make the first version just for fun. You can make it perfect later. ✨',
      createdAt: '2026-12-29T14:30:00.000Z',
      replyCount: 8,
      likeCount: 34,
    },
  ];
}
