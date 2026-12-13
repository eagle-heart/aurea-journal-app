import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type AureaButtonVariant = 'primary' | 'secondary' | 'tertiary';

@Component({
  selector: 'button[aurea-button], a[aurea-button]',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'aurea-body-m-bold',
    '[attr.data-variant]': 'variant()',
  },
  templateUrl: './aurea-button.component.html',
  styleUrl: './aurea-button.component.scss',
})
export class AureaButtonComponent {
  readonly variant = input<AureaButtonVariant>('primary');
  readonly icon = input<string>();
}
