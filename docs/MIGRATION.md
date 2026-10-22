# Move to the gaming PC

The host runs on the Windows PC running GSPro. The tablet is a browser client. GitHub distributes the app; GitHub is not involved in sending controls during play.

## Recommended: portable Windows download

1. On the gaming PC, sign into GitHub with access to this private repository.
2. Open [Releases](https://github.com/bradenheermann-sys/gspro-tablet-remote/releases) and download `baytap-0.2.1-windows-x64.zip`, or the latest Windows ZIP asset. Do not choose the automatic source-code ZIP.
3. Extract it to a permanent folder and double-click `start.cmd`. Node.js and production dependencies are included. The app is portable and unsigned; it has no installer or automatic startup.
4. Allow Node.js on Private networks if Windows Firewall prompts.
5. The PC setup page opens in your browser. Choose the Wi-Fi/Ethernet network adapter that connects to your tablet. Avoid VirtualBox, VPN, and other virtual adapters.
6. Scan the QR code with the tablet, or type the displayed address including `http://` and port.
7. Enter the code displayed on the PC setup page or in the terminal.
8. Bring GSPro to the foreground, enter a course or practice session, and follow the [live checklist](ROADMAP.md#live-testing-checklist).

The work PC's old address and pairing session will not transfer. Stop the work PC controller once using the gaming PC. Keep the gaming PC's controller terminal open; Ctrl+C stops it.

Optional: run `Create BayTap Shortcut.cmd` from the extracted folder to create a desktop shortcut using the custom BayTap icon. Do not move that app folder afterward without recreating the shortcut.

## Alternative: source installation

Install Node.js 22 or newer and optionally Git. Clone the repository, or download/extract **Code → Download ZIP**. In that folder:

```powershell
npm ci
npm start
```

If using Git:

```powershell
git clone https://github.com/bradenheermann-sys/gspro-tablet-remote.git
cd gspro-tablet-remote
npm ci
```

Double-click `start.cmd` after dependency installation to launch the server and PC setup page together.

## Updating and settings

Stop the controller before updating. Extract each new portable release into a fresh folder and launch its `start.cmd`. For a Git clone with no local changes, use `git pull --ff-only`, then `npm ci`.

Every restart creates a new pairing code and invalidates existing sessions. The tablet will ask you to pair again. Favorites are saved in the tablet browser for that PC address. Export them from Favorites before changing PC/address/browser, and import them afterward. The export contains action IDs only, not pairing credentials.

Use Add to Home Screen if supported by the tablet browser. A router DHCP reservation can keep the gaming PC address stable. If the address changes, scan the new QR code and update your tablet shortcut.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Tablet page does not load | Correct LAN adapter/address/port, running host, Private firewall permission, no guest-network isolation |
| Reconnecting message | Restore Wi-Fi or restart the host; commands are not queued |
| GSPro not running | Start GSPro and enter a course/practice session |
| GSPro not active | Click GSPro on the gaming PC; it will not be focused automatically |
| Input service unavailable | Restart the controller; check terminal errors and PowerShell availability |
| Windows blocked input | Run the controller with matching privileges if GSPro is elevated |
| Pairing expired | Use the code printed after the most recent host restart |
| Trackpad click blocked | Slide the pointer onto GSPro first; clicks outside its window are refused |
| Practice controls do nothing | These work in On Course Practice; changing tablet pages does not change game modes |
| Address already in use | Stop another controller instance or choose a different port |

To select another port in PowerShell:

```powershell
$env:PORT = '8766'
.\start.cmd
```

Open the matching port on both devices. Never set up router port forwarding for this app.
