import {
  EffectCleanupRegisterFn,
  Injectable,
  Signal,
  WritableSignal,
  computed,
  effect,
  signal,
} from '@angular/core';
import { AccessSession, SessionUser } from './session';

@Injectable({ providedIn: 'root' })
export class SessionStore {
  private readonly current: WritableSignal<AccessSession | null> = signal<AccessSession | null>(
    null,
  );
  private readonly expiration: WritableSignal<boolean> = signal(false);
  public readonly user: Signal<SessionUser | null> = computed(
    (): SessionUser | null => this.current()?.user ?? null,
  );
  public readonly isAuthenticated: Signal<boolean> = computed(
    (): boolean => this.current() !== null,
  );
  public readonly expired: Signal<boolean> = this.expiration.asReadonly();

  public constructor() {
    effect((onCleanup: EffectCleanupRegisterFn): void => {
      const session: AccessSession | null = this.current();
      if (session === null) {
        return;
      }
      const timer: ReturnType<typeof setTimeout> = setTimeout(
        (): void => {
          if (this.current() === session) {
            this.expire();
          }
        },
        Math.max(0, Math.min(session.expiresAt - Date.now(), 2_147_483_647)),
      );
      onCleanup((): void => clearTimeout(timer));
    });
  }

  public set(session: AccessSession): void {
    if (
      session.accessToken.trim() === '' ||
      !Number.isFinite(session.expiresAt) ||
      session.expiresAt <= Date.now()
    ) {
      throw new Error('The authentication response does not contain a valid session.');
    }
    this.expiration.set(false);
    this.current.set(session);
  }

  public getAccessToken(): string | null {
    const session: AccessSession | null = this.current();
    if (session === null) {
      return null;
    }
    if (session.expiresAt <= Date.now()) {
      this.expire();
      return null;
    }
    return session.accessToken;
  }

  public clear(): void {
    this.current.set(null);
    this.expiration.set(false);
  }

  public expire(): void {
    this.current.set(null);
    this.expiration.set(true);
  }
}
