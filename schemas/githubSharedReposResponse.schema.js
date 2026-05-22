const githubSharedRepoSchema = {
  type: 'object',
  properties: {
    fullName: {
      type: 'string',
      minLength: 1,
    },
    htmlUrl: {
      type: 'string',
      minLength: 1,
    },
    sharedContributors: {
      type: 'integer',
      minimum: 0,
    },
  },
  required: ['fullName', 'htmlUrl', 'sharedContributors'],
  additionalProperties: false,
};

const githubSharedReposResponseSchema = {
  type: 'object',
  properties: {
    repo: {
      type: 'string',
      minLength: 1,
    },
    totalContributors: {
      type: 'integer',
      minimum: 0,
    },
    items: {
      type: 'array',
      items: githubSharedRepoSchema,
    },
  },
  required: ['repo', 'totalContributors', 'items'],
  additionalProperties: false,
};

export default githubSharedReposResponseSchema;
