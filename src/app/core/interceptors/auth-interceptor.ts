import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { SessionRenewal } from '../services/session-renewal';
import { HANDLE_SESSION_EXPIRY, SKIP_SESSION_RENEWAL } from './session-renewal-context';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const sessionRenewal = inject(SessionRenewal);
  const shouldSkipRenewal = req.context.get(SKIP_SESSION_RENEWAL) || isPublicAuthRequest(req.url);
  const authenticatedRequest = req.clone({
    withCredentials: true,
    context: req.context.set(HANDLE_SESSION_EXPIRY, !shouldSkipRenewal),
  });

  return next(authenticatedRequest).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401 || shouldSkipRenewal) {
        return throwError(() => error);
      }

      return sessionRenewal
        .renewSession()
        .pipe(
          switchMap((renewed) => (renewed ? next(authenticatedRequest) : throwError(() => error))),
        );
    }),
  );
};

function isPublicAuthRequest(url: string): boolean {
  return (
    url.endsWith('/users/login') ||
    url.endsWith('/users/register') ||
    url.includes('/users/forgot-password/') ||
    url.includes('/users/reset-password/')
  );
}
