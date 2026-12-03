# VME API

All JSON endpoints return `application/json` and do not cache responses.

## Authentication

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/auth/session` | Return the current session user or `null` |
| GET | `/api/auth/me` | Return the authenticated user |
| POST | `/api/auth/register` | Start account registration and send a code by the selected channel |
| POST | `/api/auth/verify-registration` | Verify the selected email or phone code and create a session |
| POST | `/api/auth/verify-email` | Backward-compatible email-code verification |
| POST | `/api/auth/login` | Authenticate an existing verified account |
| POST | `/api/auth/logout` | Clear the current session |
| POST | `/api/auth/password-reset/request` | Send a reset code through the account's verified channel |
| POST | `/api/auth/password-reset/complete` | Change password and invalidate sessions |

POST authentication routes require same-origin requests, JSON content, and bodies no larger than 16 KB.

Registration accepts `name`, `username`, `email`, `phone`, `password`, `role`, and `verificationChannel` (`email` or `phone`; defaults to `email`). Phone numbers must include an international `+` country code. Mechanic and electrician registrations also require valid `latitude` and `longitude` coordinates and may include `workshopName`, `experienceYears`, `city`, `serviceAreaLimit`, and `specializations`. Coordinates are stored with the user; technician details are stored in `technician_profiles`.

Only the selected channel is verified. Submit `{ "email": "...", "verificationChannel": "email|phone", "code": "123456" }` to `/api/auth/verify-registration` within 10 minutes. Email delivery requires the SMTP settings; phone delivery requires Twilio account credentials and either a messaging service SID or sender number. Password-reset codes are sent to the same verified channel. Repeated registration requests during the 60-second resend cooldown do not send another code.

## Technician directory

`GET /api/technicians?role=mechanic|electrician&lat=<latitude>&lng=<longitude>`

- Requires an authenticated customer session.
- Returns verified technicians within 25 km.
- Each result contains `id`, `name`, `role`, and `distanceKm`.
- Email and phone values are intentionally omitted.

## Payments
There are no payment-processing or saved-payment-method API endpoints. Payment choices in the frontend are prototype-only and do not authorize or charge a payment method. VME must not receive or store card numbers, CVV, PINs, OTPs, or bank login credentials; a future integration must use a provider-hosted checkout.

## Booking complaint photos
The current demo booking has no photo-upload endpoint. The browser requires at least one image, accepts JPG, PNG, or WebP only, permits up to five images of at most 5 MB each, and keeps names and preview object URLs in transient booking state. Real dispatch requires a future authenticated upload endpoint and technician-access checks; raw photo bytes must not be sent as oversized JSON authentication requests.

## Error contract
JSON errors use:

```json
{ "error": "Human-readable error message." }
```

Authentication errors include 400 validation, 401 unauthenticated, 403 forbidden/cross-origin, 409 conflict, 413 oversized body, 415 incorrect content type, 503 email/SMS provider configuration or delivery, and 500 unexpected server failures.
