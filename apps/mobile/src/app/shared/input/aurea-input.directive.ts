import { Directive } from '@angular/core';

@Directive({
  selector: 'ion-input[aurea-input]',
  standalone: true,
  host: {
    class: 'aurea-input aurea-body-m',
  },
})
export class AureaInputDirective {}
