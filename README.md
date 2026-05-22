# Technology-Framework

Репозиторій для лабораторних робіт з курсу **"Фреймворк технології"**.

---

# Структура репозиторію

Кожна лабораторна робота знаходиться у **відповідній Git-гілці**.

| Лабораторна               | Гілка          | Опис                                         |
| ------------------------- | -------------- | -------------------------------------------- |
| Лабораторна №1            | `Lab_1`        | Базовий REST API сервер                      |
| Лабораторна №2            | `Lab_2`        | Конфігурація, логування та graceful shutdown |
| Лабораторна №3 (CommonJS) | `Lab_3_Common` | REST API з модульною структурою (CommonJS)   |
| Лабораторна №3 (ESM)      | `Lab_3_ESM`    | REST API з використанням ECMAScript Modules  |

---

# Лабораторна робота №3 (ESM)

## Опис

REST API сервер для управління студентами з використанням **ECMAScript Modules (ESM)** у Node.js.

Проєкт має модульну архітектуру та включає:

* контролери
* сервіси
* маршрути
* валідацію
* конфігурацію
* логування

---

# Основні можливості

* REST API для студентів
* Валідація даних через **AJV**
* Конфігурація через `.env`
* Логування HTTP запитів
* Health check endpoint
* ESLint + Prettier
* npm lifecycle hooks
* Підтримка **ES Modules**

---

# Встановлення

Клонування репозиторію:

```bash
git clone git@github-viiktoria7kk:viiktoria7kk/framework-technology.git
cd Technology-Framework
```

Перейти у гілку:

```bash
git checkout Lab_3_ESM
```

Встановити залежності:

```bash
npm install
```

---

# Налаштування

Створи файл `.env`:

```
PORT=3000
HOSTNAME=localhost
NODE_ENV=development
```

Приклад доступний у:

```
.env.example
```

---

# Запуск сервера

### Запуск у режимі розробки

```
npm run dev
```

Перед запуском автоматично виконається:

```
eslint
prettier check
```

(використовується lifecycle hook `predev`).

---

### Звичайний запуск

```
npm start
```

Сервер буде доступний:

```
http://localhost:3000
```

---

# NPM Scripts

| Команда                | Опис                           |
| ---------------------- | ------------------------------ |
| `npm start`            | запуск сервера                 |
| `npm run dev`          | запуск з перевіркою коду       |
| `npm run lint`         | перевірка ESLint               |
| `npm run lint:fix`     | автоматичне виправлення ESLint |
| `npm run format`       | форматування коду Prettier     |
| `npm run format:check` | перевірка форматування         |
| `npm run check`        | ESLint + Prettier              |

---

# API Endpoints

## Health Check

### GET `/health`

Повертає інформацію про стан сервера.

Приклад відповіді:

```json
{
  "pid": 12345,
  "nodeVersion": "v20.0.0",
  "platform": "win32",
  "uptime": 120
}
```

---

# Студенти API

## Отримати всіх студентів

```
GET /students
```

Фільтр по курсу:

```
GET /students?course=2
```

---

## Отримати студента

```
GET /students/:id
```

---

## Створити студента

```
POST /students
```

Body:

```json
{
  "name": "Olena",
  "grades": [5,4,5],
  "course": 3
}
```

---

## Оновити студента

```
PUT /students/:id
```

---

## Видалити студента

```
DELETE /students/:id
```

---

# Логування

Формат логів:

```
key="value"
```

Приклад:

```
time="2026-03-01T17:22:20.377Z" level="INFO" method="GET" url="/students" status="200"
```

---

# **Структура проєкту**

Нижче наведено упорядковану структуру проекту з коротким описом кожного каталогу.

- **Lab_3/** — коренева папка проєкту
   - `app.js` — точка входу сервера
   - `package.json` — опис npm-скриптів та залежностей
   - **config/** — файли конфігурації
      - `config.js`
   - **controllers/** — HTTP-контролери (логіка обробки запитів)
      - `student.controller.js`
   - **services/** — бізнес-логіка та сервісний шар
      - `student.service.js`
   - **routes/** — визначення маршрутів API
      - `student.routes.js`
   - **data/** — початкові/тестові дані
      - `students.js`
   - **constants/** — константи проєкту
      - `httpStatus.js`
   - **utils/** — утиліти та допоміжні функції
      - `logger.js`
   - **validators/** — JSON-схеми валідації (AJV)
      - `config.schema.js`
      - `studentBody.schema.js`
      - `studentParams.schema.js`
      - `studentQuery.schema.js`

---

# Технології

* Node.js
* ECMAScript Modules
* AJV
* ESLint
* Prettier

---

