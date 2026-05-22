import studentController from '#controllers/student.controller';
import studentCreateBodySchema from '#schemas/studentCreateBody.schema';
import studentPatchBodySchema from '#schemas/studentPatchBody.schema';
import studentParamsSchema from '#schemas/studentParams.schema';
import studentQuerySchema from '#schemas/studentQuery.schema';
import studentsListResponseSchema from '#schemas/studentsListResponse.schema';
import studentCreatedResponseSchema from '#schemas/studentCreatedResponse.schema';
import studentUpdatedResponseSchema from '#schemas/studentUpdatedResponse.schema';

async function studentRoutes(fastify) {
  fastify.get(
    '/students',
    {
      schema: {
        querystring: studentQuerySchema,
        response: {
          200: studentsListResponseSchema,
        },
      },
    },
    studentController.getStudents
  );

  fastify.post(
    '/students',
    {
      onRequest: [fastify.authenticate],
      schema: {
        security: [{ cookieAuth: [] }],
        body: studentCreateBodySchema,
        response: {
          201: studentCreatedResponseSchema,
        },
      },
    },
    studentController.createStudent
  );

  fastify.patch(
    '/students/:id',
    {
      onRequest: [fastify.authenticate],
      schema: {
        security: [{ cookieAuth: [] }],
        params: studentParamsSchema,
        body: studentPatchBodySchema,
        response: {
          200: studentUpdatedResponseSchema,
        },
      },
    },
    studentController.updateStudent
  );

  fastify.delete(
    '/students/:id',
    {
      onRequest: [fastify.authenticate],
      schema: {
        security: [{ cookieAuth: [] }],
        params: studentParamsSchema,
        response: {
          204: { type: 'null' },
        },
      },
    },
    studentController.deleteStudent
  );
}

export default studentRoutes;
