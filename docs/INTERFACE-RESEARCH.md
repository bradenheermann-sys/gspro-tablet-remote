# GSPro controller interface research

Researched October 21, 2026. This review compares published product pages and documentation with our current source. Competing applications were not installed or tested; feature descriptions are vendor claims, not measured performance. Recommendations below are our design judgments.

## Interfaces reviewed

| Interface | Published features relevant to us | Lesson for our app |
| --- | --- | --- |
| [Course Control](https://thecoursecontrol.com/) | Browser remote, QR connection, Play/Trackpad/More navigation, mouse and keyboard, foreground protection, Windows startup | Preserve the browser approach; improve connection setup and menu access |
| [TouchCaddie](https://touchcaddie.com/) | Custom layouts and saved presets, mouse and keyboard, macro builder, mobile app with a Windows companion | Make common controls personal and provide a path beyond shortcuts |
| [TouchCaddie release history](https://apps.apple.com/us/app/touchcaddie/id6744464514) | Lists automatic server discovery, preset import/export, and reconnection improvements | Connection recovery and portable layouts deserve explicit attention |
| [GolfSimRemote download](https://www.golfsimremote.com/download) and [support](https://www.golfsimremote.com/support) | Windows executable, QR setup, browser client; troubleshooting covers focus, firewall, and pairing | Package the PC host and make connection/focus problems visible |
| [Club Keyboard](https://clubkeyboard.com/) | Labeled physical controls, rearrangeable layouts on Switch models, illuminated labels, mouse-to-key helper | Favor large readable targets, stable positions, and controls easy to find in a dim room |
| [Roxor setup](https://www.roxorgolf.com/control-box-setup/) | Controller presets, custom functions, installation and privilege guidance | Profiles and host setup belong in the product experience |
| [GameGlass customization](https://support.gameglass.gg/en/articles/7232072-settings-and-theming-panels) | Configurable control surfaces and themes | Offer focused layout options before building a general-purpose designer |

## Recommended priorities

### First: make the existing controller dependable

1. **Separate server connection from game readiness.** Our ping currently proves only that Node.js is reachable. Add authenticated bridge status that distinguishes GSPro ready, GSPro not active, GSPro not running, and bridge unavailable. Readiness is time-sensitive; still check foreground at input time. Do not automatically steal desktop focus.
2. **Verify hold behavior.** Aim and fast-forward currently repeat brief taps. GSPro documents fast forward as holding Space. Validate on the gaming PC and, if necessary, implement bounded holds with server-side expiry and unconditional release on disconnect/error. Never replay missed commands after reconnecting.
3. **Improve recovery feedback.** Disable controls during loss of connection and show an explicit reconnecting state. A host restart currently invalidates the token and requires pairing again; keep that message clear.

### Next: reduce setup and mid-round friction

4. **QR connection.** Show a QR code for the selected LAN address in a small PC host window. Initially keep the six-digit pairing step. QR should not expose a reusable session token. Preserve a typed-address fallback and let the user choose the Wi-Fi/Ethernet adapter when virtual adapters exist.
5. **Play / Practice / More layouts.** Keep aim, club controls, putter, aim point, heatmap, grid, and mulligan easy to reach on Play. Put practice-only controls in Practice and occasional camera/display controls in More. On tablets use the width to keep the aim pad visible; on narrow screens keep frequently used controls near the top.
6. **Add missing documented shortcuts.** Candidates include tee left/right (C/V), camera clip (B), range finder (R), vertical dots (D), clear tracer (F1), and camera go to ball (5). Practice adds go to ball (8), previous hole (9), and next hole (0), labeled as on-course-practice controls. Confirm mappings in the installed GSPro version before treating them as validated.
7. **Package the Windows host.** Publish a downloadable release, then add an optional tray icon/startup setting. This directly simplifies migration to the gaming PC. Document signing and update behavior before promising an installer that avoids Windows warnings.

### After core validation: remove the remaining trips to the PC

8. **Trackpad and text entry.** Add a separate trackpad page with pointer movement, click, right-click, drag, and scroll, plus deliberate text submission. Reuse pairing and foreground checks; bound movement and payload sizes. This can support menus beyond hotkeys, but must be tested against actual GSPro screens.
9. **Favorites and layout presets.** Allow pinning/reordering existing actions and export/import settings, with a default reset. Start with Round and Practice presets rather than a full visual editor.
10. **Fine/fast aim.** Consider different repeat rates for single nudges and sustained adjustment. Label this as adjustment speed, not degrees or yards; the controller does not know the actual aim point.
11. **Macros last.** Prefer direct documented shortcuts. Coordinate-click sequences can depend on resolution, UI scale, timing, and GSPro version. Any later macro tool needs cancellation and a visible execution state, plus per-setup validation.

## Design constraints to retain

- Local control with no required account or cloud service.
- Clearly labeled large buttons suitable for a dim simulator room.
- Mulligan confirmation away from frequent aim/club targets.
- No persistent toggle highlighting that implies known GSPro state. A command being sent does not prove grid/heatmap is now on.
- No invented live distances, selected club, hole data, or shot metrics. Those require a separate verified integration.
- Treat tablet wake-lock and install-to-home-screen improvements as browser-dependent. Our current plain LAN HTTP origin can restrict secure-context APIs; do not promise those capabilities without checking the deployment approach.

## Suggested implementation order

Validate live input and holds → readiness/reconnection → Play/Practice layout and missing shortcuts → QR host and packaged release → trackpad/text → presets → optional macros.

## GSPro reference

[Official keyboard shortcuts](https://gspro.gitbook.io/gspro-knowledge-base/in-game-information/keyboard-shortcuts) documents the mappings, hold-to-fast-forward behavior, and on-course-practice limitations. Check Tab within the installed version as part of live testing.

Implementation update: version 0.2.0 adds readiness/recovery, leased holds, page layouts, missing shortcuts, QR setup, a portable download, trackpad/text, and saved favorites. See the [current roadmap](ROADMAP.md) for automated coverage and remaining live checks. Startup/tray integration, additional aim tuning, and macros remain deferred.
