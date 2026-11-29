# Sports Information System

Browse sports, teams, players and match results in one place.

## About

Sports Information System lets visitors drill down from a sport to its teams, then to a team's players and matches, and finally to a player's profile. Standings are calculated from final match results. Admins add and edit sports, teams, players and matches with pictures. Users sign up with a name, email and password and can set a profile photo. A stack trail with Back and Forward buttons keeps navigation simple on phones and laptops.

## Installation

Requires Node 22.13 or newer.

```
cd backend
npm install
cp .env.example .env
npm run dev
```

In a second terminal:

```
cd frontend
npm install
npm run dev
```

Set `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` and `SESSION_SECRET` in `backend/.env`. The first admin is created from these values on start.

## Usage

- Backend: http://0.0.0.0:4006. Frontend: http://0.0.0.0:6006. Both listen on all interfaces, so another device on the same network can open `http://<your_ip>:6006`.
- The frontend proxies `/api` and `/uploads` to the backend, so no extra setting is needed for other devices. Set `VITE_API_URL` only if the backend runs elsewhere, and add that frontend address to `CORS_ORIGINS`.
- Private network origins are allowed by default (`CORS_ALLOW_LAN=true`). Turn it off in production.
- Browse: Sports, then a sport (teams, standings, recent matches), then a team (players, matches), then a player.
- Admin: use the Add, Edit and Delete buttons on each page. Matches need two different teams of the same sport. Final matches need both scores.
- Search: use the search box in the header. Filter by sports, teams or players.
- Sample data: on the first start the database is filled with 4 sports (football, basketball, volleyball, baseball), 17 fictional teams, 119 players and round robin matches with standings. Names and scores are made up. Set `SEED_SAMPLE_DATA=false` to start empty. Delete the sqlite file to reseed.
- Data is stored in `backend/data/sports_information_system.sqlite`. Uploads go to `backend/data/uploads/`.

## Credits

Author: ryzkeos. Published: 2026-11-27.

## Version history

- v0.3: the stack trail is now a real push and pop stack. Back returns to the page you came from and Forward brings it back.
- v0.2: stadium night look (pitch lines, lime accent, condensed display type, scoreboard scores, jersey numbers), sample database, ports 4006 and 6006.
- v0.1: first release with sports, teams, players, matches, standings, search, accounts, profile photos and admin tools.
