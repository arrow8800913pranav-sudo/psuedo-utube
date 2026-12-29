import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { HttpContext } from '@angular/common/http';
import { MatSnackBar } from '@angular/material/snack-bar';
import { errorInterceptor } from './error-interceptor';
import { HANDLE_SESSION_EXPIRY } from './session-renewal-context';

describe('errorInterceptor', () => {
  const messages: string[] = [];

  beforeEach(() => {
    messages.length = 0;
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        {
          provide: MatSnackBar,
          useValue: { open: (message: string) => messages.push(message) },
        },
      ],
    });
  });

  it('shows backend error messages and rethrows the HTTP error', () => {
    let receivedError: unknown;
    TestBed.inject(HttpClient)
      .get('/api/test')
      .subscribe({
        error: (error: unknown) => {
          receivedError = error;
        },
      });

    TestBed.inject(HttpTestingController)
      .expectOne('/api/test')
      .flush({ message: 'Password is incorrect' }, { status: 401, statusText: 'Unauthorized' });

    expect(messages).toEqual(['Password is incorrect']);
    expect(receivedError).toBeTruthy();
  });

  it('does not show a toast for a 401 handled by session renewal', () => {
    let receivedError: unknown;
    TestBed.inject(HttpClient)
      .get('/api/test', {
        context: new HttpContext().set(HANDLE_SESSION_EXPIRY, true),
      })
      .subscribe({
        error: (error: unknown) => {
          receivedError = error;
        },
      });

    TestBed.inject(HttpTestingController)
      .expectOne('/api/test')
      .flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(messages).toEqual([]);
    expect(receivedError).toBeTruthy();
  });
});
