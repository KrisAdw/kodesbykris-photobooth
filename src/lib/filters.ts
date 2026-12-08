/**
 * Filter catalogue. Each filter is a GLSL `effect(p)` function run by the
 * WebGL renderer in src/lib/gl; helpers (sat, con, temp, splitTone, blur…)
 * come from src/lib/gl/common.ts. GLSL ES 1.0: write every number as a float.
 */

export type FilterCategory = 'basic' | 'retro' | 'korean' | 'cinematic' | 'artistic' | 'fun'
export type FilterId = string

export type Filter = {
  id: FilterId
  name: string
  category: FilterCategory
  glsl: string
  /** moves over time in the live preview (grain, VHS, glitch) */
  animated?: boolean
}

export const CATEGORIES: { id: FilterCategory; name: string }[] = [
  { id: 'basic', name: 'Basic' },
  { id: 'retro', name: 'Retro' },
  { id: 'korean', name: 'Korean' },
  { id: 'cinematic', name: 'Cinematic' },
  { id: 'artistic', name: 'Artistic' },
  { id: 'fun', name: 'Fun' },
]

/** Colour filters: `c` starts as the pixel, the body adjusts it. */
const fx = (body: string) => `vec3 effect(vec2 p) {\n  vec3 c = tex(p);\n  ${body}\n  return c;\n}`
/** Filters that need full control (distortions etc.). */
const raw = (body: string) => `vec3 effect(vec2 p) {\n  ${body}\n}`

const CREAM = 'vec3(1.0, 0.96, 0.9)'

export const FILTERS: Filter[] = [
  /* ---------- Basic ---------- */
  { id: 'original', name: 'Original', category: 'basic', glsl: fx('') },
  { id: 'bright', name: 'Bright', category: 'basic', glsl: fx('c = c * 1.12 + 0.03; c = sat(c, 1.05);') },
  {
    id: 'soft',
    name: 'Soft',
    category: 'basic',
    glsl: fx('c = mix(c, blur(p, 0.004), 0.3); c = con(c, 0.88); c = sat(c, 0.92); c += 0.03;'),
  },
  { id: 'warm', name: 'Warm', category: 'basic', glsl: fx('c = temp(c, 0.7); c = sat(c, 1.05);') },
  { id: 'cool', name: 'Cool', category: 'basic', glsl: fx('c = temp(c, -0.7); c = sat(c, 0.98);') },
  {
    id: 'contrast',
    name: 'High Contrast',
    category: 'basic',
    glsl: fx('c = scurve(c, 0.6); c = con(c, 1.2); c = sat(c, 1.12);'),
  },

  /* ---------- Vintage & Retro ---------- */
  {
    id: 'vintage',
    name: 'Vintage Film',
    category: 'retro',
    animated: true,
    glsl: fx(`
      c = mix(c, gradMap3(luma(c), vec3(0.2, 0.13, 0.08), vec3(0.68, 0.52, 0.38), vec3(1.0, 0.95, 0.85)), 0.25);
      c = con(c, 0.92); c = sat(c, 0.85); c = fade(c, 0.1, ${CREAM}); c = temp(c, 0.3);
      c = vignette(c, p, 0.35); c = addGrain(c, p, 0.08);`),
  },
  {
    id: 'portrait400',
    name: 'Portrait 400',
    category: 'retro',
    animated: true,
    glsl: fx(`
      c = temp(c, 0.3); c = sat(c, 0.9);
      c = splitTone(c, vec3(0.45, 0.5, 0.53), vec3(0.57, 0.5, 0.45), 0.5);
      c = fade(c, 0.05, ${CREAM}); c = con(c, 0.95); c = addGrain(c, p, 0.04);`),
  },
  {
    id: 'greenfilm',
    name: 'Green Film',
    category: 'retro',
    animated: true,
    glsl: fx(`
      c = splitTone(c, vec3(0.43, 0.55, 0.5), vec3(0.52, 0.52, 0.47), 0.6);
      c = sat(c, 1.05); c = con(c, 1.08); c = addGrain(c, p, 0.04);`),
  },
  {
    id: 'instant',
    name: 'Instant',
    category: 'retro',
    glsl: fx(`
      c = fade(c, 0.12, vec3(0.98, 0.95, 0.85)); c = sat(c, 0.85); c = con(c, 0.92);
      c = splitTone(c, vec3(0.44, 0.52, 0.55), vec3(0.56, 0.52, 0.44), 0.45);
      c = vignette(c, p, 0.25);`),
  },
  {
    id: 'disposable',
    name: 'Disposable',
    category: 'retro',
    animated: true,
    glsl: fx(`
      c = c * 1.06 + 0.02; c = sat(c, 1.25); c = temp(c, 0.45); c = tint(c, vec3(0.75, 0.9, 0.6), 0.04);
      c = con(c, 1.1); c = vignette(c, p, 0.5); c = addGrain(c, p, 0.12);`),
  },
  {
    id: 'flash90s',
    name: '90s Flash',
    category: 'retro',
    animated: true,
    glsl: fx(`
      vec2 d = (p - vec2(0.5, 0.42)) * vec2(aspect(), 1.0);
      c *= 1.0 + 0.22 * (1.0 - smoothstep(0.0, 0.6, length(d)));
      c = con(c, 1.15); c = sat(c, 1.1);
      c = splitTone(c, vec3(0.44, 0.47, 0.58), vec3(0.52, 0.5, 0.48), 0.4);
      c = vignette(c, p, 0.45); c = addGrain(c, p, 0.05);`),
  },
  {
    id: 'retrojapan',
    name: 'Retro Japan',
    category: 'retro',
    animated: true,
    glsl: fx(`
      c = splitTone(c, vec3(0.44, 0.5, 0.58), vec3(0.58, 0.5, 0.5), 0.6);
      c = fade(c, 0.08, vec3(0.95, 0.92, 0.95)); c = sat(c, 0.85); c = addGrain(c, p, 0.06);`),
  },
  {
    id: 'lightleak',
    name: 'Light Leak',
    category: 'retro',
    animated: true,
    glsl: fx('c = temp(c, 0.2); c = screen(c, lightLeak(p, 0.8)); c = addGrain(c, p, 0.04);'),
  },
  {
    id: 'grainy',
    name: 'Grainy Film',
    category: 'retro',
    animated: true,
    glsl: fx('c = con(c, 1.05); c = sat(c, 0.9); c = addGrain(c, p, 0.22);'),
  },

  /* ---------- Korean & Aesthetic ---------- */
  {
    id: 'koreansoft',
    name: 'Korean Soft',
    category: 'korean',
    glsl: fx(`
      c = mix(c, blur(p, 0.003), 0.35); c = c * 1.06 + 0.02; c = con(c, 0.9); c = sat(c, 0.9);
      c = tint(c, vec3(1.0, 0.85, 0.88), 0.05); c = fade(c, 0.04, ${CREAM});`),
  },
  {
    id: 'seoulmood',
    name: 'Seoul Mood',
    category: 'korean',
    glsl: fx(`
      c = sat(c, 0.78); c = con(c, 0.92); c = temp(c, -0.25);
      c = splitTone(c, vec3(0.46, 0.49, 0.55), vec3(0.5, 0.5, 0.5), 0.5); c = fade(c, 0.06, vec3(0.85, 0.86, 0.9));`),
  },
  {
    id: 'pastel',
    name: 'Pastel',
    category: 'korean',
    glsl: fx('c = sat(c, 0.75); c = c * 1.08; c = con(c, 0.85); c = tint(c, vec3(0.82, 0.72, 0.86), 0.1);'),
  },
  {
    id: 'dreamy',
    name: 'Dreamy',
    category: 'korean',
    glsl: fx('c = screen(c, blur(p, 0.012) * 0.5); c = c * 1.04; c = sat(c, 0.95); c = tint(c, vec3(1.0, 0.82, 0.9), 0.05);'),
  },
  {
    id: 'peachy',
    name: 'Peachy',
    category: 'korean',
    glsl: fx('c = temp(c, 0.35); c = tint(c, vec3(1.0, 0.75, 0.63), 0.12); c = sat(c, 1.08); c = c * 1.05;'),
  },
  {
    id: 'milky',
    name: 'Milky',
    category: 'korean',
    glsl: fx(`c = c * 1.15; c = con(c, 0.85); c = sat(c, 0.85); c = fade(c, 0.12, ${CREAM});`),
  },
  {
    id: 'softglow',
    name: 'Soft Glow',
    category: 'korean',
    glsl: fx('c = screen(c, blur(p, 0.008) * 0.35); c = c * 1.06; c = con(c, 0.95); c = tint(c, vec3(1.0, 0.78, 0.87), 0.05);'),
  },
  {
    id: 'sakura',
    name: 'Sakura',
    category: 'korean',
    glsl: fx('c = screen(c, blur(p, 0.008) * 0.2); c = sat(c, 1.1); c = tint(c, vec3(1.0, 0.69, 0.8), 0.14); c = c * 1.06;'),
  },

  /* ---------- Cinematic ---------- */
  {
    id: 'tealorange',
    name: 'Teal & Orange',
    category: 'cinematic',
    glsl: fx('c = splitTone(c, vec3(0.36, 0.53, 0.58), vec3(0.64, 0.5, 0.38), 0.9); c = con(c, 1.12); c = sat(c, 1.05);'),
  },
  {
    id: 'moody',
    name: 'Moody',
    category: 'cinematic',
    glsl: fx(`
      c = sat(c, 0.7); c = con(c, 1.15); c *= 0.9; c = temp(c, -0.15);
      c = fade(c, 0.06, vec3(0.2, 0.24, 0.22)); c = vignette(c, p, 0.45);`),
  },
  {
    id: 'noir',
    name: 'Noir',
    category: 'cinematic',
    animated: true,
    glsl: fx('c = vec3(luma(c)); c = scurve(c, 0.8); c = con(c, 1.12); c = vignette(c, p, 0.55); c = addGrain(c, p, 0.08);'),
  },
  {
    id: 'goldenhour',
    name: 'Golden Hour',
    category: 'cinematic',
    glsl: fx(`
      c = temp(c, 0.7); c = mix(c, c * vec3(1.0, 0.82, 0.55) + 0.1, 0.25 * luma(c));
      c = screen(c, blur(p, 0.01) * vec3(0.25, 0.15, 0.05)); c = sat(c, 1.1); c *= 1.04;`),
  },
  {
    id: 'sunsetglow',
    name: 'Sunset Glow',
    category: 'cinematic',
    glsl: fx('c = screen(c, mix(vec3(0.95, 0.35, 0.55), vec3(1.0, 0.6, 0.25), p.y) * 0.32); c = sat(c, 1.1); c = con(c, 1.05);'),
  },

  /* ---------- Artistic ---------- */
  {
    id: 'bw',
    name: 'Black & White',
    category: 'artistic',
    animated: true,
    glsl: fx('c = vec3(luma(c)); c = con(c, 1.15); c *= 1.05; c = addGrain(c, p, 0.06);'),
  },
  {
    id: 'sepia',
    name: 'Sepia',
    category: 'artistic',
    animated: true,
    glsl: fx(
      'c = gradMap3(luma(c), vec3(0.18, 0.11, 0.06), vec3(0.66, 0.5, 0.34), vec3(1.0, 0.95, 0.85)); c = addGrain(c, p, 0.03);',
    ),
  },
  {
    id: 'duotone',
    name: 'Duotone',
    category: 'artistic',
    glsl: fx('c = gradMap(clamp((luma(c) - 0.5) * 1.15 + 0.5, 0.0, 1.0), vec3(0.24, 0.1, 0.45), vec3(1.0, 0.62, 0.76));'),
  },
  {
    id: 'cyberpunk',
    name: 'Cyberpunk',
    category: 'artistic',
    glsl: fx(`
      c = mix(c, gradMap3(luma(c), vec3(0.12, 0.02, 0.28), vec3(0.95, 0.2, 0.65), vec3(0.45, 0.95, 1.0)), 0.55);
      c = con(c, 1.15); c = sat(c, 1.3);`),
  },
  {
    id: 'vhs',
    name: 'VHS',
    category: 'artistic',
    animated: true,
    glsl: raw(`
      float wob = sin(p.y * 40.0 + u_time * 2.0) * 0.0015 + (hash(vec2(floor(p.y * 90.0), floor(u_time * 8.0) + u_seed)) - 0.5) * 0.002;
      vec2 q = p + vec2(wob, 0.0);
      vec3 c = vec3(tex(q + vec2(0.004, 0.0)).r, tex(q).g, tex(q - vec2(0.004, 0.0)).b);
      c = mix(c, blur(q, 0.002), 0.4);
      c *= 0.94 + 0.06 * sin(p.y * 360.0 * 3.14159);
      c = sat(c, 1.15); c = con(c, 1.05); c = addGrain(c, p, 0.06);
      return c;`),
  },
  {
    id: 'dreamcore',
    name: 'Dreamcore',
    category: 'artistic',
    glsl: fx(`
      c = screen(c, blur(p, 0.015) * 0.6); c = sat(c, 1.3); c = tint(c, vec3(0.75, 0.85, 1.0), 0.1);
      vec2 d = (p - 0.5) * vec2(aspect(), 1.0) / max(aspect(), 1.0);
      c = mix(c, vec3(1.0, 0.97, 1.0), 0.35 * smoothstep(0.3, 0.8, length(d) * 1.1));`),
  },

  /* ---------- Fun ---------- */
  {
    id: 'fisheye',
    name: 'Fish Eye',
    category: 'fun',
    glsl: raw(`
      vec2 d = (p - 0.5) * vec2(aspect(), 1.0);
      float r2 = dot(d, d);
      vec2 q = 0.5 + d * (0.55 + 0.9 * r2) / vec2(aspect(), 1.0);
      vec3 c = tex(q);
      return vignette(c, p, 0.6);`),
  },
  {
    id: 'miniature',
    name: 'Miniature',
    category: 'fun',
    glsl: fx('c = mix(c, blur(p, 0.012), smoothstep(0.1, 0.38, abs(p.y - 0.5))); c = sat(c, 1.35); c = con(c, 1.1);'),
  },
  {
    id: 'mirror',
    name: 'Mirror',
    category: 'fun',
    glsl: raw('return tex(vec2(p.x < 0.5 ? p.x : 1.0 - p.x, p.y));'),
  },
  {
    id: 'rgbsplit',
    name: 'RGB Split',
    category: 'fun',
    glsl: raw('return vec3(tex(p + vec2(0.01, 0.0)).r, tex(p).g, tex(p - vec2(0.01, 0.004)).b);'),
  },
  {
    id: 'glitch',
    name: 'Glitch',
    category: 'fun',
    animated: true,
    glsl: raw(`
      float row = floor(p.y * 26.0);
      float n = hash(vec2(row, floor(u_time * 5.0) + u_seed * 7.0));
      vec2 q = p + vec2(n > 0.78 ? (n - 0.78) * 0.5 : 0.0, 0.0);
      vec3 c = vec3(tex(q + vec2(0.008, 0.0)).r, tex(q).g, tex(q - vec2(0.008, 0.0)).b);
      if (n > 0.95) c = vec3(c.b, c.r, c.g);
      return c;`),
  },
  {
    id: 'pixelate',
    name: 'Pixelate',
    category: 'fun',
    glsl: raw('vec2 cells = vec2(56.0 * aspect(), 56.0); return posterize(tex((floor(p * cells) + 0.5) / cells), 12.0);'),
  },
  {
    id: 'sketch',
    name: 'Sketch',
    category: 'fun',
    animated: true,
    glsl: raw(`
      float e = sobel(p, 0.0018);
      float l = luma(blur(p, 0.003));
      float ink = (1.0 - smoothstep(0.08, 0.4, e)) * mix(0.72, 1.0, smoothstep(0.15, 0.75, l));
      return addGrain(vec3(0.98, 0.96, 0.93) * ink, p, 0.03);`),
  },
  {
    id: 'cartoon',
    name: 'Cartoon',
    category: 'fun',
    glsl: raw(`
      vec3 c = posterize(sat(blur(p, 0.003), 1.35), 6.0);
      float e = sobel(p, 0.0022);
      return c * (1.0 - smoothstep(0.25, 0.5, e) * 0.85);`),
  },
]

/** Ids used by older versions (saved in people's preferences). */
const ALIASES: Record<string, FilterId> = { normal: 'original', lilac: 'pastel', milk: 'milky' }

export const resolveFilterId = (id: string | undefined): FilterId => {
  const a = ALIASES[id ?? ''] ?? id
  return FILTERS.some((f) => f.id === a) ? a! : 'original'
}

export const getFilter = (id: FilterId) => FILTERS.find((f) => f.id === resolveFilterId(id))!
