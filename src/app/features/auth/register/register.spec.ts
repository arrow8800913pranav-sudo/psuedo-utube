import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { provideRouter } from '@angular/router';
import { Register } from './register';

describe('Register', () => {
  let component: Register;
  let fixture: ComponentFixture<Register>;
  let httpTestingController: HttpTestingController;
  const toastMessages: string[] = [];

  beforeEach(async () => {
    toastMessages.length = 0;
    await TestBed.configureTestingModule({
      imports: [Register],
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

    fixture = TestBed.createComponent(Register);
    component = fixture.componentInstance;
    httpTestingController = TestBed.inject(HttpTestingController);
    await fixture.whenStable();
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows required field errors after an empty submission', () => {
    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Enter your full name.');
    expect(fixture.nativeElement.textContent).toContain('Choose a username.');
    expect(fixture.nativeElement.textContent).toContain('Enter your email address.');
    expect(fixture.nativeElement.textContent).toContain('Create a password.');
    expect(fixture.nativeElement.textContent).toContain('Choose a profile photo.');
    expect(httpTestingController.match(() => true)).toHaveLength(0);
  });

  it('submits the registration details and selected avatar as multipart form data', () => {
    const values = {
      fullname: 'Example User',
      username: 'example',
      email: 'user@example.com',
      password: 'password',
    };

    for (const [field, value] of Object.entries(values)) {
      const input = fixture.nativeElement.querySelector(`#${field}`) as HTMLInputElement;
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }

    const avatar = new File(['avatar'], 'avatar.png', { type: 'image/png' });
    const avatarInput = fixture.nativeElement.querySelector('#avatar') as HTMLInputElement;
    Object.defineProperty(avatarInput, 'files', { value: [avatar] });
    avatarInput.dispatchEvent(new Event('change', { bubbles: true }));

    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    const request = httpTestingController.expectOne('http://localhost:8000/api/v1/users/register');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toBeInstanceOf(FormData);
    expect(request.request.body.get('fullname')).toBe(values.fullname);
    expect(request.request.body.get('username')).toBe(values.username);
    expect(request.request.body.get('email')).toBe(values.email);
    expect(request.request.body.get('password')).toBe(values.password);
    expect(request.request.body.get('avatar')).toBe(avatar);

    request.flush({
      statusCode: 201,
      success: true,
      message: 'User created successfully',
      data: {},
    });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Your account is ready.');
    expect(toastMessages).toEqual(['Your account has been created.']);
  });

  it('explains duplicate username or email responses', () => {
    const values = {
      fullname: 'Example User',
      username: 'example',
      email: 'user@example.com',
      password: 'password',
    };

    for (const [field, value] of Object.entries(values)) {
      const input = fixture.nativeElement.querySelector(`#${field}`) as HTMLInputElement;
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }

    const avatarInput = fixture.nativeElement.querySelector('#avatar') as HTMLInputElement;
    Object.defineProperty(avatarInput, 'files', {
      value: [new File(['avatar'], 'avatar.png', { type: 'image/png' })],
    });
    avatarInput.dispatchEvent(new Event('change', { bubbles: true }));

    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    httpTestingController.expectOne('http://localhost:8000/api/v1/users/register').flush(
      { statusCode: 409, message: 'Email or username already exists' },
      { status: 409, statusText: 'Conflict' },
    );
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'That email address or username is already registered.',
    );
  });
});
