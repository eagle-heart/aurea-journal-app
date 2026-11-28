import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'journals' },
  {
    path: 'journals',
    loadComponent: () =>
      import('./features/journals/journals.page').then((page) => page.JournalsPage),
  },
  {
    path: 'settings',
    loadComponent: () =>
      import('./features/settings/settings.page').then((page) => page.SettingsPage),
  },
  { path: '**', redirectTo: 'journals' },
];
