import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterLink } from '@angular/router';
import { AureaButtonComponent, AureaButtonVariant } from './aurea-button.component';

@Component({
  imports: [AureaButtonComponent, RouterLink],
  template: `
    <form (submit)="submit($event)">
      <button
        aurea-button
        type="submit"
        [variant]="variant()"
        [icon]="icon()"
        [disabled]="disabled()"
        (click)="clicks++"
      >
        Create journal
      </button>
      <button aurea-button type="button" (click)="clicks++">Cancel</button>
    </form>
    <a aurea-button routerLink="/journals" variant="secondary" icon="edit">Open journals</a>
  `,
})
class TestHost {
  readonly variant = signal<AureaButtonVariant>('primary');
  readonly icon = signal<string | undefined>(undefined);
  readonly disabled = signal(false);
  clicks = 0;
  submissions = 0;

  submit(event: Event): void {
    event.preventDefault();
    this.submissions++;
  }
}

describe('AureaButtonComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [TestHost],
      providers: [provideRouter([{ path: 'journals', component: TestHost }])],
    });
  });

  function setup() {
    const fixture = TestBed.createComponent(TestHost);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const button = element.querySelector('button')!;
    return { fixture, element, button, host: fixture.componentInstance };
  }

  it('projects its label and renders all three variants', () => {
    const { fixture, host, button } = setup();
    expect(button.textContent?.trim()).toBe('Create journal');
    expect(button.dataset['variant']).toBe('primary');
    for (const variant of ['secondary', 'tertiary'] as const) {
      host.variant.set(variant);
      fixture.detectChanges();
      expect(button.dataset['variant']).toBe(variant);
    }
  });

  it('optionally renders a decorative leading icon', () => {
    const { fixture, host, button } = setup();
    expect(button.querySelector('span')).toBeNull();
    host.icon.set('edit');
    fixture.detectChanges();
    const icon = button.querySelector('.material-symbols-outlined')!;
    expect(icon.textContent?.trim()).toBe('edit');
    expect(icon.getAttribute('aria-hidden')).toBe('true');
    host.icon.set(undefined);
    fixture.detectChanges();
    expect(button.querySelector('span')).toBeNull();
  });

  it('preserves native submit and non-submit behavior', () => {
    const { host, element, button } = setup();
    button.click();
    expect(host.clicks).toBe(1);
    expect(host.submissions).toBe(1);
    element.querySelectorAll('button')[1].click();
    expect(host.clicks).toBe(2);
    expect(host.submissions).toBe(1);
  });

  it('prevents clicks and submission while disabled', () => {
    const { fixture, host, button } = setup();
    host.disabled.set(true);
    fixture.detectChanges();
    expect(button.disabled).toBeTrue();
    button.click();
    expect(host.clicks).toBe(0);
    expect(host.submissions).toBe(0);
  });

  it('preserves native links and router navigation', async () => {
    const { fixture, element } = setup();
    const link = element.querySelector('a')!;
    expect(link.getAttribute('href')).toBe('/journals');
    link.click();
    await fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/journals');
  });
});
