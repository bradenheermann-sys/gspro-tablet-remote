const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

const SOFTWARE = {
 gspro: { label: 'GSPro', names: /^(GSPLauncher\.exe|GSPro.*\.lnk)$/i },
 uneekor: { label: 'Uneekor Launcher', names: /^(Uneekor[ -]?Launcher\.exe|Uneekor[ -]?Launcher.*\.lnk)$/i },
 connector: { label: 'Third-party Connector', names: /^(Third[ -]?Party[ -]?Connector.*\.(exe|lnk)|Uneekor.*Connector.*\.lnk)$/i },
 view: { label: 'Uneekor VIEW', names: /^(VIEW\.exe|(?:Uneekor[ -]?)?VIEW.*\.lnk)$/i }
};

function createSoftwareLauncher({ configFile = path.join(__dirname, 'software-paths.json'), start = startWindowsSoftware } = {}) {
 let configured = {};
 if (fs.existsSync(configFile)) configured = JSON.parse(fs.readFileSync(configFile, 'utf8'));
 const detected = {};
 const roots = [
  path.join(process.env.ProgramData || 'C:\\ProgramData', 'Microsoft/Windows/Start Menu/Programs'),
  path.join(process.env.APPDATA || '', 'Microsoft/Windows/Start Menu/Programs'),
  path.join(process.env.USERPROFILE || '', 'Desktop'),
  path.join(process.env.PUBLIC || 'C:\\Users\\Public', 'Desktop'),
  'C:\\GSPro', 'C:\\Uneekor',
  path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Uneekor'),
  path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Uneekor Launcher'),
  path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Uneekor'),
  path.join(process.env.LOCALAPPDATA || '', 'Programs/Uneekor Launcher'),
  path.join(process.env.LOCALAPPDATA || '', 'Programs/UneekorLauncher')
 ];
 function scan(folder, depth) {
  let entries;
  try { entries = fs.readdirSync(folder, { withFileTypes: true }); } catch { return; }
  for (const entry of entries) {
   const file = path.join(folder, entry.name);
   if (entry.isFile()) for (const [id, app] of Object.entries(SOFTWARE)) {
    if (!detected[id] && app.names.test(entry.name)) detected[id] = file;
   }
   if (entry.isDirectory() && depth > 0) scan(file, depth - 1);
  }
 }
 // Desktop shortcuts are enough; avoid traversing personal desktop folders.
 roots.forEach((root, i) => scan(root, i === 2 || i === 3 ? 0 : 4));
 function fileFor(id) { return configured[id] || detected[id] || ''; }
 function validFile(file) {
  return typeof file === 'string' && /^[A-Za-z]:[\\/]/.test(file) && /\.(exe|lnk)$/i.test(file) && fs.existsSync(file) && fs.statSync(file).isFile();
 }
 const recent = new Map();
 return {
  list(includePaths = false) {
   return Object.entries(SOFTWARE).map(([id, app]) => ({ id, label: app.label, available: validFile(fileFor(id)), ...(includePaths ? { path: fileFor(id) } : {}) }));
  },
  configure(paths) {
   if (!paths || typeof paths !== 'object' || Array.isArray(paths) || Object.keys(paths).some(id => !Object.hasOwn(SOFTWARE, id))) throw new Error('Choose one of the listed programs.');
   const next = {};
   for (const id of Object.keys(SOFTWARE)) {
    const file = paths[id] ?? configured[id] ?? '';
    if (file !== '' && !validFile(file)) throw new Error(`${SOFTWARE[id].label}: enter an existing local .exe or .lnk file.`);
    if (file) next[id] = file;
   }
   fs.writeFileSync(configFile + '.tmp', JSON.stringify(next, null, 2) + '\n');
   fs.renameSync(configFile + '.tmp', configFile);
   configured = next;
   return this.list(true);
  },
  async launch(id) {
   if (!Object.hasOwn(SOFTWARE, id)) throw new Error('Unknown program.');
   const file = fileFor(id);
   if (!validFile(file)) throw new Error(`Set up ${SOFTWARE[id].label} on the PC setup page first.`);
   if (Date.now() - (recent.get(id) || 0) < 15000) throw new Error(`${SOFTWARE[id].label} was just launched. Give it a moment to open.`);
   recent.set(id, Date.now());
   try { await start(file); } catch (error) { recent.delete(id); throw error; }
   return { ok: true, label: SOFTWARE[id].label };
  }
 };
}

function startWindowsSoftware(file) {
 if (process.platform !== 'win32') return Promise.reject(new Error('Software launch requires the Windows gaming PC.'));
 const quote = value => "'" + value.replace(/'/g, "''") + "'";
 // Encoded literal arguments avoid passing browser input to a shell command.
 const script = `$ErrorActionPreference='Stop'; try { Start-Process -FilePath ${quote(file)}${/\.exe$/i.test(file) ? ' -WorkingDirectory ' + quote(path.dirname(file)) : ''} -ErrorAction Stop | Out-Null } catch { exit 1 }`;
 return new Promise((resolve, reject) => {
  const child = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(script, 'utf16le').toString('base64')], { windowsHide: true, stdio: 'ignore' });
  const timer = setTimeout(() => { child.kill(); reject(new Error('Software launch timed out. Check the gaming PC.')); }, 10000);
  child.once('error', () => { clearTimeout(timer); reject(new Error('Could not start the program. Check its path on PC setup.')); });
  child.once('exit', code => { clearTimeout(timer); code === 0 ? resolve() : reject(new Error('Windows could not start the program. Check its shortcut on the PC.')); });
 });
}

module.exports = { createSoftwareLauncher };
