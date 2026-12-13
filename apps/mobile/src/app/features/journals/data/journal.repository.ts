import { InjectionToken } from '@angular/core';
import type { Journal, JournalChanges } from '@aurea/domain';

export type JournalErrorCode = 'not-found' | 'duplicate' | 'validation' | 'storage';

export class JournalRepositoryError extends Error {
  constructor(
    readonly code: JournalErrorCode,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = 'JournalRepositoryError';
  }
}

export interface JournalRepository {
  getAll(): Promise<Journal[]>;
  getById(id: string): Promise<Journal | undefined>;
  create(journal: Journal): Promise<Journal>;
  update(id: string, changes: JournalChanges): Promise<Journal>;
  delete(id: string): Promise<void>;
}

export const JOURNAL_REPOSITORY = new InjectionToken<JournalRepository>('JOURNAL_REPOSITORY');
