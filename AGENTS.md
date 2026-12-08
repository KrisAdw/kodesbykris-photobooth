# AGENTS.md

Guide for AI coding agents working on **Mochi Booth**, a cute pastel web photobooth that runs entirely in the browser.
Human-facing docs are in `README.md`.

## Product rules (don't break these)

- **On-device only.** No backend, no accounts, no uploads, no analytics, no third-party requests at runtime. Photos
  never leave the device. The gallery lives in IndexedDB.
- **Public audience.** Anyone can use it, so keep it generic: no personal names or in-jokes in the UI.
- **Phone and desktop are equally important.** Check every UI change at ~390×844 and ~1280×800.
- **Style:** kawaii, pastel, soft and rounded. Use the tokens and component classes in `src/styles/theme.css`
  (`.btn-primary`, `.btn-secondary`, `.btn-danger`, `.chip`, `.card`, …) instead of one-off colours.
- **Light mode only.** `color-scheme: only light` (in `index.html` and `theme.css`) stops phones in dark mode from
  auto-darkening the UI. Don't add `dark:` variants or remove it.
- **UI copy is English.** Keep it short and playful.
- **No brand names** for filters, frames or stickers (e.g. "Portrait 400", not a film brand).

## Commands

```bash
npm run dev       # Vite dev server on :5173 (host: true, so it's on the LAN too)
npm run build     # tsc -b && vite build: the type check is part of the build
npm run lint      # oxlint
npx prettier --write src
```

There is no test suite. Verify changes by running the app (see **Verifying**). The camera only works on `https` or
`localhost`.

## Stack

Vite 8 · React 19 · TypeScript 7 · Tailwind v4 (`@tailwindcss/vite`, tokens in `@theme`) · `motion/react` ·
zustand · react-konva · idb-keyval · vite-plugin-pwa · oxlint · prettier.

## Code style

- Prettier: no semicolons, single quotes, `printWidth` 130.
- `erasableSyntaxOnly` is on: **no constructor parameter properties, enums or namespaces**. Assign fields in the
  constructor body.
- oxlint's React rules are strict. Don't read refs during render, don't call `setState` synchronously in effects, and
  don't reassign render-scope variables. Make random values deterministic (seeded) when used in render.
- Prefer small pure helpers in `src/lib/*`. Pages own UI state, and `src/store/booth.ts` owns flow state.

## Architecture

**Flow.** `src/store/booth.ts` is a step machine:
`landing → layout → booth → decorate → result`, plus `gallery`.

- `go(step)` changes the step.
- `App.tsx` maps each step to a page in `src/pages/` (Decorate is lazy-loaded). It mirrors step changes into
  `history.pushState`/`popstate`, so the browser back button works.
- User preferences (filter, strength, frame, timer, mirror, sound, layout, …) persist to `localStorage` under
  `mochi-prefs`. **Stored ids may be stale:** `resolveFilterId` and `getLayout` fall back gracefully, so keep that
  when renaming or removing ids.

**Layouts** (`src/lib/layouts.ts`). Everything is in output pixels.

- `Slot = Rect & { shot }`. Several slots can show the same shot; Double Strip prints each photo twice.
- `footers: Rect[]` holds caption and date areas; there can be more than one.
- `cutLines?` are dashed cut guides.
- `group` decides which section the layout appears under on the picker.
- Use `shotAspect(layout, i)` for a shot's aspect ratio. Shots in one layout can differ (Spotlight, Collage), and
  the booth reframes the camera preview per shot.
- Use `ornamentScale(layout)` (`k`) to size frame ornaments, stickers, text and pen width. **Don't use
  `layout.width / 1200`**: Wide Strip is 3000px wide.
- Keep the long side ≤ ~3700px.

**Filters** (`src/lib/filters.ts` + `src/lib/gl/`).

- Each filter is a GLSL `effect()` body, written with the `fx()`/`raw()` wrappers. Shared helpers (`sat`, `con`,
  `temp`, `grain`, `vignette`, `blur`, `sobel`, …) are in `gl/common.ts`.
- **One WebGL engine** draws the live preview, the picker thumbnails, the shot thumbnails and the final export. That
  is why preview and export match. Never add a second (CSS/canvas) filter path.
- Sizes in shaders are fractions of image height, so results don't depend on resolution. Grain is scaled to the
  output size.
- `u_seed` is per shot, so grain and glitch are stable. `u_time` is used only in the live preview, for filters marked
  `animated`.
- `u_strength` mixes the original with the effect; the store keeps it as 0–100.
- `renderToCanvas()` falls back to plain drawing if WebGL is unavailable or the context is lost.

**Frames and themes** (`src/lib/frames.ts`, `src/lib/themes.ts`).

- Everything is procedural canvas drawing, plus inline SVG stickers via `loadStickerImage`.
- A frame provides `background`, `mat`, `overlay` and caption/date styles.
- Footer ornaments must loop over `layout.footers` and be positioned relative to each footer (`f.x`, `f.w`), not
  the whole layout.

**Composition** (`src/lib/compose.ts`).

- `composeStrip()` builds the strip canvas: background → mats → filtered photos (`slot.shot`) → overlay → cut lines
  → caption and date per footer.
- Decorate layers Konva (stickers, text, doodles) on top and exports at the **exact** layout size; it redraws into an
  exact-size canvas to avoid off-by-a-few-pixels output.

**Photo framing** (`src/lib/crop.ts`, `components/PhotoEditor.tsx`).

- Shots are stored **whole** (full camera frame or upload, not cropped to the slot), so users can move, zoom and flip
  them later in Decorate → Photos, or by double-tapping a photo on the strip.
- `crops[i]` in the booth store holds a shot's `PhotoCrop` (`zoom`, centre `cx`/`cy`, `flip`); `null` means centred.
  It isn't saved to prefs. Booth's `setShots` drops the crop of any shot that is retaken or replaced.
- `cropRect()` is the **only** place the visible part is computed. The WebGL renderer (`u_crop`, flip via `u_mirror`),
  the no-WebGL fallback and the editor all use it, so preview and export match. Pass `crop` through `renderToCanvas`,
  and `crops` to `composeStrip`.

**Modals.** `components/Modal.tsx` portals to `document.body`.

- It has to: `motion.main` creates a stacking context (`z-10`), and anything rendered inside it ends up under the
  header.
- Clicking outside closes the modal. Elements matching `KEEP_OPEN` (content, buttons, images, …) keep it open.
- Use `ConfirmDialog` instead of `window.confirm`.

**PWA.** Fonts are imported as Latin subsets (`@fontsource/*/latin-*.css`) to keep the precache small. Don't import
the full font packages.

## Verifying

1. Run `npm run build` and `npm run lint`; both must be clean.
2. Run the app and exercise the changed flow at phone and desktop sizes. Look at real screenshots, not just the code.
3. For anything drawn on canvas (layouts, frames, filters), render a contact sheet of every combination. On the dev
   server you can `import('/src/lib/compose.ts')` and the other `/src/lib/*.ts` modules from the page.
4. Check that the export size is exactly `layout.width × layout.height`, and that the console has no errors.

A headless browser with a fake camera works well for end-to-end checks. Things that need a real device (real faces,
phone GPU performance, camera framing) should be called out as untested.

## Git

- Commit or push only when asked.
- **Don't add AI attribution** (`Co-Authored-By` trailers, "Generated with …") to commits or PRs. The owner is the
  sole author.
- Never commit `node_modules`, `dist` or secrets.
