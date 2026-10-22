# Changelog

## Unreleased

- Set the default pairing PIN to **1220**, retained across host restarts.
- Made all button labels uppercase with a heavier weight. Matched labels to the heading color (#EDF5EE), including disabled controls, and darkened selected/pressed backgrounds for contrast.

## 0.2.1 — BayTap identity — 2026-10-21

- Named the controller BayTap, with the tagline “Your bay. One tap away.”
- Added an original golf-and-touch app icon, browser favicon, Apple touch icon, and web manifest.
- Applied the identity to the dashboard, PC setup, terminal, documentation, and portable package.
- Added an optional Windows desktop-shortcut creator using the multi-size ICO.
- Kept the existing repository URL and saved pairing/layout keys compatible.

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
