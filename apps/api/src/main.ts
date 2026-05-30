import { RequestMethod } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors();
  app.getHttpAdapter().getInstance().set('trust proxy', 1);
  app.setGlobalPrefix('api', {
    exclude: [
      { path: 'v1/models', method: RequestMethod.GET },
      { path: 'v1/chat/completions', method: RequestMethod.POST },
      { path: 'health', method: RequestMethod.GET },
      { path: 'health/db', method: RequestMethod.GET },
      { path: 'health/redis', method: RequestMethod.GET }
    ]
  });
  const port = Number(process.env.API_PORT ?? 4000);
  await app.listen(port);
  console.log(`AI API Gateway API listening on http://localhost:${port}`);
}

bootstrap().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'API failed to start.');
  process.exit(1);
});
