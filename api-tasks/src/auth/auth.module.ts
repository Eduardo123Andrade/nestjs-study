import { Module } from '@nestjs/common';
import { BcryptPasswordHashService } from './hash-service/hash-service.js';
import { AUTH_REPOSITORY_TOKEN } from './interface/auth-repository.interface.js';
import { HASH_PASSWORD_TOKEN } from './interface/hash-password.interface.js';
import { AuthRepository } from './repositories/auth.repository.js';
import { AuthService } from './services/auth.service.js';
import { AuthController } from './controllers/auth.controller.js';

@Module({
  controllers: [AuthController],
  providers: [
    AuthService,
    {
      provide: AUTH_REPOSITORY_TOKEN,
      useClass: AuthRepository,
    },
    {
      provide: HASH_PASSWORD_TOKEN,
      useClass: BcryptPasswordHashService,
    },
  ],
})
export class AuthModule {}
