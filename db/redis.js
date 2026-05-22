import fp from 'fastify-plugin';
import fastifyRedis from '@fastify/redis';

async function redisPlugin(fastify) {
  await fastify.register(fastifyRedis, {
    host: fastify.config.REDIS_HOST,
    port: fastify.config.REDIS_PORT,
    connectTimeout: 5000,
    maxRetriesPerRequest: 1,
    retryStrategy: (times) => {
      if (times > 2) return null;
      return Math.min(times * 500, 1000);
    },
  });

  try {
    await fastify.redis.ping();
    fastify.log.info('Redis connection established.');
  } catch (error) {
    fastify.log.error({ err: error }, 'Failed to connect to Redis. Exiting.');
    process.exit(1);
  }
}

export default fp(redisPlugin, { name: 'redis' });
