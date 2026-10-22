# BayTap

**Your bay. One tap away.**

BayTap is the product name for this local GSPro tablet remote. “Bay” refers to the simulator bay; “Tap” describes the touch controls. The existing GitHub repository URL and saved tablet settings remain compatible.

## Icon

The icon combines a putting green, flagstick, golf ball, and tap ripples. The forest-green background, soft lime green, and ivory mark match the controller UI. The full square background lets each platform apply its own corner mask.

| Asset | Use |
| --- | --- |
| `public/assets/baytap-source.png` | Original generated artwork |
| `public/assets/baytap-1024.png` | Master app icon / sharing |
| `public/assets/baytap-512.png` | Large browser icon |
| `public/assets/baytap-192.png` | Browser icon and dashboard header |
| `public/assets/baytap-180.png` | Apple touch icon |
| `public/assets/baytap-32.png` | Small PNG icon |
| `public/assets/baytap.ico` | Multi-size Windows icon (16, 32, 48, 64, 256 px) |

The manifest and Apple touch metadata supply the name/icon to supporting browsers. This does not add offline caching or guarantee app installation over a plain LAN HTTP connection. Existing tablet shortcuts may need to be removed and re-added to refresh a cached icon.

For Windows, run `Create BayTap Shortcut.cmd` from the permanent app folder to create a desktop shortcut with the custom icon. This is optional and does not change startup settings. Keep the app folder in place after creating the shortcut. The underlying Node runtime executable retains its own vendor icon.

## Artwork provenance

Created with the built-in image generation tool. The generated PNG was copied into this repository; smaller PNGs and the multi-size ICO were exported from that artwork without changing its design.

Final generation prompt:

> Use case: logo-brand. Asset type: final app icon for BayTap, a tablet remote for a home golf simulator. Create one premium, minimalist square 1024x1024 app icon, filling the entire square edge to edge with solid very dark forest green (#10261f). Center a single bold, highly legible geometric mark: a softly rounded lime-green (#c1df9a) putting green shape seen from above, with a simple ivory flagstick and small triangular flag rising from its center. Incorporate a single subtle concentric tap ripple into the putting green so it suggests touchscreen control, with a small ivory golf ball near the ripple. Modern polished flat brand design, crisp edges, generous negative space, few substantial shapes, strong silhouette readable at 32px. Balanced composition in the central 70 percent. Palette strictly dark forest green, soft lime green, and warm ivory. No text, no letters, no wordmark, no typography, no border, no 3D, no photographic textures, no shadows, no external mockup, no multiple icons or variations. Opaque square background, do not draw device frame or rounded outer corners; platforms apply their own icon masks.
