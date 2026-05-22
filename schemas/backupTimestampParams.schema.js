const backupTimestampParamsSchema = {
  type: 'object',
  properties: {
    timestamp: {
      type: 'string',
      pattern: '^\\d{4}-\\d{2}-\\d{2}T[\\d-]+Z$',
    },
  },
  required: ['timestamp'],
  additionalProperties: false,
};

export default backupTimestampParamsSchema;
