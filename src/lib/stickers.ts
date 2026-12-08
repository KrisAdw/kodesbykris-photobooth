/**
 * Kawaii sticker pack. All drawn as inline SVG (viewBox 0 0 100 100) so there
 * are no image assets to load and they stay crisp at any size.
 */

const INK = '#5A4A6B'
const s = (body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`

const face = (cx: number, cy: number, gap = 12) =>
  `<circle cx="${cx - gap}" cy="${cy}" r="3.5" fill="${INK}" stroke="none"/><circle cx="${cx + gap}" cy="${cy}" r="3.5" fill="${INK}" stroke="none"/>` +
  `<path d="M${cx - 5} ${cy + 6} q5 5 10 0" fill="none" stroke-width="3"/>` +
  `<ellipse cx="${cx - gap - 6}" cy="${cy + 8}" rx="5" ry="3" fill="#FF8FB3" stroke="none" opacity=".7"/><ellipse cx="${cx + gap + 6}" cy="${cy + 8}" rx="5" ry="3" fill="#FF8FB3" stroke="none" opacity=".7"/>`

const heart = (fill: string) =>
  `<path d="M50 86 C20 66 8 50 8 33 C8 20 18 11 30 11 C40 11 46 17 50 25 C54 17 60 11 70 11 C82 11 92 20 92 33 C92 50 80 66 50 86Z" fill="${fill}"/>`

const star = (fill: string) => `<path d="M50 8 L61 36 L91 38 L68 57 L76 88 L50 71 L24 88 L32 57 L9 38 L39 36Z" fill="${fill}"/>`

const bubble = (text: string, fill: string, size = 26) =>
  s(
    `<path d="M14 18 H86 a8 8 0 0 1 8 8 V62 a8 8 0 0 1 -8 8 H44 L28 86 L31 70 H14 a8 8 0 0 1 -8 -8 V26 a8 8 0 0 1 8 -8Z" fill="${fill}"/>` +
      `<text x="50" y="${44 + size * 0.35}" text-anchor="middle" font-family="Fredoka, Arial Rounded MT Bold, Varela Round, sans-serif" font-weight="700" font-size="${size}" fill="${INK}" stroke="none">${text}</text>`,
  )

export type Sticker = { id: string; name: string; svg: string }

export const STICKERS: Sticker[] = [
  {
    id: 'heart-pink',
    name: 'Heart',
    svg: s(heart('#FFAFCC') + `<path d="M26 28 q4 -8 12 -6" fill="none" stroke="#fff" stroke-width="5"/>`),
  },
  { id: 'heart-face', name: 'Happy heart', svg: s(heart('#FFC8DD') + face(50, 44, 13)) },
  {
    id: 'heart-lilac',
    name: 'Lilac heart',
    svg: s(heart('#CDB4DB') + `<path d="M26 28 q4 -8 12 -6" fill="none" stroke="#fff" stroke-width="5"/>`),
  },
  {
    id: 'hearts-trio',
    name: 'Little hearts',
    svg: s(
      `<g transform="translate(4 30) scale(.45)">${heart('#FFAFCC')}</g><g transform="translate(50 8) scale(.45)">${heart('#CDB4DB')}</g><g transform="translate(52 52) scale(.42)">${heart('#BDE0FE')}</g>`,
    ),
  },
  {
    id: 'sparkle',
    name: 'Sparkle',
    svg: s(`<path d="M50 6 C54 36 64 46 94 50 C64 54 54 64 50 94 C46 64 36 54 6 50 C36 46 46 36 50 6Z" fill="#FFF1B8"/>`),
  },
  {
    id: 'sparkles',
    name: 'Sparkles',
    svg: s(
      `<path d="M38 14 C41 36 48 43 70 46 C48 49 41 56 38 78 C35 56 28 49 6 46 C28 43 35 36 38 14Z" fill="#FFC8DD"/><path d="M76 56 C78 68 82 72 94 74 C82 76 78 80 76 92 C74 80 70 76 58 74 C70 72 74 68 76 56Z" fill="#BDE0FE"/><path d="M78 8 C79 16 82 19 90 20 C82 21 79 24 78 32 C77 24 74 21 66 20 C74 19 77 16 78 8Z" fill="#FFF1B8"/>`,
    ),
  },
  { id: 'star-yellow', name: 'Star', svg: s(star('#FFF1B8') + face(50, 52, 9)) },
  { id: 'star-pink', name: 'Pink star', svg: s(star('#FFC8DD')) },
  {
    id: 'bow',
    name: 'Bow',
    svg: s(
      `<path d="M50 50 L14 26 C6 22 4 30 6 40 L10 62 C12 72 18 74 26 70Z" fill="#FFAFCC"/><path d="M50 50 L86 26 C94 22 96 30 94 40 L90 62 C88 72 82 74 74 70Z" fill="#FFAFCC"/><path d="M44 54 L34 90 L44 84 L50 92 L52 56Z" fill="#FF8FB3"/><path d="M56 54 L66 90 L56 84 L50 92 L48 56Z" fill="#FF8FB3"/><rect x="40" y="40" width="20" height="20" rx="7" fill="#FFC8DD"/>`,
    ),
  },
  {
    id: 'bow-blue',
    name: 'Blue bow',
    svg: s(
      `<path d="M50 50 L14 26 C6 22 4 30 6 40 L10 62 C12 72 18 74 26 70Z" fill="#A2D2FF"/><path d="M50 50 L86 26 C94 22 96 30 94 40 L90 62 C88 72 82 74 74 70Z" fill="#A2D2FF"/><rect x="40" y="40" width="20" height="20" rx="7" fill="#BDE0FE"/>`,
    ),
  },
  {
    id: 'cat',
    name: 'Kitty',
    svg: s(
      `<path d="M16 40 L14 10 L38 26 Q50 22 62 26 L86 10 L84 40 Q92 54 86 68 Q74 90 50 90 Q26 90 14 68 Q8 54 16 40Z" fill="#FFFFFF"/><path d="M20 20 L22 32 L30 27Z" fill="#FFC8DD" stroke="none"/><path d="M80 20 L78 32 L70 27Z" fill="#FFC8DD" stroke="none"/>` +
        face(50, 56, 15) +
        `<path d="M4 58 H20 M6 68 L20 64 M96 58 H80 M94 68 L80 64" stroke-width="3"/>`,
    ),
  },
  {
    id: 'bunny',
    name: 'Bunny',
    svg: s(
      `<path d="M30 46 C22 30 20 6 30 4 C40 2 42 26 40 42Z" fill="#fff"/><path d="M70 46 C78 30 80 6 70 4 C60 2 58 26 60 42Z" fill="#fff"/><path d="M31 38 C27 26 27 12 31 10 C35 9 36 24 36 36Z" fill="#FFC8DD" stroke="none"/><path d="M69 38 C73 26 73 12 69 10 C65 9 64 24 64 36Z" fill="#FFC8DD" stroke="none"/><ellipse cx="50" cy="66" rx="36" ry="28" fill="#fff"/>` +
        face(50, 64, 14),
    ),
  },
  {
    id: 'bear',
    name: 'Bear',
    svg: s(
      `<circle cx="22" cy="28" r="14" fill="#E8C9A8"/><circle cx="78" cy="28" r="14" fill="#E8C9A8"/><circle cx="22" cy="28" r="6" fill="#FFC8DD" stroke="none"/><circle cx="78" cy="28" r="6" fill="#FFC8DD" stroke="none"/><ellipse cx="50" cy="58" rx="38" ry="34" fill="#E8C9A8"/><ellipse cx="50" cy="68" rx="14" ry="10" fill="#FFF8F0" stroke="none"/>` +
        face(50, 56, 16),
    ),
  },
  {
    id: 'cat-ears',
    name: 'Cat ears',
    svg: s(
      `<path d="M6 80 L18 18 L46 62Z" fill="#5A4A6B"/><path d="M94 80 L82 18 L54 62Z" fill="#5A4A6B"/><path d="M16 64 L21 32 L36 58Z" fill="#FFAFCC" stroke="none"/><path d="M84 64 L79 32 L64 58Z" fill="#FFAFCC" stroke="none"/>`,
    ),
  },
  {
    id: 'bunny-ears',
    name: 'Bunny ears',
    svg: s(
      `<path d="M28 94 C14 60 12 10 28 6 C44 2 44 58 40 94Z" fill="#fff"/><path d="M72 94 C86 60 88 10 72 6 C56 2 56 58 60 94Z" fill="#fff"/><path d="M30 80 C22 56 22 20 29 16 C36 14 36 54 35 80Z" fill="#FFC8DD" stroke="none"/><path d="M70 80 C78 56 78 20 71 16 C64 14 64 54 65 80Z" fill="#FFC8DD" stroke="none"/>`,
    ),
  },
  {
    id: 'blush',
    name: 'Blush',
    svg: s(
      `<ellipse cx="22" cy="50" rx="18" ry="11" fill="#FF8FB3" stroke="none" opacity=".55"/><ellipse cx="78" cy="50" rx="18" ry="11" fill="#FF8FB3" stroke="none" opacity=".55"/><path d="M12 48 l6 -6 M20 50 l6 -6 M28 52 l6 -6 M66 48 l6 -6 M74 50 l6 -6 M82 52 l6 -6" stroke="#FF6F9F" stroke-width="3"/>`,
    ),
  },
  {
    id: 'crown',
    name: 'Crown',
    svg: s(
      `<path d="M10 76 L6 30 L30 50 L50 18 L70 50 L94 30 L90 76Z" fill="#FFF1B8"/><rect x="10" y="74" width="80" height="12" rx="4" fill="#FFE08A"/><circle cx="50" cy="56" r="7" fill="#FFAFCC"/><circle cx="26" cy="62" r="5" fill="#BDE0FE"/><circle cx="74" cy="62" r="5" fill="#CDB4DB"/>`,
    ),
  },
  {
    id: 'cloud',
    name: 'Cloud',
    svg: s(
      `<path d="M24 78 C10 78 4 66 10 56 C6 42 20 32 32 38 C36 22 58 18 66 32 C80 28 92 40 88 54 C96 62 92 78 78 78Z" fill="#fff"/>` +
        face(50, 58, 12),
    ),
  },
  {
    id: 'rainbow',
    name: 'Rainbow',
    svg: s(
      `<path d="M8 78 A42 42 0 0 1 92 78" fill="none" stroke="#FFAFCC" stroke-width="10"/><path d="M20 78 A30 30 0 0 1 80 78" fill="none" stroke="#FFF1B8" stroke-width="10"/><path d="M32 78 A18 18 0 0 1 68 78" fill="none" stroke="#BDE0FE" stroke-width="10"/><ellipse cx="16" cy="80" rx="14" ry="9" fill="#fff"/><ellipse cx="84" cy="80" rx="14" ry="9" fill="#fff"/>`,
    ),
  },
  {
    id: 'moon',
    name: 'Moon',
    svg: s(
      `<path d="M62 8 A42 42 0 1 0 92 70 A34 34 0 1 1 62 8Z" fill="#FFF1B8"/>` +
        `<circle cx="38" cy="52" r="3.5" fill="${INK}" stroke="none"/><path d="M42 64 q6 4 10 -2" fill="none" stroke-width="3"/>`,
    ),
  },
  {
    id: 'flower',
    name: 'Flower',
    svg: s(
      [0, 72, 144, 216, 288]
        .map((a) => `<ellipse cx="50" cy="26" rx="16" ry="22" fill="#FFC8DD" transform="rotate(${a} 50 50)"/>`)
        .join('') + `<circle cx="50" cy="50" r="14" fill="#FFF1B8"/>`,
    ),
  },
  {
    id: 'cherry',
    name: 'Cherries',
    svg: s(
      `<path d="M30 68 Q40 30 62 10 M70 64 Q64 34 62 10" fill="none" stroke-width="4"/><path d="M62 10 Q78 6 86 18 Q72 24 62 10Z" fill="#C8F0DC"/><circle cx="28" cy="72" r="18" fill="#FF8FB3"/><circle cx="72" cy="70" r="18" fill="#FF8FB3"/><path d="M20 66 q3 -5 8 -5 M64 64 q3 -5 8 -5" stroke="#fff" fill="none"/>`,
    ),
  },
  {
    id: 'strawberry',
    name: 'Strawberry',
    svg: s(
      `<path d="M50 94 C20 80 12 50 22 34 C32 22 68 22 78 34 C88 50 80 80 50 94Z" fill="#FF8FB3"/><path d="M30 28 L38 12 L50 22 L62 12 L70 28 Q50 36 30 28Z" fill="#C8F0DC"/>` +
        [
          [36, 48],
          [58, 46],
          [46, 62],
          [66, 64],
          [34, 70],
          [52, 80],
        ]
          .map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="2" ry="3" fill="#FFF1B8" stroke="none"/>`)
          .join(''),
    ),
  },
  {
    id: 'butterfly',
    name: 'Butterfly',
    svg: s(
      `<path d="M48 48 C30 18 4 20 8 40 C10 54 30 56 48 52Z" fill="#CDB4DB"/><path d="M52 48 C70 18 96 20 92 40 C90 54 70 56 52 52Z" fill="#CDB4DB"/><path d="M48 54 C30 58 16 74 26 84 C36 92 46 74 48 58Z" fill="#FFC8DD"/><path d="M52 54 C70 58 84 74 74 84 C64 92 54 74 52 58Z" fill="#FFC8DD"/><rect x="46" y="36" width="8" height="40" rx="4" fill="${INK}" stroke="none"/><path d="M48 38 Q40 22 36 20 M52 38 Q60 22 64 20" fill="none" stroke-width="3"/>`,
    ),
  },
  {
    id: 'paw',
    name: 'Paw',
    svg: s(
      `<ellipse cx="50" cy="66" rx="24" ry="20" fill="#FFC8DD"/><ellipse cx="22" cy="42" rx="9" ry="12" fill="#FFC8DD"/><ellipse cx="40" cy="24" rx="9" ry="12" fill="#FFC8DD"/><ellipse cx="60" cy="24" rx="9" ry="12" fill="#FFC8DD"/><ellipse cx="78" cy="42" rx="9" ry="12" fill="#FFC8DD"/>`,
    ),
  },
  {
    id: 'music',
    name: 'Music',
    svg: s(
      `<path d="M38 74 V22 L82 12 V64" fill="none" stroke-width="6"/><path d="M38 22 L82 12 V26 L38 36Z" fill="${INK}"/><ellipse cx="28" cy="76" rx="13" ry="10" fill="#CDB4DB"/><ellipse cx="72" cy="66" rx="13" ry="10" fill="#CDB4DB"/>`,
    ),
  },
  {
    id: 'glasses',
    name: 'Heart shades',
    svg: s(
      `<g transform="translate(2 22) scale(.46)">${heart('#FF8FB3')}</g><g transform="translate(52 22) scale(.46)">${heart('#FF8FB3')}</g><path d="M42 38 Q50 32 58 38" fill="none"/><path d="M14 34 q4 -4 8 -2 M64 34 q4 -4 8 -2" stroke="#fff" fill="none" stroke-width="3"/>`,
    ),
  },
  {
    id: 'camera',
    name: 'Camera',
    svg: s(
      `<rect x="8" y="28" width="84" height="58" rx="14" fill="#BDE0FE"/><rect x="34" y="16" width="32" height="16" rx="6" fill="#A2D2FF"/><circle cx="50" cy="57" r="19" fill="#fff"/><circle cx="50" cy="57" r="10" fill="${INK}"/><circle cx="46" cy="53" r="3" fill="#fff" stroke="none"/><circle cx="78" cy="40" r="4" fill="#FFAFCC"/>`,
    ),
  },
  {
    id: 'letter',
    name: 'Love letter',
    svg: s(
      `<rect x="8" y="24" width="84" height="58" rx="8" fill="#FFF8F0"/><path d="M8 30 L50 60 L92 30" fill="none"/><g transform="translate(38 50) scale(.24)">${heart('#FF8FB3')}</g>`,
    ),
  },
  { id: 'cute', name: '“so cute!”', svg: bubble('so cute!', '#FFC8DD', 22) },
  { id: 'xoxo', name: '“xoxo”', svg: bubble('xoxo', '#CDB4DB', 28) },
  { id: 'omg', name: '“omg!”', svg: bubble('omg!', '#BDE0FE', 30) },
  { id: 'bestie', name: '“bestie”', svg: bubble('bestie', '#FFF1B8', 24) },
  { id: 'yay', name: '“yay!”', svg: bubble('yay!', '#C8F0DC', 30) },
  { id: 'love', name: '“luv u”', svg: bubble('luv u', '#FFAFCC', 26) },
]

export const stickerUrl = (st: Sticker) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(st.svg)}`

const imageCache = new Map<string, Promise<HTMLImageElement>>()

/** Loads a sticker as a raster-ready image (SVG rendered at a large size so it stays sharp). */
export function loadStickerImage(st: Sticker): Promise<HTMLImageElement> {
  let p = imageCache.get(st.id)
  if (!p) {
    p = new Promise((resolve, reject) => {
      const img = new Image()
      img.width = img.height = 400
      img.onload = () => resolve(img)
      img.onerror = reject
      const sized = st.svg.replace('viewBox="0 0 100 100"', 'viewBox="0 0 100 100" width="400" height="400"')
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sized)}`
    })
    imageCache.set(st.id, p)
  }
  return p
}
