# De Leon

Six systems: the Array parking system, the Stack sports information system, the Queue event system, the Linked List student task tracker, the Court Finder court booking app and the Tree sports delegation app.

This release on main ships the Array, the Stack, the Queue and the Tree. The Court Finder and the Student Task Tracker stay on develop until they are finished.

## About

This repository holds six systems for the De Leon section.

The Array project is ParkWise, a slot based parking management app for a multi level parking facility. The dashboard shows every slot, a free slot opens the entrance dialog to issue a ticket, and an occupied slot opens the exit dialog to take payment and release the slot. The vehicle type comes from the area of the slot, the payment supports cash, card and e-wallet, and the income reports cover each floor, vehicle type, payment method and attendant. Managers set up the levels, the areas, the slots and the rates, while admins manage the staff accounts. The custom date, time and select pickers and the shared Row layout are used across the pages. It lives in the array folder.

The Stack project is the Sports Information System. Visitors drill down from a sport to its teams, then to a team's players and matches, and finally to a player's profile. The standings are calculated from the final match results, admins add and edit the sports, the teams, the players and the matches with pictures, and users sign up with a name, an email and a password and can set a profile photo. It lives in the stack folder.

The Queue project is Event Queue. Admins create events, set the booths of each event and open registration, participants sign up and get a ticket number, and on the day the staff call the next number to a booth and mark it claimed. A public board shows who is being served on any device. It lives in the queue folder.

The Linked List project is the Student Task Tracker. Students keep their school tasks, subtasks, subjects and schedule in one place, teachers send tasks to a whole subject, and admins manage users, terms, programs and sections. It lives in the linked-list folder and is built with C# on .NET Razor Pages over SQLite.

The Array, Stack and Queue projects use the same shape. The backend is Node and Express with TypeScript over a local SQLite file, the frontend is React, TypeScript and Vite, and the roles are enforced by the backend only. The frontend proxies the api and the uploads to the backend, so another device on the same network needs one address only, and private network origins are allowed by default.

The Court Finder project is a court discovery and booking app. Visitors browse the courts by sport, court type, surface, price and rating, open a court for the gallery, the amenities, the opening hours, the reviews and the live availability, and book a slot. Court owners keep the photos, the amenities and the opening hours, and read the bookings. Users keep the favorites, the bookings and the profile. The frontend is React, TypeScript and Vite, the backend is Node and Express with TypeScript over a local SQLite file, and the interface carries a light and a dark theme. It lives in the graph folder.

The Tree project is Sports Delegation. It shows the IT Olympics as a tree of seven levels: the event, the type of sport, the sport, the division, the role, the player and the stat. Users open a sport, then a role, see every player of that role with the stats, and pick the players who represent them, up to the slots of the role. It has accounts, a profile popout in the header, an avatar upload, a dark and a light theme, and it runs on plain Node 22 with no package install. It lives in the tree folder.

## Credits

- Author: ryzkeos
- Published: November 28, 2026
- Part of the Arkeos ecosystem
- Built with: React, TypeScript, Vite, Node.js, Express, SQLite, node:sqlite, Next.js, Zod, C#, .NET Razor Pages, Entity Framework Core, Leaflet, Better-SQLite3, Multer, JWT

## Version history

### v1.0.0 (2026-11-30)

- Released ParkWise, the Sports Information System, Event Queue and Sports Delegation together as v1.0.0.

### v0.1 (2026-11-27)

- Added the Sports Information System with the sports, the teams, the players, the matches, the standings, the search, the accounts, the profile photos and the admin tools.
- Added the Parking System with the roles, the tickets, the payments, the slot monitoring, the rates, the reports and the activity log.
- Added the readme with the shared resources.

### v0.2 (2026-11-27)

- Added the stadium night look to the Sports Information System, with the sample database and the ports moved to 4006 and 6006.
- Added the Event Queue system with the events, the shared booth pool, the ticket flow, the public board and the activity log.

### v0.3 (2026-11-28)

- Added the Student Task Tracker with the roles, the tasks, the subjects, the schedule, the events and the admin tools.

### v0.4 (2026-11-28)

- Renamed the parking app to ParkWise and replaced the native date, time and select controls with the shared pickers.
- Added the Row layout to the button groups, the modal footers, the navigation, the stat cards and the card grids.
- Gave each event its own booths in Event Queue and used the queue numbers on the board.
- Added the queue-first screens and the queue steps to Event Queue.
- Added custom date and time pickers and the Row component to the Student Task Tracker.

### v0.5 (2026-11-29)

- Made the rows of the Student Task Tracker fill their parent width and added search to its subjects page.

### v0.6 (2026-11-29)

- Added the Court Finder app with the courts, the sports, the filters, the availability, the bookings, the reviews, the favorites, the owner tools and the light and dark themes. It lives in the graph folder.

### v0.7 (2026-11-29)

- Added profile photos, a side navigation and the seed scripts to the Student Task Tracker.

### v0.8 (2026-11-30)

- Added Sports Delegation, a seven level tree for picking the players of the IT Olympics, with the role slots, the delegation page, the profile popout and the avatar upload. It lives in the tree folder.
