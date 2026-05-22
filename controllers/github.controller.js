import ERROR_MESSAGES from '#constants/errorMessages';
import githubService from '#services/github.service';

async function handleSharedReposRequest(request, reply, buildSharedRepos) {
  const repo = request.query?.repo;
  const result = await buildSharedRepos(repo, request.server.config.GITHUB_TOKEN);

  if (!result) {
    return reply.notFound(ERROR_MESSAGES.GITHUB_REPO_NOT_FOUND);
  }

  return reply.send(result);
}

async function getSharedReposV1(request, reply) {
  return handleSharedReposRequest(request, reply, githubService.buildSharedReposRest);
}

async function getSharedReposV2(request, reply) {
  return handleSharedReposRequest(request, reply, githubService.buildSharedReposGraphql);
}

export default {
  getSharedReposV1,
  getSharedReposV2,
};
