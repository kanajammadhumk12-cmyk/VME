# VME

VME includes a browser frontend and a Node.js backend with SQLite-backed user accounts, bcrypt password hashing (with legacy scrypt migration), optional email/SMS codes for password recovery and contact changes, and HTTP-only sessions.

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

## Optional email and SMS

Account registration and sign-in do not send or require email or SMS verification codes. SMTP and Twilio are optional and are only needed if you want to use code-based password recovery or verify a changed contact detail. Copy `.env.example` to `.env` and configure the provider you intend to use. Keep `.env` private; it is ignored by Git.

```powershell
Copy-Item .env.example .env
```

For Brevo SMTP, verify a sender address in Brevo, then set:

```dotenv
SMTP_HOST=smtp-relay.brevo.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-brevo-smtp-login
SMTP_PASSWORD=your-brevo-smtp-key
SMTP_FROM="VME Accounts <the-verified-sender@example.com>"
```

For optional mobile recovery/contact codes, create a Twilio Verify Service and set `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and `TWILIO_VERIFY_SERVICE_SID`. Configure the Verify Service to use six-digit codes. Twilio Verify generates and checks SMS codes; VME never sends locally generated codes through the general Messaging API. VME enforces a five-minute local expiry and five incorrect attempts even if a code remains active longer inside Twilio Verify. Enable India delivery and confirm with Twilio which India route your account uses: Twilio's current guidance distinguishes international delivery from domestic delivery, for which company and sender-ID DLT registration is required. Complete the applicable registration before production use. Test numbers must be written in E.164 form, for example `+919876543210`; trial accounts may restrict destinations.

To opt in to a real provider smoke test, uncomment and fill `VME_TEST_LIVE_DELIVERY=true`, `VME_TEST_EMAIL_TO`, and `VME_TEST_PHONE_TO` in your private `.env`, then run:

```powershell
npm run test:delivery
```

This sends one actual email OTP and starts one actual Twilio Verify SMS challenge to those destinations, using an isolated temporary database. It verifies that the SMTP and Twilio Verify APIs accepted the requests; it cannot prove inbox placement or handset receipt. Confirm receipt in the test inbox/phone and provider delivery logs. The test is skipped unless explicitly enabled. Regular `npm test` uses test transports for automated coverage and is not evidence of live delivery.

Registration creates an active account and signs the user in immediately. The email and phone fields are collected for account contact and login, but ownership is not verified during registration. Password recovery and contact changes still require a code sent through the configured provider; those features report a clear error if that provider is not configured.

Set `AUTH_SECRET` to a stable, random value of at least 32 characters in production, or allow VME to generate a private `.auth-secret` file beside the database. Back up this secret with the SQLite database. Production cookies are marked `Secure`; deploy behind HTTPS.

## Install and run

Use Node.js 22.13 or later. From the project root:

```powershell
npm install
npm start
```

Open <http://localhost:3000>. Signed-out users see the login/register dialog first; use its X button to continue as a guest. Sign-in is required for protected booking/account actions. To open VME on another device connected to the same Wi-Fi, use one of the `Share on your local network` URLs printed by the server. Keep the computer running and allow Node.js through Windows Firewall on your private network if prompted. These local-network links are not public internet links.

On first start, the backend creates the SQLite database and authentication tables, and generates a private authentication secret alongside the database file. Back up the database and secret securely; the secret protects sessions and optional password-reset codes.

## Authentication

- Register with an email address, international-format phone number (including `+` and country code), account role, and password of at least 12 characters. Mechanics and electricians also provide their workshop, experience, service location/area, specializations, and location coordinates.
- Multiple customers, mechanics, and electricians can each create their own account in the shared SQLite database. Each account has one assigned role and its own server-side session; role selection at login must match the account. To use a different account in the same browser, sign out first.
- Mechanic and electrician registrations must share a workshop location. Verified technicians appear by name and distance in customer searches within 25 km; their coordinates and contact details are not included in directory results.
- Customers can select one of the registered nearby technicians and submit a booking. Booking details are saved to SQLite and appear in that technician's authenticated dashboard only.
- Email and mobile verification are not required to register or use VME. Optional verification codes are used only for password recovery or contact changes when a provider is configured.
- Sessions use random, server-stored tokens in HTTP-only, same-site cookies. “Remember me” keeps a session for seven days; otherwise it expires after 12 hours and the browser cookie is cleared when the browser session ends.
- Password reset codes are sent to the matching registered email or mobile, expire after ten minutes, and invalidate existing sessions when the password changes.

Run the authentication tests with:

```powershell
npm test
```

## Deploy with Render

The repository includes `render.yaml` for a free full-stack Render deployment. The Blueprint uses Node.js, stores SQLite in the application directory, enables the `/healthz` health check, and generates an authentication secret.

Before deployment:

1. Push this repository to GitHub.
2. In Render, create a Blueprint from the GitHub repository.
3. Configure SMTP or Twilio only if you want email or SMS codes for password recovery and contact changes. These settings are not required to deploy or use registration and sign-in.
4. Deploy the service.

The free instance runs VME but has ephemeral storage. Accounts, registrations, sessions, and verification state may be lost when the instance restarts or is idle for a period. For permanent SQLite storage, change the Blueprint back to the paid Starter plan and restore the persistent disk configuration.
