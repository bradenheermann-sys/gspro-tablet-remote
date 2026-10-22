const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const { spawn } = require('node:child_process');
const { ACTIONS } = require('./shortcuts');
const port = Number(process.env.PORT || 8765);
const pin = crypto.randomInt(100000, 1000000).toString();
const sessions = new Set();
const attempts = new Map();
let helper, pending = null, buffer = '';
function sendKey(action) {
  if (pending) return Promise.reject(new Error('Controller busy. Try again.'));
  if (!helper || helper.exitCode !== null) return Promise.reject(new Error('Windows keyboard service is unavailable.'));
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { pending = null; reject(new Error('Keyboard service timed out.')); helper.kill(); }, 4000);
    pending = { resolve, reject, timer };
    helper.stdin.write(JSON.stringify(ACTIONS[action].keys) + '\n');
  });
}
function reply(res, status, data) { res.writeHead(status, {'Content-Type':'application/json','Cache-Control':'no-store'}); res.end(JSON.stringify(data)); }
const server = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self'; script-src 'self'; frame-ancestors 'none'; base-uri 'none'");
  try {
    if (req.method === 'GET' && ['/', '/app.js', '/style.css'].includes(req.url)) {
      const file = req.url === '/' ? 'index.html' : req.url.slice(1);
      res.writeHead(200, {'Content-Type': file.endsWith('.html') ? 'text/html' : file.endsWith('.js') ? 'text/javascript' : 'text/css', 'Cache-Control':'no-store'});
      return res.end(fs.readFileSync(path.join(__dirname, 'public', file)));
    }
    if (req.method === 'GET' && req.url === '/api/actions') return reply(res, 200, ACTIONS);
    if (req.method !== 'POST') return reply(res, 404, {error:'Not found'});
    if (req.headers.origin && req.headers.origin !== `http://${req.headers.host}`) return reply(res,403,{error:'Origin rejected'});
    let body = '';
    for await (const chunk of req) { body += chunk; if (body.length > 2048) return reply(res,413,{error:'Request too large'}); }
    const data = JSON.parse(body || '{}');
    if (req.url === '/api/pair') {
      const ip = req.socket.remoteAddress;
      const record = attempts.get(ip) || { count:0, until:Date.now()+60000 };
      if (Date.now() > record.until) { record.count=0; record.until=Date.now()+60000; }
      attempts.set(ip,record);
      if (++record.count > 10) return reply(res,429,{error:'Too many attempts. Wait one minute.'});
      if (data.pin !== pin) return reply(res,401,{error:'Incorrect pairing code'});
      const token=crypto.randomBytes(32).toString('hex'); sessions.add(token);
      return reply(res,200,{token});
    }
    if (!sessions.has(req.headers.authorization?.replace('Bearer ',''))) return reply(res,401,{error:'Pair with your PC first.'});
    if (req.url === '/api/ping') return reply(res,200,{ok:true});
    if (req.url !== '/api/action' || !Object.hasOwn(ACTIONS,data.action)) return reply(res,400,{error:'Unknown action'});
    await sendKey(data.action);
    reply(res,200,{ok:true});
  } catch (e) { reply(res,400,{error:e.message}); }
});
if (require.main === module) {
  if (process.platform !== 'win32') throw new Error('Run this server on the Windows PC running GSPro.');
  helper=spawn('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-File',path.join(__dirname,'keyboard.ps1')], {windowsHide:true, stdio:['pipe','pipe','inherit']});
  helper.stdout.on('data', chunk => {
    buffer += chunk;
    let end;
    while ((end=buffer.indexOf('\n')) >= 0) {
      const line=buffer.slice(0,end).trim(); buffer=buffer.slice(end+1);
      if (line && pending) { const p=pending; pending=null; clearTimeout(p.timer); line==='OK' ? p.resolve() : p.reject(new Error(line)); }
    }
  });
  helper.on('error', e => console.error('Keyboard service:',e.message));
  server.listen(port,'0.0.0.0', () => {
    console.log(`\nGSPro Tablet Remote — pairing code: ${pin}\n`);
    for (const entries of Object.values(os.networkInterfaces())) for (const a of entries || []) if (a.family==='IPv4' && !a.internal) console.log(`Open on tablet: http://${a.address}:${port}`);
    console.log(`PC preview: http://localhost:${port}\nKeep this window open. Press Ctrl+C to stop.`);
  });
  server.on('error', e => { console.error(e.message); helper.kill(); process.exitCode=1; });
  process.on('SIGINT',()=>{helper.kill(); server.close();});
}
module.exports = { server };
