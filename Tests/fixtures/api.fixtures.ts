import { LoginResponse, UserResponse } from '../../src/app/features/login/domain/authentication';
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
