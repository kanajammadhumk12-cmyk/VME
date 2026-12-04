const { promisify } = require('node:util');
const fs = require('node:fs');
const {
  createHash,
  createHmac,
  randomBytes,
  randomInt,
  scrypt,
  timingSafeEqual
} = require('node:crypto');
const bcrypt = require('bcryptjs');
const path = require('node:path');
const Database = require('better-sqlite3');
const nodemailer = require('nodemailer');

const scryptAsync = promisify(scrypt);
const SESSION_COOKIE = 'vme_session';
const VERIFICATION_COOKIE = 'vme_verification';
const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;
const SESSION_DURATION_WITHOUT_REMEMBER_MS = 12 * 60 * 60 * 1000;
const VERIFICATION_SESSION_DURATION_MS = 2 * 60 * 60 * 1000;
const VERIFICATION_DURATION_MS = 5 * 60 * 1000;
const PASSWORD_RESET_DURATION_MS = 10 * 60 * 1000;
const RESEND_DELAY_MS = 60 * 1000;
const MAX_VERIFICATION_ATTEMPTS = 5;
const MAX_BODY_BYTES = 16 * 1024;
const PASSWORD_HASH_BYTES = 64;
const PASSWORD_SALT_BYTES = 16;
const VALID_ROLES = new Set(['customer', 'mechanic', 'electrician']);
const VALID_VEHICLE_TYPES = new Set([
  'bikes', 'scooters', 'petrol_hatchback', 'diesel_hatchback', 'petrol_sedan',
  'diesel_sedan', 'suvs_mpvs', 'ev_bikes', 'ev_scooters', 'ev_cars', 'commercial'
]);
const VERIFICATION_CODE_RE = /^\d{6}$/;

class AuthError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function normalizeBcryptPassword(password) {
  return createHash('sha256').update('vme-bcrypt-sha256\0').update(password).digest('base64');
}

async function hashPassword(password) {
  return { hash: await bcrypt.hash(normalizeBcryptPassword(password), 12), salt: '', algorithm: 'bcrypt' };
}

async function verifyPassword(password, user, dummyHash) {
  if (!user) return bcrypt.compare(normalizeBcryptPassword(password), dummyHash);
  if (user.password_algorithm === 'bcrypt' || user.password_hash.startsWith('$2')) {
    return bcrypt.compare(normalizeBcryptPassword(password), user.password_hash);
  }

  const salt = user ? Buffer.from(user.password_salt, 'hex') : Buffer.alloc(PASSWORD_SALT_BYTES);
  const candidateHash = await scryptAsync(password, salt, PASSWORD_HASH_BYTES);
  const expectedHash = user ? user.password_hash : '0'.repeat(PASSWORD_HASH_BYTES * 2);
  return safeEqualHex(candidateHash.toString('hex'), expectedHash);
}

function safeEqualHex(left, right) {
  if (typeof left !== 'string' || typeof right !== 'string' || left.length !== right.length) return false;
  return timingSafeEqual(Buffer.from(left, 'hex'), Buffer.from(right, 'hex'));
}

function otpEmailHtml(heading, description, code, expiry) {
  return `<div style="margin:0;padding:32px 16px;background:#f1f5f9;font-family:Arial,sans-serif;color:#172033"><div style="max-width:480px;margin:0 auto;padding:32px;background:#fff;border-radius:16px"><div style="font-size:22px;font-weight:800;letter-spacing:2px;color:#0f766e">VME</div><h1 style="margin:24px 0 8px;font-size:22px">${heading}</h1><p style="line-height:1.6;color:#475569">${description}</p><div style="margin:24px 0;padding:18px;border-radius:12px;background:#f0fdfa;text-align:center;font-size:32px;font-weight:800;letter-spacing:8px;color:#115e59">${code}</div><p style="line-height:1.6;color:#475569">This code expires in ${expiry}. If you did not request it, you can ignore this email.</p><hr style="margin:24px 0;border:0;border-top:1px solid #e2e8f0"><p style="margin:0;font-size:12px;color:#64748b">VME — Vehicle Mechanic Electrician</p></div></div>`;
}

function safeUser(user) {
  return {
    id: user.id,
    registrationId: user.registration_id || null,
    name: user.full_name,
    username: user.username,
    email: user.email,
    phone: user.phone,
    role: user.role,
    emailVerified: user.email_verified === 1,
    phoneVerified: user.phone_verified === 1,
    registrationVerified: user.registration_verified === 1
  };
}

function getCookie(req, name) {
  const cookieHeader = req.headers.cookie || '';
  for (const part of cookieHeader.split(';')) {
    const separator = part.indexOf('=');
    if (separator < 0 || part.slice(0, separator).trim() !== name) continue;
    return part.slice(separator + 1).trim();
  }
  return '';
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

async function readJson(req) {
  const contentType = req.headers['content-type'] || '';
  if (!contentType.toLowerCase().startsWith('application/json')) {
    throw new AuthError(415, 'Content-Type must be application/json.');
  }

  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw new AuthError(413, 'Request body is too large.');
    chunks.push(chunk);
  }

  let parsed;
  try {
    parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    throw new AuthError(400, 'Request body must contain valid JSON.');
  }

  if (!parsed || Array.isArray(parsed) || typeof parsed !== 'object') {
    throw new AuthError(400, 'Request body must contain valid JSON.');
  }
  return parsed;
}

function validateSameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return;

  try {
    if (new URL(origin).host !== req.headers.host) {
      throw new AuthError(403, 'Cross-origin authentication requests are not allowed.');
    }
  } catch (error) {
    if (error instanceof AuthError) throw error;
    throw new AuthError(403, 'Invalid request origin.');
  }
}

function normalizeRegistration(body) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const rawPhone = typeof body.phone === 'string' ? body.phone.trim() : '';
  const phoneE164 = rawPhone.replace(/[\s().-]/g, '');
  const phone = rawPhone.replace(/\D/g, '');
  const password = typeof body.password === 'string' ? body.password : '';
  const role = typeof body.role === 'string' ? body.role.trim().toLowerCase() : '';
  if (name.length < 2 || name.length > 100) throw new AuthError(400, 'Enter a name between 2 and 100 characters.');
  if (!/^[a-z0-9_.-]{3,30}$/.test(username)) throw new AuthError(400, 'Username must be 3–30 characters and use letters, numbers, dots, underscores, or hyphens.');
  if (!isValidEmail(email)) throw new AuthError(400, 'Enter a valid email address.');
  if (!/^\+[1-9]\d{7,14}$/.test(phoneE164)) {
    throw new AuthError(400, 'Enter a mobile number in international format, including its + country code.');
  }
  if (password.length < 12 || password.length > 128) throw new AuthError(400, 'Password must be between 12 and 128 characters.');
  if (!VALID_ROLES.has(role)) throw new AuthError(400, 'Select a valid account type.');
  const coordinates = normalizeTechnicianLocation(body, role);
  const technicianProfile = normalizeTechnicianProfile(body, role);

  return {
    name,
    username,
    email,
    phone,
    phoneE164,
    password,
    role,
    ...coordinates,
    ...technicianProfile
  };
}

function normalizeTechnicianLocation(body, role) {
  if (role === 'customer') return { latitude: null, longitude: null };

  const latitude = parseCoordinate(body.latitude);
  const longitude = parseCoordinate(body.longitude);
  if (latitude === null || latitude < -90 || latitude > 90 || longitude === null || longitude < -180 || longitude > 180) {
    throw new AuthError(400, 'Share a valid workshop location to register as a technician.');
  }
  return { latitude, longitude };
}

function normalizeTechnicianProfile(body, role) {
  if (role === 'customer') return { technicianProfile: null };

  const profileText = (key, label, maxLength, fallback = '') => {
    if (body[key] === undefined) {
      if (fallback) return fallback;
      throw new AuthError(400, `${label} is required.`);
    }
    if (typeof body[key] !== 'string') throw new AuthError(400, `${label} must be text.`);
    const value = body[key].trim();
    if (!value) throw new AuthError(400, `${label} is required.`);
    if (value.length > maxLength) throw new AuthError(400, `${label} must be ${maxLength} characters or fewer.`);
    return value;
  };
  const rawExperience = body.experienceYears;
  if (rawExperience !== undefined && typeof rawExperience !== 'number' && typeof rawExperience !== 'string') {
    throw new AuthError(400, 'Enter experience as a whole number between 0 and 80 years.');
  }
  const experienceYears = typeof rawExperience === 'string' && !rawExperience.trim()
    ? Number.NaN
    : rawExperience === undefined ? Number.NaN : Number(rawExperience);
  if (!Number.isInteger(experienceYears) || experienceYears < 0 || experienceYears > 80) {
    throw new AuthError(400, 'Enter experience as a whole number between 0 and 80 years.');
  }

  return {
    technicianProfile: {
      workshopName: profileText('workshopName', 'Workshop name', 150),
      experienceYears,
      city: profileText('city', 'Service location', 100),
      serviceAreaLimit: profileText('serviceAreaLimit', 'Service area', 100),
      specializations: profileText('specializations', 'Specializations', 500)
    }
  };
}

function parseCoordinate(value) {
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  if (typeof value === 'string' && !value.trim()) return null;
  const coordinate = Number(value);
  return Number.isFinite(coordinate) ? coordinate : null;
}

function isValidEmail(value) {
  if (typeof value !== 'string' || value.length > 254 || value.includes(' ')) return false;

  const atIndex = value.indexOf('@');
  if (atIndex <= 0 || atIndex !== value.lastIndexOf('@')) return false;

  const localPart = value.slice(0, atIndex);
  const domainPart = value.slice(atIndex + 1);
  if (!localPart || !domainPart || domainPart.includes('..') || localPart.includes('..')) return false;
  if (localPart.startsWith('.') || localPart.endsWith('.') || domainPart.startsWith('.') || domainPart.endsWith('.')) return false;
  if (!domainPart.includes('.')) return false;

  const domainSegments = domainPart.split('.');
  return domainSegments.every(segment => segment.length > 0 && !segment.startsWith('-') && !segment.endsWith('-'));
}

function isValidCode(value) {
  return typeof value === 'string' && VERIFICATION_CODE_RE.test(value);
}

function getTwilioVerifyCredentials() {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const serviceSid = process.env.TWILIO_VERIFY_SERVICE_SID;
  if (!accountSid || !authToken || !serviceSid) {
    throw new AuthError(503, 'Phone verification is not configured. Set the Twilio credentials and Verify Service SID in the server environment.');
  }
  return { accountSid, authToken, serviceSid };
}

async function requestTwilioVerification(endpoint, parameters, { invalidWhenNotFound = false } = {}) {
  const { accountSid, authToken, serviceSid } = getTwilioVerifyCredentials();
  const response = await fetch(
    `https://verify.twilio.com/v2/Services/${encodeURIComponent(serviceSid)}/${endpoint}`,
    {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from([accountSid, authToken].join(':')).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: new URLSearchParams(parameters),
      signal: AbortSignal.timeout(15000)
    }
  );
  const result = await response.json().catch(() => ({}));
  if (invalidWhenNotFound && response.status === 404) return null;
  if (!response.ok) throw new Error(`Twilio Verify rejected the request (HTTP ${response.status}).`);
  return result;
}

async function startTwilioVerification(to) {
  await requestTwilioVerification('Verifications', {
    To: to,
    Channel: 'sms',
    CustomFriendlyName: 'VME'
  });
}

async function checkTwilioVerification(to, code) {
  const result = await requestTwilioVerification(
    'VerificationCheck',
    { To: to, Code: code },
    { invalidWhenNotFound: true }
  );
  return result?.status === 'approved';
}

const PREFIX_BY_ROLE = {
  mechanic: 'VME-MECH',
  electrician: 'VME-ELEC'
};

function getAuthSecret(databasePath) {
  let secret = process.env.AUTH_SECRET;
  if (!secret) {
    const secretPath = path.join(path.dirname(databasePath), '.auth-secret');
    try {
      fs.writeFileSync(secretPath, randomBytes(32).toString('hex'), { flag: 'wx', mode: 0o600 });
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
    }
    secret = fs.readFileSync(secretPath, 'utf8').trim();
  }
  if (secret.length < 32) throw new Error('AUTH_SECRET must be at least 32 characters long.');
  return secret;
}

function generateRegistrationId(database, role) {
  const prefix = PREFIX_BY_ROLE[role];
  if (!prefix) return null;

  const findUser = database.prepare('SELECT id FROM users WHERE registration_id = ?');
  for (let i = 0; i < 200; i++) {
    const candidate = `${prefix}-${randomInt(1000, 10000)}`;
    if (!findUser.get(candidate)) return candidate;
  }
  return `${prefix}-${Date.now().toString().slice(-6)}`;
}

function addMissingColumns(database, tableName, columnDefinitions) {
  const columns = new Set(database.prepare(`PRAGMA table_info(${tableName})`).all().map(column => column.name));
  for (const [name, definition] of Object.entries(columnDefinitions)) {
    if (!columns.has(name)) database.exec(`ALTER TABLE ${tableName} ADD COLUMN ${name} ${definition}`);
  }
}

function assignMissingRegistrationIds(database) {
  const technicians = database.prepare(
    "SELECT id, role FROM users WHERE registration_id IS NULL AND role IN ('mechanic', 'electrician')"
  ).all();
  const update = database.prepare('UPDATE users SET registration_id = ? WHERE id = ?');
  for (const user of technicians) {
    update.run(generateRegistrationId(database, user.role), user.id);
  }
}

function migrateAuthDatabase(database) {
  addMissingColumns(database, 'users', {
    latitude: 'REAL',
    longitude: 'REAL',
    registration_id: 'TEXT',
    password_algorithm: "TEXT NOT NULL DEFAULT 'scrypt'",
    phone_verified: 'INTEGER NOT NULL DEFAULT 0',
    registration_verified: 'INTEGER NOT NULL DEFAULT 0',
    verification_channel: "TEXT NOT NULL DEFAULT 'email'",
    pending_email: 'TEXT COLLATE NOCASE',
    pending_phone: 'TEXT'
  });
  database.exec(`
    UPDATE users SET registration_verified = 1
  `);
  database.exec('DELETE FROM verification_sessions');
  addMissingColumns(database, 'password_reset_codes', {
    channel: "TEXT NOT NULL DEFAULT 'email'"
  });
  database.exec('CREATE UNIQUE INDEX IF NOT EXISTS users_registration_id_idx ON users(registration_id)');
  database.exec(`
    CREATE UNIQUE INDEX IF NOT EXISTS users_pending_email_idx ON users(pending_email) WHERE pending_email IS NOT NULL;
    CREATE UNIQUE INDEX IF NOT EXISTS users_pending_phone_idx ON users(pending_phone) WHERE pending_phone IS NOT NULL;
  `);
  assignMissingRegistrationIds(database);
}

function createAuthService({
  createTransport = nodemailer.createTransport,
  sendSms = startTwilioVerification,
  verifySms = checkTwilioVerification
} = {}) {
  const databasePath = process.env.VME_DB_PATH || path.join(__dirname, 'data', 'vme.sqlite');
  fs.mkdirSync(path.dirname(databasePath), { recursive: true });
  const secret = getAuthSecret(databasePath);

  const database = new Database(databasePath);
  database.pragma('journal_mode = WAL');
  database.pragma('foreign_keys = ON');
  database.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      registration_id TEXT UNIQUE,
      full_name TEXT NOT NULL,
      username TEXT NOT NULL COLLATE NOCASE UNIQUE,
      email TEXT NOT NULL COLLATE NOCASE UNIQUE,
      phone TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      password_algorithm TEXT NOT NULL DEFAULT 'scrypt',
      role TEXT NOT NULL CHECK (role IN ('customer', 'mechanic', 'electrician')),
      latitude REAL,
      longitude REAL,
      email_verified INTEGER NOT NULL DEFAULT 0,
      phone_verified INTEGER NOT NULL DEFAULT 0,
      registration_verified INTEGER NOT NULL DEFAULT 0,
      verification_channel TEXT NOT NULL DEFAULT 'email' CHECK (verification_channel IN ('email', 'phone')),
      pending_email TEXT COLLATE NOCASE,
      pending_phone TEXT,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS technician_profiles (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      workshop_name TEXT NOT NULL DEFAULT '',
      experience_years INTEGER NOT NULL DEFAULT 1 CHECK (experience_years BETWEEN 0 AND 80),
      city TEXT NOT NULL DEFAULT 'Bengaluru',
      service_area_limit TEXT NOT NULL DEFAULT '15 km radius',
      specializations TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS email_verification_codes (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      code_hash TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      sent_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS phone_verification_codes (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      code_hash TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      sent_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS password_reset_codes (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      code_hash TEXT NOT NULL,
      channel TEXT NOT NULL DEFAULT 'email' CHECK (channel IN ('email', 'phone')),
      expires_at INTEGER NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      sent_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS auth_sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS verification_sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS contact_verification_changes (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      channel TEXT NOT NULL CHECK (channel IN ('email', 'phone')),
      contact_value TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      technician_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      technician_role TEXT NOT NULL CHECK (technician_role IN ('mechanic', 'electrician')),
      vehicle_type TEXT NOT NULL,
      vehicle_brand TEXT NOT NULL,
      vehicle_model TEXT NOT NULL,
      registration_number TEXT NOT NULL DEFAULT '',
      service_category TEXT NOT NULL,
      problem_id TEXT NOT NULL,
      problem_name TEXT NOT NULL,
      issue_type TEXT,
      problem_description TEXT NOT NULL DEFAULT '',
      customer_location TEXT NOT NULL,
      customer_latitude REAL NOT NULL,
      customer_longitude REAL NOT NULL,
      labor_charge INTEGER NOT NULL,
      labor_period TEXT NOT NULL,
      payment_method TEXT NOT NULL,
      payment_status TEXT NOT NULL DEFAULT 'demo_not_processed'
        CHECK (payment_status = 'demo_not_processed'),
      complaint_photos_json TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'submitted'
        CHECK (status IN ('submitted', 'accepted', 'completed', 'cancelled')),
      created_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS auth_sessions_expires_at_idx ON auth_sessions(expires_at);
    CREATE INDEX IF NOT EXISTS verification_sessions_expires_at_idx ON verification_sessions(expires_at);
    CREATE INDEX IF NOT EXISTS verification_codes_expires_at_idx ON email_verification_codes(expires_at);
    CREATE INDEX IF NOT EXISTS phone_verification_codes_expires_at_idx ON phone_verification_codes(expires_at);
    CREATE UNIQUE INDEX IF NOT EXISTS contact_verification_values_idx
      ON contact_verification_changes(channel, contact_value COLLATE NOCASE);
    CREATE INDEX IF NOT EXISTS bookings_customer_created_idx ON bookings(customer_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS bookings_technician_created_idx ON bookings(technician_id, created_at DESC);
  `);

  migrateAuthDatabase(database);
  database.exec(`
    CREATE VIEW IF NOT EXISTS customers AS
      SELECT id, registration_id, full_name, username, email, phone, role,
        latitude, longitude, email_verified, phone_verified, registration_verified, created_at
      FROM users
      WHERE role = 'customer';

    CREATE VIEW IF NOT EXISTS mechanics AS
      SELECT users.id, users.registration_id, users.full_name, users.username, users.email, users.phone,
        users.role, users.latitude, users.longitude, users.email_verified, users.phone_verified,
        users.registration_verified, technician_profiles.workshop_name, technician_profiles.experience_years,
        technician_profiles.city, technician_profiles.service_area_limit, technician_profiles.specializations,
        users.created_at
      FROM users
      LEFT JOIN technician_profiles ON technician_profiles.user_id = users.id
      WHERE users.role = 'mechanic';

    CREATE VIEW IF NOT EXISTS electricians AS
      SELECT users.id, users.registration_id, users.full_name, users.username, users.email, users.phone,
        users.role, users.latitude, users.longitude, users.email_verified, users.phone_verified,
        users.registration_verified, technician_profiles.workshop_name, technician_profiles.experience_years,
        technician_profiles.city, technician_profiles.service_area_limit, technician_profiles.specializations,
        users.created_at
      FROM users
      LEFT JOIN technician_profiles ON technician_profiles.user_id = users.id
      WHERE users.role = 'electrician';
  `);

  function execute(sql, parameters = []) {
    return database.prepare(sql).run(...parameters);
  }

  function first(sql, parameters = []) {
    return database.prepare(sql).get(...parameters) || null;
  }

  function transaction(work) {
    return database.transaction(work)();
  }

  const ready = Promise.resolve();
  execute('DELETE FROM auth_sessions WHERE expires_at <= ?', [Date.now()]);
  execute('DELETE FROM verification_sessions WHERE expires_at <= ?', [Date.now()]);
  execute('DELETE FROM email_verification_codes WHERE expires_at <= ?', [Date.now()]);
  execute('DELETE FROM phone_verification_codes WHERE expires_at <= ?', [Date.now()]);
  execute('DELETE FROM password_reset_codes WHERE expires_at <= ?', [Date.now()]);

  const rateLimits = new Map();
  const dummyBcryptHash = bcrypt.hashSync(randomBytes(32).toString('hex'), 12);
  let smtpTransport;

  function rateLimit(req, action, limit, windowMs) {
    const now = Date.now();
    const address = req.socket.remoteAddress || 'unknown';
    const key = `${action}:${address}`;
    const record = rateLimits.get(key);

    if (!record || now >= record.resetAt) {
      rateLimits.set(key, { count: 1, resetAt: now + windowMs });
      return;
    }

    record.count += 1;
    if (record.count > limit) {
      throw new AuthError(429, 'Too many attempts. Please wait before trying again.');
    }

    if (rateLimits.size > 10000) {
      for (const [entryKey, entry] of rateLimits) {
        if (now >= entry.resetAt) rateLimits.delete(entryKey);
      }
    }
  }

  function getSmtpTransport() {
    const host = process.env.SMTP_HOST;
    const port = Number(process.env.SMTP_PORT || 587);
    const user = process.env.SMTP_USER;
    const password = process.env.SMTP_PASSWORD;
    const from = process.env.SMTP_FROM;

    if (!host || !user || !password || !from || !Number.isInteger(port) || port < 1 || port > 65535) {
      throw new AuthError(503, 'Email verification is not configured. Set the SMTP settings in the server environment.');
    }

    if (!smtpTransport) {
      smtpTransport = createTransport({
        host,
        port,
        secure: process.env.SMTP_SECURE === 'true',
        auth: { user, pass: password },
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000
      });
    }

    return { transport: smtpTransport, from };
  }

  function hashVerificationCode(code) {
    return createHmac('sha256', secret).update(code).digest('hex');
  }

  function appendSetCookie(res, value) {
    const current = res.getHeader('Set-Cookie');
    res.setHeader('Set-Cookie', current
      ? [...(Array.isArray(current) ? current : [current]), value]
      : value);
  }

  function createSession(userId, res, rememberMe = true) {
    const token = randomBytes(32).toString('base64url');
    const now = Date.now();
    const durationMs = rememberMe ? SESSION_DURATION_MS : SESSION_DURATION_WITHOUT_REMEMBER_MS;
    const expiresAt = now + durationMs;
    const tokenHash = createHash('sha256').update(token).digest('hex');

    execute(`
      INSERT INTO auth_sessions (token_hash, user_id, expires_at, created_at)
      VALUES (?, ?, ?, ?)
    `, [tokenHash, userId, expiresAt, now]);

    const cookieParts = [
      `${SESSION_COOKIE}=${token}`,
      'Path=/',
      'HttpOnly',
      'SameSite=Lax'
    ];
    if (rememberMe) cookieParts.push(`Max-Age=${Math.floor(SESSION_DURATION_MS / 1000)}`);
    if (process.env.NODE_ENV === 'production') cookieParts.push('Secure');
    appendSetCookie(res, cookieParts.join('; '));
  }

  function createVerificationSession(userId, res) {
    const token = randomBytes(32).toString('base64url');
    const now = Date.now();
    execute(`
      INSERT INTO verification_sessions (token_hash, user_id, expires_at, created_at)
      VALUES (?, ?, ?, ?)
    `, [createHash('sha256').update(token).digest('hex'), userId, now + VERIFICATION_SESSION_DURATION_MS, now]);

    const cookieParts = [
      `${VERIFICATION_COOKIE}=${token}`,
      'Path=/',
      'HttpOnly',
      'SameSite=Lax',
      `Max-Age=${Math.floor(VERIFICATION_SESSION_DURATION_MS / 1000)}`
    ];
    if (process.env.NODE_ENV === 'production') cookieParts.push('Secure');
    appendSetCookie(res, cookieParts.join('; '));
  }

  function clearVerificationCookie(res) {
    const cookieParts = [`${VERIFICATION_COOKIE}=`, 'Path=/', 'HttpOnly', 'SameSite=Lax', 'Max-Age=0'];
    if (process.env.NODE_ENV === 'production') cookieParts.push('Secure');
    appendSetCookie(res, cookieParts.join('; '));
  }

  function clearSessionCookie(res) {
    const cookieParts = [`${SESSION_COOKIE}=`, 'Path=/', 'HttpOnly', 'SameSite=Lax', 'Max-Age=0'];
    if (process.env.NODE_ENV === 'production') cookieParts.push('Secure');
    appendSetCookie(res, cookieParts.join('; '));
  }

  async function getSessionUser(req) {
    const token = getCookie(req, SESSION_COOKIE);
    if (!token || token.length > 128) return null;

    const tokenHash = createHash('sha256').update(token).digest('hex');
    const session = await first(`
      SELECT users.*, auth_sessions.expires_at
      FROM auth_sessions
      JOIN users ON users.id = auth_sessions.user_id
      WHERE auth_sessions.token_hash = ?
    `, [tokenHash]);

    if (!session) return null;
    if (session.expires_at <= Date.now() || session.registration_verified !== 1) {
      await execute('DELETE FROM auth_sessions WHERE token_hash = ?', [tokenHash]);
      return null;
    }

    return session;
  }

  async function getVerificationUser(req) {
    const token = getCookie(req, VERIFICATION_COOKIE);
    if (!token || token.length > 128) return null;
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const session = await first(`
      SELECT users.*, verification_sessions.expires_at, verification_sessions.token_hash
      FROM verification_sessions
      JOIN users ON users.id = verification_sessions.user_id
      WHERE verification_sessions.token_hash = ?
    `, [tokenHash]);
    if (!session || session.expires_at <= Date.now()) {
      if (session) await execute('DELETE FROM verification_sessions WHERE token_hash = ?', [tokenHash]);
      return null;
    }
    return session;
  }

  async function sendVerificationEmail(email, code, from) {
    const { transport } = getSmtpTransport();
    await transport.sendMail({
      from,
      to: email,
      subject: 'Your VME email verification code',
      text: `Your VME verification code is ${code}. It expires in 5 minutes. If you did not request this code, you can ignore this email.`,
      html: otpEmailHtml('Verify your email', 'Enter this one-time code in VME to verify your account.', code, '5 minutes')
    });
  }

  async function sendPasswordResetEmail(email, code, from) {
    const { transport } = getSmtpTransport();
    await transport.sendMail({
      from,
      to: email,
      subject: 'Your VME password reset code',
      text: `Your VME password reset code is ${code}. It expires in 10 minutes. If you did not request this code, secure your account by ignoring this email and contacting VME support.`,
      html: otpEmailHtml('Reset your password', 'Enter this one-time code to continue resetting your VME password.', code, '10 minutes')
    });
  }

  function getVerificationTable(channel) {
    return channel === 'email' ? 'email_verification_codes' : 'phone_verification_codes';
  }

  function userHasBothVerifications(user) {
    return user.email_verified === 1 && user.phone_verified === 1;
  }

  async function registrationStatus(user) {
    const channelStatus = {};
    for (const channel of ['email', 'phone']) {
      const challenge = await first(`SELECT sent_at, expires_at FROM ${getVerificationTable(channel)} WHERE user_id = ?`, [user.id]);
      channelStatus[channel] = {
        verified: user[`${channel}_verified`] === 1,
        expiresInSeconds: challenge ? Math.max(0, Math.ceil((challenge.expires_at - Date.now()) / 1000)) : 0,
        resendAvailableInSeconds: challenge
          ? Math.max(0, Math.ceil((challenge.sent_at + RESEND_DELAY_MS - Date.now()) / 1000))
          : 0
      };
    }
    return { user: safeUser(user), verification: channelStatus };
  }

  async function register(req, res) {
    rateLimit(req, 'register', 10, 15 * 60 * 1000);
    const input = normalizeRegistration(await readJson(req));
    const duplicate = await first(`
      SELECT id FROM users WHERE email = ? OR LOWER(username) = LOWER(?) OR phone = ?
    `, [input.email, input.username, input.phone]);
    if (duplicate) {
      throw new AuthError(409, 'An account already exists with that email, username, or phone number. Sign in to continue.');
    }

    const { hash: passwordHash, salt: passwordSalt, algorithm: passwordAlgorithm } = await hashPassword(input.password);
    const now = Date.now();
    const userId = randomBytes(16).toString('hex');
    const registrationId = input.role === 'customer' ? null : generateRegistrationId(database, input.role);

    try {
      transaction(() => {
        execute(`
          INSERT INTO users (
            id, registration_id, full_name, username, email, phone, password_hash, password_salt,
            password_algorithm, role, latitude, longitude, registration_verified, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
        `, [
          userId,
          registrationId,
          input.name,
          input.username,
          input.email,
          input.phone,
          passwordHash,
          passwordSalt,
          passwordAlgorithm,
          input.role,
          input.latitude,
          input.longitude,
          now
        ]);
        if (input.technicianProfile) {
          const profile = input.technicianProfile;
          execute(`
            INSERT INTO technician_profiles (
              user_id, workshop_name, experience_years, city, service_area_limit, specializations, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
          `, [
            userId,
            profile.workshopName,
            profile.experienceYears,
            profile.city,
            profile.serviceAreaLimit,
            profile.specializations,
            now
          ]);
        }
      });
    } catch (error) {
      if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        throw new AuthError(409, 'An account already exists with that email, username, or phone number.');
      }
      throw error;
    }

    createSession(userId, res);
    createVerificationSession(userId, res);
    const user = await first('SELECT * FROM users WHERE id = ?', [userId]);
    sendJson(res, 201, {
      message: 'Account created. Email and mobile verification are optional.',
      ...await registrationStatus(user)
    });
  }

  async function sendVerificationCode(req, res) {
    rateLimit(req, 'verification-send', 20, 15 * 60 * 1000);
    const body = await readJson(req);
    const channel = typeof body.channel === 'string' ? body.channel.trim().toLowerCase() : '';
    if (!['email', 'phone'].includes(channel)) throw new AuthError(400, 'Choose email or mobile verification.');

    const user = await getVerificationUser(req);
    if (!user) throw new AuthError(401, 'Your verification session expired. Sign in again to continue.');
    if (user[`${channel}_verified`] === 1) throw new AuthError(409, `Your ${channel} is already verified.`);

    const table = getVerificationTable(channel);
    const previous = await first(`SELECT sent_at FROM ${table} WHERE user_id = ?`, [user.id]);
    if (previous && Date.now() - previous.sent_at < RESEND_DELAY_MS) {
      const waitSeconds = Math.max(1, Math.ceil((previous.sent_at + RESEND_DELAY_MS - Date.now()) / 1000));
      throw new AuthError(429, `Please wait ${waitSeconds} seconds before requesting another code.`);
    }

    const code = channel === 'email' ? String(randomInt(100000, 1000000)) : null;
    const now = Date.now();
    await execute(`
      INSERT INTO ${table} (user_id, code_hash, expires_at, attempts, sent_at)
      VALUES (?, ?, ?, 0, ?)
      ON CONFLICT(user_id) DO UPDATE SET
        code_hash = excluded.code_hash,
        expires_at = excluded.expires_at,
        attempts = 0,
        sent_at = excluded.sent_at
    `, [user.id, hashVerificationCode(code || randomBytes(32).toString('hex')), now + VERIFICATION_DURATION_MS, now]);

    try {
      if (channel === 'email') {
        await sendVerificationEmail(user.email, code, getSmtpTransport().from);
      } else {
        await sendSms(`+${user.phone}`, 'verification');
      }
    } catch (error) {
      await execute(`DELETE FROM ${table} WHERE user_id = ?`, [user.id]);
      console.error(`${channel} verification delivery failed:`, error.code || error.message);
      if (error instanceof AuthError) throw error;
      throw new AuthError(503, `We could not send the ${channel === 'phone' ? 'SMS' : 'email'} verification code. Check the provider settings and try again.`);
    }

    sendJson(res, 202, {
      message: `Verification code sent to your ${channel === 'phone' ? 'mobile number' : 'email address'}. It expires in 5 minutes.`,
      channel,
      expiresInSeconds: Math.floor(VERIFICATION_DURATION_MS / 1000),
      resendAvailableInSeconds: Math.floor(RESEND_DELAY_MS / 1000)
    });
  }

  async function verifyChallenge(user, channel, code) {
    const table = getVerificationTable(channel);
    const challenge = await first(`SELECT * FROM ${table} WHERE user_id = ?`, [user.id]);
    if (!challenge) throw new AuthError(400, 'Request a new verification code first.');
    if (challenge.expires_at <= Date.now()) {
      await execute(`DELETE FROM ${table} WHERE user_id = ?`, [user.id]);
      throw new AuthError(400, 'That verification code expired. Request a new code.');
    }
    if (challenge.attempts >= MAX_VERIFICATION_ATTEMPTS) {
      throw new AuthError(429, 'Too many incorrect codes. Request a new verification code.');
    }
    const codeMatches = channel === 'phone'
      ? await verifySms(`+${user.phone}`, code)
      : safeEqualHex(hashVerificationCode(code), challenge.code_hash);
    if (!codeMatches) {
      const attempts = challenge.attempts + 1;
      if (attempts >= MAX_VERIFICATION_ATTEMPTS) {
        await execute(`UPDATE ${table} SET attempts = ? WHERE user_id = ?`, [attempts, user.id]);
        throw new AuthError(429, 'Too many incorrect codes. Request a new verification code.');
      }
      await execute(`UPDATE ${table} SET attempts = ? WHERE user_id = ?`, [attempts, user.id]);
      throw new AuthError(400, `The ${channel === 'phone' ? 'SMS' : 'email'} code is incorrect. ${MAX_VERIFICATION_ATTEMPTS - attempts} attempts remain.`);
    }

    transaction(() => {
      execute(`UPDATE users SET ${channel}_verified = 1 WHERE id = ?`, [user.id]);
      execute(`DELETE FROM ${table} WHERE user_id = ?`, [user.id]);
    });
    return first('SELECT * FROM users WHERE id = ?', [user.id]);
  }

  async function verifyRegistration(req, res, forcedChannel = null) {
    rateLimit(req, 'verification-check', 20, 15 * 60 * 1000);
    const body = await readJson(req);
    const channel = forcedChannel || (typeof body.channel === 'string'
      ? body.channel.trim().toLowerCase()
      : typeof body.verificationChannel === 'string' ? body.verificationChannel.trim().toLowerCase() : '');
    const code = typeof body.code === 'string' ? body.code.trim() : '';
    if (!['email', 'phone'].includes(channel) || !isValidCode(code)) {
      throw new AuthError(400, 'Choose a verification method and enter its six-digit code.');
    }
    const user = await getVerificationUser(req);
    if (!user) throw new AuthError(401, 'Your verification session expired. Sign in again to continue.');
    if (body.email && body.email.trim().toLowerCase() !== user.email) {
      throw new AuthError(403, 'The email does not match your verification session.');
    }
    if (user[`${channel}_verified`] === 1) throw new AuthError(409, `Your ${channel} is already verified.`);
    const updatedUser = await verifyChallenge(user, channel, code);
    sendJson(res, 200, await registrationStatus(updatedUser));
  }

  async function completeRegistrationVerification(req, res) {
    const user = await getVerificationUser(req);
    if (!user) throw new AuthError(401, 'Your verification session expired. Sign in again to continue.');
    const current = await first('SELECT * FROM users WHERE id = ?', [user.id]);
    if (!userHasBothVerifications(current) || current.registration_verified !== 1) {
      throw new AuthError(403, 'Verify both your email address and mobile number before continuing.');
    }
    execute('DELETE FROM verification_sessions WHERE user_id = ?', [user.id]);
    createSession(user.id, res);
    clearVerificationCookie(res);
    sendJson(res, 200, { user: safeUser(current) });
  }

  async function verificationStatus(req, res) {
    const user = await getVerificationUser(req);
    if (!user) throw new AuthError(401, 'Your verification session expired. Sign in again to continue.');
    sendJson(res, 200, await registrationStatus(user));
  }

  async function changePendingContact(req, res) {
    rateLimit(req, 'pending-contact-change', 5, 15 * 60 * 1000);
    const user = await getVerificationUser(req);
    if (!user) throw new AuthError(401, 'Your verification session expired. Sign in again to continue.');
    const body = await readJson(req);
    const channel = typeof body.channel === 'string' ? body.channel.trim().toLowerCase() : '';
    if (!['email', 'phone'].includes(channel)) throw new AuthError(400, 'Choose email or mobile number.');
    if (user[`${channel}_verified`] === 1) {
      throw new AuthError(409, `Your verified ${channel} cannot be changed in this verification step.`);
    }

    let value;
    if (channel === 'email') {
      value = typeof body.value === 'string' ? body.value.trim().toLowerCase() : '';
      if (!isValidEmail(value)) throw new AuthError(400, 'Enter a valid email address.');
    } else {
      const rawPhone = typeof body.value === 'string' ? body.value.trim() : '';
      const phoneE164 = rawPhone.replace(/[\s().-]/g, '');
      if (!/^\+[1-9]\d{7,14}$/.test(phoneE164)) {
        throw new AuthError(400, 'Enter a mobile number with its + country code.');
      }
      value = phoneE164.replace(/\D/g, '');
    }
    if (value === user[channel === 'email' ? 'email' : 'phone']) {
      throw new AuthError(409, `That ${channel} is already registered.`);
    }

    const duplicate = await first(`
      SELECT id FROM users WHERE id != ? AND ${channel} = ?
    `, [user.id, value]);
    if (duplicate) throw new AuthError(409, `That ${channel === 'email' ? 'email address' : 'mobile number'} is already in use.`);

    const table = getVerificationTable(channel);
    try {
      transaction(() => {
        execute(`UPDATE users SET ${channel} = ? WHERE id = ?`, [value, user.id]);
        execute(`DELETE FROM ${table} WHERE user_id = ?`, [user.id]);
      });
    } catch (error) {
      if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        throw new AuthError(409, `That ${channel === 'email' ? 'email address' : 'mobile number'} is already in use.`);
      }
      throw error;
    }
    const updatedUser = await first('SELECT * FROM users WHERE id = ?', [user.id]);
    sendJson(res, 200, await registrationStatus(updatedUser));
  }

  async function verifyEmail(req, res) {
    await verifyRegistration(req, res, 'email');
  }

  async function login(req, res) {
    rateLimit(req, 'login', 10, 15 * 60 * 1000);
    const body = await readJson(req);
    const identifier = typeof body.emailOrPhone === 'string' ? body.emailOrPhone.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const requestedRole = typeof body.role === 'string' ? body.role.trim().toLowerCase() : '';
    const rememberMe = body.rememberMe === true;
    if (!identifier || identifier.length > 254 || password.length > 128) {
      throw new AuthError(400, 'Enter your email or phone number and password.');
    }
    if (requestedRole && !VALID_ROLES.has(requestedRole)) {
      throw new AuthError(400, 'Select a valid account type.');
    }

    const isEmail = identifier.includes('@');
    const isRegId = /^VME-(MECH|ELEC)-\d+$/i.test(identifier);
    const normalizedIdentifier = isEmail ? identifier.toLowerCase() : identifier.replace(/\D/g, '');
    const user = await first(`
      SELECT * FROM users
      WHERE (email = ? OR phone = ? OR UPPER(registration_id) = UPPER(?) OR LOWER(username) = LOWER(?))
    `, [
      isEmail ? normalizedIdentifier : '',
      isEmail || isRegId ? '' : normalizedIdentifier,
      isRegId ? identifier : '',
      identifier
    ]);

    if (!await verifyPassword(password, user, dummyBcryptHash)) {
      throw new AuthError(401, 'Invalid registration ID, email/phone, or password.');
    }
    if (requestedRole && requestedRole !== user.role) {
      throw new AuthError(403, 'That account does not have the selected role.');
    }

    if (user.password_algorithm !== 'bcrypt') {
      const upgraded = await hashPassword(password);
      await execute(`
        UPDATE users SET password_hash = ?, password_salt = ?, password_algorithm = ? WHERE id = ?
      `, [upgraded.hash, upgraded.salt, upgraded.algorithm, user.id]);
    }
    createSession(user.id, res, rememberMe);
    sendJson(res, 200, { user: safeUser(user) });
  }

  async function logout(req, res) {
    const token = getCookie(req, SESSION_COOKIE);
    if (token && token.length <= 128) {
      const tokenHash = createHash('sha256').update(token).digest('hex');
      await execute('DELETE FROM auth_sessions WHERE token_hash = ?', [tokenHash]);
    }

    const verificationToken = getCookie(req, VERIFICATION_COOKIE);
    if (verificationToken && verificationToken.length <= 128) {
      await execute('DELETE FROM verification_sessions WHERE token_hash = ?', [
        createHash('sha256').update(verificationToken).digest('hex')
      ]);
    }

    clearSessionCookie(res);
    clearVerificationCookie(res);
    sendJson(res, 200, { message: 'You have been signed out.' });
  }

  async function sendPasswordResetForUser(user, channel) {
    const previousCode = await first(`
      SELECT sent_at FROM password_reset_codes WHERE user_id = ?
    `, [user.id]);
    if (previousCode && Date.now() - previousCode.sent_at < RESEND_DELAY_MS) {
      const waitSeconds = Math.ceil((previousCode.sent_at + RESEND_DELAY_MS - Date.now()) / 1000);
      throw new AuthError(429, `Please wait ${waitSeconds} seconds before requesting another reset code.`);
    }

    const code = channel === 'email' ? String(randomInt(100000, 1000000)) : null;
    const now = Date.now();
    await execute(`
      INSERT INTO password_reset_codes (user_id, code_hash, channel, expires_at, attempts, sent_at)
      VALUES (?, ?, ?, ?, 0, ?)
      ON CONFLICT(user_id) DO UPDATE SET
        code_hash = excluded.code_hash,
        channel = excluded.channel,
        expires_at = excluded.expires_at,
        attempts = 0,
        sent_at = excluded.sent_at
    `, [user.id, hashVerificationCode(code || randomBytes(32).toString('hex')), channel, now + PASSWORD_RESET_DURATION_MS, now]);

    try {
      if (channel === 'phone') {
        await sendSms(`+${user.phone}`, 'password reset');
      } else {
        await sendPasswordResetEmail(user.email, code, getSmtpTransport().from);
      }
    } catch (error) {
      await execute('DELETE FROM password_reset_codes WHERE user_id = ?', [user.id]);
      console.error(`Password reset ${channel} delivery failed:`, error.code || error.message);
      if (error instanceof AuthError) throw error;
      throw new AuthError(503, `We could not send the password reset code by ${channel}. Check the provider settings and try again.`);
    }
  }

  async function requestPasswordReset(req, res) {
    rateLimit(req, 'password-reset-request', 5, 15 * 60 * 1000);
    const body = await readJson(req);
    const identifier = typeof (body.emailOrPhone || body.email) === 'string'
      ? String(body.emailOrPhone || body.email).trim()
      : '';
    const channel = identifier.includes('@') ? 'email' : 'phone';
    const normalizedEmail = identifier.toLowerCase();
    const normalizedPhone = identifier.replace(/\D/g, '');
    if (!identifier || (channel === 'email' && !isValidEmail(normalizedEmail)) ||
        (channel === 'phone' && !/^\d{8,15}$/.test(normalizedPhone))) {
      throw new AuthError(400, 'Enter a valid email address or mobile number.');
    }

    const user = await first(
      `SELECT * FROM users WHERE ${channel === 'email' ? 'email = ?' : 'phone = ?'}`,
      [channel === 'email' ? normalizedEmail : normalizedPhone]
    );
    if (user) await sendPasswordResetForUser(user, channel);
    sendJson(res, 202, {
      message: `If an account exists for this ${channel === 'email' ? 'email address' : 'mobile number'}, a reset code has been sent.`
    });
  }

  async function completePasswordReset(req, res) {
    rateLimit(req, 'password-reset-complete', 10, 15 * 60 * 1000);
    const body = await readJson(req);
    const identifier = typeof (body.emailOrPhone || body.email) === 'string'
      ? String(body.emailOrPhone || body.email).trim()
      : '';
    const channel = identifier.includes('@') ? 'email' : 'phone';
    const normalizedIdentifier = channel === 'email' ? identifier.toLowerCase() : identifier.replace(/\D/g, '');
    const code = typeof body.code === 'string' ? body.code.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if ((channel === 'email' && !isValidEmail(normalizedIdentifier)) ||
        (channel === 'phone' && !/^\d{8,15}$/.test(normalizedIdentifier)) || !isValidCode(code)) {
      throw new AuthError(400, 'Enter a valid email/mobile number and six-digit reset code.');
    }
    if (password.length < 12 || password.length > 128) {
      throw new AuthError(400, 'Password must be between 12 and 128 characters.');
    }

    const user = await first(
      `SELECT * FROM users WHERE ${channel === 'email' ? 'email = ?' : 'phone = ?'}`,
      [normalizedIdentifier]
    );
    const reset = user && await first(`
      SELECT * FROM password_reset_codes WHERE user_id = ?
    `, [user.id]);

    if (!user || !reset || reset.channel !== channel) {
      throw new AuthError(400, 'The reset code is invalid or expired.');
    }
    if (reset.expires_at <= Date.now()) {
      await execute('DELETE FROM password_reset_codes WHERE user_id = ?', [user.id]);
      throw new AuthError(400, 'The reset code is invalid or expired. Request a new code.');
    }
    if (reset.attempts >= MAX_VERIFICATION_ATTEMPTS) {
      throw new AuthError(429, 'Too many incorrect codes. Request a new reset code.');
    }
    const codeMatches = channel === 'phone'
      ? await verifySms(`+${user.phone}`, code)
      : safeEqualHex(hashVerificationCode(code), reset.code_hash);
    if (!codeMatches) {
      const attempts = reset.attempts + 1;
      await execute('UPDATE password_reset_codes SET attempts = ? WHERE user_id = ?', [attempts, user.id]);
      if (attempts >= MAX_VERIFICATION_ATTEMPTS) {
        throw new AuthError(429, 'Too many incorrect codes. Request a new reset code.');
      }
      throw new AuthError(400, 'The reset code is invalid or expired.');
    }

    const { hash, salt, algorithm } = await hashPassword(password);
    transaction(() => {
      execute(`
        UPDATE users SET password_hash = ?, password_salt = ?, password_algorithm = ? WHERE id = ?
      `, [hash, salt, algorithm, user.id]);
      execute('DELETE FROM password_reset_codes WHERE user_id = ?', [user.id]);
      execute('DELETE FROM auth_sessions WHERE user_id = ?', [user.id]);
      execute('DELETE FROM verification_sessions WHERE user_id = ?', [user.id]);
    });

    clearSessionCookie(res);
    clearVerificationCookie(res);
    sendJson(res, 200, { message: 'Password updated. Sign in using your new password.' });
  }

  async function changePassword(req, res) {
    rateLimit(req, 'password-change', 5, 15 * 60 * 1000);
    const user = await getSessionUser(req);
    if (!user) throw new AuthError(401, 'Sign in to change your password.');

    const body = await readJson(req);
    const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
    if (!currentPassword || currentPassword.length > 128) {
      throw new AuthError(400, 'Enter your current password.');
    }
    if (newPassword.length < 12 || newPassword.length > 128) {
      throw new AuthError(400, 'New password must be between 12 and 128 characters.');
    }
    if (!await verifyPassword(currentPassword, user, dummyBcryptHash)) {
      throw new AuthError(401, 'Your current password is incorrect.');
    }

    const { hash, salt, algorithm } = await hashPassword(newPassword);
    const sessionToken = getCookie(req, SESSION_COOKIE);
    const sessionTokenHash = createHash('sha256').update(sessionToken).digest('hex');
    transaction(() => {
      execute(`
        UPDATE users SET password_hash = ?, password_salt = ?, password_algorithm = ? WHERE id = ?
      `, [hash, salt, algorithm, user.id]);
      execute('DELETE FROM auth_sessions WHERE user_id = ? AND token_hash != ?', [user.id, sessionTokenHash]);
      execute('DELETE FROM password_reset_codes WHERE user_id = ?', [user.id]);
    });

    sendJson(res, 200, { message: 'Password changed successfully.' });
  }

  async function getSecurityStatus(req, res) {
    const user = await getSessionUser(req);
    if (!user) throw new AuthError(401, 'You are not signed in.');
    const pending = await first('SELECT channel, contact_value FROM contact_verification_changes WHERE user_id = ?', [user.id]);
    sendJson(res, 200, {
      user: safeUser(user),
      pendingContact: pending ? { channel: pending.channel, value: pending.contact_value } : null
    });
  }

  async function changeContact(req, res) {
    rateLimit(req, 'contact-change', 5, 15 * 60 * 1000);
    const user = await getSessionUser(req);
    if (!user) throw new AuthError(401, 'Sign in to update account contact details.');
    const body = await readJson(req);
    const channel = typeof body.channel === 'string' ? body.channel.trim().toLowerCase() : '';
    if (!['email', 'phone'].includes(channel)) throw new AuthError(400, 'Choose email or mobile number.');

    let value;
    if (channel === 'email') {
      value = typeof body.value === 'string' ? body.value.trim().toLowerCase() : '';
      if (!isValidEmail(value)) throw new AuthError(400, 'Enter a valid email address.');
      if (value === user.email) throw new AuthError(409, 'That email address is already on your account.');
    } else {
      const rawPhone = typeof body.value === 'string' ? body.value.trim() : '';
      const phoneE164 = rawPhone.replace(/[\s().-]/g, '');
      if (!/^\+[1-9]\d{7,14}$/.test(phoneE164)) {
        throw new AuthError(400, 'Enter a mobile number with its + country code, such as +91 98765 43210.');
      }
      value = phoneE164.replace(/\D/g, '');
      if (value === user.phone) throw new AuthError(409, 'That mobile number is already on your account.');
    }

    const pending = await first('SELECT channel, contact_value FROM contact_verification_changes WHERE user_id = ?', [user.id]);
    if (pending && (pending.channel !== channel || pending.contact_value !== value)) {
      throw new AuthError(409, 'Finish or cancel your current contact verification before starting another change.');
    }
    const existing = await first(`
      SELECT id FROM users
      WHERE id != ? AND (
        ${channel === 'email' ? 'email = ? COLLATE NOCASE OR pending_email = ? COLLATE NOCASE' : 'phone = ? OR pending_phone = ?'}
      )
    `, [user.id, value, value]);
    if (existing) throw new AuthError(409, `That ${channel === 'email' ? 'email address' : 'mobile number'} is already in use.`);

    const table = getVerificationTable(channel);
    const previous = await first(`SELECT sent_at FROM ${table} WHERE user_id = ?`, [user.id]);
    if (previous && Date.now() - previous.sent_at < RESEND_DELAY_MS) {
      const waitSeconds = Math.ceil((previous.sent_at + RESEND_DELAY_MS - Date.now()) / 1000);
      throw new AuthError(429, `Please wait ${waitSeconds} seconds before requesting another code.`);
    }

    transaction(() => {
      execute(`
        INSERT INTO contact_verification_changes (user_id, channel, contact_value, created_at)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(user_id) DO UPDATE SET channel = excluded.channel, contact_value = excluded.contact_value, created_at = excluded.created_at
      `, [user.id, channel, value, Date.now()]);
      execute(`UPDATE users SET pending_${channel} = ? WHERE id = ?`, [value, user.id]);
    });

    const code = channel === 'email' ? String(randomInt(100000, 1000000)) : null;
    const now = Date.now();
    await execute(`
      INSERT INTO ${table} (user_id, code_hash, expires_at, attempts, sent_at)
      VALUES (?, ?, ?, 0, ?)
      ON CONFLICT(user_id) DO UPDATE SET code_hash = excluded.code_hash,
        expires_at = excluded.expires_at, attempts = 0, sent_at = excluded.sent_at
    `, [user.id, hashVerificationCode(code || randomBytes(32).toString('hex')), now + VERIFICATION_DURATION_MS, now]);

    try {
      if (channel === 'email') await sendVerificationEmail(value, code, getSmtpTransport().from);
      else await sendSms(`+${value}`, 'contact verification');
    } catch (error) {
      transaction(() => {
        execute(`DELETE FROM ${table} WHERE user_id = ?`, [user.id]);
        execute('DELETE FROM contact_verification_changes WHERE user_id = ?', [user.id]);
        execute(`UPDATE users SET pending_${channel} = NULL WHERE id = ?`, [user.id]);
      });
      console.error(`Contact ${channel} verification delivery failed:`, error.code || error.message);
      if (error instanceof AuthError) throw error;
      throw new AuthError(503, `We could not send the ${channel === 'phone' ? 'SMS' : 'email'} verification code.`);
    }

    sendJson(res, 202, {
      message: `A verification code was sent to the new ${channel === 'phone' ? 'mobile number' : 'email address'}.`,
      channel,
      expiresInSeconds: Math.floor(VERIFICATION_DURATION_MS / 1000),
      resendAvailableInSeconds: Math.floor(RESEND_DELAY_MS / 1000)
    });
  }

  async function verifyContactChange(req, res) {
    rateLimit(req, 'contact-verify', 10, 15 * 60 * 1000);
    const user = await getSessionUser(req);
    if (!user) throw new AuthError(401, 'Sign in to verify updated contact details.');
    const body = await readJson(req);
    const channel = typeof body.channel === 'string' ? body.channel.trim().toLowerCase() : '';
    const code = typeof body.code === 'string' ? body.code.trim() : '';
    if (!['email', 'phone'].includes(channel) || !isValidCode(code)) {
      throw new AuthError(400, 'Choose a verification method and enter its six-digit code.');
    }

    const pending = await first('SELECT channel, contact_value FROM contact_verification_changes WHERE user_id = ?', [user.id]);
    if (!pending || pending.channel !== channel) throw new AuthError(400, 'No matching contact change is awaiting verification.');
    const table = getVerificationTable(channel);
    const challenge = await first(`SELECT * FROM ${table} WHERE user_id = ?`, [user.id]);
    if (!challenge || challenge.expires_at <= Date.now()) {
      await execute(`DELETE FROM ${table} WHERE user_id = ?`, [user.id]);
      throw new AuthError(400, 'That code expired. Request a new code.');
    }
    if (challenge.attempts >= MAX_VERIFICATION_ATTEMPTS) {
      throw new AuthError(429, 'Too many incorrect codes. Request a new code.');
    }
    const codeMatches = channel === 'phone'
      ? await verifySms(`+${pending.contact_value}`, code)
      : safeEqualHex(hashVerificationCode(code), challenge.code_hash);
    if (!codeMatches) {
      const attempts = challenge.attempts + 1;
      if (attempts >= MAX_VERIFICATION_ATTEMPTS) {
        await execute(`UPDATE ${table} SET attempts = ? WHERE user_id = ?`, [attempts, user.id]);
        throw new AuthError(429, 'Too many incorrect codes. Request a new code.');
      }
      await execute(`UPDATE ${table} SET attempts = ? WHERE user_id = ?`, [attempts, user.id]);
      throw new AuthError(400, `The code is incorrect. ${MAX_VERIFICATION_ATTEMPTS - attempts} attempts remain.`);
    }

    try {
      transaction(() => {
        execute(`
          UPDATE users SET ${channel} = ?, pending_${channel} = NULL, ${channel}_verified = 1
          WHERE id = ?
        `, [pending.contact_value, user.id]);
        execute('DELETE FROM contact_verification_changes WHERE user_id = ?', [user.id]);
        execute(`DELETE FROM ${table} WHERE user_id = ?`, [user.id]);
      });
    } catch (error) {
      if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        throw new AuthError(409, `That ${channel === 'email' ? 'email address' : 'mobile number'} is already in use.`);
      }
      throw error;
    }

    const updatedUser = await first('SELECT * FROM users WHERE id = ?', [user.id]);
    sendJson(res, 200, {
      message: `${channel === 'email' ? 'Email address' : 'Mobile number'} updated and verified.`,
      user: safeUser(updatedUser),
      pendingContact: null
    });
  }

  async function cancelContactChange(req, res) {
    const user = await getSessionUser(req);
    if (!user) throw new AuthError(401, 'Sign in to cancel a contact change.');
    const pending = await first('SELECT channel FROM contact_verification_changes WHERE user_id = ?', [user.id]);
    if (pending) {
      const table = getVerificationTable(pending.channel);
      transaction(() => {
        execute(`DELETE FROM ${table} WHERE user_id = ?`, [user.id]);
        execute('DELETE FROM contact_verification_changes WHERE user_id = ?', [user.id]);
        execute(`UPDATE users SET pending_${pending.channel} = NULL WHERE id = ?`, [user.id]);
      });
    }
    sendJson(res, 200, { message: 'Pending contact change cancelled.' });
  }

  async function listNearbyTechnicians(req, res, requestUrl) {
    const role = requestUrl.searchParams.get('role');
    const latitude = parseCoordinate(requestUrl.searchParams.get('lat'));
    const longitude = parseCoordinate(requestUrl.searchParams.get('lng'));
    if (!['mechanic', 'electrician'].includes(role) || latitude === null || latitude < -90 || latitude > 90 || longitude === null || longitude < -180 || longitude > 180) {
      throw new AuthError(400, 'Select a technician type and provide a valid customer location.');
    }

    const toRadians = degrees => degrees * Math.PI / 180;
    const nearby = database.prepare(`
      SELECT users.id, users.full_name, users.role, users.latitude, users.longitude,
        technician_profiles.workshop_name, technician_profiles.experience_years,
        technician_profiles.city, technician_profiles.service_area_limit, technician_profiles.specializations
      FROM users
      LEFT JOIN technician_profiles ON technician_profiles.user_id = users.id
      WHERE users.role = ? AND users.registration_verified = 1
        AND users.latitude IS NOT NULL AND users.longitude IS NOT NULL
    `).all(role);
    const technicians = nearby.map(technician => {
      const latitudeDelta = toRadians(technician.latitude - latitude);
      const longitudeDelta = toRadians(technician.longitude - longitude);
      const distance = 2 * 6371 * Math.asin(Math.sqrt(
        Math.sin(latitudeDelta / 2) ** 2 +
        Math.cos(toRadians(latitude)) * Math.cos(toRadians(technician.latitude)) * Math.sin(longitudeDelta / 2) ** 2
      ));
      return {
        id: technician.id,
        name: technician.full_name,
        role: technician.role,
        workshopName: technician.workshop_name || '',
        experienceYears: technician.experience_years || 0,
        city: technician.city || '',
        serviceAreaLimit: technician.service_area_limit || '',
        specializations: technician.specializations || '',
        distanceKm: Math.round(distance * 10) / 10
      };
    }).filter(technician => technician.distanceKm <= 25)
      .sort((left, right) => left.distanceKm - right.distanceKm);

    sendJson(res, 200, { technicians });
  }

  function getCurrentLaborRate() {
    const hour = Number(new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kolkata',
      hour: 'numeric',
      hourCycle: 'h23'
    }).format(new Date()));
    if (hour >= 6 && hour < 18) return { amount: 500, period: 'Day (6:00 AM–6:00 PM)' };
    if (hour >= 18) return { amount: 800, period: 'Night (6:00 PM–12:00 AM)' };
    return { amount: 1000, period: 'Midnight (12:00 AM–6:00 AM)' };
  }

  function validateBookingText(value, label, maxLength, { required = true } = {}) {
    if (typeof value !== 'string') throw new AuthError(400, `${label} must be text.`);
    const text = value.trim();
    if ((required && !text) || text.length > maxLength || text.includes('\0')) {
      throw new AuthError(400, `Enter a valid ${label.toLowerCase()} (maximum ${maxLength} characters).`);
    }
    return text;
  }

  function normalizeBooking(body) {
    const technicianRole = body.technicianRole;
    if (!['mechanic', 'electrician'].includes(technicianRole)) {
      throw new AuthError(400, 'Choose a mechanic or electrician for this booking.');
    }
    if (typeof body.technicianId !== 'string' || !/^[a-f0-9]{32}$/i.test(body.technicianId)) {
      throw new AuthError(400, 'Choose a registered nearby technician.');
    }

    const vehicleType = validateBookingText(body.vehicleType, 'Vehicle type', 40);
    if (!VALID_VEHICLE_TYPES.has(vehicleType)) throw new AuthError(400, 'Select a valid vehicle type.');
    const serviceCategory = validateBookingText(body.serviceCategory, 'Service category', 40);
    if (!['emergency', 'basic', 'repair', 'replace', 'safety_comfort'].includes(serviceCategory)) {
      throw new AuthError(400, 'Select a valid service category.');
    }
    const problemId = validateBookingText(body.problemId, 'Service task', 100);
    if (!/^[a-z0-9_-]+$/i.test(problemId)) throw new AuthError(400, 'Select a valid service task.');

    const latitude = parseCoordinate(body.latitude);
    const longitude = parseCoordinate(body.longitude);
    if (latitude === null || latitude < -90 || latitude > 90 || longitude === null || longitude < -180 || longitude > 180) {
      throw new AuthError(400, 'Provide a valid service location.');
    }

    const issueType = body.issueType == null ? null : body.issueType;
    if (issueType !== null && !['mechanical', 'electrical'].includes(issueType)) {
      throw new AuthError(400, 'Choose a valid issue type.');
    }
    const paymentMethod = body.paymentMethod;
    if (!['upi_gpay', 'upi_phonepe', 'upi_paytm', 'upi_bhim', 'card_debit', 'card_credit', 'netbanking', 'cash_on_request'].includes(paymentMethod)) {
      throw new AuthError(400, 'Choose a valid demo payment method.');
    }

    if (!Array.isArray(body.complaintPhotos) || body.complaintPhotos.length < 1 || body.complaintPhotos.length > 5) {
      throw new AuthError(400, 'Attach between 1 and 5 complaint photos.');
    }
    const complaintPhotos = body.complaintPhotos.map(photo => {
      if (!photo || typeof photo !== 'object' || Array.isArray(photo)) {
        throw new AuthError(400, 'Complaint photo metadata is invalid.');
      }
      const name = validateBookingText(photo.name, 'Complaint photo name', 255);
      if (/[\\/]/.test(name) || /[\u0001-\u001f\u007f]/.test(name)) {
        throw new AuthError(400, 'Complaint photo name is invalid.');
      }
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(photo.type) ||
          !Number.isInteger(photo.size) || photo.size < 0 || photo.size > 5 * 1024 * 1024) {
        throw new AuthError(400, 'Complaint photos must be JPG, PNG, or WebP and no larger than 5 MB each.');
      }
      return { name, type: photo.type, size: photo.size };
    });

    const registrationNumber = validateBookingText(body.registrationNumber ?? '', 'Registration number', 32, { required: false });
    if (vehicleType.startsWith('ev_') && !registrationNumber) {
      throw new AuthError(400, 'Enter the EV registration number.');
    }

    return {
      technicianId: body.technicianId,
      technicianRole,
      vehicleType,
      vehicleBrand: validateBookingText(body.vehicleBrand, 'Vehicle brand', 100),
      vehicleModel: validateBookingText(body.vehicleModel, 'Vehicle model', 100),
      registrationNumber,
      serviceCategory,
      problemId,
      problemName: validateBookingText(body.problemName, 'Service task name', 200),
      issueType,
      problemDescription: validateBookingText(body.problemDescription ?? '', 'Problem description', 2000, { required: false }),
      location: validateBookingText(body.location, 'Service location', 300),
      latitude,
      longitude,
      paymentMethod,
      complaintPhotos
    };
  }

  async function createBooking(req, res) {
    const customer = await getSessionUser(req);
    if (!customer) throw new AuthError(401, 'Sign in as a customer to submit a booking.');
    if (customer.role !== 'customer') throw new AuthError(403, 'Only customer accounts can submit bookings.');
    const body = normalizeBooking(await readJson(req));
    const technician = await first(`
      SELECT users.id, users.full_name, users.role, users.latitude, users.longitude,
        technician_profiles.workshop_name, technician_profiles.experience_years,
        technician_profiles.city, technician_profiles.service_area_limit, technician_profiles.specializations
      FROM users
      LEFT JOIN technician_profiles ON technician_profiles.user_id = users.id
      WHERE users.id = ? AND users.role = ? AND users.registration_verified = 1
    `, [body.technicianId, body.technicianRole]);
    if (!technician) throw new AuthError(404, 'The selected registered technician was not found.');

    const toRadians = degrees => degrees * Math.PI / 180;
    const latitudeDelta = toRadians(technician.latitude - body.latitude);
    const longitudeDelta = toRadians(technician.longitude - body.longitude);
    const distanceKm = 2 * 6371 * Math.asin(Math.sqrt(
      Math.sin(latitudeDelta / 2) ** 2 +
      Math.cos(toRadians(body.latitude)) * Math.cos(toRadians(technician.latitude)) * Math.sin(longitudeDelta / 2) ** 2
    ));
    if (!Number.isFinite(distanceKm) || distanceKm > 25) {
      throw new AuthError(409, 'The selected technician is outside the 25 km service area. Choose another nearby technician.');
    }

    const id = `VME-${randomBytes(12).toString('hex').toUpperCase()}`;
    const createdAt = Date.now();
    const labor = getCurrentLaborRate();
    transaction(() => {
      database.prepare(`
        INSERT INTO bookings (
          id, customer_id, technician_id, technician_role, vehicle_type, vehicle_brand, vehicle_model,
          registration_number, service_category, problem_id, problem_name, issue_type, problem_description,
          customer_location, customer_latitude, customer_longitude, labor_charge, labor_period,
          payment_method, complaint_photos_json, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id, customer.id, technician.id, technician.role, body.vehicleType, body.vehicleBrand, body.vehicleModel,
        body.registrationNumber, body.serviceCategory, body.problemId, body.problemName, body.issueType,
        body.problemDescription, body.location, body.latitude, body.longitude, labor.amount, labor.period,
        body.paymentMethod, JSON.stringify(body.complaintPhotos), createdAt
      );
    });

    sendJson(res, 201, {
      booking: {
        id,
        status: 'submitted',
        paymentStatus: 'demo_not_processed',
        laborCharge: labor.amount,
        laborPeriod: labor.period,
        createdAt,
        technician: {
          id: technician.id,
          name: technician.full_name,
          role: technician.role,
          workshopName: technician.workshop_name || '',
          experienceYears: technician.experience_years || 0,
          city: technician.city || '',
          serviceAreaLimit: technician.service_area_limit || '',
          specializations: technician.specializations || '',
          distanceKm: Math.round(distanceKm * 10) / 10
        }
      }
    });
  }

  async function listAssignedBookings(req, res) {
    const technician = await getSessionUser(req);
    if (!technician) throw new AuthError(401, 'Sign in to view assigned bookings.');
    if (!['mechanic', 'electrician'].includes(technician.role)) {
      throw new AuthError(403, 'Only mechanic and electrician accounts can view assigned bookings.');
    }
    const bookings = database.prepare(`
      SELECT bookings.*, customers.full_name AS customer_name, customers.phone AS customer_phone
      FROM bookings
      JOIN users AS customers ON customers.id = bookings.customer_id
      WHERE bookings.technician_id = ? AND bookings.technician_role = ?
      ORDER BY bookings.created_at DESC
      LIMIT 100
    `).all(technician.id, technician.role);
    sendJson(res, 200, {
      bookings: bookings.map(booking => ({
        id: booking.id,
        status: booking.status,
        createdAt: booking.created_at,
        customer: { name: booking.customer_name, phone: booking.customer_phone },
        vehicle: {
          type: booking.vehicle_type,
          brand: booking.vehicle_brand,
          model: booking.vehicle_model,
          registrationNumber: booking.registration_number
        },
        service: {
          category: booking.service_category,
          problemId: booking.problem_id,
          problemName: booking.problem_name,
          issueType: booking.issue_type,
          description: booking.problem_description
        },
        location: {
          address: booking.customer_location,
          latitude: booking.customer_latitude,
          longitude: booking.customer_longitude
        },
        laborCharge: booking.labor_charge,
        laborPeriod: booking.labor_period,
        paymentStatus: booking.payment_status,
        complaintPhotos: JSON.parse(booking.complaint_photos_json)
      }))
    });
  }

  async function handle(req, res) {
    const requestUrl = new URL(req.url, 'http://localhost');
    const route = requestUrl.pathname;

    if (route === '/api/auth/session' && req.method === 'GET') {
      const user = await getSessionUser(req);
      sendJson(res, 200, { user: user ? safeUser(user) : null });
      return;
    }

    if (route === '/api/auth/me' && req.method === 'GET') {
      const user = await getSessionUser(req);
      if (!user) throw new AuthError(401, 'You are not signed in.');
      sendJson(res, 200, { user: safeUser(user) });
      return;
    }

    if (route === '/api/auth/verification/status' && req.method === 'GET') {
      await verificationStatus(req, res);
      return;
    }

    if (route === '/api/auth/security' && req.method === 'GET') {
      await getSecurityStatus(req, res);
      return;
    }

    if (route === '/api/technicians' && req.method === 'GET') {
      await listNearbyTechnicians(req, res, requestUrl);
      return;
    }
    if (route === '/api/technician/bookings' && req.method === 'GET') {
      await listAssignedBookings(req, res);
      return;
    }
    const postRoutes = new Set([
      '/api/auth/register',
      '/api/auth/verify-registration',
      '/api/auth/verify-email',
      '/api/auth/verification/send',
      '/api/auth/verification/verify',
      '/api/auth/verification/complete',
      '/api/auth/verification/contact',
      '/api/auth/login',
      '/api/auth/logout',
      '/api/auth/password-reset/request',
      '/api/auth/password-reset/complete',
      '/api/auth/password/change',
      '/api/auth/contact/change',
      '/api/auth/contact/verify',
      '/api/auth/contact/cancel',
      '/api/bookings'
    ]);

    if (!postRoutes.has(route)) {
      throw new AuthError(404, 'Authentication endpoint not found.');
    }
    if (!['POST', 'HEAD'].includes(req.method)) {
      res.setHeader('Allow', 'POST, HEAD');
      throw new AuthError(405, 'Method not allowed.');
    }

    validateSameOrigin(req);
    if (req.method === 'HEAD') {
      res.writeHead(200, { 'Cache-Control': 'no-store' });
      res.end();
      return;
    }

    const routeHandlers = {
      '/api/auth/register': register,
      '/api/auth/verify-registration': (request, response) => verifyRegistration(request, response),
      '/api/auth/verify-email': verifyEmail,
      '/api/auth/verification/send': sendVerificationCode,
      '/api/auth/verification/verify': (request, response) => verifyRegistration(request, response),
      '/api/auth/verification/complete': completeRegistrationVerification,
      '/api/auth/verification/contact': changePendingContact,
      '/api/auth/login': login,
      '/api/auth/logout': logout,
      '/api/auth/password-reset/request': requestPasswordReset,
      '/api/auth/password-reset/complete': completePasswordReset,
      '/api/auth/password/change': changePassword,
      '/api/auth/contact/change': changeContact,
      '/api/auth/contact/verify': verifyContactChange,
      '/api/auth/contact/cancel': cancelContactChange,
      '/api/bookings': createBooking
    };

    const handler = routeHandlers[route];
    if (handler) await handler(req, res);
  }

  return {
    handle,
    ready,
    close: async () => {
      await ready;
      database.close();
    }
  };
}

module.exports = { AuthError, createAuthService };
