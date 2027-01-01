import { TestBed } from '@angular/core/testing';
import type { Journal } from '@aurea/domain';
import { JOURNAL_REPOSITORY, type JournalRepository } from '../data/journal.repository';
import { JournalService } from './journal.service';

describe('JournalService', () => {
  let records: Journal[];
  let repository: jasmine.SpyObj<JournalRepository>;
  let service: JournalService;

  beforeEach(() => {
    records = [];
    repository = jasmine.createSpyObj<JournalRepository>('JournalRepository', [
      'getAll',
      'getById',
      'create',
      'update',
      'delete',
    ]);
    repository.getAll.and.callFake(async () => [...records]);
    repository.getById.and.callFake(async (id) => records.find((journal) => journal.id === id));
    repository.create.and.callFake(async (journal) => {
      records.push(journal);
      return journal;
    });
    repository.update.and.callFake(async (id, changes) => {
      const current = records.find((journal) => journal.id === id)!;
      const updated = { ...current, ...changes };
      records = records.map((journal) => (journal.id === id ? updated : journal));
      return updated;
    });
    repository.delete.and.callFake(async (id) => {
      records = records.filter((journal) => journal.id !== id);
    });
    TestBed.configureTestingModule({
      providers: [{ provide: JOURNAL_REPOSITORY, useValue: repository }],
    });
    service = TestBed.inject(JournalService);
  });

  afterEach(() => TestBed.resetTestingModule());

  it('publishes only persisted creates and trims names', async () => {
    const id = crypto.randomUUID();
    spyOn(crypto, 'randomUUID').and.returnValue(id);
    const saved = await service.create({ name: '  My journal  ', emoji: '👩🏽‍💻' });
    expect(saved.id).toBe(id);
    expect(saved.name).toBe('My journal');
    expect(saved.emoji).toBe('👩🏽‍💻');
    expect(service.journals()).toEqual([saved]);
  });

  it('does not persist invalid names and preserves updatedAt for no-op edits', async () => {
    await expectAsync(service.create({ name: '  ', emoji: '📓' })).toBeRejectedWithError(
      /Invalid journal/,
    );
    expect(repository.create).not.toHaveBeenCalled();
    const journal: Journal = {
      id: 'one',
      name: 'Reading',
      emoji: '📓',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
    records = [journal];
    expect(await service.update('one', { name: ' Reading ', emoji: '📓' })).toEqual(journal);
    expect(repository.update).not.toHaveBeenCalled();
  });

  it('ignores a stale initial load after a newer create commits', async () => {
    let finishLoad!: (value: Journal[]) => void;
    repository.getAll.and.returnValue(
      new Promise((resolve) => {
        finishLoad = resolve;
      }),
    );
    const loading = service.load();
    const created = await service.create({ name: 'Fresh', emoji: '📓' });
    finishLoad([]);
    await loading;
    expect(service.journals()).toEqual([created]);
  });
});
