import {
  Inject,
  Injectable,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { appConfig } from '../config/index.js';
import { PrismaClient } from '../generated/prisma/client.js';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor(
    @Inject(appConfig.KEY)
    appCfg: ConfigType<typeof appConfig>,
  ) {
    const adapter = new PrismaPg(appCfg.databaseUrl);
    super({ adapter });
  }

  async onModuleInit() {
    await this.$connect();
    await this.$queryRaw`SELECT 1;`;
  }

  async onModuleDestroy() {
    await this.$disconnect();
    console.log('bye');
  }
}
