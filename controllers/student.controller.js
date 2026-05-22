import itemEventsService from '#services/itemEvents.service';

function getStudentService(request) {
  return request.server.studentService;
}
import HTTP from '#constants/httpStatus';
import ERROR_MESSAGES from '#constants/errorMessages';
import toFullUrl from '#utils/toFullUrl';

async function getStudents(request, reply) {
  const course = request.query?.course;
  itemEventsService.emitEndpointHit({ method: request.method, endpoint: '/students', course: course ?? null });

  const studentService = getStudentService(request);
  const results = await studentService.getAllStudents(course);

  const items = results.map((student) => ({
    ...student,
    image: toFullUrl(request, student.image),
  }));

  reply.code(HTTP.OK).send({ count: items.length, items });
}

async function createStudent(request, reply) {
  const data = request.body;
  itemEventsService.emitEndpointHit({ method: request.method, endpoint: '/students' });

  const studentService = getStudentService(request);
  const student = await studentService.createStudent({
    name: data.name,
    course: data.course,
    dueDate: data.dueDate,
    grades: data.grades,
  });

  const normalized = { ...student, image: toFullUrl(request, student.image) };
  itemEventsService.emitCreated(normalized);

  return reply.code(HTTP.CREATED).send({
    message: 'Created',
    student: normalized,
  });
}

async function updateStudent(request, reply) {
  const { id } = request.params;
  const updates = request.body;
  itemEventsService.emitEndpointHit({ method: request.method, endpoint: '/students/:id', id: Number(id) });

  const studentService = getStudentService(request);
  const student = await studentService.updateStudent(id, updates);

  if (!student) {
    return reply.notFound(ERROR_MESSAGES.STUDENT_NOT_FOUND);
  }

  const normalized = { ...student, image: toFullUrl(request, student.image) };
  itemEventsService.emitUpdated(normalized);

  return reply.code(HTTP.OK).send({
    message: 'Updated',
    student: normalized,
  });
}

async function deleteStudent(request, reply) {
  const { id } = request.params;
  itemEventsService.emitEndpointHit({ method: request.method, endpoint: '/students/:id', id: Number(id) });
  const studentService = getStudentService(request);
  const removed = await studentService.deleteStudent(id);

  if (!removed) {
    return reply.notFound(ERROR_MESSAGES.STUDENT_NOT_FOUND);
  }

  itemEventsService.emitDeleted(Number(id));

  return reply.code(HTTP.NO_CONTENT).send();
}

export default {
  getStudents,
  createStudent,
  updateStudent,
  deleteStudent,
};
