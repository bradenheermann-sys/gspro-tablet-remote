# Architecture and controls

```mermaid
flowchart LR
  Tablet[Tablet browser] -->|Local HTTP + paired token| Host[Node.js server]
  Host -->|Serialized JSON over stdin| Bridge[PowerShell / C# input bridge]
  Bridge -->|Foreground guard + SendInput| GSPro[GSPro]
  Watchdog[Independent C# timer] -->|Expire / release held input| Bridge
```

## Pairing and readiness

The host uses the fixed default PIN **1220** and generates random browser session tokens. Tokens stay in server memory and tablet localStorage. Unpair removes the server token; restarting invalidates every session, but the PIN stays the same. Pairing attempts are rate limited and sessions capped at 64. Request bodies are bounded to 4 KB.

The PC setup page at `/host` displays adapter choices, a locally generated QR, and the pairing code. It is accessible only from a loopback peer with a loopback Host header. The QR contains only the selected LAN URL, not credentials. The QR generator uses a local dependency and makes no cloud request.

Authenticated status checks distinguish `ready`, `not-active`, `not-running`, and `bridge-unavailable`. The browser polls every 1.5 seconds and displays a separate reconnecting state on network failure. Input is checked again at dispatch because readiness can change between polls. Status does not prove a course is loaded or that game settings permit a command.

## Input lifecycle

`bridge.js` serializes requests to the persistent PowerShell process. Its queue is bounded; queued commands expire after 500 ms instead of replaying late. A request timeout closes stdin and marks the service unavailable. Startup has a separate timeout and handshake.

`input.cs` uses Windows SendInput for keys, mouse buttons, scrolling, and Unicode text. Every input operation checks that the foreground process is named GSPro. Movement clamps the cursor to the GSPro client area; clicks, scroll, and drag-start check the window under the cursor. It never steals focus. Privilege restrictions can still block injection.

Fast-forward and aim buttons send a real key-down with a renewable lease. Drag uses a leased left mouse button. Each hold has a unique ID and owning tablet. The browser renews about every 180 ms; the C# watchdog checks every 50 ms and releases after 650 ms without renewal or on loss of foreground. A failed/expired renewal cannot recreate a hold. Stop requests are matched by ID, so stale releases do not release a newer hold. EOF releases all tracked input in PowerShell's finally block. Abrupt OS termination of the input bridge itself cannot guarantee a final key-up.

Pointer release/cancel, navigation, hidden page, lost focus, and network errors stop client renewal. Early finger release waits for start acknowledgement before requesting stop; the watchdog still bounds a lost response. Other commands are blocked while a hold is active, except pointer movement during the owning tablet's drag. No command history is replayed after reconnection.

Pointer deltas are integers bounded to ±200 per request. Scroll is one step (±120). Text uses 1–120 characters without control characters, sent deliberately to the currently selected text field. Enter/Backspace are separate buttons; text is not a shell command. Pointer movements are coalesced, not accumulated as a delayed queue.

## UI and saved settings

Play, Practice, More, Trackpad, and Favorites are local UI pages, not automatic GSPro modes. The aim pad stays available on golf pages. Favorites store ordered action IDs in localStorage and import/export a versioned JSON file. Imports are bounded and checked against known actions. No GSPro toggle state or live game metrics are inferred.

`/?demo=1` renders the actual UI with simulated command feedback. Demo commands never call input APIs. The page and public action definitions must still be served by a host; this is not offline caching.

## Source map

| File | Purpose |
| --- | --- |
| `server.js` | Static UI, pairing/session checks, validation, hold ownership, local PC setup |
| `bridge.js` | Child process handshake, serialized command queue, timeout handling |
| `keyboard.ps1` / `input.cs` | JSON transport, Windows input, foreground checks, hold watchdog |
| `shortcuts.js` | Allowed action IDs and Windows virtual key codes |
| `public/app.js` | Touch/keyboard controls, recovery, demo, layout settings |
| `public/host.*` | Local adapter/QR/pairing page |
| `server.test.js` / `bridge.test.js` | HTTP behavior and real Windows foreground protection |
| `scripts/browser-check.js` | Browser verification with fake input |
| `scripts/package.ps1` | Portable ZIP with Node runtime and production dependencies |

## Shortcut additions in 0.2.0

Tee left/right (C/V), switch hand (N), clear obstructions (B), range finder (R), vertical dots (D), clear tracer (F1), camera to ball (5). On-course practice adds go to ball (8), previous hole (9), next hole (0). Enter and Backspace support focused text fields. Existing round/view shortcuts remain available.

Reference: [GSPro keyboard shortcuts](https://gspro.gitbook.io/gspro-knowledge-base/in-game-information/keyboard-shortcuts). Confirm mappings and behavior in the installed GSPro version during live testing.
