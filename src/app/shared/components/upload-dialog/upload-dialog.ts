import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import {
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import type { VideoUploadInput } from '../../../core/models/video.model';
import { Tweets } from '../../../core/services/tweets';
import { Videos } from '../../../core/services/videos';

type ContentType = 'video' | 'tweet';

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
  private readonly tweetsService = inject(Tweets);
  private readonly videosService = inject(Videos);

  protected readonly uploadForm = this.formBuilder.nonNullable.group({
    title: ['', [Validators.required, Validators.pattern(/\S/)]],
    description: ['', [Validators.required, Validators.pattern(/\S/)]],
    rawContent: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(500)]],
  });
  protected readonly contentType = signal<ContentType>('video');
  protected readonly videoFile = signal<File | null>(null);
  protected readonly thumbnailFile = signal<File | null>(null);
  protected readonly videoFileError = signal('');
  protected readonly thumbnailFileError = signal('');
  protected readonly uploadError = signal('');
  protected readonly uploading = signal(false);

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
    if (this.contentType() === 'tweet') {
      this.submitTweet();
      return;
    }

    this.submitVideo();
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
    this.uploading.set(true);
    this.uploadError.set('');

    this.videosService.uploadVideo(video).subscribe({
      next: ({ data }) => {
        this.uploading.set(false);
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
      : 'Your tweet couldn’t be posted. Please try again.';
  }
}
