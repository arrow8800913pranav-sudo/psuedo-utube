import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { Auth } from '../../../core/services/auth';
import { ChangePassword } from './change-password';

describe('ChangePassword', () => {
  let fixture: ComponentFixture<ChangePassword>;
  let changePassword: ReturnType<typeof vi.fn>;
  let logout: ReturnType<typeof vi.fn>;
  let navigateByUrl: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    changePassword = vi.fn().mockReturnValue(of({}));
    logout = vi.fn().mockReturnValue(of({}));

    await TestBed.configureTestingModule({
      imports: [ChangePassword],
      providers: [
        { provide: Auth, useValue: { changePassword, logout } },
        { provide: MatSnackBar, useValue: { open: vi.fn() } },
        provideRouter([]),
      ],
    }).compileComponents();

    navigateByUrl = vi.spyOn(TestBed.inject(Router), 'navigateByUrl');
    fixture = TestBed.createComponent(ChangePassword);
    fixture.detectChanges();
  });

  it('changes the password, logs out, then redirects to sign in', () => {
    const element = fixture.nativeElement as HTMLElement;
    const setValue = (selector: string, value: string): void => {
      const input = element.querySelector<HTMLInputElement>(selector);
      if (!input) {
        throw new Error(`Missing input: ${selector}`);
      }
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    };

    setValue('#old-password', 'old-password');
    setValue('#new-password', 'new-password');
    setValue('#confirm-password', 'new-password');
    element
      .querySelector<HTMLFormElement>('form')
      ?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(changePassword).toHaveBeenCalledWith('old-password', 'new-password');
    expect(logout).toHaveBeenCalledOnce();
    expect(changePassword.mock.invocationCallOrder[0]).toBeLessThan(
      logout.mock.invocationCallOrder[0],
    );
    expect(navigateByUrl).toHaveBeenCalledWith('/login');
  });

  it('does not submit when the new password confirmation does not match', () => {
    const element = fixture.nativeElement as HTMLElement;
    const newPassword = element.querySelector<HTMLInputElement>('#new-password');
    const confirmPassword = element.querySelector<HTMLInputElement>('#confirm-password');
    if (!newPassword || !confirmPassword) {
      throw new Error('Password inputs were not rendered');
    }

    for (const [input, value] of [
      [element.querySelector<HTMLInputElement>('#old-password'), 'old-password'],
      [newPassword, 'new-password'],
      [confirmPassword, 'different-password'],
    ] as const) {
      if (!input) {
        throw new Error('Old password input was not rendered');
      }
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
    element
      .querySelector<HTMLFormElement>('form')
      ?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(changePassword).not.toHaveBeenCalled();
    expect(element.textContent).toContain('The passwords do not match.');
  });

  it('does not submit when the new password is the same as the current password', () => {
    const element = fixture.nativeElement as HTMLElement;
    const setValue = (selector: string, value: string): void => {
      const input = element.querySelector<HTMLInputElement>(selector);
      if (!input) {
        throw new Error(`Missing input: ${selector}`);
      }
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    };

    setValue('#old-password', 'same-password');
    setValue('#new-password', 'same-password');
    setValue('#confirm-password', 'same-password');
    element
      .querySelector<HTMLFormElement>('form')
      ?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(changePassword).not.toHaveBeenCalled();
    expect(element.textContent).toContain(
      'Choose a password different from your current password.',
    );
  });
});
