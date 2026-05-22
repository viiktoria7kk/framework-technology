import Fastify from 'fastify';
import sensible from '@fastify/sensible';
import websocket from '@fastify/websocket';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import multipart from '@fastify/multipart';
import rateLimit from '@fastify/rate-limit';
import fastifyStatic from '@fastify/static';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import fs from 'node:fs';
import path from 'node:path';
import fastifyCookie from '@fastify/cookie';
import fastifySession from '@fastify/session';
import { RedisStore } from 'fastify-session-redis-store';
import registerEnv from './config/env.js';
import mysqlPlugin from './db/mysql.js';
import drizzlePlugin from './db/drizzle.js';
import redisPlugin from './db/redis.js';
import { createItemRepository } from './repositories/item.repository.js';
import { createStudentService } from './services/student.service.js';
import { createReferenceStore } from './utils/referenceStore.js';
import { createAuthService } from './services/auth.service.js';
import studentRoutes from './routes/student.routes.js';
import healthRoutes from './routes/health.routes.js';
import itemRoutes from './routes/item.routes.js';
import itemWsRoutes from './routes/itemWs.routes.js';
import backupRoutes from './routes/backup.routes.js';
import itemV2Routes from './routes/itemV2.routes.js';
import githubRoutes from './routes/github.routes.js';
import githubV2Routes from './routes/githubV2.routes.js';
import authRoutes from './routes/auth.routes.js';
import ERROR_MESSAGES from '#constants/errorMessages';
import backupItemsOnStartup from '#utils/backupItemsOnStartup';

const SESSION_TTL_SECONDS = 24 * 60 * 60;

let isShuttingDown = false;

// eslint-disable-next-line
const nodeEnv = process.env.NODE_ENV ?? 'development';

// logger використовуємо різні налаштування для продакшн та девелопмент середовищ
const logger =
  nodeEnv === 'production'
    ? { level: 'error' }
    : {
        level: 'info',
        transport: {
          target: 'pino-pretty',
          options: {
            colorize: true,
            translateTime: 'SYS:standard',
            singleLine: true,
          },
        },
      };

const fastify = Fastify({
  ignoreTrailingSlash: true,
  disableRequestLogging: true,
  logger,
  ajv: {
    customOptions: {
      coerceTypes: true,
    },
  },
});

try {
  await registerEnv(fastify);
} catch (error) {
  fastify.log.error(error instanceof Error ? error.stack || error.message : String(error));
  process.exit(1);
}

await fastify.register(mysqlPlugin);
await fastify.register(drizzlePlugin);
await fastify.register(redisPlugin);
await fastify.register(fastifyCookie);
await fastify.register(fastifySession, {
  secret: fastify.config.SESSION_SECRET,
  cookie: {
    httpOnly: true,
    secure: false,
    sameSite: 'strict',
    maxAge: SESSION_TTL_SECONDS * 1000,
  },
  store: new RedisStore({
    client: fastify.redis,
    prefix: 'sess:',
    ttl: SESSION_TTL_SECONDS,
  }),
  saveUninitialized: false,
});

const itemRepository = createItemRepository(fastify.db);
const studentService = createStudentService(itemRepository);
const referenceStore = createReferenceStore(fastify.redis);
const authService = createAuthService({ db: fastify.db });

fastify.decorate('itemRepository', itemRepository);
fastify.decorate('studentService', studentService);
fastify.decorate('referenceStore', referenceStore);
fastify.decorate('authService', authService);
fastify.decorate('authenticate', async function (request, reply) {
  if (!request.session.userId) {
    return reply.unauthorized('Not authenticated');
  }
});

await fastify.register(sensible);
await fastify.register(websocket);
await fastify.register(multipart);
fs.mkdirSync('uploads', { recursive: true });
await fastify.register(fastifyStatic, {
  root: path.resolve('uploads/'),
  prefix: '/',
  decorateReply: false,
});

const runtimeConfig = {
  ...fastify.config,
  isDevelopment: fastify.config.NODE_ENV === 'development',
  isProduction: fastify.config.NODE_ENV === 'production',
};

if (runtimeConfig.isProduction && runtimeConfig.CORS_ORIGIN === '*') {
  fastify.log.error("CORS_ORIGIN cannot be '*' in production.");
  process.exit(1);
}

await fastify.register(cors, {
  origin: runtimeConfig.isProduction ? runtimeConfig.CORS_ORIGIN : '*',
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
});

await fastify.register(helmet, { global: true });
await fastify.register(rateLimit, {
  max: 100,
  timeWindow: '1 minute',
  redis: fastify.redis,
  errorResponseBuilder: () => ({
    statusCode: 429,
    error: 'Too Many Requests',
    message: 'Rate limit exceeded, retry later.',
  }),
});
await fastify.register(swagger, {
  openapi: {
    info: {
      title: 'Lab API',
      version: '1.0.0',
      description: 'REST API documentation for Lab project',
    },
    components: {
      securitySchemes: {
        cookieAuth: {
          type: 'apiKey',
          in: 'cookie',
          name: 'sessionId',
        },
      },
    },
  },
});
await fastify.register(swaggerUi, {
  routePrefix: '/docs',
});

fastify.addHook('onResponse', (request, reply, done) => {
  const statusCode = reply.statusCode;

  if (!runtimeConfig.isProduction) {
    request.log.info({ method: request.method, url: request.url, statusCode }, 'request');
    done();
    return;
  }

  if (statusCode >= 400) {
    request.log.error({ method: request.method, url: request.url, statusCode }, 'request');
  }

  done();
});

fastify.addHook('onClose', (instance, done) => {
  instance.log.info('Fastify server is closing.');
  done();
});

fastify.setNotFoundHandler((request, reply) => {
  reply.notFound(ERROR_MESSAGES.ROUTE_NOT_FOUND);
});

// Усі помилки, що виникають під час обробки запиту, будуть передані в цей обробник
fastify.setErrorHandler((error, request, reply) => {
  if (reply.sent) return;

  const statusCode = typeof error.statusCode === 'number' ? error.statusCode : 500;

  const logContext = {
    requestId: request.id,
    method: request.method,
    url: request.url,
    params: request.params,
    query: request.query,
  };

  if (statusCode >= 500) {
    fastify.log.error({ err: error, ...logContext }, 'Unhandled request error');
    reply.internalServerError(ERROR_MESSAGES.INTERNAL_SERVER_ERROR);
    return;
  }

  fastify.log.warn({ err: error, ...logContext }, 'Request error');

  if (error?.code === 'FST_ERR_CTP_INVALID_JSON_BODY') {
    reply.badRequest(ERROR_MESSAGES.INVALID_JSON);
    return;
  }

  if (Array.isArray(error?.validation) && error.validation.length) {
    reply.badRequest(ERROR_MESSAGES.VALIDATION_ERROR);
    return;
  }

  reply.code(statusCode).send({ error: error.message });
});

const API_V1_PREFIX = '/api/v1';
const API_V2_PREFIX = '/api/v2';

await backupItemsOnStartup({ itemRepository, log: fastify.log });

await fastify.register(authRoutes, { prefix: '/auth' });
await fastify.register(healthRoutes, { prefix: API_V1_PREFIX });
await fastify.register(studentRoutes, { prefix: API_V1_PREFIX });
await fastify.register(itemRoutes, { prefix: API_V1_PREFIX });
await fastify.register(itemWsRoutes, { prefix: API_V1_PREFIX });
await fastify.register(backupRoutes, { prefix: API_V1_PREFIX });
await fastify.register(githubRoutes, { prefix: API_V1_PREFIX });
await fastify.register(itemV2Routes, { prefix: API_V2_PREFIX });
await fastify.register(githubV2Routes, { prefix: API_V2_PREFIX });

async function gracefulShutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;

  fastify.log.warn(`Received ${signal}. Starting graceful shutdown...`);

  const exitCode = signal === 'SIGINT' || signal === 'SIGTERM' ? 0 : 1;

  const shutdownTimer = setTimeout(() => {
    fastify.log.error('Graceful shutdown timed out. Forcing exit.');
    process.exit(1);
  }, 10_000).unref();

  try {
    await fastify.close();
    fastify.log.info('Fastify server closed. Exiting.');
    process.exit(exitCode);
  } catch (error) {
    fastify.log.error(
      `Failed to close Fastify server: ${error instanceof Error ? error.message : String(error)}`
    );
    process.exit(1);
  } finally {
    clearTimeout(shutdownTimer);
  }
}

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('uncaughtException', (error) => {
  fastify.log.error(error instanceof Error ? error.stack || error.message : String(error));
  gracefulShutdown('uncaughtException');
});
process.on('unhandledRejection', (reason) => {
  fastify.log.error(reason instanceof Error ? reason.stack || reason.message : String(reason));
  gracefulShutdown('unhandledRejection');
});

try {
  const address = await fastify.listen({
    port: runtimeConfig.PORT,
    host: runtimeConfig.HOSTNAME,
  });
  fastify.log.info(`Server running at ${address}`);
} catch (error) {
  fastify.log.error(error instanceof Error ? error.stack || error.message : String(error));
  process.exit(1);
}
