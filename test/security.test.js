const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const rateLimit = require('../src/middleware/rateLimit');
const { detectImageExtension } = require('../src/utils/validateImage');

test('rateLimit bloqueia requisições acima do limite', () => {
  const limiter = rateLimit({ windowMs: 60000, max: 1 });
  const req = { ip: '127.0.0.1', baseUrl: '/users', path: '/signin' };
  const headers = {};
  let status;
  let body;
  const res = {
    setHeader(name, value) { headers[name] = value; },
    status(code) { status = code; return this; },
    json(payload) { body = payload; return this; },
  };
  let nextCalls = 0;

  limiter(req, res, () => { nextCalls += 1; });
  limiter(req, res, () => { nextCalls += 1; });

  assert.equal(nextCalls, 1);
  assert.equal(status, 429);
  assert.match(body.message, /Muitas requisições/);
  assert.equal(headers['RateLimit-Limit'], '1');
});

test('detectImageExtension valida a assinatura real do arquivo', async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'incpapi-'));
  const pngPath = path.join(directory, 'foto.txt');
  const fakePath = path.join(directory, 'foto.png');

  try {
    await fs.writeFile(pngPath, Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    await fs.writeFile(fakePath, '<svg onload="alert(1)"></svg>');

    assert.equal(await detectImageExtension(pngPath), 'png');
    assert.equal(await detectImageExtension(fakePath), null);
  } finally {
    await fs.rm(directory, { recursive: true, force: true });
  }
});
