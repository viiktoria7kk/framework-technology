const envSchema = {
  type: 'object',
  properties: {
    PORT: {
      type: 'integer',
      minimum: 1,
      maximum: 65535,
    },
    HOSTNAME: {
      type: 'string',
      minLength: 1,
    },
    NODE_ENV: {
      type: 'string',
      enum: ['development', 'production'],
    },
    ADMIN_API_KEY: {
      type: 'string',
      minLength: 1,
    },
    CORS_ORIGIN: {
      type: 'string',
      minLength: 1,
    },
    EXTERNAL_REFERENCE_URL: {
      type: 'string',
      minLength: 1,
    },
    GITHUB_TOKEN: {
      type: 'string',
      minLength: 1,
    },
    MYSQL_HOST: {
      type: 'string',
      default: 'localhost',
    },
    MYSQL_PORT: {
      type: 'integer',
      default: 3306,
    },
    MYSQL_USER: {
      type: 'string',
      default: 'root',
    },
    MYSQL_PASSWORD: {
      type: 'string',
      default: '',
    },
    MYSQL_DB: {
      type: 'string',
      default: 'lab_db',
    },
    REDIS_HOST: {
      type: 'string',
      default: 'localhost',
    },
    REDIS_PORT: {
      type: 'integer',
      default: 6379,
    },
    SESSION_SECRET: {
      type: 'string',
      minLength: 32,
    },
  },
  required: ['PORT', 'HOSTNAME', 'NODE_ENV', 'ADMIN_API_KEY', 'MYSQL_USER', 'MYSQL_DB', 'SESSION_SECRET'],
  allOf: [
    {
      if: {
        properties: {
          NODE_ENV: { const: 'production' },
        },
      },
      then: {
        required: ['CORS_ORIGIN'],
      },
    },
  ],
  additionalProperties: true,
};

export default envSchema;
