import { Readable } from 'node:stream';

const DEFAULTS = {
  name: 'Unknown',
  course: 1,
  grades: [],
  dueDate: '',
  image: null,
};

function deserialize(row) {
  return {
    id: row.id,
    name: row.name ?? DEFAULTS.name,
    course: row.course ?? DEFAULTS.course,
    grades: Array.isArray(row.grades)
      ? row.grades
      : typeof row.grades === 'string'
        ? JSON.parse(row.grades)
        : DEFAULTS.grades,
    dueDate: row.dueDate ?? DEFAULTS.dueDate,
    image: row.image ?? DEFAULTS.image,
  };
}

function serialize(data) {
  return {
    name: data.name ?? DEFAULTS.name,
    course: data.course ?? DEFAULTS.course,
    grades: JSON.stringify(Array.isArray(data.grades) ? data.grades : DEFAULTS.grades),
    dueDate: data.dueDate ?? DEFAULTS.dueDate,
    image: data.image ?? DEFAULTS.image,
  };
}

export function createItemRepository(db) {
  async function findAll() {
    const [rows] = await db.query('SELECT * FROM students ORDER BY id');
    return rows.map(deserialize);
  }

  async function findById(id) {
    const [rows] = await db.query('SELECT * FROM students WHERE id = ?', [id]);
    return rows.length ? deserialize(rows[0]) : null;
  }

  async function create(data) {
    const item = serialize(data);
    const [result] = await db.query(
      'INSERT INTO students (name, course, grades, dueDate, image) VALUES (?, ?, ?, ?, ?)',
      [item.name, item.course, item.grades, item.dueDate, item.image]
    );
    return findById(result.insertId);
  }

  async function update(id, updates) {
    const existing = await findById(id);
    if (!existing) return null;

    const merged = { ...existing, ...updates };
    const item = serialize(merged);

    await db.query(
      'UPDATE students SET name = ?, course = ?, grades = ?, dueDate = ?, image = ? WHERE id = ?',
      [item.name, item.course, item.grades, item.dueDate, item.image, id]
    );

    return findById(id);
  }

  async function remove(id) {
    const [result] = await db.query('DELETE FROM students WHERE id = ?', [id]);
    return result.affectedRows > 0;
  }

  async function* iterateItems() {
    const [rows] = await db.query('SELECT * FROM students ORDER BY id');
    for (const row of rows) {
      yield deserialize(row);
    }
  }

  function createItemsObjectStream() {
    return Readable.from(iterateItems(), { objectMode: true });
  }

  return { findAll, findById, create, update, remove, createItemsObjectStream };
}
