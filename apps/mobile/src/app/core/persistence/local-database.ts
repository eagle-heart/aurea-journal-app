import Dexie, { type Table } from 'dexie';
import type { Journal } from '@aurea/domain';

export interface Metadata {
  key: string;
  value: string;
}

export class LocalDatabase extends Dexie {
  metadata!: Table<Metadata, string>;
  journals!: Table<Journal, string>;

  constructor(name = 'aurea-journal') {
    super(name);
    this.version(1).stores({ metadata: '&key' });
    this.version(2).stores({ metadata: '&key', journals: '&id, createdAt' });
  }
}
