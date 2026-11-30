# ParkWise

Slot based parking management with tickets and payments.

## About

A web system for a multi level parking facility. The dashboard shows every slot. Tapping a free slot opens the entrance dialog to issue a ticket for that slot, and tapping an occupied slot opens the exit dialog to take payment and release the slot. Managers set up levels, areas, slots and rates, and read income reports. Admins manage staff accounts.

The roles are admin, manager and attendant, and they are enforced by the backend. Vehicle types carry their own rates: car, motorcycle, tricycle, van and truck, and more can be added. The levels hold areas per vehicle type, and a slot is available, occupied or not accessible when it is temporarily unusable, with the reason kept on it.

A ticket is issued from the entrance dialog with the plate, the driver, the contact and the notes, and the vehicle type comes from the area of the slot. One active ticket is allowed per plate. The payment is taken from the exit dialog by cash, card or e-wallet, the lost ticket fee is supported and the receipt shows the change. The income reports cover each floor, each vehicle type, each payment method and each attendant, plus the total, for any date range. The activity log keeps the logins, the tickets, the payments, the slot changes and the account changes.

The frontend runs on port 6022 and the backend on 4022 by default, both can be changed in the `.env` files, and both listen on all interfaces. The frontend proxies the api to the backend, so browsers on other devices need port 3000 only. The session cookie is HttpOnly and SameSite Lax, and it gets the Secure flag over HTTPS. The backend is Node and Express with TypeScript over SQLite through the built in node:sqlite module, and the frontend is Next.js with React and TypeScript.

The database starts empty. The seed scripts create the admin account, and load or wipe the mock information, so the app can be tried with data or started clean. The login page shows the parking lot on the left and the login form on the right.

Every user has a profile page where the name, the email and the phone can be edited, the password can be changed, and a photo can be dropped or chosen, then adjusted with a crop dialog. The login accepts the username or the email.

The shared components include the `Row` layout, the `Popover`, the custom `DateField`, `TimeField` and `DateTimeField`, the `CheckboxField` and the `FilterSelect`. Native browser controls for dates, selects, number, search, password and file inputs are hidden and replaced by the shared fields.

## Credits

- Author: ryzkeos
- Published: November 28, 2026
- Built with: Next.js, React, TypeScript, Node.js, Express, SQLite, Zod

## Version history

### v0.1 (2026-11-27)

- Added the roles for the admin, the manager and the attendant.
- Added the vehicle types with their own rates, the levels with the areas, and the slot states.
- Added the entrance ticket, the exit payment, the lost ticket fee and the receipt.
- Added the income reports, the activity log and the staff accounts.

### v0.2 (2026-11-27)

- Renamed the app to ParkWise.
- Replaced the entrance and exit pages with dialogs opened from the slots on the dashboard.
- Added the board endpoint and the balanced slot grid.
- Updated the tickets filter, the justified button rows and the modal footers.

### v0.3 (2026-11-28)

- Replaced native date inputs with a custom date picker, and added a time picker and a date time field.
- Hid native browser controls for selects, number, search, password and file inputs.
- Added the Row component and moved button groups, modal footers, navigation, stat cards and card grids to justify-content layouts.

### v0.4 (2026-11-28)

- Added the profile page with editable details and the photo upload with a crop dialog.
- Added the login with the email, and the admin email in the seed.
- Made the navigation, the button rows and the card rows fill the width of their parents on every screen size.
- Gave the tables a minimum and a maximum height, and made the tables in the same row share one height.

### v0.4.1 (2026-11-28)

- Changed the default ports to 6022 for the frontend and 4022 for the backend.
- Made both servers read their `.env` file, so the ports and the other settings can be changed there.

### v0.5 (2026-11-29)

- Renamed the site to ParkWise.
- Redesigned the photo upload on the profile page with a drop area.
- Rebuilt the login page with a parking lot illustration and a login card.
- The database starts empty. Added `npm run seed`, `npm run seed:info` and `npm run seed:reset`.

### v0.5.1 (2026-11-29)

- Simplified the profile photo upload. The avatar is the drop area, one upload icon sits to its right, and a trash icon below it removes the photo.

### v0.5.2 (2026-11-29)

- Moved the profile photo edit icon to the lower right of the avatar and removed the trash icon.

### v0.6 (2026-11-30)

- Redesigned the logo as a P with a parked car in the bowl, and used it in the header and on the login page.
- Updated the browser tab icon to the logo on a blue background, with png versions for other devices.
- Fixed the gate in the login animation. It now opens before the car arrives and closes only after the car has fully passed.

