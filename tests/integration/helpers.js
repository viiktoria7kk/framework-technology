import mysql from 'mysql2/promise';
import { buildApp } from '../../src/createApp.js';

export async function createTestApp() {
  return buildApp({ skipStartupBackup: true, logger: { level: 'silent' } });
}

export async function clearDatabase(app) {
  await app.mysql.execute('DELETE FROM students');
  await app.mysql.execute('DELETE FROM users');
  await app.redis.flushdb();
}

export async function ensureTestTablesExist() {
  const conn = await mysql.createConnection({
    host: process.env.MYSQL_HOST || 'localhost',
    port: Number(process.env.MYSQL_PORT) || 3306,
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '',
    multipleStatements: true,
  });

  await conn.execute(
    `CREATE DATABASE IF NOT EXISTS \`${process.env.MYSQL_DB || 'lab_db_test'}\``
  );
  await conn.changeUser({ database: process.env.MYSQL_DB || 'lab_db_test' });

  await conn.execute(`
    CREATE TABLE IF NOT EXISTS students (
      id INT AUTO_INCREMENT NOT NULL,
      name VARCHAR(255) NOT NULL DEFAULT 'Unknown',
      course INT NOT NULL DEFAULT 1,
      grades JSON NOT NULL,
      dueDate VARCHAR(20) NOT NULL DEFAULT '',
      image VARCHAR(500),
      CONSTRAINT students_id PRIMARY KEY(id)
    )
  `);

  await conn.execute(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT NOT NULL,
      email VARCHAR(255) NOT NULL,
      password VARCHAR(255) NOT NULL,
      CONSTRAINT users_id PRIMARY KEY(id),
      CONSTRAINT users_email_unique UNIQUE(email)
    )
  `);

  await conn.end();
}

export async function registerAndLogin(app, email = 'test@example.com', password = 'password123') {
  await app.inject({
    method: 'POST',
    url: '/auth/register',
    payload: { email, password },
  });

  const res = await app.inject({
    method: 'POST',
    url: '/auth/login',
    payload: { email, password },
  });

  const body = JSON.parse(res.body);
  return { accessToken: body.accessToken, cookies: res.cookies };
}
