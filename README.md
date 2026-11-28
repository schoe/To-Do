# My To-Do

## Personal Note

I'm finally diving into AI and experimenting with vibe coding using Claude. I built this project with very little hands-on coding!

## Project Description

A personal to-do app with due dates, sub-tasks and colored lists. The home screen shows a quick summary
(Today, Scheduled, All, Overdue, Completed) and the tasks for the selected one. It works on phone, tablet and
desktop, in a light or dark theme.

It is a **Spring Boot REST API** with an **Angular** single-page app in front of it. There are no user
accounts: it is a single-user app that keeps your name only for the greeting.

## Features

- **Tasks**: create, edit, delete and complete tasks, with a title, description, due date and optional due
  time.
  - New tasks are due today, 5 minutes from now, by default.
  - The due time uses an iOS-style time wheel.
  - A ticked task fades out instead of vanishing.
- **Sub-tasks**: add, tick off and delete steps inside a task.
- **Lists**: colored groups such as Grocery or Work. You can create, rename, recolor and delete them. Deleting
  a list keeps its tasks.
- **Summary tiles**: Today, Scheduled, All, Overdue and Completed, each with a live count. Click one to filter
  the tasks; the filter is kept in the URL (`/?filter=overdue`).
  - **Overdue** means past the due date, or due earlier today, in the app's time zone.
  - **Completed** lists finished tasks, most recent first, with when each was done.
- **Greeting**: "Hello, {first name}". The app asks for your name once and stores it in the database. Click
  the name to change it.
- **Light and dark theme**: switch with the moon/sun button at the top right. The choice is remembered in the
  browser. The dark colors come from [Color Hunt](https://colorhunt.co/palettes/dark) palettes.
- **Responsive layout**: phone layout with a floating "+" button, tablet layout, and a desktop layout with a
  sidebar.
- **Accessible**: keyboard operable, visible focus, WCAG AA contrast in both themes, and the OS "reduce
  motion" setting is respected.
- **API docs**: every endpoint is documented in Swagger UI.

The full specification is in [SPEC.md](SPEC.md). UI references and wireframes are in [docs/design](docs/design).

## Tech stack

| Area     | Technology                                                                |
| -------- | ------------------------------------------------------------------------- |
| Backend  | Java 25, Spring Boot 4.2 (Web MVC, Data JPA, Validation), Maven, Lombok   |
| Mapping  | MapStruct 1.6                                                             |
| Database | PostgreSQL 17 (default) or in-memory H2, chosen with a Maven profile      |
| Schema   | Flyway migrations; Hibernate only validates the tables                    |
| API docs | springdoc-openapi 3.2 (Swagger UI)                                        |
| Frontend | Angular 22 (standalone components, signals, zoneless), TypeScript 6, RxJS |
| Styling  | Plain CSS with design tokens (no UI library)                              |
| Tests    | JUnit 5, Mockito, MockMvc (backend); Vitest (frontend)                    |

Exact versions are listed in [SPEC.md, section 8.1](SPEC.md).

## Project layout

```
.
├── backend/     Spring Boot API (Maven). Runs on http://localhost:8080
├── frontend/    Angular app. Dev server on http://localhost:4200
├── docs/design  UI reference images and wireframes
├── SPEC.md      Features, API and screens
├── CLAUDE.md    Coding conventions for the project
└── LICENSE
```

## Prerequisites

- **JDK 25.** Running Maven or the tests on an older JDK fails with "class file version 69.0".
- **Node.js 26** and **npm** (the project uses npm 12).
- **PostgreSQL 17**, unless you use the in-memory H2 profile.
- Maven is optional: the backend includes the Maven wrapper (`mvnw` / `mvnw.cmd`).

The Angular CLI doesn't need a global install; `npm start` and `npx ng …` use the project's copy.

## Getting started

### 1. Set up the database (PostgreSQL)

Create a database and a user. The defaults are `tododb` / `todo` / `todo`:

```sql
CREATE USER todo WITH PASSWORD 'todo';
CREATE DATABASE tododb OWNER todo;
```

Flyway creates the tables when the backend starts. You don't need to run any SQL scripts yourself.

To skip PostgreSQL, use the H2 profile (see below). It starts with an empty database every time.

### 2. Configure the backend

Copy the example settings and adjust them if your database differs:

```bash
cd backend
cp .env.example .env
```

| Variable        | Default                                   | Meaning                                                           |
| --------------- | ----------------------------------------- | ----------------------------------------------------------------- |
| `DB_URL`        | `jdbc:postgresql://localhost:5432/tododb` | JDBC URL                                                          |
| `DB_USERNAME`   | `todo`                                    | Database user                                                     |
| `DB_PASSWORD`   | `todo`                                    | Database password                                                 |
| `APP_TIME_ZONE` | the server's time zone                    | IANA zone used for "today" and "overdue", e.g. `America/New_York` |

`.env` is ignored by Git. Environment variables with the same names work too.

### 3. Run the backend

```bash
cd backend
./mvnw spring-boot:run          # PostgreSQL
./mvnw spring-boot:run -Ph2     # in-memory H2, no PostgreSQL needed
```

On Windows use `mvnw.cmd` instead of `./mvnw`.

- The API is at http://localhost:8080/api.
- Swagger UI is at http://localhost:8080/swagger-ui.html.

### 4. Run the frontend

In a second terminal:

```bash
cd frontend
npm install
npm start
```

Open http://localhost:4200. The dev server forwards `/api` requests to the backend on port 8080
(`proxy.conf.json`), so start the backend first.

## Building

```bash
# Backend: runs the tests and builds backend/target/mytodo-0.0.1-SNAPSHOT.jar
cd backend
./mvnw clean package              # PostgreSQL build (tests need PostgreSQL running)
./mvnw clean package -Ph2         # H2 build (tests run on H2)
java -jar target/mytodo-0.0.1-SNAPSHOT.jar

# Frontend: production build in frontend/dist/mytodo/browser
cd frontend
npx ng build
```

The database profile is fixed when the jar is built. A jar built with `-Ph2` always uses H2.

The built frontend calls the API at `/api` on the same host. When you deploy it, serve it from the same origin
as the API, for example behind a reverse proxy that forwards `/api` to the backend.

## Running the tests

```bash
cd backend
./mvnw test          # on PostgreSQL; each test rolls back, so no data is left behind
./mvnw test -Ph2     # on H2

cd frontend
npx ng test --watch=false
```

The backend tests include end-to-end API acceptance tests (`ApiAcceptanceTest`) that check the acceptance
criteria in SPEC.md through every layer.

## API overview

| Method           | Path                                | Purpose                                                                                               |
| ---------------- | ----------------------------------- | ----------------------------------------------------------------------------------------------------- |
| GET, POST        | `/api/todos`                        | List tasks (`?filter=today\|scheduled\|overdue\|all\|completed`, `listId`, `completed`) or create one |
| GET, PUT, DELETE | `/api/todos/{id}`                   | Read, update or delete a task                                                                         |
| PATCH            | `/api/todos/{id}/completed`         | Complete or un-complete a task                                                                        |
| GET              | `/api/todos/summary`                | Counts for the five tiles                                                                             |
| POST             | `/api/todos/{todoId}/subtasks`      | Add a sub-task                                                                                        |
| PUT, DELETE      | `/api/todos/{todoId}/subtasks/{id}` | Update or delete a sub-task                                                                           |
| GET, POST        | `/api/lists`                        | All lists (with task counts) or create one                                                            |
| PUT, DELETE      | `/api/lists/{id}`                   | Rename/recolor or delete a list                                                                       |
| GET, PUT         | `/api/profile`                      | The user's name for the greeting                                                                      |

Errors use one JSON shape: `{ timestamp, status, error, message, fieldErrors[] }`. Details are in
[SPEC.md, section 6](SPEC.md) and in Swagger UI.

## License

This project is licensed under the [MIT License](LICENSE).

Copyright (c) 2026 Song Choe
