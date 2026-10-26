# BayTap

**Your bay. One tap away.**

<img src="public/assets/baytap-192.png" alt="BayTap app icon" width="96" height="96">

A local Wi-Fi controller for GSPro on Windows. Open it in your tablet's browser to aim, change clubs, navigate menus, and type player names without walking back to the PC.

**Version 0.2.1 — preview.** Automated server/browser tests and Windows foreground-protection checks pass. Live testing with GSPro and a physical tablet is still required.

## Install on the gaming PC

1. Sign into GitHub and open this repository's [Releases](https://github.com/bradenheermann-sys/gspro-tablet-remote/releases).
2. Download the **Windows x64 ZIP asset** (not GitHub's automatic source-code ZIP), then extract it to a permanent folder.
3. Double-click `start.cmd`. The portable download includes Node.js and dependencies; no separate Node installation is needed.
4. Allow private-network access if Windows Firewall prompts. The PC setup page opens at `http://localhost:8765/host`.
5. Choose the PC's Wi-Fi/Ethernet address, scan its QR code on the tablet, and enter the default PIN **1220**.
6. Bring GSPro to the foreground and enter a course or practice session. Keep the controller terminal open during play.

The release is an unsigned portable app, not an installer. It does not install itself, start automatically, or add a tray icon. Controls run locally without an account or cloud connection. Ctrl+C in the terminal stops the server.

Optional: double-click `Create BayTap Shortcut.cmd` to add a Windows desktop shortcut with the BayTap icon. On your tablet, supporting browsers use the BayTap name and icon when adding a home-screen shortcut. An existing shortcut may need to be re-added to refresh its cached icon.

## Controller pages

The top row opens **Uneekor Launcher**, **Third-party Connector**, **Uneekor VIEW**, and **GSPro** on the gaming PC, even when GSPro is not running or active. BayTap must already be running and the tablet must be paired. These buttons request a Windows launch; they do not verify that the EYE XO has connected or change Uneekor licenses.

BayTap detects common program locations and Start Menu/desktop shortcuts. To set or change paths, open `http://localhost:8765/host` on the gaming PC, then use **Launch your simulator software**. Select an existing local `.exe` or `.lnk` path (Windows **Copy as path** works), save, and refresh the tablet. For the connector, use Uneekor’s generated Third-party Connector shortcut after launching GSPro once from Uneekor Launcher. Use VIEW as an alternative when you want its analysis interface; you do not need to open every program separately. Configure GSPro auto-launch in Uneekor Launcher if you want its connector shortcut to start both.

Machine-specific paths are stored in `software-paths.json`, excluded from Git and portable builds. Only the local PC setup page can change them; paired tablets can request only the four known program IDs. BayTap does not install software or bypass any license checks. Repeated launch requests for the same program are blocked for 15 seconds.

- **Play:** aiming, clubs, tee placement, green views, scorecard, fast forward, and confirmed mulligan.
- **Practice:** on-course-practice navigation and shot setup. Selecting this page does not change GSPro's mode.
- **More:** camera, grid details, map, and display shortcuts.
- **Trackpad:** movement, tap/click, right-click, scrolling, held drag, and deliberate text entry. Watch the PC screen; the tablet does not stream it.
- **Favorites:** select and reorder actions, then export/import a layout to another tablet.

Readiness distinguishes GSPro ready, not active, not running, unavailable input service, and lost PC connection. Controls disable when not ready. Holds expire automatically if renewal stops and release when foreground changes. Unpair revokes that tablet's server session. Commands are never replayed after a disconnection.

Buttons report input delivery, not GSPro game state. The controller cannot read the current club, aim point, hole, or whether a view toggle is enabled. Mulligan must be enabled in GSPro. Check Tab in your installed version to confirm shortcuts.

## Documentation

- [Gaming-PC migration and troubleshooting](docs/MIGRATION.md)
- [Architecture, controls, and input limits](docs/ARCHITECTURE.md)
- [Roadmap and live testing checklist](docs/ROADMAP.md)
- [Interface research and recommendations](docs/INTERFACE-RESEARCH.md)
- [Change history](CHANGELOG.md)
- [Name, icon files, and design prompt](docs/BRAND.md)

## Run from source

Requires Windows and Node.js 22 or newer:

```powershell
npm ci
npm start
```

The source ZIP does not bundle Node or dependencies. `npm ci` installs the QR generator and development test tools. Start via `start.cmd` to open the PC setup page automatically, or run `node server.js` and open the printed address manually. To change the port, set `$env:PORT = '8766'` before starting.

## Tests and packaging

```powershell
npm test
npx playwright install chromium
npm run test:ui
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/package.ps1
```

Server tests use a fake input bridge. The Windows bridge test checks real readiness and blocked commands only when GSPro is not active; it never intentionally controls a running game. Browser tests use fake input and cover responsive layouts, pairing, holds, readiness, connection recovery, favorites, trackpad/text, demo mode, and QR display. Screenshots are written to ignored `output/screenshots/`.

The Windows download workflow can build a portable ZIP; version tags also prepare a draft GitHub release. GitHub Actions runs the server and browser tests. Packaging bundles the active Node runtime, its license, production dependencies, and app sources.

## Network and Windows requirements

Use a trusted home LAN. HTTP is not encrypted; do not expose the port to the internet. Guest Wi-Fi/client isolation may prevent connection. The local-only PC setup endpoint requires loopback access and does not expose the pairing code to LAN clients.

GSPro must be active on the same interactive Windows desktop. If GSPro is elevated, the controller needs matching privileges. Input never automatically switches focus. Mouse clicks are restricted to GSPro's window, and movement is bounded to its client area.

Browser fullscreen and Add to Home Screen support varies by tablet. Wake lock and offline installation are not provided. Windows ARM64 and macOS are not targets for the bundled x64 release.

Reference: [GSPro keyboard shortcuts](https://gspro.gitbook.io/gspro-knowledge-base/in-game-information/keyboard-shortcuts). Unofficial project; not affiliated with GSPro.
