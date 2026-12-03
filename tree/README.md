# Sports Delegation

Pick the players who represent you at the IT Olympics.

## About

Sports Delegation turns the picking of players into a tree you can walk. Events sit at the top, and the admin can add more than one. Open it to see the types of sport, open a sport to see its divisions, open a division to see the roles, and open a role to see every player who plays it. A player opens into the stats, so a pick is made with the numbers in front of you.

The tree has seven levels: the event, the type, the sport, the division, the role, the player and the stat. Only the branch you open is drawn, and opening one node closes its siblings, so the path you follow stays in focus. A ruler above the tree marks the level you reached, the lines between nodes show the parent and child links, and the side panel shows the path, the number of nodes below and the height of the node you selected.

Each role has a number of slots. A basketball point guard may have three, for example. Add a player from the side panel or from the node itself, and the role stops taking players once it is full. Remove one to free the slot. The Delegation page lists every pick with the school, the year level and the key stats.

The header holds the profile container with the avatar, the name and a chevron. It opens a popout with the profile information and the Home, Profile and Log Out rows with their icons at the left. The Profile page lets you upload an avatar (PNG, JPEG or WebP, up to 2 MB). The look comes in a dark Vanta black theme and a light theme.

The app is plain Node 22 with the built in `node:sqlite` and a frontend of vanilla ES modules, served from one port (4024 by default). It needs no package install and no build step. The tree is one `nodes` table with a parent id, the kind, the depth and the position, and the paths, the sizes and the heights come from recursive queries. Keyboard use is covered: arrow keys move through the tree, right opens a node and left closes it.

## Usage

- Sign up or log in. The first admin is `admin@local.com` with `admin777`.
- Open Team Sports, then a sport, a division and a role. Search finds a sport, a role or a player and opens its path.
- Select a player to see the profile and the stats, then add the player to your delegation.
- Open Delegation to review or remove your picks.
- As the admin, select any node and use Add (a child on the next level) or Add Another (a node on the same level) in the side panel. Select an event and use Add Another Event to create a new one with its venue, dates and host.
- Use the profile popout in the header to go Home, open Profile or log out.

### Seed scripts

Run these in the `tree` folder. Every script is safe to run again, nothing gets duplicated.

- `npm run seed` creates the admin only. Default login: `admin@local.com` and `admin777`, shown as John Ruenz. Change them with `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in `.env`.
- `npm run seed:info` adds the full demo for presenting: the seven level tree with its players and stats, and a ready delegation for the admin. It also makes sure the admin exists. If the tree is already loaded it adds nothing.
- `npm run seed:reset` wipes the database and the uploaded photos. Stop the server first, then run `npm run seed` or `npm run seed:info` again. In production it needs `--force`.
- `npm start` runs the app. On start it creates the admin if missing, but it does not load the tree. Run `npm run seed:info` for that.

## Credits

- Author: ryzkeos
- Published: November 30, 2026
- Built with: Node.js, node:sqlite, vanilla JavaScript, CSS

## Version history

### v0.1 (2026-11-30)

- Added the seven level sports tree with the search, the role slots, the picks and the delegation page.
- Added the accounts, the profile popout and the avatar upload.
- Added the dark and light themes.

### v0.2 (2026-11-30)

- Split the seed into `seed` (admin only), `seed:info` (the tree and a demo delegation) and `seed:reset` (wipe everything).
- The server now creates only the admin on start, so the tree is loaded with `seed:info`.

### v0.3 (2026-12-03)

- Added admin controls to add nodes on any level of the tree.

### v0.4 (2026-12-03)

- Added the Add Another Event control for the admin, so the tree can hold more than one event.
