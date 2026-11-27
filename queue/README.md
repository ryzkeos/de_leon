# Event Queue

Register, finish, and claim without standing in line.

## About

Event Queue runs the line for events such as marathons. Admins create events, decide how many booths each event gets from one shared pool, and open registration. Participants sign up, get a ticket number, finish registration, and join on the day. When they finish, their number is queued to a booth. Staff call the next number, mark it claimed, and the ticket leaves the queue. Expired, cancelled, skipped, or removed tickets also leave the queue list. A public board shows who is being served on any device.

Roles: admin (events, booths, users, settings), staff (check in, finish, call tickets at their booth), participant (register and track a ticket).

Ticket flow: issued, registered, joined, finished (queued), claimed. Other end states: expired, cancelled.

## Usage

Needs node 22 or newer.

Backend (port 4010, sqlite file created on first start):

```
cd queue/backend
npm install
cp .env.example .env
npm run seed
npm run dev
```

Edit `.env` before seeding: set `SEED_ADMIN_EMAIL` and a strong `SEED_ADMIN_PASSWORD`.

Frontend (port 6010, proxies `/api` to the backend):

```
cd queue/frontend
npm install
cp .env.example .env.local
npm run dev
```

Open `http://<your_ip>:6010` from any device on the network. Both servers listen on all interfaces and the backend accepts any cors origin. Set `BACKEND_URL` in `.env.local` if the backend runs elsewhere, and `ALLOWED_DEV_ORIGINS` for dev access from other hosts.

First steps: log in as the seeded admin, set total booths in settings, create an event, assign staff to booths, open registration, then start the event.

Production: use https, run `npm run build` in both folders, then `npm start`. Session cookies are HttpOnly and SameSite lax, and are marked secure when the request is https.

## Shared Resources

Backend:
- `src/shared/constants/domain.ts`: roles, statuses, event transitions, timing constants
- `src/shared/types/rows.ts`: database row types
- `src/shared/utils/validation.ts`: zod helpers and shared field rules
- `src/shared/utils/lookups.ts`: get event, booth, ticket, entry or throw not found
- `src/shared/utils/activity_log.ts`: audit log writer
- `src/core/middleware/authentication.ts`: sessions and the `require_user` role check
- `src/core/errors/application_error.ts`: error shape used by every route

Frontend:
- `src/components/common/`: button, icon, fields, modal, confirm dialog, toast, banner, table wrapper, skeleton, empty and error states, marquee, status tag, page and section heads
- `src/components/navigation/` and `src/layouts/`: header, profile menu, section nav, route guard, layouts
- `src/shared/utils/format_text.ts`: title and sentence case helper used by every shared component
- `src/shared/utils/formatters.ts`: date, time, number, name formatters
- `src/shared/hooks/use_async_data.ts`: loading, error, success, and polling
- `src/services/api_service.ts`: one api client, one error type
- `src/styles/tokens.css`: all design tokens, light and dark themes

## Credits

Author: ryzkeos
Published: November 27, 2026

## Version History

- v0.1: first draft with events, booths, tickets, queue, roles, and live board
