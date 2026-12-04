# VME API

All JSON endpoints return `application/json` and do not cache responses.

## Authentication

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/auth/session` | Return the current session user or `null` |
| GET | `/api/auth/me` | Return the authenticated user |
| GET | `/api/auth/verification/status` | Return optional verification state for a restricted registration session |
| GET | `/api/auth/security` | Return authenticated user and pending contact change |
| POST | `/api/auth/register` | Create an active account and full application session |
| POST | `/api/auth/verification/send` | Send an email or SMS verification code |
| POST | `/api/auth/verification/verify` | Verify an email or SMS code |
| POST | `/api/auth/verification/complete` | Complete optional verification for compatibility |
| POST | `/api/auth/verification/contact` | Compatibility endpoint to correct a contact during legacy registration verification |
| POST | `/api/auth/verify-registration` | Compatibility alias for verification code submission |
| POST | `/api/auth/verify-email` | Compatibility alias for email-code verification |
| POST | `/api/auth/login` | Authenticate an existing account |
| POST | `/api/auth/logout` | Clear the current session |
| POST | `/api/auth/password-reset/request` | Send a reset code to the supplied registered email or mobile |
| POST | `/api/auth/password-reset/complete` | Change password and invalidate sessions |
| POST | `/api/auth/password/change` | Change the signed-in user's password after checking the current password |
| POST | `/api/auth/contact/change` | Start email or mobile change and send a verification code |
| POST | `/api/auth/contact/verify` | Verify and apply a pending contact change |
| POST | `/api/auth/contact/cancel` | Cancel a pending contact change |
| POST | `/api/bookings` | Create a customer booking and assign it to a selected registered nearby technician |
| GET | `/api/technician/bookings` | Return bookings assigned to the signed-in mechanic/electrician |

POST authentication routes require same-origin requests, JSON content, and bodies no larger than 16 KB. Authentication endpoints use `HttpOnly`, `SameSite=Lax` cookies; production cookies also require HTTPS and carry the `Secure` attribute. Session tokens are stored hashed server-side.

The static application and public browsing are available to guests. Booking and account APIs still require the appropriate authenticated role.

Registration accepts `name`, `username`, `email`, `phone`, `password`, and `role`. Phone numbers must include an international `+` country code. Mechanic and electrician registrations also require valid `latitude` and `longitude` coordinates and `workshopName`, `experienceYears`, `city`, `serviceAreaLimit`, and `specializations`. Coordinates are stored with the user; technician details are stored in `technician_profiles`. Duplicate usernames, email addresses, and mobile numbers are rejected.

Each customer, mechanic, or electrician has a separate account and server-side session. Registration immediately creates an active account; no email or mobile verification is required to register or sign in. Email and phone fields are still required as account contact and login identifiers. Multiple users may be registered and signed in independently from different browsers/devices. Each account has one role; login rejects a role that does not match the account.

Registration returns the user and a full `vme_session` cookie immediately. The legacy registration-verification endpoints remain available for compatibility but are not part of registration or sign-in and do not gate access. Optional code delivery is used for account recovery or contact changes.

Password reset codes are sent to the supplied registered email or mobile number, even when that contact was not verified during registration. The code itself proves access to the contact before a password can be changed. Email delivery uses SMTP; mobile delivery uses Twilio Verify. These providers are optional and are not needed for registration or sign-in. `npm run test:delivery` performs opt-in live provider requests when `VME_TEST_LIVE_DELIVERY=true` and real test recipients are configured in the private `.env`.

Login accepts `{ "emailOrPhone": "...", "password": "...", "role": "...", "rememberMe": true }`; the account can be looked up by email, mobile, username, or technician registration ID. Correct credentials create an application session regardless of optional email/mobile verification flags.

Password reset accepts `{ "emailOrPhone": "..." }` (or `email`) at `/api/auth/password-reset/request`; completion accepts `{ "emailOrPhone": "...", "code": "123456", "password": "..." }`. Reset codes go to the matching registered contact; email reset codes expire after ten minutes, while mobile reset is checked through Twilio Verify with a ten-minute local limit. Both channels enforce a 60-second resend cooldown and five incorrect attempts.

Signed-in users can change their password without an OTP by posting `{ "currentPassword": "...", "newPassword": "..." }` to `/api/auth/password/change`. The current password is required; the active session is retained and other sessions are revoked.

For account contact changes, submit `{ "channel": "email|phone", "value": "..." }` to `/api/auth/contact/change`, verify the delivered code through `/api/auth/contact/verify` using `{ "channel": "...", "code": "123456" }`, or cancel through `/api/auth/contact/cancel`. A changed contact is not applied until successfully verified.

## Technician directory

`GET /api/technicians?role=mechanic|electrician&lat=<latitude>&lng=<longitude>`

- Public; sign-in is not required to browse and select a technician.
- Returns registered technicians within 25 km.
- Each result contains `id`, `name`, `role`, `workshopName`, `experienceYears`, `city`, `serviceAreaLimit`, `specializations`, and `distanceKm`.
- Email and phone values are intentionally omitted.

## Bookings
`POST /api/bookings` requires a same-origin JSON request and an authenticated customer session. The customer selects a registered nearby mechanic or electrician from `GET /api/technicians`; the server checks the selected account's role and 25 km distance before storing the booking.

The request includes `technicianId`, `technicianRole`, `vehicleType`, `vehicleBrand`, `vehicleModel`, `registrationNumber`, `serviceCategory`, `problemId`, `problemName`, optional `issueType`, `problemDescription`, `location`, `latitude`, `longitude`, `paymentMethod`, and 1–5 `complaintPhotos` metadata entries (`name`, `type`, `size`). Photo metadata accepts JPG, PNG, or WebP up to 5 MB each. Image bytes and browser preview URLs are not uploaded or stored. The server validates the selected technician's account role and 25 km distance, calculates the labor quote, and always marks payment `demo_not_processed`.

Successful submission returns `201` with the booking reference, quote, demo payment status, and assigned technician. The booking is persisted in SQLite.

`GET /api/technician/bookings` requires an authenticated mechanic or electrician. It returns only bookings assigned to that exact technician account, including the customer's name/phone, service and vehicle details, location, complaint photo metadata, and quote. Customer accounts receive `403`; another technician receives no access to the booking. These records are for in-app review; real-time alerts, uploaded photo files, chat, tracking, and status updates are not implemented.

## Payments
There are no payment-processing or saved-payment-method API endpoints. Payment choices in the frontend are prototype-only and do not authorize or charge a payment method. VME must not receive or store card numbers, CVV, PINs, OTPs, or bank login credentials; a future integration must use a provider-hosted checkout.

## Booking complaint photos
The current demo booking has no photo-upload endpoint. The browser requires at least one image, accepts JPG, PNG, or WebP only, permits up to five images of at most 5 MB each, and keeps names and preview object URLs in transient booking state. Real dispatch requires a future authenticated upload endpoint and technician-access checks; raw photo bytes must not be sent as oversized JSON authentication requests.

## Error contract
JSON errors use:

```json
{ "error": "Human-readable error message." }
```

Authentication errors include 400 validation, 401 unauthenticated, 403 forbidden/cross-origin, 409 conflict, 413 oversized body, 415 incorrect content type, 503 optional email/SMS provider configuration or delivery, and 500 unexpected server failures.
