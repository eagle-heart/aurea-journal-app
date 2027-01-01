import { TestBed } from '@angular/core/testing';
import { AureaSpinnerComponent } from './aurea-spinner.component';

describe('AureaSpinnerComponent', () => {
  it('exposes an accessible status label and hides decorative petals', () => {
    const fixture = TestBed.createComponent(AureaSpinnerComponent);
    fixture.componentRef.setInput('label', 'Saving…');
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.getAttribute('role')).toBe('status');
    expect(element.querySelector('.visually-hidden')?.textContent).toBe('Saving…');
    expect(element.querySelector('.orbit')?.getAttribute('aria-hidden')).toBe('true');
    expect(element.querySelectorAll('.petal').length).toBe(4);

    fixture.componentRef.setInput('label', 'Loading…');
    fixture.detectChanges();
    expect(element.querySelector('.visually-hidden')?.textContent).toBe('Loading…');
  });
});
