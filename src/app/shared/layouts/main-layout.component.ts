import { Component, InputSignal, inject, input } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { SessionStore } from '../auth/session.store';
import { ButtonComponent } from '../components/button/button.component';

@Component({
  selector: 'app-main-layout',
  host: { '[class.printable-layout]': 'printable()' },
  imports: [RouterLink, RouterLinkActive, ButtonComponent],
  template: `
    <a class="skip-link" [href]="skipLink">Saltar al contenido</a>
    <header class="header">
      <div class="header-content">
        <a class="brand" routerLink="/" aria-label="Inter - Logistica, inicio">
          <img
            class="brand-icon"
            src="Icono.svg"
            width="36"
            height="36"
            alt=""
            aria-hidden="true"
          />
          Inter - Logistica
        </a>
        <nav aria-label="Navegación principal">
          <a
            class="nav-link"
            routerLink="/"
            routerLinkActive="active"
            [routerLinkActiveOptions]="{ exact: true }"
            >Cotizador</a
          >
          @if (session.user(); as user) {
            <a class="nav-link" routerLink="/envios/nuevo" routerLinkActive="active"
              >Registrar envío</a
            >
            <a class="nav-link" routerLink="/ventas" routerLinkActive="active">Reporte de ventas</a>
            <a class="nav-link user-link" routerLink="/sesion" routerLinkActive="active">{{
              user.username
            }}</a>
            <button appButton variant="inverted" (click)="logout()">Cerrar sesión</button>
          } @else {
            <button appButton variant="inverted" routerLink="/login">
              Login <span aria-hidden="true">↗</span>
            </button>
          }
        </nav>
      </div>
    </header>
    <main id="main-content" class="content" tabindex="-1"><ng-content /></main>
    <footer class="footer">
      <span>Inter - Logistica · Cada envío comienza con una buena decisión.</span
      ><span>Cotiza. Envía. Continúa.</span>
    </footer>
  `,
  styles: `
    :host {
      display: flex;
      min-height: 100dvh;
      flex-direction: column;
    }
    .header {
      background: var(--color-primary);
      color: var(--color-surface);
    }
    .header-content {
      max-width: var(--content-width);
      margin: auto;
      padding: 1rem 2rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      font-size: 1.125rem;
      font-weight: 700;
      color: inherit;
      text-decoration: none;
      white-space: nowrap;
    }
    .brand-icon {
      display: block;
      width: 2.25rem;
      height: 2.25rem;
      object-fit: contain;
      flex-shrink: 0;
    }
    nav {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      align-items: center;
      gap: 1.5rem;
    }
    .nav-link {
      color: var(--color-border);
      text-decoration: none;
      font-size: 0.8rem;
    }
    .nav-link:hover,
    .nav-link.active {
      color: var(--color-surface);
    }
    nav .ui-button {
      font-size: 0.8rem;
      padding: 0.5rem 1rem;
    }
    .user-link {
      max-width: 12rem;
      text-overflow: ellipsis;
      overflow: hidden;
      white-space: nowrap;
    }
    .content {
      width: min(100%, var(--content-width));
      margin: 0 auto;
      padding: 3.5rem 2rem;
      flex: 1;
    }
    .footer {
      border-top: 1px solid var(--color-border);
      padding: 1.25rem 2rem;
      color: var(--color-text-muted);
      font-size: 0.7rem;
      display: flex;
      justify-content: space-between;
      gap: 1rem;
      flex-wrap: wrap;
    }
    .skip-link {
      position: absolute;
      left: 1rem;
      top: -5rem;
      background: var(--color-surface);
      padding: 0.5rem;
      color: var(--color-text);
      z-index: 1;
    }
    .skip-link:focus {
      top: 0.5rem;
    }
    @media print {
      :host(.printable-layout) {
        min-height: auto;
      }
      :host(.printable-layout) .header,
      :host(.printable-layout) .footer,
      :host(.printable-layout) .skip-link {
        display: none;
      }
      :host(.printable-layout) .content {
        width: 100%;
        margin: 0;
        padding: 0;
      }
    }
    @media (max-width: 600px) {
      .content {
        padding: 2rem 1rem;
      }
      .header-content {
        padding: 1rem;
        flex-wrap: wrap;
      }
      nav {
        gap: 1rem;
        margin-left: auto;
      }
      .footer {
        padding: 1rem;
      }
    }
  `,
})
export class MainLayoutComponent {
  public readonly printable: InputSignal<boolean> = input(false);
  public readonly session: SessionStore = inject(SessionStore);
  private readonly router: Router = inject(Router);
  public get skipLink(): string {
    return this.router.url.split('#')[0] + '#main-content';
  }
  public logout(): void {
    this.session.clear();
    void this.router.navigateByUrl('/');
  }
}
