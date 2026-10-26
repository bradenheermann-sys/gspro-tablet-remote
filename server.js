const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const { spawn } = require('node:child_process');
const { ACTIONS } = require('./shortcuts');
const { WindowsBridge } = require('./bridge');
const { createSoftwareLauncher } = require('./software-launcher');

function lanAddresses(port) {
  return Object.entries(os.networkInterfaces()).flatMap(([name, entries]) =>
    (entries || []).filter(a => a.family === 'IPv4' && !a.internal)
      .map(a => ({ name, url: `http://${a.address}:${port}` })));
}
function localRequest(req) {
  return ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress) &&
    /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host || '');
}
function createController({ bridge, pin = '1220', addresses = lanAddresses, software = createSoftwareLauncher() } = {}) {
  const sessions = new Set(), attempts = new Map();
  let activeHold = null;
  const reject = (message, status = 400) => { throw Object.assign(new Error(message), { status }); };
  const validId = id => typeof id === 'string' && /^[a-zA-Z0-9-]{16,64}$/.test(id);
  function expireHold() { if (activeHold && Date.now() >= activeHold.expires) activeHold = null; }
  async function release(owner) {
    if (activeHold && (!owner || activeHold.owner === owner)) {
      const id = activeHold.id; activeHold = null;
      await bridge.request({ op: 'release', id });
    }
  }
  const reply = (res, status, data) => {
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(data));
  };
  const server = http.createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    try {
      const url = new URL(req.url, 'http://localhost');
      if (url.pathname.startsWith('/host') || url.pathname === '/api/host' || url.pathname.startsWith('/api/host/')) {
        if (!localRequest(req)) return reply(res, 403, { error: 'Open PC setup at localhost on the gaming PC.' });
      }
      const files = { '/': 'index.html', '/app.js': 'app.js', '/style.css': 'style.css', '/host': 'host.html', '/host.js': 'host.js', '/app.webmanifest': 'app.webmanifest' };
      for (const asset of ['baytap-32.png', 'baytap-180.png', 'baytap-192.png', 'baytap-512.png', 'baytap-1024.png', 'baytap.ico']) files['/assets/' + asset] = 'assets/' + asset;
      if (req.method === 'GET' && Object.hasOwn(files, url.pathname)) {
        const file = files[url.pathname];
        const type = file.endsWith('.html') ? 'text/html; charset=utf-8' : file.endsWith('.js') ? 'text/javascript' : file.endsWith('.png') ? 'image/png' : file.endsWith('.ico') ? 'image/x-icon' : file.endsWith('.webmanifest') ? 'application/manifest+json' : 'text/css';
        res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' });
        return res.end(fs.readFileSync(path.join(__dirname, 'public', file)));
      }
      if (req.method === 'GET' && url.pathname === '/api/actions') return reply(res, 200, ACTIONS);
      if (req.method === 'GET' && url.pathname === '/api/host') return reply(res, 200, { pin, addresses: addresses(server.address().port), software: software.list(true) });
      if (req.method === 'GET' && url.pathname === '/host-qr') {
        const selected = addresses(server.address().port).find(a => a.url === url.searchParams.get('url'));
        if (!selected) return reply(res, 400, { error: 'Choose a listed network address.' });
        const svg = await require('qrcode').toString(selected.url, { type: 'svg', margin: 2, width: 260 });
        res.writeHead(200, { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'no-store' }); return res.end(svg);
      }
      if (req.method !== 'POST') return reply(res, 404, { error: 'Not found' });
      if (req.headers.origin && req.headers.origin !== `http://${req.headers.host}`) return reply(res, 403, { error: 'Origin rejected' });
      let body = '';
      for await (const chunk of req) { body += chunk; if (Buffer.byteLength(body) > 4096) return reply(res, 413, { error: 'Request too large' }); }
      let data;
      try { data = JSON.parse(body || '{}'); } catch { reject('Invalid JSON'); }
      if (!data || typeof data !== 'object' || Array.isArray(data)) reject('Expected an object');
      if (url.pathname === '/api/host/software') return reply(res, 200, { software: software.configure(data.paths) });
      if (url.pathname === '/api/pair') {
        const ip = req.socket.remoteAddress;
        for (const [key, value] of attempts) if (Date.now() > value.until) attempts.delete(key);
        const record = attempts.get(ip) || { count: 0, until: Date.now() + 60000 }; attempts.set(ip, record);
        if (++record.count > 10) return reply(res, 429, { error: 'Too many attempts. Wait one minute.' });
        if (data.pin !== pin) return reply(res, 401, { error: 'Incorrect pairing code' });
        if (sessions.size >= 64) reject('Too many paired devices. Restart the controller.', 429);
        const token = crypto.randomBytes(32).toString('hex'); sessions.add(token); return reply(res, 200, { token });
      }
      const owner = req.headers.authorization?.replace('Bearer ', '');
      if (!sessions.has(owner)) return reply(res, 401, { error: 'Session expired. Reconnect using your pairing PIN.' });
      expireHold();
      if (url.pathname === '/api/software') return reply(res, 200, { software: software.list() });
      if (url.pathname === '/api/launch') {
        await release();
        return reply(res, 200, await software.launch(data.program));
      }
      if (url.pathname === '/api/unpair') { sessions.delete(owner); await release(owner); return reply(res, 200, { ok: true }); }
      if (url.pathname === '/api/status' || url.pathname === '/api/ping') {
        let state = 'bridge-unavailable';
        try { state = (await bridge.request({ op: 'status' })).state; } catch { /* Server still reachable. */ }
        return reply(res, 200, { state });
      }
      if (url.pathname === '/api/hold') {
        if (!validId(data.id)) reject('Invalid hold identifier');
        if (data.phase === 'stop') {
          if (activeHold?.id === data.id && activeHold.owner === owner) await release(owner);
          return reply(res, 200, { ok: true });
        }
        if (!['start', 'renew'].includes(data.phase)) reject('Invalid hold phase');
        if (data.phase === 'start') {
          if (activeHold) reject('Another hold is active. Release it first.', 409);
          if (data.action !== 'drag' && !ACTIONS[data.action]?.hold) reject('This action cannot be held');
          activeHold = { owner, id: data.id, action: data.action, expires: Date.now() + 650 };
        } else if (!activeHold || activeHold.owner !== owner || activeHold.id !== data.id) reject('Hold expired. Release and press again.', 409);
        activeHold.expires = Date.now() + 650;
        const hold = activeHold;
        try { await bridge.request({ op: data.phase === 'start' ? 'hold' : 'renew', id: hold.id,
          keys: hold.action === 'drag' ? [] : ACTIONS[hold.action].keys, mouse: hold.action === 'drag' }); }
        catch (e) { if (activeHold?.id === hold.id) activeHold = null; throw e; }
        return reply(res, 200, { ok: true });
      }
      if (url.pathname === '/api/action') {
        if (!Object.hasOwn(ACTIONS, data.action)) reject('Unknown action');
        if (activeHold) reject('Release the held control first.', 409);
        await bridge.request({ op: 'tap', keys: ACTIONS[data.action].keys });
      } else if (url.pathname === '/api/pointer') {
        if (!['move', 'click', 'right', 'scroll'].includes(data.kind)) reject('Invalid pointer action');
        if (activeHold && (activeHold.owner !== owner || activeHold.action !== 'drag' || data.kind !== 'move')) reject('Release the held control first.', 409);
        const command = { op: 'pointer', kind: data.kind };
        if (data.kind === 'move') {
          if (![data.dx, data.dy].every(n => Number.isInteger(n) && Math.abs(n) <= 200)) reject('Invalid pointer movement');
          Object.assign(command, { dx: data.dx, dy: data.dy });
        }
        if (data.kind === 'scroll') { if (![-120, 120].includes(data.delta)) reject('Invalid scroll amount'); command.delta = data.delta; }
        await bridge.request(command);
      } else if (url.pathname === '/api/text') {
        if (activeHold) reject('Release the held control first.', 409);
        if (typeof data.text !== 'string' || !data.text.length || data.text.length > 120 || /[\x00-\x1f\x7f]/.test(data.text)) reject('Use 1–120 characters without control characters');
        await bridge.request({ op: 'text', text: data.text });
      } else return reply(res, 404, { error: 'Not found' });
      reply(res, 200, { ok: true });
    } catch (e) { reply(res, e.status || 400, { error: e.message }); }
  });
  return { server, pin, release };
}
if (require.main === module) {
  if (process.platform !== 'win32') throw new Error('Run this server on the Windows PC running GSPro.');
  const bridge = new WindowsBridge(); const controller = createController({ bridge });
  const port = Number(process.env.PORT || 8765);
  controller.server.listen(port, '0.0.0.0', () => {
    console.log(`\nBayTap — GSPro remote — pairing code: ${controller.pin}\nPC setup and QR code: http://localhost:${port}/host\n`);
    for (const a of lanAddresses(port)) console.log(`${a.name}: ${a.url}`);
    console.log('\nKeep this window open. Ctrl+C stops the controller.');
    if (process.env.GSPRO_OPEN_HOST === '1') {
      const browser = spawn('rundll32.exe', ['url.dll,FileProtocolHandler', `http://localhost:${port}/host`], { windowsHide: true, detached: true, stdio: 'ignore' });
      browser.on('error', () => console.log('Open the PC setup address above in your browser.'));
      browser.unref();
    }
  });
  controller.server.on('error', e => { console.error(e.message); bridge.close(); process.exitCode = 1; });
  const shutdown = () => { bridge.close(); controller.server.close(); controller.server.closeAllConnections(); };
  process.on('SIGINT', shutdown); process.on('SIGTERM', shutdown);
}
module.exports = { createController, lanAddresses };
