import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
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

describe('UploadDialog edit mode', () => {
  let fixture: ComponentFixture<UploadDialog>;
  let updateVideo: ReturnType<typeof vi.fn>;
  let deleteVideo: ReturnType<typeof vi.fn>;
  let closeDialog: ReturnType<typeof vi.fn>;

  const video = {
    _id: 'video-id',
    title: 'Existing title',
    description: 'Existing description',
    videoFile: { url: 'https://example.com/video.mp4' },
    thumbnail: { url: 'https://example.com/thumbnail.jpg' },
    duration: 120,
    views: 80,
    createdAt: '2026-12-30T00:00:00.000Z',
    ownerDetails: {
      username: 'creator',
      avatar: { url: 'https://example.com/avatar.png' },
    },
  };

  beforeEach(async () => {
    updateVideo = vi.fn().mockReturnValue(of({ data: { ...video, title: 'Changed title' } }));
    deleteVideo = vi.fn().mockReturnValue(of({ success: true }));
    closeDialog = vi.fn();

    await TestBed.configureTestingModule({
      imports: [UploadDialog],
      providers: [
        {
          provide: MAT_DIALOG_DATA,
          useValue: { mode: 'edit', video },
        },
        { provide: MatDialogRef, useValue: { close: closeDialog } },
        { provide: MatSnackBar, useValue: { open: vi.fn() } },
        { provide: Tweets, useValue: { createTweet: vi.fn() } },
        { provide: Videos, useValue: { updateVideo, deleteVideo, uploadVideo: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(UploadDialog);
    fixture.detectChanges();
  });

  it('prefills edit details and disables the video file picker', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h2')?.textContent).toContain('Edit video');
    expect(compiled.querySelector<HTMLInputElement>('#video-title')?.value).toBe('Existing title');
    expect(compiled.querySelector<HTMLTextAreaElement>('#video-description')?.value).toBe(
      'Existing description',
    );
    expect(compiled.querySelector<HTMLInputElement>('#video-file')?.disabled).toBe(true);
    expect(compiled.querySelector('.current-video')?.getAttribute('href')).toBe(
      'https://example.com/video.mp4',
    );
    expect(compiled.querySelector('.delete-actions')?.textContent).toContain('Delete video');
    expect(compiled.querySelector('.form-actions')?.textContent).toContain('Save changes');
    expect(compiled.querySelector('.form-actions')?.textContent).toContain('Cancel');
  });

  it('updates the video and returns the updated record', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const title = compiled.querySelector<HTMLInputElement>('#video-title');
    if (!title) {
      throw new Error('Video title input was not rendered');
    }
    title.value = 'Changed title';
    title.dispatchEvent(new Event('input', { bubbles: true }));

    compiled
      .querySelector<HTMLFormElement>('form')
      ?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(updateVideo).toHaveBeenCalledWith('video-id', {
      title: 'Changed title',
      description: 'Existing description',
    });
    expect(closeDialog).toHaveBeenCalledWith(expect.objectContaining({ action: 'updated' }));
  });

  it('confirms and deletes the video from the dialog', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    compiled.querySelector<HTMLButtonElement>('.delete-video-button')?.click();
    fixture.detectChanges();

    expect(compiled.textContent).toContain('This permanently deletes the video');
    expect(compiled.querySelector('.delete-actions')?.textContent).toContain('Delete permanently');
    expect(compiled.querySelector('.form-actions')?.textContent).toContain('Keep video');
    expect(deleteVideo).not.toHaveBeenCalled();
    compiled.querySelector<HTMLButtonElement>('.delete-video-button')?.click();
    fixture.detectChanges();

    expect(deleteVideo).toHaveBeenCalledWith('video-id');
    expect(closeDialog).toHaveBeenCalledWith({ action: 'deleted' });
  });
});
