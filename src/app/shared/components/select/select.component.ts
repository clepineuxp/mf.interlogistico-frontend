import { Component } from '@angular/core';

@Component({
  selector: 'select[appSelect]',
  template: '<ng-content />',
  host: { class: 'ui-input' },
})
export class SelectComponent {}
