# VME

VME includes a browser frontend and a Node.js backend with SQLite-backed user accounts, scrypt password hashing, email or SMS verification, and secure HTTP-only sessions.

## Project documentation

- [Product requirements](PRD.md)
- [Design](DESIGN.md)
- [Architecture](ARCHICECTECTURE.md)
- [Database](DATABASE.md)
- [API](API.md)
- [Agent and prompt guide](AGENTS.md)

- `frontend/` contains the HTML, CSS, and browser JavaScript.
- `backend/` contains the HTTP server and authentication service.
- User records and sessions are stored in `backend/data/vme.sqlite` by default. Set `VME_DB_PATH` to use a different SQLite file.

## EV service reporting

When a customer selects an EV bike, scooter, or car in the booking wizard, VME shows the vehicle-specific mechanical and electrical issue list with typical complaint descriptions. The wizard also provides suggested service categories, professional type, safety guidance, and EV report fields including registration number.

## Complaint photos

Every vehicle booking requires at least one clear complaint photo. Mobile browsers can open the rear camera directly; customers may instead choose up to five JPG, PNG, or WebP images, each no larger than 5 MB. VME previews the selected images and stores their names, MIME types, and sizes as booking metadata visible to the assigned mechanic or electrician. The image bytes themselves are not uploaded or stored; browser-local previews are cleared when the page is refreshed.

## Configure email

Email verification and password reset codes use your SMTP provider. For SMS registration verification, configure Twilio credentials and either a messaging service SID or a sender number. Copy `.env.example` to `.env` and configure only the providers you intend to use. Keep `.env` private; it is ignored by Git.

```powershell
Copy-Item .env.example .env
```

If a selected verification provider is not configured, registration returns an explicit configuration error rather than pretending a code was sent.

## Install and run

Use Node.js 22.13 or later. From the project root:

```powershell
npm install
npm start
```

Open <http://localhost:3000>. To open VME on another device connected to the same Wi-Fi, use one of the `Share on your local network` URLs printed by the server. Keep the computer running and allow Node.js through Windows Firewall on your private network if prompted. These local-network links are not public internet links.

On first start, the backend creates the SQLite database and authentication tables, and generates a private authentication secret alongside the database file. Back up the database and secret securely; the secret is needed to verify registration and password-reset codes.

## Authentication

- Register with an email address, international-format phone number (including `+` and country code), account role, and password of at least 12 characters. Choose either email or SMS to receive the registration code.
- Multiple customers, mechanics, and electricians can each create their own account in the shared SQLite database. Each account has one assigned role and its own server-side session; role selection at login must match the account. To use a different account in the same browser, sign out first.
- Mechanic and electrician registrations must share a workshop location. Verified technicians appear by name and distance in customer searches within 25 km; their coordinates and contact details are not included in directory results.
- Customers can select one of the registered nearby technicians and submit a booking. Booking details are saved to SQLite and appear in that technician's authenticated dashboard only.
- Enter the one-time code sent through the selected channel to verify the account and sign in.
- Sessions use random, server-stored tokens in HTTP-only, same-site cookies. “Remember me” keeps a session for seven days; otherwise it expires after 12 hours and the browser cookie is cleared when the browser session ends.
- Password reset codes are sent to the account's verified registration channel, expire after ten minutes, and invalidate existing sessions when the password changes.

Run the authentication tests with:

```powershell
npm test
```

## Deploy with Render

The repository includes `render.yaml` for a free full-stack Render deployment. The Blueprint uses Node.js, stores SQLite in the application directory, enables the `/healthz` health check, and generates an authentication secret.

Before deployment:

1. Push this repository to GitHub.
2. In Render, create a Blueprint from the GitHub repository.
3. Configure SMTP settings for email verification and password resets. To enable mobile OTP, also set `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and either `TWILIO_MESSAGING_SERVICE_SID` or `TWILIO_FROM`.
4. Deploy the service.

The free instance runs VME but has ephemeral storage. Accounts, registrations, sessions, and verification state may be lost when the instance restarts or is idle for a period. For permanent SQLite storage, change the Blueprint back to the paid Starter plan and restore the persistent disk configuration.
