import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'aurea-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './aurea-card.component.html',
  styleUrl: './aurea-card.component.scss',
})
export class AureaCardComponent {
  readonly title = input.required<string>();
  readonly subtitle = input<string>();
  readonly leftIcon = input<string>();
  readonly leftEmoji = input<string>();
  readonly rightIcon = input<string>();
}
