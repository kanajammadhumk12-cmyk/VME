# VME Database

## Engine
VME uses SQLite through `better-sqlite3`. The default database is `backend/data/vme.sqlite`; configure `VME_DB_PATH` to select another file.

## Tables

### users
One row per customer, mechanic, or electrician account. Unique username, email, and phone constraints prevent duplicate identities.
- `id`: primary key
- `registration_id`: technician registration identifier
- `full_name`
- `username`
- `email`
- `phone`
- `password_hash`, `password_salt`
- `role`: `customer`, `mechanic`, or `electrician`
- `latitude`, `longitude`
- `email_verified`, `phone_verified`
- `registration_verified`: account verified through the selected registration channel
- `verification_channel`: `email` or `phone`
- `created_at`

Technician latitude and longitude are required at registration and are saved with the user for nearby searches. Customer coordinates remain null.

### technician_profiles
- `user_id`: primary key and foreign key to `users.id`
- `workshop_name`
- `experience_years`
- `city`
- `service_area_limit`
- `specializations`
- `created_at`

Mechanic and electrician profile fields are saved when registration starts, and pending profile rows are only included in nearby results after the selected verification channel is confirmed. Re-registration updates the pending profile.

### email_verification_codes
Stores a hash, expiry, attempt count, and send time for pending email verification.

### phone_verification_codes
Stores the same verification metadata for pending SMS verification. Only the code for the selected registration channel is issued.

### password_reset_codes
Stores a hash, delivery channel, expiry, attempt count, and send time for each pending password reset.

### auth_sessions
Stores a SHA-256 session-token hash, user reference, and expiry.
Each signed-in user gets an independent session token; multiple account sessions can remain active at the same time.

### bookings
Persists customer service requests and assigns each to one verified mechanic or electrician account. The customer and technician references use cascading foreign keys.
- `id`: booking reference
- `customer_id`, `technician_id`: account references
- `technician_role`: `mechanic` or `electrician`
- `vehicle_type`, `vehicle_brand`, `vehicle_model`, `registration_number`
- `service_category`, `problem_id`, `problem_name`, `issue_type`, `problem_description`
- `customer_location`, `customer_latitude`, `customer_longitude`
- `labor_charge`, `labor_period`
- `payment_method`, `payment_status` (always `demo_not_processed`; no payment is taken)
- `complaint_photos_json`: validated photo names, MIME types, and sizes only; no image bytes or browser URLs
- `status`: `submitted`, `accepted`, `completed`, or `cancelled`
- `created_at`

The customer submits a booking to the selected verified technician within 25 km. The technician inbox filters by the authenticated technician's own user ID and role. SQLite indexes support inbox and customer history lookups. The demo currently creates requests as `submitted`; technician acceptance and status updates are not implemented.

## Payments
VME does not process payments or persist payment methods. Do not add a database for raw credit/debit card numbers, CVV, PINs, OTPs, or bank credentials. A future payment integration must use an approved provider-hosted checkout and store only the minimum non-sensitive provider references and transaction metadata needed by the application.

## Complaint photos
The current release keeps complaint photos as browser-local booking metadata only. It stores no file bytes or persistent photo records in SQLite. A production booking integration must use authenticated upload storage, validate MIME type and size server-side, limit access to the customer and assigned technician, and define retention/deletion rules.

## Constraints and indexes
- Foreign keys are enabled.
- Sessions and verification/reset rows use cascading deletion with their user.
- Booking records are deleted if the customer or assigned technician account is deleted.
- Session and code expiry indexes support cleanup.
- Username, email, phone, and registration IDs are unique.
- Existing email-verified accounts are retained as registration-verified during schema migration.

## Operational rules
- Never store raw verification codes or session tokens.
- Password hashes use Node.js scrypt with an independent per-user salt.
- Cleanup expired session and code records during authentication maintenance.
- Back up both the SQLite file and `.auth-secret`; changing the secret invalidates signed application state.
- WAL mode is enabled for the main database connection.
