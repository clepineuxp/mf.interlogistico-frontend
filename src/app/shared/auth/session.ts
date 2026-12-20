export interface SessionUser {
  readonly id: string;
  readonly username: string;
  readonly role: string;
}

export interface AccessSession {
  readonly accessToken: string;
  readonly expiresAt: number;
  readonly user: SessionUser;
}
