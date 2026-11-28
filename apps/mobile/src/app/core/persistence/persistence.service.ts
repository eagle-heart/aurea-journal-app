import { Injectable, InjectionToken, inject, signal } from '@angular/core';
import { LocalDatabase } from './local-database';

export const LOCAL_DATABASE = new InjectionToken<LocalDatabase>('LOCAL_DATABASE', {
  providedIn: 'root',
  factory: () => new LocalDatabase(),
});

@Injectable({ providedIn: 'root' })
export class PersistenceService {
  private readonly database = inject(LOCAL_DATABASE);
  private readonly state = signal<'pending' | 'ready' | 'failed'>('pending');
  readonly status = this.state.asReadonly();
  private initialization?: Promise<void>;

  initialize(): Promise<void> {
    return (this.initialization ??= this.open());
  }

  private async open(): Promise<void> {
    try {
      await this.database.open();
      await this.database.transaction('rw', this.database.metadata, async () => {
        if (!(await this.database.metadata.get('createdAt'))) {
          await this.database.metadata.add({
            key: 'createdAt',
            value: new Date().toISOString(),
          });
        }
      });
      this.state.set('ready');
    } catch (cause) {
      this.database.close();
      this.state.set('failed');
      throw new Error('Local storage could not be initialized. No temporary storage is used.', {
        cause,
      });
    }
  }
}
