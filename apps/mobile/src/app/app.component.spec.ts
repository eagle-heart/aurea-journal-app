import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { App } from './app.component';
import { routes } from './app.routes';
import { JOURNAL_REPOSITORY } from './features/journals/data/journal.repository';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter(routes),
        provideIonicAngular(),
        {
          provide: JOURNAL_REPOSITORY,
          useValue: {
            getAll: async () => [],
            getById: async () => undefined,
            create: async (journal: unknown) => journal,
            update: async () => undefined,
            delete: async () => undefined,
          },
        },
      ],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render the shared bottom menu', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('aurea-bottom-menu')).toBeTruthy();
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
      expect((fixture.nativeElement as HTMLElement).textContent).toContain(
        expected === '/settings' ? 'Settings' : 'Journals',
      );
    }
  });
});
