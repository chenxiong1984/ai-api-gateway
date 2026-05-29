import { RequestMethod } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors();
  app.setGlobalPrefix('api', {
    exclude: [
      { path: 'v1/models', method: RequestMethod.GET },
      { path: 'v1/chat/completions', method: RequestMethod.POST }
    ]
  });
  const port = Number(process.env.API_PORT ?? 4000);
  await app.listen(port);
  console.log(`AI API Gateway API listening on http://localhost:${port}`);
}

bootstrap();
