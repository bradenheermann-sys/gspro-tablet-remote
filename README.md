# GSPro Tablet Remote

A local Wi-Fi controller for GSPro on Windows. Works in Safari on an iPad or Chrome on an Android tablet. Node.js 22 or newer is required on the PC. No npm packages or tablet installation are required.

**Status: initial prototype.** Server tests pass and the Windows input bridge has been checked for compilation and foreground-window protection. End-to-end control with GSPro and a physical tablet still needs validation.

## Project documentation

- [Move to the gaming PC](docs/MIGRATION.md)
- [Architecture and controls](docs/ARCHITECTURE.md)
- [Roadmap and live testing checklist](docs/ROADMAP.md)
- [Controller research and recommended improvements](docs/INTERFACE-RESEARCH.md)
- [Change history](CHANGELOG.md)

## Start playing

1. On the GSPro PC, double-click `start.cmd` (or run `npm start` in this folder).
2. If Windows Firewall prompts, allow Node.js on **Private networks**. The PC network profile must be Private. Do not enable router port forwarding.
3. On the tablet, connect to the same Wi-Fi and open the `http://…:8765` address printed by the server.
4. Enter the six-digit pairing code printed on the PC.
5. Bring GSPro to the foreground on the PC and enter a course or practice session. Tap the tablet buttons to control it.

Hold aim arrows or Fast forward for repeated input. Mulligan asks for confirmation and requires mulligans to be enabled in your round. Buttons send commands; they do not display GSPro's current state. Use the tablet browser's Add to Home Screen feature for a convenient shortcut.

Keep the server window open. Ctrl+C stops it. Pairing codes and sessions reset whenever the server restarts. If several addresses appear, use the PC's Wi-Fi or Ethernet address accessible from your tablet. Guest Wi-Fi/client isolation may prevent devices from communicating. If the page does not load, check the firewall and network settings. Use `PORT=...` through your shell environment to change the default port.

The controller checks that the foreground process is named `GSPro` before injecting keys with Windows SendInput. If GSPro runs as administrator, the controller needs matching privileges. It never automatically switches windows. This must run on the interactive Windows desktop where GSPro is running.

Pairing is intended for a trusted home network. Local HTTP traffic is not encrypted. Do not expose this service to the internet. The app has no cloud dependency or telemetry.

## Development

Run `node --test` (or `npm test`) to check HTTP pairing and command validation. Run `node server.js` (or `npm start`) to start the controller. No dependency installation is needed. `shortcuts.js` defines the allowed buttons and Windows virtual key codes. `keyboard.ps1` is the persistent Windows input bridge. The browser only sends allowlisted action identifiers.

Shortcut reference: [GSPro Knowledge Base](https://gspro.gitbook.io/gspro-knowledge-base/in-game-information/keyboard-shortcuts). Press Tab in GSPro to compare shortcuts with your installed version. Unofficial project; not affiliated with GSPro.
