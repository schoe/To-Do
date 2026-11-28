# SPEC.md — To-Do App

> The "what" and "why". Implementation rules live in `CLAUDE.md`.
> Items marked **[DECISION]** are defaults I proposed; confirm or change them.
> Items marked **TODO** are yours to fill in.
> Workflow: tell Claude "Implement section X of SPEC.md", one section at a time.

## 1. Goal

A personal to-do app where tasks have due dates, sub-tasks, and belong to colored lists (e.g. Grocery, Work). The home screen shows a quick summary (Today / Scheduled / All / Overdue / Completed) and today's tasks. It works well on phone, tablet, and desktop.

<!-- TODO: edit this in your own words -->

## 2. Scope

### In scope (v1)

- Create, view, edit, delete tasks
- Complete / uncomplete a task
- Due date and optional due time
- Sub-tasks (add, complete, delete)
- Lists (create, rename, recolor, delete) and assigning a task to a list
- Summary counts: Today, Scheduled, All, Overdue, Completed
- A Completed view: everything done so far, with when it was done
- Responsive UI (mobile-first, then tablet and desktop)

### Out of scope (for now)

- User accounts / login (there is one user; only their name is stored, for the greeting)
- Notifications (bell icon in the design)
- Top-right menu icon in the design
- Recurring tasks, reminders, sharing, attachments
<!-- TODO: move anything you want into v1 -->

## 3. Terminology

Use these words consistently in UI, API and code.

| Concept                  | UI word  | Code name  |
| ------------------------ | -------- | ---------- |
| A thing to do            | Task     | `Todo`     |
| A step inside a task     | Sub-task | `Subtask`  |
| A colored group of tasks | List     | `TodoList` |

**[DECISION]** The design says both "Notes" and "Task List". We use "Task" for items and "List" for groups. Card counts read "15 tasks", not "15 notes".

## 4. User Stories

- As a user, I can add a task with a title, due date/time and list, so I remember to do it.
- As a user, I can tick a task off, so I can see what's left.
- As a user, I can break a task into sub-tasks (e.g. "Shop for groceries" -> bag, rice, meat).
- As a user, I can see counts for Today, Scheduled, All, Overdue and Completed at a glance, and tap one to filter.
- As a user, I can see everything I have completed so far, most recent first.
- As a user, I can group tasks into colored lists and see how many are done in each.
- As a user, I can edit or delete a task from its "..." menu.
- As a user, I can use the app comfortably on my phone and on my desktop.
- As a keyboard or screen-reader user, I can do everything without a mouse.

## 5. Data Model

### Todo

| Field                 | Type          | Required | Notes                                      |
| --------------------- | ------------- | -------- | ------------------------------------------ |
| id                    | Long          | yes      | generated                                  |
| title                 | String        | yes      | max 200 chars, not blank                   |
| description           | String        | no       | max 2000 chars                             |
| dueDate               | LocalDate     | no       | tasks without a date count only in "All"   |
| dueTime               | LocalTime     | no       | only allowed if `dueDate` is set           |
| completed             | boolean       | yes      | default false                              |
| completedAt           | Instant       | no       | set when completed, cleared when unchecked |
| list                  | TodoList      | no       | many Todos to one TodoList; null = no list |
| subtasks              | List<Subtask> | no       | one Todo to many Subtasks, cascade delete  |
| createdAt / updatedAt | Instant       | yes      | set automatically                          |

### Subtask

| Field     | Type    | Required | Notes                    |
| --------- | ------- | -------- | ------------------------ |
| id        | Long    | yes      | generated                |
| title     | String  | yes      | max 200 chars, not blank |
| completed | boolean | yes      | default false            |
| todo      | Todo    | yes      | parent                   |

### TodoList

| Field                 | Type    | Required | Notes                                                                                     |
| --------------------- | ------- | -------- | ----------------------------------------------------------------------------------------- |
| id                    | Long    | yes      | generated                                                                                 |
| name                  | String  | yes      | max 50 chars, not blank, unique (case-insensitive: "Work" and "work" clash)               |
| color                 | String  | yes      | `#RGB` / `#RRGGBB` hex such as `#F8DDF7`, or a lower-case palette token such as `pink`     |
| createdAt / updatedAt | Instant | yes      |                                                                                           |

**[DECISION]** Deleting a list does NOT delete its tasks; they become list-less.
**[DECISION]** Deleting a task deletes its sub-tasks.
**[DECISION]** Completing every sub-task does NOT auto-complete the parent task. Completing the parent does not change its sub-tasks.
**[DECISION]** Completing an already-completed task keeps its original `completedAt`.

### UserProfile

The app's single user (there are no accounts). Table `user_profile`, at most one row, created the first time a
name is saved.

| Field                 | Type    | Required | Notes                              |
| --------------------- | ------- | -------- | ---------------------------------- |
| id                    | Long    | yes      | generated                          |
| name                  | String  | yes      | max 50 chars, not blank, trimmed   |
| createdAt / updatedAt | Instant | yes      |                                    |

### Derived values (computed by query, never stored)

Save all the date in UTC format in database, but show the date in local time.

"Today" and "now" use the app's configured time zone (`APP_TIME_ZONE`; empty = the server's zone). Due dates
and times are calendar values and are stored exactly as entered.

| Name      | Rule                                                                    |
| --------- | ----------------------------------------------------------------------- |
| Overdue   | open AND (`dueDate` < today OR (`dueDate` = today AND `dueTime` < now)) |
| Today     | open AND `dueDate` = today AND not overdue                              |
| Scheduled | open AND `dueDate` > today                                              |
| All       | every open task (including tasks with no due date)                      |
| Completed | every completed task (listed most recently completed first)             |

Note: in the design, Today 6 + Scheduled 5 + Overdue 3 = All 14, which matches these rules when every task has a date.

Sort order for open tasks: earliest due date first, tasks without a date last; on the same day, tasks without
a time come before timed ones.

## 6. API

Base path: `/api`. JSON only. Documented with Swagger UI at `/swagger-ui.html`.
DTOs: `TodoRequest`, `TodoResponse`, `TodoCompletedRequest`, `SubtaskRequest`, `SubtaskResponse`, `TodoListRequest`, `TodoListResponse`, `SummaryResponse`, `ApiErrorResponse`.

`TodoResponse` also includes `listName` and `listColor`, so task rows can show their list without a second request.

### Tasks

| Method | Path                      | Description                 | Notes                                                                 |
| ------ | ------------------------- | --------------------------- | --------------------------------------------------------------------- |
| GET    | /api/todos                | List tasks                  | query: `filter=today\|scheduled\|overdue\|all\|completed`, `listId`, `completed` |
| GET    | /api/todos/{id}           | Get one task with sub-tasks |                                                                       |
| POST   | /api/todos                | Create                      | 201 + `TodoResponse`; may include initial `subtasks`                  |
| PUT    | /api/todos/{id}           | Update                      | full update of title, description, due date/time, list                |
| PATCH  | /api/todos/{id}/completed | Set completed true/false    | body: `{ "completed": true }`                                         |
| DELETE | /api/todos/{id}           | Delete                      | 204                                                                   |
| GET    | /api/todos/summary        | The five counts             | `{ today, scheduled, all, overdue, completed }`                       |

- All query parameters are optional and combine with AND. With no parameters, every task is returned
  (open and completed).
- `filter` is case-insensitive. An unknown value returns 400.
- `completed` returns completed tasks, most recently completed first. The other filters only match open tasks.
- `TodoRequest.subtasks` is only used on create. `PUT` ignores it; sub-tasks change through their own endpoints.
- Completion only changes through `PATCH .../completed`, never through `PUT`.

### Sub-tasks

| Method | Path                              | Description            |
| ------ | --------------------------------- | ---------------------- |
| POST   | /api/todos/{todoId}/subtasks      | Add a sub-task         |
| PUT    | /api/todos/{todoId}/subtasks/{id} | Update title/completed |
| DELETE | /api/todos/{todoId}/subtasks/{id} | Delete                 |

- `completed` in `SubtaskRequest` defaults to false when omitted (PUT is a full update).
- A sub-task id that belongs to a different task returns 404.

### Lists

| Method | Path            | Description      | Notes                                          |
| ------ | --------------- | ---------------- | ---------------------------------------------- |
| GET    | /api/lists      | All lists        | each includes `taskCount` and `completedCount` |
| POST   | /api/lists      | Create           | 201                                            |
| PUT    | /api/lists/{id} | Rename / recolor |                                                |
| DELETE | /api/lists/{id} | Delete           | tasks are kept (see Data Model)                |

- `taskCount` counts every task in the list, including completed ones.
- There is no `GET /api/lists/{id}`. The single-list screen reads the list from `GET /api/lists`.

### Profile

| Method | Path         | Description        | Notes                                              |
| ------ | ------------ | ------------------ | -------------------------------------------------- |
| GET    | /api/profile | The user's name    | `{ name, updatedAt }`; both null until a name is set |
| PUT    | /api/profile | Set the user's name | body `{ "name": "Jack" }`; creates the row the first time, then updates it |

- DTOs: `ProfileRequest` (`name`: not blank, max 50), `ProfileResponse`.

### Errors

- One JSON shape for all errors: `{ timestamp, status, error, message, fieldErrors[] }`.
- 400 validation failure (with `fieldErrors`), 404 not found, 409 duplicate list name.
- Also 400 for malformed JSON and invalid query or path values, and 404 for unknown paths, all in the same shape.
- Handled in one place (`@RestControllerAdvice`).
- A field error for "due time without due date" is reported on `dueTime`. Sub-task errors use the path, e.g.
  `subtasks[0].title`.

## 7. UI / Screens

Design reference: `docs/design/mobile-reference.png` (mobile only).
Use it for look and feel: rounded cards, pastel colors, generous spacing, circular checkboxes. Behavior is defined by this spec, not the image.

### 7.1 Home screen

- **Header**: "Hello, {first name}" (no trailing comma; only the first word of the saved name, so "Jane Doe"
  shows "Hello, Jane") and a subtitle: "You have work today" when Today or Overdue > 0,
  otherwise "Nothing due today". The name comes from `/api/profile`. With no saved name the greeting is
  "Hello there".
- **Name popup**: asked only once. On the first visit with no saved name, a small dialog ("Welcome! What's your
  name?", placeholder "Jane Doe") opens on any page. Save stores the name in the database. "Not now", Escape or a
  backdrop click skip it for good (remembered in the browser's localStorage, `mytodo.namePromptSkipped`). If the
  profile can't be loaded, the app doesn't ask.
- **Edit name**: the greeting and a small pencil after it are one button, in the Home header and the desktop
  sidebar. Clicking the name or the pencil reopens the popup with the full saved name filled in ("Edit your name",
  with Cancel instead of Not now). A long name is cut off with "…" so the pencil always stays visible. (The
  sidebar greeting no longer links to Home; the tiles do that.)
- **"Lists ›" button** in the header (phone and tablet) opens All Lists. It takes the place of the design's out-of-scope bell and menu icons.
- **Summary tiles** (2x2 on mobile): Today, Scheduled, All, Overdue. Each has an icon, label, count, and its own pastel color. Tapping a tile filters the task list below.
- **Completed tile**: full width under All and Overdue (lavender). Shows completed tasks, most recent first, each with when it was done; a task can be un-ticked from there.
- When a tile's count goes up (a new task due today, a task completed, ...), its edge grows by 1.5px over
  0.5s and shrinks back over another 0.5s, so the change is noticed. This applies to every tile (Today, Scheduled, All,
  Overdue, Completed), not on page load and not when a count goes down. A selected tile's outline thickens
  instead. Skipped with the OS "reduce motion" setting.
- The selected tile has an outline and is kept in the URL (`/?filter=overdue`), so it survives a reload and can be bookmarked. No filter means Today.
- **Task list** titled "Today's Task" (changes to match the selected tile: "Scheduled", "All Tasks", "Overdue", "Completed"). Each row:
  - circle checkbox to complete (or un-complete). The row fades out over 0.5s before the change is sent, so it
    leaves gently instead of vanishing; if the task is still listed afterwards (the save failed, or the page
    shows done tasks too), it fades back in. With the OS "reduce motion" setting the change is sent at once.
  - due date and time (shows "Today", "Yesterday", "Tomorrow", or a date)
  - title
  - for completed tasks, "✓ Done {Today / Yesterday / date}, {time}"
  - "..." menu: Edit, Delete (delete asks for confirmation in a styled dialog)
  - sub-tasks as small checkboxes under the title, each with an × to delete, and an "+ Add Sub-Task" action (inline field; Enter adds, Escape cancels; hidden on completed tasks)
- **Floating "+" button** opens the Add Task form.
- **[DECISION]** The default view shows tasks due today only. Overdue tasks appear when the Overdue tile is selected, and are highlighted (e.g. red date text) wherever they appear.
- Empty messages: Today "Nothing due today. Enjoy!", Scheduled "Nothing scheduled yet.", All "No open tasks. Add one with the + button.", Overdue "Nothing overdue. Nice work!", Completed "Nothing completed yet. Tick off a task and it shows up here."

### 7.2 All Lists screen

- Back arrow and title "All Task List" (no back arrow on desktop).
- One colored card per list: name, "{n} tasks", "{m} Completed" badge, and an arrow icon.
- Tapping a card opens that list's tasks (same task row component as the home screen).
- Includes a way to create a new list (name + color). "+ New list" opens a dialog with a name field and 8 color swatches: Lilac, Periwinkle, Yellow, Green, Pink, Mint, Peach, Gray. A duplicate name shows the server's message in the dialog.
- Empty state: "No lists yet. Create one to group your tasks."

### 7.2b One list (`/lists/:id`)

- Header: back arrow (not on desktop), the list's color dot and name, "Edit" (rename/recolor) and "Delete".
- Tasks in two sections: "To do ({n})", then "Completed ({n})".
- Adding a task here (the + button, or "+ Add task" on desktop) pre-selects this list.
- Deleting asks for confirmation and says how many tasks will be kept without a list. Afterwards the app
  returns to All Lists.
- An unknown or deleted list shows "This list doesn't exist" with a link back to All Lists.
- The browser tab title shows the list name ("Grocery · My To-Do").

### 7.3 Add / Edit task

- Opens as a bottom sheet / full screen on mobile and a modal dialog on desktop.
- Fields: title (required), description, due date, due time, list (dropdown), sub-tasks.
- A new task starts with today's date and the time 5 minutes from now (local time). Near midnight the date
  moves to tomorrow with the time. Both can be changed or cleared before saving.
- Clicking anywhere in the due date field opens the browser's date picker, the same as its calendar icon.
- Clicking the due time field (or its clock button) opens an iOS-style time wheel under the date/time row:
  hour, minute and AM/PM columns (no AM/PM on 24-hour locales) that scroll and snap. The selected value sits in
  the highlighted middle row with earlier values above and later ones below. The time updates as the wheels
  move. Done, Enter or a click outside closes it; Escape closes only the wheel and restores the time it opened
  with. Keyboard: Tab between columns, Arrow Up/Down, Page Up/Down (5), Home, End. Typing in the field still
  works. Picking a time with no due date sets the date to today.
- Validation messages next to each field.
- The title field has focus when the dialog opens. Escape, the × button, Cancel or a click on the backdrop close it.
- Sub-tasks can be entered when creating a task. When editing, they are changed on the task card instead.
- Errors from the server appear at the top of the dialog and next to the matching field.

### 7.4 States (every screen)

- Loading, error (with Retry), and empty (e.g. "Nothing due today. Enjoy!").
- A failed action (complete, delete, sub-task change) shows a dismissible error above the list.

### 7.5 Responsive behavior

- **Mobile-first.** Design for ~360px width first, then enhance.
- Breakpoints (adjust if needed): mobile < 640px, tablet 640-1024px, desktop > 1024px.
  | Element | Mobile | Tablet | Desktop |
  |---|---|---|---|
  | Summary tiles | 2x2 grid, Completed full width below | 1 row of 4, Completed full width below | in a left sidebar (2x2, Completed full width below) |
  | Lists | stacked overlapping cards (as in design) | 2-column grid of cards | listed in the sidebar and as a 3-column grid on the Lists page |
  | Task list | single column | single column, wider rows | main area, max content width ~800px |
  | Add task | floating "+" button, bottom sheet | floating "+" button, modal | "Add task" button in header, modal |
  | Navigation | back arrow between screens | same | sidebar always visible, no back arrow needed |

- Touch targets at least 44x44px on mobile.
- Add hover and keyboard focus styles on desktop.
- Colors, spacing, radii and fonts are defined once as CSS variables (design tokens) and reused everywhere.
- **Before writing UI code**, Claude proposes the tablet and desktop wireframes (text/ASCII is fine) for approval. (Done. All three approved layouts are in `docs/design/wireframes.md`;
  the desktop one is repeated below.)

Approved desktop layout (> 1024px):

```
┌──────────────────────┬─────────────────────────────────────────────────┐
│ Hello, Jack          │   Today's Task                    [+ Add task]  │
│ You have work today  │   ┌─────────────────────────────────────────┐   │
│ ┌────────┐┌────────┐ │   │ ○  📅 Today ⏱ 4:50 PM                ⋯ │   │
│ │Today  6││Sched. 5│ │   │    Project retrospective                │   │
│ └────────┘└────────┘ │   └─────────────────────────────────────────┘   │
│ ┌────────┐┌────────┐ │        (main area: max ~800px, centered)        │
│ │All   14││Overdue3│ │                                                 │
│ └────────┘└────────┘ │                                                 │
│ ┌──────────────────┐ │                                                 │
│ │Completed       9 │ │                                                 │
│ └──────────────────┘ │                                                 │
│ MY LISTS             │                                                 │
│ ● Grocery     7/15   │                                                 │
│ + New list           │                                                 │
│ All lists ›          │                                                 │
└──────────────────────┴─────────────────────────────────────────────────┘
```

- On wide screens the sidebar and the main area stay together as one centered block (at most sidebar + ~800px
  wide), as in `docs/design/desktop-reference.png`, instead of the sidebar sitting at the far left edge.
- The sidebar list rows show completed/total (e.g. "7/15"). The open list is highlighted. "+ New list" creates
  a list and opens it.
- Clicking a sidebar tile from any page opens Home with that filter.
- The sidebar counts update as soon as a task or list changes.

### 7.6 Routes

| Path                | Screen                                                         |
| ------------------- | -------------------------------------------------------------- |
| `/`                 | Home (`?filter=today\|scheduled\|all\|overdue\|completed`)     |
| `/lists`            | All Lists                                                      |
| `/lists/:id`        | Tasks in one list                                              |
| anything else       | redirects to `/`                                               |

### 7.7 Design tokens

Exact values are in `frontend/src/styles.css`. Tile colors are sampled from the design. Accent, danger and
green were adjusted to meet WCAG AA contrast.

| Token                   | Used for                   | Value                      |
| ----------------------- | -------------------------- | -------------------------- |
| `--color-today`         | Today tile                 | `#b4c4ff` periwinkle       |
| `--color-scheduled`     | Scheduled tile             | `#fff38a` yellow           |
| `--color-all`           | All tile                   | `#cff2e5` mint green       |
| `--color-overdue`       | Overdue tile               | `#ffc2f2` pink             |
| `--color-completed`     | Completed tile             | `#e4dbff` lavender         |
| `--color-accent`        | "+" button, links, focus   | `#2563eb` blue (5.2:1 with white) |
| `--color-danger`        | overdue dates, errors      | `#c5221f` red              |
| `--color-text`          | body text                  | `#1c1c28`                  |
| `--color-text-muted`    | secondary text             | `#6b6b7b`                  |
| `--color-surface`       | task cards, empty states   | `#f3f6fd`                  |
| `--color-border-strong` | form-field borders         | `#8a94ad` (3:1 with white) |
| `--list-green`          | Green list color           | `#4caf7d`                  |

- Font: the system font stack (`system-ui`, Segoe UI, Roboto, ...). The design looks like Lato; using it
  would mean loading it from Google Fonts or bundling it.
- **Light and dark theme.** Light is the default (the OS setting is not used). A toggle button at the right
  end of every page header (on desktop, next to "+ Add task") shows a crescent moon in the light theme and a
  sun in the dark theme; clicking it switches. The choice is remembered in the browser (localStorage
  `mytodo.theme`) and applied before the app loads, so there is no light flash.
- Dark colors are the `:root[data-theme='dark']` tokens in `styles.css`, taken from Color Hunt dark palettes
  (colorhunt.co/palettes/dark). Base palette `#1A1A2E #16213E #0F3460 #E94560`: background `#1A1A2E`, cards
  `#16213E`; text `#EEEEEE`, accent `#90B8F8` (dark text on filled buttons).
- In dark mode each summary tile takes a darker Color Hunt color of its own hue, with light text: Today
  `#205295`, Scheduled `#735F32`, All `#285A48`, Overdue `#88304E`, Completed `#533483`. List cards keep the
  list's own (pastel) color with dark text (`--color-on-pastel`) in both themes.
- Dialogs have a 2px `#7077A1` border in dark mode so they stand out from the dimmed page.
- All dark colors meet the same contrast rules (checked: text 12-14.7:1, tiles 5.3-8.3:1, field borders 3.2:1).
- On desktop the task heading row ("Today's Task", "+ Add task", theme toggle) lines up with "Hello" in the
  sidebar.
- Favicon: a person in front of a checklist on the accent blue (`public/favicon.svg`, with `favicon.ico` and
  `apple-touch-icon.png` fallbacks).

<!-- TODO: font choice (system font for now) -->

## 8. Non-Functional Requirements

- Backend: service-layer unit tests; controller tests for each endpoint; validation covered by tests. (97 tests,
  including repository tests against local Postgres.)
- End-to-end API acceptance tests (`ApiAcceptanceTest`) check the API acceptance criteria in section 10 through
  every layer against local Postgres, with a clock fixed in 2099. A rebuild can be checked by running them.
- Frontend: service tests with mocked HTTP; components with logic are tested. (154 tests.)
- Basic accessibility: labels on inputs, keyboard operable, visible focus, sufficient contrast, `aria-label` on icon-only buttons.
  - Text contrast at least 4.5:1, form-field borders at least 3:1.
  - Dialogs return focus to the button that opened them. Confirm dialogs focus Cancel first.
  - "Skip to content" link on desktop.
  - The OS "reduce motion" setting is respected.
  - Overdue is also announced as text, not only shown in red.
- Works in current Chrome, Firefox, Safari, Edge.

### 8.1 Versions used

The build files pin these, and a rebuild should use the same ones. `frontend/package-lock.json` holds the
exact frontend tree.

| Area      | Item                         | Version |
| --------- | ---------------------------- | ------- |
| Backend   | JDK                          | 25 |
|           | Spring Boot (parent)         | 4.2.0 |
|           | Maven (wrapper)              | 3.10.2 (wrapper 3.3.4) |
|           | MapStruct                    | 1.6.3 |
|           | lombok-mapstruct-binding     | 0.2.0 |
|           | springdoc-openapi            | 3.2.1 |
|           | Lombok, Hibernate, PostgreSQL driver, Jackson | managed by Spring Boot 4.2.0 |
|           | Flyway                       | 12.11.0 (managed) |
| Database  | PostgreSQL                   | 17 (default Maven profile) |
|           | H2 (`-Ph2`, in memory)       | 2.5.252 (managed) |
| Frontend  | Node                         | 26.13.1 |
|           | npm (`packageManager`)       | 12.2.3 |
|           | Angular (core, CLI, build)   | 22.3.0 |
|           | TypeScript                   | 6.0.3 |
|           | RxJS                         | 7.8.2 |
|           | Vitest                       | 5.1.2 |
|           | jsdom                        | 31.0.1 |

## 9. Build Order (suggested)

All steps are done.

1. Backend: `TodoList` and `Todo` CRUD (model, repository, DTOs, mapper, service, controller). ✅
2. Backend: sub-tasks, then `/api/todos/summary` and the `filter` query parameter. ✅
3. Frontend: app shell, routing, design tokens, API services. ✅
4. Frontend: Home screen (mobile layout). ✅
5. Frontend: Add/Edit task, sub-tasks. ✅
6. Frontend: Lists screens. ✅
7. Frontend: tablet and desktop layouts. ✅
8. Polish: empty/error states, accessibility pass. ✅
9. Completed tile and view (added later). ✅

## 10. Acceptance Criteria

- [x] Creating a task with an empty title is rejected with 400 and a field error.
- [x] `dueTime` without `dueDate` is rejected.
- [x] Completing a task removes it from Today/Scheduled/Overdue/All counts and sets `completedAt`.
- [x] A task due yesterday counts as Overdue and not as Today.
- [x] Summary counts match what the filtered lists return.
- [x] Deleting a list keeps its tasks; deleting a task removes its sub-tasks.
- [x] Every endpoint appears in Swagger UI (`/swagger-ui.html` loads; all 9 paths are in `/v3/api-docs`) and works (each was called during testing).
- [x] Home screen is usable at 360px, 768px and 1280px widths with no horizontal scrolling (checked at 375px, 768px and 1280px).
- [x] Loading, error and empty states exist on every screen.
- [x] Completed tasks are listed under the Completed tile, most recent first, and the Completed count matches.
- [x] With no saved name, a popup asks for it once; after saving, the greeting reads "Hello, {name}" with no
  trailing comma, using the first name only. After "Not now" it reads "Hello there" and the popup doesn't return.
- [x] Clicking the greeting name or its pencil lets the user change their name; a long name never hides the pencil.

## 11. Open Questions

Answered (built with these answers; change them here if you disagree):

- Should Overdue tasks also show in the default "Today" list, or only under the Overdue tile? **Only under Overdue.**
- Is a task due today with a time that has passed "Overdue" immediately? **Yes.**
- Do you want tasks without a due date at all? **Yes; they appear in All only.**
- Greeting name: hardcode, make it configurable, or remove it until accounts exist? **Asked once in a popup and
  stored in the `user_profile` table (`/api/profile`).**
- Exact colors? **Chosen; see 7.7.**
- Schema management: Hibernate `ddl-auto=update` while learning, or Flyway from the start? **Flyway
  (`db/migration`), with Hibernate `ddl-auto=validate`. The existing database was baselined at V1.**
- Which databases? **PostgreSQL (default) and in-memory H2, chosen with a Maven profile (`-Ph2`). MySQL was
  left out.**

Still open:

- Font: keep the system font, or use Lato like the design?
- Should the backend get `GET /api/lists/{id}`, or is reading it from `GET /api/lists` fine?
