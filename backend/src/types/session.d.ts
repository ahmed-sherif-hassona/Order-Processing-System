import 'express-session';

export type UserRole = 'Admin' | 'Customer';

export interface SessionUser {
  userId: number;
  username: string;
  role: UserRole;
}

declare module 'express-session' {
  interface SessionData {
    user?: SessionUser;
  }
}
