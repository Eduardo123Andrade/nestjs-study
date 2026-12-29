import { Injectable } from '@nestjs/common';
import { ITokenService } from '../interface/token-service.interface.js';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class JwtTokenService implements ITokenService {
  constructor(private readonly jwtService: JwtService) {}

  async generateAccessToken(userId: string): Promise<string> {
    const token = await this.jwtService.signAsync({
      sub: userId,
    });

    return token;
  }
}
