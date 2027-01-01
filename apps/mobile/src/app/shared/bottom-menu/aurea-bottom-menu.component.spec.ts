import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AureaBottomMenuComponent } from './aurea-bottom-menu.component';

describe('AureaBottomMenuComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AureaBottomMenuComponent],
      providers: [
        provideRouter([
          { path: 'journals', children: [] },
          { path: 'settings', children: [] },
        ]),
      ],
    }).compileComponents();
  });

  it('renders accessible navigation links and disabled placeholders', () => {
    const fixture = TestBed.createComponent(AureaBottomMenuComponent);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('nav[aria-label="Main navigation"]')).toBeTruthy();
    for (const [label, href] of [
      ['Journals', '/journals'],
      ['Settings', '/settings'],
    ]) {
      expect(element.querySelector(`a[aria-label="${label}"]`)?.getAttribute('href')).toBe(href);
    }
    const placeholders = Array.from(element.querySelectorAll('.nav-placeholder'));
    expect(placeholders.map((item) => item.getAttribute('aria-label'))).toEqual([
      'Home, not available in this milestone',
      'Create entry, not available in this milestone',
      'Aurea AI, not available in this milestone',
    ]);
    expect(placeholders.every((item) => item.getAttribute('aria-disabled') === 'true')).toBeTrue();
    expect(placeholders.every((item) => !item.hasAttribute('href'))).toBeTrue();
    expect(element.querySelector('a[href="/journals/new"]')).toBeNull();
    expect(element.querySelector('.create-tab')?.getAttribute('aria-disabled')).toBe('true');
  });

  it('renders decorative Material Symbols for navigation', () => {
    const fixture = TestBed.createComponent(AureaBottomMenuComponent);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const icons = Array.from(element.querySelectorAll('nav .material-symbols-outlined'));

    expect(icons.map((icon) => icon.textContent?.trim())).toEqual([
      'home',
      'menu_book',
      'edit',
      'auto_awesome',
      'settings',
    ]);
    expect(icons.every((icon) => icon.getAttribute('aria-hidden') === 'true')).toBeTrue();
    expect(element.querySelector('nav img')).toBeNull();
  });

  it('updates the active link and current-page indicator when navigating', async () => {
    const fixture = TestBed.createComponent(AureaBottomMenuComponent);
    const router = TestBed.inject(Router);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    for (const path of ['/journals', '/settings']) {
      await router.navigateByUrl(path);
      await fixture.whenStable();
      fixture.detectChanges();

      const activeLink = element.querySelector('a.active');
      expect(activeLink?.getAttribute('href')).toBe(path);
      expect(activeLink?.getAttribute('aria-current')).toBe('page');
      expect(element.querySelectorAll('[aria-current="page"]').length).toBe(1);
    }
  });
});
