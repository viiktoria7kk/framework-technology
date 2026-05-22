import itemController from '#controllers/item.controller';
import itemDetailsResponseSchema from '#schemas/itemDetailsResponse.schema';
import itemExportQuerySchema from '#schemas/itemExportQuery.schema';
import studentParamsSchema from '#schemas/studentParams.schema';

async function itemRoutes(fastify) {
  fastify.get(
    '/items/:id/details',
    {
      schema: {
        tags: ['items'],
        summary: 'Get item details with external reference data',
        params: studentParamsSchema,
        response: {
          200: itemDetailsResponseSchema,
        },
      },
    },
    itemController.getItemDetails
  );

  fastify.get(
    '/items/export',
    {
      schema: {
        tags: ['items'],
        summary: 'Export items as CSV',
        querystring: itemExportQuerySchema,
        response: {
          200: { type: 'string' },
        },
      },
    },
    itemController.exportItemsCsv
  );

  fastify.get(
    '/items/stream',
    {
      schema: {
        tags: ['items'],
        summary: 'Stream items as NDJSON',
        response: {
          200: { type: 'string' },
        },
      },
    },
    itemController.streamItemsNdjson
  );
  fastify.post(
    '/items/import',
    {
      onRequest: [fastify.authenticate],
      schema: {
        tags: ['items'],
        summary: 'Import items from CSV or JSON file',
        security: [{ bearerAuth: [] }],
        consumes: ['multipart/form-data'],
        response: {
          200: {
            type: 'object',
            properties: {
              imported: { type: 'integer', minimum: 0 },
              rejected: { type: 'integer', minimum: 0 },
              rejectedItems: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    index: { type: 'integer', minimum: 1 },
                    reason: { type: 'string' },
                  },
                  required: ['index', 'reason'],
                  additionalProperties: false,
                },
              },
            },
            required: ['imported', 'rejected', 'rejectedItems'],
            additionalProperties: false,
          },
        },
      },
    },
    itemController.importItems
  );
  fastify.post(
    '/items/:id/image',
    {
      onRequest: [fastify.authenticate],
      schema: {
        tags: ['items'],
        summary: 'Upload item image',
        security: [{ bearerAuth: [] }],
        params: studentParamsSchema,
        consumes: ['multipart/form-data'],
        response: {
          200: {
            type: 'object',
            properties: {
              message: { type: 'string' },
              item: { type: 'object' },
            },
            required: ['message', 'item'],
            additionalProperties: false,
          },
        },
      },
    },
    itemController.uploadItemImage
  );
}

export default itemRoutes;
