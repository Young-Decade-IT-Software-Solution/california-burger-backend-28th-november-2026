const test = require('node:test');
const assert = require('node:assert');
const http = require('http');
const { app, server } = require('../server');
const { getAllowedOrigins, isOriginAllowed, DEFAULT_ALLOWED_ORIGINS } = require('../config/cors');

test('CORS and Socket.IO Production Security Suite', async (t) => {
  let testServer;
  let testPort;
  let baseUrl;

  await t.test('Setup: Start Test Server on Dynamic Port', async () => {
    await new Promise((resolve) => {
      testServer = server.listen(0, '127.0.0.1', () => {
        testPort = testServer.address().port;
        baseUrl = `http://127.0.0.1:${testPort}`;
        resolve();
      });
    });
    assert.ok(testPort > 0, 'Server should be listening on dynamic port');
  });

  await t.test('1. Allowlist includes required production and development origins', () => {
    const origins = getAllowedOrigins();
    assert.ok(origins.includes('https://california-burger-admin.onrender.com'), 'Must allow deployed Admin panel');
    assert.ok(origins.includes('https://the-california-burger-admin.onrender.com'), 'Must allow secondary Admin URL');
    assert.ok(origins.includes('http://localhost:5173'), 'Must allow local Vite dev server');
    assert.ok(origins.includes('http://localhost:3000'), 'Must allow local React dev server');
    assert.ok(origins.includes('http://localhost:8080'), 'Must allow local Flutter web / emulator');
  });

  await t.test('2. Dynamic environment variable origin expansion', () => {
    const originalEnv = process.env.CORS_ALLOWED_ORIGINS;
    process.env.CORS_ALLOWED_ORIGINS = 'https://custom-partner-domain.com, https://another-allowed-origin.com';

    const origins = getAllowedOrigins();
    assert.ok(origins.includes('https://custom-partner-domain.com'), 'Must include dynamically configured origin');
    assert.ok(origins.includes('https://another-allowed-origin.com'), 'Must include second dynamic origin');

    // Restore
    if (originalEnv !== undefined) {
      process.env.CORS_ALLOWED_ORIGINS = originalEnv;
    } else {
      delete process.env.CORS_ALLOWED_ORIGINS;
    }
  });

  await t.test('3. Preflight OPTIONS: Allow deployed Admin Panel origin', async () => {
    const res = await fetch(`${baseUrl}/health`, {
      method: 'OPTIONS',
      headers: {
        'Origin': 'https://california-burger-admin.onrender.com',
        'Access-Control-Request-Method': 'GET',
        'Access-Control-Request-Headers': 'Content-Type,Authorization'
      }
    });

    assert.strictEqual(res.status, 204, 'Preflight response status must be 204');
    assert.strictEqual(
      res.headers.get('access-control-allow-origin'),
      'https://california-burger-admin.onrender.com',
      'Should return exact matched origin, NOT wildcard *'
    );
    assert.strictEqual(res.headers.get('access-control-allow-credentials'), 'true');
    assert.ok(res.headers.get('access-control-allow-methods').includes('GET'));
  });

  await t.test('4. Preflight OPTIONS: Allow local development origin (Vite)', async () => {
    const res = await fetch(`${baseUrl}/health`, {
      method: 'OPTIONS',
      headers: {
        'Origin': 'http://localhost:5173',
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'Content-Type,Authorization'
      }
    });

    assert.strictEqual(res.status, 204);
    assert.strictEqual(res.headers.get('access-control-allow-origin'), 'http://localhost:5173');
    assert.strictEqual(res.headers.get('access-control-allow-credentials'), 'true');
  });

  await t.test('5. Preflight OPTIONS: Reject untrusted / malicious origin', async () => {
    const res = await fetch(`${baseUrl}/health`, {
      method: 'OPTIONS',
      headers: {
        'Origin': 'https://unauthorized-malicious-site.com',
        'Access-Control-Request-Method': 'GET'
      }
    });

    assert.strictEqual(res.status, 403, 'Preflight from untrusted origin must return 403 Forbidden');
    assert.strictEqual(
      res.headers.get('access-control-allow-origin'),
      null,
      'Must NOT return access-control-allow-origin for rejected origin'
    );
  });

  await t.test('6. Actual GET request: Allow deployed Admin Panel origin', async () => {
    const res = await fetch(`${baseUrl}/health`, {
      method: 'GET',
      headers: {
        'Origin': 'https://california-burger-admin.onrender.com'
      }
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(
      res.headers.get('access-control-allow-origin'),
      'https://california-burger-admin.onrender.com'
    );
    const data = await res.json();
    assert.strictEqual(data.status, 'ok');
  });

  await t.test('7. Actual GET request: Reject untrusted origin', async () => {
    const res = await fetch(`${baseUrl}/health`, {
      method: 'GET',
      headers: {
        'Origin': 'https://unauthorized-malicious-site.com'
      }
    });

    assert.strictEqual(res.status, 403, 'Actual request from untrusted origin must return 403 Forbidden');
    assert.strictEqual(res.headers.get('access-control-allow-origin'), null);
    const data = await res.json();
    assert.strictEqual(data.success, false);
    assert.ok(data.message.includes('not allowed by California Burger CORS policy'));
  });

  await t.test('8. Request without Origin header (Native Flutter Mobile App, cURL)', async () => {
    const res = await fetch(`${baseUrl}/health`, {
      method: 'GET'
      // No Origin header sent
    });

    assert.strictEqual(res.status, 200, 'Headerless requests (native mobile apps) must succeed');
    const data = await res.json();
    assert.strictEqual(data.status, 'ok');
  });

  await t.test('9. Socket.IO Handshake: Allow deployed Admin Panel origin', async () => {
    const res = await fetch(`${baseUrl}/socket.io/?EIO=4&transport=polling`, {
      method: 'GET',
      headers: {
        'Origin': 'https://california-burger-admin.onrender.com'
      }
    });

    assert.strictEqual(res.status, 200, 'Socket.IO handshake from allowed origin must return 200');
    assert.strictEqual(
      res.headers.get('access-control-allow-origin'),
      'https://california-burger-admin.onrender.com'
    );
    const bodyText = await res.text();
    assert.ok(bodyText.startsWith('0{"sid":'), 'Socket.IO must return initial handshake packet with session ID');
  });

  await t.test('10. Socket.IO Handshake: Reject untrusted origin', async () => {
    const res = await fetch(`${baseUrl}/socket.io/?EIO=4&transport=polling`, {
      method: 'GET',
      headers: {
        'Origin': 'https://unauthorized-malicious-site.com'
      }
    });

    assert.strictEqual(res.status, 400, 'Socket.IO handshake from untrusted origin must be rejected with 400');
  });

  await t.test('11. Socket.IO Handshake: Allow Native Flutter Mobile connection (No Origin header)', async () => {
    const res = await fetch(`${baseUrl}/socket.io/?EIO=4&transport=polling`, {
      method: 'GET'
      // No Origin header sent
    });

    assert.strictEqual(res.status, 200, 'Socket.IO handshake without origin (Flutter mobile app) must succeed');
    const bodyText = await res.text();
    assert.ok(bodyText.startsWith('0{"sid":'), 'Socket.IO must return session ID to mobile client');
  });

  await t.test('Teardown: Close Test Server', async () => {
    await new Promise((resolve) => {
      testServer.close(resolve);
    });
  });
});
