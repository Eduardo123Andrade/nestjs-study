import { Injectable, UnauthorizedException } from '@nestjs/common';
import { TokenExpiredError } from '@nestjs/jwt';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  handleRequest<TUser = any>(err: any, user: any, info: any): TUser {
    if (err) {
      throw err;
    }

    if (info instanceof TokenExpiredError) {
      throw new UnauthorizedException(
        'Sua sessão expirou, faça login novamente',
      );
    }

    if (!user) {
      throw new UnauthorizedException('Token ausente ou inválido');
    }

    return user;
  }
}
