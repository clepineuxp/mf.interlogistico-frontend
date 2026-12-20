import { Component, DestroyRef, WritableSignal, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { SessionUser } from '../../../shared/auth/session';
import { SessionStore } from '../../../shared/auth/session.store';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { MainLayoutComponent } from '../../../shared/layouts/main-layout.component';
import { httpErrorMessage } from '../../../shared/http/http-error-message';
import { AuthenticationService } from '../services/authentication.service';

@Component({
  selector: 'app-session-page',
  imports: [MainLayoutComponent, ButtonComponent, RouterLink],
  template: `
    <app-main-layout>
      <section class="session-card">
        <p class="eyebrow">TU CUENTA</p>
        <h1>Mi sesión</h1>
        @if (user(); as member) {
          <p>
            Hola, <strong>{{ member.username }}</strong>.
          </p>
          <p>Tu sesión está activa. Rol: {{ member.role }}.</p>
        }
        @if (pending()) {
          <p role="status">Consultando tu sesión…</p>
        }
        @if (error(); as message) {
          <p class="ui-notice" role="alert">{{ message }}</p>
          <button appButton variant="secondary" (click)="load()" [disabled]="pending()">
            Reintentar
          </button>
        }
        <p><a routerLink="/">Volver al cotizador</a></p>
      </section>
    </app-main-layout>
  `,
  styles: `
    .session-card {
      max-width: 42rem;
      margin: auto;
      padding: 2rem;
      background: var(--color-surface);
      border: 1px solid var(--color-border);
      border-radius: var(--radius-medium);
    }
    a {
      color: var(--color-text);
    }
  `,
})
export class SessionPageComponent {
  private readonly service: AuthenticationService = inject(AuthenticationService);
  private readonly session: SessionStore = inject(SessionStore);
  private readonly router: Router = inject(Router);
  private readonly destroyRef: DestroyRef = inject(DestroyRef);
  public readonly user: WritableSignal<SessionUser | null> = signal<SessionUser | null>(null);
  public readonly pending: WritableSignal<boolean> = signal(false);
  public readonly error: WritableSignal<string | null> = signal<string | null>(null);

  public constructor() {
    effect((): void => {
      if (this.session.expired()) {
        void this.router.navigate(['/login'], {
          queryParams: { reason: 'expired', returnUrl: '/sesion' },
        });
      }
    });
    this.load();
  }

  public load(): void {
    if (this.pending()) {
      return;
    }
    this.error.set(null);
    this.pending.set(true);
    this.service
      .getSession()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize((): void => this.pending.set(false)),
      )
      .subscribe({
        next: (user: SessionUser): void => this.user.set(user),
        error: (error: unknown): void =>
          this.error.set(
            httpErrorMessage(error, 'No fue posible consultar tu sesión. Intenta nuevamente.'),
          ),
      });
  }
}
