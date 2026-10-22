const { spawn } = require('node:child_process');
const path = require('node:path');
class WindowsBridge {
  constructor() {
    this.queue = []; this.current = null; this.buffer = ''; this.ready = false; this.closed = false;
    this.child = spawn('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(__dirname, 'keyboard.ps1')],
      { windowsHide: true, stdio: ['pipe', 'pipe', 'inherit'] });
    this.startupTimer = setTimeout(() => this.fail('Windows input service did not start. Restart the controller.'), 15000);
    this.child.stdout.on('data', chunk => {
      this.buffer += chunk;
      let end;
      while ((end = this.buffer.indexOf('\n')) >= 0) {
        const line = this.buffer.slice(0, end).trim(); this.buffer = this.buffer.slice(end + 1);
        if (!line) continue;
        let data;
        try { data = JSON.parse(line); } catch { this.fail('Invalid input-service response'); return; }
        if (data.ready) { clearTimeout(this.startupTimer); this.ready = true; this.pump(); continue; }
        const pending = this.current;
        if (!pending) continue;
        clearTimeout(pending.timer); this.current = null;
        if (data.ok) pending.resolve(data); else pending.reject(new Error(data.error || 'Input failed'));
        this.pump();
      }
    });
    this.child.on('error', () => this.fail('Windows input service is unavailable. Restart the controller.'));
    this.child.on('exit', () => this.fail('Windows input service stopped. Restart the controller.'));
    this.child.stdin.on('error', () => this.fail('Windows input service disconnected. Restart the controller.'));
  }
  request(command) {
    if (this.closed) return Promise.reject(new Error('Windows input service is unavailable. Restart the controller.'));
    if (this.queue.length >= 8) return Promise.reject(new Error('Controller busy. Try again.'));
    return new Promise((resolve, reject) => {
      this.queue.push({ command, resolve, reject, deadline: Date.now() + 500 }); this.pump();
    });
  }
  pump() {
    if (!this.ready || this.closed || this.current) return;
    while (this.queue.length) {
      const next = this.queue.shift();
      if (Date.now() > next.deadline) { next.reject(new Error('Command expired. Try again.')); continue; }
      this.current = next;
      next.timer = setTimeout(() => this.fail('Windows input service timed out. Restart the controller.'), 2000);
      this.child.stdin.write(JSON.stringify(next.command) + '\n'); return;
    }
  }
  fail(message) {
    if (this.closed) return;
    this.closed = true; clearTimeout(this.startupTimer);
    if (this.current) { clearTimeout(this.current.timer); this.current.reject(new Error(message)); this.current = null; }
    for (const item of this.queue.splice(0)) item.reject(new Error(message));
    // EOF triggers the bridge's finally block. Its own watchdog expires held input independently of Node.
    this.child.stdin.end();
  }
  close() { this.fail('Controller stopped'); }
}
module.exports = { WindowsBridge };
