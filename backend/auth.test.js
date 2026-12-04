const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const Database = require('better-sqlite3');
const { AuthError, createAuthService } = require('./auth');

test('authentication registration without required verification, sessions, and password reset', async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vme-auth-test-'));
  const previousEnvironment = {
    VME_DB_PATH: process.env.VME_DB_PATH,
    AUTH_SECRET: process.env.AUTH_SECRET,
    SMTP_HOST: process.env.SMTP_HOST,
    SMTP_PORT: process.env.SMTP_PORT,
    SMTP_SECURE: process.env.SMTP_SECURE,
    SMTP_USER: process.env.SMTP_USER,
    SMTP_PASSWORD: process.env.SMTP_PASSWORD,
    SMTP_FROM: process.env.SMTP_FROM,
    TWILIO_ACCOUNT_SID: process.env.TWILIO_ACCOUNT_SID,
    TWILIO_AUTH_TOKEN: process.env.TWILIO_AUTH_TOKEN,
    TWILIO_FROM: process.env.TWILIO_FROM,
    TWILIO_MESSAGING_SERVICE_SID: process.env.TWILIO_MESSAGING_SERVICE_SID,
    TWILIO_VERIFY_SERVICE_SID: process.env.TWILIO_VERIFY_SERVICE_SID,
    NODE_ENV: process.env.NODE_ENV
  };

  process.env.VME_DB_PATH = path.join(tempDir, 'auth.sqlite');
  process.env.AUTH_SECRET = 'test-secret-'.repeat(4);
  delete process.env.SMTP_HOST;
  delete process.env.SMTP_PORT;
  delete process.env.SMTP_SECURE;
  delete process.env.SMTP_USER;
  delete process.env.SMTP_PASSWORD;
  delete process.env.SMTP_FROM;
  delete process.env.TWILIO_ACCOUNT_SID;
  delete process.env.TWILIO_AUTH_TOKEN;
  delete process.env.TWILIO_FROM;
  delete process.env.TWILIO_MESSAGING_SERVICE_SID;
  delete process.env.TWILIO_VERIFY_SERVICE_SID;
  process.env.NODE_ENV = 'test';

  const legacyDatabase = new Database(process.env.VME_DB_PATH);
  legacyDatabase.exec(`
    CREATE TABLE users (
      id TEXT PRIMARY KEY,
      registration_id TEXT UNIQUE,
      full_name TEXT NOT NULL,
      username TEXT NOT NULL COLLATE NOCASE UNIQUE,
      email TEXT NOT NULL COLLATE NOCASE UNIQUE,
      phone TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      role TEXT NOT NULL,
      latitude REAL,
      longitude REAL,
      email_verified INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE password_reset_codes (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      code_hash TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      sent_at INTEGER NOT NULL
    );
  `);
  legacyDatabase.prepare(`
    INSERT INTO users (id, full_name, username, email, phone, password_hash, password_salt, role, email_verified, created_at)
    VALUES ('legacy-user', 'Legacy User', 'legacy_user', 'legacy@example.test', '15550123456', ?, ?, 'customer', 1, ?)
  `).run(
    require('node:crypto').scryptSync(
      'legacy secure password',
      Buffer.from('0123456789abcdef0123456789abcdef', 'hex'),
      64
    ).toString('hex'),
    '0123456789abcdef0123456789abcdef',
    Date.now()
  );
  legacyDatabase.close();

  const sentEmails = [];
  const sentSms = [];
  const auth = createAuthService({
    createTransport: () => ({
      sendMail: async message => sentEmails.push(message)
    }),
    sendSms: async (to, purpose) => {
      sentSms.push({ to, code: String(100001 + sentSms.length), purpose });
    },
    verifySms: async (to, code) => {
      const lastMessage = [...sentSms].reverse().find(message => message.to === to);
      return lastMessage?.code === code;
    }
  });
  const server = http.createServer((req, res) => {
    auth.handle(req, res).catch(error => {
      if (error instanceof AuthError) {
        res.writeHead(error.status, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: error.message }));
        return;
      }
      res.writeHead(500);
      res.end();
    });
  });

  try {
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', resolve);
    });
    const baseUrl = `http://127.0.0.1:${server.address().port}`;
    const request = async (route, body, options = {}) => {
      const response = await fetch(`${baseUrl}${route}`, {
        method: options.method || 'POST',
        headers: {
          ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
          ...(options.cookie ? { Cookie: options.cookie } : {}),
          ...(options.origin ? { Origin: options.origin } : {})
        },
        body: body === undefined ? undefined : JSON.stringify(body)
      });
      return { response, body: response.status === 204 ? null : await response.json() };
    };
    const cookieFrom = (response, name) => {
      const cookies = response.headers.getSetCookie?.() || [response.headers.get('set-cookie') || ''];
      const match = cookies.find(cookie => cookie.startsWith(`${name}=`));
      return match?.split(';')[0] || '';
    };
    const sendVerificationCode = async (cookie, channel) => {
      const sent = await request('/api/auth/verification/send', { channel }, { cookie });
      assert.equal(sent.response.status, 202);
      assert.equal(sent.body.expiresInSeconds, 300);
      return channel === 'email'
        ? sentEmails[sentEmails.length - 1].text.match(/\b\d{6}\b/)[0]
        : sentSms[sentSms.length - 1].code;
    };
    const verifyChannel = async (cookie, channel, code) => request('/api/auth/verification/verify', {
      channel,
      code
    }, { cookie });
    const finishVerification = async (cookie, email, firstChannel = 'email') => {
      const firstCode = await sendVerificationCode(cookie, firstChannel);
      const firstResult = await verifyChannel(cookie, firstChannel, firstCode);
      assert.equal(firstResult.response.status, 200);
      const otherChannel = firstChannel === 'email' ? 'phone' : 'email';
      const otherCode = await sendVerificationCode(cookie, otherChannel);
      const otherResult = await verifyChannel(cookie, otherChannel, otherCode);
      assert.equal(otherResult.response.status, 200);
      const completed = await request('/api/auth/verification/complete', {}, { cookie });
      assert.equal(completed.response.status, 200);
      assert.equal(completed.body.user.email, email);
      return {
        ...completed,
        cookie: cookieFrom(completed.response, 'vme_session')
      };
    };

    const anonymousSession = await request('/api/auth/session', undefined, { method: 'GET' });
    assert.equal(anonymousSession.response.status, 200);
    assert.equal(anonymousSession.body.user, null);

    const badOrigin = await request('/api/auth/register', {}, { origin: 'http://attacker.example' });
    assert.equal(badOrigin.response.status, 403);

    const invalidRegistration = await request('/api/auth/register', {
      name: 'Test User',
      username: 'test_user',
      email: 'user@example.test',
      phone: '+1 (415) 555-0133',
      password: 'correct horse battery staple',
      role: 'mechanic'
    });
    assert.equal(invalidRegistration.response.status, 400);

    const emailNotConfigured = await request('/api/auth/register', {
      name: 'Test User',
      username: 'test_user',
      email: 'user@example.test',
      phone: '+1 (415) 555-0133',
      password: 'correct horse battery staple',
      role: 'customer'
    });
    assert.equal(emailNotConfigured.response.status, 201);
    assert.equal(sentEmails.length, 0);
    const registrationCookie = cookieFrom(emailNotConfigured.response, 'vme_verification');
    assert.ok(registrationCookie);
    const activeCookie = cookieFrom(emailNotConfigured.response, 'vme_session');
    assert.ok(activeCookie);
    assert.equal(emailNotConfigured.body.user.emailVerified, false);
    assert.equal(emailNotConfigured.body.user.phoneVerified, false);
    assert.equal(emailNotConfigured.body.user.registrationVerified, true);
    const activeSession = await request('/api/auth/me', undefined, {
      method: 'GET',
      cookie: activeCookie
    });
    assert.equal(activeSession.response.status, 200);
    const unverifiedLogin = await request('/api/auth/login', {
      emailOrPhone: 'user@example.test',
      password: 'correct horse battery staple',
      role: 'customer'
    });
    assert.equal(unverifiedLogin.response.status, 200);
    assert.equal(unverifiedLogin.body.verificationRequired, undefined);
    assert.equal('developmentCode' in emailNotConfigured.body, false);
    const missingEmailProvider = await request('/api/auth/verification/send', { channel: 'email' }, {
      cookie: registrationCookie
    });
    assert.equal(missingEmailProvider.response.status, 503);
    assert.equal(sentEmails.length, 0);

    process.env.SMTP_HOST = 'smtp.example.test';
    process.env.SMTP_PORT = '587';
    process.env.SMTP_SECURE = 'false';
    process.env.SMTP_USER = 'vme@example.test';
    process.env.SMTP_PASSWORD = 'test-password';
    process.env.SMTP_FROM = 'VME <vme@example.test>';

    const repeatedRegistration = await request('/api/auth/register', {
      name: 'Test User',
      username: 'test_user',
      email: 'user@example.test',
      phone: '+1 (415) 555-0133',
      password: 'correct horse battery staple',
      role: 'customer'
    });
    assert.equal(repeatedRegistration.response.status, 409);
    const duplicateEmail = await request('/api/auth/register', {
      name: 'Another Customer',
      username: 'another_customer',
      email: 'user@example.test',
      phone: '+1 415 555 0199',
      password: 'correct horse battery staple',
      role: 'customer'
    });
    assert.equal(duplicateEmail.response.status, 409);
    process.env.TWILIO_ACCOUNT_SID = 'AC00000000000000000000000000000000';
    process.env.TWILIO_AUTH_TOKEN = 'test-token';
    process.env.TWILIO_VERIFY_SERVICE_SID = 'VA00000000000000000000000000000000';
    const emailSent = await request('/api/auth/verification/send', { channel: 'email' }, {
      cookie: registrationCookie
    });
    assert.equal(emailSent.response.status, 202);
    assert.equal(sentEmails.length, 1);
    assert.equal(sentSms.length, 0);
    const emailCode = sentEmails[0].text.match(/\b\d{6}\b/)[0];
    const resendTooSoon = await request('/api/auth/verification/send', { channel: 'email' }, {
      cookie: registrationCookie
    });
    assert.equal(resendTooSoon.response.status, 429);

    const invalidCode = await request('/api/auth/verify-email', {
      email: 'user@example.test',
      code: '000000'
    }, { cookie: registrationCookie });
    assert.equal(invalidCode.response.status, 400);

    const emailVerified = await request('/api/auth/verify-email', {
      email: 'user@example.test',
      code: emailCode
    }, { cookie: registrationCookie });
    assert.equal(emailVerified.response.status, 200);
    assert.equal(emailVerified.body.user.role, 'customer');
    assert.equal(emailVerified.body.user.emailVerified, true);
    assert.equal(emailVerified.body.user.phoneVerified, false);
    assert.equal('vme_session' in emailVerified.body, false);
    const deniedBeforeMobile = await request('/api/auth/me', undefined, {
      method: 'GET',
      cookie: registrationCookie
    });
    assert.equal(deniedBeforeMobile.response.status, 401);
    const deniedDirectoryBeforeMobile = await request('/api/technicians?role=mechanic&lat=12.9716&lng=77.5946', undefined, {
      method: 'GET',
      cookie: registrationCookie
    });
    assert.equal(deniedDirectoryBeforeMobile.response.status, 200);
    assert.deepEqual(deniedDirectoryBeforeMobile.body.technicians, []);
    const customerVerified = await verifyChannel(
      registrationCookie,
      'phone',
      await sendVerificationCode(registrationCookie, 'phone')
    );
    assert.equal(customerVerified.response.status, 200);
    const verified = await request('/api/auth/verification/complete', {}, { cookie: registrationCookie });
    assert.equal(verified.response.status, 200);
    assert.equal(verified.body.user.registrationVerified, true);
    const initialCookie = cookieFrom(verified.response, 'vme_session');
    assert.ok(initialCookie);
    assert.match(verified.response.headers.get('set-cookie'), /HttpOnly/);
    assert.match(verified.response.headers.get('set-cookie'), /SameSite=Lax/);

    const anonymousDirectory = await request('/api/technicians?role=mechanic&lat=12.9716&lng=77.5946', undefined, { method: 'GET' });
    assert.equal(anonymousDirectory.response.status, 200);
    assert.deepEqual(anonymousDirectory.body.technicians, []);

    const mechanicRegistration = await request('/api/auth/register', {
      name: 'Nearby Mechanic',
      username: 'nearby_mechanic',
      email: 'mechanic@example.test',
      phone: '+1 (415) 555-0134',
      password: 'correct horse battery staple',
      role: 'mechanic',
      latitude: 12.9716,
      longitude: 77.5946,
      workshopName: 'Nearby Garage',
      experienceYears: 8,
      city: 'Bengaluru',
      serviceAreaLimit: '15 km radius',
      specializations: 'Bikes, EV'
    });
    assert.equal(mechanicRegistration.response.status, 201);
    assert.equal(mechanicRegistration.body.user.emailVerified, false);
    assert.equal(mechanicRegistration.body.user.phoneVerified, false);
    assert.equal(mechanicRegistration.body.user.registrationVerified, true);
    const directMechanicSession = cookieFrom(mechanicRegistration.response, 'vme_session');
    assert.ok(directMechanicSession);
    const directMechanicSessionStatus = await request('/api/auth/me', undefined, {
      method: 'GET',
      cookie: directMechanicSession
    });
    assert.equal(directMechanicSessionStatus.response.status, 200);
    assert.equal(directMechanicSessionStatus.body.user.role, 'mechanic');
    const mechanicVerificationCookie = cookieFrom(mechanicRegistration.response, 'vme_verification');
    const verifiedMechanic = await finishVerification(mechanicVerificationCookie, 'mechanic@example.test');
    const mechanicCookie = verifiedMechanic.cookie;
    assert.match(verifiedMechanic.body.user.registrationId, /^VME-MECH-\d+$/);

    const electricianRegistration = await request('/api/auth/register', {
      name: 'Nearby Electrician',
      username: 'nearby_electrician',
      email: 'electrician@example.test',
      phone: '+1 (415) 555-0135',
      password: 'correct horse battery staple',
      role: 'electrician',
      latitude: 12.9782,
      longitude: 77.6021,
      verificationChannel: 'phone',
      workshopName: 'Nearby EV Electricals',
      experienceYears: 6,
      city: 'Bengaluru',
      serviceAreaLimit: '20 km radius',
      specializations: 'BMS diagnostics'
    });
    assert.equal(electricianRegistration.response.status, 201);
    assert.equal(electricianRegistration.body.user.emailVerified, false);
    assert.equal(electricianRegistration.body.user.phoneVerified, false);
    const directElectricianSession = cookieFrom(electricianRegistration.response, 'vme_session');
    assert.ok(directElectricianSession);
    const directElectricianSessionStatus = await request('/api/auth/me', undefined, {
      method: 'GET',
      cookie: directElectricianSession
    });
    assert.equal(directElectricianSessionStatus.response.status, 200);
    assert.equal(directElectricianSessionStatus.body.user.role, 'electrician');
    const electricianVerificationCookie = cookieFrom(electricianRegistration.response, 'vme_verification');
    const electricianPhoneCode = await sendVerificationCode(electricianVerificationCookie, 'phone');
    assert.equal(sentSms[sentSms.length - 1].to, '+14155550135');
    const invalidPhoneCode = await request('/api/auth/verify-registration', {
      email: 'electrician@example.test',
      verificationChannel: 'phone',
      code: '000000'
    }, { cookie: electricianVerificationCookie });
    assert.equal(invalidPhoneCode.response.status, 400);
    const verifiedElectrician = await request('/api/auth/verify-registration', {
      email: 'electrician@example.test',
      verificationChannel: 'phone',
      code: electricianPhoneCode
    }, { cookie: electricianVerificationCookie });
    assert.equal(verifiedElectrician.response.status, 200);
    assert.equal(verifiedElectrician.body.user.emailVerified, false);
    assert.equal(verifiedElectrician.body.user.phoneVerified, true);
    const reusedPhoneCode = await verifyChannel(electricianVerificationCookie, 'phone', electricianPhoneCode);
    assert.equal(reusedPhoneCode.response.status, 409);
    const electricianEmailCode = await sendVerificationCode(electricianVerificationCookie, 'email');
    const verifiedElectricianEmail = await verifyChannel(
      electricianVerificationCookie,
      'email',
      electricianEmailCode
    );
    assert.equal(verifiedElectricianEmail.response.status, 200);
    const electricianComplete = await request('/api/auth/verification/complete', {}, {
      cookie: electricianVerificationCookie
    });
    assert.equal(electricianComplete.response.status, 200);
    assert.match(electricianComplete.body.user.registrationId, /^VME-ELEC-\d+$/);
    const electricianCookie = cookieFrom(electricianComplete.response, 'vme_session');

    const customerSession = await request('/api/auth/me', undefined, { method: 'GET', cookie: initialCookie });
    const mechanicSession = await request('/api/auth/me', undefined, { method: 'GET', cookie: mechanicCookie });
    const electricianSession = await request('/api/auth/me', undefined, { method: 'GET', cookie: electricianCookie });
    assert.equal(customerSession.body.user.role, 'customer');
    assert.equal(mechanicSession.body.user.role, 'mechanic');
    assert.equal(electricianSession.body.user.role, 'electrician');

    const database = new Database(process.env.VME_DB_PATH);
    try {
      const mechanic = database.prepare(`
        SELECT users.latitude, users.longitude, technician_profiles.*
        FROM users JOIN technician_profiles ON technician_profiles.user_id = users.id
        WHERE users.email = ?
      `).get('mechanic@example.test');
      assert.equal(mechanic.latitude, 12.9716);
      assert.equal(mechanic.longitude, 77.5946);
      assert.equal(mechanic.workshop_name, 'Nearby Garage');
      assert.equal(mechanic.experience_years, 8);
      assert.equal(mechanic.city, 'Bengaluru');
      assert.equal(mechanic.service_area_limit, '15 km radius');
      assert.equal(mechanic.specializations, 'Bikes, EV');

      const customerAccount = database.prepare(`
        SELECT full_name, email, role FROM customers WHERE email = ?
      `).get('user@example.test');
      assert.deepEqual(customerAccount, {
        full_name: 'Test User',
        email: 'user@example.test',
        role: 'customer'
      });

      const mechanicAccount = database.prepare(`
        SELECT full_name, email, role, workshop_name, specializations FROM mechanics WHERE email = ?
      `).get('mechanic@example.test');
      assert.deepEqual(mechanicAccount, {
        full_name: 'Nearby Mechanic',
        email: 'mechanic@example.test',
        role: 'mechanic',
        workshop_name: 'Nearby Garage',
        specializations: 'Bikes, EV'
      });
      assert.equal('password_hash' in mechanicAccount, false);

      const electrician = database.prepare(`
        SELECT users.latitude, users.longitude, users.email_verified, users.phone_verified,
          users.registration_verified, technician_profiles.*
        FROM users JOIN technician_profiles ON technician_profiles.user_id = users.id
        WHERE users.email = ?
      `).get('electrician@example.test');
      assert.equal(electrician.latitude, 12.9782);
      assert.equal(electrician.longitude, 77.6021);
      assert.equal(electrician.email_verified, 1);
      assert.equal(electrician.phone_verified, 1);
      assert.equal(electrician.registration_verified, 1);
      assert.equal(electrician.workshop_name, 'Nearby EV Electricals');
      assert.equal(electrician.specializations, 'BMS diagnostics');
      const electricianAccount = database.prepare(`
        SELECT full_name, email, role, workshop_name, specializations FROM electricians WHERE email = ?
      `).get('electrician@example.test');
      assert.deepEqual(electricianAccount, {
        full_name: 'Nearby Electrician',
        email: 'electrician@example.test',
        role: 'electrician',
        workshop_name: 'Nearby EV Electricals',
        specializations: 'BMS diagnostics'
      });

      const migratedUser = database.prepare(`
        SELECT email_verified, phone_verified, registration_verified FROM users WHERE id = 'legacy-user'
      `).get();
      assert.deepEqual(migratedUser, {
        email_verified: 1,
        phone_verified: 0,
        registration_verified: 1
      });
      assert.equal(database.prepare('PRAGMA table_info(password_reset_codes)').all()
        .some(column => column.name === 'channel'), true);
    } finally {
      database.close();
    }

    const nearbyMechanics = await request('/api/technicians?role=mechanic&lat=12.9716&lng=77.5946', undefined, {
      method: 'GET'
    });
    assert.equal(nearbyMechanics.response.status, 200);
    assert.equal(nearbyMechanics.body.technicians.length, 1);
    assert.equal(nearbyMechanics.body.technicians[0].name, 'Nearby Mechanic');
    assert.equal(nearbyMechanics.body.technicians[0].distanceKm, 0);
    assert.deepEqual({
      workshopName: nearbyMechanics.body.technicians[0].workshopName,
      experienceYears: nearbyMechanics.body.technicians[0].experienceYears,
      city: nearbyMechanics.body.technicians[0].city,
      serviceAreaLimit: nearbyMechanics.body.technicians[0].serviceAreaLimit,
      specializations: nearbyMechanics.body.technicians[0].specializations
    }, {
      workshopName: 'Nearby Garage',
      experienceYears: 8,
      city: 'Bengaluru',
      serviceAreaLimit: '15 km radius',
      specializations: 'Bikes, EV'
    });
    assert.equal('email' in nearbyMechanics.body.technicians[0], false);
    assert.equal('phone' in nearbyMechanics.body.technicians[0], false);
    assert.equal('latitude' in nearbyMechanics.body.technicians[0], false);
    assert.equal('longitude' in nearbyMechanics.body.technicians[0], false);

    const nearbyElectricians = await request('/api/technicians?role=electrician&lat=12.9782&lng=77.6021', undefined, {
      method: 'GET'
    });
    assert.equal(nearbyElectricians.response.status, 200);
    assert.equal(nearbyElectricians.body.technicians.length, 1);
    assert.equal(nearbyElectricians.body.technicians[0].name, 'Nearby Electrician');
    assert.equal(nearbyElectricians.body.technicians[0].distanceKm, 0);
    assert.deepEqual({
      workshopName: nearbyElectricians.body.technicians[0].workshopName,
      experienceYears: nearbyElectricians.body.technicians[0].experienceYears,
      city: nearbyElectricians.body.technicians[0].city,
      serviceAreaLimit: nearbyElectricians.body.technicians[0].serviceAreaLimit,
      specializations: nearbyElectricians.body.technicians[0].specializations
    }, {
      workshopName: 'Nearby EV Electricals',
      experienceYears: 6,
      city: 'Bengaluru',
      serviceAreaLimit: '20 km radius',
      specializations: 'BMS diagnostics'
    });
    assert.equal('email' in nearbyElectricians.body.technicians[0], false);
    assert.equal('phone' in nearbyElectricians.body.technicians[0], false);
    assert.equal('latitude' in nearbyElectricians.body.technicians[0], false);
    assert.equal('longitude' in nearbyElectricians.body.technicians[0], false);

    const bookingRequest = {
      technicianId: verifiedMechanic.body.user.id,
      technicianRole: 'mechanic',
      vehicleType: 'bikes',
      vehicleBrand: 'Honda',
      vehicleModel: 'Shine',
      registrationNumber: 'KA01AB1234',
      serviceCategory: 'repair',
      problemId: 'rp_brakes',
      problemName: 'Brake noise or vibration',
      issueType: null,
      problemDescription: 'Front brake makes a grinding sound.',
      location: 'MG Road, Bengaluru',
      latitude: 12.9716,
      longitude: 77.5946,
      paymentMethod: 'upi_gpay',
      complaintPhotos: [{ name: 'front-brake.webp', type: 'image/webp', size: 1024 }]
    };
    const anonymousBooking = await request('/api/bookings', bookingRequest);
    assert.equal(anonymousBooking.response.status, 401);
    const technicianBooking = await request('/api/bookings', bookingRequest, { cookie: mechanicCookie });
    assert.equal(technicianBooking.response.status, 403);
    const wrongTechnicianRole = await request('/api/bookings', {
      ...bookingRequest,
      technicianRole: 'electrician'
    }, { cookie: initialCookie });
    assert.equal(wrongTechnicianRole.response.status, 404);
    const distantTechnician = await request('/api/bookings', {
      ...bookingRequest,
      latitude: 13.5
    }, { cookie: initialCookie });
    assert.equal(distantTechnician.response.status, 409);

    const createdBooking = await request('/api/bookings', bookingRequest, { cookie: initialCookie });
    assert.equal(createdBooking.response.status, 201);
    assert.equal(createdBooking.body.booking.technician.id, verifiedMechanic.body.user.id);
    assert.equal(createdBooking.body.booking.technician.specializations, 'Bikes, EV');
    assert.equal(createdBooking.body.booking.paymentStatus, 'demo_not_processed');

    const mechanicBookings = await request('/api/technician/bookings', undefined, {
      method: 'GET',
      cookie: mechanicCookie
    });
    assert.equal(mechanicBookings.response.status, 200);
    assert.equal(mechanicBookings.body.bookings.length, 1);
    assert.equal(mechanicBookings.body.bookings[0].customer.name, 'Test User');
    assert.equal(mechanicBookings.body.bookings[0].vehicle.model, 'Shine');
    assert.equal(mechanicBookings.body.bookings[0].service.problemName, 'Brake noise or vibration');
    assert.equal(mechanicBookings.body.bookings[0].complaintPhotos[0].name, 'front-brake.webp');

    const otherTechnicianBookings = await request('/api/technician/bookings', undefined, {
      method: 'GET',
      cookie: electricianCookie
    });
    assert.equal(otherTechnicianBookings.response.status, 200);
    assert.equal(otherTechnicianBookings.body.bookings.length, 0);
    const customerTechnicianBookings = await request('/api/technician/bookings', undefined, {
      method: 'GET',
      cookie: initialCookie
    });
    assert.equal(customerTechnicianBookings.response.status, 403);

    const storedBookingDatabase = new Database(process.env.VME_DB_PATH);
    try {
      const storedBooking = storedBookingDatabase.prepare(`
        SELECT customer_id, technician_id, vehicle_brand, vehicle_model, payment_status
        FROM bookings WHERE id = ?
      `).get(createdBooking.body.booking.id);
      assert.equal(storedBooking.customer_id, verified.body.user.id);
      assert.equal(storedBooking.technician_id, verifiedMechanic.body.user.id);
      assert.equal(storedBooking.vehicle_brand, 'Honda');
      assert.equal(storedBooking.vehicle_model, 'Shine');
      assert.equal(storedBooking.payment_status, 'demo_not_processed');
    } finally {
      storedBookingDatabase.close();
    }

    const technicianDirectory = await request('/api/technicians?role=mechanic&lat=12.9716&lng=77.5946', undefined, {
      method: 'GET',
      cookie: mechanicCookie
    });
    assert.equal(technicianDirectory.response.status, 200);
    const electricianDirectory = await request('/api/technicians?role=mechanic&lat=12.9716&lng=77.5946', undefined, {
      method: 'GET',
      cookie: electricianCookie
    });
    assert.equal(electricianDirectory.response.status, 200);

    const duplicatePhoneWithoutPlus = await request('/api/auth/register', {
      name: 'Third User',
      username: 'third_user',
      email: 'third@example.test',
      phone: '+1 415 555 0133',
      password: 'correct horse battery staple',
      role: 'electrician',
      latitude: 12.9716,
      longitude: 77.5946,
      workshopName: 'Third Workshop',
      experienceYears: 2,
      city: 'Bengaluru',
      serviceAreaLimit: '10 km',
      specializations: 'Electric scooters'
    });
    assert.equal(duplicatePhoneWithoutPlus.response.status, 409);

    const session = await request('/api/auth/me', undefined, { method: 'GET', cookie: initialCookie });
    assert.equal(session.response.status, 200);
    assert.equal(session.body.user.email, 'user@example.test');

    const invalidRole = await request('/api/auth/login', {
      emailOrPhone: 'user@example.test',
      password: 'correct horse battery staple',
      role: 'admin'
    });
    assert.equal(invalidRole.response.status, 400);

    const loginWithRegId = await request('/api/auth/login', {
      emailOrPhone: verifiedMechanic.body.user.registrationId,
      password: 'correct horse battery staple',
      role: 'mechanic'
    });
    assert.equal(loginWithRegId.response.status, 200);
    assert.equal(loginWithRegId.body.user.name, 'Nearby Mechanic');

    const wrongRole = await request('/api/auth/login', {
      emailOrPhone: 'user@example.test',
      password: 'correct horse battery staple',
      role: 'mechanic'
    });
    assert.equal(wrongRole.response.status, 403);

    const login = await request('/api/auth/login', {
      emailOrPhone: '+1 415 555 0133',
      password: 'correct horse battery staple',
      role: 'customer',
      rememberMe: false
    });
    assert.equal(login.response.status, 200);

    assert.doesNotMatch(login.response.headers.get('set-cookie'), /Max-Age=/);
    const loginCookie = login.response.headers.get('set-cookie').split(';')[0];

    const resetRequested = await request('/api/auth/password-reset/request', { email: 'user@example.test' });
    assert.equal(resetRequested.response.status, 202);
    const resetCode = sentEmails[sentEmails.length - 1].text.match(/\b\d{6}\b/)[0];
    const reset = await request('/api/auth/password-reset/complete', {
      emailOrPhone: 'user@example.test',
      code: resetCode,
      password: 'a brand new secure passphrase'
    });
    assert.equal(reset.response.status, 200);

    const phoneResetRequested = await request('/api/auth/password-reset/request', {
      emailOrPhone: '+1 (415) 555-0135'
    });
    assert.equal(phoneResetRequested.response.status, 202);
    assert.equal(sentSms[sentSms.length - 1].to, '+14155550135');
    const phoneReset = await request('/api/auth/password-reset/complete', {
      emailOrPhone: '+1 (415) 555-0135',
      code: sentSms[sentSms.length - 1].code,
      password: 'electrician reset passphrase'
    });
    assert.equal(phoneReset.response.status, 200);
    const electricianLogin = await request('/api/auth/login', {
      emailOrPhone: '+1 (415) 555-0135',
      password: 'electrician reset passphrase',
      role: 'electrician'
    });
    assert.equal(electricianLogin.response.status, 200);

    const invalidatedSession = await request('/api/auth/me', undefined, { method: 'GET', cookie: loginCookie });
    assert.equal(invalidatedSession.response.status, 401);

    const oldPassword = await request('/api/auth/login', {
      emailOrPhone: 'user@example.test',
      password: 'correct horse battery staple',
      role: 'customer'
    });
    assert.equal(oldPassword.response.status, 401);

    const newPassword = await request('/api/auth/login', {
      emailOrPhone: 'user@example.test',
      password: 'a brand new secure passphrase',
      role: 'customer'
    });
    assert.equal(newPassword.response.status, 200);

    const newPasswordCookie = cookieFrom(newPassword.response, 'vme_session');
    const incorrectCurrentPassword = await request('/api/auth/password/change', {
      currentPassword: 'wrong password',
      newPassword: 'customer changed passphrase'
    }, { cookie: newPasswordCookie });
    assert.equal(incorrectCurrentPassword.response.status, 401);
    const customerPasswordChange = await request('/api/auth/password/change', {
      currentPassword: 'a brand new secure passphrase',
      newPassword: 'customer changed passphrase'
    }, { cookie: newPasswordCookie });
    assert.equal(customerPasswordChange.response.status, 200);
    const mechanicPasswordChange = await request('/api/auth/password/change', {
      currentPassword: 'correct horse battery staple',
      newPassword: 'mechanic changed passphrase'
    }, { cookie: mechanicCookie });
    assert.equal(mechanicPasswordChange.response.status, 200);
    const electricianPasswordChange = await request('/api/auth/password/change', {
      currentPassword: 'electrician reset passphrase',
      newPassword: 'electrician changed passphrase'
    }, { cookie: cookieFrom(electricianLogin.response, 'vme_session') });
    assert.equal(electricianPasswordChange.response.status, 200);
    const activeCustomerSession = await request('/api/auth/me', undefined, {
      method: 'GET',
      cookie: newPasswordCookie
    });
    const activeMechanicSession = await request('/api/auth/me', undefined, {
      method: 'GET',
      cookie: mechanicCookie
    });
    const activeElectricianSession = await request('/api/auth/me', undefined, {
      method: 'GET',
      cookie: cookieFrom(electricianLogin.response, 'vme_session')
    });
    assert.equal(activeCustomerSession.response.status, 200);
    assert.equal(activeMechanicSession.response.status, 200);
    assert.equal(activeElectricianSession.response.status, 200);

    const duplicateEmailChange = await request('/api/auth/contact/change', {
      channel: 'email',
      value: 'mechanic@example.test'
    }, { cookie: newPasswordCookie });
    assert.equal(duplicateEmailChange.response.status, 409);

    const emailChange = await request('/api/auth/contact/change', {
      channel: 'email',
      value: 'updated-customer@example.test'
    }, { cookie: newPasswordCookie });
    assert.equal(emailChange.response.status, 202);
    const emailChangeCode = sentEmails[sentEmails.length - 1].text.match(/\b\d{6}\b/)[0];
    const emailChanged = await request('/api/auth/contact/verify', {
      channel: 'email',
      code: emailChangeCode
    }, { cookie: newPasswordCookie });
    assert.equal(emailChanged.response.status, 200);
    assert.equal(emailChanged.body.user.email, 'updated-customer@example.test');

    const phoneChange = await request('/api/auth/contact/change', {
      channel: 'phone',
      value: '+91 98765 43210'
    }, { cookie: newPasswordCookie });
    assert.equal(phoneChange.response.status, 202);
    assert.equal(sentSms[sentSms.length - 1].to, '+919876543210');
    const phoneChangeCode = sentSms[sentSms.length - 1].code;
    const phoneChanged = await request('/api/auth/contact/verify', {
      channel: 'phone',
      code: phoneChangeCode
    }, { cookie: newPasswordCookie });
    assert.equal(phoneChanged.response.status, 200);
    assert.equal(phoneChanged.body.user.phone, '919876543210');

    const changedEmailLogin = await request('/api/auth/login', {
      emailOrPhone: 'updated-customer@example.test',
      password: 'customer changed passphrase',
      role: 'customer'
    });
    assert.equal(changedEmailLogin.response.status, 200);
    const logout = await request('/api/auth/logout', {}, { cookie: newPasswordCookie });
    assert.equal(logout.response.status, 200);
    assert.match(logout.response.headers.get('set-cookie'), /Max-Age=0/);

    const legacyLogin = await request('/api/auth/login', {
      emailOrPhone: 'legacy@example.test',
      password: 'legacy secure password',
      role: 'customer'
    });
    assert.equal(legacyLogin.response.status, 200);
    assert.equal(legacyLogin.body.user.registrationVerified, true);
    assert.equal(legacyLogin.body.user.phoneVerified, false);
    const legacyCookie = cookieFrom(legacyLogin.response, 'vme_session');
    const legacySession = await request('/api/auth/me', undefined, {
      method: 'GET',
      cookie: legacyCookie
    });
    assert.equal(legacySession.response.status, 200);
    const upgradedDatabase = new Database(process.env.VME_DB_PATH);
    try {
      assert.equal(upgradedDatabase.prepare('SELECT password_algorithm FROM users WHERE id = ?')
        .get('legacy-user').password_algorithm, 'bcrypt');
    } finally {
      upgradedDatabase.close();
    }

    const attemptsRegistration = await request('/api/auth/register', {
      name: 'Attempt Limit User',
      username: 'attempt_limit_user',
      email: 'attempt-limit@example.test',
      phone: '+1 415 555 0140',
      password: 'correct horse battery staple',
      role: 'customer'
    });
    assert.equal(attemptsRegistration.response.status, 201);
    const attemptsCookie = cookieFrom(attemptsRegistration.response, 'vme_verification');
    const attemptsCode = await sendVerificationCode(attemptsCookie, 'email');
    const challengeDatabase = new Database(process.env.VME_DB_PATH);
    try {
      const storedChallenge = challengeDatabase.prepare(`
        SELECT code_hash, attempts FROM email_verification_codes
        JOIN users ON users.id = email_verification_codes.user_id
        WHERE users.email = ?
      `).get('attempt-limit@example.test');
      assert.equal(storedChallenge.attempts, 0);
      assert.notEqual(storedChallenge.code_hash, attemptsCode);
    } finally {
      challengeDatabase.close();
    }
    for (let attempt = 1; attempt <= 5; attempt++) {
      const wrongCode = await verifyChannel(attemptsCookie, 'email', '000000');
      assert.equal(wrongCode.response.status, attempt === 5 ? 429 : 400);
    }
    const lockedChallengeDatabase = new Database(process.env.VME_DB_PATH);
    try {
      assert.deepEqual(lockedChallengeDatabase.prepare(`
        SELECT COUNT(*) AS count, MAX(attempts) AS attempts FROM email_verification_codes
        JOIN users ON users.id = email_verification_codes.user_id
        WHERE users.email = ?
      `).get('attempt-limit@example.test'), { count: 1, attempts: 5 });
    } finally {
      lockedChallengeDatabase.close();
    }
    const resendAfterAttemptLimit = await request('/api/auth/verification/send', { channel: 'email' }, {
      cookie: attemptsCookie
    });
    assert.equal(resendAfterAttemptLimit.response.status, 429);

    const expiryRegistration = await request('/api/auth/register', {
      name: 'Expiry Test User',
      username: 'expiry_test_user',
      email: 'expiry-test@example.test',
      phone: '+1 415 555 0141',
      password: 'correct horse battery staple',
      role: 'customer'
    });
    assert.equal(expiryRegistration.response.status, 201);
    const expiryCookie = cookieFrom(expiryRegistration.response, 'vme_verification');
    const expiredCode = await sendVerificationCode(expiryCookie, 'email');
    const expiryDatabase = new Database(process.env.VME_DB_PATH);
    try {
      expiryDatabase.prepare(`
        UPDATE email_verification_codes
        SET expires_at = ?, sent_at = ?
        WHERE user_id = (SELECT id FROM users WHERE email = ?)
      `).run(Date.now() - 1, Date.now() - 61000, 'expiry-test@example.test');
    } finally {
      expiryDatabase.close();
    }
    const expiredVerification = await verifyChannel(expiryCookie, 'email', expiredCode);
    assert.equal(expiredVerification.response.status, 400);
    const resentCode = await sendVerificationCode(expiryCookie, 'email');
    assert.notEqual(resentCode, expiredCode);
    const staleCode = await verifyChannel(expiryCookie, 'email', expiredCode);
    assert.equal(staleCode.response.status, 400);
    const resentVerification = await verifyChannel(expiryCookie, 'email', resentCode);
    assert.equal(resentVerification.response.status, 200);

    const unverifiedResetRegistration = await request('/api/auth/register', {
      name: 'Unverified Reset User',
      username: 'unverified_reset_user',
      email: 'unverified-reset@example.test',
      phone: '+1 415 555 0142',
      password: 'correct horse battery staple',
      role: 'customer'
    });
    assert.equal(unverifiedResetRegistration.response.status, 201);
    assert.equal(unverifiedResetRegistration.body.user.emailVerified, false);
    const resetWithoutContactVerification = await request('/api/auth/password-reset/request', {
      email: 'unverified-reset@example.test'
    });
    assert.equal(resetWithoutContactVerification.response.status, 202);
    const unverifiedResetCode = sentEmails[sentEmails.length - 1].text.match(/\b\d{6}\b/)[0];
    const completedUnverifiedReset = await request('/api/auth/password-reset/complete', {
      email: 'unverified-reset@example.test',
      code: unverifiedResetCode,
      password: 'a new unverified contact passphrase'
    });
    assert.equal(completedUnverifiedReset.response.status, 200);
  } finally {
    await new Promise(resolve => server.close(resolve));
    await auth.close();
    for (const [key, value] of Object.entries(previousEnvironment)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});
