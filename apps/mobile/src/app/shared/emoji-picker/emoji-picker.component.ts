import {
  CUSTOM_ELEMENTS_SCHEMA,
  Component,
  DestroyRef,
  ElementRef,
  EventEmitter,
  Input,
  NgZone,
  Output,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import { IonButton, IonContent, IonModal } from '@ionic/angular/standalone';
import 'emoji-picker-element';
import en from 'emoji-picker-element/i18n/en.js';
import es from 'emoji-picker-element/i18n/es.js';

type PickerElement = HTMLElement & {
  dataSource: string;
  locale: string;
  i18n: typeof en;
};

@Component({
  selector: 'app-emoji-picker',
  standalone: true,
  imports: [IonButton, IonContent, IonModal],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './emoji-picker.component.html',
  styleUrl: './emoji-picker.component.scss',
})
export class EmojiPickerComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly zone = inject(NgZone);
  @Input() value = '📓';
  @Input() locale: 'en' | 'es' = 'en';
  @Output() readonly valueChange = new EventEmitter<string>();
  @ViewChild('picker') private picker?: ElementRef<PickerElement>;
  readonly suggestions = ['📓', '🍽️', '✈️', '🤍', '📝', '🧹', '💻', '📖', '💡'];
  isOpen = false;
  readonly pickerFailed = signal(false);
  readonly pickerEnabled = signal(true);
  private pickerObserver?: MutationObserver;
  private observedPicker?: PickerElement;
  get pickerI18n(): typeof en {
    return this.locale === 'es' ? es : en;
  }

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.pickerObserver?.disconnect();
    });
  }

  open(): void {
    this.isOpen = true;
    setTimeout(() => this.configurePicker());
  }
  close(): void {
    this.isOpen = false;
  }
  select(emoji: string): void {
    this.value = emoji;
    this.valueChange.emit(emoji);
    this.close();
  }
  onEmojiClick(event: Event): void {
    const detail = (event as CustomEvent<{ unicode: string }>).detail;
    if (detail?.unicode) this.select(detail.unicode);
  }
  suggestionLabel(emoji: string): string {
    return $localize`:@@chooseEmoji:Choose ${emoji}:emoji:`;
  }
  retryPicker(): void {
    this.pickerFailed.set(false);
    this.pickerObserver?.disconnect();
    this.pickerEnabled.set(false);
    setTimeout(() => {
      this.pickerEnabled.set(true);
      setTimeout(() => this.configurePicker());
    });
  }

  configurePicker(): void {
    const picker =
      this.picker?.nativeElement ??
      document.querySelector<PickerElement>('emoji-picker') ??
      undefined;
    if (!picker) return;
    picker.classList.add('light');
    picker.i18n = this.pickerI18n;
    if (this.observedPicker === picker) return;
    this.observedPicker = picker;
    this.pickerObserver?.disconnect();
    this.pickerObserver = new MutationObserver(() => {
      const message = picker.shadowRoot?.querySelector('.message')?.textContent?.trim();
      this.zone.run(() => this.pickerFailed.set(message === this.pickerI18n.networkErrorMessage));
    });
    if (picker.shadowRoot) {
      this.pickerObserver.observe(picker.shadowRoot, {
        subtree: true,
        childList: true,
        characterData: true,
      });
      const message = picker.shadowRoot.querySelector('.message')?.textContent?.trim();
      this.pickerFailed.set(message === this.pickerI18n.networkErrorMessage);
    }
  }
}
