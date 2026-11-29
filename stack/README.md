# Sports Information System

Browse sports, teams, players and match results in one place.

## About

Sports Information System lets visitors drill down from a sport to its teams, then to a team's players and matches, and finally to a player's profile. Standings are calculated from final match results. Admins add and edit sports, teams, players and matches with pictures. Users sign up with a name, email and password and can set a profile photo. A stack trail with Back and Forward buttons keeps navigation simple on phones and laptops.

The look is a stadium at night. The cover has a canvas with a pitch texture and moving light, the accent is lime, the display type is condensed, and the scores read like a scoreboard with the jersey numbers beside the players. The theme has a dark and a light side.

The browse path goes from Sports to a sport with its teams, its standings and its recent matches, then to a team with its players and its matches, then to a player. The admin side has the add, edit and delete buttons on every page, a match needs two different teams of the same sport, and a final match needs both scores. The search box in the header covers the sports, the teams and the players.

On the first start the database is filled with sample data: four sports, football, basketball, volleyball and baseball, seventeen fictional teams, a hundred and nineteen players and round robin matches with standings. The names and the scores are made up. Setting the seed flag to false starts empty, and deleting the sqlite file reseeds it.

The backend listens on 0.0.0.0:4006 and the frontend on 0.0.0.0:6006, and the frontend proxies the api and the uploads to the backend, so another device on the same network needs one address only. Private network origins are allowed by default and can be turned off in production. The first admin is created on the first start from the admin name, the admin email, the admin password and the session secret. The data is stored in a local SQLite file and the uploads go to the uploads folder beside it.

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

### v0.2 (2026-11-27)

- Added the stadium night look with the pitch lines, the lime accent, the condensed display type, the scoreboard scores and the jersey numbers.
- Added the sample database with the four sports, the seventeen teams, the players and the round robin matches.
- Moved the backend to port 4006 and the frontend to 6006.

### v0.3 (2026-11-29)

- The stack trail is now a real push and pop stack. Opening a page pushes it, Back pops it and Forward brings it back.
