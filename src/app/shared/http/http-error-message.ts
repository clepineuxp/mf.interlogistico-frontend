import { HttpErrorResponse } from '@angular/common/http';

export function httpErrorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof HttpErrorResponse)) {
    return fallback;
  }
  if (error.status === 0) {
    return 'No pudimos conectar con el sistema. Intenta nuevamente en un momento.';
  }
  if (error.status === 429) {
    return 'Se alcanzó el límite de intentos. Espera un minuto y vuelve a intentar.';
  }
  if (error.status === 401) {
    return 'El usuario o la contraseña no son correctos.';
  }
  const body: unknown = error.error;
  if (
    error.status === 422 &&
    typeof body === 'object' &&
    body !== null &&
    'detail' in body &&
    typeof body.detail === 'string'
  ) {
    return body.detail;
  }
  return fallback;
}
