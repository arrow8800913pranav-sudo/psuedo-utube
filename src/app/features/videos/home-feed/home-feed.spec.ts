import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HomeFeed } from './home-feed';

describe('HomeFeed', () => {
  let component: HomeFeed;
  let fixture: ComponentFixture<HomeFeed>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HomeFeed],
    }).compileComponents();

    fixture = TestBed.createComponent(HomeFeed);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('shows the temporary signed-in home feed', () => {
    fixture.detectChanges();
    expect(component).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain('Welcome to your home feed.');
    expect(fixture.nativeElement.textContent).toContain('Your recommendations are coming soon.');
  });
});
