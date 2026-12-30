---
paths:
  - 'webview-ui/src/**/*.{ts,tsx,css}'
---

# Office UI

**Full reference: `docs/design/office-ui.md` — read it before touching `webview-ui/src/office/`, the card bar, the mobile shell, the terminal's touch / copy / file sending, the radio, or how a launch picks its look.** It covers rendering, UI styling, pixel icons and the number font, the character FSM, palette assignment, Visits, the Buildout, sub-agents, speech bubbles, sound, the office radio, the mobile shell and seats.

- **Styling**: pixel art — sharp corners, solid backgrounds, `2px solid` borders, hard offset shadows; colours as CSS variables in `index.css` `:root`; font FS Pixel Sans. ESLint rules (`eslint-rules/pixel-agents-rules.mjs`, all `error`): `no-inline-colors` (colour literals only in `constants.ts`), `pixel-shadow`, `pixel-font`.
- **Icons are 8×8 grids** (`components/ui/pixelIcons.ts`) drawn at a whole-number scale by `PixelIcon`; never scale one fractionally. **Numbers** go through `<PixelText>` (the 3×5 pixel number font).
- **Mobile shell** (standalone only, `mobile/`): `useIsMobile` is gated on `isBrowserRuntime` — a narrow VS Code panel must never get it. Gestures are pure reducers with thin DOM adapters, tracking ONE finger by identifier. Viewport overlays mount at App's top level, never inside the sliding track.
