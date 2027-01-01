import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'aurea-bottom-menu',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './aurea-bottom-menu.component.html',
  styleUrl: './aurea-bottom-menu.component.scss',
})
export class AureaBottomMenuComponent {}
