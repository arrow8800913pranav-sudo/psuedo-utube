import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { SKIP_SESSION_RENEWAL } from '../interceptors/session-renewal-context';
import { Auth } from './auth';

describe('Auth', () => {
  let service: Auth;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(Auth);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('posts login credentials to the users login endpoint', () => {
    const credentials = { email: 'user@example.com', password: 'password' };

    service.login(credentials).subscribe();

    const request = httpTestingController.expectOne('http://localhost:8000/api/v1/users/login');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(credentials);
    request.flush({
      data: {
        user: {
          _id: 'user-id',
          username: 'example',
          email: 'user@example.com',
          fullname: 'Example User',
          avatar: { url: 'https://example.com/avatar.png' },
        },
        accessToken: 'access-token',
        refreshToken: 'refresh-token',
      },
    });
  });

  it('clears the current user after logging out', () => {
    service.currentUser.set({
      _id: 'user-id',
      username: 'example',
      email: 'user@example.com',
      fullname: 'Example User',
      avatar: { url: 'https://example.com/avatar.png' },
    });

    service.logout().subscribe();

    const request = httpTestingController.expectOne('http://localhost:8000/api/v1/users/logout');
    expect(request.request.method).toBe('POST');
    request.flush({});
    expect(service.currentUser()).toBeNull();
  });

  it('loads the current user from the secured endpoint', () => {
    service.getCurrentUser().subscribe();

    const request = httpTestingController.expectOne(
      'http://localhost:8000/api/v1/users/current-user',
    );
    expect(request.request.method).toBe('GET');
    expect(request.request.context.get(SKIP_SESSION_RENEWAL)).toBe(true);
    request.flush({
      data: {
        _id: 'user-id',
        username: 'example',
        email: 'user@example.com',
        fullname: 'Example User',
        avatar: { url: 'https://example.com/avatar.png' },
      },
    });
    expect(service.currentUser()?.username).toBe('example');
  });

  it('loads channel details by username', () => {
    service.getChannelDetails('example creator').subscribe();

    const request = httpTestingController.expectOne(
      'http://localhost:8000/api/v1/users/example%20creator',
    );
    expect(request.request.method).toBe('GET');
    request.flush({
      data: {
        _id: 'channel-id',
        username: 'example creator',
        fullname: 'Example Creator',
        avatar: { url: 'https://example.com/avatar.png' },
        subscribersCount: 3,
        subscribedToCount: 1,
        isSubscribed: false,
      },
    });
  });

  it('updates account details and replaces the current user', () => {
    service.currentUser.set({
      _id: 'user-id',
      username: 'example',
      email: 'user@example.com',
      fullname: 'Example User',
      avatar: { url: 'https://example.com/avatar.png' },
    });
    const details = {
      fullname: 'Updated User',
      username: 'updated',
      email: 'updated@example.com',
    };

    service.updateAccount(details).subscribe();

    const request = httpTestingController.expectOne(
      'http://localhost:8000/api/v1/users/update-account',
    );
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual(details);
    const updatedUser = {
      _id: 'user-id',
      ...details,
      avatar: { url: 'https://example.com/avatar.png' },
    };
    request.flush({ data: updatedUser });
    expect(service.currentUser()).toEqual(updatedUser);
  });

  it('uploads an avatar as multipart form data and merges it into the current user', () => {
    const currentUser = {
      _id: 'user-id',
      username: 'example',
      email: 'user@example.com',
      fullname: 'Example User',
      avatar: { url: 'https://example.com/old-avatar.png' },
    };
    const avatar = new File(['avatar'], 'avatar.png', { type: 'image/png' });
    service.currentUser.set(currentUser);

    service.updateAvatar(avatar).subscribe();

    const request = httpTestingController.expectOne('http://localhost:8000/api/v1/users/avatar');
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toBeInstanceOf(FormData);
    expect(request.request.body.get('avatar')).toBe(avatar);
    const updatedAvatar = { url: 'https://example.com/avatar.png' };
    request.flush({ data: { avatar: updatedAvatar } });
    expect(service.currentUser()).toEqual({ ...currentUser, avatar: updatedAvatar });
  });

  it('uploads a cover image as multipart form data and merges it into the current user', () => {
    const currentUser = {
      _id: 'user-id',
      username: 'example',
      email: 'user@example.com',
      fullname: 'Example User',
      avatar: { url: 'https://example.com/avatar.png' },
    };
    const coverImage = new File(['cover'], 'cover.png', { type: 'image/png' });
    service.currentUser.set(currentUser);

    service.updateCoverImage(coverImage).subscribe();

    const request = httpTestingController.expectOne(
      'http://localhost:8000/api/v1/users/cover-image',
    );
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toBeInstanceOf(FormData);
    expect(request.request.body.get('coverImage')).toBe(coverImage);
    const updatedCover = { url: 'https://example.com/cover.png' };
    request.flush({ data: { coverImage: updatedCover } });
    expect(service.currentUser()).toEqual({ ...currentUser, coverImage: updatedCover });
  });

  it('loads the authenticated user watch history', () => {
    service.getWatchHistory().subscribe();

    const request = httpTestingController.expectOne(
      'http://localhost:8000/api/v1/users/watch-history',
    );
    expect(request.request.method).toBe('GET');
    request.flush({ data: [] });
  });

  it('posts to the refresh-token endpoint without triggering renewal recursively', () => {
    service.renewSession().subscribe();

    const request = httpTestingController.expectOne(
      'http://localhost:8000/api/v1/users/refresh-token',
    );
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({});
    request.flush({ data: { accessToken: 'new-access', refreshToken: 'new-refresh' } });
  });

  it('requests a reset token for an encoded email address', () => {
    service.forgotPassword('user+tag@example.com').subscribe();

    const request = httpTestingController.expectOne(
      'http://localhost:8000/api/v1/users/forgot-password/user%2Btag%40example.com',
    );
    expect(request.request.method).toBe('GET');
    request.flush({ data: 'raw-reset-token' });
  });

  it('posts a new password with the reset token', () => {
    service.resetPassword('raw-reset-token', 'new-password').subscribe();

    const request = httpTestingController.expectOne(
      'http://localhost:8000/api/v1/users/reset-password/raw-reset-token',
    );
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ password: 'new-password' });
    request.flush({});
  });

  it('posts old and new passwords to the authenticated change-password endpoint', () => {
    service.changePassword('old-password', 'new-password').subscribe();

    const request = httpTestingController.expectOne(
      'http://localhost:8000/api/v1/users/change-password',
    );
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      oldPassword: 'old-password',
      newPassword: 'new-password',
    });
    request.flush({});
  });

  it('sends registration fields and files as multipart form data', () => {
    const formData = new FormData();
    const avatar = new File(['avatar'], 'avatar.png', { type: 'image/png' });
    const coverImage = new File(['cover'], 'cover.png', { type: 'image/png' });
    formData.append('fullname', 'Example User');
    formData.append('email', 'user@example.com');
    formData.append('password', 'password');
    formData.append('username', 'example');
    formData.append('avatar', avatar);
    formData.append('coverImage', coverImage);

    service.register(formData).subscribe();

    const request = httpTestingController.expectOne('http://localhost:8000/api/v1/users/register');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toBeInstanceOf(FormData);
    expect(request.request.body.get('fullname')).toBe('Example User');
    expect(request.request.body.get('avatar')).toBe(avatar);
    expect(request.request.body.get('coverImage')).toBe(coverImage);
    request.flush({});
  });
});
