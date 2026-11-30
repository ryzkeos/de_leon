# Court Finder

Discover and book sports courts near you. From tennis to pickleball, basketball to badminton — your next game starts here.

## Tech Stack

### Frontend
- **React 19** with TypeScript
- **Vite** for build tooling
- **React Router v7** for routing
- **Leaflet** for maps
- **Zod** for validation
- **CSS Variables** for theming (light/dark mode)

### Backend
- **Node.js** with Express 5
- **TypeScript** with ES Modules
- **Better-SQLite3** for database
- **JWT** for authentication
- **bcryptjs** for password hashing
- **Zod** for request validation
- **Multer** for file uploads

## Project Structure

```
court-finder/
├── frontend/                 # React + Vite + TypeScript
│   ├── src/
│   │   ├── components/       # Reusable UI components
│   │   │   ├── ui/           # Base UI components (Button, Input, Modal, etc.)
│   │   │   ├── court/        # Court-specific components
│   │   │   ├── sport/        # Sport-specific components
│   │   │   └── map/          # Map components
│   │   ├── pages/            # Page components
│   │   ├── hooks/            # Custom React hooks
│   │   ├── state/            # Global state (Auth, Toast, Theme)
│   │   ├── lib/              # Utilities (API client, etc.)
│   │   ├── types/            # TypeScript types
│   │   └── styles/           # Global styles (tokens, layout, UI)
│   └── public/               # Static assets
│
│
├── backend/                   # Express + TypeScript
│   ├── src/
│   │   ├── routes/            # API route handlers
│   │   ├── middleware/        # Express middleware
│   │   ├── db/                # Database connection & migrations
│   │   ├── utils/             # Utilities (JWT, password, etc.)
│   │   ├── osm/               # OSM import, road graph, shortest path, directions
│   │   ├── seed/              # Database seeding
│   │   ├── types/             # Shared TypeScript types
│   │   └── config.ts          # Configuration
│   ├── osm/                   # Your OSM JSON files go here (see osm/README.md)
│   └── data/                  # SQLite database file
│
└── package.json              # Root package.json with workspace scripts
```

## Getting Started

### Prerequisites
- Node.js 20+
- npm 10+

### Installation

```bash
# Install all dependencies
npm install

# Install frontend dependencies
cd frontend && npm install

# Install backend dependencies
cd backend && npm install
```

### Development

```bash
# Run both frontend and backend concurrently
npm run dev

# Or run separately:
npm run dev:frontend    # Frontend on http://localhost:6023
npm run dev:backend     # Backend on http://localhost:4023
```

### Database Setup

```bash
# Run migrations
npm run migrate

# Create the admin only (admin@local.com / admin777, shown as John Ruenz)
npm run seed

# Load everything for a demo: sports, demo courts, bookings, reviews and the map data in backend/osm/
npm run seed:info

# Wipe the database, the map data and the uploaded images
npm run seed:reset
```

Every script is safe to run again, nothing gets duplicated:

- `seed` leaves an existing admin as it is, so a changed password is kept. Change the defaults with `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` and `SEED_ADMIN_NAME` in `backend/.env`.
- `seed:info` also makes sure the admin exists, adds the demo owner (`owner@courtfinder.com`) and user (`user@courtfinder.com`, both with `password123`), and loads the demo courts only if they are not there yet. It imports the files in `backend/osm/` only when they are new or changed, then moves demo courts that lie outside the map onto it, on real pitches from your data first. The demo address uses `SEED_CITY`, `SEED_STATE` and `SEED_COUNTRY` (default Valenzuela, Metro Manila, Philippines).
- `seed:reset` needs the backend stopped. In production it needs `--force`.

### Building for Production

```bash
npm run build
npm run start
```

## Map and Directions

The Map Finder (`/finder`) shows courts on a real OpenStreetMap map, ranks them by the **shortest route over real roads**, and gives turn by turn directions for walking or driving.

### How it works

1. **Data.** You put OpenStreetMap JSON files in `backend/osm/` and run `npm run seed:info`. The script reads every `.json` file there, turns roads and paths into a graph (intersections are nodes, road pieces are edges with a length, name, speed and one-way rules) and stores it in SQLite. Pitches and sports centres in the data are saved as suggestions for admins.
2. **Routing.** The backend loads the graph into memory (typed arrays, one graph for walking and one for driving). Start and destination are snapped to the nearest road point, then A* with a straight-line heuristic finds the shortest path. The nearest-courts list runs one Dijkstra search from the user and settles every court in a single pass. Turn directions come from the change of bearing between road names.
3. **Map.** The frontend uses Leaflet with OpenStreetMap tiles. Set `VITE_TILE_URL` in `frontend/.env` to use another tile server.

The graph reloads by itself after you run `npm run seed:info` again, no restart needed. If a file in `backend/osm/` is new or changed, the backend prints a reminder when it starts.

### Admins and court owners: setting a court location

Open **Add Court** or **Edit Court**. The location section has a map:

- Click the map or drag the red pin to place the court.
- Click a diamond to use a pitch or sports centre from the map data. It fills in the location, and the name and sport if they are empty. Green diamonds already have a court.
- **Use My Location** moves the pin to where you are.
- A note under the map tells you the nearest mapped road and warns when the spot has no road within 1 km, since directions would not work there.

### Players: finding and reaching a court

1. Open **Map Finder** (or **Get Directions** on a court page).
2. Tap **Use My Location**, or click the map to set a start point.
3. Pick **Walk** or **Drive** and an optional sport. Courts appear ranked by route distance with travel time.
4. Pick a court to draw the route and read the directions.

### Map API

- `GET /api/osm/status` - Import state, counts, imported and pending files
- `GET /api/osm/snap?lat=&lng=&mode=` - Nearest mapped road to a point
- `GET /api/osm/route?fromLat=&fromLng=&courtId=|toLat=&toLng=&mode=walk|drive&optimize=distance|time` - Shortest route with geometry and steps
- `GET /api/osm/nearby-courts?lat=&lng=&mode=&sportType=&limit=&maxKm=` - Courts ranked by route distance
- `GET /api/osm/candidates` - Sports places from the map data (court owner or admin)

## Features

### For Players
- **Discover Courts** - Search by sport, location, surface, amenities
- **Real-time Availability** - See open time slots and book instantly
- **Reviews & Ratings** - Read authentic reviews from other players
- **Favorites** - Save courts for later
- **Booking Management** - View upcoming, past, and cancelled bookings

### For Court Owners
- **List Your Court** - Add courts with photos, amenities, pricing
- **Manage Availability** - Set opening hours and pricing
- **Booking Dashboard** - View and manage bookings
- **Earnings Tracking** - Monitor revenue

### For Admins
- **User Management** - View and manage users
- **Court Moderation** - Verify courts, handle disputes
- **Analytics** - Platform usage statistics

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `POST /api/auth/logout` - Logout
- `GET /api/auth/me` - Get current user
- `PATCH /api/users/me` - Update profile
- `POST /api/users/me/avatar` - Upload avatar

### Courts
- `GET /api/courts` - List courts (with filters)
- `GET /api/courts/:id` - Get court details
- `GET /api/courts/my-courts` - Get owner's courts
- `POST /api/courts` - Create court (owner/admin)
- `PATCH /api/courts/:id` - Update court (owner/admin)
- `DELETE /api/courts/:id` - Delete court (owner/admin)
- `GET /api/courts/:id/availability` - Get time slots for date
- `POST /api/courts/:id/images` - Upload court images

### Bookings
- `GET /api/bookings` - List user's bookings
- `GET /api/bookings/:id` - Get booking details
- `POST /api/bookings` - Create booking
- `POST /api/bookings/:id/cancel` - Cancel booking
- `POST /api/bookings/:id/confirm` - Confirm booking (owner/admin)
- `POST /api/bookings/:id/complete` - Complete booking (owner/admin)

### Reviews
- `GET /api/reviews/court/:courtId` - List court reviews
- `POST /api/reviews` - Create review (after completed booking)
- `PATCH /api/reviews/:id` - Update review
- `DELETE /api/reviews/:id` - Delete review

### Favorites
- `GET /api/favorites` - List user's favorites
- `POST /api/favorites` - Add to favorites
- `DELETE /api/favorites/:courtId` - Remove from favorites
- `GET /api/favorites/:courtId/check` - Check if favorited

### Sports
- `GET /api/sports` - List all sports
- `GET /api/sports/:type` - Get sport details

### Search
- `GET /api/search/courts?q=...` - Search courts
- `GET /api/search/nearby?lat=...&lng=...` - Nearby courts
- Map and routing endpoints are listed under Map and Directions

## Environment Variables

Both servers run on their defaults without an `.env`. To change a value, copy the example first:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

### Backend (backend/.env)
```env
PORT=4023
NODE_ENV=development
DB_PATH=./data/court_finder.sqlite
OSM_DIR=osm
SEED_ADMIN_EMAIL=admin@local.com
SEED_ADMIN_PASSWORD=admin777
SEED_ADMIN_NAME=John Ruenz
JWT_SECRET=change_me_to_a_random_string_of_at_least_32_chars
JWT_EXPIRES_IN=7d
CORS_ORIGIN=http://localhost:6023
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=10485760
```

### Frontend (frontend/.env)
```env
PORT=6023
API_TARGET=http://127.0.0.1:4023
```

## Development Guidelines

### Code Style
- TypeScript strict mode enabled
- ESLint + Prettier for frontend
- Zod schemas for all API validation
- CSS variables for all theming
- Design tokens are snake_case (`--accent`, `--space_4`, `--surface_raised`) and live in `frontend/src/styles/tokens.css`
- The theme is the `data-theme` attribute on `<html>`, dark by default, saved as `court-finder-theme`
- No hard-coded colors outside `tokens.css`; map and image overlays use `--on_map`, `--map_shadow` and `--image_overlay`
- Shared UI pieces: `TextField` (floating label, password reveal, hint and error slot) and `BrandMark`

### Component Patterns
- Compound components for complex UI
- Custom hooks for reusable logic
- Context providers for global state
- Server-side validation with Zod

### Database
- UUIDs for all primary keys
- Foreign keys with cascade deletes
- Indexes on frequently queried columns
- WAL mode for better concurrency

## License

MIT
