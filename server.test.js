const { test } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createController } = require('./server');

async function fixture(t) {
 const commands = [];
 const launched = [], configured = [];
 const software = {
  list: includePaths => [{ id: 'gspro', label: 'GSPro', available: true, ...(includePaths ? { path: 'C:\\GSPro\\GSPLauncher.exe' } : {}) }],
  async launch(id) { if (id !== 'gspro') throw new Error('Unknown program'); launched.push(id); return { ok: true, label: 'GSPro' }; },
  configure(paths) { configured.push(paths); return this.list(true); }
 };
 const bridge = { state: 'ready', fail: false, async request(command) { commands.push(command); if (this.fail) throw new Error('Bridge stopped'); return { ok: true, state: this.state }; } };
 const { server } = createController({ bridge, software, addresses: () => [{ name: 'Wi-Fi', url: 'http://192.168.1.5:8765' }] });
 await new Promise(r => server.listen(0, '127.0.0.1', r));
 t.after(() => new Promise(r => { server.close(r); server.closeAllConnections(); }));
 const base = `http://127.0.0.1:${server.address().port}`;
 const post = async (route, data = {}, token = '', headers = {}) => {
  const response = await fetch(base + '/api/' + route, { method: 'POST', headers: { Authorization: 'Bearer ' + token, ...headers }, body: JSON.stringify(data) });
  return { status: response.status, data: await response.json() };
 };
 const pair = async () => (await post('pair', { pin: '1220' })).data.token;
 return { base, post, pair, commands, bridge, launched, configured };
}
test('serves the dashboard and documented practice controls', async t => {
 const f = await fixture(t); const dashboard = await fetch(f.base); assert.equal(dashboard.status, 200); assert.match(await dashboard.text(), /BayTap/);
 const manifest = await fetch(f.base + '/app.webmanifest'); assert.equal(manifest.headers.get('content-type'), 'application/manifest+json'); assert.equal((await manifest.json()).short_name, 'BayTap');
 for (const asset of ['baytap-180.png', 'baytap-192.png', 'baytap.ico']) assert.equal((await fetch(f.base + '/assets/' + asset)).status, 200);
 assert.equal((await fetch(f.base + '/assets/../input.cs')).status, 404);
 const actions = await (await fetch(f.base + '/api/actions')).json();
 assert.deepEqual(actions.mulligan.keys, [17, 77]); assert.deepEqual(actions['go-ball'].keys, [56]); assert.equal(actions['next-hole'].group, 'Practice');
 assert.equal((await fetch(f.base + '/input.cs')).status, 404);
});
test('requires pairing and rejects foreign browser origins', async t => {
 const f = await fixture(t);
 assert.equal((await f.post('action', { action: 'left' })).status, 401);
 assert.equal((await f.post('pair', { pin: 'wrong' })).status, 401);
 assert.equal((await f.post('pair', { pin: '1220' }, '', { Origin: 'http://other.example' })).status, 403);
 assert.equal(f.commands.length, 0);
});
test('rate limits code guessing', async t => {
 const f = await fixture(t);
 for (let i = 0; i < 10; i++) assert.equal((await f.post('pair', { pin: 'wrong' })).status, 401);
 assert.equal((await f.post('pair', { pin: '1220' })).status, 429);
});
test('status distinguishes game readiness from bridge availability', async t => {
 const f = await fixture(t), token = await f.pair();
 for (const state of ['ready', 'not-active', 'not-running']) { f.bridge.state = state; assert.equal((await f.post('status', {}, token)).data.state, state); }
 f.bridge.fail = true; assert.equal((await f.post('status', {}, token)).data.state, 'bridge-unavailable');
});
test('allows known shortcuts, refuses unknown and inherited actions', async t => {
 const f = await fixture(t), token = await f.pair();
 assert.equal((await f.post('action', { action: 'mulligan' }, token)).status, 200);
 assert.deepEqual(f.commands[0], { op: 'tap', keys: [17, 77] });
 for (const action of ['unknown', '__proto__', 'constructor']) assert.equal((await f.post('action', { action }, token)).status, 400);
 assert.equal(f.commands.length, 1);
});
test('hold leases cannot be renewed after release or by another tablet', async t => {
 const f = await fixture(t), token = await f.pair(), other = await f.pair(); const id = 'test-hold-123456789';
 assert.equal((await f.post('hold', { id, action: 'fast', phase: 'start' }, token)).status, 200);
 assert.equal((await f.post('hold', { id, phase: 'renew' }, other)).status, 409);
 assert.equal((await f.post('action', { action: 'left' }, other)).status, 409);
 assert.equal((await f.post('hold', { id, phase: 'renew' }, token)).status, 200);
 assert.equal((await f.post('hold', { id, phase: 'stop' }, token)).status, 200);
 assert.equal((await f.post('hold', { id, phase: 'renew' }, token)).status, 409);
 assert.deepEqual(f.commands.map(c => c.op), ['hold', 'renew', 'release']);
});
test('hold expires without receiving a stop request', async t => {
 const f = await fixture(t), token = await f.pair(), id = 'expiry-hold-12345678';
 await f.post('hold', { id, action: 'fast', phase: 'start' }, token);
 await new Promise(r => setTimeout(r, 700));
 assert.equal((await f.post('hold', { id, phase: 'renew' }, token)).status, 409);
 assert.equal((await f.post('hold', { id: 'new-hold-123456789', action: 'left', phase: 'start' }, token)).status, 200);
});
test('unpair revokes the token and releases its held input', async t => {
 const f = await fixture(t), token = await f.pair();
 await f.post('hold', { id: 'unpair-hold-12345678', action: 'drag', phase: 'start' }, token);
 assert.equal((await f.post('unpair', {}, token)).status, 200);
 assert.equal(f.commands.at(-1).op, 'release');
 assert.equal((await f.post('status', {}, token)).status, 401);
});
test('validates pointer bounds, scroll steps, text size, and control characters', async t => {
 const f = await fixture(t), token = await f.pair();
 for (const data of [{ kind: 'move', dx: 201, dy: 0 }, { kind: 'move', dx: 0.5, dy: 0 }, { kind: 'scroll', delta: 999 }, { kind: 'shell' }]) assert.equal((await f.post('pointer', data, token)).status, 400);
 for (const text of ['', 'x'.repeat(121), 'test\n', '\u0000']) assert.equal((await f.post('text', { text }, token)).status, 400);
 assert.equal(f.commands.length, 0);
 await f.post('pointer', { kind: 'move', dx: -200, dy: 12 }, token);
 await f.post('text', { text: 'Player ⛳' }, token);
 assert.deepEqual(f.commands, [{ op: 'pointer', kind: 'move', dx: -200, dy: 12 }, { op: 'text', text: 'Player ⛳' }]);
});
test('host pairing code requires loopback peer and loopback Host', async t => {
 const f = await fixture(t);
 assert.equal((await (await fetch(f.base + '/api/host')).json()).pin, '1220');
 for (const resource of ['/host', '/api/host', '/api/host/software', '/host-qr?url=http://192.168.1.5:8765']) {
  const code = await new Promise((resolve, reject) => {
   http.get(f.base + resource, { headers: { Host: 'remote.example' } }, response => { response.resume(); resolve(response.statusCode); }).on('error', reject);
  });
  assert.equal(code, 403);
 }
 const qr = await fetch(f.base + '/host-qr?url=' + encodeURIComponent('http://192.168.1.5:8765'));
 assert.equal(qr.status, 200); assert.match(await qr.text(), /<svg/);
 assert.equal((await fetch(f.base + '/host-qr?url=http://unlisted.example')).status, 400);
});

test('paired tablets can launch approved software before GSPro is ready, without exposing paths', async t => {
 const f = await fixture(t);
 assert.equal((await f.post('launch', { program: 'gspro' })).status, 401);
 assert.equal((await f.post('software')).status, 401);
 const token = await f.pair(); f.bridge.state = 'not-running';
 assert.equal((await f.post('software', {}, token)).data.software[0].path, undefined);
 assert.equal((await f.post('launch', { program: 'gspro' }, token)).status, 200);
 assert.deepEqual(f.launched, ['gspro']);
 for (const program of ['cmd.exe', '__proto__', 'constructor', '../gspro']) assert.equal((await f.post('launch', { program }, token)).status, 400);
 assert.equal((await f.post('launch', { program: 'gspro' }, token, { Origin: 'http://other.example' })).status, 403);
 assert.deepEqual(f.launched, ['gspro']);
});

test('only the local PC can configure software paths', async t => {
 const f = await fixture(t);
 assert.equal((await f.post('host/software', { paths: { gspro: 'C:\\GSPro\\GSPLauncher.exe' } }, '', { Origin: 'http://other.example' })).status, 403);
 const code = await new Promise((resolve, reject) => {
  const req = http.request(f.base + '/api/host/software', { method: 'POST', headers: { Host: 'remote.example' } }, res => { res.resume(); resolve(res.statusCode); });
  req.on('error', reject); req.end(JSON.stringify({ paths: { gspro: 'anything' } }));
 });
 assert.equal(code, 403); assert.deepEqual(f.configured, []);
 assert.equal((await f.post('host/software', { paths: { gspro: 'C:\\GSPro\\GSPLauncher.exe' } })).status, 200);
 assert.equal(f.configured.length, 1);
});
test('rejects malformed and oversized bodies without sending input', async t => {
 const f = await fixture(t);
 for (const body of ['{', 'null', '[]']) assert.equal((await fetch(f.base + '/api/pair', { method: 'POST', body })).status, 400);
 assert.equal((await fetch(f.base + '/api/pair', { method: 'POST', body: 'x'.repeat(4097) })).status, 413);
 assert.equal(f.commands.length, 0);
});
