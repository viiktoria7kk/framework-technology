import 'dotenv/config';
import mysql from 'mysql2/promise';

const FORCE = process.argv.includes('--force');

const initialItems = [
  { name: 'Ivan', course: 2, grades: [5, 4, 5], dueDate: '', image: null },
  { name: 'Olena', course: 3, grades: [5, 4, 5], dueDate: '2026-05-01', image: null },
  { name: 'Mykola', course: 1, grades: [4, 3, 4], dueDate: '2026-06-01', image: null },
];

async function seed() {
  const db = await mysql.createConnection({
    host: process.env.MYSQL_HOST ?? 'localhost',
    port: Number(process.env.MYSQL_PORT ?? 3306),
    user: process.env.MYSQL_USER ?? 'root',
    password: process.env.MYSQL_PASSWORD ?? '',
    database: process.env.MYSQL_DB ?? 'lab_db',
  });

  try {
    if (FORCE) {
      await db.query('TRUNCATE TABLE students');
      console.log('Cleared students table.');
    } else {
      const [rows] = await db.query('SELECT COUNT(*) AS count FROM students');
      const count = rows[0].count;

      if (count > 0) {
        console.log(
          `Database already has ${count} student(s). Skipping seed. Use --force to re-seed.`
        );
        return;
      }
    }

    for (const item of initialItems) {
      await db.query(
        'INSERT INTO students (name, course, grades, dueDate, image) VALUES (?, ?, ?, ?, ?)',
        [item.name, item.course, JSON.stringify(item.grades), item.dueDate, item.image]
      );
    }

    console.log(`Seeded ${initialItems.length} students into the database.`);
  } finally {
    await db.end();
  }
}

seed().catch((error) => {
  console.error('Seed failed:', error);
  process.exitCode = 1;
});
