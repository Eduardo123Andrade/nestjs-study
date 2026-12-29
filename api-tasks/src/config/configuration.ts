import { registerAs } from '@nestjs/config';

export default registerAs('app', () => ({
  port: Number(process.env.PORT),
  databaseUrl: String(process.env.DATABASE_URL),
  logQueries: process.env.LOG_QUERIES === 'true',
  pepperHash: String(process.env.PEPPER_HASH),
  bcryptCost: Number(process.env.BCRYPT_COST),
}));
