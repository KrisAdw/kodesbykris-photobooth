/**
 * GLSL shared by every filter (WebGL1 / GLSL ES 1.0, so every literal is a float).
 *
 * Coordinates: `p` is the output position, 0..1 from the top-left. `tex(p)`
 * samples the source through the cover-crop and mirror, so distortion filters
 * can simply sample somewhere else. Sizes such as blur radii are fractions of
 * the image height, so a filter looks the same in a thumbnail and the export.
 */
export const COMMON = /* glsl */ `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform sampler2D u_img;
uniform vec2 u_res;        // output size in pixels
uniform vec4 u_crop;       // source sub-rect: offset.xy, scale.zw
uniform float u_mirror;    // 1.0 = flip horizontally
uniform float u_strength;  // 0..1, blend between original and filtered
uniform float u_time;      // seconds (animated filters), 0 for stills
uniform float u_seed;      // per-photo seed for grain / glitch

varying vec2 v_pos;

float aspect() { return u_res.x / u_res.y; }

vec3 tex(vec2 p) {
  p = clamp(p, 0.0, 1.0);
  if (u_mirror > 0.5) p.x = 1.0 - p.x;
  return texture2D(u_img, u_crop.xy + p * u_crop.zw).rgb;
}

float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec3 sat(vec3 c, float s) { return mix(vec3(luma(c)), c, s); }
vec3 con(vec3 c, float k) { return (c - 0.5) * k + 0.5; }
vec3 screen(vec3 a, vec3 b) { return 1.0 - (1.0 - a) * (1.0 - b); }
vec3 scurve(vec3 c, float amt) { return mix(c, c * c * (3.0 - 2.0 * c), amt); }
vec3 posterize(vec3 c, float n) { return floor(c * n + 0.5) / n; }

// Warm (+) / cool (-) white balance.
vec3 temp(vec3 c, float t) { return c + vec3(0.09, 0.02, -0.09) * t; }
// Blend toward a colour.
vec3 tint(vec3 c, vec3 col, float a) { return mix(c, col, a); }
// Lift the blacks toward a colour (faded film).
vec3 fade(vec3 c, float f, vec3 lift) { return lift * f + c * (1.0 - f); }
// Colour the shadows and highlights separately; colours are centred on 0.5 (= no change).
vec3 splitTone(vec3 c, vec3 shadows, vec3 highlights, float amt) {
  float l = luma(c);
  vec3 t = mix(shadows, highlights, smoothstep(0.15, 0.85, l));
  return c + (t - 0.5) * amt;
}
vec3 gradMap(float l, vec3 a, vec3 b) { return mix(a, b, l); }
vec3 gradMap3(float l, vec3 a, vec3 b, vec3 c) {
  return l < 0.5 ? mix(a, b, l * 2.0) : mix(b, c, (l - 0.5) * 2.0);
}

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
// Film grain on a fixed ~720-line grid so it looks alike at every size.
float grain(vec2 p) {
  vec2 g = floor(p * vec2(720.0 * aspect(), 720.0));
  return hash(g + u_seed * 17.31 + floor(u_time * 24.0) * 3.7) - 0.5;
}
// Smaller outputs average the grain away, like shrinking a real film scan.
vec3 addGrain(vec3 c, vec2 p, float amt) { return c + grain(p) * amt * clamp(sqrt(u_res.y / 720.0), 0.3, 1.0); }

vec3 vignette(vec3 c, vec2 p, float amt) {
  vec2 d = (p - 0.5) * vec2(aspect(), 1.0) / max(aspect(), 1.0);
  return c * (1.0 - amt * smoothstep(0.25, 0.75, length(d) * 1.1));
}

// 13-tap disc blur; r is a fraction of the image height.
vec3 blur(vec2 p, float r) {
  vec2 s = vec2(r / aspect(), r);
  vec3 acc = tex(p) * 2.0;
  acc += tex(p + s * vec2(1.0, 0.0)) + tex(p + s * vec2(-1.0, 0.0));
  acc += tex(p + s * vec2(0.0, 1.0)) + tex(p + s * vec2(0.0, -1.0));
  acc += tex(p + s * vec2(0.7, 0.7)) + tex(p + s * vec2(-0.7, 0.7));
  acc += tex(p + s * vec2(0.7, -0.7)) + tex(p + s * vec2(-0.7, -0.7));
  acc += tex(p + s * vec2(0.5, 0.0)) + tex(p + s * vec2(-0.5, 0.0));
  acc += tex(p + s * vec2(0.0, 0.5)) + tex(p + s * vec2(0.0, -0.5));
  return acc / 14.0;
}

// Edge strength of the luma (Sobel); d is the step as a fraction of the height.
float sobel(vec2 p, float d) {
  vec2 s = vec2(d / aspect(), d);
  float tl = luma(tex(p + s * vec2(-1.0, -1.0)));
  float t  = luma(tex(p + s * vec2( 0.0, -1.0)));
  float tr = luma(tex(p + s * vec2( 1.0, -1.0)));
  float l  = luma(tex(p + s * vec2(-1.0,  0.0)));
  float r  = luma(tex(p + s * vec2( 1.0,  0.0)));
  float bl = luma(tex(p + s * vec2(-1.0,  1.0)));
  float b  = luma(tex(p + s * vec2( 0.0,  1.0)));
  float br = luma(tex(p + s * vec2( 1.0,  1.0)));
  float gx = -tl - 2.0 * l - bl + tr + 2.0 * r + br;
  float gy = -tl - 2.0 * t - tr + bl + 2.0 * b + br;
  return length(vec2(gx, gy));
}

// Warm light leaks coming in from the edges.
vec3 lightLeak(vec2 p, float amt) {
  vec3 a = vec3(1.0, 0.42, 0.18) * smoothstep(0.55, 0.0, distance(p, vec2(-0.05, 0.15)));
  vec3 b = vec3(1.0, 0.3, 0.5) * smoothstep(0.5, 0.0, distance(p, vec2(1.05, 0.85)));
  vec3 c = vec3(1.0, 0.8, 0.35) * smoothstep(0.35, 0.0, distance(p, vec2(0.95, 0.05))) * 0.6;
  return (a + b + c) * amt;
}
`
