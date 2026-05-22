export function createStudentService(repository) {
  async function getAllStudents(course) {
    let students = await repository.findAll();

    if (course) {
      students = students.filter((s) => String(s.course) === String(course));
    }

    return students;
  }

  async function createStudent(data) {
    return repository.create(data);
  }

  async function updateStudent(id, updates) {
    return repository.update(id, updates);
  }

  async function deleteStudent(id) {
    return repository.remove(id);
  }

  return { getAllStudents, createStudent, updateStudent, deleteStudent };
}
