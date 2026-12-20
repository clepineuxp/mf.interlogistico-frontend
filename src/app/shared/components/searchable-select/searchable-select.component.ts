import {
  Component,
  InputSignal,
  Signal,
  WritableSignal,
  computed,
  forwardRef,
  input,
  output,
  OutputEmitterRef,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { InputComponent } from '../input/input.component';

export interface SelectOption {
  readonly value: string;
  readonly label: string;
}

function normalizeSearch(value: string): string {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('es').trim();
}

@Component({
  selector: 'app-searchable-select',
  imports: [InputComponent],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef((): typeof SearchableSelectComponent => SearchableSelectComponent),
      multi: true,
    },
  ],
  templateUrl: './searchable-select.component.html',
  styleUrl: './searchable-select.component.scss',
})
export class SearchableSelectComponent implements ControlValueAccessor {
  public readonly controlId: InputSignal<string> = input.required<string>();
  public readonly options: InputSignal<readonly SelectOption[]> =
    input.required<readonly SelectOption[]>();
  public readonly error: InputSignal<string | null> = input<string | null>(null);
  public readonly selected: OutputEmitterRef<void> = output<void>();
  public readonly opened: WritableSignal<boolean> = signal(false);
  public readonly disabled: WritableSignal<boolean> = signal(false);
  public readonly activeIndex: WritableSignal<number> = signal(-1);
  public readonly selectedValue: WritableSignal<string> = signal('');
  private readonly query: WritableSignal<string | null> = signal<string | null>(null);
  private onChange: (value: string) => void = (): void => {};
  private onTouched: () => void = (): void => {};
  public readonly filteredOptions: Signal<readonly SelectOption[]> = computed(
    (): readonly SelectOption[] => {
      const query: string = normalizeSearch(this.query() ?? '');
      return this.options().filter((option: SelectOption): boolean =>
        normalizeSearch(option.label).includes(query),
      );
    },
  );
  public readonly displayValue: Signal<string> = computed(
    (): string =>
      this.query() ??
      this.options().find((option: SelectOption): boolean => option.value === this.selectedValue())
        ?.label ??
      '',
  );
  public readonly activeOptionId: Signal<string | null> = computed((): string | null =>
    this.opened() && this.activeIndex() >= 0
      ? this.controlId() + '-option-' + this.activeIndex()
      : null,
  );

  public writeValue(value: string | null): void {
    this.selectedValue.set(value ?? '');
    this.query.set(null);
  }

  public registerOnChange(callback: (value: string) => void): void {
    this.onChange = callback;
  }
  public registerOnTouched(callback: () => void): void {
    this.onTouched = callback;
  }
  public setDisabledState(disabled: boolean): void {
    this.disabled.set(disabled);
  }

  public search(event: Event): void {
    const value: string = (event.target as HTMLInputElement).value;
    this.selectedValue.set('');
    this.onChange('');
    this.query.set(value);
    this.activeIndex.set(-1);
    this.opened.set(true);
  }

  public choose(option: SelectOption): void {
    this.selectedValue.set(option.value);
    this.query.set(null);
    this.onChange(option.value);
    this.onTouched();
    this.opened.set(false);
    this.activeIndex.set(-1);
    this.selected.emit();
  }

  public blur(): void {
    this.onTouched();
    this.opened.set(false);
    this.activeIndex.set(-1);
  }

  public keydown(event: KeyboardEvent): void {
    if (this.disabled()) {
      return;
    }
    const count: number = this.filteredOptions().length;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      this.opened.set(true);
      this.activeIndex.set(
        count === 0
          ? -1
          : event.key === 'ArrowDown'
            ? Math.min(this.activeIndex() + 1, count - 1)
            : Math.max(this.activeIndex() - 1, 0),
      );
    } else if (event.key === 'Enter' && this.opened()) {
      event.preventDefault();
      const option: SelectOption | undefined = this.filteredOptions()[this.activeIndex()];
      if (option !== undefined) {
        this.choose(option);
      }
    } else if (event.key === 'Escape') {
      event.preventDefault();
      this.blur();
    }
  }
}
