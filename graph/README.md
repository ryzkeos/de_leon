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
├── backend/                   # Express + TypeScript
│   ├── src/
│   │   ├── routes/            # API route handlers
│   │   ├── middleware/        # Express middleware
│   │   ├── db/                # Database connection & migrations
│   │   ├── utils/             # Utilities (JWT, password, etc.)
│   │   ├── seed/              # Database seeding
│   │   ├── types/             # Shared TypeScript types
│   │   └── config.ts          # Configuration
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

# Seed database with sample data
npm run seed

# Reset and re-seed
npm run seed:reset
```

### Building for Production

```bash
npm run build
npm run start
```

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