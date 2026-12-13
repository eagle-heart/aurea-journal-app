import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { IonInput, provideIonicAngular } from '@ionic/angular/standalone';
import { AureaInputDirective } from './aurea-input.directive';

@Component({
  imports: [IonInput, ReactiveFormsModule, AureaInputDirective],
  template: `
    <ion-input aurea-input class="page-input" [formControl]="name" placeholder="Name" />
    <ion-input />
  `,
})
class TestHost {
  readonly name = new FormControl('My journal', { nonNullable: true });
}

describe('AureaInputDirective', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHost],
      providers: [provideIonicAngular()],
    }).compileComponents();
  });

  it('adds the shared class only to opted-in inputs and preserves existing classes', () => {
    const fixture = TestBed.createComponent(TestHost);
    fixture.detectChanges();
    const inputs = (fixture.nativeElement as HTMLElement).querySelectorAll('ion-input');

    expect(inputs[0].classList.contains('aurea-input')).toBeTrue();
    expect(inputs[0].classList.contains('page-input')).toBeTrue();
    expect(inputs[0].getAttribute('placeholder')).toBe('Name');
    expect(inputs[1].classList.contains('aurea-input')).toBeFalse();
  });

  it('preserves reactive form value binding and input events', async () => {
    const fixture = TestBed.createComponent(TestHost);
    fixture.detectChanges();
    await fixture.whenStable();
    const input = (fixture.nativeElement as HTMLElement).querySelector('ion-input')!;

    expect(input.value).toBe('My journal');
    fixture.componentInstance.name.setValue('Updated journal');
    fixture.detectChanges();
    expect(input.value).toBe('Updated journal');

    input.value = 'Typed journal';
    input.dispatchEvent(new CustomEvent('ionInput', { detail: { value: 'Typed journal' } }));
    expect(fixture.componentInstance.name.value).toBe('Typed journal');
  });
});
