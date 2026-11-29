# VME API

All JSON endpoints return `application/json` and do not cache responses.

## Authentication

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/auth/session` | Return the current session user or `null` |
| GET | `/api/auth/me` | Return the authenticated user |
| POST | `/api/auth/register` | Start account registration and email verification |
| POST | `/api/auth/verify-email` | Verify a six-digit code and create a session |
| POST | `/api/auth/login` | Authenticate an existing verified account |
| POST | `/api/auth/logout` | Clear the current session |
| POST | `/api/auth/password-reset/request` | Send a reset code |
| POST | `/api/auth/password-reset/complete` | Change password and invalidate sessions |

POST authentication routes require same-origin requests, JSON content, and bodies no larger than 16 KB.

## Technician directory

`GET /api/technicians?role=mechanic|electrician&lat=<latitude>&lng=<longitude>`

- Requires an authenticated customer session.
- Returns verified technicians within 25 km.
- Each result contains `id`, `name`, `role`, and `distanceKm`.
- Email and phone values are intentionally omitted.

## Error contract
JSON errors use:

```json
{ "error": "Human-readable error message." }
```

Authentication errors include 400 validation, 401 unauthenticated, 403 forbidden/cross-origin, 409 conflict, 413 oversized body, 415 incorrect content type, 503 email configuration, and 500 unexpected server failures.
