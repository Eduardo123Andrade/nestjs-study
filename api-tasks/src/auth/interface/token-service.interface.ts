export const TOKEN_SERVICE_TOKEN = Symbol('TOKEN_SERVICE_TOKEN');

export interface ITokenService {
  generateAccessToken(userId: string): Promise<string>;
}
