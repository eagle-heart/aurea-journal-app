import { Component, ElementRef, HostListener, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AlertController, IonContent } from '@ionic/angular/standalone';
import { JournalService } from '../../application/journal.service';
import type { Journal } from '@aurea/domain';
import { AureaButtonComponent } from '../../../../shared/button/aurea-button.component';
import { AureaCardComponent } from '../../../../shared/card/aurea-card.component';

@Component({
  selector: 'app-journals-page',
  standalone: true,
  imports: [RouterLink, IonContent, AureaButtonComponent, AureaCardComponent],
  templateUrl: './journals-page.component.html',
  styleUrl: './journals-page.component.scss',
})
export class JournalsPage implements OnInit {
  readonly journals = inject(JournalService);
  private readonly alerts = inject(AlertController);
  private readonly host = inject(ElementRef<HTMLElement>);
  readonly openMenu = signal<string | null>(null);
  private menuTrigger?: HTMLButtonElement;

  ngOnInit(): void {
    void this.journals.load();
  }
  menuLabel(name: string): string {
    return $localize`:@@journalActions:Actions for ${name}:journalName:`;
  }
  toggleMenu(id: string, event: MouseEvent): void {
    const button = event.currentTarget;
    if (!(button instanceof HTMLButtonElement)) return;
    if (this.openMenu() === id) {
      this.closeMenu();
      return;
    }
    this.menuTrigger = button;
    this.openMenu.set(id);
    setTimeout(() =>
      (this.host.nativeElement as HTMLElement)
        .querySelector<HTMLElement>('[role="menu"] a')
        ?.focus(),
    );
  }
  closeMenu(restoreFocus = true): void {
    this.openMenu.set(null);
    if (restoreFocus) setTimeout(() => this.menuTrigger?.focus());
  }

  @HostListener('document:keydown', ['$event'])
  onMenuKeydown(event: KeyboardEvent): void {
    if (!this.openMenu()) return;
    const items = [
      ...(this.host.nativeElement as HTMLElement).querySelectorAll<HTMLElement>(
        '[role="menuitem"]',
      ),
    ];
    const index = items.indexOf(document.activeElement as HTMLElement);
    if (event.key === 'Escape') {
      event.preventDefault();
      this.closeMenu();
    } else if (event.key === 'Tab') {
      this.closeMenu(false);
    } else if (
      event.key === 'ArrowDown' ||
      event.key === 'ArrowUp' ||
      event.key === 'Home' ||
      event.key === 'End'
    ) {
      event.preventDefault();
      const next =
        event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? items.length - 1
            : (index + (event.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length;
      items[next]?.focus();
    }
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.openMenu()) return;
    const target = event.target;
    if (
      target instanceof Node &&
      !(this.host.nativeElement as HTMLElement).querySelector('[role="menu"]')?.contains(target) &&
      !this.menuTrigger?.contains(target)
    ) {
      this.closeMenu(false);
    }
  }

  async confirmDelete(journal: Journal): Promise<void> {
    this.closeMenu();
    const alert = await this.alerts.create({
      header: $localize`:@@deleteJournalTitle:Delete journal?`,
      message: $localize`:@@deleteJournalConfirmation:“${journal.name}:journalName:” will be permanently deleted. This cannot be undone.`,
      buttons: [
        {
          text: $localize`:@@deleteJournalConfirmAction:Yes, delete`,
          role: 'destructive',
          handler: () => {
            void this.delete(journal.id);
          },
        },
        { text: $localize`:@@cancel:Cancel`, role: 'cancel' },
      ],
    });
    await alert.present();
  }

  private async delete(id: string): Promise<void> {
    try {
      await this.journals.delete(id);
      setTimeout(() => {
        const host = this.host.nativeElement as HTMLElement;
        const target = this.journals.hasJournals()
          ? host.querySelector<HTMLElement>('.menu-trigger')
          : host.querySelector<HTMLElement>('.add-journal');
        target?.focus();
      });
    } catch {
      const alert = await this.alerts.create({
        header: $localize`:@@deleteFailedTitle:Could not delete journal`,
        message: $localize`:@@deleteFailedMessage:Your journal is still saved. Please retry.`,
        buttons: [$localize`:@@ok:OK`],
      });
      await alert.present();
    }
  }
}
