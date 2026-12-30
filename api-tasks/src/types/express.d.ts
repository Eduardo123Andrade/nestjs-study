export interface AuthenticatedUser {
  id: string;
}

declare global {
  namespace Express {
    interface User extends AuthenticatedUser {}
  }
}
