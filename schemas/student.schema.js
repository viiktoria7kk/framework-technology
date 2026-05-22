const studentSchema = {
  type: 'object',
  properties: {
    id: { type: 'integer', minimum: 1 },
    name: { type: 'string', minLength: 1 },
    course: { type: 'integer', minimum: 1 },
    dueDate: { type: 'string' },
    image: { type: ['string', 'null'] },
    grades: {
      type: 'array',
      items: { type: 'number' },
    },
  },
  required: ['id', 'name', 'course', 'grades', 'dueDate', 'image'],
  additionalProperties: false,
};

export default studentSchema;
