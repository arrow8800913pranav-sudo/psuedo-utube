import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import type { Tweet } from '../../../core/models/tweet.model';
import type {
  PublishedVideo,
  VideoDetails,
  VideoUpdateInput,
  VideoUploadInput,
} from '../../../core/models/video.model';
import { ContentChanges } from '../../../core/services/content-changes';
import { Tweets } from '../../../core/services/tweets';
import { Videos } from '../../../core/services/videos';

type ContentType = 'video' | 'tweet';

export type UploadDialogData =
  { mode: 'edit'; video: PublishedVideo } | { mode: 'edit'; tweet: Tweet };

export type UploadDialogResult =
  | { action: 'updated'; video: VideoDetails }
  | { action: 'updated'; tweet: Tweet }
  | { action: 'deleted' };

@Component({
  imports: [
    MatButtonModule,
    MatDialogActions,
    MatDialogClose,
    MatDialogContent,
    MatDialogTitle,
    ReactiveFormsModule,
  ],
  selector: 'app-upload-dialog',
  templateUrl: './upload-dialog.html',
  styleUrl: './upload-dialog.scss',
})
export class UploadDialog {
  private readonly formBuilder = inject(FormBuilder);
  private readonly dialogRef = inject(MatDialogRef<UploadDialog>);
  private readonly snackBar = inject(MatSnackBar);
  private readonly contentChanges = inject(ContentChanges);
  private readonly tweetsService = inject(Tweets);
  private readonly videosService = inject(Videos);
  protected readonly dialogData = inject<UploadDialogData | null>(MAT_DIALOG_DATA, {
    optional: true,
  });

  protected readonly uploadForm = this.formBuilder.nonNullable.group({
    title: [
      this.dialogData?.mode === 'edit' && 'video' in this.dialogData
        ? this.dialogData.video.title
        : '',
      [Validators.required, Validators.pattern(/\S/)],
    ],
    description: [
      this.dialogData?.mode === 'edit' && 'video' in this.dialogData
        ? this.dialogData.video.description
        : '',
      [Validators.required, Validators.pattern(/\S/)],
    ],
    rawContent: [
      this.dialogData?.mode === 'edit' && 'tweet' in this.dialogData
        ? this.dialogData.tweet.content
        : '',
      [Validators.required, Validators.pattern(/\S/), Validators.maxLength(500)],
    ],
  });
  protected readonly isEditMode = computed(() => this.dialogData?.mode === 'edit');
  protected readonly isEditTweet = computed(
    () => this.dialogData?.mode === 'edit' && 'tweet' in this.dialogData,
  );
  protected readonly editVideoData = computed(() =>
    this.dialogData?.mode === 'edit' && 'video' in this.dialogData ? this.dialogData.video : null,
  );
  protected readonly editTweetData = computed(() =>
    this.dialogData?.mode === 'edit' && 'tweet' in this.dialogData ? this.dialogData.tweet : null,
  );
  protected readonly contentType = signal<ContentType>(this.isEditTweet() ? 'tweet' : 'video');
  protected readonly videoFile = signal<File | null>(null);
  protected readonly thumbnailFile = signal<File | null>(null);
  protected readonly videoFileError = signal('');
  protected readonly thumbnailFileError = signal('');
  protected readonly uploadError = signal('');
  protected readonly uploading = signal(false);
  protected readonly confirmingDelete = signal(false);

  protected setContentType(contentType: ContentType): void {
    this.contentType.set(contentType);
    this.uploadError.set('');
  }

  protected selectVideoFile(event: Event): void {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) {
      return;
    }

    const file = input.files?.[0] ?? null;
    this.videoFile.set(file?.type.startsWith('video/') ? file : null);
    this.videoFileError.set(
      file && !file.type.startsWith('video/') ? 'Choose a valid video file.' : '',
    );
    this.uploadError.set('');
  }

  protected selectThumbnailFile(event: Event): void {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) {
      return;
    }

    const file = input.files?.[0] ?? null;
    this.thumbnailFile.set(file?.type.startsWith('image/') ? file : null);
    this.thumbnailFileError.set(
      file && !file.type.startsWith('image/') ? 'Choose a valid image file.' : '',
    );
    this.uploadError.set('');
  }

  protected submit(): void {
    if (this.isEditMode()) {
      if (this.isEditTweet()) {
        this.updateTweet();
      } else {
        this.updateVideo();
      }
      return;
    }

    if (this.contentType() === 'tweet') {
      this.submitTweet();
      return;
    }

    this.submitVideo();
  }

  protected requestDelete(): void {
    this.confirmingDelete.set(true);
    this.uploadError.set('');
  }

  protected cancelDelete(): void {
    this.confirmingDelete.set(false);
  }

  protected deleteVideo(): void {
    const video = this.editVideoData();
    if (!video || this.uploading()) {
      return;
    }

    this.uploading.set(true);
    this.uploadError.set('');
    this.videosService.deleteVideo(video._id).subscribe({
      next: () => {
        this.contentChanges.notify({ resource: 'video', id: video._id, action: 'deleted' });
        this.snackBar.open('Your video was deleted.', 'Dismiss', {
          duration: 4500,
          horizontalPosition: 'end',
          verticalPosition: 'top',
          panelClass: ['app-toast', 'app-toast-success'],
        });
        this.dialogRef.close({ action: 'deleted' } satisfies UploadDialogResult);
      },
      error: (error: unknown) => {
        this.uploading.set(false);
        this.uploadError.set(this.getSubmissionErrorMessage(error, 'video'));
      },
    });
  }

  protected deleteTweet(): void {
    const tweet = this.editTweetData();
    if (!tweet || this.uploading()) {
      return;
    }

    this.uploading.set(true);
    this.uploadError.set('');
    this.tweetsService.deleteTweet(tweet._id).subscribe({
      next: () => {
        this.contentChanges.notify({ resource: 'tweet', id: tweet._id, action: 'deleted' });
        this.snackBar.open('Your tweet was deleted.', 'Dismiss', {
          duration: 4500,
          horizontalPosition: 'end',
          verticalPosition: 'top',
          panelClass: ['app-toast', 'app-toast-success'],
        });
        this.dialogRef.close({ action: 'deleted' } satisfies UploadDialogResult);
      },
      error: (error: unknown) => {
        this.uploading.set(false);
        this.uploadError.set(this.getSubmissionErrorMessage(error, 'tweet'));
      },
    });
  }

  private updateVideo(): void {
    const video = this.editVideoData();
    const { title, description } = this.uploadForm.controls;
    title.markAsTouched();
    description.markAsTouched();
    const thumbnailFile = this.thumbnailFile();
    if (
      !video ||
      title.invalid ||
      description.invalid ||
      this.thumbnailFileError() ||
      (thumbnailFile && !thumbnailFile.type.startsWith('image/')) ||
      this.uploading()
    ) {
      return;
    }

    this.uploading.set(true);
    this.uploadError.set('');
    const videoUpdate: VideoUpdateInput = {
      title: title.value.trim(),
      description: description.value.trim(),
      ...(thumbnailFile ? { thumbnail: thumbnailFile } : {}),
    };
    const formData = new FormData();
    if (videoUpdate.title !== undefined) {
      formData.append('title', videoUpdate.title);
    }
    if (videoUpdate.description !== undefined) {
      formData.append('description', videoUpdate.description);
    }
    if (videoUpdate.thumbnail) {
      formData.append('thumbnail', videoUpdate.thumbnail);
    }

    this.videosService.updateVideo(video._id, formData).subscribe({
      next: ({ data }) => {
        this.contentChanges.notify({ resource: 'video', id: video._id, action: 'updated' });
        this.snackBar.open('Your video was updated.', 'Dismiss', {
          duration: 4500,
          horizontalPosition: 'end',
          verticalPosition: 'top',
          panelClass: ['app-toast', 'app-toast-success'],
        });
        this.dialogRef.close({ action: 'updated', video: data } satisfies UploadDialogResult);
      },
      error: (error: unknown) => {
        this.uploading.set(false);
        this.uploadError.set(this.getSubmissionErrorMessage(error, 'video'));
      },
    });
  }

  private submitVideo(): void {
    const { title, description } = this.uploadForm.controls;
    title.markAsTouched();
    description.markAsTouched();
    const videoFile = this.videoFile();
    const thumbnailFile = this.thumbnailFile();
    if (videoFile) {
      this.videoFileError.set('');
    } else if (!this.videoFileError()) {
      this.videoFileError.set('Choose a video file.');
    }
    if (thumbnailFile) {
      this.thumbnailFileError.set('');
    } else if (!this.thumbnailFileError()) {
      this.thumbnailFileError.set('Choose a thumbnail image.');
    }

    if (title.invalid || description.invalid || !videoFile || !thumbnailFile || this.uploading()) {
      return;
    }

    const video: VideoUploadInput = {
      title: title.value.trim(),
      description: description.value.trim(),
      videoFile,
      thumbnail: thumbnailFile,
    };
    const formData = new FormData();
    formData.append('title', video.title);
    formData.append('description', video.description);
    formData.append('videoFile', video.videoFile);
    formData.append('thumbnail', video.thumbnail);
    this.uploading.set(true);
    this.uploadError.set('');

    this.videosService.uploadVideo(formData).subscribe({
      next: ({ data }) => {
        this.uploading.set(false);
        this.contentChanges.notify({ resource: 'video', id: data._id, action: 'created' });
        this.snackBar.open('Your video was uploaded.', 'Dismiss', {
          duration: 4500,
          horizontalPosition: 'end',
          verticalPosition: 'top',
          panelClass: ['app-toast', 'app-toast-success'],
        });
        this.dialogRef.close(data);
      },
      error: (error: unknown) => {
        this.uploading.set(false);
        this.uploadError.set(this.getSubmissionErrorMessage(error, 'video'));
      },
    });
  }

  private submitTweet(): void {
    const contentControl = this.uploadForm.controls.rawContent;
    contentControl.markAsTouched();
    if (contentControl.invalid || this.uploading()) {
      return;
    }

    this.uploading.set(true);
    this.uploadError.set('');
    this.tweetsService.createTweet(contentControl.value.trim()).subscribe({
      next: ({ data }) => {
        this.uploading.set(false);
        this.contentChanges.notify({ resource: 'tweet', id: data._id, action: 'created' });
        this.snackBar.open('Your tweet was posted.', 'Dismiss', {
          duration: 4500,
          horizontalPosition: 'end',
          verticalPosition: 'top',
          panelClass: ['app-toast', 'app-toast-success'],
        });
        this.dialogRef.close(data);
      },
      error: (error: unknown) => {
        this.uploading.set(false);
        this.uploadError.set(this.getSubmissionErrorMessage(error, 'tweet'));
      },
    });
  }

  private updateTweet(): void {
    const tweet = this.editTweetData();
    const contentControl = this.uploadForm.controls.rawContent;
    contentControl.markAsTouched();
    if (!tweet || contentControl.invalid || this.uploading()) {
      return;
    }

    this.uploading.set(true);
    this.uploadError.set('');
    this.tweetsService.updateTweet(tweet._id, contentControl.value.trim()).subscribe({
      next: ({ data }) => {
        this.contentChanges.notify({ resource: 'tweet', id: tweet._id, action: 'updated' });
        this.snackBar.open('Your tweet was updated.', 'Dismiss', {
          duration: 4500,
          horizontalPosition: 'end',
          verticalPosition: 'top',
          panelClass: ['app-toast', 'app-toast-success'],
        });
        this.dialogRef.close({ action: 'updated', tweet: data } satisfies UploadDialogResult);
      },
      error: (error: unknown) => {
        this.uploading.set(false);
        this.uploadError.set(this.getSubmissionErrorMessage(error, 'tweet'));
      },
    });
  }

  private getSubmissionErrorMessage(error: unknown, contentType: ContentType): string {
    if (error instanceof HttpErrorResponse && error.status === 0) {
      return 'Unable to reach the server. Check your connection and try again.';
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

    return contentType === 'video'
      ? 'Your video couldn’t be uploaded. Please try again.'
      : 'Your tweet couldn’t be saved. Please try again.';
  }
}
