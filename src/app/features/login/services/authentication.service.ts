import { Injectable, inject } from '@angular/core';
import { Observable, map, tap } from 'rxjs';
import { ApiClient } from '../../../shared/http/api-client.service';
import { AccessSession, SessionUser } from '../../../shared/auth/session';
import { SessionStore } from '../../../shared/auth/session.store';
import { LoginCredentials, LoginResponse, UserResponse } from '../domain/authentication';

@Injectable({ providedIn: 'root' })
export class AuthenticationService {
  private readonly api: ApiClient = inject(ApiClient);
  private readonly session: SessionStore = inject(SessionStore);

  public login(credentials: LoginCredentials): Observable<AccessSession> {
    return this.api
      .post<{ nombreUsuario: string; contrasena: string }, LoginResponse>(
        '/api/autenticacion/iniciar-sesion',
        {
          nombreUsuario: credentials.username,
          contrasena: credentials.password,
        },
      )
      .pipe(
        map((response: LoginResponse): AccessSession => {
          if (response.tipoToken !== 'Bearer') {
            throw new Error('Unsupported authentication response.');
          }
          return {
            accessToken: response.tokenAcceso,
            expiresAt: Date.parse(response.fechaExpiracionUtc),
            user: this.mapUser(response.usuario),
          };
        }),
        tap((session: AccessSession): void => this.session.set(session)),
      );
  }

  public getSession(): Observable<SessionUser> {
    return this.api
      .get<UserResponse>('/api/autenticacion/sesion')
      .pipe(map((response: UserResponse): SessionUser => this.mapUser(response)));
  }

  private mapUser(response: UserResponse): SessionUser {
    return { id: response.identificador, username: response.nombreUsuario, role: response.rol };
  }
}
