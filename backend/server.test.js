const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const http = require('node:http');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const { gunzipSync } = require('node:zlib');
const test = require('node:test');

async function getAvailablePort() {
  const listener = net.createServer();
  await new Promise((resolve, reject) => {
    listener.once('error', reject);
    listener.listen(0, '127.0.0.1', resolve);
  });
  const { port } = listener.address();
  await new Promise((resolve, reject) => listener.close(error => error ? reject(error) : resolve()));
  return port;
}

function waitForExit(child) {
  if (child.exitCode !== null || child.signalCode !== null) return Promise.resolve();
  return new Promise(resolve => child.once('exit', resolve));
}

function getRawResponse(url, headers) {
  return new Promise((resolve, reject) => {
    const request = http.get(url, { headers }, response => {
      const chunks = [];
      response.on('data', chunk => chunks.push(chunk));
      response.on('end', () => resolve({
        statusCode: response.statusCode,
        headers: response.headers,
        body: Buffer.concat(chunks)
      }));
    });
    request.once('error', reject);
  });
}

test('registration phone pattern accepts international numbers in Unicode sets mode', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'frontend', 'index.html'), 'utf8');
  const match = html.match(/<input[^>]*id="regPhoneInput"[^>]*pattern="([^"]+)"/);
  assert.ok(match, 'registration phone input should define a validation pattern');

  const phonePattern = new RegExp(match[1], 'v');
  assert.equal(phonePattern.test('+91 98765 00000'), true);
  assert.equal(phonePattern.test('919876500000'), false);
});

test('completed service opens a congratulations final page', () => {
  const app = fs.readFileSync(path.join(__dirname, '..', 'frontend', 'js', 'app.js'), 'utf8');

  assert.match(app, /Congratulations - Service Completed!/);
  assert.match(app, /Your vehicle service has been completed successfully/);
  assert.match(app, /state\.activeOrder\.serviceCompleted = true/);
  assert.match(app, /state\.bookingStep = 7;\s*renderOrdersList\('past'\)/);
});

test('bottom navigation has one Repair entry in the requested order', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'frontend', 'index.html'), 'utf8');
  const navbar = html.match(/<nav class="base-navbar"[\s\S]*?<\/nav>/)?.[0] || '';

  assert.ok(navbar);
  const navOrder = [...navbar.matchAll(/class="base-nav-item[^"]*" data-view="([^"]+)"|<button class="base-nav-sos-btn"/g)]
    .map(match => match[1] || 'sos');
  assert.deepEqual(navOrder, ['home', 'vehicle', 'sos', 'service', 'repair', 'profile']);
  assert.equal((navbar.match(/data-view="repair"/g) || []).length, 1);
  assert.match(navbar, /id="baseSosBtn"/);

  const app = fs.readFileSync(path.join(__dirname, '..', 'frontend', 'js', 'app.js'), 'utf8');
  assert.match(app, /const baseNavItems = document\.querySelectorAll\('\.base-nav-item'\)/);
  assert.match(app, /if \(viewId === 'repair'\) renderRepairDiagnosticView\(\)/);
  assert.match(html, /id="view-repair"/);
});

test('side drawer does not expose a separate repair entry', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'frontend', 'index.html'), 'utf8');
  const drawer = html.match(/<aside class="side-drawer"[\s\S]*?<\/aside>/)?.[0] || '';

  assert.ok(drawer);
  assert.doesNotMatch(drawer, /data-view="repair"/);
});

test('server routes health checks, unknown API paths, and static methods correctly', async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vme-server-test-'));
  const port = await getAvailablePort();
  const child = spawn(process.execPath, ['backend/server.js'], {
    cwd: path.resolve(__dirname, '..'),
    env: {
      ...process.env,
      HOST: '127.0.0.1',
      PORT: String(port),
      NODE_ENV: 'test',
      VME_DB_PATH: path.join(tempDir, 'vme.sqlite'),
      AUTH_SECRET: 'server-test-secret-0123456789-abcdefghijkl'
    },
    stdio: ['ignore', 'ignore', 'pipe']
  });
  let stderr = '';
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', chunk => { stderr += chunk; });
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    let healthResponse;
    const deadline = Date.now() + 10000;
    while (!healthResponse && Date.now() < deadline) {
      if (child.exitCode !== null) throw new Error(`Server exited during startup: ${stderr}`);
      try {
        healthResponse = await fetch(`${baseUrl}/healthz`);
      } catch (error) {
        if (!['ECONNREFUSED', 'ECONNRESET'].includes(error.cause?.code)) throw error;
        await new Promise(resolve => setTimeout(resolve, 50));
      }
    }
    assert.ok(healthResponse, `Server did not start in time: ${stderr}`);
    assert.equal(healthResponse.status, 200);
    assert.deepEqual(await healthResponse.json(), { status: 'ok', service: 'vme' });

    const headHealthResponse = await fetch(`${baseUrl}/healthz`, { method: 'HEAD' });
    assert.equal(headHealthResponse.status, 200);
    assert.equal(await headHealthResponse.text(), '');

    for (const pathname of ['/api', '/api/missing']) {
      const response = await fetch(`${baseUrl}${pathname}`);
      assert.equal(response.status, 404);
      assert.match(response.headers.get('content-type'), /application\/json/);
      assert.deepEqual(await response.json(), { error: 'API endpoint not found.' });
    }

    const staticPostResponse = await fetch(baseUrl, { method: 'POST' });
    assert.equal(staticPostResponse.status, 405);
    assert.equal(staticPostResponse.headers.get('allow'), 'GET, HEAD');

    const compressedAsset = await getRawResponse(`${baseUrl}/js/app.js`, {
      'Accept-Encoding': 'gzip'
    });
    assert.equal(compressedAsset.statusCode, 200);
    assert.equal(compressedAsset.headers['content-encoding'], 'gzip');
    assert.match(compressedAsset.headers.vary, /Accept-Encoding/i);
    assert.match(gunzipSync(compressedAsset.body).toString('utf8'), /initializeAuthentication/);

    const uncompressedAsset = await getRawResponse(`${baseUrl}/js/app.js`, {
      'Accept-Encoding': 'gzip;q=0'
    });
    assert.equal(uncompressedAsset.statusCode, 200);
    assert.equal(uncompressedAsset.headers['content-encoding'], undefined);
    assert.ok(uncompressedAsset.body.length > compressedAsset.body.length);
  } finally {
    child.kill();
    await waitForExit(child);
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});
