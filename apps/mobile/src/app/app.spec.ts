import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { App } from './app';
import { routes } from './app.routes';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes), provideIonicAngular()],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render title', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('ion-title')?.textContent).toContain('Aurea Journal');
  });
  it('navigates through lazy placeholders and redirects unknown paths', async () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    fixture.detectChanges();
    for (const [path, expected] of [
      ['/', '/journals'],
      ['/settings', '/settings'],
      ['/missing', '/journals'],
    ]) {
      await router.navigateByUrl(path);
      await fixture.whenStable();
      fixture.detectChanges();
      expect(router.url).toBe(expected);
      expect((fixture.nativeElement as HTMLElement).querySelector('main')?.textContent).toContain(
        expected === '/settings' ? 'Settings' : 'Journals',
      );
    }
  });
});
