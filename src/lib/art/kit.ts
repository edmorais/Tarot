// Vector art kit shared by the original decks. Everything is drawn in a local box
// centred on (0,0), roughly ±120 units, using four style classes that each
// deck styles differently:
//   ln – line only          fl – main filled shape
//   hl – secondary fill     ac – solid accent
// Celestial renders these as gold line art; Art Nouveau as inked pastel glass.

// Celestial adds fg (an engraved figure); Art Nouveau adds natural colours, named below.

/** tn (thin rule), pa (pale panel) and gd (gold leaf) are used by the frames only; vn is a fine vein or engraving line */
export type Cls =
  | 'ln' | 'fl' | 'hl' | 'ac' | 'tn' | 'pa' | 'gd' | 'vn' | 'fg'
  // leaf, dark leaf, rose, blush, red, white, yellow, orange, violet, blue, brown, steel, plum
  | 'lf' | 'dk' | 'ro' | 'bh' | 're' | 'wh' | 'ye' | 'or' | 'vi' | 'bl' | 'br' | 'st2' | 'pl';
type P = [number, number];

const n = (v: number) => +v.toFixed(1);
const pts = (ps: P[]) => ps.map(([x, y]) => `${n(x)},${n(y)}`).join(' ');

export const g = (inner: string, t = '') => `<g${t ? ` transform="${t}"` : ''}>${inner}</g>`;
export const circle = (cx: number, cy: number, r: number, c: Cls = 'ln') => `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" class="${c}"/>`;
export const ellipse = (cx: number, cy: number, rx: number, ry: number, c: Cls = 'ln', rot = 0) =>
  `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}" class="${c}"${rot ? ` transform="rotate(${n(rot)} ${n(cx)} ${n(cy)})"` : ''}/>`;
export const line = (x1: number, y1: number, x2: number, y2: number, c: Cls = 'ln') =>
  `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" class="${c}"/>`;
export const path = (d: string, c: Cls = 'ln') => `<path d="${d}" class="${c}"/>`;
export const poly = (ps: P[], c: Cls = 'fl') => `<polygon points="${pts(ps)}" class="${c}"/>`;
export const polyline = (ps: P[], c: Cls = 'ln') => `<polyline points="${pts(ps)}" class="${c}"/>`;
export const rect = (x: number, y: number, w: number, h: number, c: Cls = 'fl', r = 0) =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"${r ? ` rx="${r}"` : ''} class="${c}"/>`;

export function starPts(cx: number, cy: number, r: number, inner = 0.42, points = 8, rot = -90): P[] {
  const out: P[] = [];
  for (let i = 0; i < points * 2; i++) {
    const a = ((i / (points * 2)) * 360 + rot) * (Math.PI / 180);
    const rr = i % 2 ? r * inner : r;
    out.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  return out;
}
export const star = (cx: number, cy: number, r: number, c: Cls = 'ac', points = 8, inner = 0.42, rot = -90) =>
  poly(starPts(cx, cy, r, inner, points, rot), c);

export function rays(cx: number, cy: number, r1: number, r2: number, count: number, c: Cls = 'ln', alt = 0, offset = 0) {
  let s = '';
  for (let i = 0; i < count; i++) {
    const a = ((i / count) * 360 + offset) * (Math.PI / 180);
    const r = alt && i % 2 ? r2 - alt : r2;
    s += line(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, cx + Math.cos(a) * r, cy + Math.sin(a) * r, c);
  }
  return s;
}

/** rays over the upper half only, as for a sun on the horizon */
export function halfRays(cx: number, cy: number, r1: number, r2: number, count: number) {
  let s = '';
  for (let i = 0; i < count; i++) {
    const a = Math.PI + ((i + 0.5) / count) * Math.PI;
    const r = i % 2 ? r2 - 6 : r2;
    s += line(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 'ln');
  }
  return s;
}

export function petals(cx: number, cy: number, dist: number, len: number, w: number, count: number, c: Cls = 'fl', offset = 0) {
  let s = '';
  for (let i = 0; i < count; i++) {
    const a = (i / count) * 360 + offset;
    const rad = (a * Math.PI) / 180;
    s += ellipse(cx + Math.cos(rad) * dist, cy + Math.sin(rad) * dist, len, w, c, a);
  }
  return s;
}

export const rose = (cx: number, cy: number, r: number) =>
  petals(cx, cy, r * 0.55, r * 0.55, r * 0.38, 5, 'fl', -90) + circle(cx, cy, r * 0.32, 'ac');

export function crescent(cx: number, cy: number, r: number, c: Cls = 'fl', dir = 1) {
  // outer arc then inner arc, horns pointing right when dir = 1
  const t = r * 0.62;
  return path(
    `M${n(cx + dir * r * 0.35)} ${n(cy - r * 0.94)} A${n(r)} ${n(r)} 0 1 ${dir > 0 ? 0 : 1} ${n(cx + dir * r * 0.35)} ${n(cy + r * 0.94)} A${n(t * 1.25)} ${n(t * 1.25)} 0 1 ${dir > 0 ? 1 : 0} ${n(cx + dir * r * 0.35)} ${n(cy - r * 0.94)}Z`,
    c,
  );
}

export function leaf(x: number, y: number, len: number, angle: number, c: Cls = 'hl') {
  const r = (angle * Math.PI) / 180;
  const tx = x + Math.cos(r) * len, ty = y + Math.sin(r) * len;
  const nx = -Math.sin(r) * len * 0.32, ny = Math.cos(r) * len * 0.32;
  const mx = (x + tx) / 2, my = (y + ty) / 2;
  return path(`M${n(x)} ${n(y)} Q${n(mx + nx)} ${n(my + ny)} ${n(tx)} ${n(ty)} Q${n(mx - nx)} ${n(my - ny)} ${n(x)} ${n(y)}Z`, c);
}

/** A point on a smooth outline; a third value of 1 makes it a sharp corner. */
export type Pt = [number, number, 1?];

/** Path data for a smooth curve through the points (Catmull-Rom as cubic Béziers). */
export function smoothD(ps: Pt[], closed: boolean, move = true) {
  const N = ps.length;
  const at = (i: number) => (closed ? ps[(i + N) % N] : ps[Math.max(0, Math.min(N - 1, i))]);
  const tan = (i: number): P => (at(i)[2] ? [0, 0] : [(at(i + 1)[0] - at(i - 1)[0]) / 6, (at(i + 1)[1] - at(i - 1)[1]) / 6]);
  let d = move ? `M${n(ps[0][0])} ${n(ps[0][1])}` : '';
  for (let i = 0; i < (closed ? N : N - 1); i++) {
    const a = at(i), b = at(i + 1), ta = tan(i), tb = tan(i + 1);
    d += `C${n(a[0] + ta[0])} ${n(a[1] + ta[1])} ${n(b[0] - tb[0])} ${n(b[1] - tb[1])} ${n(b[0])} ${n(b[1])}`;
  }
  return closed ? d + 'Z' : d;
}
/** A smooth closed shape. */
export const blob = (ps: Pt[], c: Cls = 'fl') => path(smoothD(ps, true), c);
/** A smooth open line. */
export const curve = (ps: Pt[], c: Cls = 'ln') => path(smoothD(ps, false), c);
/** A shape symmetric about x = 0, given its right half from top to bottom. */
export const symBlob = (right: Pt[], c: Cls = 'fl') =>
  blob([...right, ...right.filter(([x]) => x > 0.01).reverse().map(([x, y, k]) => (k ? [-x, y, 1] : [-x, y]) as Pt)], c);
/** The drawing and its mirror image about x = 0. */
export const mirrored = (s: string) => s + g(s, 'scale(-1 1)');

/**
 * A petal or leaf growing up from (0,0): `len` long, `w` at its half-width, its tip swept sideways by `bend`.
 * peak: where it is widest (0 base, 1 tip). veins: 1 runs along a petal, 2 branches like a leaf.
 */
export function blade(len: number, w: number, bend = 0, c: Cls = 'hl', { peak = 0.5, veins = 0 as 0 | 1 | 2 } = {}) {
  const k = Math.log(0.5) / Math.log(peak);
  const axis = (t: number, off: number): Pt => {
    const u = 1 - t, cx = bend * 0.08, cy = -len * 0.55;
    const x = 2 * u * t * cx + t * t * bend, y = 2 * u * t * cy - t * t * len;
    const dx = 2 * u * cx + 2 * t * (bend - cx), dy = 2 * u * cy + 2 * t * (-len - cy), l = Math.hypot(dx, dy) || 1;
    const half = off * w * Math.sin(Math.PI * t ** k);
    return [x - (dy / l) * half, y + (dx / l) * half];
  };
  const T = [0.14, 0.32, 0.5, 0.68, 0.86];
  const base: Pt = [0, 0, 1], tip: Pt = [bend, -len, 1];
  let s = blob([base, ...T.map((t) => axis(t, 1)), tip, ...[...T].reverse().map((t) => axis(t, -1))], c);
  if (veins) s += curve([[0, 0], axis(0.3, 0), axis(0.6, 0), axis(veins === 1 ? 0.8 : 0.94, 0)], 'vn');
  if (veins === 1) for (const o of [-0.5, 0.5]) s += curve([axis(0.12, o), axis(0.4, o), axis(0.7, o)], 'vn');
  if (veins === 2)
    for (const t of [0.18, 0.36, 0.54, 0.7]) for (const o of [-0.78, 0.78]) {
      const [x1, y1] = axis(t, 0), [x2, y2] = axis(Math.min(t + 0.16, 0.95), o);
      s += line(x1, y1, x2, y2, 'vn');
    }
  return s;
}

/** A ring of blades around a centre. */
export function ring(count: number, r: number, draw: (i: number) => string, offset = 0) {
  let s = '';
  for (let i = 0; i < count; i++) s += g(draw(i), `rotate(${n((i / count) * 360 + offset)}) translate(0 ${n(-r)})`);
  return s;
}

// ───────────────────────── suits ─────────────────────────
// Each suit symbol is ~100 units tall, centred on the origin.

export function wand(wood: Cls = 'fl', green: Cls = 'hl', bud: Cls = 'ac'): string {
  const lf = (x: number, y: number, len: number, rot: number) => g(blade(len, len * 0.24, len * 0.18, green, { veins: 2 }), `translate(${x} ${y}) rotate(${rot})`);
  return (
    lf(3, -6, 30, 48) + lf(-3, 14, 28, -52) + lf(3, 32, 22, 56) + lf(-2, -26, 20, -44) +
    // a cut branch, a little uneven
    blob([[-6, 50], [-5, 26], [-7, 8], [-4.5, -16], [-6, -40], [0, -47], [6, -40], [4, -20], [6.5, 4], [4.5, 24], [6, 50], [0, 53]], wood) +
    curve([[-1, 44], [1, 20], [-1, -4], [1, -34]], 'vn') +
    star(0, -56, 11, bud, 4, 0.35)
  );
}

export function cup(metal: Cls = 'fl', inside: Cls = 'hl', gem: Cls = 'ac'): string {
  return (
    path('M-33 -38 C-34 -6 -20 10 -5 14 L5 14 C20 10 34 -6 33 -38Z', metal) +
    ellipse(0, -38, 33, 7, inside) +
    path('M-30 -20 Q0 -8 30 -20', 'vn') + path('M-27 -11 Q0 2 27 -11', 'vn') +
    path('M-4 14 Q-3 28 -8 36 L8 36 Q3 28 4 14Z', metal) + ellipse(0, 22, 9, 4.5, inside) +
    path('M-25 47 Q-22 37 -8 36 L8 36 Q22 37 25 47 Q0 54 -25 47Z', metal) +
    star(0, -2, 7, gem, 4, 0.4)
  );
}

export function sword(steel: Cls = 'fl', hilt: Cls = 'hl', gem: Cls = 'ac'): string {
  return (
    poly([[0, -60], [6.5, -46], [5.5, 18], [-5.5, 18], [-6.5, -46]], steel) +
    line(0, -48, 0, 12, 'vn') +
    path('M-27 14 Q-24 22 0 18 Q24 22 27 14 Q30 26 18 27 L-18 27 Q-30 26 -27 14Z', hilt) +
    rect(-3.5, 27, 7, 18, steel) + line(-3.5, 33, 3.5, 31, 'vn') + line(-3.5, 39, 3.5, 37, 'vn') +
    circle(0, 50, 6, hilt) + circle(0, 50, 2.4, gem) + circle(0, 22, 2.4, gem)
  );
}

export function pentacle(gold: Cls = 'fl', inner: Cls = 'hl', gem: Cls = 'ac'): string {
  const p = starPts(0, 0, 33, 0.382, 5, -90);
  const outer = [0, 2, 4, 6, 8].map((i) => p[i]);
  const pentagram = [outer[0], outer[2], outer[4], outer[1], outer[3], outer[0]];
  return circle(0, 0, 45, gold) + circle(0, 0, 38, 'tn') + poly(p, inner) + polyline(pentagram, 'tn') +
    [0, 1, 2, 3, 4].map((i) => { const a = ((i * 72 - 54) * Math.PI) / 180; return circle(Math.cos(a) * 27, Math.sin(a) * 27, 2, gem); }).join('') +
    circle(0, 0, 4, gem);
}

/** Celestial's suits: solid engraved shapes, so nothing shows through them. */
export const SUIT_SYMBOL = {
  wands: () => wand('fg'), cups: () => cup('fg'), swords: () => sword('fg'), pentacles: () => pentacle('fg'),
};

// ───────────────────────── astrological glyphs ─────────────────────────
// Drawn in a ±16 box. Golden Dawn attributions for the Major Arcana;
// the minors carry their suit's element.

const tri = (down: boolean, bar: boolean) =>
  poly(down ? [[-14, -11], [14, -11], [0, 13]] : [[0, -13], [14, 11], [-14, 11]], 'ln') +
  (bar ? line(-10, down ? 1 : -1, 10, down ? 1 : -1, 'ln') : '');

export const GLYPHS: Record<string, () => string> = {
  fire: () => tri(false, false),
  water: () => tri(true, false),
  air: () => tri(false, true),
  earth: () => tri(true, true),
  sun: () => circle(0, 0, 13, 'ln') + circle(0, 0, 3, 'ac'),
  moon: () => crescent(0, 0, 13, 'ln', -1),
  mercury: () => circle(0, -1, 7, 'ln') + path('M-8 -15 Q0 -6 8 -15', 'ln') + line(0, 6, 0, 16, 'ln') + line(-5, 11, 5, 11, 'ln'),
  venus: () => circle(0, -5, 8, 'ln') + line(0, 3, 0, 16, 'ln') + line(-6, 10, 6, 10, 'ln'),
  mars: () => circle(-4, 4, 9, 'ln') + path('M3 -3 L13 -13 M5 -13 L13 -13 L13 -5', 'ln'),
  jupiter: () => path('M-13 -6 Q-8 -16 -3 -9 Q2 -2 -13 7 L13 7 M7 -15 L7 15', 'ln'),
  saturn: () => path('M-6 -15 L-6 6 Q-6 -3 3 -3 Q11 -3 7 7 Q4 14 10 15 M-12 -10 L0 -10', 'ln'),
  aries: () => path('M-14 -1 C-19 -15 -3 -18 0 -5 L0 14 M0 -5 C3 -18 19 -15 14 -1', 'ln'),
  taurus: () => circle(0, 5, 9, 'ln') + path('M-14 -14 Q0 2 14 -14', 'ln'),
  gemini: () => path('M-12 -13 Q0 -8 12 -13 M-12 13 Q0 8 12 13 M-6 -10 L-6 10 M6 -10 L6 10', 'ln'),
  cancer: () => path('M14 -6 C6 -15 -9 -14 -14 -4 M-14 6 C-6 15 9 14 14 4', 'ln') + circle(-9, -3, 4.5, 'ln') + circle(9, 3, 4.5, 'ln'),
  leo: () => circle(-8, 5, 5, 'ln') + path('M-4 3 C-7 -16 14 -16 10 0 C8 8 9 14 16 12', 'ln'),
  virgo: () => path('M-15 -10 L-15 10 M-15 -6 Q-10 -12 -6 -6 L-6 10 M-6 -6 Q-1 -12 4 -6 L4 8 Q7 14 13 6 M4 1 Q15 -6 9 13', 'ln'),
  libra: () => path('M-15 10 L15 10 M-15 2 L-6 2 A7.5 7.5 0 1 1 6 2 L15 2', 'ln'),
  scorpio: () => path('M-15 -10 L-15 8 M-15 -6 Q-10 -12 -6 -6 L-6 8 M-6 -6 Q-1 -12 4 -6 L4 8 L13 8 M9 4 L13 8 L9 12', 'ln'),
  sagittarius: () => path('M-12 12 L12 -12 M2 -12 L12 -12 L12 -2 M-8 -4 L4 8', 'ln'),
  capricorn: () => path('M-15 -10 L-9 7 L-3 -10 Q1 -14 2 0 Q2 12 8 12 A5 5 0 1 0 6 2', 'ln'),
  aquarius: () => path('M-15 -2 L-10 -8 L-5 -2 L0 -8 L5 -2 L10 -8 L15 -2 M-15 8 L-10 2 L-5 8 L0 2 L5 8 L10 2 L15 8', 'ln'),
  pisces: () => path('M-13 -14 Q-4 0 -13 14 M13 -14 Q4 0 13 14 M-10 0 L10 0', 'ln'),
};

const MAJOR_GLYPH = [
  'air', 'mercury', 'moon', 'venus', 'aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'jupiter',
  'libra', 'water', 'scorpio', 'sagittarius', 'capricorn', 'mars', 'aquarius', 'pisces', 'sun', 'fire', 'saturn',
];
const ELEMENT_GLYPH = { Fire: 'fire', Water: 'water', Air: 'air', Earth: 'earth' } as const;

export function glyphFor(arcana: 'major' | 'minor', rank: number, element: keyof typeof ELEMENT_GLYPH): string {
  return GLYPHS[arcana === 'major' ? MAJOR_GLYPH[rank] : ELEMENT_GLYPH[element]]();
}

// ───────────────────────── pip layouts ─────────────────────────

const L = -58, R = 58;
export const PIP_LAYOUT: Record<number, P[]> = {
  1: [[0, 0]],
  2: [[0, -95], [0, 95]],
  3: [[0, -115], [0, 0], [0, 115]],
  4: [[L, -85], [R, -85], [L, 85], [R, 85]],
  5: [[L, -95], [R, -95], [0, 0], [L, 95], [R, 95]],
  6: [[L, -110], [R, -110], [L, 0], [R, 0], [L, 110], [R, 110]],
  7: [[L, -115], [R, -115], [0, -58], [L, 0], [R, 0], [L, 115], [R, 115]],
  8: [[L, -120], [R, -120], [0, -62], [L, 0], [R, 0], [0, 62], [L, 120], [R, 120]],
  9: [[L, -126], [R, -126], [L, -42], [R, -42], [0, 0], [L, 42], [R, 42], [L, 126], [R, 126]],
  10: [[L, -126], [R, -126], [0, -84], [L, -42], [R, -42], [L, 42], [R, 42], [0, 84], [L, 126], [R, 126]],
};
