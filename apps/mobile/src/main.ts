import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app.component';

bootstrapApplication(App, appConfig).catch(() => {
  const message = document.createElement('p');
  message.setAttribute('role', 'alert');
  message.textContent = $localize`:@@startupFailure:Aurea Journal could not start. Local storage may be unavailable. Enable browser storage and reload. No temporary storage is used.`;
  document.querySelector('app-root')?.replaceChildren(message);
});
