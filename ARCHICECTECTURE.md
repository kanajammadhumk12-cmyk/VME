# VME Architecture

## Runtime topology
```text
Browser
  -> Node.js HTTP server
     -> Static frontend
     -> Authentication service
     -> Booking API
     -> SQLite
     -> SMTP provider
     -> Twilio Verify
```

## Components
- `frontend/index.html`: application shell and view markup.
- `frontend/css/style.css`: responsive visual system and themes.
- `frontend/js/app.js`: UI state, booking wizard, navigation, and authentication calls.
- `frontend/js/data.js`: vehicle catalog and demo data.
- `frontend/js/ev-data.js`: EV mechanical/electrical issue reference data.
- `backend/server.js`: HTTP routing, static file serving, startup, and shutdown.
- `backend/auth.js`: authentication, sessions, Brevo-compatible SMTP, Twilio Verify, and technician directory.
- `backend/data/vme.sqlite`: default SQLite database.

## Request boundaries
- `/api/auth/*` handles authentication and password operations.
- `/api/technicians` handles nearby verified technician discovery.
- `/api/bookings` stores authenticated customer requests and assigns them to a selected verified technician.
- `/api/technician/bookings` returns only requests assigned to the authenticated mechanic/electrician.
- `/api/*` otherwise returns a JSON 404 placeholder.
- Non-API paths are resolved only within `frontend/`.

## State ownership
- Browser state owns transient view selection, theme preference, and booking draft behavior.
- Browser booking state owns transient complaint-photo metadata and previews; photo bytes are not uploaded or persisted in the current demo.
- SQLite owns users, email verification/reset code hashes, provider challenge metadata, and server sessions.
- SQLite persists booking details with customer/technician foreign keys; assigned technicians can read only their own bookings.
- SMTP owns email delivery; Twilio Verify owns SMS code generation and verification. VME stores no SMS OTP and does not treat provider-request acceptance as proof of handset delivery.

## Scaling and deployment
- The current process is a single Node.js server with a local SQLite file.
- Production deployment requires a persistent volume because SQLite and the auth secret are filesystem-backed.
- Real-time dispatch, notifications, photo upload, status updates, and tracking require additional durable workflows before they leave demo mode.
