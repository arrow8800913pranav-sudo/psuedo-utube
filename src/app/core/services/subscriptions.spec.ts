import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Subscriptions } from './subscriptions';

describe('Subscriptions', () => {
  let service: Subscriptions;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(Subscriptions);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('toggles subscription for a channel', () => {
    service.toggleSubscription('channel-id').subscribe();

    const request = httpTestingController.expectOne('http://localhost:8000/api/v1/subscribe');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ channelId: 'channel-id' });
    request.flush({ success: true });
  });
});
