// Smoke-test an extracted portable app using only its own runtime and dependencies.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
async function main() {
 const folder = path.resolve(process.argv[2]);
 const runtime = path.join(folder, 'runtime/node.exe');
 assert.ok(fs.existsSync(runtime)); assert.ok(fs.existsSync(path.join(folder, 'runtime/NODE-LICENSE.txt')));
 const port = 18765;
 const child = spawn(runtime, ['server.js'], { cwd: folder, windowsHide: true,
  env: { ...process.env, PORT: String(port), GSPRO_OPEN_HOST: '', PATH: `${process.env.SystemRoot}\\System32;${process.env.SystemRoot}\\System32\\WindowsPowerShell\\v1.0` }, stdio: ['ignore', 'pipe', 'pipe'] });
 let output = ''; child.stdout.on('data', chunk => { output += chunk; }); child.stderr.on('data', chunk => { output += chunk; });
 try {
  for (let i = 0; i < 100 && !output.includes('Keep this window open.'); i++) {
   if (child.exitCode !== null) throw new Error(output);
   await new Promise(r => setTimeout(r, 100));
  }
  assert.match(output, /Keep this window open/);
  const base = `http://localhost:${port}`;
  const host = await (await fetch(base + '/api/host')).json(); assert.match(host.pin, /^\d{6}$/);
  if (host.addresses.length) {
   const qr = await fetch(base + '/host-qr?url=' + encodeURIComponent(host.addresses[0].url)); assert.equal(qr.status, 200); assert.match(await qr.text(), /<svg/);
  }
  const paired = await (await fetch(base + '/api/pair', { method: 'POST', body: JSON.stringify({ pin: host.pin }) })).json();
  let status;
  for (let i = 0; i < 20; i++) {
   status = await (await fetch(base + '/api/status', { method: 'POST', headers: { Authorization: 'Bearer ' + paired.token }, body: '{}' })).json();
   if (status.state !== 'bridge-unavailable') break;
   await new Promise(r => setTimeout(r, 200));
  }
  assert.ok(['ready', 'not-active', 'not-running'].includes(status.state), JSON.stringify(status));
  console.log('Portable bundle passed: bundled runtime, QR dependency, pairing, and Windows bridge status. No keyboard input sent.');
 } finally { child.kill(); }
}
main().catch(e => { console.error(e); process.exitCode = 1; });
