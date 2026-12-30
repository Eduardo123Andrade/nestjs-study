import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { AuthModule } from './auth/auth.module.js';
import { validate } from './config/env.validation.js';
import { appConfig } from './config/index.js';
import { DefaultExceptionFilter } from './filters/default.filter.js';
import { DomainFilter } from './filters/domain-exception.filter.js';
import { HttpExceptionFilter } from './filters/http-exception.filter.js';
import { TransformResponseInterceptor } from './interceptors/transform-response.interceptor.js';
import { LoggerMiddleware } from './middlewares/logger.middleware.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { ReportsModule } from './reports/reports.module.js';
import { TasksModule } from './tasks/tasks.module.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';
import { RolesGuard } from './guards/roles.guard.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      validate: validate,
      load: [appConfig],
      envFilePath: '.env',
      isGlobal: true,
    }),
    TasksModule,
    ReportsModule,
    PrismaModule,
    AuthModule,
  ],
  providers: [
    {
      provide: APP_INTERCEPTOR,
      useClass: TransformResponseInterceptor,
    },
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
    {
      provide: APP_FILTER,
      useClass: DefaultExceptionFilter,
    },
    {
      provide: APP_FILTER,
      useClass: HttpExceptionFilter,
    },
    {
      provide: APP_FILTER,
      useClass: DomainFilter,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(LoggerMiddleware).forRoutes('*');
  }
}
