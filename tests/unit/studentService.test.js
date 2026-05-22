import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createStudentService } from '../../services/student.service.js';

function makeRepository(students = []) {
  return {
    findAll: vi.fn(async () => [...students]),
    create: vi.fn(async (data) => ({ id: 99, ...data })),
    update: vi.fn(async (id, updates) => {
      const found = students.find((s) => s.id === Number(id));
      if (!found) return null;
      return { ...found, ...updates };
    }),
    remove: vi.fn(async (id) => students.some((s) => s.id === Number(id))),
  };
}

describe('createStudentService', () => {
  describe('getAllStudents', () => {
    it('returns all students when no course filter provided', async () => {
      const data = [
        { id: 1, name: 'Alice', course: 1 },
        { id: 2, name: 'Bob', course: 2 },
      ];
      const svc = createStudentService(makeRepository(data));

      const result = await svc.getAllStudents();

      expect(result).toHaveLength(2);
    });

    it('filters students by course', async () => {
      const data = [
        { id: 1, name: 'Alice', course: 1 },
        { id: 2, name: 'Bob', course: 2 },
        { id: 3, name: 'Carl', course: 1 },
      ];
      const svc = createStudentService(makeRepository(data));

      const result = await svc.getAllStudents(1);

      expect(result).toHaveLength(2);
      result.forEach((s) => expect(s.course).toBe(1));
    });

    it('returns empty array when no students match the course', async () => {
      const data = [{ id: 1, name: 'Alice', course: 3 }];
      const svc = createStudentService(makeRepository(data));

      const result = await svc.getAllStudents(5);

      expect(result).toHaveLength(0);
    });
  });

  describe('createStudent', () => {
    it('delegates to repository and returns created student', async () => {
      const repo = makeRepository();
      const svc = createStudentService(repo);

      const result = await svc.createStudent({ name: 'Dave', course: 2, grades: [] });

      expect(repo.create).toHaveBeenCalledWith({ name: 'Dave', course: 2, grades: [] });
      expect(result).toMatchObject({ id: 99, name: 'Dave' });
    });
  });

  describe('updateStudent', () => {
    it('returns updated student when found', async () => {
      const data = [{ id: 1, name: 'Alice', course: 1 }];
      const svc = createStudentService(makeRepository(data));

      const result = await svc.updateStudent(1, { name: 'Alice Updated' });

      expect(result).toMatchObject({ name: 'Alice Updated' });
    });

    it('returns null when student not found', async () => {
      const svc = createStudentService(makeRepository([]));

      const result = await svc.updateStudent(999, { name: 'Ghost' });

      expect(result).toBeNull();
    });
  });

  describe('deleteStudent', () => {
    it('returns true when student deleted', async () => {
      const data = [{ id: 1, name: 'Alice', course: 1 }];
      const svc = createStudentService(makeRepository(data));

      const result = await svc.deleteStudent(1);

      expect(result).toBe(true);
    });

    it('returns false when student not found', async () => {
      const svc = createStudentService(makeRepository([]));

      const result = await svc.deleteStudent(999);

      expect(result).toBe(false);
    });
  });
});
