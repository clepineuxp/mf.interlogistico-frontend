import { Directive, ElementRef, HostListener, InputSignal, inject, input } from '@angular/core';

export type InputFormat = 'letters' | 'digits' | 'alphanumeric' | 'address' | 'decimal';

const patterns: Readonly<Record<InputFormat, RegExp>> = {
  letters: /^[\p{L}\p{M} ]*$/u,
  digits: /^[0-9]*$/,
  alphanumeric: /^[a-zA-Z0-9]*$/,
  address: /^[\p{L}\p{M}0-9 #.,/º°-]*$/u,
  decimal: /^[0-9]*(?:[.,][0-9]{0,3})?$/,
};

@Directive({ selector: 'input[appInputFilter]' })
export class InputFilterDirective {
  public readonly format: InputSignal<InputFormat> = input.required<InputFormat>({
    alias: 'appInputFilter',
  });
  private readonly element: ElementRef<HTMLInputElement> = inject(ElementRef<HTMLInputElement>);

  @HostListener('keydown', ['$event'])
  public keydown(event: KeyboardEvent): void {
    if (
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.isComposing ||
      event.key.length !== 1
    ) {
      return;
    }
    if (!this.accepts(event.key)) {
      event.preventDefault();
    }
  }

  @HostListener('beforeinput', ['$event'])
  public beforeInput(event: InputEvent): void {
    if (!event.isComposing && event.data !== null && !this.accepts(event.data)) {
      event.preventDefault();
    }
  }

  @HostListener('paste', ['$event'])
  public paste(event: ClipboardEvent): void {
    const text: string | undefined = event.clipboardData?.getData('text');
    if (text !== undefined && !this.accepts(text)) {
      event.preventDefault();
    }
  }

  private accepts(text: string): boolean {
    const control: HTMLInputElement = this.element.nativeElement;
    const start: number = control.selectionStart ?? control.value.length;
    const end: number = control.selectionEnd ?? start;
    const candidate: string = control.value.slice(0, start) + text + control.value.slice(end);
    return patterns[this.format()].test(candidate);
  }
}
