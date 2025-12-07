import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  // Validation
  app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
  
  // Swagger
  const config = new DocumentBuilder()
    .setTitle('AI Document Search')
    .setDescription('API validation for AI Powered Document Search')
    .setVersion('1.0')
    .addTag('Documents')
    .addTag('Query')
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
