import {
  DocumentContactResponse,
  ShipmentDocumentsResponse,
} from '../../src/app/features/documents/domain/shipment-documents';
import { quoteResponse } from './api.fixtures';

export function documentsResponse(guideNumber: number = 1000001): ShipmentDocumentsResponse {
  const sender: DocumentContactResponse = {
    tipoDocumento: 'CC',
    numeroDocumento: '1012345678',
    primerNombre: 'María',
    segundoNombre: 'Josefina',
    primerApellido: 'Muñoz',
    segundoApellido: 'Peña',
    codigoCiudad: '11001',
    ciudad: 'Bogotá D.C.',
    departamento: 'Bogotá D.C.',
    direccion: 'Calle 10 # 20-30',
    telefono: '3001234567',
  };
  return {
    remesa: {
      identificador: 'shipment-id',
      numeroGuia: guideNumber,
      fechaRegistroUtc: '2026-12-20T14:00:00Z',
      remitente: sender,
      destinatario: {
        ...sender,
        primerNombre: 'Andrea',
        segundoNombre: '',
        primerApellido: 'López',
        segundoApellido: '',
        numeroDocumento: '998877',
        codigoCiudad: '05001',
        ciudad: 'Medellín',
        departamento: 'Antioquia',
        direccion: 'Carrera 50 # 10-20',
        telefono: '3101234567',
      },
      paquete: {
        peso: 4,
        largo: 0.4,
        ancho: 0.3,
        alto: 0.2,
        volumen: 0.024,
        valorDeclarado: 80000,
      },
    },
    factura: {
      numeroGuia: guideNumber,
      fechaRegistroUtc: '2026-12-20T14:00:00Z',
      titular: sender,
      cobro: quoteResponse,
      pesoBase: 5,
      tarifaBase: 45000,
      valorKilogramoAdicional: 2000,
      kilosAdicionales: 0,
    },
  };
}
