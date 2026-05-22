import itemController from '#controllers/item.controller';
import itemPaginationQuerySchema from '#schemas/itemPaginationQuery.schema';
import itemsPaginatedResponseSchema from '#schemas/itemsPaginatedResponse.schema';

async function itemV2Routes(fastify) {
  fastify.get(
    '/items',
    {
      schema: {
        tags: ['items-v2'],
        summary: 'Get paginated items',
        querystring: itemPaginationQuerySchema,
        response: {
          200: itemsPaginatedResponseSchema,
        },
      },
    },
    itemController.getItemsPaginated
  );
}

export default itemV2Routes;
