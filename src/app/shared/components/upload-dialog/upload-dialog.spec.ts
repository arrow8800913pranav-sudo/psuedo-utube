import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of } from 'rxjs';
import type { ApiResponse } from '../../../core/models/api-response.model';
import type { Tweet } from '../../../core/models/tweet.model';
import { Tweets } from '../../../core/services/tweets';
import { Videos } from '../../../core/services/videos';
import { UploadDialog } from './upload-dialog';

describe('UploadDialog', () => {
  let fixture: ComponentFixture<UploadDialog>;
  let createTweet: ReturnType<typeof vi.fn>;
  let closeDialog: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    const tweet: Tweet = {
      _id: 'tweet-id',
      content: 'Hello subscribers',
      owner: 'user-id',
      createdAt: '2026-12-30T00:00:00.000Z',
      updatedAt: '2026-12-30T00:00:00.000Z',
    };
    const response: ApiResponse<Tweet> = {
      statusCode: 201,
      message: 'Tweet created successfully',
      data: tweet,
      success: true,
    };
    createTweet = vi.fn().mockReturnValue(of(response));
    closeDialog = vi.fn();

    await TestBed.configureTestingModule({
      imports: [UploadDialog],
      providers: [
        { provide: MatDialogRef, useValue: { close: closeDialog } },
        { provide: MatSnackBar, useValue: { open: vi.fn() } },
        { provide: Tweets, useValue: { createTweet } },
        { provide: Videos, useValue: { uploadVideo: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(UploadDialog);
    fixture.detectChanges();
  });

  it('validates tweet text and submits trimmed content from the tweet option', () => {
    const tweetOption = fixture.nativeElement.querySelector(
      '.content-type-selector button[aria-pressed="false"]',
    ) as HTMLButtonElement;
    tweetOption.click();
    fixture.detectChanges();

    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(createTweet).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Write something before posting.');

    const textarea = fixture.nativeElement.querySelector('#tweet-content') as HTMLTextAreaElement;
    textarea.value = '  Hello subscribers  ';
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(createTweet).toHaveBeenCalledWith('Hello subscribers');
    expect(closeDialog).toHaveBeenCalledWith(
      expect.objectContaining({ _id: 'tweet-id', content: 'Hello subscribers' }),
    );
  });
});
