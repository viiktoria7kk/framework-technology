import studentSchema from '#schemas/student.schema';

const itemDetailsResponseSchema = {
  type: 'object',
  properties: {
    item: studentSchema,
    reference: {
      type: 'object',
      properties: {
        id: {
          type: ['integer', 'null'],
          minimum: 1,
        },
        name: {
          type: ['string', 'null'],
        },
        credits: {
          type: ['integer', 'null'],
          minimum: 0,
        },
      },
      required: ['id', 'name', 'credits'],
      additionalProperties: false,
    },
  },
  required: ['item', 'reference'],
  additionalProperties: false,
};

export default itemDetailsResponseSchema;
