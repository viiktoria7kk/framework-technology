# Technology-Framework

Репозиторій для лабораторних робіт з курсу "Фреймворк технології".

## Структура проекту

Кожна лабораторна робота знаходиться у відповідній папці:
- **Лабораторна робота №1** - REST API для управління студентами (Node.js HTTP Server)

## Лабораторна робота №1

### Опис
REST API сервер для управління списком студентів з можливістю виконання CRUD операцій.

### Встановлення та запуск

1. Клонуйте репозиторій:
```bash
git clone git@github.com:viiktoria7kk/framework-technology.git
cd Lab_1
```

2. Встановіть залежності (якщо потрібно):
```bash
npm install
```

3. Створіть файл `.env` для налаштування (обов'язково):
```
PORT=3000
HOSTNAME=localhost
```

4. Запустіть сервер:
```bash
node app.js
```

Сервер запуститься за адресою: `http://localhost:3000`

### Тестування через Postman

#### 1. Отримати всіх студентів
- **Метод:** GET
- **URL:** `http://localhost:3000/students`
- **Фільтр по курсу:** `http://localhost:3000/students?course=2`

#### 2. Отримати студента за ID
- **Метод:** GET
- **URL:** `http://localhost:3000/students/1`

#### 3. Додати нового студента
- **Метод:** POST
- **URL:** `http://localhost:3000/students`
- **Body (JSON):**
```json
{
  "name": "Olena",
  "grades": [5, 5, 4],
  "course": 3
}
```

#### 4. Оновити студента
- **Метод:** PUT
- **URL:** `http://localhost:3000/students/1`
- **Body (JSON):**
```json
{
  "name": "Ivan Updated",
  "grades": [5, 5, 5],
  "course": 3
}
```

#### 5. Видалити студента
- **Метод:** DELETE
- **URL:** `http://localhost:3000/students/1`

### Файл .gitignore

У проекті використовується `.gitignore` для виключення:
- `.env` - файл зі змінними оточення (конфіденційні дані)
- `node_modules/` - залежності
- Логи та системні файли
