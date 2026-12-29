import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Auth } from '../../../core/services/auth';

const passwordsMatchValidator: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const password = control.get('password')?.value;
  const confirmPassword = control.get('confirmPassword')?.value;

  return typeof password === 'string' &&
    typeof confirmPassword === 'string' &&
    password.length > 0 &&
    confirmPassword.length > 0 &&
    password !== confirmPassword
    ? { passwordMismatch: true }
    : null;
};

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  selector: 'app-reset-password',
  styleUrl: './reset-password.scss',
  templateUrl: './reset-password.html',
})
export class ResetPassword {
  private readonly formBuilder = inject(FormBuilder);
  private readonly auth = inject(Auth);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly submitting = signal(false);
  protected readonly resetError = signal('');
  protected readonly resetForm = this.formBuilder.nonNullable.group(
    {
      password: ['', Validators.required],
      confirmPassword: ['', Validators.required],
    },
    { validators: passwordsMatchValidator },
  );

  protected onSubmit(): void {
    this.resetForm.markAllAsTouched();
    if (this.resetForm.invalid || this.submitting()) {
      return;
    }

    const rawToken = this.route.snapshot.paramMap.get('token');
    if (!rawToken) {
      this.resetError.set('This password reset link is invalid. Request a new one.');
      return;
    }

    this.submitting.set(true);
    this.resetError.set('');
    const { password } = this.resetForm.getRawValue();

    this.auth.resetPassword(rawToken, password).subscribe({
      next: () => {
        this.submitting.set(false);
        this.snackBar.open('Your password has been reset.', 'Dismiss', {
          duration: 5000,
          horizontalPosition: 'end',
          verticalPosition: 'top',
          panelClass: ['app-toast', 'app-toast-success'],
        });
        void this.router.navigateByUrl('/login');
      },
      error: (error: unknown) => {
        this.submitting.set(false);
        this.resetError.set(this.getResetErrorMessage(error));
      },
    });
  }

  private getResetErrorMessage(error: unknown): string {
    if (!(error instanceof HttpErrorResponse)) {
      return 'We couldn’t reset your password. Please try again.';
    }

    switch (error.status) {
      case 0:
        return 'Unable to reach the server. Check your connection and try again.';
      case 401:
        return 'This password reset link is invalid or expired. Request a new one.';
      default:
        return 'We couldn’t reset your password right now. Please try again.';
    }
  }
}
