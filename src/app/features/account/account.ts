import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { RouterLink } from '@angular/router';
import type { Observable } from 'rxjs';
import { Auth } from '../../core/services/auth';

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  selector: 'app-account',
  styleUrl: './account.scss',
  templateUrl: './account.html',
})
export class Account {
  private readonly auth = inject(Auth);
  private readonly formBuilder = inject(FormBuilder);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly user = this.auth.currentUser;
  protected readonly accountForm = this.formBuilder.nonNullable.group({
    fullname: [this.user()?.fullname ?? '', [Validators.required, Validators.pattern(/\S/)]],
    username: [this.user()?.username ?? '', [Validators.required, Validators.pattern(/\S/)]],
    email: [this.user()?.email ?? '', [Validators.required, Validators.email]],
  });
  protected readonly avatarFile = signal<File | null>(null);
  protected readonly coverImageFile = signal<File | null>(null);
  protected readonly saving = signal<'details' | 'avatar' | 'cover' | null>(null);
  protected readonly errorMessage = signal('');

  protected saveAccountDetails(): void {
    this.accountForm.markAllAsTouched();
    if (this.accountForm.invalid || this.saving()) {
      return;
    }

    const { fullname, username, email } = this.accountForm.getRawValue();
    const details = {
      fullname: fullname.trim(),
      username: username.trim().toLowerCase(),
      email: email.trim().toLowerCase(),
    };

    this.saving.set('details');
    this.errorMessage.set('');
    this.auth.updateAccount(details).subscribe({
      next: ({ data }) => {
        this.accountForm.patchValue(data);
        this.finishSave('Your account details have been updated.');
      },
      error: (error: unknown) => this.failSave(error),
    });
  }

  protected onAvatarSelected(event: Event): void {
    this.avatarFile.set(this.getSelectedFile(event));
  }

  protected onCoverImageSelected(event: Event): void {
    this.coverImageFile.set(this.getSelectedFile(event));
  }

  protected saveAvatar(): void {
    const file = this.avatarFile();
    if (!file || this.saving()) {
      return;
    }

    this.uploadImage(file, 'avatar', (selectedFile) => this.auth.updateAvatar(selectedFile));
  }

  protected saveCoverImage(): void {
    const file = this.coverImageFile();
    if (!file || this.saving()) {
      return;
    }

    this.uploadImage(file, 'cover', (selectedFile) => this.auth.updateCoverImage(selectedFile));
  }

  private uploadImage(
    file: File,
    type: 'avatar' | 'cover',
    request: (selectedFile: File) => Observable<unknown>,
  ): void {
    this.saving.set(type);
    this.errorMessage.set('');
    request(file).subscribe({
      next: () => {
        const message =
          type === 'avatar'
            ? 'Your profile photo has been updated.'
            : 'Your cover photo has been updated.';
        this.finishSave(message);
      },
      error: (error: unknown) => this.failSave(error),
    });
  }

  private finishSave(message: string): void {
    this.saving.set(null);
    this.snackBar.open(message, 'Dismiss', {
      duration: 5000,
      horizontalPosition: 'end',
      verticalPosition: 'top',
      panelClass: ['app-toast', 'app-toast-success'],
    });
  }

  private failSave(error: unknown): void {
    this.saving.set(null);
    this.errorMessage.set(this.getErrorMessage(error));
  }

  private getErrorMessage(error: unknown): string {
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

    return 'We couldn’t update your account. Please try again.';
  }

  private getSelectedFile(event: Event): File | null {
    const target = event.target;
    return target instanceof HTMLInputElement ? (target.files?.[0] ?? null) : null;
  }
}
