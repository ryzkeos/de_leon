# Student Task Tracker

Keep every school task in one place.

## About

Student Task Tracker replaces scattered notes with one system. Students list their tasks, break them into subtasks, set due dates and reminders, link each task to a subject, and see what is late, due today or done. Teachers send one task to every student in a subject. Admins manage users, programs, sections, terms, subjects and read the activity log.

Stack: C# on .NET Razor Pages, SQLite through Entity Framework Core. The backend folder holds the web app, the database and the JSON API. The frontend folder is a Razor class library with the shared tag helpers, icons, tokens, styles and scripts.

## Roles

| Role | Can do |
| --- | --- |
| Student | Own tasks and subtasks, enroll in subjects, schedule, events, profile |
| Teacher | Everything a student sees, assign tasks to a subject's students, manage events |
| Admin | Everything, plus users, roles, programs, sections, terms, subjects, activity log |

Roles are enforced by the backend: page folder policies, `[Authorize]` on page models, and a check of the account on every request. Hidden menu items are only for usability.

## Database

SQLite file at `backend/data/student_task_tracker.db`, created on first run.

| Table | Purpose |
| --- | --- |
| Users | Email, password hash, names, role, active flag, last login |
| Profiles | School number, phone, year level, program, section, department |
| Programs | Degree programs |
| Sections | Program, year level and section name |
| Terms | Name, start and end date, current flag |
| Subjects | Term, code, name, units, color, description, teacher |
| Meetings | Weekly day, start and end time, room per subject |
| Enrollments | Student to subject link |
| Tasks | Owner, subject, title, description, type, priority, status, due, reminder, estimate, score, who assigned it |
| Subtasks | Checklist items of a task |
| Events | School events with start, end, location |
| ActivityLogs | Who did what and when |

Dates are stored in UTC and shown in the time zone set by `App:TimeZoneId`.

## Usage

Requires the .NET 10 SDK.

```
cd backend
dotnet run
```

The app listens on `http://0.0.0.0:5080`. Open it from another device on the same network with `http://<your_ip>:5080`.

First run creates an admin from `Seed:AdminEmail` and `Seed:AdminPassword`. With an empty password a random one is printed once in the console. Sample programs, a term and subjects are added when `Seed:SampleData` is true.

Set values with environment variables, see `backend/.env.example`. Use double underscores, for example `Seed__AdminPassword`.

### API

JSON endpoints under `/api` need the session cookie. CORS allows any origin.

| Endpoint | Purpose |
| --- | --- |
| `GET /api/health` | Health check, no login |
| `GET /api/me` | Current user |
| `GET /api/summary` | Task counts |
| `GET /api/tasks` | Own tasks, filter by `status`, `subjectId` |
| `PATCH /api/tasks/{id}/status` | Change status |
| `GET /api/subjects` | Subjects for the current role |

Cookies are `SameSite=Lax`. A page on another origin can call the API, but the browser only sends the session cookie for same site requests. Cross origin cookie use needs `SameSite=None` and HTTPS.

## Shared resources

Other agents can reuse these. Do not duplicate them.

- Tag helpers (frontend/Components): `ui-button`, `ui-field`, `ui-icon`, `ui-page-head`, `ui-section-head`, `ui-table-wrapper`, `ui-empty-state`, `ui-chip`, `ui-modal`
- `ui-row` is the Row for any wrapper of same-type children. `justify` is start, center, end, between, around or evenly. `wrap` is off by default. Children keep their natural size
- `ui-date-field`, `ui-time-field`, `ui-date-time-field` replace native date and time inputs. Stored values stay `YYYY-MM-DD`, `HH:mm` and `YYYY-MM-DDTHH:mm`. The date-time field fills the time from `default-time` when only a date is picked
- Popover (frontend/wwwroot/js/pickers.js) is the shared portal popover behind the pickers. It flips above, becomes a bottom sheet under 40rem and closes on outside click or Escape without closing a modal under it
- `TextFormat.Format` applies the title case rules to every displayed label
- `Icons` holds the one icon set
- Styles (frontend/wwwroot/css): `tokens.css` holds every color, space, radius and layer, with light and dark themes. `base.css`, `components.css`, `layout.css` use tokens only
- `app.js`: modals, confirm dialog, toasts, theme toggle, profile menu, password reveal, double submit block, marquee
- Services (backend/Services): `PasswordService`, `AppClock`, `ActivityLogger`, `TaskService`, `SelectOptions`, `PageHelpers`, `LoginThrottle`, `UserClaims`

## Credits

- Author: ryzkeos
- Published: November 28, 2026
- Built with: C#, .NET Razor Pages, Entity Framework Core, SQLite

## Version history

### v0.1 (2026-11-28)

- Added accounts with student, teacher and admin roles.
- Added tasks with subtasks, filters, status, priority, reminders and scores.
- Added subjects, weekly schedule, terms, programs and sections.
- Added events, profile, teacher task assignment and the admin activity log.
- Added the JSON API with CORS open to all origins.

### v0.2 (2026-11-28)

- Replaced native date and time inputs with custom date, time and date-time fields.
- Added the Row component and moved button groups, nav, stat cards and card rows to it.
- Hid native browser controls for date, select, number, search and password inputs.
