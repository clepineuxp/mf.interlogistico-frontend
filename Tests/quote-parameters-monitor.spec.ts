import { DOCUMENT } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  TestRequest,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Subject, Subscription } from 'rxjs';
import { API_HOST } from '../src/app/configuration/api-host.token';
import {
  QuoteParametersMonitor,
  QuoteParametersRefresh,
  QUOTE_REFRESH_INTERVAL_MS,
} from '../src/app/shared/services/quote-parameters-monitor.service';
import { parametersResponse, quoteParameters } from './fixtures/api.fixtures';

describe('Live quotation parameters', (): void => {
  let http: HttpTestingController;
  let monitor: QuoteParametersMonitor;
  let subscription: Subscription;
  let cancelled: Subject<void>;
  let updates: QuoteParametersRefresh[];
  let enabled: boolean;
  const host: string = 'https://localhost:7092';

  beforeEach((): void => {
    vi.useFakeTimers();
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_HOST, useValue: host },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    monitor = TestBed.inject(QuoteParametersMonitor);
    cancelled = new Subject<void>();
    updates = [];
    enabled = true;
    subscription = monitor
      .watch((): boolean => enabled, cancelled)
      .subscribe((update: QuoteParametersRefresh): void => {
        updates.push(update);
      });
  });
  afterEach((): void => {
    subscription.unsubscribe();
    http.verify();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('polls after the interval, maps all prices and cancels requests when unsubscribed', (): void => {
    vi.advanceTimersByTime(QUOTE_REFRESH_INTERVAL_MS - 1);
    http.expectNone(host + '/api/cotizaciones/parametros');
    vi.advanceTimersByTime(1);
    http.expectOne(host + '/api/cotizaciones/parametros').flush(parametersResponse);
    expect(updates[0]).toEqual({ parameters: quoteParameters, error: null });
    vi.advanceTimersByTime(QUOTE_REFRESH_INTERVAL_MS);
    const pending: TestRequest = http.expectOne(host + '/api/cotizaciones/parametros');
    subscription.unsubscribe();
    expect(pending.cancelled).toBe(true);
    vi.advanceTimersByTime(QUOTE_REFRESH_INTERVAL_MS * 2);
    http.expectNone(host + '/api/cotizaciones/parametros');
  });

  it('refreshes on focus or visible tab and pauses while hidden or disabled', (): void => {
    enabled = false;
    window.dispatchEvent(new Event('focus'));
    vi.advanceTimersByTime(QUOTE_REFRESH_INTERVAL_MS);
    http.expectNone(host + '/api/cotizaciones/parametros');
    enabled = true;
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new Event('focus'));
    vi.advanceTimersByTime(QUOTE_REFRESH_INTERVAL_MS);
    http.expectNone(host + '/api/cotizaciones/parametros');
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
    document.dispatchEvent(new Event('visibilitychange'));
    http.expectOne(host + '/api/cotizaciones/parametros').flush(parametersResponse);
    window.dispatchEvent(new Event('focus'));
    http.expectOne(host + '/api/cotizaciones/parametros').flush(parametersResponse);
    expect(updates).toHaveLength(2);
  });

  it('avoids overlap, cancels a refresh before a user operation and can refresh again', (): void => {
    window.dispatchEvent(new Event('focus'));
    const first: TestRequest = http.expectOne(host + '/api/cotizaciones/parametros');
    window.dispatchEvent(new Event('focus'));
    vi.advanceTimersByTime(QUOTE_REFRESH_INTERVAL_MS * 2);
    http.expectNone(host + '/api/cotizaciones/parametros');
    cancelled.next();
    expect(first.cancelled).toBe(true);
    expect(updates).toHaveLength(0);
    window.dispatchEvent(new Event('focus'));
    http.expectOne(host + '/api/cotizaciones/parametros').flush(parametersResponse);
    expect(updates).toHaveLength(1);
  });

  it('reports failures without terminating automatic recovery', (): void => {
    window.dispatchEvent(new Event('focus'));
    http
      .expectOne(host + '/api/cotizaciones/parametros')
      .flush({}, { status: 503, statusText: 'Unavailable' });
    expect(updates[0].parameters).toBeNull();
    expect(updates[0].error).toMatchObject({ status: 503 });
    vi.advanceTimersByTime(QUOTE_REFRESH_INTERVAL_MS);
    http
      .expectOne(host + '/api/cotizaciones/parametros')
      .flush({ ...parametersResponse, tarifaBase: 60000 });
    expect(updates[1].parameters?.baseFare).toBe(60000);
  });

  it('can monitor a document without a browser window', (): void => {
    subscription.unsubscribe();
    const detached: Document = document.implementation.createHTMLDocument();
    vi.spyOn(detached, 'visibilityState', 'get').mockReturnValue('visible');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_HOST, useValue: host },
        { provide: DOCUMENT, useValue: detached },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    monitor = TestBed.inject(QuoteParametersMonitor);
    subscription = monitor
      .watch((): boolean => true, cancelled)
      .subscribe((update: QuoteParametersRefresh): void => {
        updates.push(update);
      });
    detached.dispatchEvent(new Event('visibilitychange'));
    http.expectOne(host + '/api/cotizaciones/parametros').flush(parametersResponse);
    expect(updates[0].parameters).toEqual(quoteParameters);
  });
});
