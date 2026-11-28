import { InjectionToken } from '@angular/core';

export interface PublicConfig {
  readonly apiBaseUrl: string;
}

// Everything here is public browser-bundle configuration, never credentials.
export const PUBLIC_CONFIG = new InjectionToken<PublicConfig>('PUBLIC_CONFIG', {
  providedIn: 'root',
  factory: () => ({ apiBaseUrl: '/api' }),
});
