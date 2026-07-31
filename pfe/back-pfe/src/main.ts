import "dotenv/config";
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from "@nestjs/common";
import * as bodyParser from 'body-parser';

async function bootstrap() {
  
  const app = await NestFactory.create(AppModule, {
    rawBody: true,
  });

  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }));

  // ✅ Apply bodyParser to everything EXCEPT the webhook route
  app.use((req, res, next) => {
    if (req.originalUrl === '/api/stripe/webhook') {
      next(); // skip bodyParser for webhook, rawBody handles it
    } else {
      bodyParser.json({ limit: '100mb' })(req, res, next);
    }
  });

  app.use((req, res, next) => {
    if (req.originalUrl === '/api/stripe/webhook') {
      next();
    } else {
      bodyParser.urlencoded({ limit: '100mb', extended: true })(req, res, next);
    }
  });

  app.enableCors({
    origin: "http://localhost:5173",
    credentials: true,
  });

  await app.listen(process.env.PORT!);
}
bootstrap();