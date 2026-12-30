import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { User } from '../entity/user.entity.js';
import { IAuthRepository } from '../interface/auth-repository.interface.js';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/client';
import { EmailAlreadyInUseException } from '../../errors/email-already-in-use.error.js';

@Injectable()
export class AuthRepository implements IAuthRepository {
  constructor(private readonly prismaService: PrismaService) {}

  async create(user: User): Promise<User> {
    await this.prismaService.user
      .create({
        data: {
          id: user.id,
          name: user.name,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
          role: user.role,
          credential: {
            create: {
              email: user.email,
              passwordHash: user.passwordHash,
              createdAt: user.createdAt,
              updatedAt: user.updatedAt,
            },
          },
        },
      })
      .catch((err) => {
        if (err instanceof PrismaClientKnownRequestError) {
          if (err.code === 'P2002') {
            throw new EmailAlreadyInUseException();
          }
        }

        throw err;
      });

    return user;
  }
  async getByEmail(email: string): Promise<User | null> {
    const credential = await this.prismaService.credential.findUnique({
      where: {
        email: email,
      },
      include: {
        user: true,
      },
    });

    if (!credential) return null;

    const { user } = credential;

    return User.createFromDatabase({
      id: user.id,
      name: user.name,
      email: credential.email,
      passwordHash: credential.passwordHash,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      role: user.role,
    });
  }
}
