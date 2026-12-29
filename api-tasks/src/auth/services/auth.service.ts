import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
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
import { LoginDto } from '../dto/login.dto.js';
import {
  type ITokenService,
  TOKEN_SERVICE_TOKEN,
} from '../interface/token-service.interface.js';
import { InvalidCredentialsException } from '../../errors/invalid-credentials.error.js';
import { generateUuid } from '../../utils/index.js';

@Injectable()
export class AuthService implements OnModuleInit {
  private dummyHash: string;

  constructor(
    @Inject(AUTH_REPOSITORY_TOKEN)
    private readonly authRepository: IAuthRepository,
    @Inject(HASH_PASSWORD_TOKEN)
    private readonly hashPasswordService: IHashPassword,
    @Inject(TOKEN_SERVICE_TOKEN)
    private readonly tokenService: ITokenService,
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

  async login(data: LoginDto) {
    const user = await this.authRepository.getByEmail(data.email);

    const passwordHash = user?.passwordHash ?? this.dummyHash;

    const validLogin = await this.hashPasswordService.compare(
      data.password,
      passwordHash,
    );

    if (!validLogin || !user) {
      throw new InvalidCredentialsException();
    }
    const token = await this.tokenService.generateAccessToken(user.id);

    return { accessToken: token };
  }

  async onModuleInit() {
    this.dummyHash = await this.hashPasswordService.hash(generateUuid());
  }
}
