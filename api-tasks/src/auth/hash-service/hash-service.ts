import { createHmac } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';
import bcrypt from 'bcrypt';
import { appConfig } from '../../config/index.js';
import { IHashPassword } from '../interface/hash-password.interface.js';

@Injectable()
export class BcryptPasswordHashService implements IHashPassword {
  constructor(
    @Inject(appConfig.KEY)
    private readonly appCfg: ConfigType<typeof appConfig>,
  ) {}

  async hash(plainPassword: string): Promise<string> {
    return bcrypt.hash(
      this.generatePreHash(plainPassword),
      this.appCfg.bcryptCost,
    );
  }

  async compare(
    plainPassword: string,
    hashedPassword: string,
  ): Promise<boolean> {
    return bcrypt.compare(this.generatePreHash(plainPassword), hashedPassword);
  }

  // HMAC em base64 tem sempre 44 caracteres: cabe no limite de 72 bytes do bcrypt.
  private generatePreHash(plainPassword: string): string {
    return createHmac('sha256', this.appCfg.pepperHash)
      .update(plainPassword)
      .digest('base64');
  }
}
