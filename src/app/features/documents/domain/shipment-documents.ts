import {
  BillingDetails,
  QuoteResponse,
  QuoteResult,
  mapQuoteResult,
} from '../../../shared/domain/quotation';

export type DocumentKind = 'waybill' | 'invoice';

export interface DocumentPreviewRequest {
  readonly guideNumber: number;
  readonly kind: DocumentKind;
}

export interface DocumentContact {
  readonly documentType: string;
  readonly documentNumber: string;
  readonly firstName: string;
  readonly middleName: string;
  readonly lastName: string;
  readonly secondLastName: string;
  readonly cityCode: string;
  readonly city: string;
  readonly department: string;
  readonly address: string;
  readonly phone: string;
}

export interface DocumentContactResponse {
  readonly tipoDocumento: string;
  readonly numeroDocumento: string;
  readonly primerNombre: string;
  readonly segundoNombre: string;
  readonly primerApellido: string;
  readonly segundoApellido: string;
  readonly codigoCiudad: string;
  readonly ciudad: string;
  readonly departamento: string;
  readonly direccion: string;
  readonly telefono: string;
}

export interface DocumentPackage {
  readonly weight: number;
  readonly length: number;
  readonly width: number;
  readonly height: number;
  readonly volume: number;
  readonly declaredValue: number;
}

export interface WaybillDocument {
  readonly id: string;
  readonly guideNumber: number;
  readonly registeredAt: string;
  readonly sender: DocumentContact;
  readonly recipient: DocumentContact;
  readonly package: DocumentPackage;
}

export interface InvoiceDocument {
  readonly guideNumber: number;
  readonly registeredAt: string;
  readonly holder: DocumentContact;
  readonly quote: QuoteResult;
  readonly billing: BillingDetails;
}

export interface ShipmentDocuments {
  readonly waybill: WaybillDocument;
  readonly invoice: InvoiceDocument | null;
}

export interface ShipmentDocumentsResponse {
  readonly remesa: {
    readonly identificador: string;
    readonly numeroGuia: number;
    readonly fechaRegistroUtc: string;
    readonly remitente: DocumentContactResponse;
    readonly destinatario: DocumentContactResponse;
    readonly paquete: {
      readonly peso: number;
      readonly largo: number;
      readonly ancho: number;
      readonly alto: number;
      readonly volumen: number;
      readonly valorDeclarado: number;
    };
  };
  readonly factura: {
    readonly numeroGuia: number;
    readonly fechaRegistroUtc: string;
    readonly titular: DocumentContactResponse;
    readonly cobro: QuoteResponse;
    readonly pesoBase: number;
    readonly tarifaBase: number;
    readonly valorKilogramoAdicional: number;
    readonly kilosAdicionales: number;
  } | null;
}

export function parseGuideNumber(value: string | null): number | null {
  if (value === null || !/^[1-9][0-9]*$/.test(value)) {
    return null;
  }
  const guideNumber: number = Number(value);
  return Number.isSafeInteger(guideNumber) && guideNumber >= 1000001 ? guideNumber : null;
}

export function contactFullName(contact: DocumentContact): string {
  return [contact.firstName, contact.middleName, contact.lastName, contact.secondLastName]
    .filter((part: string): boolean => part !== '')
    .join(' ');
}

export function mapShipmentDocuments(response: ShipmentDocumentsResponse): ShipmentDocuments {
  return {
    waybill: {
      id: response.remesa.identificador,
      guideNumber: response.remesa.numeroGuia,
      registeredAt: response.remesa.fechaRegistroUtc,
      sender: mapContact(response.remesa.remitente),
      recipient: mapContact(response.remesa.destinatario),
      package: {
        weight: response.remesa.paquete.peso,
        length: response.remesa.paquete.largo,
        width: response.remesa.paquete.ancho,
        height: response.remesa.paquete.alto,
        volume: response.remesa.paquete.volumen,
        declaredValue: response.remesa.paquete.valorDeclarado,
      },
    },
    invoice:
      response.factura === null
        ? null
        : {
            guideNumber: response.factura.numeroGuia,
            registeredAt: response.factura.fechaRegistroUtc,
            holder: mapContact(response.factura.titular),
            quote: mapQuoteResult(response.factura.cobro),
            billing: {
              baseWeight: response.factura.pesoBase,
              baseFare: response.factura.tarifaBase,
              additionalKilogramFare: response.factura.valorKilogramoAdicional,
              additionalWeight: response.factura.kilosAdicionales,
            },
          },
  };
}

function mapContact(response: DocumentContactResponse): DocumentContact {
  return {
    documentType: response.tipoDocumento,
    documentNumber: response.numeroDocumento,
    firstName: response.primerNombre,
    middleName: response.segundoNombre,
    lastName: response.primerApellido,
    secondLastName: response.segundoApellido,
    cityCode: response.codigoCiudad,
    city: response.ciudad,
    department: response.departamento,
    address: response.direccion,
    phone: response.telefono,
  };
}
