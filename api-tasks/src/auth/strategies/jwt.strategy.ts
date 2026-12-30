import { Inject, Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { type AuthenticatedUser } from '../../types/express.js';
import { type ConfigType } from '@nestjs/config';
import { appConfig } from '../../config/index.js';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    @Inject(appConfig.KEY)
    appCfg: ConfigType<typeof appConfig>,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: appCfg.jwtSecret,
      algorithms: ['HS256'],
    });
  }

  validate(payload: { sub: string }): AuthenticatedUser {
    return { id: payload.sub };
  }
}
