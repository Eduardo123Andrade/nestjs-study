import { Injectable } from '@nestjs/common';
import { ITokenService } from '../interface/token-service.interface.js';
import { JwtService } from '@nestjs/jwt';
import { User } from '../entity/user.entity.js';

@Injectable()
export class JwtTokenService implements ITokenService {
  constructor(private readonly jwtService: JwtService) {}

  async generateAccessToken(user: Pick<User, 'id' | 'role'>): Promise<string> {
    const token = await this.jwtService.signAsync({
      sub: user.id,
      role: user.role,
    });

    return token;
  }
}
