import ERROR_MESSAGES from '#constants/errorMessages';
import githubService from '#services/github.service';
import itemEventsService from '#services/itemEvents.service';

async function handleSharedReposRequest(request, reply, buildSharedRepos) {
  const repo = request.query?.repo;
  const result = await buildSharedRepos(repo, request.server.config.GITHUB_TOKEN);

  if (!result) {
    return reply.notFound(ERROR_MESSAGES.GITHUB_REPO_NOT_FOUND);
  }

  return reply.send(result);
}

async function getSharedReposV1(request, reply) {
  itemEventsService.emitEndpointHit({ method: request.method, endpoint: '/github/shared-repos', version: 'v1' });
  return handleSharedReposRequest(request, reply, githubService.buildSharedReposRest);
}

async function getSharedReposV2(request, reply) {
  itemEventsService.emitEndpointHit({ method: request.method, endpoint: '/github/shared-repos', version: 'v2' });
  return handleSharedReposRequest(request, reply, githubService.buildSharedReposGraphql);
}

export default {
  getSharedReposV1,
  getSharedReposV2,
};
