import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { Auth } from '../services/auth';

export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(Auth);
  const router = inject(Router);
  const requestedPath = state.url.split(/[?#]/, 1)[0].split('/')[1];

  if (
    requestedPath === 'login' ||
    requestedPath === 'register' ||
    requestedPath === 'forgot-password' ||
    requestedPath === 'reset-password'
  ) {
    return true;
  }

  if (auth.currentUser()) {
    return true;
  }

  return auth.getCurrentUser().pipe(
    map(() => true),
    catchError(() => of(router.createUrlTree(['/login']))),
  );
};
