const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createSoftwareLauncher } = require('./software-launcher');

test('software paths persist locally, validate files, and launch only configured IDs', async t => {
 const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'baytap-launcher-'));
 t.after(() => {
  assert.equal(path.dirname(path.resolve(folder)), path.resolve(os.tmpdir()));
  assert.ok(path.basename(folder).startsWith('baytap-launcher-'));
  fs.rmSync(folder, { recursive: true, force: true });
 });
 const shortcut = path.join(folder, "Uneekor's Connector.lnk"); fs.writeFileSync(shortcut, 'test');
 const configFile = path.join(folder, 'software-paths.json'), launches = [];
 const launcher = createSoftwareLauncher({ configFile, start: async file => launches.push(file) });
 assert.throws(() => launcher.configure({ constructor: shortcut }), /listed programs/);
 for (const file of ['cmd.exe', 'https://example.com/app.exe', '\\\\server\\share\\app.exe', path.join(folder, 'missing.exe'), folder]) assert.throws(() => launcher.configure({ connector: file }), /existing local/);
 launcher.configure({ connector: shortcut });
 assert.equal(launcher.list().find(app => app.id === 'connector').available, true);
 assert.equal(launcher.list().find(app => app.id === 'connector').path, undefined);
 assert.equal(createSoftwareLauncher({ configFile }).list(true).find(app => app.id === 'connector').path, shortcut);
 await assert.rejects(launcher.launch('__proto__'), /Unknown program/);
 await launcher.launch('connector'); assert.deepEqual(launches, [shortcut]);
 await assert.rejects(launcher.launch('connector'), /just launched/);
 fs.unlinkSync(shortcut);
 assert.equal(launcher.list().find(app => app.id === 'connector').available, false);
 await assert.rejects(launcher.launch('connector'), /PC setup/);
});
