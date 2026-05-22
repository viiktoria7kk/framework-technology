import fp from 'fastify-plugin';
import mongoose from 'mongoose';

async function mongoConnector(fastify) {
  const { MONGO_URL, MONGO_DB_NAME } = fastify.config;

  if (!MONGO_URL || !MONGO_DB_NAME) {
    fastify.log.error('MongoDB config missing: MONGO_URL and MONGO_DB_NAME are required.');
    process.exit(1);
  }

  try {
    await mongoose.connect(MONGO_URL, {
      dbName: MONGO_DB_NAME,
      autoIndex: false,
    });
  } catch (error) {
    fastify.log.error({ err: error }, 'Failed to connect to MongoDB.');
    process.exit(1);
  }

  fastify.decorate('db', mongoose);

  fastify.addHook('onClose', async () => {
    try {
      await mongoose.disconnect();
      fastify.log.info('MongoDB connection closed.');
    } catch (error) {
      fastify.log.error({ err: error }, 'Failed to disconnect MongoDB.');
    }
  });
}

export default fp(mongoConnector);
