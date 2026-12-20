import {
  Component,
  InputSignal,
  InputSignalWithTransform,
  booleanAttribute,
  input,
} from '@angular/core';

@Component({
  selector: 'button[appButton]',
  template: '<ng-content />',
  host: {
    class: 'ui-button',
    '[type]': 'type()',
    '[disabled]': 'disabled()',
    '[class.ui-button--secondary]': "variant() === 'secondary'",
    '[class.ui-button--inverted]': "variant() === 'inverted'",
  },
})
export class ButtonComponent {
  public readonly type: InputSignal<'button' | 'submit' | 'reset'> = input<
    'button' | 'submit' | 'reset'
  >('button');
  public readonly variant: InputSignal<'primary' | 'secondary' | 'inverted'> = input<
    'primary' | 'secondary' | 'inverted'
  >('primary');
  public readonly disabled: InputSignalWithTransform<boolean, unknown> = input(false, {
    transform: booleanAttribute,
  });
}
