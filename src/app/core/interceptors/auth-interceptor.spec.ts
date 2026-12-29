import { TestBed } from '@angular/core/testing';
import {
  HttpClient,
  HttpInterceptorFn,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { of } from 'rxjs';
import { SessionRenewal } from '../services/session-renewal';
import { authInterceptor } from './auth-interceptor';

describe('authInterceptor', () => {
  let httpTestingController: HttpTestingController;
  let renewalRequests: number;

  beforeEach(() => {
    renewalRequests = 0;
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        {
          provide: SessionRenewal,
          useValue: {
            renewSession: () => {
              renewalRequests++;
              return of(true);
            },
          },
        },
      ],
    });
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  it('enables cookies on backend requests', () => {
    TestBed.inject(HttpClient).get('/api/test').subscribe();

    const request = httpTestingController.expectOne('/api/test');
    expect(request.request.withCredentials).toBe(true);
    request.flush({});
  });

  it('renews an expired session and retries the failed request once', () => {
    let response: unknown;
    TestBed.inject(HttpClient)
      .get('/api/test')
      .subscribe((value) => {
        response = value;
      });

    httpTestingController
      .expectOne('/api/test')
      .flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(renewalRequests).toBe(1);
    httpTestingController.expectOne('/api/test').flush({ data: 'retried' });
    expect(response).toEqual({ data: 'retried' });
  });

  it('does not renew sessions for login failures', () => {
    let receivedError: unknown;
    TestBed.inject(HttpClient)
      .post('/api/v1/users/login', {})
      .subscribe({
        error: (error: unknown) => {
          receivedError = error;
        },
      });

    httpTestingController
      .expectOne('/api/v1/users/login')
      .flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(renewalRequests).toBe(0);
    expect(receivedError).toBeTruthy();
  });

  it('does not renew sessions for reset-password failures', () => {
    let receivedError: unknown;
    TestBed.inject(HttpClient)
      .post('/api/v1/users/reset-password/raw-token', { password: 'new-password' })
      .subscribe({
        error: (error: unknown) => {
          receivedError = error;
        },
      });

    httpTestingController
      .expectOne('/api/v1/users/reset-password/raw-token')
      .flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(renewalRequests).toBe(0);
    expect(receivedError).toBeTruthy();
  });
});
