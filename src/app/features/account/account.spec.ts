import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Auth } from '../../core/services/auth';
import { Account } from './account';

describe('Account', () => {
  let updateAccount: ReturnType<typeof vi.fn>;
  let updateAvatar: ReturnType<typeof vi.fn>;
  let updateCoverImage: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    updateAccount = vi.fn().mockReturnValue(
      of({
        data: {
          _id: 'user-id',
          username: 'updated',
          email: 'updated@example.com',
          fullname: 'Updated User',
          avatar: { url: 'https://example.com/avatar.png' },
        },
      }),
    );
    updateAvatar = vi.fn().mockReturnValue(of({ data: { avatar: { url: 'avatar.png' } } }));
    updateCoverImage = vi.fn().mockReturnValue(of({ data: { coverImage: { url: 'cover.png' } } }));

    await TestBed.configureTestingModule({
      imports: [Account],
      providers: [
        provideRouter([]),
        {
          provide: Auth,
          useValue: {
            currentUser: signal({
              _id: 'user-id',
              username: 'example',
              email: 'user@example.com',
              fullname: 'Example User',
              avatar: { url: 'https://example.com/avatar.png' },
            }),
            updateAccount,
            updateAvatar,
            updateCoverImage,
          },
        },
        { provide: MatSnackBar, useValue: { open: vi.fn() } },
      ],
    }).compileComponents();
  });

  it('saves account details and uploads the selected profile and cover images', () => {
    const fixture = TestBed.createComponent(Account);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    const fullname = element.querySelector<HTMLInputElement>('#fullname');
    const username = element.querySelector<HTMLInputElement>('#username');
    const email = element.querySelector<HTMLInputElement>('#email');
    expect(fullname).not.toBeNull();
    expect(username).not.toBeNull();
    expect(email).not.toBeNull();

    fullname!.value = ' Updated User ';
    fullname!.dispatchEvent(new Event('input'));
    username!.value = ' Updated ';
    username!.dispatchEvent(new Event('input'));
    email!.value = ' UPDATED@example.com ';
    email!.dispatchEvent(new Event('input'));
    element
      .querySelector('form')
      ?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(updateAccount).toHaveBeenCalledWith({
      fullname: 'Updated User',
      username: 'updated',
      email: 'updated@example.com',
    });

    const avatar = new File(['avatar'], 'avatar.png', { type: 'image/png' });
    const coverImage = new File(['cover'], 'cover.png', { type: 'image/png' });
    const avatarInput = element.querySelector<HTMLInputElement>('#avatar-file');
    const coverInput = element.querySelector<HTMLInputElement>('#cover-file');
    expect(avatarInput).not.toBeNull();
    expect(coverInput).not.toBeNull();
    Object.defineProperty(avatarInput, 'files', { value: [avatar], configurable: true });
    Object.defineProperty(coverInput, 'files', { value: [coverImage], configurable: true });
    avatarInput!.dispatchEvent(new Event('change'));
    coverInput!.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    const uploadButtons = element.querySelectorAll<HTMLButtonElement>('.secondary-button');
    uploadButtons[0].click();
    uploadButtons[1].click();
    expect(updateAvatar).toHaveBeenCalledWith(avatar);
    expect(updateCoverImage).toHaveBeenCalledWith(coverImage);
  });
});
