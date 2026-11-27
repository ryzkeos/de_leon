# De Leon Parking

Parking management for entrance, exit and payment.

## About

A web system for a multi level parking facility. An attendant issues a ticket at the entrance and the system assigns a slot that matches the vehicle type. Payment is taken at the exit and the slot is released. Managers set up levels, areas, slots and rates, and read income reports. Admins manage staff accounts.

The roles are admin, manager and attendant, and they are enforced by the backend. Vehicle types carry their own rates: car, motorcycle, tricycle, van and truck, and more can be added. The levels hold areas per vehicle type, and a slot is available, occupied or not accessible when it is temporarily unusable, with the reason kept on it.

A ticket is issued at the entrance with the plate, the vehicle type, the driver, the contact and the notes, and one active ticket is allowed per plate. The payment is taken at the exit by cash, card or e-wallet, the lost ticket fee is supported and the receipt shows the change. The income reports cover each floor, each vehicle type, each payment method and each attendant, plus the total, for any date range. The activity log keeps the logins, the tickets, the payments, the slot changes and the account changes.

The frontend runs on port 3000 and the backend on 4000, and both listen on all interfaces. The frontend proxies the api to the backend, so browsers on other devices need port 3000 only. The session cookie is HttpOnly and SameSite Lax, and it gets the Secure flag over HTTPS. The backend is Node and Express with TypeScript over SQLite through the built in node:sqlite module, and the frontend is Next.js with React and TypeScript.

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
