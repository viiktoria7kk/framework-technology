import studentService from '#services/student.service';
import HTTP from '#constants/httpStatus';
import ERROR_MESSAGES from '#constants/errorMessages';
import toFullUrl from '#utils/toFullUrl';

async function getStudents(request, reply) {
  const course = request.query?.course;

  const results = await studentService.getAllStudents(course);

  const items = results.map((student) => ({
    ...student,
    image: toFullUrl(request, student.image),
  }));

  reply.code(HTTP.OK).send({ count: items.length, items });
}

async function createStudent(request, reply) {
  const data = request.body;

  const student = await studentService.createStudent({
    name: data.name,
    course: data.course,
    dueDate: data.dueDate,
    grades: data.grades,
  });

  return reply.code(HTTP.CREATED).send({
    message: 'Created',
    student: { ...student, image: toFullUrl(request, student.image) },
  });
}

async function updateStudent(request, reply) {
  const { id } = request.params;
  const updates = request.body;

  const student = await studentService.updateStudent(id, updates);

  if (!student) {
    return reply.notFound(ERROR_MESSAGES.STUDENT_NOT_FOUND);
  }

  return reply.code(HTTP.OK).send({
    message: 'Updated',
    student: { ...student, image: toFullUrl(request, student.image) },
  });
}

async function deleteStudent(request, reply) {
  const { id } = request.params;
  const removed = await studentService.deleteStudent(id);

  if (!removed) {
    return reply.notFound(ERROR_MESSAGES.STUDENT_NOT_FOUND);
  }

  return reply.code(HTTP.OK).send({ message: 'Student removed' });
}

export default {
  getStudents,
  createStudent,
  updateStudent,
  deleteStudent,
};
