# Sports Deck

Build, review and present sports slides.

## About

Sports Deck is a slide app for sports information. Signing in opens the user's own deck. The left navigation shows the slides as a tree grouped by sport, and each slide can be added, edited, deleted and presented. A slide uses a cover, info, grid or summary layout with a template.

New or changed slides stay pending until an admin approves or rejects them, and only approved slides are presented. Admin slides are approved on save. The review tab lists only the pending slides whose sport already exists in the reviewing admin's deck.

The backend still holds the earlier task, subject, schedule and event pages, but the navigation shows only Slides, plus Users for admins. The roles are student, teacher and admin, and the backend enforces the permissions.

## Usage

Run these inside `linked-list`:

- `npm start` runs the app on port 5080.
- `npm run seed` creates the admin.
- `npm run seed:info` adds the demo data, including the sports decks.
- `npm run seed:reset` wipes all data.

Pick a slide in the tree, then edit the sport, title and details. For the info and grid layouts, write one item per line, such as `Players: 5 Per Team`. Admins can add custom templates, which are listed only in the browser that made them.

## Technical notes

The school data is stored in a SQLite file at `backend/data/student_task_tracker.db`, created on the first run. The tables cover the users, the profiles, the programs, the sections, the terms, the subjects, the weekly meetings, the enrollments, the tasks, the subtasks, the events, the activity logs and the slides. Dates are stored in UTC and shown in the time zone set by `App:TimeZoneId`.

The app is C# on .NET Razor Pages over SQLite through Entity Framework Core. The backend folder holds the web app, the database and the JSON API. The frontend folder is a Razor class library with the shared tag helpers, the icons, the design tokens, the styles and the scripts. The app listens on `http://0.0.0.0:5080`, and a JSON API sits under `/api` behind the session cookie.

The shared pieces other systems can reuse are the tag helpers (`ui-button`, `ui-field`, `ui-icon`, `ui-page-head`, `ui-section-head`, `ui-table-wrapper`, `ui-empty-state`, `ui-chip`, `ui-modal`, `ui-image-field`), the `ui-row` Row for same-type children (`justify` defaults to evenly, children expand to fill the parent, a lone child spans the full width, and `wrap` is off by default), the `ui-date-field`, `ui-time-field` and `ui-date-time-field` pickers with their shared popover in `pickers.js` (stored values stay `YYYY-MM-DD`, `HH:mm` and `YYYY-MM-DDTHH:mm`), the `TextFormat.Format` title case rules, the one icon set, the token based styles, the `app.js` behaviors and the backend services.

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

### v0.3 (2026-11-29)

- Made every button, card and stat row fill its parent width with even spacing, including a lone item on mobile.
- Added search to the subjects page with the filter button at the right of the search field.

### v0.4 (2026-11-29)

- Set the default admin to admin@local.com with admin777.
- Added profile photo upload with the new ui-image-field component.
- Moved the navigation to a side bar that becomes a drawer on small screens.
- Added the npm scripts seed, seed:reset and seed:info for the admin, a full wipe and the demo data.

### v0.5 (2026-11-30)

- Redesigned the login and sign up pages with a split layout, an animated task preview and a themed hero.

### v0.6 (2026-12-03)

- Added three slide templates the user picks from, with admins able to add more.
- Made sport, title and details plain inputs and simplified the slide cards.
- Added demo slide decks to the mock data with approved, pending and rejected slides for the review demo.
- Added cover, info, grid and summary slide layouts, with sports decks in the mock data that go cover, info, grid per sport.
- Added a slide tree in the left navigation grouped by sport, with edit and delete icons.
- Expanded the demo decks to nine slides per sport.
- Limited the review list to sports already in the admin's deck.
- Moved the deck and review tabs to the page header and applied a green theme.
- Fixed profile saving for staff and admins without a school number.
