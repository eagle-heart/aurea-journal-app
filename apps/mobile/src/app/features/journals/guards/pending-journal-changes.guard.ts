import { CanDeactivateFn } from '@angular/router';
import { JournalEditorPage } from '../pages/journal-editor/journal-editor.component';

export const pendingJournalChangesGuard: CanDeactivateFn<JournalEditorPage> = (component) =>
  component.canLeave();
