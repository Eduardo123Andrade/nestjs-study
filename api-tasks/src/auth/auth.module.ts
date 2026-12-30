import { Module } from '@nestjs/common';
import { BcryptPasswordHashService } from './hash-service/hash-service.js';
import { AUTH_REPOSITORY_TOKEN } from './interface/auth-repository.interface.js';
import { HASH_PASSWORD_TOKEN } from './interface/hash-password.interface.js';
import { AuthRepository } from './repositories/auth.repository.js';
import { AuthService } from './services/auth.service.js';
import { AuthController } from './controllers/auth.controller.js';
import { JwtModule } from '@nestjs/jwt';
import { appConfig } from '../config/index.js';
import { type ConfigType } from '@nestjs/config';
import { TOKEN_SERVICE_TOKEN } from './interface/token-service.interface.js';
import { JwtTokenService } from './services/jwt-token.service.js';
import { JwtStrategy } from './strategies/jwt.strategy.js';

@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [appConfig.KEY],
      useFactory: (appCfg: ConfigType<typeof appConfig>) => ({
        secret: appCfg.jwtSecret,
        signOptions: {
          expiresIn: appCfg.jwtExpiresIn,
        },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    JwtStrategy,
    {
      provide: AUTH_REPOSITORY_TOKEN,
      useClass: AuthRepository,
    },
    {
      provide: HASH_PASSWORD_TOKEN,
      useClass: BcryptPasswordHashService,
    },
    {
      provide: TOKEN_SERVICE_TOKEN,
      useClass: JwtTokenService,
    },
  ],
})
export class AuthModule {}
