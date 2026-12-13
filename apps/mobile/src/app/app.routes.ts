import { Routes } from '@angular/router';
import { pendingJournalChangesGuard } from './features/journals/guards/pending-journal-changes.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'journals' },
  {
    path: 'journals',
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () =>
          import('./features/journals/pages/journals-page/journals-page.component').then(
            (page) => page.JournalsPage,
          ),
      },
      {
        path: 'new',
        loadComponent: () =>
          import('./features/journals/pages/journal-editor/journal-editor.component').then(
            (page) => page.JournalEditorPage,
          ),
      },
      {
        path: ':journalId/edit',
        canDeactivate: [pendingJournalChangesGuard],
        loadComponent: () =>
          import('./features/journals/pages/journal-editor/journal-editor.component').then(
            (page) => page.JournalEditorPage,
          ),
      },
    ],
  },
  {
    path: 'settings',
    loadComponent: () =>
      import('./features/settings/settings-page.component').then((page) => page.SettingsPage),
  },
  { path: '**', redirectTo: 'journals' },
];
