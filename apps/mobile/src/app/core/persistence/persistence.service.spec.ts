import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { TestBed } from '@angular/core/testing';
import { LocalDatabase } from './local-database';
import { LOCAL_DATABASE, PersistenceService } from './persistence.service';

describe('local persistence', () => {
  let database: LocalDatabase;
  let service: PersistenceService;

  beforeEach(() => {
    database = new LocalDatabase(`aurea-test-${crypto.randomUUID()}`);
    TestBed.configureTestingModule({
      providers: [{ provide: LOCAL_DATABASE, useValue: database }],
    });
    service = TestBed.inject(PersistenceService);
  });

  afterEach(async () => {
    database.close();
    await database.delete();
  });

  it('opens the versioned metadata table and initializes once', async () => {
    const initialization = service.initialize();
    expect(service.initialize()).toBe(initialization);
    await initialization;
    expect(service.status()).toBe('ready');
    expect(database.verno).toBe(2);
    expect(await database.metadata.count()).toBe(1);
  });

  it('preserves metadata across a new database owner, like a reload', async () => {
    await service.initialize();
    const original = await database.metadata.get('createdAt');
    database.close();
    const reopened = new LocalDatabase(database.name);
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [{ provide: LOCAL_DATABASE, useValue: reopened }],
    });
    try {
      await TestBed.inject(PersistenceService).initialize();
      expect(await reopened.metadata.get('createdAt')).toEqual(original);
    } finally {
      reopened.close();
    }
  });

  it('migrates a real version-1 database without changing any metadata', async () => {
    const name = `aurea-migration-${crypto.randomUUID()}`;
    const legacy = new Dexie(name);
    legacy.version(1).stores({ metadata: '&key' });
    await legacy.open();
    await legacy.table('metadata').bulkAdd([
      { key: 'createdAt', value: '2026-01-02T03:04:05.000Z' },
      { key: 'futureKey', value: 'preserve-me' },
    ]);
    legacy.close();
    const migrated = new LocalDatabase(name);
    try {
      await migrated.open();
      expect(migrated.verno).toBe(2);
      expect(await migrated.metadata.toArray()).toEqual([
        { key: 'createdAt', value: '2026-01-02T03:04:05.000Z' },
        { key: 'futureKey', value: 'preserve-me' },
      ]);
      expect(await migrated.journals.count()).toBe(0);
    } finally {
      migrated.close();
      await migrated.delete();
    }
  });

  it('reports opening failure without pretending storage is ready', async () => {
    spyOn(database, 'open').and.returnValue(
      Promise.reject(new Error('unavailable')) as ReturnType<LocalDatabase['open']>,
    );
    await expectAsync(service.initialize()).toBeRejectedWithError(
      /Local storage could not be initialized/,
    );
    expect(service.status()).toBe('failed');
    expect(database.isOpen()).toBeFalse();
  });

  it('reports metadata write failures too', async () => {
    spyOn(database.metadata, 'add').and.rejectWith(new Error('quota exceeded'));
    await expectAsync(service.initialize()).toBeRejectedWithError(
      /Local storage could not be initialized/,
    );
    expect(service.status()).toBe('failed');
    expect(database.isOpen()).toBeFalse();
  });
});
