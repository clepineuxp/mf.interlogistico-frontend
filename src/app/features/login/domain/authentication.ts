export interface LoginCredentials {
  readonly username: string;
  readonly password: string;
}

export interface UserResponse {
  readonly identificador: string;
  readonly nombreUsuario: string;
  readonly rol: string;
}

export interface LoginResponse {
  readonly tokenAcceso: string;
  readonly tipoToken: string;
  readonly fechaExpiracionUtc: string;
  readonly usuario: UserResponse;
}

export function safeReturnUrl(value: string | null): string {
  return value !== null &&
    value.startsWith('/') &&
    !value.startsWith('//') &&
    !value.includes('\\') &&
    !value.startsWith('/login')
    ? value
    : '/';
}
