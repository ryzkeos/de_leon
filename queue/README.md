# Event Queue

Register, finish, and claim without standing in line.

## About

Event Queue runs the line for events such as marathons. Admins create events, set how many booths each event has, and open registration. Participants sign up, get a ticket number, finish registration and join on the day. When they finish, their number is queued to a booth. Staff call the next number, mark it claimed, and the ticket leaves the queue. Expired, cancelled, skipped or removed tickets also leave the queue list. A public board shows who is being served on any device.

The roles are admin, staff and participant, and they are enforced by the backend. The admin owns the events, the booths and the users. The staff check in, finish and call the tickets at their booth. The participant registers and tracks a ticket.

A ticket moves through issued, registered, joined, finished and claimed, and it can also end as expired or cancelled. Each event has its own booths with no shared limit, and each event has one shared line. A finished participant takes the next queue number, and any open booth that is free calls the lowest waiting number, so no booth sits idle while another has a backlog. Closing a booth changes nothing for the people in line. The queue shows an estimated wait that comes from the average time the booths took to serve the last claimed numbers, and a ticket that staff skip or remove keeps its original place when it is put back. The header carries the Event Queue logo, which also serves as the browser tab icon. The login and sign up pages share a split layout with a live board preview. The profile page lets every user edit their details and email and upload a photo. The photo is cropped to a square in the browser, stored in the database, and shown in the header and on the profile. Participants see a completion meter for the details they need before they can register.

Rows of buttons, navigation items and cards span the full width of their parent, and tables placed side by side keep the same height. The public board is a live list with one row per booth that shows the number being served and the next numbers in line. It polls the queue, so a screen in the venue stays current without a refresh.

The backend listens on port 4010 over a local SQLite file created on the first start, and the frontend listens on port 6010 and proxies the api to the backend. Both listen on all interfaces and the backend accepts any cors origin, so another device on the network opens the app at the computer address. The session cookies are HttpOnly and SameSite lax, and they get the Secure flag when the request is https. The seed script creates the admin from the seed admin email and a strong password.

The shared resources follow the same split as the other systems: the backend keeps the domain constants, the row types, the zod helpers, the lookups, the activity log writer, the session middleware and the error shape in shared and core folders, and the frontend keeps the common components, the navigation and layouts, the formatters, the async data hook, the api client and the design tokens in shared folders.

## Credits

- Author: ryzkeos
- Published: November 28, 2026
- Built with: React, TypeScript, Next.js, Node.js, Fastify, SQLite, Zod

## Version history

### v0.1 (2026-11-27)

- Added the events, the shared booth pool, the registration and the ticket flow.
- Added the roles for the admin, the staff and the participant.
- Added the public queue board and the activity log.
- Added the shared components, the design tokens and the light and dark themes.

### v0.2 (2026-11-28)

- Gave each event its own booths and used the queue numbers on the board.
- Added the queue-first screens and the queue steps.
- Added the custom date and time pickers and the justified row layout.

### v0.3 (2026-11-28)

- Rows of buttons, navigation items and cards now span the width of their parent on every screen size.
- Added the same height table rows, the table height limits and the page counter on the users table.
- Redesigned the profile page with photo upload, editable email, a completion meter and a save bar.

### v0.4 (2026-11-29)

- Added `npm run seed` for the admin, `npm run seed:info` for mockup data and `npm run seed:reset` to wipe the database.
- Redesigned the profile page with a photo banner and editable cards for each group of details.
- Redesigned the live board as a row list with a summary line and a live clock.

### v0.5 (2026-11-29)

- Changed the queue to one shared line for each event, where any free booth calls the lowest waiting number.
- Added the estimated wait and the people ahead on the participant ticket.
- A ticket that staff put back in the queue keeps its original queue number.
- Reworked the live board to show the next numbers in line and the number each booth is serving.

### v0.6 (2026-11-30)

- Added the new logo in the header and as the browser tab icon on a rounded background.
- Redesigned the login and sign up pages with a split layout.
- Added a back button on the live board and made the booth cards and board rows keep a fixed height while serving.
- Named the mockup booths, such as Photo Booth and Medal Booth, and removed the waiting numbers from the finished mockup event.
