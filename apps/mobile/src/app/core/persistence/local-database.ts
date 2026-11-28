import Dexie, { type Table } from 'dexie';

export interface Metadata {
  key: string;
  value: string;
}

export class LocalDatabase extends Dexie {
  metadata!: Table<Metadata, string>;

  constructor(name = 'aurea-journal') {
    super(name);
    this.version(1).stores({ metadata: '&key' });
  }
}
