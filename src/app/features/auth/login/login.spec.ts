import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { provideRouter, Router } from '@angular/router';
import { Login } from './login';

describe('Login', () => {
  let fixture: ComponentFixture<Login>;
  let httpTestingController: HttpTestingController;
  const toastMessages: string[] = [];

  beforeEach(async () => {
    toastMessages.length = 0;
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: MatSnackBar,
          useValue: { open: (message: string) => toastMessages.push(message) },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Login);
    httpTestingController = TestBed.inject(HttpTestingController);
    await fixture.whenStable();
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('shows required field errors after an empty submission', () => {
    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Enter your username or email address.');
    expect(fixture.nativeElement.textContent).toContain('Enter your password.');
  });

  it('submits username credentials to the login endpoint and reports success', () => {
    const navigation = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const identifier = fixture.nativeElement.querySelector('#identifier') as HTMLInputElement;
    const password = fixture.nativeElement.querySelector('#password') as HTMLInputElement;
    identifier.value = 'example';
    identifier.dispatchEvent(new Event('input', { bubbles: true }));
    password.value = 'correct-password';
    password.dispatchEvent(new Event('input', { bubbles: true }));

    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    const request = httpTestingController.expectOne('http://localhost:8000/api/v1/users/login');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ username: 'example', password: 'correct-password' });
    request.flush({
      data: {
        user: {
          _id: 'user-id',
          username: 'example',
          email: 'user@example.com',
          fullname: 'Example User',
          avatar: { url: 'https://example.com/avatar.png' },
        },
      },
    });

    expect(toastMessages).toEqual(['You’re signed in.']);
    expect(navigation).toHaveBeenCalledWith('/home');
  });

  it('shows a useful message when credentials are rejected', () => {
    const identifier = fixture.nativeElement.querySelector('#identifier') as HTMLInputElement;
    const password = fixture.nativeElement.querySelector('#password') as HTMLInputElement;
    identifier.value = 'user@example.com';
    identifier.dispatchEvent(new Event('input', { bubbles: true }));
    password.value = 'wrong-password';
    password.dispatchEvent(new Event('input', { bubbles: true }));

    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    httpTestingController
      .expectOne('http://localhost:8000/api/v1/users/login')
      .flush({ message: 'Password is incorrect' }, { status: 401, statusText: 'Unauthorized' });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'That password is incorrect. Check it and try again.',
    );
  });
});
