# Roadmap

## Implemented

- Local Windows server with a browser interface for the tablet.
- Pairing code and allowlisted commands.
- Large controls for aiming, clubs, mulligan, and views.
- Foreground GSPro protection and Windows input bridge.
- HTTP tests and GitHub Actions workflow.

## Next: validate on the gaming PC

### Live testing checklist

- [ ] Connect a physical tablet over the home Wi-Fi and pair successfully.
- [ ] Confirm the installed GSPro process is named GSPro.
- [ ] Confirm buttons work with GSPro active and refuse input when another app is active.
- [ ] Check all shortcuts against GSPro's Tab help in the installed version.
- [ ] Verify aiming holds stop promptly on release, navigation, and connection loss.
- [ ] Validate fast forward; replace repeated taps with a bounded hold mechanism if needed.
- [ ] Check mulligan confirmation and enabled/disabled round settings.
- [ ] Check iPad Safari and/or Android Chrome layout in portrait and landscape.
- [ ] Test restart, re-pairing, Wi-Fi interruption, and occupied server port.

## Planned improvements

These are candidates, not completed features or delivery commitments.

See [controller research](INTERFACE-RESEARCH.md) for comparisons, sources, priorities, and implementation constraints. Recommended next steps are game-readiness feedback and hold validation, followed by Play/Practice layouts, missing shortcuts, QR connection, and a packaged host. Trackpad/text entry and saved presets follow core validation.

- Standalone Windows executable to simplify installation.
- Optional startup with Windows and a tray icon.
- Friendlier connection setup and stable tablet shortcut.
- Configurable button layout and shortcut mappings.
- Stronger session management, including server-side unpair/revocation.
- More comprehensive bridge lifecycle and pairing tests.

## Current limits

- No GSPro end-to-end test has been completed yet.
- GSPro must be the active application on the interactive Windows desktop.
- Local HTTP is not encrypted; use only on a trusted LAN.
- No automatic launch, installer, or game-state integration yet.
