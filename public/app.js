const $ = id => document.getElementById(id);
const storage = { get(key) { try { return localStorage.getItem(key); } catch { return null; } }, set(key, value) { try { localStorage.setItem(key, value); } catch {} }, remove(key) { try { localStorage.removeItem(key); } catch {} } };
const demo = new URLSearchParams(location.search).get('demo') === '1';
let token = demo ? 'demo' : storage.get('gspro-token');
let actions = {}, ready = false, page = 'Play', hold = null, polling = false, commandBusy = false;
const defaultFavorites = ['putter', 'aim-point', 'heat', 'grid', 'mulligan', 'score'];
let favorites;
try { favorites = JSON.parse(storage.get('gspro-favorites')) || defaultFavorites; } catch { favorites = defaultFavorites; }
const descriptions = {
 ready: ['GSPro ready', 'Commands go to the active GSPro window.'],
 'not-active': ['GSPro is not active', 'Click GSPro on your PC to enable controls.'],
 'not-running': ['GSPro is not running', 'Start GSPro on your PC, then enter a course or practice session.'],
 'bridge-unavailable': ['PC connected · Input service unavailable', 'Restart the controller on your PC.'],
 reconnecting: ['Reconnecting to your PC…', 'Check Wi-Fi and keep the PC controller running. Commands are not queued.']
};
function message(text) { $('message').textContent = text; }
function paired(value) { $('pairing').hidden = value; $('controller').hidden = !value; }
async function loadSoftware() {
 if (demo) return;
 try {
  const result = await api('software');
  for (const app of result.software) {
   const button = document.querySelector(`[data-launch="${app.id}"]`);
   button.dataset.available = String(app.available);
   button.title = app.available ? `Open ${app.label} on the gaming PC` : 'Set the program path in PC setup on the gaming PC';
  }
 } catch (e) { message(e.message); }
}
document.querySelectorAll('[data-launch]').forEach(button => {
 button.onclick = async () => {
  if (demo) { message(button.textContent + ' · Demo'); return; }
  if (button.dataset.available === 'false') { message(`Set this program’s path at localhost:${location.port || '8765'}/host on the gaming PC.`); return; }
  stopHold(); cancelPointer();
  button.disabled = true;
  try { const result = await api('launch', { program: button.dataset.launch }); message(result.label + ' launch requested. Check the PC screen.'); }
  catch (e) { message(e.message); }
  finally { button.disabled = false; }
 };
});
function status(state) {
 ready = state === 'ready';
 const labels = descriptions[state] || descriptions['bridge-unavailable'];
 $('connection').textContent = demo ? 'Demo · No commands reach your PC' : labels[0];
 $('readiness').textContent = demo ? 'Explore controls and layouts without running GSPro.' : labels[1];
 document.querySelectorAll('[data-input]').forEach(b => { b.disabled = !ready; });
 if (!ready) { stopHold(); cancelPointer(); }
}
async function api(route, data = {}, options = {}) {
 if (demo) return route === 'status' ? { state: 'ready' } : { ok: true };
 const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 2000);
 try {
  const response = await fetch('/api/' + route, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify(data), signal: controller.signal, keepalive: !!options.keepalive });
  const result = await response.json();
  if (response.status === 401 && route !== 'pair') {
   token = null; storage.remove('gspro-token'); paired(false); ready = false; stopHold();
  }
  if (!response.ok) throw Object.assign(new Error(result.error), { response: true });
  return result;
 } catch (e) {
  if (!e.response && route !== 'pair') status('reconnecting');
  throw e;
 } finally { clearTimeout(timer); }
}
async function command(route, data, label) {
 if (!ready || commandBusy) return;
 commandBusy = true;
 try { await api(route, data); message(label + (demo ? ' · Demo' : ' sent')); navigator.vibrate?.(15); }
 catch (e) { message(e.message); await poll(); }
 finally { commandBusy = false; }
}
function newId() { return Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2, '0')).join(''); }
async function beginHold(action, button) {
 if (!ready || commandBusy || hold) return;
 const h = { id: newId(), action, button, timer: null, stopped: false }; hold = h; button.classList.add('pressed');
 h.started = api('hold', { phase: 'start', id: h.id, action });
 try {
  await h.started;
  if (h.stopped) return;
  const renew = async () => {
   if (h.stopped) return;
   try { await api('hold', { phase: 'renew', id: h.id }); if (!h.stopped) h.timer = setTimeout(renew, 180); }
   catch (e) { message(e.message); stopHold(); poll(); }
  };
  h.timer = setTimeout(renew, 180); message(actions[action]?.label || 'Drag');
 } catch (e) { message(e.message); stopHold(); poll(); }
}
function stopHold() {
 const h = hold; if (!h) return;
 hold = null; h.stopped = true; clearTimeout(h.timer); h.button.classList.remove('pressed');
 // Await start so an early finger release cannot be overtaken by a late start response.
 h.started.then(() => api('hold', { phase: 'stop', id: h.id }, { keepalive: true })).catch(() => {});
}
function holdButton(button, action) {
 button.addEventListener('pointerdown', e => {
  if (e.button !== 0 || !ready) return;
  e.preventDefault(); button.setPointerCapture(e.pointerId); beginHold(action, button);
 });
 for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(event, stopHold);
 button.addEventListener('contextmenu', e => e.preventDefault());
 button.addEventListener('click', e => { if (e.detail === 0 && action !== 'drag') command('action', { action }, actions[action].label); });
}
function button(id) {
 const a = actions[id], b = document.createElement('button'); b.textContent = a.label; b.dataset.action = id; b.dataset.input = ''; b.disabled = !ready;
 if (a.hold) holdButton(b, id);
 else b.addEventListener('click', () => {
  if (id === 'mulligan' && !confirm('Take a mulligan for the last shot?')) return;
  command('action', { action: id }, a.label);
 });
 return b;
}
function group(title, ids) {
 const section = document.createElement('section'); section.className = 'group';
 const h = document.createElement('h3'); h.textContent = title;
 const controls = document.createElement('div'); controls.className = 'buttons';
 ids.forEach(id => { if (actions[id]) controls.append(button(id)); });
 section.style.setProperty('--rows', Math.max(1, Math.ceil(controls.childElementCount / 3)));
 section.append(h, controls); $('groups').append(section);
}
function renderPage() {
 stopHold(); cancelPointer(); $('groups').replaceChildren();
 $('golf-layout').hidden = page === 'Trackpad'; $('trackpad-page').hidden = page !== 'Trackpad';
 $('favorite-settings').hidden = page !== 'Favorites';
 $('favorite-tools').hidden = page !== 'Favorites';
 $('download-icon').hidden = page !== 'Favorites';
 document.querySelectorAll('[data-page]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.page === page)));
 $('page-note').textContent = page === 'Practice' ? 'On-course practice only. Selecting this page does not change GSPro’s mode.' : page === 'Favorites' ? 'Your most-used controls, in your order.' : '';
 if (page === 'Play') {
  group('Club & tee', ['club-up', 'club-down', 'putter', 'tee-left', 'tee-right', 'hand']);
  group('Read the shot', ['aim-point', 'heat', 'grid', 'shot', 'flyover', 'clip']);
  group('Round', ['score', 'fast', 'mulligan']);
 } else if (page === 'Practice') {
  group('On-course practice', ['go-ball', 'previous-hole', 'next-hole']);
  group('Work on your shot', ['club-up', 'club-down', 'putter', 'aim-point', 'range', 'tracer', 'camera-ball', 'fast']);
 } else if (page === 'More') {
  group('Green & camera', ['pin', 'dots', 'range', 'camera-ball', 'tracer', 'clip']);
  group('Map & display', ['map', 'ui', 'shortcuts']);
 } else if (page === 'Favorites') group('Favorites', favorites);
}
function saveFavorites() { storage.set('gspro-favorites', JSON.stringify(favorites)); renderPage(); renderSettings(); }
function renderSettings() {
 $('favorite-choices').replaceChildren();
 const ids = [...favorites, ...Object.keys(actions).filter(id => !favorites.includes(id) && actions[id].group !== 'Aim' && actions[id].group !== 'Keyboard')];
 ids.forEach(id => {
  const row = document.createElement('div'); row.className = 'favorite-choice';
  const label = document.createElement('label'), input = document.createElement('input'); input.type = 'checkbox'; input.checked = favorites.includes(id);
  input.onchange = () => { favorites = input.checked ? [...favorites, id] : favorites.filter(x => x !== id); saveFavorites(); };
  label.append(input, document.createTextNode(actions[id].label)); row.append(label);
  if (input.checked) for (const [symbol, offset] of [['↑', -1], ['↓', 1]]) {
   const b = document.createElement('button'); b.className = 'quiet'; b.textContent = symbol; b.setAttribute('aria-label', `Move ${actions[id].label} ${offset < 0 ? 'up' : 'down'}`);
   const i = favorites.indexOf(id); b.disabled = i + offset < 0 || i + offset >= favorites.length;
   b.onclick = () => { [favorites[i], favorites[i + offset]] = [favorites[i + offset], favorites[i]]; saveFavorites(); }; row.append(b);
  }
  $('favorite-choices').append(row);
 });
}
document.querySelectorAll('[data-page]').forEach(b => b.onclick = () => { page = b.dataset.page; renderPage(); });
$('pair-form').addEventListener('submit', async e => {
 e.preventDefault(); $('pair-button').disabled = true;
 try { const result = await api('pair', { pin: $('code').value }); token = result.token; storage.set('gspro-token', token); $('code').value = ''; paired(true); message('Paired with your PC.'); await poll(); await loadSoftware(); }
 catch (e) { message(e.message); } finally { $('pair-button').disabled = false; }
});
$('disconnect').onclick = async () => {
 stopHold(); const oldToken = token;
 try { if (oldToken) await api('unpair'); } catch { /* Local unpair still works offline. */ }
 token = null; storage.remove('gspro-token'); ready = false; paired(false); message('Tablet unpaired.');
 if (demo) location.href = '/';
};
$('try-demo').onclick = () => { location.href = '/?demo=1'; };
$('fullscreen').onclick = async () => {
 try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); }
 catch { message('Full screen is unavailable. Try your browser’s Add to Home Screen option.'); }
};
for (const event of ['pagehide', 'blur']) window.addEventListener(event, () => { stopHold(); cancelPointer(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { stopHold(); cancelPointer(); } else poll(); });

// Coalesce movement while one request is in flight. Never replay a backlog after reconnection.
let pointer = null, dx = 0, dy = 0, moving = false;
function cancelPointer() { pointer = null; dx = dy = 0; }
async function move() {
 if (moving || !ready || (!dx && !dy)) return;
 moving = true; const x = Math.max(-200, Math.min(200, Math.round(dx))), y = Math.max(-200, Math.min(200, Math.round(dy))); dx = dy = 0;
 try { await api('pointer', { kind: 'move', dx: x, dy: y }); }
 catch (e) { dx = dy = 0; pointer = null; stopHold(); message(e.message); poll(); }
 finally { moving = false; }
 if (pointer && ready && (dx || dy)) move(); else dx = dy = 0;
}
$('trackpad').addEventListener('pointerdown', e => {
 if (!ready || pointer) return; e.preventDefault(); $('trackpad').setPointerCapture(e.pointerId);
 pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, distance: 0, start: Date.now() };
});
$('trackpad').addEventListener('pointermove', e => {
 if (!pointer || e.pointerId !== pointer.id) return;
 const x = e.clientX - pointer.x, y = e.clientY - pointer.y; pointer.distance += Math.abs(x) + Math.abs(y);
 pointer.x = e.clientX; pointer.y = e.clientY; dx += x; dy += y; move();
});
$('trackpad').addEventListener('pointerup', e => {
 if (!pointer || e.pointerId !== pointer.id) return;
 const click = pointer.distance < 8 && Date.now() - pointer.start < 350; pointer = null; dx = dy = 0;
 if (click && !hold) command('pointer', { kind: 'click' }, 'Click');
});
$('trackpad').addEventListener('pointercancel', () => { pointer = null; dx = dy = 0; stopHold(); });
$('trackpad').addEventListener('lostpointercapture', cancelPointer);
$('trackpad').addEventListener('contextmenu', e => e.preventDefault());
document.querySelectorAll('[data-pointer]').forEach(b => b.onclick = () => command('pointer', { kind: b.dataset.pointer }, b.textContent));
document.querySelectorAll('[data-scroll]').forEach(b => b.onclick = () => command('pointer', { kind: 'scroll', delta: Number(b.dataset.scroll) }, b.textContent));
holdButton($('drag'), 'drag');
$('text-form').onsubmit = async e => { e.preventDefault(); const text = $('text-entry').value; if (!text.trim()) return; await command('text', { text }, 'Text'); };
$('export').onclick = () => {
 const url = URL.createObjectURL(new Blob([JSON.stringify({ version: 1, favorites }, null, 2)], { type: 'application/json' }));
 const a = document.createElement('a'); a.href = url; a.download = 'gspro-layout.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
};
$('import-button').onclick = () => $('import').click();
$('import').onchange = async e => {
 try {
  const file = e.target.files[0]; if (!file) return; if (file.size > 16384) throw new Error('Layout file is too large.');
  const layout = JSON.parse(await file.text());
  if (layout.version !== 1 || !Array.isArray(layout.favorites) || layout.favorites.length > Object.keys(actions).length || !layout.favorites.every(id => typeof id === 'string' && Object.hasOwn(actions, id) && !['Aim', 'Keyboard'].includes(actions[id].group))) throw new Error('Invalid layout file.');
  favorites = [...new Set(layout.favorites)]; saveFavorites(); message('Layout imported.');
 } catch (e) { message(e.message); } finally { e.target.value = ''; }
};
$('reset-layout').onclick = () => { favorites = [...defaultFavorites]; saveFavorites(); message('Favorites reset.'); };
async function poll() {
 if (!token || polling || document.hidden) return;
 polling = true;
 try { const result = await api('status'); status(result.state); }
 catch (e) { if (token) status('reconnecting'); message(e.message); }
 finally { polling = false; }
}
async function init() {
 try {
  const response = await fetch('/api/actions'); if (!response.ok) throw new Error(); actions = await response.json();
  favorites = Array.isArray(favorites) ? [...new Set(favorites.filter(id => Object.hasOwn(actions, id) && !['Aim', 'Keyboard'].includes(actions[id].group)))] : [...defaultFavorites];
  Object.keys(actions).filter(id => actions[id].group === 'Aim').forEach(id => $('aim').append(button(id)));
  ['enter', 'backspace'].forEach(id => $('keyboard-buttons').append(button(id)));
  renderPage(); renderSettings(); paired(!!token); await poll(); if (token) await loadSoftware(); setInterval(poll, 1500);
 } catch { message('Cannot load the controls. Check your PC connection and refresh.'); }
}
init();
