import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Auth } from '../../../core/services/auth';

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  selector: 'app-login',
  styleUrl: './login.scss',
  templateUrl: './login.html',
})
export class Login {
  private readonly formBuilder = inject(FormBuilder);
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly passwordVisible = signal(false);
  protected readonly signingIn = signal(false);
  protected readonly loginError = signal('');
  protected readonly loginForm = this.formBuilder.nonNullable.group({
    identifier: ['', Validators.required],
    password: ['', Validators.required],
  });

  protected togglePasswordVisibility(): void {
    this.passwordVisible.update((visible) => !visible);
  }

  protected onSubmit(): void {
    this.loginForm.markAllAsTouched();
    if (this.loginForm.invalid || this.signingIn()) {
      return;
    }

    this.signingIn.set(true);
    this.loginError.set('');
    const { identifier, password } = this.loginForm.getRawValue();
    const trimmedIdentifier = identifier.trim();
    const credentials = trimmedIdentifier.includes('@')
      ? { email: trimmedIdentifier, password }
      : { username: trimmedIdentifier, password };

    this.auth.login(credentials).subscribe({
      next: () => {
        this.signingIn.set(false);
        this.snackBar.open('You’re signed in.', 'Dismiss', {
          duration: 4500,
          horizontalPosition: 'end',
          verticalPosition: 'top',
          panelClass: ['app-toast', 'app-toast-success'],
        });
        void this.router.navigateByUrl('/home');
      },
      error: (error: unknown) => {
        this.signingIn.set(false);
        this.loginError.set(this.getLoginErrorMessage(error));
      },
    });
  }

  private getLoginErrorMessage(error: unknown): string {
    if (!(error instanceof HttpErrorResponse)) {
      return 'We couldn’t sign you in. Please try again.';
    }

    switch (error.status) {
      case 0:
        return 'Unable to reach the server. Check your connection and try again.';
      case 400:
        return 'Enter your username or email address and password.';
      case 401:
        return 'That password is incorrect. Check it and try again.';
      case 404:
        return 'We couldn’t find an account with that username or email.';
      default:
        return 'We couldn’t sign you in right now. Please try again.';
    }
  }
}
