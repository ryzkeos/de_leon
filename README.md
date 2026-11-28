# De Leon

Four Data Structures and Algorithms projects: the Array parking system, the Stack sports information system, the Queue event system and the Linked List student task tracker.

## About

This repository holds four projects for the De Leon section.

The Array project is ParkWise, a slot based parking management app for a multi level parking facility. The dashboard shows every slot, a free slot opens the entrance dialog to issue a ticket, and an occupied slot opens the exit dialog to take payment and release the slot. The vehicle type comes from the area of the slot, the payment supports cash, card and e-wallet, and the income reports cover each floor, vehicle type, payment method and attendant. Managers set up the levels, the areas, the slots and the rates, while admins manage the staff accounts. The custom date, time and select pickers and the shared Row layout are used across the pages. It lives in the array folder.

The Stack project is the Sports Information System. Visitors drill down from a sport to its teams, then to a team's players and matches, and finally to a player's profile. The standings are calculated from the final match results, admins add and edit the sports, the teams, the players and the matches with pictures, and users sign up with a name, an email and a password and can set a profile photo. It lives in the stack folder.

The Queue project is Event Queue. Admins create events, set the booths of each event and open registration, participants sign up and get a ticket number, and on the day the staff call the next number to a booth and mark it claimed. A public board shows who is being served on any device. It lives in the queue folder.

The Linked List project is the Student Task Tracker. Students keep their school tasks, subtasks, subjects and schedule in one place, teachers send tasks to a whole subject, and admins manage users, terms, programs and sections. It lives in the linked-list folder and is built with C# on .NET Razor Pages over SQLite.

The Array, Stack and Queue projects use the same shape. The backend is Node and Express with TypeScript over a local SQLite file, the frontend is React, TypeScript and Vite, and the roles are enforced by the backend only. The frontend proxies the api and the uploads to the backend, so another device on the same network needs one address only, and private network origins are allowed by default.

## Credits

- Author: ryzkeos
- Published: November 28, 2026
- Part of the Arkeos ecosystem
- Built with: React, TypeScript, Vite, Node.js, Express, SQLite, Next.js, Zod, C#, .NET Razor Pages, Entity Framework Core

## Version history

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
