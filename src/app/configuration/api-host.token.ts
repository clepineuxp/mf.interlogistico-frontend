import { InjectionToken } from '@angular/core';
import { environment } from './environment.generated';
import { normalizeApiHost } from './api-host';

export const API_HOST: InjectionToken<string> = new InjectionToken<string>('API_HOST', {
  providedIn: 'root',
  factory: (): string => normalizeApiHost(environment.apiHost),
});
