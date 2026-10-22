const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { WindowsBridge } = require('./bridge');
test('Windows bridge reports state and refuses inputs outside GSPro', { skip: process.platform !== 'win32' }, async t => {
 const bridge = new WindowsBridge();
 t.after(async () => { const exited = bridge.child.exitCode !== null ? Promise.resolve() : once(bridge.child, 'exit'); bridge.close(); await exited; });
 // Wait for compilation; no input is queued during bridge startup.
 for (let i = 0; i < 150 && !bridge.ready && !bridge.closed; i++) await new Promise(r => setTimeout(r, 100));
 assert.equal(bridge.ready, true);
 const result = await bridge.request({ op: 'status' });
 assert.ok(['ready', 'not-active', 'not-running'].includes(result.state));
 if (result.state === 'ready') return t.skip('GSPro is active; never inject input during this test.');
 for (const command of [{ op: 'tap', keys: [32] }, { op: 'hold', id: 'test', keys: [32], mouse: false }, { op: 'text', text: 'test' }, { op: 'pointer', kind: 'click' }]) await assert.rejects(bridge.request(command), /foreground/);
 assert.equal((await bridge.request({ op: 'status' })).ok, true);
});
