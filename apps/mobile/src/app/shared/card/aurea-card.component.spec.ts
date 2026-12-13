import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AureaCardComponent } from './aurea-card.component';

@Component({
  imports: [AureaCardComponent],
  template: `
    <aurea-card title="Reading notes" leftEmoji="📖">
      <button aurea-card-action type="button" aria-label="Journal actions" (click)="clicks++">
        <span class="material-symbols-outlined" aria-hidden="true">more_vert</span>
      </button>
    </aurea-card>
  `,
})
class TestHost {
  clicks = 0;
}

describe('AureaCardComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [AureaCardComponent, TestHost] });
  });

  function setup() {
    const fixture = TestBed.createComponent(AureaCardComponent);
    fixture.componentRef.setInput('title', 'Training');
    fixture.detectChanges();
    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  it('renders the title without reserving space for absent optional content', () => {
    const { element } = setup();
    expect(element.querySelector('.title')?.textContent).toBe('Training');
    expect(element.querySelector('.subtitle')).toBeNull();
    expect(element.querySelector('.leading-icon')).toBeNull();
    expect(element.querySelector('.trailing-icon')).toBeNull();
    expect(element.hasAttribute('tabindex')).toBeFalse();
  });

  it('renders and updates the subtitle and title as plain text', () => {
    const { fixture, element } = setup();
    fixture.componentRef.setInput('subtitle', 'Track your progress');
    fixture.componentRef.setInput('title', '<b>New title</b>');
    fixture.detectChanges();
    expect(element.querySelector('.subtitle')?.textContent).toBe('Track your progress');
    expect(element.querySelector('.title')?.textContent).toBe('<b>New title</b>');
    expect(element.querySelector('b')).toBeNull();
    fixture.componentRef.setInput('subtitle', '');
    fixture.detectChanges();
    expect(element.querySelector('.subtitle')).toBeNull();
  });

  it('renders optional decorative Material Symbols on both sides', () => {
    const { fixture, element } = setup();
    fixture.componentRef.setInput('leftIcon', 'fitness_center');
    fixture.componentRef.setInput('rightIcon', 'chevron_forward');
    fixture.detectChanges();
    expect(element.querySelector('.leading-icon .material-symbols-outlined')?.textContent).toBe(
      'fitness_center',
    );
    expect(element.querySelector('.leading-icon')?.getAttribute('aria-hidden')).toBe('true');
    expect(element.querySelector('.trailing-icon')?.textContent?.trim()).toBe('chevron_forward');
    expect(element.querySelector('.trailing-icon')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('prefers an emoji over the left icon and handles removing optional icons', () => {
    const { fixture, element } = setup();
    fixture.componentRef.setInput('leftEmoji', '📖');
    fixture.componentRef.setInput('leftIcon', 'fitness_center');
    fixture.componentRef.setInput('rightIcon', 'chevron_forward');
    fixture.detectChanges();
    expect(element.querySelector('.leading-icon')?.textContent?.trim()).toBe('📖');
    expect(element.querySelector('.leading-icon')?.classList.contains('leading-emoji')).toBeTrue();
    expect(element.querySelector('.leading-icon .material-symbols-outlined')).toBeNull();
    fixture.componentRef.setInput('leftEmoji', undefined);
    fixture.detectChanges();
    expect(element.querySelector('.leading-icon')?.classList.contains('leading-emoji')).toBeFalse();
    expect(element.querySelector('.leading-icon .material-symbols-outlined')?.textContent).toBe(
      'fitness_center',
    );
    fixture.componentRef.setInput('leftIcon', undefined);
    fixture.componentRef.setInput('rightIcon', undefined);
    fixture.detectChanges();
    expect(element.querySelector('.leading-icon')).toBeNull();
    expect(element.querySelector('.trailing-icon')).toBeNull();
  });

  it('preserves projected native action buttons and their click handlers', () => {
    const fixture = TestBed.createComponent(TestHost);
    fixture.detectChanges();
    const button = (fixture.nativeElement as HTMLElement).querySelector('button')!;
    expect(button.getAttribute('aria-label')).toBe('Journal actions');
    expect(button.type).toBe('button');
    button.click();
    expect(fixture.componentInstance.clicks).toBe(1);
  });
});
