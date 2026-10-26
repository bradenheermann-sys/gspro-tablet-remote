// Run after npm ci and npx playwright install chromium. Input uses an in-memory fake bridge.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const { createController } = require('../server');

async function main() {
 const commands = [];
 const launches = [];
 const software = {
  list: includePaths => ['uneekor', 'connector', 'view', 'gspro'].map(id => ({ id, label: id, available: true, ...(includePaths ? { path: '' } : {}) })),
  async launch(id) { launches.push(id); return { ok: true, label: id }; },
  configure() { return this.list(true); }
 };
 let state = 'ready';
 const { server } = createController({ software, bridge: { async request(command) { commands.push(command); return { ok: true, state }; } } });
 await new Promise(r => server.listen(0, '127.0.0.1', r));
 const base = `http://127.0.0.1:${server.address().port}`;
 let browser;
 try {
  browser = await chromium.launch({ headless: true, ...(process.env.BROWSER_CHANNEL ? { channel: process.env.BROWSER_CHANNEL } : {}) });
  const page = await browser.newPage({ viewport: { width: 1024, height: 900 } });
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto(base);
  await page.getByLabel('Pairing code').fill('1220');
  await page.getByRole('button', { name: 'Connect tablet' }).click();
  await page.getByText('GSPro ready', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Heatmap', exact: true }).click();
  await page.getByRole('status').filter({ hasText: 'Heatmap sent' }).waitFor();
  assert.ok(commands.some(c => c.op === 'tap' && c.keys[0] === 89));
  const fast = page.getByRole('button', { name: 'Fast forward', exact: true });
  await fast.hover(); await page.mouse.down(); await page.waitForTimeout(450); await page.mouse.up();
  await page.waitForTimeout(150);
  assert.ok(commands.some(c => c.op === 'hold' && c.keys[0] === 32));
  assert.ok(commands.some(c => c.op === 'renew')); assert.ok(commands.some(c => c.op === 'release'));
  // Finger release before a slow start response must still send a release, never a renewal.
  const beforeEarly = commands.length;
  await page.route('**/api/hold', async route => { const response = await route.fetch(); if (route.request().postDataJSON().phase === 'start') await new Promise(r => setTimeout(r, 250)); await route.fulfill({ response }); });
  await fast.hover(); await page.mouse.down(); await page.waitForTimeout(40); await page.mouse.up(); await page.waitForTimeout(400);
  await page.unroute('**/api/hold');
  assert.deepEqual(commands.slice(beforeEarly).filter(c => ['hold', 'renew', 'release'].includes(c.op)).map(c => c.op), ['hold', 'release']);
  state = 'not-active'; await page.getByText('GSPro is not active', { exact: true }).waitFor();
  assert.equal(await fast.isDisabled(), true);
  await page.getByRole('button', { name: 'Launch GSPro', exact: true }).click();
  await page.getByText('gspro launch requested. Check the PC screen.', { exact: true }).waitFor();
  assert.deepEqual(launches, ['gspro'], 'Launch buttons must work while game input is disabled');
  state = 'ready'; await page.getByText('GSPro ready', { exact: true }).waitFor();
  await page.route('**/api/status', route => route.abort());
  await page.getByText('Reconnecting to your PC…', { exact: true }).waitFor();
  assert.equal(await fast.isDisabled(), true);
  await page.unroute('**/api/status');
  await page.getByText('GSPro ready', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Practice', exact: true }).click();
  await page.getByRole('button', { name: 'Next hole', exact: true }).click();
  assert.ok(commands.some(c => c.op === 'tap' && c.keys[0] === 48));
  await page.getByRole('button', { name: 'Favorites', exact: true }).click();
  await page.locator('#favorite-settings summary').click();
  await page.getByLabel('Move Putter down', { exact: true }).click();
  assert.equal(await page.locator('#groups button').first().textContent(), 'Aim point');
  await page.locator('#import').setInputFiles({ name: 'layout.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ version: 1, favorites: ['score', 'putter'] })) });
  await page.getByText('Layout imported.', { exact: true }).waitFor();
  assert.equal(await page.locator('#groups button').first().textContent(), 'Scorecard');
  await page.getByRole('button', { name: 'Trackpad', exact: true }).click();
  const pad = page.locator('#trackpad'), rect = await pad.boundingBox();
  await page.mouse.move(rect.x + 60, rect.y + 60); await page.mouse.down(); await page.mouse.move(rect.x + 120, rect.y + 90, { steps: 3 }); await page.mouse.up();
  await page.getByRole('button', { name: 'Right click', exact: true }).click();
  await page.getByLabel('Type into the selected GSPro text field').fill('Player One');
  await page.getByRole('button', { name: 'Send text', exact: true }).click();
  await page.getByText('Text sent', { exact: true }).waitFor();
  assert.ok(commands.some(c => c.op === 'pointer' && c.kind === 'move'));
  assert.ok(commands.some(c => c.op === 'text' && c.text === 'Player One'));
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await page.waitForTimeout(200);
  fs.mkdirSync(path.join(__dirname, '../output/screenshots'), { recursive: true });
  await page.screenshot({ path: path.join(__dirname, '../output/screenshots/play-tablet.png'), fullPage: true });
  await page.locator('#favorite-settings').evaluate(el => { el.open = false; });
  for (const width of [320, 390, 768, 1024]) {
   await page.setViewportSize({ width, height: 900 });
   for (const name of ['Play', 'Practice', 'More', 'Favorites', 'Trackpad']) {
    await page.getByRole('button', { name, exact: true }).click();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, `${name} overflows at ${width}px`);
   }
  }
  // A normal controller page must fit without hiding any overflowing content.
  for (const [width, height] of [[320, 900], [390, 844], [600, 960], [768, 1024], [1024, 768], [1280, 720], [1024, 600]]) {
   await page.setViewportSize({ width, height });
   for (const name of ['Play', 'Practice', 'More', 'Favorites', 'Trackpad']) {
    await page.getByRole('button', { name, exact: true }).click();
    assert.equal(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight), true, `${name} needs vertical scrolling at ${width}×${height}`);
    const footer = await page.locator('footer').boundingBox();
    assert.ok(Math.abs(footer.y + footer.height - height) <= 1, `${name} does not fill the window at ${width}×${height}`);
    for (const control of await page.locator('#controller button:visible').all()) {
     const bounds = await control.boundingBox();
     assert.ok(bounds.y >= 0 && bounds.y + bounds.height <= height, `${name} has an off-screen control at ${width}×${height}`);
     assert.ok(bounds.height >= 44, `${name} has a small touch target at ${width}×${height}`);
    }
   }
  }
  // Resizing the same page should give the extra space to its controls.
  for (const name of ['Play', 'Trackpad']) {
   await page.getByRole('button', { name, exact: true }).click();
   const target = page.locator(name === 'Play' ? '#groups button' : '#trackpad').first();
   await page.setViewportSize({ width: 1024, height: 768 });
   const shorter = await target.boundingBox();
   await page.setViewportSize({ width: 1024, height: 1024 });
   const taller = await target.boundingBox();
   assert.ok(taller.height > shorter.height + 20, `${name} does not grow when the window gets taller`);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(__dirname, '../output/screenshots/trackpad-phone.png'), fullPage: true });
  await page.goto(base + '/host'); await page.locator('#host-code').filter({ hasText: '1220' }).waitFor();
  assert.equal(await page.locator('#software-paths input').count(), 4);
  await page.getByRole('button', { name: 'Save launch buttons', exact: true }).click();
  await page.getByText('Launch buttons saved. Refresh BayTap on the tablet.', { exact: true }).waitFor();
  await page.locator('#qr').evaluate(img => img.decode());
  await page.goto(base + '/?demo=1'); await page.getByText('Demo · No commands reach your PC', { exact: true }).waitFor();
  const count = commands.length;
  await page.getByRole('button', { name: 'Launch GSPro', exact: true }).click();
  await page.getByText('Launch GSPro · Demo', { exact: true }).waitFor();
  assert.deepEqual(launches, ['gspro'], 'Demo must not launch PC programs');
  await page.getByRole('button', { name: 'Heatmap', exact: true }).click();
  await page.getByText('Heatmap · Demo', { exact: true }).waitFor();
  assert.equal(commands.length, count, 'Demo must not inject commands');
  assert.deepEqual(errors, []);
  console.log('Browser checks passed: pairing, holds, readiness, favorites import, pointer/text, QR, demo, horizontal overflow, and seven screen sizes without vertical scrolling.');
 } finally {
  if (browser) await browser.close();
  await new Promise(r => { server.close(r); server.closeAllConnections(); });
 }
}
main().catch(e => { console.error(e); process.exitCode = 1; });
