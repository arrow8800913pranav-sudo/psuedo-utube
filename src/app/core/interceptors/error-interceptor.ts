import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { catchError, throwError } from 'rxjs';
import { HANDLE_SESSION_EXPIRY, SKIP_SESSION_RENEWAL } from './session-renewal-context';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const snackBar = inject(MatSnackBar);

  return next(req).pipe(
    catchError((error: unknown) => {
      const renewalHandledError =
        req.context.get(SKIP_SESSION_RENEWAL) ||
        (error instanceof HttpErrorResponse &&
          error.status === 401 &&
          req.context.get(HANDLE_SESSION_EXPIRY));

      if (error instanceof HttpErrorResponse && !renewalHandledError) {
        snackBar.open(getErrorMessage(error), 'Dismiss', {
          duration: 5000,
          horizontalPosition: 'end',
          verticalPosition: 'top',
          panelClass: ['app-toast', 'app-toast-error'],
          politeness: 'assertive',
        });
      }

      return throwError(() => error);
    }),
  );
};

function getErrorMessage(error: HttpErrorResponse): string {
  const body: unknown = error.error;

  if (typeof body === 'string' && body.trim()) {
    return body;
  }

  if (
    typeof body === 'object' &&
    body !== null &&
    'message' in body &&
    typeof body.message === 'string' &&
    body.message.trim()
  ) {
    return body.message;
  }

  return error.status === 0
    ? 'Unable to connect to the server.'
    : 'Something went wrong. Please try again.';
}
