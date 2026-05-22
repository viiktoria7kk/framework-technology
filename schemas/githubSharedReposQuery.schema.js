const githubSharedReposQuerySchema = {
  type: 'object',
  properties: {
    repo: {
      type: 'string',
      minLength: 3,
      pattern: '^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$',
    },
  },
  required: ['repo'],
  additionalProperties: false,
};

export default githubSharedReposQuerySchema;
