import { readFileSync } from 'node:fs';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { apiReference } from '@scalar/nestjs-api-reference';
import { AppModule } from './app.module.js';
import { configureApp } from './app.setup.js';
import { JsonLogger } from './platform/logging/json.logger.js';
import { startTracing } from './platform/logging/tracing.js';

// First import with side effects: instrumentations must patch express/pg
// before Nest touches them, so this runs before anything else boots.
startTracing();

const { version } = JSON.parse(
  readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
) as { version: string };

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
  });
  app.useLogger(new JsonLogger());
  configureApp(app);

  const config = new DocumentBuilder()
    .setTitle('FT UNESA Store')
    .setDescription('FT UNESA Merchandise E-Commerce API Documentation')
    .setVersion(version)
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);

  app.use('/api', apiReference({ content: document }));

  app.use('/api-json', (_req: Request, res: Response) => {
    res.type('application/json').send(document);
  });

  await app.listen(app.get(ConfigService).get<number>('PORT') ?? 3000);
}

await bootstrap();
