import { UserRole } from '../auth/entity/user.entity.js';

export interface AuthenticatedUser {
  id: string;
  role: UserRole;
}

declare global {
  namespace Express {
    interface User extends AuthenticatedUser {}
  }
}
