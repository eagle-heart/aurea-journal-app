import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'aurea-spinner',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './aurea-spinner.component.html',
  styleUrl: './aurea-spinner.component.scss',
  host: { role: 'status' },
})
export class AureaSpinnerComponent {
  readonly label = input.required<string>();
}
