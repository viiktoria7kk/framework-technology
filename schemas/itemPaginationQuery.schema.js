const itemPaginationQuerySchema = {
  type: 'object',
  properties: {
    page: {
      type: 'integer',
      minimum: 1,
    },
    limit: {
      type: 'integer',
      minimum: 1,
    },
  },
  additionalProperties: false,
};

export default itemPaginationQuerySchema;
