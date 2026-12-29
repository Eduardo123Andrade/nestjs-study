export const HASH_PASSWORD_TOKEN = Symbol('IHashPassword');

export interface IHashPassword {
  hash(plainPassword: string): Promise<string>;
  compare(plainPassword: string, hashedPassword: string): Promise<boolean>;
}
