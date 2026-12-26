import { ValidationPipe } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { appConfig } from './config/index.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const appCfg = app.get<ConfigType<typeof appConfig>>(appConfig.KEY);

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );

  app.enableShutdownHooks();

  await app.listen(appCfg.port).then(() => {
    console.log(`Application is running on: http://localhost:${appCfg.port}`);
  });
}
await bootstrap();
