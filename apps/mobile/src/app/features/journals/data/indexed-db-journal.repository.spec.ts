import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import type { Journal } from '@aurea/domain';
import { LocalDatabase } from '../../../core/persistence/local-database';
import { LOCAL_DATABASE } from '../../../core/persistence/persistence.service';
import { IndexedDbJournalRepository } from './indexed-db-journal.repository';

describe('IndexedDbJournalRepository', () => {
  let database: LocalDatabase;
  let repository: IndexedDbJournalRepository;

  beforeEach(async () => {
    database = new LocalDatabase(`aurea-journal-repository-${crypto.randomUUID()}`);
    await database.open();
    TestBed.configureTestingModule({
      providers: [IndexedDbJournalRepository, { provide: LOCAL_DATABASE, useValue: database }],
    });
    repository = TestBed.inject(IndexedDbJournalRepository);
  });

  afterEach(async () => {
    database.close();
    await database.delete();
    TestBed.resetTestingModule();
  });

  it('commits CRUD operations and preserves immutable fields', async () => {
    const journal: Journal = {
      id: 'journal-1',
      name: 'Reading',
      emoji: '📓',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
    expect(await repository.create(journal)).toEqual(journal);
    expect(await repository.getById(journal.id)).toEqual(journal);
    const updated = await repository.update(journal.id, {
      name: ' Reading  ',
      emoji: '👩🏽‍💻',
      updatedAt: '2026-01-02T00:00:00.000Z',
    });
    expect(updated).toEqual({
      ...journal,
      name: ' Reading  ',
      emoji: '👩🏽‍💻',
      updatedAt: '2026-01-02T00:00:00.000Z',
    });
    expect(await repository.getAll()).toEqual([updated]);
    await repository.delete(journal.id);
    await repository.delete(journal.id);
    expect(await repository.getById(journal.id)).toBeUndefined();
  });

  it('rejects duplicate IDs and does not create missing records on update', async () => {
    const journal: Journal = {
      id: 'journal-1',
      name: 'Reading',
      emoji: '📓',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
    await repository.create(journal);
    await expectAsync(repository.create(journal)).toBeRejectedWithError(/already exists/);
    await expectAsync(
      repository.update('missing', {
        name: 'Missing',
        emoji: '📓',
        updatedAt: '2026-01-02T00:00:00.000Z',
      }),
    ).toBeRejectedWithError(/not found/i);
    expect(await repository.getAll()).toEqual([journal]);
  });
});
