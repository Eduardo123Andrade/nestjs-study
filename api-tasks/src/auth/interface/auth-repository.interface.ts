import { User } from '../entity/user.entity.js';

export const AUTH_REPOSITORY_TOKEN = Symbol('AUTH_REPOSITORY_TOKEN');

export interface IAuthRepository {
  create(user: User): Promise<User>;

  getByEmail(email: string): Promise<User | null>;
}
