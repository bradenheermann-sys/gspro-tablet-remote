# Changelog

## 0.2.0 — Controller improvements — 2026-10-21

- Added readiness checks, disconnected-state controls, and connection recovery.
- Replaced repeated fast-forward taps with leased held input and an independent expiry watchdog.
- Added Play/Practice/More/Trackpad/Favorites pages and missing golf shortcuts.
- Added pointer controls, drag/scroll, and deliberate Unicode text entry with input bounds.
- Added ordered favorites, layout import/export, and demo mode.
- Added local PC setup with adapter selection and QR connection.
- Added session revocation on unpair and bounded bridge command serialization.
- Added portable Windows packaging with bundled Node.js, plus release build automation.
- Expanded tests to cover HTTP/hold behavior, Windows foreground protection, and browser interactions.

Live GSPro/physical-tablet validation remains pending. This release is an unsigned portable preview, not a signed installer.

## 0.1.0 — Initial prototype — 2026-10-21

- Created a tablet browser controller and local Node.js server.
- Added pairing, touch controls, command allowlisting, and a Windows input bridge.
- Added foreground-process protection and mulligan confirmation.
- Added HTTP tests, setup documentation, gaming-PC migration instructions, architecture notes, and a roadmap.
- Prepared automated tests for GitHub Actions.

Validation: four HTTP tests pass; JavaScript syntax checks pass; the Windows bridge compiles and rejects input when GSPro is not foreground. Live GSPro/tablet validation is pending.
