# Roadmap

## Implemented in 0.2.0

- PC/game readiness indicators and automatic connection rechecks.
- Controls disabled during lost connection or unavailable GSPro focus.
- True key/button holds with independent expiry and foreground release.
- Play, Practice, More, Trackpad, and Favorites pages.
- Tee placement, camera, green details, and on-course-practice shortcuts.
- Trackpad movement/click/drag/scroll and explicit text entry.
- Ordered favorites and layout export/import.
- Local PC setup page with adapter selection and QR connection.
- Server-side unpair/revocation.
- Portable Windows x64 ZIP with bundled Node.js; GitHub build workflow.
- Demo mode and expanded server/Windows/browser checks.

## Live testing checklist

- [ ] Install the Windows ZIP on the gaming PC without separate Node.js.
- [ ] Connect a physical tablet using the QR code and pairing code.
- [ ] Check all shortcut mappings against Tab in the installed GSPro version.
- [ ] Test a single aim nudge and sustained aim adjustment.
- [ ] Verify continuous fast-forward while held, and normal speed immediately on release.
- [ ] Confirm holds/drag release on Wi-Fi interruption, hidden tablet page, and PC focus change.
- [ ] Verify blocked input when another Windows app is active.
- [ ] Validate mouse movement, click, right-click, drag, and scrolling on actual GSPro screens.
- [ ] Type player names into a selected GSPro field; check Enter and Backspace.
- [ ] Test mulligan confirmation with round settings enabled/disabled.
- [ ] Check On Course Practice navigation without leaving unwanted round state.
- [ ] Check physical iPad Safari and/or Android Chrome, portrait and landscape.
- [ ] Test host restart/re-pairing, Wi-Fi recovery, and multiple tablet hold ownership.
- [ ] Check elevated GSPro privilege behavior if applicable.

## Deferred

- Optional start with Windows and a tray icon.
- Signed installer and an update mechanism.
- Additional fine/fast aim tuning after live validation.
- Optional macros with cancellation and per-setup validation.
- GSPro game-state integration; no live club/shot/hole metrics are available yet.

The [research notes](INTERFACE-RESEARCH.md) explain the recommendations. Implemented features above have automated checks, but live GSPro behavior remains unverified. Local control uses unencrypted HTTP on a trusted LAN. Browser wake lock/offline installation is not provided.
