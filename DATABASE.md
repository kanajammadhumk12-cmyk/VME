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
- `email_verified`
- `created_at`

### email_verification_codes
Stores a hash, expiry, attempt count, and send time for each pending email verification.

### password_reset_codes
Stores a hash, expiry, attempt count, and send time for each pending password reset.

### auth_sessions
Stores a SHA-256 session-token hash, user reference, and expiry.

## Constraints and indexes
- Foreign keys are enabled.
- Sessions and verification/reset rows use cascading deletion with their user.
- Session and code expiry indexes support cleanup.
- Username, email, phone, and registration IDs are unique.

## Operational rules
- Never store raw verification codes or session tokens.
- Password hashes use Node.js scrypt with an independent per-user salt.
- Cleanup expired session and code records during authentication maintenance.
- Back up both the SQLite file and `.auth-secret`; changing the secret invalidates signed application state.
- WAL mode is enabled for the main database connection.
