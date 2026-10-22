# Architecture and controls

## Command path

```mermaid
flowchart LR
  Tablet[Tablet browser] -->|Local Wi-Fi HTTP| Server[Node.js server on GSPro PC]
  Server -->|Allowlisted key codes over stdin| Bridge[Persistent PowerShell / C# bridge]
  Bridge -->|Foreground process check + SendInput| GSPro[GSPro]
```

The server serves the interface and handles pairing. A random six-digit code is printed at startup. A successful pairing gives the browser a token stored in localStorage. Tokens are kept in the server's memory, so restarting invalidates them. Unpair removes the browser's stored token; it does not revoke an already copied token on the server.

Commands require a valid token and an action identifier defined in `shortcuts.js`. Browser origins are checked when supplied, pairing attempts are limited per IP, and bodies are limited to 2 KB. The service uses plain HTTP and is intended for a trusted LAN.

The persistent Windows bridge compiles C# using PowerShell's Add-Type. It checks the foreground process name before injecting input. It does not bring GSPro forward. Windows privilege restrictions can block input to an elevated GSPro process.

Arrow and fast-forward holds repeat short key presses about every 140 ms, with one command in flight at a time. This is repeated input rather than a continuous Windows key hold. Fast-forward behavior in GSPro requires live validation. Repetition stops on pointer release/cancel, focus loss, hidden page, or command failure.

The UI reports command delivery only. It receives no GSPro game state, distances, current club, or view-toggle state. The connection indicator means the local server is reachable, not that GSPro is running or ready.

## Source files

| File | Purpose |
| --- | --- |
| `server.js` | HTTP server, pairing, session checks, keyboard-service lifecycle |
| `shortcuts.js` | Action labels, groups, and Windows virtual key codes |
| `keyboard.ps1` | Foreground guard and Windows SendInput bridge |
| `public/index.html` | Pairing screen and controller structure |
| `public/style.css` | Responsive tablet layout |
| `public/app.js` | Pairing, touch interactions, command feedback |
| `server.test.js` | HTTP tests without injecting keyboard input |
| `start.cmd` | Double-click Windows launcher |

## Included shortcuts

| Group | Controls |
| --- | --- |
| Aim | Arrow keys; reset aim (A) |
| Play | Club up (I), club down (K), putter (U), mulligan (Ctrl+M), fast forward (Space) |
| Views | Green grid (G), heatmap (Y), flyover (O), aim point (F3), shot camera (J), pin indicator (P), scorecard (T), expand map (S), show UI (Esc), keyboard help (Tab) |

Mulligan requires confirmation on the tablet and must be enabled in GSPro. Shortcuts depend on the mode and installed GSPro version. Reference: [GSPro keyboard shortcuts](https://gspro.gitbook.io/gspro-knowledge-base/in-game-information/keyboard-shortcuts).
