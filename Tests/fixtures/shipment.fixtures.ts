import {
  CityResponse,
  ShipmentDraft,
  ShipmentResponse,
} from '../../src/app/features/shipments/domain/shipment';

export const cityResponses: CityResponse[] = [
  { codigo: '11001', nombre: 'Bogotá D.C.', departamento: 'Bogotá D.C.' },
  { codigo: '05001', nombre: 'Medellín', departamento: 'Antioquia' },
];

export function shipmentDraft(): ShipmentDraft {
  return {
    sender: {
      documentType: 'CC',
      documentNumber: '1012345678',
      firstName: 'María',
      middleName: '',
      lastName: 'Muñoz',
      secondLastName: '',
      cityCode: '11001',
      address: 'Calle 10 # 20-30',
      phone: '3001234567',
    },
    recipient: {
      documentType: 'Pasaporte',
      documentNumber: 'AB12345',
      firstName: 'José',
      middleName: 'Ángel',
      lastName: 'Peña',
      secondLastName: 'Gómez',
      cityCode: '05001',
      address: 'Carrera 50 # 10-20',
      phone: '3101234567',
    },
    package: { weight: '4', length: '0,4', width: '0.3', height: '0.2', declaredValue: '80000' },
  };
}

export function shipmentResponse(guideNumber: number = 1000001): ShipmentResponse {
  return {
    identificador: 'shipment-id',
    fechaRegistroUtc: '2026-12-20T00:00:00Z',
    volumen: 0.024,
    numeroGuia: guideNumber,
    pesoBase: 5,
    tarifaBase: 45000,
    valorKilogramoAdicional: 2000,
    kilosAdicionales: 0,
    cobro: {
      volumen: 0.024,
      valorBruto: 45000,
      porcentajeRecargo: 0.01,
      cargoValorDeclarado: 450,
      subtotal: 45450,
      porcentajeIva: 0.19,
      iva: 8635.5,
      total: 54085.5,
    },
  };
}
