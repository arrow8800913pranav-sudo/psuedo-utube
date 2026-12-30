import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TweetsFeed } from './tweets-feed';

describe('TweetsFeed', () => {
  let fixture: ComponentFixture<TweetsFeed>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TweetsFeed],
    }).compileComponents();

    fixture = TestBed.createComponent(TweetsFeed);
    fixture.detectChanges();
  });

  it('renders an accessible, clearly identified sample tweet', () => {
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelector('h1')?.textContent).toContain('Tweets');
    expect(compiled.querySelector('[role="status"]')?.textContent).toContain('Preview mode');
    expect(compiled.querySelector('article[aria-label="Sample tweet by Maya Chen"]')).toBeTruthy();
    expect(compiled.querySelector('time')?.getAttribute('datetime')).toBe(
      '2026-12-29T14:30:00.000Z',
    );
    expect(compiled.textContent).toContain('34');
  });
});
