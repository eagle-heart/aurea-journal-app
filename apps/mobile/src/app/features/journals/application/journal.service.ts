import { computed, inject, Injectable, signal } from '@angular/core';
import {
  normalizeJournalName,
  validateJournalInput,
  type Journal,
  type JournalInput,
} from '@aurea/domain';
import { JOURNAL_REPOSITORY, type JournalRepository } from '../data/journal.repository';

@Injectable({ providedIn: 'root' })
export class JournalService {
  private readonly repository = inject<JournalRepository>(JOURNAL_REPOSITORY);
  private readonly records = signal<Journal[]>([]);
  private readonly loadState = signal<'loading' | 'loaded' | 'error'>('loading');
  private readonly errorState = signal<string | null>(null);
  private generation = 0;

  readonly journals = this.records.asReadonly();
  readonly status = this.loadState.asReadonly();
  readonly error = this.errorState.asReadonly();
  readonly hasJournals = computed(() => this.records().length > 0);

  async load(): Promise<void> {
    const request = ++this.generation;
    if (this.loadState() !== 'loaded') this.loadState.set('loading');
    try {
      const journals = this.sort(await this.repository.getAll());
      if (request === this.generation) {
        this.records.set(journals);
        this.loadState.set('loaded');
        this.errorState.set(null);
      }
    } catch {
      if (request === this.generation) {
        this.loadState.set('error');
        this.errorState.set('Could not load journals. Check local storage and retry.');
      }
    }
  }

  async getById(id: string): Promise<Journal | undefined> {
    const fromState = this.records().find((journal) => journal.id === id);
    return fromState ?? this.repository.getById(id);
  }

  async create(input: JournalInput): Promise<Journal> {
    this.assertValid(input);
    const now = new Date().toISOString();
    const journal: Journal = {
      id: crypto.randomUUID(),
      name: normalizeJournalName(input.name),
      emoji: input.emoji,
      createdAt: now,
      updatedAt: now,
    };
    const saved = await this.repository.create(journal);
    ++this.generation;
    this.records.update((journals) => this.sort([...journals, saved]));
    this.loadState.set('loaded');
    return saved;
  }

  async update(id: string, input: JournalInput): Promise<Journal> {
    this.assertValid(input);
    const current = await this.repository.getById(id);
    if (!current) throw new Error('Journal not found.');
    const name = normalizeJournalName(input.name);
    if (name === current.name && input.emoji === current.emoji) return current;
    const saved = await this.repository.update(id, {
      name,
      emoji: input.emoji,
      updatedAt: new Date().toISOString(),
    });
    ++this.generation;
    this.records.update((journals) =>
      this.sort(
        journals.some((journal) => journal.id === id)
          ? journals.map((journal) => (journal.id === id ? saved : journal))
          : [...journals, saved],
      ),
    );
    return saved;
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
    ++this.generation;
    this.records.update((journals) => journals.filter((journal) => journal.id !== id));
  }

  private assertValid(input: JournalInput): void {
    const errors = validateJournalInput(input);
    if (Object.keys(errors).length)
      throw new Error(`Invalid journal: ${Object.keys(errors).join(', ')}`);
  }

  private sort(journals: Journal[]): Journal[] {
    return [...journals].sort(
      (a, b) => b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id),
    );
  }
}
