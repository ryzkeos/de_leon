# Parkwise

Slot based parking management with tickets and payments.

## About

A web system for a multi level parking facility. The dashboard shows every slot. Tapping a free slot opens the entrance dialog to issue a ticket for that slot, and tapping an occupied slot opens the exit dialog to take payment and release the slot. Managers set up levels, areas, slots and rates, and read income reports. Admins manage staff accounts.

The roles are admin, manager and attendant, and they are enforced by the backend. Vehicle types carry their own rates: car, motorcycle, tricycle, van and truck, and more can be added. The levels hold areas per vehicle type, and a slot is available, occupied or not accessible when it is temporarily unusable, with the reason kept on it.

A ticket is issued from the entrance dialog with the plate, the driver, the contact and the notes, and the vehicle type comes from the area of the slot. One active ticket is allowed per plate. The payment is taken from the exit dialog by cash, card or e-wallet, the lost ticket fee is supported and the receipt shows the change. The income reports cover each floor, each vehicle type, each payment method and each attendant, plus the total, for any date range. The activity log keeps the logins, the tickets, the payments, the slot changes and the account changes.

The frontend runs on port 3000 and the backend on 4000, and both listen on all interfaces. The frontend proxies the api to the backend, so browsers on other devices need port 3000 only. The session cookie is HttpOnly and SameSite Lax, and it gets the Secure flag over HTTPS. The backend is Node and Express with TypeScript over SQLite through the built in node:sqlite module, and the frontend is Next.js with React and TypeScript.

## Shared resources

- Frontend components in `frontend/src/components/common/`, including the new `row.tsx`, `popover.tsx`, `date_field.tsx`, `time_field.tsx`, `date_time_field.tsx`, `checkbox_field.tsx` and `filter_select.tsx`.
- Slot components in `frontend/src/components/parking/`.
- Date helpers in `frontend/src/shared/utils/calendar_utils.ts`.
- Theme tokens in `frontend/src/styles/tokens.css`.

## Credits

- Author: ryzkeos
- Published: November 27, 2026
- Built with: Next.js, React, TypeScript, Express, SQLite, Zod

## Version history

### v0.1 (2026-11-27)

- Added the roles for the admin, the manager and the attendant.
- Added the vehicle types with their own rates, the levels with the areas, and the slot states.
- Added the entrance ticket, the exit payment, the lost ticket fee and the receipt.
- Added the income reports, the activity log and the staff accounts.

### v0.2 (2026-11-27)

- Renamed the app to Parkwise.
- Replaced the entrance and exit pages with dialogs opened from the slots on the dashboard.
- Added the board endpoint and the balanced slot grid.
- Updated the tickets filter, the justified button rows and the modal footers.

### v0.3 (2026-11-28)

- Replaced native date inputs with a custom date picker, and added a time picker and a date time field.
- Hid native browser controls for selects, number, search, password and file inputs.
- Added the Row component and moved button groups, modal footers, navigation, stat cards and card grids to justify-content layouts.
