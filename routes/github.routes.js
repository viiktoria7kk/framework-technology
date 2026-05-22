import githubController from '#controllers/github.controller';
import githubSharedReposQuerySchema from '#schemas/githubSharedReposQuery.schema';
import githubSharedReposResponseSchema from '#schemas/githubSharedReposResponse.schema';

async function githubRoutes(fastify) {
  fastify.get(
    '/github/shared-repos',
    {
      schema: {
        tags: ['github'],
        summary: 'Find repositories with the most shared contributors',
        querystring: githubSharedReposQuerySchema,
        response: {
          200: githubSharedReposResponseSchema,
        },
      },
    },
    githubController.getSharedReposV1
  );
}

export default githubRoutes;
