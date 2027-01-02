import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of } from 'rxjs';
import type { ApiResponse } from '../../../core/models/api-response.model';
import type { Tweet } from '../../../core/models/tweet.model';
import { ContentChanges } from '../../../core/services/content-changes';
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
    const notifyContentChange = vi.spyOn(TestBed.inject(ContentChanges), 'notify');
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
    expect(notifyContentChange).toHaveBeenCalledWith({
      resource: 'tweet',
      id: 'tweet-id',
      action: 'created',
    });
  });
});

describe('UploadDialog video upload', () => {
  let fixture: ComponentFixture<UploadDialog>;
  let uploadVideo: ReturnType<typeof vi.fn>;
  let closeDialog: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    uploadVideo = vi.fn().mockReturnValue(
      of({
        data: {
          _id: 'video-id',
          title: 'Uploaded video',
        },
      }),
    );
    closeDialog = vi.fn();

    await TestBed.configureTestingModule({
      imports: [UploadDialog],
      providers: [
        { provide: MatDialogRef, useValue: { close: closeDialog } },
        { provide: MatSnackBar, useValue: { open: vi.fn() } },
        { provide: Tweets, useValue: { createTweet: vi.fn() } },
        { provide: Videos, useValue: { uploadVideo } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(UploadDialog);
    fixture.detectChanges();
  });

  it('notifies the feeds after a video upload succeeds', () => {
    const notifyContentChange = vi.spyOn(TestBed.inject(ContentChanges), 'notify');
    const compiled = fixture.nativeElement as HTMLElement;
    const title = compiled.querySelector<HTMLInputElement>('#video-title');
    const description = compiled.querySelector<HTMLTextAreaElement>('#video-description');
    const videoInput = compiled.querySelector<HTMLInputElement>('#video-file');
    const thumbnailInput = compiled.querySelector<HTMLInputElement>('#thumbnail-file');
    if (!title || !description || !videoInput || !thumbnailInput) {
      throw new Error('Video upload fields were not rendered');
    }

    title.value = 'Uploaded video';
    title.dispatchEvent(new Event('input', { bubbles: true }));
    description.value = 'Uploaded video description';
    description.dispatchEvent(new Event('input', { bubbles: true }));
    Object.defineProperty(videoInput, 'files', {
      configurable: true,
      value: [new File(['video'], 'video.mp4', { type: 'video/mp4' })],
    });
    videoInput.dispatchEvent(new Event('change', { bubbles: true }));
    Object.defineProperty(thumbnailInput, 'files', {
      configurable: true,
      value: [new File(['image'], 'thumbnail.png', { type: 'image/png' })],
    });
    thumbnailInput.dispatchEvent(new Event('change', { bubbles: true }));
    compiled
      .querySelector<HTMLFormElement>('form')
      ?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(uploadVideo).toHaveBeenCalledOnce();
    expect(notifyContentChange).toHaveBeenCalledWith({
      resource: 'video',
      id: 'video-id',
      action: 'created',
    });
    expect(closeDialog).toHaveBeenCalledWith(
      expect.objectContaining({ _id: 'video-id', title: 'Uploaded video' }),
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

    expect(updateVideo).toHaveBeenCalledWith('video-id', expect.any(FormData));
    const formData = updateVideo.mock.calls[0]?.[1] as FormData | undefined;
    expect(formData?.get('title')).toBe('Changed title');
    expect(formData?.get('description')).toBe('Existing description');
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

describe('UploadDialog tweet edit mode', () => {
  let fixture: ComponentFixture<UploadDialog>;
  let updateTweet: ReturnType<typeof vi.fn>;
  let deleteTweet: ReturnType<typeof vi.fn>;
  let closeDialog: ReturnType<typeof vi.fn>;

  const tweet: Tweet = {
    _id: 'tweet-id',
    content: 'Existing tweet content',
    owner: 'user-id',
    createdAt: '2026-12-30T00:00:00.000Z',
    updatedAt: '2026-12-30T00:00:00.000Z',
  };

  beforeEach(async () => {
    updateTweet = vi.fn().mockReturnValue(of({ data: { ...tweet, content: 'Updated tweet' } }));
    deleteTweet = vi.fn().mockReturnValue(of({ success: true }));
    closeDialog = vi.fn();

    await TestBed.configureTestingModule({
      imports: [UploadDialog],
      providers: [
        {
          provide: MAT_DIALOG_DATA,
          useValue: { mode: 'edit', tweet },
        },
        { provide: MatDialogRef, useValue: { close: closeDialog } },
        { provide: MatSnackBar, useValue: { open: vi.fn() } },
        { provide: Tweets, useValue: { createTweet: vi.fn(), updateTweet, deleteTweet } },
        { provide: Videos, useValue: { uploadVideo: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(UploadDialog);
    fixture.detectChanges();
  });

  it('prefills tweet content and saves updates', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h2')?.textContent).toContain('Edit tweet');
    expect(compiled.querySelector<HTMLTextAreaElement>('#tweet-content')?.value).toBe(
      'Existing tweet content',
    );

    const content = compiled.querySelector<HTMLTextAreaElement>('#tweet-content');
    if (!content) {
      throw new Error('Tweet content field was not rendered');
    }
    content.value = '  Updated tweet  ';
    content.dispatchEvent(new Event('input', { bubbles: true }));
    compiled
      .querySelector<HTMLFormElement>('form')
      ?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(updateTweet).toHaveBeenCalledWith('tweet-id', 'Updated tweet');
    expect(closeDialog).toHaveBeenCalledWith({
      action: 'updated',
      tweet: { ...tweet, content: 'Updated tweet' },
    });
  });

  it('confirms and deletes the tweet from the dialog', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    compiled.querySelector<HTMLButtonElement>('.delete-video-button')?.click();
    fixture.detectChanges();

    expect(compiled.textContent).toContain('This permanently deletes the tweet');
    compiled.querySelector<HTMLButtonElement>('.delete-video-button')?.click();
    fixture.detectChanges();

    expect(deleteTweet).toHaveBeenCalledWith('tweet-id');
    expect(closeDialog).toHaveBeenCalledWith({ action: 'deleted' });
  });
});
