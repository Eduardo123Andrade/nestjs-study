import { Inject, Injectable } from '@nestjs/common';
import {
  AUTH_REPOSITORY_TOKEN,
  type IAuthRepository,
} from '../interface/auth-repository.interface.js';
import { RegisterDto } from '../dto/register.dto.js';
import { User } from '../entity/user.entity.js';
import {
  HASH_PASSWORD_TOKEN,
  type IHashPassword,
} from '../interface/hash-password.interface.js';
import { EmailAlreadyInUseException } from '../../errors/email-already-in-use.error.js';

@Injectable()
export class AuthService {
  constructor(
    @Inject(AUTH_REPOSITORY_TOKEN)
    private readonly authRepository: IAuthRepository,
    @Inject(HASH_PASSWORD_TOKEN)
    private readonly hashPasswordService: IHashPassword,
  ) {}

  async register(data: RegisterDto) {
    const existsUser = await this.authRepository.getByEmail(data.email);

    if (existsUser) {
      throw new EmailAlreadyInUseException();
    }

    const passwordHash = await this.hashPasswordService.hash(data.password);

    const user = User.create({
      email: data.email,
      name: data.name,
      passwordHash,
    });
    await this.authRepository.create(user);

    return {
      id: user.id,
      email: user.email,
      name: user.name,
    };
  }
}
