import { LoginResponse, UserResponse } from '../../src/app/features/login/domain/authentication';
import {
  QuoteParameters,
  QuoteParametersResponse,
  QuoteResponse,
} from '../../src/app/features/quotation/domain/quotation';
import { AccessSession } from '../../src/app/shared/auth/session';

export const testUser: UserResponse = {
  identificador: 'test-user',
  nombreUsuario: 'operador.prueba',
  rol: 'Operador',
};

export function loginResponse(): LoginResponse {
  return {
    tokenAcceso: 'test-access-token',
    tipoToken: 'Bearer',
    fechaExpiracionUtc: new Date(Date.now() + 60_000).toISOString(),
    usuario: testUser,
  };
}

export function accessSession(
  token: string = 'test-access-token',
  expiresAt: number = Date.now() + 60_000,
): AccessSession {
  return {
    accessToken: token,
    expiresAt,
    user: { id: testUser.identificador, username: testUser.nombreUsuario, role: testUser.rol },
  };
}

export const parametersResponse: QuoteParametersResponse = {
  tarifaBase: 45000,
  pesoBase: 5,
  valorKilogramoAdicional: 2000,
  valorDeclaradoMaximo: 1500000,
  volumenMaximo: 1.2,
  tasaIva: 0.19,
  factorVolumetrico: 6000,
  rangos: [
    { desdeExclusivo: 0, hastaIncluido: 100000, porcentaje: 0.01 },
    { desdeExclusivo: 100000, hastaIncluido: 500000, porcentaje: 0.015 },
    { desdeExclusivo: 500000, hastaIncluido: 750000, porcentaje: 0.025 },
    { desdeExclusivo: 750000, hastaIncluido: 1000000, porcentaje: 0.03 },
    { desdeExclusivo: 1000000, hastaIncluido: 1500000, porcentaje: 0.04 },
  ],
};

export const quoteParameters: QuoteParameters = {
  baseFare: 45000,
  baseWeight: 5,
  additionalKilogramFare: 2000,
  maximumDeclaredValue: 1500000,
  maximumVolume: 1.2,
  vatRate: 0.19,
  volumetricFactor: 6000,
  ranges: parametersResponse.rangos.map(
    (range: QuoteParametersResponse['rangos'][number]): QuoteParameters['ranges'][number] => ({
      from: range.desdeExclusivo,
      to: range.hastaIncluido,
      rate: range.porcentaje,
    }),
  ),
};

export const quoteResponse: QuoteResponse = {
  volumen: 0.024,
  valorBruto: 45000,
  porcentajeRecargo: 0.01,
  cargoValorDeclarado: 450,
  subtotal: 45450,
  porcentajeIva: 0.19,
  iva: 8635.5,
  total: 54085.5,
};
