export default function createStudentService(itemRepository) {
  async function getAllStudents(course) {
    let students = await itemRepository.findAll();

    if (course) {
      students = students.filter((s) => String(s.course) === String(course));
    }

    return students;
  }

  async function createStudent(data) {
    return await itemRepository.create(data);
  }

  async function updateStudent(id, updates) {
    return await itemRepository.update(id, updates);
  }

  async function deleteStudent(id) {
    return await itemRepository.remove(id);
  }

  return {
    getAllStudents,
    createStudent,
    updateStudent,
    deleteStudent,
  };
}

