import { signal } from '@angular/core';
import {
  ActivatedRouteSnapshot,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { firstValueFrom, Observable, of, throwError } from 'rxjs';
import { TestBed } from '@angular/core/testing';
import { CanActivateFn } from '@angular/router';
import { Auth } from '../services/auth';
import { authGuard } from './auth-guard';

describe('authGuard', () => {
  const currentUser = signal(null);
  let currentUserRequests = 0;
  let sessionAvailable = true;

  const executeGuard: CanActivateFn = (...guardParameters) =>
    TestBed.runInInjectionContext(() => authGuard(...guardParameters));

  beforeEach(() => {
    currentUser.set(null);
    currentUserRequests = 0;
    sessionAvailable = true;
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: Auth,
          useValue: {
            currentUser,
            getCurrentUser: () => {
              currentUserRequests++;
              return sessionAvailable ? of({}) : throwError(() => new Error('Unauthorized'));
            },
          },
        },
      ],
    });
  });

  it('allows public auth routes without checking the session', () => {
    const result = executeGuard(
      {} as ActivatedRouteSnapshot,
      { url: '/login' } as RouterStateSnapshot,
    );

    expect(result).toBe(true);
    expect(currentUserRequests).toBe(0);
  });

  it('allows the reset-password route without checking the session', () => {
    const result = executeGuard(
      {} as ActivatedRouteSnapshot,
      { url: '/reset-password/raw-token' } as RouterStateSnapshot,
    );

    expect(result).toBe(true);
    expect(currentUserRequests).toBe(0);
  });

  it('checks the current user before allowing a protected route', async () => {
    const result = executeGuard(
      {} as ActivatedRouteSnapshot,
      { url: '/home' } as RouterStateSnapshot,
    );

    expect(await firstValueFrom(result as Observable<boolean | UrlTree>)).toBe(true);
    expect(currentUserRequests).toBe(1);
  });

  it('redirects to login if the session cannot be loaded', async () => {
    sessionAvailable = false;
    const result = executeGuard(
      {} as ActivatedRouteSnapshot,
      { url: '/home' } as RouterStateSnapshot,
    );

    const redirect = await firstValueFrom(result as Observable<boolean | UrlTree>);
    expect(redirect).toBeInstanceOf(UrlTree);
    if (redirect instanceof UrlTree) {
      expect(TestBed.inject(Router).serializeUrl(redirect)).toBe('/login');
    }
  });
});
