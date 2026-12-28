import {
  Inject,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { appConfig } from '../config/index.js';
import { Prisma, PrismaClient } from '../generated/prisma/client.js';

type PrismaOptionsWithQueryLog = Prisma.PrismaClientOptions & {
  log: { emit: 'event'; level: 'query' }[];
};

@Injectable()
export class PrismaService
  extends PrismaClient<PrismaOptionsWithQueryLog>
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);

  constructor(
    @Inject(appConfig.KEY)
    appCfg: ConfigType<typeof appConfig>,
  ) {
    const adapter = new PrismaPg(appCfg.databaseUrl);

    super({
      adapter,
      log: appCfg.logQueries ? [{ emit: 'event', level: 'query' }] : [],
    });

    this.$on('query', (event) => {
      this.logger.debug(`${event.query} ${event.params} ${event.duration}ms`);
    });
  }
  async onModuleInit() {
    await this.$connect();
    await this.$queryRaw`SELECT 1;`;
  }

  async onModuleDestroy() {
    await this.$disconnect();
    this.logger.log('Database connection closed');
  }
}
