import {
  BillingDetails,
  QuoteParameters,
  QuoteResponse,
  QuoteResult,
} from '../../../shared/domain/quotation';

export interface City {
  readonly code: string;
  readonly name: string;
  readonly department: string;
}

export interface CityResponse {
  readonly codigo: string;
  readonly nombre: string;
  readonly departamento: string;
}

export interface ShipmentCatalog {
  readonly cities: readonly City[];
  readonly parameters: QuoteParameters;
}

export interface ContactDraft {
  readonly documentType: string;
  readonly documentNumber: string;
  readonly firstName: string;
  readonly middleName: string;
  readonly lastName: string;
  readonly secondLastName: string;
  readonly cityCode: string;
  readonly address: string;
  readonly phone: string;
}

export interface PackageDraft {
  readonly weight: string;
  readonly length: string;
  readonly width: string;
  readonly height: string;
  readonly declaredValue: string;
}

export interface ShipmentDraft {
  readonly sender: ContactDraft;
  readonly recipient: ContactDraft;
  readonly package: PackageDraft;
}

export interface ContactRequest {
  readonly tipoDocumento: string;
  readonly numeroDocumento: string;
  readonly primerNombre: string;
  readonly segundoNombre: string;
  readonly primerApellido: string;
  readonly segundoApellido: string;
  readonly codigoCiudad: string;
  readonly direccion: string;
  readonly telefono: string;
}

export interface ShipmentRequest {
  readonly remitente: ContactRequest;
  readonly destinatario: ContactRequest;
  readonly paquete: {
    readonly peso: number;
    readonly largo: number;
    readonly ancho: number;
    readonly alto: number;
    readonly valorDeclarado: number;
  };
}

export interface ShipmentResponse {
  readonly identificador: string;
  readonly fechaRegistroUtc: string;
  readonly volumen: number;
  readonly numeroGuia: number;
  readonly cobro: QuoteResponse;
  readonly pesoBase: number;
  readonly tarifaBase: number;
  readonly valorKilogramoAdicional: number;
  readonly kilosAdicionales: number;
}

export interface RegisteredShipment {
  readonly id: string;
  readonly registeredAt: string;
  readonly volume: number;
  readonly guideNumber: number;
  readonly quote: QuoteResult;
  readonly billing: BillingDetails;
}
