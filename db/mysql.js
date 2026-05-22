import fp from 'fastify-plugin';
import mysql from 'mysql2/promise';

async function mysqlPlugin(fastify) {
  const pool = mysql.createPool({
    host: fastify.config.MYSQL_HOST,
    port: fastify.config.MYSQL_PORT,
    user: fastify.config.MYSQL_USER,
    password: fastify.config.MYSQL_PASSWORD,
    database: fastify.config.MYSQL_DB,
    waitForConnections: true,
    connectionLimit: 10,
  });

  try {
    const conn = await pool.getConnection();
    conn.release();
    fastify.log.info('MySQL connection pool established.');
  } catch (error) {
    fastify.log.error({ err: error }, 'Failed to connect to MySQL.');
    if (process.env.NODE_ENV !== 'test') {
      process.exit(1);
    }
    throw error;
  }

  fastify.decorate('mysql', pool);

  fastify.addHook('onClose', async () => {
    await pool.end();
    fastify.log.info('MySQL connection pool closed.');
  });
}

export default fp(mysqlPlugin, { name: 'mysql' });
