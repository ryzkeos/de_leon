# Installation

How to set up and run each system in this repository.

## Prerequisites

- Node.js 22 or newer and npm for ParkWise, Event Queue, the Sports Information System and Court Finder.
- Node.js 22.5 or newer for Sports Delegation, which needs no npm install.
- .NET 8 SDK for the Student Task Tracker. The project targets net8.0, so the .NET 8 runtime must be installed to run it.
- No database server is needed. Every system uses a local SQLite file that is created on the first start.

Each system is independent. Run only the one you need.

## ParkWise (array)

```bash
cd array/backend
npm install
cp .env.example .env
```

Set `JWT_SECRET` to a random string of at least 32 characters in `array/backend/.env`, then:

```bash
npm run seed
npm run dev
```

In a second terminal:

```bash
cd array/frontend
npm install
cp .env.example .env
npm run dev
```

- Backend: http://localhost:4022
- Frontend: http://localhost:6022
- Ports can be changed with `PORT` in each `.env` file.
- `npm run seed` creates the admin account. The defaults are John Ruenz, admin@local.com and admin777, and they can be changed with `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in `.env`.
- `npm run seed:info` loads the mock information: the vehicle types and rates, the three levels, the areas, the slots, a manager account, an attendant account and sample tickets and payments. The staff accounts are `manager@local.com` with `manager777` and `attendant@local.com` with `attendant777`.
- `npm run seed:reset` wipes the whole database. Run `npm run seed` after it to create the admin again.
- The database is `backend/data/parking.db`.

## Event Queue (queue)

```bash
cd queue/backend
npm install
cp .env.example .env
```

Create the admin account, then start the backend:

```bash
npm run seed
npm run dev
```

The seed creates the admin John Ruenz with the email `admin@local.com` and the password `admin777`. Change them with `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in `queue/backend/.env`.

To present the system with mockup data, run `npm run seed:info`. It adds four events, three staff accounts, forty participants, tickets and a live queue. The staff account is `staff1@sample.local` and the participant account is `p01@sample.local`, both with the password `Sample1234`. Run `npm run seed:reset` to wipe the whole database, then `npm run seed` to create the admin again.

In a second terminal:

```bash
cd queue/frontend
npm install
cp .env.example .env
npm run dev
```

- Backend: http://localhost:4010
- Frontend: http://localhost:6010
- The admin is created by `npm run seed`.
- The database is `backend/data/queue.sqlite`.

## Sports Information System (stack)

```bash
cd stack/backend
npm install
cp .env.example .env
```

Set `SESSION_SECRET` in `stack/backend/.env` (the admin name, email and password are optional), then:

```bash
npm run seed
npm run seed:info
npm run dev
```

In a second terminal:

```bash
cd stack/frontend
npm install
npm run dev
```

- Backend: http://localhost:4006
- Frontend: http://localhost:6006
- The database starts empty. `npm run seed` creates the admin account (default admin@local.com, admin777, John Ruenz).
- `npm run seed:info` loads the sample data: four sports, seventeen teams, 119 players and 28 matches. It refuses to run if sports already exist.
- `npm run seed:reset` deletes everything, including the users and the uploads. Run `npm run seed` again afterwards.
- The database and the uploads are in `backend/data`. The database file is `data/sports_information_system.sqlite`.

## Student Task Tracker (linked-list)

Requires the .NET 8 SDK. The project targets net8.0, so the .NET 8 runtime is needed to run it.

```bash
cd linked-list
dotnet run --project backend
```

- App: http://localhost:5080
- The first admin is `admin@local.com` with the password `admin777`. Change them with `Seed__AdminEmail` and `Seed__AdminPassword` before the first start. With an empty password a random one is printed once in the console.
- Profile photos are saved under `backend/data/uploads/avatars`.
- `npm run seed` creates the admin (John Ruenz) if none exists.
- `npm run seed:info` also loads the mock data for a demo: programs, sections, a term, six subjects with meetings, three teachers, eight students, their tasks with subtasks, and school events. Teachers are `teacher1@local.com` to `teacher3@local.com` with `Teacher123`. Students are `student1@local.com` to `student8@local.com` with `Student123`.
- `npm run seed:reset` wipes everything, the database and the uploaded photos. Stop the app first.
- The database is `backend/data/student_task_tracker.db`, created on the first run.
- Other devices on the network open `http://<computer-ip>:5080`.

## Court Finder (graph)

```bash
cd graph/backend
npm install
cp .env.example .env
npm run seed
npm run dev
```

In a second terminal:

```bash
cd graph/frontend
npm install
cp .env.example .env
npm run dev
```

- Backend: http://localhost:4023
- Frontend: http://localhost:6023
- The backend reads an optional `.env` in `graph/backend`. Without one it uses port 4023, the database `backend/data/court_finder.sqlite` and the uploads in `backend/uploads`.
- The frontend reads an optional `.env` in `graph/frontend`. `PORT` sets the dev server port and `API_TARGET` the backend the `/api` proxy points at. They default to 6023 and http://127.0.0.1:4023.
- `npm run seed` creates the admin account. The defaults are John Ruenz, admin@local.com and admin777, and they can be changed with `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in `graph/backend/.env`.
- `npm run seed:info` loads the sports catalog, the demo owner and user, the OpenStreetMap data and the mock courts. The demo accounts are `owner@courtfinder.com` and `user@courtfinder.com`, both with the password `password123`.
- `npm run seed:reset` wipes the database, the imported map data and the uploaded images. Stop the backend first.
- The map data comes from the json files in `graph/backend/osm`. The Valenzuela export ships with the repository as `court_finder-valenzuela.json`, so the seed finds it without any setup. To use a different area, put its json files in that folder and run `npm run seed:info` again. The import reports the nodes, the road segments and the sports places it loaded, and it places the demo courts on the real pitches.
- `npm run migrate` applies the database migrations without loading any sample data.
- The root of the system folder starts both servers together with `npm run dev`, after the backend and the frontend are installed.

## Sports Delegation (tree)

```bash
cd tree
npm run seed
npm start
```

- App: http://localhost:4024
- The first admin is `admin@local.com` with the password `admin777`. Set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` to change them.
- `npm run seed` creates the admin (John Ruenz) and loads the IT Olympics tree. It is safe to run again.
- `npm run seed:reset` deletes the database and the uploaded avatars. Stop the app first.
- Data lives in `backend/data`. The database is `backend/data/sports_delegation.sqlite`. Copy `.env.example` to `.env` to change the port or the paths.
- Other devices on the network open `http://<computer-ip>:4024`.

## Checks

```bash
# ParkWise
cd array/backend && npm run typecheck
cd array/frontend && npm run typecheck && npm run build

# Event Queue
cd queue/backend && npm run typecheck
cd queue/frontend && npm run typecheck && npm run build

# Sports Information System
cd stack/backend && npm run typecheck
cd stack/frontend && npm run build

# Student Task Tracker
cd linked-list/backend && dotnet build

# Court Finder
cd graph/backend && npm run typecheck
cd graph/frontend && npm run build
```

## Notes

- Every backend listens on all interfaces, so another device on the same network can reach it through the frontend address.
- The frontends proxy `/api` to their backend, so the session cookie stays on one origin.
- The SQLite files and the uploads are local and are not committed. Delete a database file to recreate it on the next start.
