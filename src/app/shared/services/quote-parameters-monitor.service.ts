import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import {
  EMPTY,
  Observable,
  catchError,
  exhaustMap,
  filter,
  fromEvent,
  interval,
  map,
  merge,
  of,
  takeUntil,
} from 'rxjs';
import { QuoteParameters, QuoteParametersResponse, mapQuoteParameters } from '../domain/quotation';
import { ApiClient } from '../http/api-client.service';

export const QUOTE_REFRESH_INTERVAL_MS: number = 5000;

export interface QuoteParametersRefresh {
  readonly parameters: QuoteParameters | null;
  readonly error: unknown;
}

@Injectable({ providedIn: 'root' })
export class QuoteParametersMonitor {
  private readonly api: ApiClient = inject(ApiClient);
  private readonly document: Document = inject(DOCUMENT);

  public watch(
    enabled: () => boolean,
    cancelled: Observable<void>,
  ): Observable<QuoteParametersRefresh> {
    const window: Window | null = this.document.defaultView;
    const focused: Observable<Event> = window === null ? EMPTY : fromEvent(window, 'focus');
    return merge(
      interval(QUOTE_REFRESH_INTERVAL_MS),
      focused,
      fromEvent(this.document, 'visibilitychange').pipe(
        filter((): boolean => this.document.visibilityState === 'visible'),
      ),
    ).pipe(
      filter((): boolean => this.document.visibilityState !== 'hidden' && enabled()),
      exhaustMap((): Observable<QuoteParametersRefresh> =>
        this.api.get<QuoteParametersResponse>('/api/cotizaciones/parametros').pipe(
          map((response: QuoteParametersResponse): QuoteParametersRefresh => ({
            parameters: mapQuoteParameters(response),
            error: null,
          })),
          catchError((error: unknown): Observable<QuoteParametersRefresh> =>
            of({ parameters: null, error }),
          ),
          takeUntil(cancelled),
        ),
      ),
    );
  }
}
