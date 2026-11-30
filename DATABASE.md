# VME Database

## Engine
VME uses SQLite through `better-sqlite3`. The default database is `backend/data/vme.sqlite`; configure `VME_DB_PATH` to select another file.

## Tables

### users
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

## Constraints and indexes
- Foreign keys are enabled.
- Sessions and verification/reset rows use cascading deletion with their user.
- Session and code expiry indexes support cleanup.
- Username, email, phone, and registration IDs are unique.
- Existing email-verified accounts are retained as registration-verified during schema migration.

## Operational rules
- Never store raw verification codes or session tokens.
- Password hashes use Node.js scrypt with an independent per-user salt.
- Cleanup expired session and code records during authentication maintenance.
- Back up both the SQLite file and `.auth-secret`; changing the secret invalidates signed application state.
- WAL mode is enabled for the main database connection.
