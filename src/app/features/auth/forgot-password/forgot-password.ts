import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Auth } from '../../../core/services/auth';

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  selector: 'app-forgot-password',
  styleUrl: './forgot-password.scss',
  templateUrl: './forgot-password.html',
})
export class ForgotPassword {
  private readonly formBuilder = inject(FormBuilder);
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);

  protected readonly requestingReset = signal(false);
  protected readonly requestError = signal('');
  protected readonly resetForm = this.formBuilder.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  protected onSubmit(): void {
    this.resetForm.markAllAsTouched();
    if (this.resetForm.invalid || this.requestingReset()) {
      return;
    }

    this.requestingReset.set(true);
    this.requestError.set('');
    const email = this.resetForm.controls.email.value.trim().toLowerCase();

    this.auth.forgotPassword(email).subscribe({
      next: (response) => {
        this.requestingReset.set(false);
        void this.router.navigate(['/reset-password', response.data]);
      },
      error: (error: unknown) => {
        this.requestingReset.set(false);
        this.requestError.set(this.getRequestErrorMessage(error));
      },
    });
  }

  private getRequestErrorMessage(error: unknown): string {
    if (!(error instanceof HttpErrorResponse)) {
      return 'We couldn’t start password recovery. Please try again.';
    }

    switch (error.status) {
      case 0:
        return 'Unable to reach the server. Check your connection and try again.';
      case 404:
        return 'We couldn’t find an account with that email address.';
      default:
        return 'We couldn’t start password recovery right now. Please try again.';
    }
  }
}
