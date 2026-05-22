import githubController from '#controllers/github.controller';
import githubSharedReposQuerySchema from '#schemas/githubSharedReposQuery.schema';
import githubSharedReposResponseSchema from '#schemas/githubSharedReposResponse.schema';

async function githubV2Routes(fastify) {
  fastify.get(
    '/github/shared-repos',
    {
      schema: {
        tags: ['github-v2'],
        summary: 'Find repositories with the most shared contributors using GraphQL-first strategy',
        querystring: githubSharedReposQuerySchema,
        response: {
          200: githubSharedReposResponseSchema,
        },
      },
    },
    githubController.getSharedReposV2
  );
}

export default githubV2Routes;
