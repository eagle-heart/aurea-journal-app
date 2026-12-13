import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
  provideZoneChangeDetection,
  provideAppInitializer,
  inject,
  isDevMode,
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { provideServiceWorker } from '@angular/service-worker';

import { routes } from './app.routes';
import { PersistenceService } from './core/persistence/persistence.service';
import { JOURNAL_REPOSITORY } from './features/journals/data/journal.repository';
import { IndexedDbJournalRepository } from './features/journals/data/indexed-db-journal.repository';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideIonicAngular(),
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
    IndexedDbJournalRepository,
    { provide: JOURNAL_REPOSITORY, useExisting: IndexedDbJournalRepository },
    provideAppInitializer(() => inject(PersistenceService).initialize()),
  ],
};
