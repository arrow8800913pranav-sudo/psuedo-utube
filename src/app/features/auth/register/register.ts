import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { MatSnackBar } from '@angular/material/snack-bar';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Auth } from '../../../core/services/auth';

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  selector: 'app-register',
  styleUrl: './register.scss',
  templateUrl: './register.html',
})
export class Register {
  private readonly formBuilder = inject(FormBuilder);
  private readonly auth = inject(Auth);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly passwordVisible = signal(false);
  protected readonly avatarFile = signal<File | null>(null);
  protected readonly coverImageFile = signal<File | null>(null);
  protected readonly avatarTouched = signal(false);
  protected readonly registering = signal(false);
  protected readonly registrationSucceeded = signal(false);
  protected readonly registrationError = signal('');
  protected readonly registerForm = this.formBuilder.nonNullable.group({
    fullname: ['', Validators.required],
    username: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  protected togglePasswordVisibility(): void {
    this.passwordVisible.update((visible) => !visible);
  }

  protected onAvatarChange(event: Event): void {
    this.avatarFile.set(this.getSelectedFile(event));
  }

  protected onCoverImageChange(event: Event): void {
    this.coverImageFile.set(this.getSelectedFile(event));
  }

  protected onSubmit(): void {
    this.registerForm.markAllAsTouched();
    this.avatarTouched.set(true);

    const avatar = this.avatarFile();
    if (this.registerForm.invalid || !avatar || this.registering()) {
      return;
    }

    this.registering.set(true);
    this.registrationError.set('');
    const { fullname, username, email, password } = this.registerForm.getRawValue();
    const formData = new FormData();
    formData.append('fullname', fullname.trim());
    formData.append('username', username.trim());
    formData.append('email', email.trim());
    formData.append('password', password);
    formData.append('avatar', avatar);

    const coverImage = this.coverImageFile();
    if (coverImage) {
      formData.append('coverImage', coverImage);
    }

    this.auth
      .register(formData)
      .subscribe({
        next: () => {
          this.registering.set(false);
          this.registrationSucceeded.set(true);
          this.snackBar.open('Your account has been created.', 'Dismiss', {
            duration: 5000,
            horizontalPosition: 'end',
            verticalPosition: 'top',
            panelClass: ['app-toast', 'app-toast-success'],
          });
        },
        error: (error: unknown) => {
          this.registering.set(false);
          this.registrationError.set(this.getRegistrationErrorMessage(error));
        },
      });
  }

  private getRegistrationErrorMessage(error: unknown): string {
    if (!(error instanceof HttpErrorResponse)) {
      return 'We couldn’t create your account. Please try again.';
    }

    switch (error.status) {
      case 0:
        return 'Unable to reach the server. Check your connection and try again.';
      case 400:
        return 'Check your details and make sure you selected a profile photo.';
      case 409:
        return 'That email address or username is already registered. Try signing in or choose another.';
      case 413:
        return 'Your photo is too large to upload. Choose a smaller image and try again.';
      default:
        return 'We couldn’t create your account right now. Please try again.';
    }
  }

  private getSelectedFile(event: Event): File | null {
    const target = event.target;
    return target instanceof HTMLInputElement ? (target.files?.[0] ?? null) : null;
  }
}
