const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { randomBytes } = require('node:crypto');
const test = require('node:test');
const { AuthError, createAuthService } = require('./auth');

test('live SMTP and Twilio providers accept OTP delivery', {
  skip: process.env.VME_TEST_LIVE_DELIVERY !== 'true'
}, async () => {
  const required = [
    'SMTP_HOST',
    'SMTP_USER',
    'SMTP_PASSWORD',
    'SMTP_FROM',
    'TWILIO_ACCOUNT_SID',
    'TWILIO_AUTH_TOKEN',
    'TWILIO_VERIFY_SERVICE_SID'
  ];
  const missing = required.filter(name => !process.env[name]?.trim());
  if (!process.env.VME_TEST_EMAIL_TO?.trim()) missing.push('VME_TEST_EMAIL_TO');
  if (!process.env.VME_TEST_PHONE_TO?.trim()) missing.push('VME_TEST_PHONE_TO');
  if (missing.length) {
    throw new Error(`Live delivery test is enabled but configuration is missing: ${missing.join(', ')}.`);
  }
  if (!/^\+91[6-9]\d{9}$/.test(process.env.VME_TEST_PHONE_TO.trim())) {
    throw new Error('VME_TEST_PHONE_TO must be an Indian mobile number in +91 E.164 format.');
  }

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vme-live-delivery-'));
  const previousDatabasePath = process.env.VME_DB_PATH;
  const previousAuthSecret = process.env.AUTH_SECRET;
  process.env.VME_DB_PATH = path.join(tempDir, 'auth.sqlite');
  process.env.AUTH_SECRET = randomBytes(32).toString('hex');

  let auth;
  let server;
  try {
    auth = createAuthService();
    server = http.createServer((req, res) => {
      auth.handle(req, res).catch(error => {
        if (error instanceof AuthError) {
          res.writeHead(error.status, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: error.message }));
          return;
        }
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Unexpected test server error.' }));
      });
    });

    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', resolve);
    });

    const baseUrl = `http://127.0.0.1:${server.address().port}`;
    const post = async (route, body, cookie) => {
      const response = await fetch(`${baseUrl}${route}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(cookie ? { Cookie: cookie } : {})
        },
        body: JSON.stringify(body)
      });
      return { response, body: await response.json() };
    };

    const registration = await post('/api/auth/register', {
      name: 'Live Provider Test',
      username: `vme_live_${randomBytes(5).toString('hex')}`,
      email: process.env.VME_TEST_EMAIL_TO.trim(),
      phone: process.env.VME_TEST_PHONE_TO.trim(),
      password: `Live-delivery-${randomBytes(12).toString('hex')}`,
      role: 'customer'
    });
    assert.equal(registration.response.status, 201, registration.body.error);
    assert.equal('developmentCode' in registration.body, false);

    const cookieHeader = registration.response.headers.get('set-cookie') || '';
    const verificationCookie = cookieHeader.match(/(?:^|,\s*)vme_verification=([^;,]+)/)?.[1];
    assert.ok(verificationCookie, 'registration should create a restricted verification session');

    for (const channel of ['email', 'phone']) {
      const sent = await post('/api/auth/verification/send', { channel }, `vme_verification=${verificationCookie}`);
      assert.equal(sent.response.status, 202, `${channel} provider send failed: ${sent.body.error || 'unexpected response'}`);
      assert.equal(sent.body.channel, channel);
      assert.equal(sent.body.expiresInSeconds, 300);
    }
  } finally {
    if (server?.listening) await new Promise(resolve => server.close(resolve));
    if (auth) await auth.close();
    if (previousDatabasePath === undefined) delete process.env.VME_DB_PATH;
    else process.env.VME_DB_PATH = previousDatabasePath;
    if (previousAuthSecret === undefined) delete process.env.AUTH_SECRET;
    else process.env.AUTH_SECRET = previousAuthSecret;
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});
