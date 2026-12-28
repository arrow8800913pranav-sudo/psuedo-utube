import { TestBed } from '@angular/core/testing';
import {
  HttpClient,
  HttpInterceptorFn,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { authInterceptor } from './auth-interceptor';

describe('authInterceptor', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
  });

  it('enables cookies on backend requests', () => {
    TestBed.inject(HttpClient).get('/api/test').subscribe();

    const request = TestBed.inject(HttpTestingController).expectOne('/api/test');
    expect(request.request.withCredentials).toBe(true);
    request.flush({});
  });
});
