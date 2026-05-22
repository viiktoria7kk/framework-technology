import itemController from '#controllers/item.controller';
import studentParamsSchema from '#schemas/studentParams.schema';

async function itemRoutes(fastify) {
  fastify.get('/items/export', itemController.exportItemsCsv);
  fastify.post('/items/import', itemController.importItems);
  fastify.post(
    '/items/:id/image',
    {
      schema: {
        params: studentParamsSchema,
      },
    },
    itemController.uploadItemImage
  );
}

export default itemRoutes;
