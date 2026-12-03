# VME Architecture

## Runtime topology
```text
Browser
  -> Node.js HTTP server
     -> Static frontend
     -> Authentication service
     -> Booking API
     -> SQLite
     -> optional SMTP provider
     -> optional Twilio Verify
```

## Components
- `frontend/index.html`: application shell and view markup.
- `frontend/css/style.css`: responsive visual system and themes.
- `frontend/js/app.js`: UI state, booking wizard, navigation, and authentication calls.
- `frontend/js/data.js`: vehicle catalog and demo data.
- `frontend/js/ev-data.js`: EV mechanical/electrical issue reference data.
- `backend/server.js`: HTTP routing, static file serving, startup, and shutdown.
- `backend/auth.js`: authentication, sessions, optional SMTP/Twilio code delivery for recovery and contact changes, and technician directory.
- `backend/data/vme.sqlite`: default SQLite database.

## Request boundaries
- `/api/auth/*` handles authentication and password operations.
- `/api/technicians` handles nearby registered technician discovery.
- `/api/bookings` stores authenticated customer requests and assigns them to a selected registered technician.
- `/api/technician/bookings` returns only requests assigned to the authenticated mechanic/electrician.
- `/api/*` otherwise returns a JSON 404 placeholder.
- Non-API paths are resolved only within `frontend/`.

## State ownership
- Browser state owns transient view selection, theme preference, and booking draft behavior.
- Browser booking state owns transient complaint-photo metadata and previews; photo bytes are not uploaded or persisted in the current demo.
- SQLite owns users, optional verification/reset code hashes, provider challenge metadata, and server sessions.
- SQLite persists booking details with customer/technician foreign keys; assigned technicians can read only their own bookings.
- SMTP and Twilio Verify are optional; they own email/SMS delivery for recovery and contact-change codes. VME stores no SMS OTP and does not treat provider-request acceptance as proof of handset delivery. Registration and sign-in do not depend on either provider.

## Scaling and deployment
- The current process is a single Node.js server with a local SQLite file.
- Production deployment requires a persistent volume because SQLite and the auth secret are filesystem-backed.
- Real-time dispatch, notifications, photo upload, status updates, and tracking require additional durable workflows before they leave demo mode.
