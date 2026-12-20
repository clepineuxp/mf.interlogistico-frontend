import { HttpErrorResponse } from '@angular/common/http';
import { httpErrorMessage } from '../../../shared/http/http-error-message';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiClient } from '../../../shared/http/api-client.service';
import {
  ShipmentDocuments,
  ShipmentDocumentsResponse,
  mapShipmentDocuments,
} from '../domain/shipment-documents';

@Injectable({ providedIn: 'root' })
export class ShipmentDocumentsService {
  private readonly api: ApiClient = inject(ApiClient);

  public getDocuments(guideNumber: number): Observable<ShipmentDocuments> {
    return this.api
      .get<ShipmentDocumentsResponse>('/api/envios/' + guideNumber + '/documentos')
      .pipe(map(mapShipmentDocuments));
  }
}

export function documentErrorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse && error.status === 404) {
    return 'No se encontró un envío con esta guía.';
  }
  if (error instanceof HttpErrorResponse && error.status === 409) {
    return 'Los documentos de este envío no están disponibles.';
  }
  return httpErrorMessage(error, 'No fue posible consultar el documento. Intenta nuevamente.');
}
