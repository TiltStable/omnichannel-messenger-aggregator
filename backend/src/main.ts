import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { cors: false });

  // Глобальный CORS (origin = фронтенд из .env)
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
  app.enableCors({
    origin: [frontendUrl, 'http://localhost:3000', 'http://127.0.0.1:3000'],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  });

  // Глобальная валидация DTO
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
    }),
  );

  app.setGlobalPrefix('api');

  const port = Number(process.env.PORT) || 4000;
  await app.listen(port, () => {
    Logger.log(`🚀 Backend API:    http://localhost:${port}/api`, 'Bootstrap');
    Logger.log(`🔌 WebSocket:      ws://localhost:${port}`, 'Bootstrap');
    Logger.log(`🌐 CORS origin:    ${frontendUrl}`, 'Bootstrap');
  });
}

bootstrap();
