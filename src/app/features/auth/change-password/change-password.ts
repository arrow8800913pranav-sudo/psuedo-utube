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
import { Router, RouterLink } from '@angular/router';
import { switchMap, tap } from 'rxjs';
import { Auth } from '../../../core/services/auth';

const passwordsMatchValidator: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const oldPassword = control.get('oldPassword')?.value;
  const newPassword = control.get('newPassword')?.value;
  const confirmPassword = control.get('confirmPassword')?.value;
  const passwordMismatch =
    typeof newPassword === 'string' &&
    typeof confirmPassword === 'string' &&
    confirmPassword.length > 0 &&
    newPassword !== confirmPassword;
  const passwordUnchanged =
    typeof oldPassword === 'string' &&
    oldPassword.length > 0 &&
    typeof newPassword === 'string' &&
    newPassword.length > 0 &&
    oldPassword === newPassword;

  return passwordMismatch || passwordUnchanged
    ? {
        ...(passwordMismatch ? { passwordMismatch: true } : {}),
        ...(passwordUnchanged ? { passwordUnchanged: true } : {}),
      }
    : null;
};

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  selector: 'app-change-password',
  styleUrl: './change-password.scss',
  templateUrl: './change-password.html',
})
export class ChangePassword {
  private readonly formBuilder = inject(FormBuilder);
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly submitting = signal(false);
  protected readonly changeError = signal('');
  protected readonly passwordForm = this.formBuilder.nonNullable.group(
    {
      oldPassword: ['', Validators.required],
      newPassword: ['', Validators.required],
      confirmPassword: ['', Validators.required],
    },
    { validators: passwordsMatchValidator },
  );

  protected onSubmit(): void {
    this.passwordForm.markAllAsTouched();
    if (this.passwordForm.invalid || this.submitting()) {
      return;
    }

    this.submitting.set(true);
    this.changeError.set('');
    const { oldPassword, newPassword } = this.passwordForm.getRawValue();
    let passwordChanged = false;

    this.auth
      .changePassword(oldPassword, newPassword)
      .pipe(
        tap(() => {
          passwordChanged = true;
        }),
        switchMap(() => this.auth.logout()),
      )
      .subscribe({
        next: () => {
          this.submitting.set(false);
          this.snackBar.open('Your password has been changed.', 'Dismiss', {
            duration: 5000,
            horizontalPosition: 'end',
            verticalPosition: 'top',
            panelClass: ['app-toast', 'app-toast-success'],
          });
          void this.router.navigateByUrl('/login');
        },
        error: (error: unknown) => {
          this.submitting.set(false);
          this.changeError.set(this.getChangeErrorMessage(error, passwordChanged));
        },
      });
  }

  private getChangeErrorMessage(error: unknown, passwordChanged: boolean): string {
    if (passwordChanged) {
      return 'Your password was changed, but we couldn’t log you out. Please log out manually.';
    }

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

    return 'We couldn’t change your password. Please try again.';
  }
}
