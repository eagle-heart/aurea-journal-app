import {
  Component,
  DestroyRef,
  ElementRef,
  LOCALE_ID,
  OnInit,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { IonContent, IonInput, IonLabel } from '@ionic/angular/standalone';
import { AureaButtonComponent } from '../../../../shared/button/aurea-button.component';
import { AureaInputDirective } from '../../../../shared/input/aurea-input.directive';
import { AureaSpinnerComponent } from '../../../../shared/spinner/aurea-spinner.component';
import { JournalService } from '../../application/journal.service';
import { EmojiPickerComponent } from '../../../../shared/emoji-picker/emoji-picker.component';
import { validateJournalName, JOURNAL_NAME_MAX_CODE_POINTS } from '@aurea/domain';

@Component({
  selector: 'app-journal-editor-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    AureaButtonComponent,
    AureaInputDirective,
    AureaSpinnerComponent,
    IonContent,
    IonInput,
    IonLabel,
    EmojiPickerComponent,
  ],
  templateUrl: './journal-editor.component.html',
  styleUrl: './journal-editor.component.scss',
})
export class JournalEditorPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly journals = inject(JournalService);
  private readonly destroyRef = inject(DestroyRef);
  readonly form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.maxLength(200),
        (control) =>
          validateJournalName(control.value)
            ? { journalName: validateJournalName(control.value) }
            : null,
      ],
    }),
    emoji: new FormControl('📓', { nonNullable: true, validators: [Validators.required] }),
  });
  readonly loading = signal(false);
  readonly missing = signal(false);
  readonly loadFailure = signal(false);
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  readonly saveStatus = signal<'saved' | 'saving' | 'dirty' | 'notSaved'>('saved');
  readonly locale: 'en' | 'es';
  readonly isEdit: boolean;
  private journalId?: string;
  private baseline = { name: '', emoji: '📓' };
  private timer?: ReturnType<typeof setTimeout>;
  private activeSave?: Promise<void>;
  private revision = 0;
  private committedRevision = 0;
  private navigationPromptActive = false;
  @ViewChild('pendingDialog', { static: true })
  private pendingDialog!: ElementRef<HTMLDialogElement>;
  private resolveNavigation?: (allow: boolean) => void;
  private readonly beforeUnload = (event: BeforeUnloadEvent): void => {
    if (this.revision !== this.committedRevision) {
      event.preventDefault();
      event.returnValue = '';
    }
  };

  constructor() {
    this.isEdit = this.route.snapshot.paramMap.has('journalId');
    this.locale = inject(LOCALE_ID).startsWith('es') ? 'es' : 'en';
    if (this.isEdit) {
      this.form.valueChanges.subscribe(() => this.scheduleSave());
      window.addEventListener('beforeunload', this.beforeUnload);
    }
    this.destroyRef.onDestroy(() => {
      clearTimeout(this.timer);
      window.removeEventListener('beforeunload', this.beforeUnload);
      this.resolveNavigation?.(false);
    });
  }

  get nameInvalid(): boolean {
    return this.form.controls.name.touched && this.form.controls.name.invalid;
  }
  get nameError(): string {
    const error = this.form.controls.name.errors?.['journalName'];
    if (error === 'tooLong')
      return $localize`:@@nameTooLong:Use ${JOURNAL_NAME_MAX_CODE_POINTS}:max: characters or fewer.`;
    if (error === 'singleLine' || error === 'controlCharacter')
      return $localize`:@@nameSingleLine:Enter a single line of text.`;
    return $localize`:@@nameRequired:Enter a journal name.`;
  }

  async ngOnInit(): Promise<void> {
    if (!this.isEdit) return;
    this.journalId = this.route.snapshot.paramMap.get('journalId') ?? undefined;
    if (!this.journalId) {
      this.missing.set(true);
      return;
    }
    await this.loadJournal();
  }

  async loadJournal(): Promise<void> {
    if (!this.journalId) return;
    this.loading.set(true);
    this.missing.set(false);
    this.loadFailure.set(false);
    let journal;
    try {
      journal = await this.journals.getById(this.journalId);
    } catch {
      this.loading.set(false);
      this.loadFailure.set(true);
      return;
    }
    this.loading.set(false);
    if (!journal) {
      this.missing.set(true);
      return;
    }
    this.baseline = { name: journal.name, emoji: journal.emoji };
    this.form.setValue(this.baseline, { emitEvent: false });
  }

  setEmoji(emoji: string): void {
    this.form.controls.emoji.setValue(emoji);
  }

  async create(): Promise<void> {
    if (this.isEdit) return;
    this.form.markAllAsTouched();
    if (this.form.invalid || this.busy()) return;
    this.busy.set(true);
    this.error.set(null);
    try {
      await this.journals.create(this.form.getRawValue());
      if (!this.destroyRef.destroyed) await this.router.navigateByUrl('/journals');
    } catch {
      this.error.set(
        $localize`:@@createJournalFailed:Could not create this journal. Your input is preserved; retry when ready.`,
      );
    } finally {
      this.busy.set(false);
    }
  }

  private scheduleSave(): void {
    this.revision++;
    this.saveStatus.set('dirty');
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.enqueueSave(), 500);
  }

  retrySave(): void {
    clearTimeout(this.timer);
    this.enqueueSave();
  }

  async canLeave(): Promise<boolean> {
    clearTimeout(this.timer);
    if (this.revision === this.committedRevision) return true;
    if (this.form.valid) this.enqueueSave();
    await this.activeSave;
    if (this.revision === this.committedRevision && this.saveStatus() === 'saved') return true;
    if (this.navigationPromptActive) return false;
    this.navigationPromptActive = true;
    try {
      return await new Promise<boolean>((resolve) => {
        this.resolveNavigation = resolve;
        this.pendingDialog.nativeElement.showModal();
      });
    } finally {
      this.navigationPromptActive = false;
    }
  }

  resolvePendingNavigation(discard: boolean): void {
    const dialog = this.pendingDialog.nativeElement;
    if (dialog.open) dialog.close();
    const resolve = this.resolveNavigation;
    this.resolveNavigation = undefined;
    resolve?.(discard);
  }

  cancelPendingNavigation(event: Event): void {
    event.preventDefault();
    this.resolvePendingNavigation(false);
  }

  private enqueueSave(): void {
    if (this.activeSave || this.destroyRef.destroyed) return;
    this.activeSave = Promise.resolve()
      .then(() => this.saveLatestDraft())
      .finally(() => {
        this.activeSave = undefined;
      });
  }

  private async saveLatestDraft(): Promise<void> {
    while (!this.destroyRef.destroyed) {
      clearTimeout(this.timer);
      if (!this.journalId || this.form.invalid) {
        this.saveStatus.set('notSaved');
        return;
      }
      // The form is the latest pending draft; never queue intermediate snapshots.
      const snapshot = this.form.getRawValue();
      const revision = this.revision;
      this.saveStatus.set('saving');
      try {
        const unchanged =
          snapshot.name.trim() === this.baseline.name && snapshot.emoji === this.baseline.emoji;
        const saved = unchanged
          ? this.baseline
          : await this.journals.update(this.journalId, snapshot);
        if (this.destroyRef.destroyed) return;
        this.baseline = { name: saved.name, emoji: saved.emoji };
        this.committedRevision = revision;
        if (this.committedRevision === this.revision) {
          this.error.set(null);
          this.saveStatus.set('saved');
          return;
        }
      } catch {
        clearTimeout(this.timer);
        this.error.set(
          $localize`:@@saveJournalFailed:Could not save your changes. Your draft is preserved.`,
        );
        this.saveStatus.set('notSaved');
        return;
      }
    }
  }
}
