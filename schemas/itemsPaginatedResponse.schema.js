import studentSchema from '#schemas/student.schema';

const itemsPaginatedResponseSchema = {
  type: 'object',
  properties: {
    data: {
      type: 'array',
      items: studentSchema,
    },
    total: {
      type: 'integer',
      minimum: 0,
    },
    page: {
      type: 'integer',
      minimum: 1,
    },
    limit: {
      type: 'integer',
      minimum: 1,
    },
    totalPages: {
      type: 'integer',
      minimum: 0,
    },
  },
  required: ['data', 'total', 'page', 'limit', 'totalPages'],
  additionalProperties: false,
};

export default itemsPaginatedResponseSchema;
