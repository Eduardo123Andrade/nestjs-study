import { User } from '../entity/user.entity.js';

export const TOKEN_SERVICE_TOKEN = Symbol('TOKEN_SERVICE_TOKEN');

export interface ITokenService {
  generateAccessToken(user: Pick<User, 'id' | 'role'>): Promise<string>;
}
