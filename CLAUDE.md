# CLAUDE.md

## Project Overview

To-Do app. Spring Boot REST API + Angular SPA.
See `SPEC.md` for features and requirements.
UI reference images and the approved mobile/tablet/desktop wireframes (`wireframes.md`) are in the `docs/design` folder.

Status: all build-order steps in SPEC section 9 are done (backend, Home, Add/Edit, Lists, tablet/desktop
layout, polish/accessibility), plus the Completed view. Git repository on `main`, no remote yet.

## Repo Layout

```
root/
├── backend/              # Spring Boot (Maven)
│   ├── .env              # local secrets, gitignored (copy from .env.example)
│   └── .env.example
├── frontend/             # Angular
│   ├── proxy.conf.json   # dev proxy: /api -> http://localhost:8080
│   └── public/           # favicon.svg, favicon.ico, apple-touch-icon.png
├── docs/design           # UI reference images
├── .claude/launch.json   # "backend" and "frontend" dev servers for the Claude preview
├── CLAUDE.md
├── SPEC.md
└── SKILL.md              # (not added yet) copy into .claude/skills/<name>/ when ready to use
```

## Tech Stack

| Area     | Choice                                                         |
| -------- | -------------------------------------------------------------- |
| Backend  | Spring Boot 4.2.0, Java 25, Maven, Lombok                      |
| Database | PostgreSQL 17 (local, default) or in-memory H2, via Maven profile |
| Schema   | Flyway migrations (`db/migration`); Hibernate only validates    |
| Mapping  | MapStruct 1.6.3 (Entity <-> DTO), with lombok-mapstruct-binding |
| API docs | Swagger / OpenAPI via springdoc-openapi 3.2.1                  |
| Frontend | Angular 22, TypeScript 6 (strict), Vitest (CLI default runner) |
| Styling  | Plain CSS with design tokens (no Angular Material)             |

## Backend Conventions

Base package: `com.debugallnight.mytodo`

Layers are separated by package:

```
com.debugallnight.mytodo
├── controller/   # REST endpoints only. No business logic. Also GlobalExceptionHandler.
├── service/      # Business logic. Transaction boundaries live here.
├── exception/    # Custom exceptions thrown by services (ResourceNotFoundException, DuplicateResourceException).
├── repository/   # Spring Data JPA interfaces, TodoSpecifications, projections.
├── dto/          # Request/response objects. Never expose entities. Also the DueTimeRequiresDueDate constraint.
├── model/        # JPA entities, plus domain values (TodoFilter, TodoSummary, TodoListWithCounts).
├── mapper/       # MapStruct mappers (Entity <-> DTO).
└── config/       # Swagger, Clock (time zone), web config.
```

Rules:

- Controller -> Service -> Repository. Controllers never call repositories directly.
- Service never works with dto directly.
- Controllers accept and return DTOs only, never entities.
- Use MapStruct for all DTO/entity conversion. No hand-written mapping code.
- Annotate controllers with Swagger/OpenAPI annotations.
- Validate request DTOs with Jakarta Validation (`@Valid`).
- Use Lombok for logging and constructor required fields.

How these rules are applied (keep following the same patterns):

- **Create / update flow:** the controller maps the request DTO to a *transient entity* with the mapper and
  passes it (plus ids such as `listId`) to the service. To apply changes, the service loads the managed entity
  and calls the mapper's `copyEditableFields(source, @MappingTarget target)`, an entity-to-entity MapStruct
  method, so no mapping is hand-written and the service never sees a DTO.
- **Mappers** use `unmappedTargetPolicy = ReportingPolicy.ERROR`, so every target field must be mapped or
  explicitly ignored.
- **Derived categories** (Today, Scheduled, Overdue, All, Completed) are JPA `Specification`s in
  `TodoSpecifications`. The filtered list and the summary counts use the same specification, so they always
  agree.
- **Errors:** throw `ResourceNotFoundException` (404) or `DuplicateResourceException` (409), both in `exception/`, from services.
  `GlobalExceptionHandler` extends `ResponseEntityExceptionHandler` so every error, including Spring MVC's own,
  uses the single `ApiErrorResponse` shape `{ timestamp, status, error, message, fieldErrors[] }`.
- **Avoid N+1 queries:** list and detail queries use `@EntityGraph(attributePaths = {"list", "subtasks"})`.
  `spring.jpa.open-in-view=false`, so everything a response needs must be loaded inside the service.
- **Query params:** `filter` is the `TodoFilter` enum; `WebConfig` makes it case-insensitive (`?filter=today`).

## Dates and times

- Moments in time (createdAt, completedAt): `Instant` -> `timestamptz`, stored as UTC.
- Calendar concepts (dueDate, dueTime): `LocalDate` / `LocalTime`.
- "Today" and "Overdue" are computed using the app's configured time zone, not the database or server default.
- Never use `java.util.Date` or `LocalDateTime` for new fields.
- The time zone comes from `app.time-zone` (env `APP_TIME_ZONE`, an IANA id such as `America/New_York`).
  Empty means the server's default zone. Services get "now" from the injected `Clock` bean, never from
  `LocalDate.now()` without it, so tests can use a fixed clock.
- **Do not set `spring.jpa.properties.hibernate.jdbc.time_zone`.** It shifts `LocalDate`/`LocalTime` values
  by the JVM's UTC offset on save (a task due today at 23:59 became overdue). `Instant` is stored as UTC
  without it.
- The frontend shows dates in the browser's local time and uses the same Overdue rule as the backend
  (`todo-dates.ts`).

## Frontend Conventions

When unsure about Angular best practices, use the current official docs at angular.dev.

### Angular style

- Use standalone components only. No NgModules.
- Use signals (`signal`, `computed`, `effect`) for component state. Avoid manual subscriptions where a signal or the `async` pipe works.
- Use the built-in control flow (`@if`, `@for`, `@switch`), not `*ngIf` / `*ngFor`.
- Use `inject()` for dependency injection instead of constructor parameters.
- Use `input()` / `output()` functions instead of `@Input` / `@Output` decorators.
- Use TypeScript strict mode. No `any`; define interfaces for all API data.
- Follow the Angular style guide for file names (`todo-list.component.ts`). `angular.json` is configured so
  `ng generate` keeps the `.component` / `.service` suffixes. (The root `app.ts` keeps the CLI default name.)
- Components use `ChangeDetectionStrategy.OnPush`. The app is zoneless.
- Pages load data with `rxResource` (from `@angular/core/rxjs-interop`). Check `error()` before reading
  `value()`, and use `hasValue()`.
- Route params and query params bind to inputs (`withComponentInputBinding()`).

### Folder structure (under frontend/src/app)

- `core/` singleton services, interceptors, app-wide config
  - `api/api-error.ts` turns HTTP errors into user messages and per-field errors
  - `theme/` `ThemeService` (light/dark, sets `data-theme` on `<html>`, saved in localStorage) and
    `theme-toggle/` (moon/sun button at the right end of each page header)
  - `profile/` `ProfileService` (the user's name from `/api/profile`, the greeting, and whether the name popup
    is open), `name-dialog/` (asked once on the first visit; "Not now" is kept in localStorage) and
    `greeting-button/` (the greeting with the first name plus a pencil, one button that reopens the popup)
  - `confirm/confirm.service.ts` styled confirm dialog (use instead of `window.confirm`)
  - `data/data-sync.service.ts` tells the sidebar and pages to reload after any change
  - `layout/` `LayoutService` (desktop breakpoint as a signal) and the desktop `sidebar/`
- `features/` one folder per feature (e.g. `features/todos/`), each containing its components, service and models
  - `todos/` Home page, task row, add/edit dialog, summary tiles, `TodoActions`, date helpers
  - `lists/` All Lists page, single-list page, list card, list dialog, list colors
- `shared/` reusable "dumb" components, pipes, directives
  - `confirm-dialog/`, `directives/modal-dialog.directive.ts`, `validators/not-blank.validator.ts`
  - `directives/open-picker-on-click.directive.ts`: put `appOpenPickerOnClick` on a date input so a click
    anywhere in it opens the browser's picker
  - `time-wheel/`: iOS-style time wheel (dumb; `value` "HH:mm" in, `valueChange`/`closed` out). The browser's
    own time picker can't be styled, so the task form uses this instead and hides Chrome's clock icon

### Components

- Small, single-purpose components. Split when a template gets long.
- "Smart" components (pages) fetch data and hold state. "Dumb" components get data via `input()` and report back via `output()`.
- Every list/page handles three states: loading, error, and empty.
- Task actions (complete, delete, sub-tasks, add/edit form) live in `TodoActions`. Provide it per page
  (`providers: [TodoActions]`) instead of copying the logic.
- After any change to tasks or lists, call `DataSync.changed()`. Components that show data register with
  `DataSync.onChange(...)` to reload, which keeps the sidebar counts in step with the page.
- **Dialogs** are a native `<dialog appModalDialog (dismissed)="...">`, shown by rendering the component with
  `@if`. The directive opens it as a modal, handles Escape and backdrop clicks, and returns focus to the
  element that opened it. Put `autofocus` on the first field (or on Cancel in a confirm dialog).
- Structure that differs on desktop (sidebar vs. header and tiles) uses `LayoutService.isDesktop()`. Purely
  visual differences use CSS media queries.
- The Home filter lives in the URL (`/?filter=overdue`), parsed with `parseTodoFilter`. Default is `today`.

### API calls

- Components never use `HttpClient` directly. All HTTP goes through a service in the feature folder (e.g. `todo.service.ts`).
- Types mirror the backend DTOs (`TodoRequest`, `TodoResponse`).
- API base URL comes from environment config, not hardcoded.
- In dev, use a proxy (`proxy.conf.json`) to forward `/api` to the Spring Boot backend, which avoids CORS problems.

### Forms

- Use Reactive Forms (`FormGroup`, `FormControl`) with validators that match the backend rules.
- Show validation messages next to the field.
- Use the `notBlank` validator where the backend uses `@NotBlank`. Show server field errors (from a 400)
  next to the matching field too.
- A `<form>` without `[formGroup]` does not emit `(ngSubmit)`; use `(submit)` with `preventDefault()`.

### Styling

- Plain CSS with shared variables. Design tokens (colors, spacing, radii, fonts) are defined once in
  `src/styles.css` and reused everywhere.
- Two themes: light (`:root`) and dark (`:root[data-theme='dark']`). Never hard-code a color in a component; use
  a token so both themes work. Summary tiles use `--color-on-tile` / `--color-tile-icon-bg` (dark tiles with
  light text in the dark theme); list cards use `--color-on-pastel`; text on a danger fill uses
  `--color-danger-contrast`; dialogs use `border: 2px solid var(--color-dialog-border)` (transparent in light).
  The dark theme is a neutral near-black (`#0a0a0a`) with gray surfaces. Check new colors for contrast in both themes.
- Responsive by default. Keep styles inside the component's own stylesheet.
- Breakpoints: mobile < 640px, tablet 640-1024px, desktop > 1024px (`DESKTOP_QUERY` in `layout.service.ts`).
- Accessibility rules:
  - Text needs at least 4.5:1 contrast (WCAG AA); form-field borders and other component edges need 3:1.
  - Use `--color-border-strong` for input borders. `--color-border` is only for decorative separators.
  - Touch targets are at least 44px (`--touch-target`).
  - Icon-only buttons need an `aria-label`.
  - Keep the visible `:focus-visible` outline.
  - Motion respects `prefers-reduced-motion`.

### Testing

- Use the test runner the Angular CLI generates by default.
- Test services (with mocked HTTP) and any component with logic. Don't test pure markup.
- Run once with `ng test --watch=false`.
- In tests, mock `ConfirmService.ask` rather than `window.confirm`. Use `setup(false)` plus `detectChanges()`
  when a request is deliberately left pending, because `whenStable()` would never resolve.

## Commands

```bash
# Backend (run from /backend). Needs JDK 25; an IDE running Maven or tests on JDK 21 fails with
# "class file version 69.0".
./mvnw spring-boot:run      # start API on :8080 with PostgreSQL (Swagger UI: /swagger-ui.html)
./mvnw spring-boot:run -Ph2 # same, on an in-memory H2 database (starts empty every time)
./mvnw test                 # run tests on PostgreSQL (needs Postgres running)
./mvnw test -Ph2            # run tests on H2, no Postgres needed
./mvnw clean package        # build

# Frontend (run from /frontend). Node lives in D:\dev\tools\node-v26.13.1-win-x64; add it to PATH.
npm install
ng serve                    # dev server on :4200, proxies /api to :8080
ng test --watch=false       # unit tests (Vitest)
ng build                    # production build
```

- After a backend change, restart the running backend (including one started from the IDE). Otherwise the
  frontend calls the old API.
- `ng serve` only picks up new files in `public/` after a restart.

## Database

- PostgreSQL runs locally (not in Docker) on port 5432.
- Database: `tododb`, user: `todo`, password: `todo` (local dev only).
- Connection: `jdbc:postgresql://localhost:5432/tododb`
- Postgres must be running before starting the backend. If the app fails with "connection refused", check the service first.
- Claude must not create/drop databases or run destructive SQL without asking.
- **Database profiles** (Maven `-P`): `postgres` (default) and `h2`. Each profile adds its JDBC driver and sets
  `db.profile`, which resource filtering writes into `spring.profiles.active=@db.profile@`. PostgreSQL settings
  are in `application.properties`; `application-h2.properties` overrides them (in-memory, PostgreSQL mode,
  `DATABASE_TO_LOWER`, `DEFAULT_NULL_ORDERING=HIGH`). The resources plugin uses `overwrite=true`, so switching
  profiles works without `clean`. MySQL was considered and left out.
- IntelliJ rebuilds `target/classes` with the profiles ticked in its Maven tool window, and can overwrite a
  command-line `-Ph2` build. If the log says `profile is active: "postgres"` when H2 was wanted, tick `h2` there
  (or rerun the Maven command).
- **Schema changes go through Flyway.** Add a new file `backend/src/main/resources/db/migration/V<n>__<what>.sql`;
  never edit a migration that has already run. The SQL must run on both PostgreSQL and H2 (PostgreSQL mode).
  `ddl-auto=validate`, so Hibernate fails at startup if an entity and the tables disagree.
- The local `tododb` was created by Hibernate before Flyway; it was baselined at version 1
  (`baseline-on-migrate`), so `V1__create_schema.sql` never ran there. V1 matches that schema exactly. A
  pre-Flyway backup is in Claude's scratchpad (`tododb-before-flyway.sql`) and may be cleaned up by the OS.
- Credentials come from env vars `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `APP_TIME_ZONE`, or from
  `backend/.env` (gitignored; template in `backend/.env.example`). The `.env` file is found whether the app runs
  from `backend/` or the repo root.
- "Unable to determine Dialect without JDBC metadata" means the database login failed. Look further up the log
  for the real cause (e.g. `password authentication failed`).
- `ApiAcceptanceTest` (`@SpringBootTest` + MockMvc) covers SPEC section 10 end to end against the local `tododb`
  (or H2 with `-Ph2`).
  It replaces the `Clock` with a movable one set to 2099, rolls back each test, and compares counts before and
  after, because the database holds the user's real tasks. Keep it in step when the API or its rules change.
- `TodoRepositoryTest` runs against the local `tododb` (or H2 with `-Ph2`). Each test rolls back and uses a far-future date, so no
  data is left behind and existing rows don't interfere.
- When testing by hand, prefix test data with `UI check` and delete it afterwards. The database holds the
  user's real tasks.

## Workflow Rules

- Make small, focused changes. Explain the plan before large edits.
- Run the relevant tests/build after changing code and report the result.
- Ask before adding new dependencies.
- Do not change the folder structure or layering without asking.
- Check UI changes in the browser at 375px, 768px and 1280px, including keyboard use, not just in unit tests.
- Keep SPEC.md in sync when behavior or the API changes.

## Do Not

- Do not commit secrets or credentials. Use environment variables.
- Do not edit generated files (e.g. `target/`, `node_modules/`, MapStruct generated classes).
- Do not use `window.confirm` / `alert`; use `ConfirmService`.
- Do not stop or restart the user's own running backend without asking.
