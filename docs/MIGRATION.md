# Move to the gaming PC

The server belongs on the Windows PC running GSPro. The tablet is a browser client; it needs no Node.js installation. GitHub stores the source and documentation and is not the running controller.

## First installation

1. Install Node.js 22 or newer on the gaming PC. Open a terminal and check `node --version`.
2. Sign in to GitHub with access to this private repository.
3. Download the repository using **Code → Download ZIP** and extract it to a permanent folder, or install Git and clone it:

   ```powershell
   git clone https://github.com/bradenheermann-sys/gspro-tablet-remote.git
   cd gspro-tablet-remote
   ```

4. Double-click `start.cmd`, or run `node server.js` in the extracted/cloned folder. No `npm install` is needed.
5. Allow Node.js through Windows Firewall on Private networks if prompted. The PC and tablet must be on a network that permits them to communicate.
6. Open the printed Wi-Fi/Ethernet address on the tablet, including `http://` and port `8765`. Avoid virtual adapter addresses. The work PC's old address will not control the gaming PC.
7. Enter the six-digit pairing code printed in the gaming PC's server window.
8. Bring GSPro to the foreground, enter a course or practice session, and try the controls using the [testing checklist](ROADMAP.md#live-testing-checklist).

If GSPro runs elevated, run the controller with matching privileges. Keep the terminal open during play. Stop it with Ctrl+C.

## Tablet shortcut

After connecting, use the browser's Add to Home Screen option if available. Update this shortcut if the PC's IP address changes. A DHCP reservation in your router can keep the gaming PC's LAN address stable.

## Updating

Stop the controller before updating. For a Git clone with no local edits, run `git pull --ff-only` in the project folder. For a ZIP installation, download and extract the latest code into a new folder, then launch its `start.cmd`. Restarting creates a new pairing code and invalidates existing tablet sessions.

No pairing data needs to be transferred from the work PC. The current version has no saved settings, accounts, or database. Stop the old work PC server once you are using the gaming PC.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Tablet cannot load the page | Same LAN, correct PC address and port, server running, Private firewall permission, no guest Wi-Fi isolation |
| Page loads but commands fail | Bring GSPro to foreground; check privilege levels and that its process name is GSPro |
| Pairing stops working after restart | Use the new code printed on the PC |
| Address already in use | Stop another controller instance, or choose another port |
| Shortcut does nothing | Check Tab in your GSPro version and confirm the feature is enabled for the current mode |

To select a different port in PowerShell:

```powershell
$env:PORT = '8766'
node server.js
```

Use the matching port in the tablet address. Keep this service on a trusted home network; do not forward the port through your router.
