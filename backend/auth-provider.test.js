const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { AuthError, createAuthService } = require('./auth');

test('mobile verification starts and checks a Twilio Verify challenge', async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vme-twilio-test-'));
  const environmentKeys = [
    'VME_DB_PATH',
    'AUTH_SECRET',
    'NODE_ENV',
    'TWILIO_ACCOUNT_SID',
    'TWILIO_AUTH_TOKEN',
    'TWILIO_VERIFY_SERVICE_SID'
  ];
  const previousEnvironment = Object.fromEntries(
    environmentKeys.map(key => [key, process.env[key]])
  );
  const originalFetch = global.fetch;
  const calls = [];
  let shouldFailTwilio = false;
  process.env.VME_DB_PATH = path.join(tempDir, 'auth.sqlite');
  process.env.AUTH_SECRET = 'isolated-twilio-test-secret-012345';
  process.env.NODE_ENV = 'test';
  process.env.TWILIO_ACCOUNT_SID = 'AC00000000000000000000000000000000';
  process.env.TWILIO_AUTH_TOKEN = 'test-token';
  process.env.TWILIO_VERIFY_SERVICE_SID = 'VA00000000000000000000000000000000';
  global.fetch = async (url, options) => {
    if (shouldFailTwilio) throw new Error('simulated Twilio network failure');
    calls.push({ url: String(url), options });
    const form = new URLSearchParams(options.body);
    if (String(url).endsWith('/Verifications')) {
      return new Response(JSON.stringify({ status: 'pending' }), { status: 200 });
    }
    return new Response(JSON.stringify({
      status: form.get('Code') === '123456' ? 'approved' : 'pending'
    }), { status: 200 });
  };

  const auth = createAuthService();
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
    const post = async (route, body, cookie) => {
      const response = await originalFetch(`${baseUrl}${route}`, {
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
      name: 'Twilio Test User',
      username: 'twilio_test_user',
      email: 'twilio@example.test',
      phone: '+91 98765 43210',
      password: 'correct horse battery staple',
      role: 'customer'
    });
    assert.equal(registration.response.status, 201);
    const verificationCookie = registration.response.headers.get('set-cookie')
      .match(/vme_verification=([^;,]+)/)[1];

    const sent = await post('/api/auth/verification/send', { channel: 'phone' }, `vme_verification=${verificationCookie}`);
    assert.equal(sent.response.status, 202);
    assert.match(calls[0].url, /^https:\/\/verify\.twilio\.com\/v2\/Services\/VA[^/]+\/Verifications$/);
    assert.equal(new URLSearchParams(calls[0].options.body).get('To'), '+919876543210');
    assert.equal(new URLSearchParams(calls[0].options.body).get('Channel'), 'sms');
    assert.equal(new URLSearchParams(calls[0].options.body).get('CustomFriendlyName'), 'VME');

    const wrongCode = await post('/api/auth/verification/verify', {
      channel: 'phone',
      code: '000000'
    }, `vme_verification=${verificationCookie}`);
    assert.equal(wrongCode.response.status, 400);
    const verified = await post('/api/auth/verification/verify', {
      channel: 'phone',
      code: '123456'
    }, `vme_verification=${verificationCookie}`);
    assert.equal(verified.response.status, 200);
    assert.equal(verified.body.user.phoneVerified, true);
    assert.equal(calls.length, 3);
    assert.ok(calls.slice(1).every(call => call.url.endsWith('/VerificationCheck')));
    assert.equal(new URLSearchParams(calls[2].options.body).get('Code'), '123456');

    const attemptsRegistration = await post('/api/auth/register', {
      name: 'Twilio Attempt Test',
      username: 'twilio_attempt_test',
      email: 'twilio-attempt@example.test',
      phone: '+91 98765 43211',
      password: 'correct horse battery staple',
      role: 'customer'
    });
    const attemptsCookie = attemptsRegistration.response.headers.get('set-cookie')
      .match(/vme_verification=([^;,]+)/)[1];
    assert.equal((await post('/api/auth/verification/send', { channel: 'phone' },
      `vme_verification=${attemptsCookie}`)).response.status, 202);
    for (let attempt = 1; attempt <= 5; attempt++) {
      const wrongCode = await post('/api/auth/verification/verify', {
        channel: 'phone',
        code: '000000'
      }, `vme_verification=${attemptsCookie}`);
      assert.equal(wrongCode.response.status, attempt === 5 ? 429 : 400);
    }
    const resendTooSoon = await post('/api/auth/verification/send', { channel: 'phone' },
      `vme_verification=${attemptsCookie}`);
    assert.equal(resendTooSoon.response.status, 429);

    const failedDeliveryRegistration = await post('/api/auth/register', {
      name: 'Twilio Network Test',
      username: 'twilio_network_test',
      email: 'twilio-network@example.test',
      phone: '+91 98765 43212',
      password: 'correct horse battery staple',
      role: 'customer'
    });
    const failedDeliveryCookie = failedDeliveryRegistration.response.headers.get('set-cookie')
      .match(/vme_verification=([^;,]+)/)[1];
    shouldFailTwilio = true;
    const failedDelivery = await post('/api/auth/verification/send', { channel: 'phone' },
      `vme_verification=${failedDeliveryCookie}`);
    assert.equal(failedDelivery.response.status, 503);
    assert.match(failedDelivery.body.error, /could not send the SMS/i);
  } finally {
    if (server.listening) await new Promise(resolve => server.close(resolve));
    await auth.close();
    global.fetch = originalFetch;
    for (const [key, value] of Object.entries(previousEnvironment)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});
