import { Component } from '@angular/core';

@Component({
  selector: 'label[appLabel]',
  template: '<ng-content />',
  host: { class: 'ui-label' },
})
export class LabelComponent {}
