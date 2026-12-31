import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { By } from '@angular/platform-browser';
import { Router, provideRouter } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { MatMenu } from '@angular/material/menu';
import { NavBar } from './nav-bar';
import { UploadDialog } from '../upload-dialog/upload-dialog';
import { Auth } from '../../../core/services/auth';

describe('NavBar', () => {
  let component: NavBar;
  let fixture: ComponentFixture<NavBar>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NavBar],
      providers: [provideHttpClient(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(NavBar);
    component = fixture.componentInstance;
    TestBed.inject(Auth).currentUser.set({
      _id: 'test-user',
      username: 'testuser',
      email: 'test@example.com',
      fullname: 'Test User',
      avatar: { url: '' },
    });
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('opens the navigation panel when the menu button is selected', () => {
    const menuButton = fixture.nativeElement.querySelector('.menu-toggle') as HTMLButtonElement;

    menuButton.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[aria-label="Main navigation"]')).toBeTruthy();
  });

  it('sets the profile menu panel class for global item alignment styles', () => {
    const profileMenu = fixture.debugElement.query(By.directive(MatMenu))
      .componentInstance as MatMenu;

    expect(profileMenu.panelClass).toContain('nav-bar-profile-menu');
  });

  it('navigates to search with the submitted query', () => {
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const input = fixture.nativeElement.querySelector('input[type="search"]') as HTMLInputElement;
    input.value = 'angular videos';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    fixture.nativeElement
      .querySelector('.search-form')
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(navigate).toHaveBeenCalledWith(['/search'], {
      queryParams: { q: 'angular videos' },
    });
  });

  it('opens the upload dialog from the create button', () => {
    const dialog = fixture.debugElement.injector.get(MatDialog);
    const open = vi.spyOn(dialog, 'open');
    const createButton = fixture.nativeElement.querySelector('.upload-button') as HTMLButtonElement;

    createButton.click();
    fixture.detectChanges();

    expect(open).toHaveBeenCalledWith(
      UploadDialog,
      expect.objectContaining({ width: 'min(28rem, calc(100vw - 2rem))' }),
    );
  });

  it('hides search and create controls when signed out', () => {
    TestBed.inject(Auth).currentUser.set(null);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.search-form')).toBeNull();
    expect(fixture.nativeElement.querySelector('.upload-button')).toBeNull();
    expect(fixture.nativeElement.querySelector('.menu-toggle')).toBeNull();
  });
});
