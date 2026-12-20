import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map } from 'rxjs';
import { ApiClient } from '../../../shared/http/api-client.service';
import { parseDecimal } from '../../../shared/domain/package';
import {
  QuoteParametersResponse,
  mapQuoteParameters,
  mapQuoteResult,
} from '../../../shared/domain/quotation';
import {
  City,
  CityResponse,
  ContactDraft,
  ContactRequest,
  RegisteredShipment,
  ShipmentCatalog,
  ShipmentDraft,
  ShipmentRequest,
  ShipmentResponse,
} from '../domain/shipment';

@Injectable({ providedIn: 'root' })
export class ShipmentService {
  private readonly api: ApiClient = inject(ApiClient);

  public getCatalog(): Observable<ShipmentCatalog> {
    return forkJoin({
      cities: this.api.get<CityResponse[]>('/api/ciudades'),
      limits: this.api.get<QuoteParametersResponse>('/api/cotizaciones/parametros'),
    }).pipe(
      map(
        (response: {
          cities: CityResponse[];
          limits: QuoteParametersResponse;
        }): ShipmentCatalog => ({
          cities: response.cities.map((city: CityResponse): City => ({
            code: city.codigo,
            name: city.nombre,
            department: city.departamento,
          })),
          parameters: mapQuoteParameters(response.limits),
        }),
      ),
    );
  }

  public register(draft: ShipmentDraft): Observable<RegisteredShipment> {
    const request: ShipmentRequest = {
      remitente: this.mapContact(draft.sender),
      destinatario: this.mapContact(draft.recipient),
      paquete: {
        peso: parseDecimal(draft.package.weight),
        largo: parseDecimal(draft.package.length),
        ancho: parseDecimal(draft.package.width),
        alto: parseDecimal(draft.package.height),
        valorDeclarado: parseDecimal(draft.package.declaredValue),
      },
    };
    return this.api.post<ShipmentRequest, ShipmentResponse>('/api/envios', request).pipe(
      map((response: ShipmentResponse): RegisteredShipment => ({
        id: response.identificador,
        registeredAt: response.fechaRegistroUtc,
        volume: response.volumen,
        guideNumber: response.numeroGuia,
        quote: mapQuoteResult(response.cobro),
        billing: {
          baseWeight: response.pesoBase,
          baseFare: response.tarifaBase,
          additionalKilogramFare: response.valorKilogramoAdicional,
          additionalWeight: response.kilosAdicionales,
        },
      })),
    );
  }

  private mapContact(contact: ContactDraft): ContactRequest {
    return {
      tipoDocumento: contact.documentType,
      numeroDocumento: contact.documentNumber,
      primerNombre: contact.firstName,
      segundoNombre: contact.middleName,
      primerApellido: contact.lastName,
      segundoApellido: contact.secondLastName,
      codigoCiudad: contact.cityCode,
      direccion: contact.address,
      telefono: contact.phone,
    };
  }
}
