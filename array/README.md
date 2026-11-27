# De Leon Parking

Parking management for entrance, exit and payment.

## About

A web system for a multi level parking facility. An attendant issues a ticket at the entrance and the system assigns a slot that matches the vehicle type. Payment is taken at the exit and the slot is released. Managers set up levels, areas, slots and rates, and read income reports. Admins manage staff accounts.

What it covers:

- Roles: admin, manager, attendant, enforced by the backend.
- Vehicle types with their own rates: car, motorcycle, tricycle, van, truck. More can be added.
- Levels with areas per vehicle type. Slots are available, occupied or not accessible (temporarily unusable, with a reason).
- Ticket at entrance with plate, vehicle type, driver, contact and notes. One active ticket per plate.
- Payment at exit by cash, card or e-wallet. Lost ticket fee supported. Receipt with change.
- Income per floor, per vehicle type, per payment method and per attendant, plus total income, for any date range.
- Activity log of logins, tickets, payments, slot changes and account changes.

Stack: Next.js, React, TypeScript, Express, SQLite (`node:sqlite`, Node 22.13 or newer).

## Installation

```
cd backend
npm install
cp .env.example .env
```

Set `JWT_SECRET` in `.env` to a random string of 32 or more characters. Set `SEED_ADMIN_PASSWORD` to choose the first admin password. If it is empty, a random password is printed once on the first start.

```
cd frontend
npm install
cp .env.example .env
```

## Usage

```
cd backend && npm run dev
cd frontend && npm run dev
```

- Frontend: `http://<device ip>:3000`
- Backend: `http://<device ip>:4000`

Both servers listen on `0.0.0.0`. The backend allows every origin with credentials. The frontend proxies `/api` to the backend, so browsers on other devices only need port 3000. `API_TARGET` is read at build time for `next build`.

First login: username `admin` and the password from the seed step. Change it from Profile.

| Role | Access |
| --- | --- |
| attendant | dashboard, entrance, exit, tickets, own payments |
| manager | attendant access, parking setup, rates, reports, activity |
| admin | manager access, users |

Production: put both behind HTTPS. The session cookie is HttpOnly and SameSite Lax, and gets the Secure flag on HTTPS requests.

## Shared Resources

- Frontend components: `frontend/src/components/common/`
- Tokens and theme: `frontend/src/styles/tokens.css`
- Text and number helpers: `frontend/src/shared/utils/format_text.ts`, `formatters.ts`
- Api service and data hook: `frontend/src/services/api_service.ts`, `frontend/src/shared/hooks/use_async_data.ts`
- Roles and fee rules: `backend/src/shared/constants/user_roles.ts`, `backend/src/shared/utils/fee_utils.ts`
- Schema and seed: `backend/src/infrastructure/database/`

## Credits

Author: arkeos-kzenon
Published: 2026-11-27

## Version History

- v0.1: first version with roles, tickets, payments, slot monitoring, rates, reports and activity log.
