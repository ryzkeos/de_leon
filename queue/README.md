# Event Queue

Join the line from your phone and see your turn live.

## About

Event Queue runs the line for events such as marathons. Admins create events, set how many booths each event has, and open registration. Participants sign up, get a ticket number, finish registration and join on the day. When they finish, they get a queue number such as Q-007 and a booth. Staff call the next number, mark it claimed, and it leaves the queue. Expired, cancelled, skipped or removed tickets also leave the queue list. A public board shows the number now serving at each booth on any device.

The roles are admin, staff and participant, and they are enforced by the backend. The admin owns the events, the booths and the users. The staff check in, finish and call the numbers at their booth. The participant registers and tracks a ticket through its steps: ticket, registered, joined, finished, in queue, claimed. A ticket can also end as expired or cancelled.

Each event has its own booths. Finished participants go to the open booth with the fewest people waiting. When a booth closes, its waiting numbers move to the other open booths. The public board polls the queue, so a screen in the venue stays current without a refresh.

The backend is Fastify over a local SQLite file created on the first start. The frontend is Next with React and TypeScript, and it proxies the api to the backend. Both listen on all interfaces and the backend accepts any cors origin, so another device on the network opens the app at the computer address. Session cookies are HttpOnly and SameSite lax, and they get the Secure flag when the request is https.

The shared resources follow the same split as the other systems: the backend keeps the domain constants, the row types, the zod helpers, the lookups, the activity log writer, the session middleware and the error shape in shared and core folders. The frontend keeps the common components (the justify-content row, the custom date, time and date time pickers, the modal, the fields), the navigation and layouts, the formatters, the async data hook, the api client and the design tokens in shared folders.

## Usage

Needs node 22 or newer.

```
cd queue/backend
npm install
cp .env.example .env
npm run seed
npm run dev
```

Set `SEED_ADMIN_EMAIL` and a strong `SEED_ADMIN_PASSWORD` in `.env` before seeding.

```
cd queue/frontend
npm install
cp .env.example .env.local
npm run dev
```

Open the frontend on port 3000. Log in as the admin, create an event with its booth count, assign staff to the booths, open registration, then start the event.

## Credits

- Author: ryzkeos
- Published: November 27, 2026
- Built with: Next, React, TypeScript, Node.js, Fastify, SQLite, Zod

## Version history

### v0.1 (2026-11-27)

- Added the events, the registration and the ticket flow.
- Added the roles for the admin, the staff and the participant.
- Added the public queue board and the activity log.
- Added the shared components, the design tokens and the light and dark themes.

### v0.2 (2026-11-28)

- Each event has its own booths, and the shared booth pool was removed.
- Queue numbers are shown on the board, the desk and the participant ticket.
- Added the custom date, time and date time pickers and the justify-content rows.
- Added the queue progress steps and the next in line list on each booth.
