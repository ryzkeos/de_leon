# Sports Information System

Browse sports, teams, players and match results in one place.

## About

Sports Information System lets visitors drill down from a sport to its teams, then to a team's players and matches, and finally to a player's profile. Standings are calculated from final match results. Admins add and edit sports, teams, players and matches with pictures. Users sign up with a name, email and password and can set a profile photo. A stack trail with Back and Forward buttons keeps navigation simple on phones and laptops.

The backend runs on port 4001 and the frontend on 6001, and both listen on all interfaces, so another device on the same network can open the app at the computer address. The frontend proxies the api and the uploads to the backend, so no extra setting is needed for other devices. Private network origins are allowed by default and can be turned off in production. The first admin is created on the first start from the admin name, the admin email, the admin password and the session secret.

The browse path goes from Sports to a sport with its teams, its standings and its recent matches, then to a team with its players and its matches, then to a player. The admin side has the add, edit and delete buttons on every page, a match needs two different teams of the same sport, and a final match needs both scores. The search box in the header covers the sports, the teams and the players. The data is stored in a local SQLite file and the uploads go to the uploads folder beside it.

## Credits

- Author: ryzkeos
- Published: November 27, 2026
- Built with: React, TypeScript, Vite, Node.js, Express, SQLite

## Version history

### v0.1 (2026-11-27)

- Added the sports, the teams, the players and the matches with the standings.
- Added the accounts with the sign up, the profile photos and the search.
- Added the admin tools for the sports, the teams, the players and the matches.
- Added the stack trail with the back and forward buttons.
