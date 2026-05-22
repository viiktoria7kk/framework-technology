import { Readable } from 'node:stream';
import { eq, asc } from 'drizzle-orm';
import { students } from '../db/schema.js';

const DEFAULTS = {
  name: 'Unknown',
  course: 1,
  grades: [],
  dueDate: '',
  image: null,
};

function serialize(data) {
  return {
    name: data.name ?? DEFAULTS.name,
    course: data.course ?? DEFAULTS.course,
    grades: Array.isArray(data.grades) ? data.grades : DEFAULTS.grades,
    dueDate: data.dueDate ?? DEFAULTS.dueDate,
    image: data.image ?? DEFAULTS.image,
  };
}

export function createItemRepository(db) {
  async function findAll() {
    return db.select().from(students).orderBy(asc(students.id));
  }

  async function findById(id) {
    const rows = await db.select().from(students).where(eq(students.id, Number(id)));
    return rows.length ? rows[0] : null;
  }

  async function create(data) {
    const item = serialize(data);
    const result = await db.insert(students).values(item);
    return findById(result[0].insertId);
  }

  async function update(id, updates) {
    const existing = await findById(id);
    if (!existing) return null;

    const merged = { ...existing, ...updates };
    const item = serialize(merged);

    await db.update(students).set(item).where(eq(students.id, Number(id)));
    return findById(id);
  }

  async function remove(id) {
    const result = await db.delete(students).where(eq(students.id, Number(id)));
    return result[0].affectedRows > 0;
  }

  async function* iterateItems() {
    const rows = await db.select().from(students).orderBy(asc(students.id));
    for (const row of rows) yield row;
  }

  function createItemsObjectStream() {
    return Readable.from(iterateItems(), { objectMode: true });
  }

  return { findAll, findById, create, update, remove, createItemsObjectStream };
}
