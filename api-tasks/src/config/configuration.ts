import { registerAs } from '@nestjs/config';
import type { JwtSignOptions } from '@nestjs/jwt';

export default registerAs('app', () => ({
  port: Number(process.env.PORT),
  databaseUrl: String(process.env.DATABASE_URL),
  logQueries: process.env.LOG_QUERIES === 'true',
  pepperHash: String(process.env.PEPPER_HASH),
  bcryptCost: Number(process.env.BCRYPT_COST),
  jwtSecret: String(process.env.JWT_SECRET),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN as JwtSignOptions['expiresIn'],
}));
