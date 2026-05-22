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
        summary: 'Login — creates a session, sets session cookie',
        body: authLoginBodySchema,
        response: {
          200: {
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
    authController.login
  );

  fastify.post(
    '/logout',
    {
      onRequest: [fastify.authenticate],
      schema: {
        tags: ['auth'],
        summary: 'Logout — destroys the session',
        description: 'Requires an active session cookie (sessionId)',
        response: {
          204: { type: 'null' },
        },
      },
    },
    authController.logout
  );
}

export default authRoutes;
