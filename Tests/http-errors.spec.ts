import { HttpErrorResponse } from '@angular/common/http';
import { httpErrorMessage } from '../src/app/shared/http/http-error-message';

describe('HTTP messages', (): void => {
  it('uses safe messages for transport, credentials and throttling errors', (): void => {
    expect(httpErrorMessage(new HttpErrorResponse({ status: 0 }), 'fallback')).toContain(
      'conectar',
    );
    expect(httpErrorMessage(new HttpErrorResponse({ status: 401 }), 'fallback')).toContain(
      'contraseña',
    );
    expect(httpErrorMessage(new HttpErrorResponse({ status: 429 }), 'fallback')).toContain(
      'minuto',
    );
    expect(httpErrorMessage(new Error('private error'), 'fallback')).toBe('fallback');
    expect(
      httpErrorMessage(
        new HttpErrorResponse({ status: 500, error: { detail: 'private' } }),
        'fallback',
      ),
    ).toBe('fallback');
  });

  it('shows controlled quotation errors without accepting malformed contracts', (): void => {
    expect(
      httpErrorMessage(
        new HttpErrorResponse({ status: 422, error: { detail: 'El volumen supera el límite.' } }),
        'fallback',
      ),
    ).toContain('volumen');
    [null, 'text', {}, { detail: 12 }].forEach((body: unknown): void => {
      expect(
        httpErrorMessage(new HttpErrorResponse({ status: 422, error: body }), 'fallback'),
      ).toBe('fallback');
    });
  });
});
