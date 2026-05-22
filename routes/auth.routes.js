import authController from '#controllers/auth.controller';
import authRegisterBodySchema from '#schemas/authRegisterBody.schema';
import authLoginBodySchema from '#schemas/authLoginBody.schema';

async function authRoutes(fastify) {
  fastify.post(
    '/register',
    {
      schema: {
        tags: ['auth'],
        summary: 'Register a new user',
        body: authRegisterBodySchema,
        response: {
          201: {
            type: 'object',
            properties: {
              message: { type: 'string' },
              user: {
                type: 'object',
                properties: {
                  id: { type: 'integer' },
                  email: { type: 'string' },
                },
                required: ['id', 'email'],
              },
            },
          },
        },
      },
    },
    authController.register
  );

  fastify.post(
    '/login',
    {
      schema: {
        tags: ['auth'],
        summary: 'Login — returns access token in body, refresh token in httpOnly cookie',
        body: authLoginBodySchema,
        response: {
          200: {
            type: 'object',
            properties: {
              accessToken: { type: 'string' },
            },
            required: ['accessToken'],
          },
        },
      },
    },
    authController.login
  );

  fastify.post(
    '/refresh',
    {
      schema: {
        tags: ['auth'],
        summary: 'Get new access token using refresh token from httpOnly cookie',
        response: {
          200: {
            type: 'object',
            properties: {
              accessToken: { type: 'string' },
            },
            required: ['accessToken'],
          },
        },
      },
    },
    authController.refresh
  );

  fastify.post(
    '/logout',
    {
      onRequest: [fastify.authenticate],
      schema: {
        tags: ['auth'],
        summary: 'Logout — blacklists access token, removes refresh token from Redis',
        security: [{ bearerAuth: [] }],
        headers: {
          type: 'object',
          properties: {
            authorization: {
              type: 'string',
              description: 'Bearer <access_token>',
            },
          },
          required: ['authorization'],
        },
        response: {
          204: { type: 'null' },
        },
      },
    },
    authController.logout
  );
}

export default authRoutes;
