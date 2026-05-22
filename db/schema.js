import { int, json, mysqlTable, varchar } from 'drizzle-orm/mysql-core';

export const students = mysqlTable('students', {
  id: int('id').autoincrement().primaryKey(),
  name: varchar('name', { length: 255 }).notNull().default('Unknown'),
  course: int('course').notNull().default(1),
  grades: json('grades').notNull(),
  dueDate: varchar('dueDate', { length: 20 }).notNull().default(''),
  image: varchar('image', { length: 500 }),
});

export const users = mysqlTable('users', {
  id: int('id').autoincrement().primaryKey(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  password: varchar('password', { length: 255 }).notNull(),
});
