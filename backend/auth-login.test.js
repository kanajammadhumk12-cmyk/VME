const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { AuthError, createAuthService } = require('./auth');

test('login for an unknown account returns the same unauthorized response shape', async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vme-login-test-'));
  const previousDatabasePath = process.env.VME_DB_PATH;
  const previousAuthSecret = process.env.AUTH_SECRET;
  const previousNodeEnv = process.env.NODE_ENV;
  process.env.VME_DB_PATH = path.join(tempDir, 'auth.sqlite');
  process.env.AUTH_SECRET = 'isolated-login-test-secret-0123456789';
  process.env.NODE_ENV = 'test';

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

    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        emailOrPhone: 'missing@example.test',
        password: 'correct horse battery staple',
        role: 'customer'
      })
    });
    assert.equal(response.status, 401);
    assert.deepEqual(await response.json(), {
      error: 'Invalid registration ID, email/phone, or password.'
    });
  } finally {
    if (server.listening) await new Promise(resolve => server.close(resolve));
    await auth.close();
    if (previousDatabasePath === undefined) delete process.env.VME_DB_PATH;
    else process.env.VME_DB_PATH = previousDatabasePath;
    if (previousAuthSecret === undefined) delete process.env.AUTH_SECRET;
    else process.env.AUTH_SECRET = previousAuthSecret;
    if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousNodeEnv;
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});
