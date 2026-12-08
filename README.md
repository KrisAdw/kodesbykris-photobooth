# Mochi Booth 📸

A cute pastel photobooth that runs entirely in the browser. Pick a layout, snap photos with a countdown,
add filters, frames, stickers, text and doodles, then download, share, or keep it in your on-device gallery.
Nothing is uploaded: photos never leave the device.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173 (also exposed on your LAN)
npm run build      # static output in dist/
npm run preview    # serve the production build
```

The camera only works on **https** or **localhost**. To try it on a phone during development, expose the dev
server over https, for example `cloudflared tunnel --url http://localhost:5173`.

## Stack

Vite · React 19 · TypeScript · Tailwind CSS v4 · Motion · Zustand · Konva (react-konva) · idb-keyval · vite-plugin-pwa

## Where things live

| Path | What |
|---|---|
| `src/store/booth.ts` | App state and step navigation (landing → layout → booth → decorate → result, plus gallery) |
| `src/lib/layouts.ts` | Strip layouts (slot positions in output pixels) |
| `src/lib/filters.ts` | Filter catalogue (42 filters in 6 categories), each a small GLSL `effect()` function |
| `src/lib/gl/` | WebGL filter engine: one renderer for the live preview, thumbnails and export |
| `src/lib/frames.ts` | Frame colours and procedurally drawn patterns |
| `src/lib/stickers.ts` | Inline SVG sticker pack |
| `src/lib/compose.ts` | Builds the final strip canvas |
| `src/lib/camera.ts` | Camera access and frame capture |
| `src/lib/gallery.ts` | On-device gallery (IndexedDB) |
| `src/pages/*` | One file per screen |

## Deploy

Any static host works (Vercel, Netlify, Cloudflare Pages): build command `npm run build`, output folder `dist`.
