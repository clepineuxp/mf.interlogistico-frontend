import { Component, WritableSignal, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  InputFilterDirective,
  InputFormat,
} from '../src/app/shared/components/input/input-filter.directive';

@Component({
  imports: [InputFilterDirective],
  template: '<input [appInputFilter]="format()" />',
})
class InputFilterHost {
  public readonly format: WritableSignal<InputFormat> = signal<InputFormat>('digits');
}

describe('Native input filtering', (): void => {
  let fixture: ComponentFixture<InputFilterHost>;
  let control: HTMLInputElement;
  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(InputFilterHost);
    await fixture.whenStable();
    control = (fixture.nativeElement as HTMLElement).querySelector('input')!;
  });

  const formats: readonly { format: InputFormat; valid: string; invalid: string }[] = [
    { format: 'letters', valid: 'María Peña', invalid: 'Ana2' },
    { format: 'digits', valid: '3001234567', invalid: '300 123' },
    { format: 'alphanumeric', valid: 'AB12345', invalid: 'AB-123' },
    { format: 'address', valid: 'Calle 10 # 20-30', invalid: '<script>' },
    { format: 'decimal', valid: '1,234', invalid: '1.2345' },
  ];
  it.each(formats)(
    'filters paste for $format',
    async (test: { format: InputFormat; valid: string; invalid: string }): Promise<void> => {
      fixture.componentInstance.format.set(test.format);
      await fixture.whenStable();
      const valid: Event = paste(test.valid);
      control.dispatchEvent(valid);
      expect(valid.defaultPrevented).toBe(false);
      const invalid: Event = paste(test.invalid);
      control.dispatchEvent(invalid);
      expect(invalid.defaultPrevented).toBe(true);
    },
  );

  it('handles keyboard, selection replacement and decimal precision', async (): Promise<void> => {
    control.value = '123';
    control.setSelectionRange(1, 2);
    expect(key('9').defaultPrevented).toBe(false);
    expect(key('e').defaultPrevented).toBe(true);
    fixture.componentInstance.format.set('decimal');
    await fixture.whenStable();
    control.value = '1.234';
    control.setSelectionRange(5, 5);
    expect(key('5').defaultPrevented).toBe(true);
    expect(key('.').defaultPrevented).toBe(true);
    control.setSelectionRange(2, 5);
    expect(key('5').defaultPrevented).toBe(false);
  });

  it('preserves navigation, shortcuts, composition and deletion', (): void => {
    [
      { key: 'ArrowLeft' },
      { key: 'v', ctrlKey: true },
      { key: 'v', metaKey: true },
      { key: 'v', altKey: true },
      { key: 'ñ', isComposing: true },
    ].forEach((options: KeyboardEventInit): void => {
      const event: KeyboardEvent = new KeyboardEvent('keydown', { ...options, cancelable: true });
      control.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    });
    [
      new InputEvent('beforeinput', { data: null, cancelable: true }),
      new InputEvent('beforeinput', { data: '字', isComposing: true, cancelable: true }),
    ].forEach((event: InputEvent): void => {
      control.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    });
    const event: Event = new Event('paste', { cancelable: true });
    control.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });

  it('filters beforeinput and supports controls without a selection API', (): void => {
    const invalid: InputEvent = new InputEvent('beforeinput', { data: 'abc', cancelable: true });
    control.dispatchEvent(invalid);
    expect(invalid.defaultPrevented).toBe(true);
    const valid: InputEvent = new InputEvent('beforeinput', { data: '123', cancelable: true });
    control.dispatchEvent(valid);
    expect(valid.defaultPrevented).toBe(false);
    control.type = 'email';
    control.value = '12';
    expect(key('3').defaultPrevented).toBe(false);
  });

  function key(value: string): KeyboardEvent {
    const event: KeyboardEvent = new KeyboardEvent('keydown', { key: value, cancelable: true });
    control.dispatchEvent(event);
    return event;
  }

  function paste(value: string): Event {
    const event: Event = new Event('paste', { cancelable: true });
    Object.defineProperty(event, 'clipboardData', { value: { getData: (): string => value } });
    return event;
  }
});
