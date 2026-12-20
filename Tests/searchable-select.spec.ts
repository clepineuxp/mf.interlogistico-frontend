import { Component, WritableSignal, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  SearchableSelectComponent,
  SelectOption,
} from '../src/app/shared/components/searchable-select/searchable-select.component';

const options: readonly SelectOption[] = [
  { value: '11001', label: 'Bogotá D.C. · Bogotá D.C.' },
  { value: '05001', label: 'Medellín · Antioquia' },
  { value: '17001', label: 'Manizales · Caldas' },
];

@Component({
  imports: [ReactiveFormsModule, SearchableSelectComponent],
  template:
    '<label for="city">Ciudad</label><app-searchable-select controlId="city" [options]="options()" [formControl]="control" [error]="error()" (selected)="selections = selections + 1" />',
})
class SearchSelectHost {
  public readonly control: FormControl<string> = new FormControl('', { nonNullable: true });
  public readonly options: WritableSignal<readonly SelectOption[]> = signal(options);
  public readonly error: WritableSignal<string | null> = signal<string | null>(null);
  public selections: number = 0;
}

describe('Searchable city selector', (): void => {
  let fixture: ComponentFixture<SearchSelectHost>;
  let element: HTMLElement;
  let input: HTMLInputElement;
  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(SearchSelectHost);
    await fixture.whenStable();
    element = fixture.nativeElement as HTMLElement;
    input = element.querySelector('input')!;
  });

  it('filters names and departments without requiring accents and selects a catalog code', async (): Promise<void> => {
    await search('medellin');
    expect(element.querySelectorAll('[role="option"]')).toHaveLength(1);
    expect(element.querySelector('[role="option"]')?.textContent).toContain('Medellín');
    const button: HTMLButtonElement = element.querySelector('[role="option"] button')!;
    const mouse: MouseEvent = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    button.dispatchEvent(mouse);
    expect(mouse.defaultPrevented).toBe(true);
    button.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.control.value).toBe('05001');
    expect(input.value).toBe('Medellín · Antioquia');
    expect(fixture.componentInstance.selections).toBe(1);
    expect(input.getAttribute('aria-expanded')).toBe('false');
    expect(fixture.componentInstance.control.touched).toBe(true);
    await search('caldas');
    expect(fixture.componentInstance.control.value).toBe('');
    expect(element.querySelector('[role="option"]')?.textContent).toContain('Manizales');
  });

  it('never accepts arbitrary text as a city and exposes empty results and validation', async (): Promise<void> => {
    await search('ciudad inexistente');
    expect(element.textContent).toContain('No hay ciudades');
    await key('ArrowDown');
    expect(input.hasAttribute('aria-activedescendant')).toBe(false);
    await key('Enter');
    expect(fixture.componentInstance.control.value).toBe('');
    await key('Escape');
    expect(input.getAttribute('aria-expanded')).toBe('false');
    fixture.componentInstance.error.set('Selecciona una ciudad.');
    await fixture.whenStable();
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe('city-error');
    input.dispatchEvent(new FocusEvent('blur'));
    expect(fixture.componentInstance.control.touched).toBe(true);
  });

  it('supports keyboard selection and cancels list navigation without submitting the form', async (): Promise<void> => {
    input.dispatchEvent(new FocusEvent('focus'));
    await fixture.whenStable();
    expect(input.getAttribute('aria-expanded')).toBe('true');
    expect((await key('ArrowDown')).defaultPrevented).toBe(true);
    expect(input.getAttribute('aria-activedescendant')).toBe('city-option-0');
    await key('ArrowDown');
    await key('ArrowUp');
    expect(input.getAttribute('aria-activedescendant')).toBe('city-option-0');
    expect((await key('Enter')).defaultPrevented).toBe(true);
    expect(fixture.componentInstance.control.value).toBe('11001');
    expect((await key('Tab')).defaultPrevented).toBe(false);
    expect((await key('Enter')).defaultPrevented).toBe(false);
  });

  it('reflects model resets, asynchronous options and disabled state', async (): Promise<void> => {
    fixture.componentInstance.options.set([]);
    fixture.componentInstance.control.setValue('05001');
    await fixture.whenStable();
    expect(input.value).toBe('');
    fixture.componentInstance.options.set(options);
    await fixture.whenStable();
    expect(input.value).toContain('Medellín');
    fixture.componentInstance.control.disable();
    await fixture.whenStable();
    expect(input.disabled).toBe(true);
    expect((await key('ArrowDown')).defaultPrevented).toBe(false);
    fixture.componentInstance.control.enable();
    fixture.componentInstance.control.reset();
    await fixture.whenStable();
    expect(input.value).toBe('');
    const component: SearchableSelectComponent = fixture.debugElement.children[1]
      .componentInstance as SearchableSelectComponent;
    component.writeValue(null);
    await fixture.whenStable();
    expect(input.value).toBe('');
  });

  async function search(text: string): Promise<void> {
    input.value = text;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
  }

  async function key(value: string): Promise<KeyboardEvent> {
    const event: KeyboardEvent = new KeyboardEvent('keydown', {
      key: value,
      bubbles: true,
      cancelable: true,
    });
    input.dispatchEvent(event);
    await fixture.whenStable();
    return event;
  }
});
