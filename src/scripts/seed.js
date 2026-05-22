import 'dotenv/config';
import mysql from 'mysql2/promise';
import { drizzle } from 'drizzle-orm/mysql2';
import { sql } from 'drizzle-orm';
import { students } from '../../db/schema.js';

const FORCE = process.argv.includes('--force');

const initialItems = [
  { name: 'Ivan', course: 2, grades: [5, 4, 5], dueDate: '', image: null },
  { name: 'Olena', course: 3, grades: [5, 4, 5], dueDate: '2026-05-01', image: null },
  { name: 'Mykola', course: 1, grades: [4, 3, 4], dueDate: '2026-06-01', image: null },
];

async function seed() {
  const pool = mysql.createPool({
    host: process.env.MYSQL_HOST ?? 'localhost',
    port: Number(process.env.MYSQL_PORT ?? 3306),
    user: process.env.MYSQL_USER ?? 'root',
    password: process.env.MYSQL_PASSWORD ?? '',
    database: process.env.MYSQL_DB ?? 'lab_db',
  });

  const db = drizzle(pool);

  try {
    if (FORCE) {
      await db.execute(sql`TRUNCATE TABLE students`);
      console.log('Cleared students table.');
    } else {
      const existing = await db.select().from(students);
      if (existing.length > 0) {
        console.log(
          `Database already has ${existing.length} student(s). Skipping seed. Use --force to re-seed.`
        );
        return;
      }
    }

    await db.insert(students).values(initialItems);
    console.log(`Seeded ${initialItems.length} students into the database.`);
  } finally {
    await pool.end();
  }
}

seed().catch((error) => {
  console.error('Seed failed:', error);
  process.exitCode = 1;
});
