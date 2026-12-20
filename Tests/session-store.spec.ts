import { TestBed } from '@angular/core/testing';
import { SessionStore } from '../src/app/shared/auth/session.store';
import { accessSession } from './fixtures/api.fixtures';

describe('Session state', (): void => {
  let store: SessionStore;
  beforeEach((): void => {
    vi.useFakeTimers();
    store = TestBed.inject(SessionStore);
  });
  afterEach((): void => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it('starts anonymously, exposes a session and clears it on logout', (): void => {
    expect(store.isAuthenticated()).toBe(false);
    expect(store.user()).toBeNull();
    expect(store.getAccessToken()).toBeNull();
    store.set(accessSession());
    TestBed.tick();
    expect(store.user()?.username).toBe('operador.prueba');
    expect(store.isAuthenticated()).toBe(true);
    expect(store.getAccessToken()).toBe('test-access-token');
    store.clear();
    TestBed.tick();
    expect(store.isAuthenticated()).toBe(false);
    expect(store.expired()).toBe(false);
  });

  it('expires automatically and cancels obsolete timers when replacing a session', (): void => {
    store.set(accessSession('first', Date.now() + 1000));
    TestBed.tick();
    store.set(accessSession('second', Date.now() + 5000));
    TestBed.tick();
    vi.advanceTimersByTime(1001);
    expect(store.getAccessToken()).toBe('second');
    vi.advanceTimersByTime(4000);
    expect(store.isAuthenticated()).toBe(false);
    expect(store.expired()).toBe(true);
  });

  it('rejects expired credentials even before the expiry effect runs', (): void => {
    store.set(accessSession('first', Date.now() + 1000));
    vi.advanceTimersByTime(1001);
    expect(store.getAccessToken()).toBeNull();
    expect(store.expired()).toBe(true);
  });

  it('rejects incomplete or expired authentication responses', (): void => {
    expect((): void => store.set(accessSession(' '))).toThrow();
    expect((): void => store.set(accessSession('token', Number.NaN))).toThrow();
    expect((): void => store.set(accessSession('token', Date.now()))).toThrow();
    expect(store.isAuthenticated()).toBe(false);
  });
});
