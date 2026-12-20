import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiClient } from '../../../shared/http/api-client.service';
import {
  QuoteInput,
  QuoteParameters,
  QuoteParametersResponse,
  QuoteResponse,
  QuoteResult,
  mapQuoteParameters,
  mapQuoteResult,
} from '../domain/quotation';

@Injectable({ providedIn: 'root' })
export class QuotationService {
  private readonly api: ApiClient = inject(ApiClient);

  public getParameters(): Observable<QuoteParameters> {
    return this.api
      .get<QuoteParametersResponse>('/api/cotizaciones/parametros')
      .pipe(map(mapQuoteParameters));
  }

  public quote(input: QuoteInput): Observable<QuoteResult> {
    return this.api
      .post<
        { peso: number; largo: number; ancho: number; alto: number; valorDeclarado: number },
        QuoteResponse
      >('/api/cotizaciones', {
        peso: input.weight,
        largo: input.length,
        ancho: input.width,
        alto: input.height,
        valorDeclarado: input.declaredValue,
      })
      .pipe(map(mapQuoteResult));
  }
}
