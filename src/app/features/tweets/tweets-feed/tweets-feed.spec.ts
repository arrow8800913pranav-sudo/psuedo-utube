import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ContentChanges } from '../../../core/services/content-changes';
import { Tweets } from '../../../core/services/tweets';
import { TweetsFeed } from './tweets-feed';

describe('TweetsFeed', () => {
  let fixture: ComponentFixture<TweetsFeed>;
  let getAllTweets: ReturnType<typeof vi.fn>;
  let getSubscribedTweets: ReturnType<typeof vi.fn>;
  let toggleLike: ReturnType<typeof vi.fn>;

  const tweet = {
    _id: 'tweet-id',
    content: 'A real creator update',
    owner: 'user-id',
    createdAt: '2026-12-29T14:30:00.000Z',
    updatedAt: '2026-12-29T14:30:00.000Z',
    ownerDetails: {
      username: 'mayamakes',
      avatar: { url: 'https://example.com/avatar.png' },
    },
  };
  const tweetPage = { docs: [tweet], page: 1, totalPages: 2, hasNextPage: true };

  beforeEach(async () => {
    getAllTweets = vi.fn().mockReturnValue(of({ data: tweetPage }));
    getSubscribedTweets = vi.fn().mockReturnValue(of({ data: [tweet] }));
    toggleLike = vi.fn().mockReturnValue(of({ message: 'Liked tweet successfully' }));

    await TestBed.configureTestingModule({
      imports: [TweetsFeed],
      providers: [
        provideRouter([]),
        {
          provide: Tweets,
          useValue: { getAllTweets, getSubscribedTweets, toggleLike },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TweetsFeed);
    fixture.detectChanges();
  });

  it('loads and renders latest tweets and fetches the next page', () => {
    expect(getAllTweets).toHaveBeenCalledWith({ page: 1, limit: 12 });
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelector('h1')?.textContent).toContain('Tweets');
    expect(compiled.querySelector('.tweet-text')?.textContent).toContain('A real creator update');
    expect(compiled.querySelector('.author-handle')?.textContent).toContain('@mayamakes');
    expect(compiled.querySelector('time')?.getAttribute('datetime')).toBe(
      '2026-12-29T14:30:00.000Z',
    );
    expect(compiled.querySelector('.load-more-button')?.textContent).toContain('Show more tweets');

    const secondTweet = { ...tweet, _id: 'second-tweet', content: 'Another creator update' };
    getAllTweets.mockReturnValueOnce(
      of({
        data: {
          docs: [secondTweet],
          page: 2,
          totalPages: 2,
          hasNextPage: false,
        },
      }),
    );
    compiled.querySelector<HTMLButtonElement>('.load-more-button')?.click();
    fixture.detectChanges();

    expect(getAllTweets).toHaveBeenLastCalledWith({ page: 2, limit: 12 });
    expect(compiled.querySelectorAll('.tweet-card')).toHaveLength(2);
  });

  it('loads tweets from subscribed channels when that tab is selected', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    compiled.querySelector<HTMLButtonElement>('.feed-tabs button:last-child')?.click();
    fixture.detectChanges();

    expect(getSubscribedTweets).toHaveBeenCalledOnce();
    expect(compiled.querySelector('.tweet-text')?.textContent).toContain('A real creator update');
    expect(compiled.querySelector('.load-more-button')).toBeNull();
  });

  it('toggles a tweet like and reflects the server result', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const likeButton = compiled.querySelector<HTMLButtonElement>('.tweet-like-button');

    likeButton?.click();
    fixture.detectChanges();

    expect(toggleLike).toHaveBeenCalledWith('tweet-id');
    expect(likeButton?.getAttribute('aria-pressed')).toBe('true');
    expect(likeButton?.textContent).toContain('Liked');

    toggleLike.mockReturnValueOnce(of({ message: 'Like removed successfully' }));
    likeButton?.click();
    fixture.detectChanges();

    expect(likeButton?.getAttribute('aria-pressed')).toBe('false');
    expect(likeButton?.textContent).toContain('Like');
  });

  it('refreshes tweets after a tweet is updated', () => {
    getAllTweets.mockReturnValueOnce(
      of({
        data: {
          docs: [{ ...tweet, content: 'Updated creator post' }],
          page: 1,
          totalPages: 1,
          hasNextPage: false,
        },
      }),
    );

    TestBed.inject(ContentChanges).notify({
      resource: 'tweet',
      id: 'tweet-id',
      action: 'updated',
    });
    fixture.detectChanges();

    expect(getAllTweets).toHaveBeenCalledTimes(2);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Updated creator post');
  });
});
