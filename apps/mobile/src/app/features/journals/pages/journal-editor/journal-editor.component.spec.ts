import { fakeAsync, flushMicrotasks, TestBed, tick } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import type { Journal } from '@aurea/domain';
import { JournalService } from '../../application/journal.service';
import { JournalEditorPage } from './journal-editor.component';

describe('JournalEditorPage', () => {
  const journal: Journal = {
    id: 'one',
    name: 'Original',
    emoji: '📓',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
  let journals: jasmine.SpyObj<JournalService>;
  let router: jasmine.SpyObj<Router>;

  beforeEach(() => {
    journals = jasmine.createSpyObj<JournalService>('JournalService', [
      'getById',
      'update',
      'create',
    ]);
    journals.getById.and.resolveTo(journal);
    router = jasmine.createSpyObj<Router>('Router', ['navigateByUrl']);
    TestBed.configureTestingModule({
      imports: [JournalEditorPage],
      providers: [
        { provide: JournalService, useValue: journals },
        { provide: Router, useValue: router },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ journalId: journal.id }) } },
        },
      ],
    }).overrideComponent(JournalEditorPage, { set: { template: '', imports: [] } });
  });

  it('keeps a reversal unsaved until pending writes and the reversal commit', fakeAsync(() => {
    const listeners = spyOn(window, 'addEventListener').and.callThrough();
    const completions: Array<(saved: Journal) => void> = [];
    journals.update.and.callFake(
      () => new Promise<Journal>((resolve) => completions.push(resolve)),
    );
    const fixture = TestBed.createComponent(JournalEditorPage);
    const editor = fixture.componentInstance;
    void editor.ngOnInit();
    flushMicrotasks();

    editor.form.controls.name.setValue('Changed');
    tick(500);
    flushMicrotasks();
    editor.form.controls.name.setValue('Original');
    tick(500);
    flushMicrotasks();
    expect(editor.saveStatus()).not.toBe('saved');
    const beforeUnload = listeners.calls
      .allArgs()
      .find(([type]) => type === 'beforeunload')![1] as EventListener;
    const unload = new Event('beforeunload', { cancelable: true });
    beforeUnload(unload);
    expect(unload.defaultPrevented).toBeTrue();

    let allowed = false;
    void editor.canLeave().then((result) => (allowed = result));
    flushMicrotasks();
    expect(allowed).toBeFalse();
    completions[0]({ ...journal, name: 'Changed' });
    flushMicrotasks();
    expect(allowed).toBeFalse();
    expect(journals.update.calls.mostRecent().args).toEqual([
      journal.id,
      { name: 'Original', emoji: journal.emoji },
    ]);
    completions[1](journal);
    flushMicrotasks();
    expect(allowed).toBeTrue();
    expect(editor.saveStatus()).toBe('saved');
    const savedUnload = new Event('beforeunload', { cancelable: true });
    beforeUnload(savedUnload);
    expect(savedUnload.defaultPrevented).toBeFalse();
    fixture.destroy();
  }));

  it('skips unchanged normalized content after the queue settles', fakeAsync(() => {
    const fixture = TestBed.createComponent(JournalEditorPage);
    const editor = fixture.componentInstance;
    void editor.ngOnInit();
    flushMicrotasks();
    editor.form.controls.name.setValue(' Original ');
    tick(500);
    flushMicrotasks();
    expect(journals.update).not.toHaveBeenCalled();
    expect(editor.saveStatus()).toBe('saved');
    fixture.destroy();
  }));

  it('coalesces multiple debounced drafts while a write is pending', fakeAsync(() => {
    const completions: Array<(saved: Journal) => void> = [];
    journals.update.and.callFake(
      () => new Promise<Journal>((resolve) => completions.push(resolve)),
    );
    const fixture = TestBed.createComponent(JournalEditorPage);
    const editor = fixture.componentInstance;
    void editor.ngOnInit();
    flushMicrotasks();

    for (const name of ['First', 'Intermediate', 'Latest']) {
      editor.form.controls.name.setValue(name);
      tick(500);
      flushMicrotasks();
    }
    expect(journals.update.calls.count()).toBe(1);

    completions[0]({ ...journal, name: 'First' });
    flushMicrotasks();
    expect(journals.update.calls.count()).toBe(2);
    expect(journals.update.calls.mostRecent().args).toEqual([
      journal.id,
      { name: 'Latest', emoji: journal.emoji },
    ]);
    expect(editor.saveStatus()).not.toBe('saved');

    completions[1]({ ...journal, name: 'Latest' });
    flushMicrotasks();
    tick(1000);
    expect(journals.update.calls.count()).toBe(2);
    expect(editor.saveStatus()).toBe('saved');
    fixture.destroy();
  }));

  it('does not retry a failed pending draft until explicit retry', fakeAsync(() => {
    let completeFirst!: (saved: Journal) => void;
    journals.update.and.callFake((_id, draft) =>
      draft.name === 'First'
        ? new Promise<Journal>((resolve) => (completeFirst = resolve))
        : Promise.reject(new Error('Storage unavailable')),
    );
    const fixture = TestBed.createComponent(JournalEditorPage);
    const editor = fixture.componentInstance;
    void editor.ngOnInit();
    flushMicrotasks();

    editor.form.controls.name.setValue('First');
    tick(500);
    flushMicrotasks();
    editor.form.controls.name.setValue('Latest');
    tick(500);
    flushMicrotasks();
    completeFirst({ ...journal, name: 'First' });
    flushMicrotasks();
    tick(5000);
    expect(journals.update.calls.count()).toBe(2);
    expect(editor.saveStatus()).toBe('notSaved');
    expect(editor.form.controls.name.value).toBe('Latest');

    journals.update.and.resolveTo({ ...journal, name: 'Latest' });
    editor.retrySave();
    flushMicrotasks();
    expect(journals.update.calls.count()).toBe(3);
    expect(editor.saveStatus()).toBe('saved');
    fixture.destroy();
  }));

  it('cancels the newer draft timer on failure and resumes after further editing', fakeAsync(() => {
    let failSave!: (reason: Error) => void;
    journals.update.and.returnValue(
      new Promise<Journal>((_resolve, reject) => (failSave = reject)),
    );
    const fixture = TestBed.createComponent(JournalEditorPage);
    const editor = fixture.componentInstance;
    void editor.ngOnInit();
    flushMicrotasks();

    editor.form.controls.name.setValue('First');
    tick(500);
    flushMicrotasks();
    editor.form.controls.name.setValue('Pending');
    tick(100);
    failSave(new Error('Storage unavailable'));
    flushMicrotasks();
    tick(1000);
    expect(journals.update.calls.count()).toBe(1);
    expect(editor.saveStatus()).toBe('notSaved');

    journals.update.and.resolveTo({ ...journal, name: 'After failure' });
    editor.form.controls.name.setValue('After failure');
    tick(500);
    flushMicrotasks();
    expect(journals.update.calls.count()).toBe(2);
    expect(editor.saveStatus()).toBe('saved');
    fixture.destroy();
  }));

  it('does not persist an obsolete draft when the latest draft is invalid', fakeAsync(() => {
    let completeFirst!: (saved: Journal) => void;
    journals.update.and.returnValue(new Promise<Journal>((resolve) => (completeFirst = resolve)));
    const fixture = TestBed.createComponent(JournalEditorPage);
    const editor = fixture.componentInstance;
    void editor.ngOnInit();
    flushMicrotasks();

    for (const name of ['First', 'Intermediate', '']) {
      editor.form.controls.name.setValue(name);
      tick(500);
      flushMicrotasks();
    }
    completeFirst({ ...journal, name: 'First' });
    flushMicrotasks();
    expect(journals.update.calls.count()).toBe(1);
    expect(editor.form.controls.name.value).toBe('');
    expect(editor.saveStatus()).toBe('notSaved');
    fixture.destroy();
  }));

  it('clears the failure after a successful autosave retry', fakeAsync(() => {
    journals.update.and.rejectWith(new Error('Storage unavailable'));
    const fixture = TestBed.createComponent(JournalEditorPage);
    const editor = fixture.componentInstance;
    void editor.ngOnInit();
    flushMicrotasks();

    editor.form.controls.name.setValue('Changed');
    tick(500);
    flushMicrotasks();
    expect(editor.saveStatus()).toBe('notSaved');
    expect(editor.error()).not.toBeNull();
    expect(editor.form.controls.name.value).toBe('Changed');

    journals.update.and.resolveTo({ ...journal, name: 'Changed' });
    editor.retrySave();
    flushMicrotasks();
    expect(journals.update.calls.count()).toBe(2);
    expect(editor.saveStatus()).toBe('saved');
    expect(editor.error()).toBeNull();
    fixture.destroy();
  }));

  it('clears the failure when the draft returns to the persisted content', fakeAsync(() => {
    journals.update.and.rejectWith(new Error('Storage unavailable'));
    const fixture = TestBed.createComponent(JournalEditorPage);
    const editor = fixture.componentInstance;
    void editor.ngOnInit();
    flushMicrotasks();

    editor.form.controls.name.setValue('Changed');
    tick(500);
    flushMicrotasks();
    expect(editor.error()).not.toBeNull();

    editor.form.controls.name.setValue(journal.name);
    tick(500);
    flushMicrotasks();
    expect(journals.update.calls.count()).toBe(1);
    expect(editor.saveStatus()).toBe('saved');
    expect(editor.error()).toBeNull();
    fixture.destroy();
  }));

  it('does not create or navigate when an edit form submits', fakeAsync(() => {
    const fixture = TestBed.createComponent(JournalEditorPage);
    void fixture.componentInstance.ngOnInit();
    flushMicrotasks();
    void fixture.componentInstance.create();
    flushMicrotasks();
    expect(journals.create).not.toHaveBeenCalled();
    expect(router.navigateByUrl).not.toHaveBeenCalled();
    fixture.destroy();
  }));

  it('navigates only after creation commits while the editor is still active', fakeAsync(() => {
    TestBed.overrideProvider(ActivatedRoute, {
      useValue: { snapshot: { paramMap: convertToParamMap({}) } },
    });
    let completeCreate!: (saved: Journal) => void;
    journals.create.and.returnValue(new Promise<Journal>((resolve) => (completeCreate = resolve)));
    const fixture = TestBed.createComponent(JournalEditorPage);
    const editor = fixture.componentInstance;
    editor.form.controls.name.setValue('Created');

    void editor.create();
    expect(editor.busy()).toBeTrue();
    expect(router.navigateByUrl).not.toHaveBeenCalled();
    completeCreate({ ...journal, name: 'Created' });
    flushMicrotasks();
    expect(router.navigateByUrl).toHaveBeenCalledOnceWith('/journals');
    expect(editor.busy()).toBeFalse();
    fixture.destroy();
  }));

  it('does not redirect after leaving the editor during creation', fakeAsync(() => {
    TestBed.overrideProvider(ActivatedRoute, {
      useValue: { snapshot: { paramMap: convertToParamMap({}) } },
    });
    let completeCreate!: (saved: Journal) => void;
    journals.create.and.returnValue(new Promise<Journal>((resolve) => (completeCreate = resolve)));
    const fixture = TestBed.createComponent(JournalEditorPage);
    const editor = fixture.componentInstance;
    editor.form.controls.name.setValue('Created');

    void editor.create();
    fixture.destroy();
    completeCreate({ ...journal, name: 'Created' });
    flushMicrotasks();
    expect(journals.create).toHaveBeenCalledOnceWith({ name: 'Created', emoji: '📓' });
    expect(router.navigateByUrl).not.toHaveBeenCalled();
  }));
});
