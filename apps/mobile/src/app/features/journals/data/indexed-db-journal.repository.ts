import { Injectable, inject } from '@angular/core';
import type { Journal, JournalChanges } from '@aurea/domain';
import { LOCAL_DATABASE } from '../../../core/persistence/persistence.service';
import { JournalRepositoryError, type JournalRepository } from './journal.repository';

@Injectable()
export class IndexedDbJournalRepository implements JournalRepository {
  private readonly database = inject(LOCAL_DATABASE);

  async getAll(): Promise<Journal[]> {
    try {
      const rows = await this.database.journals.toArray();
      return rows.map((row) => this.assertRecord(row));
    } catch (cause) {
      throw this.mapError(cause);
    }
  }

  async getById(id: string): Promise<Journal | undefined> {
    try {
      const row = await this.database.journals.get(id);
      return row ? this.assertRecord(row) : undefined;
    } catch (cause) {
      throw this.mapError(cause);
    }
  }

  async create(journal: Journal): Promise<Journal> {
    this.assertRecord(journal);
    try {
      await this.database.transaction('rw', this.database.journals, () =>
        this.database.journals.add(journal),
      );
      return journal;
    } catch (cause) {
      if (cause instanceof Error && cause.name === 'ConstraintError') {
        throw new JournalRepositoryError('duplicate', 'A journal with this ID already exists.', {
          cause,
        });
      }
      throw this.mapError(cause);
    }
  }

  async update(id: string, changes: JournalChanges): Promise<Journal> {
    try {
      return await this.database.transaction('rw', this.database.journals, async () => {
        const current = await this.database.journals.get(id);
        if (!current) {
          throw new JournalRepositoryError('not-found', 'Journal not found.');
        }
        const next = this.assertRecord({
          ...current,
          ...changes,
          id,
          createdAt: current.createdAt,
        });
        await this.database.journals.put(next);
        return next;
      });
    } catch (cause) {
      throw this.mapError(cause);
    }
  }

  async delete(id: string): Promise<void> {
    try {
      await this.database.transaction('rw', this.database.journals, () =>
        this.database.journals.delete(id),
      );
    } catch (cause) {
      throw this.mapError(cause);
    }
  }

  private assertRecord(value: unknown): Journal {
    if (!value || typeof value !== 'object') {
      throw new JournalRepositoryError('validation', 'Stored journal has an invalid shape.');
    }
    const row = value as Partial<Journal>;
    if (
      typeof row.id !== 'string' ||
      typeof row.name !== 'string' ||
      typeof row.emoji !== 'string' ||
      typeof row.createdAt !== 'string' ||
      typeof row.updatedAt !== 'string'
    ) {
      throw new JournalRepositoryError('validation', 'Stored journal has an invalid shape.');
    }
    return row as Journal;
  }

  private mapError(cause: unknown): JournalRepositoryError {
    if (cause instanceof JournalRepositoryError) return cause;
    return new JournalRepositoryError('storage', 'Journal storage operation failed.', { cause });
  }
}
