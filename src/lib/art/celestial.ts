// The Celestial deck is an engraved star atlas: each Major Arcana card is its
// traditional constellation or planet (Golden Dawn attributions), its figure drawn
// behind the stars as the old atlases did. The courts are celestial bodies, and the
// pips are joined like stars in an asterism. Same coordinate box and style classes as kit.ts.
import {
  blade, blob, circle, crescent, curve, ellipse, g, GLYPHS, halfRays, line, mirrored, path, poly, rays, rect, ring, smoothD, star, symBlob,
  type Cls, type Pt,
} from './kit';

type P = [number, number];
type S = [number, number, number]; // x, y, magnitude (1 = brightest)
const n = (v: number) => +v.toFixed(1);

/** A bright star gets eight points and a soft disc; fainter stars are small four-point sparks. */
function starAt(x: number, y: number, mag: number) {
  if (mag <= 1) return circle(x, y, 9, 'hl') + star(x, y, 15, 'ac', 8, 0.28);
  if (mag <= 2) return star(x, y, 10, 'ac', 4, 0.3);
  return star(x, y, 6, 'ac', 4, 0.32);
}

/** Stars joined by fine lines, drawn under the stars themselves. */
export function constellation(stars: S[], links: [number, number][]) {
  let s = '';
  for (const [a, b] of links) s += line(stars[a][0], stars[a][1], stars[b][0], stars[b][1], 'tn');
  for (const [x, y, m] of stars) s += starAt(x, y, m);
  return s;
}

const orbit = (cx: number, cy: number, rx: number, ry: number, rot = 0) => ellipse(cx, cy, rx, ry, 'tn', rot);

/** A tiny cluster of faint stars, like the Pleiades or the Beehive. */
function cluster(cx: number, cy: number, r: number, count: number, seed = 1) {
  let s = '';
  for (let i = 0; i < count; i++) {
    const a = i * 2.399 + seed, d = r * Math.sqrt((i + 0.5) / count);
    s += star(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 3.5, 'ac', 4, 0.35);
  }
  return s;
}

/** A comet: a bright head and a tail of fine, fanning lines. */
function comet(hx: number, hy: number, tx: number, ty: number, w = 14) {
  const dx = tx - hx, dy = ty - hy, len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len;
  let s = '';
  for (const k of [-1, -0.6, -0.25, 0, 0.25, 0.6, 1]) {
    const reach = 1 - Math.abs(k) * 0.3;
    s += line(hx, hy, hx + dx * reach + nx * w * k, hy + dy * reach + ny * w * k, 'tn');
  }
  return s + circle(hx, hy, 10, 'hl') + star(hx, hy, 9, 'ac', 4, 0.3);
}

/** A falling star: a single fine streak with a small bright head. */
const meteor = (x1: number, y1: number, x2: number, y2: number) =>
  line(x1, y1, x2, y2, 'tn') + line(x1 + 3, y1 + 2, (x1 + x2) / 2 + 3, (y1 + y2) / 2 + 2, 'tn') + star(x2, y2, 6, 'ac', 4, 0.3);

/** A planet with optional bands, ring and moons. */
function planet(cx: number, cy: number, r: number, o: { bands?: number; ring?: boolean; cap?: boolean } = {}) {
  let s = '';
  if (o.ring) s += ellipse(cx, cy, r * 2, r * 0.55, 'tn', -18) + ellipse(cx, cy, r * 1.75, r * 0.45, 'tn', -18);
  s += circle(cx, cy, r, 'fl');
  for (let i = 1; i <= (o.bands ?? 0); i++) {
    const y = cy - r + (2 * r * i) / ((o.bands ?? 0) + 1);
    const half = Math.sqrt(Math.max(0, r * r - (y - cy) ** 2));
    s += path(`M${n(cx - half)} ${n(y)} Q${n(cx)} ${n(y + 4)} ${n(cx + half)} ${n(y)}`, 'tn');
  }
  if (o.cap) s += path(`M${n(cx - r * 0.5)} ${n(cy - r * 0.86)} Q${n(cx)} ${n(cy - r * 0.6)} ${n(cx + r * 0.5)} ${n(cy - r * 0.86)}`, 'ln');
  if (o.ring) s += path(`M${n(cx - r * 1.95)} ${n(cy + r * 0.25)} Q${n(cx)} ${n(cy + r * 0.85)} ${n(cx + r * 1.9)} ${n(cy - r * 0.35)}`, 'ln');
  return s;
}

const MOON_PHASES = (cy: number, r: number, count = 7, spread = 190) => {
  let s = '';
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1), x = -spread / 2 + t * spread, y = cy - Math.sin(t * Math.PI) * 18;
    s += circle(x, y, r, 'tn');
    const lit = Math.cos(t * Math.PI * 2); // 1 new → -1 full → 1 new
    if (lit > 0.95) continue;
    if (lit < -0.95) s += circle(x, y, r, 'ac');
    else s += crescent(x, y, r, lit < 0 ? 'ac' : 'hl', t < 0.5 ? 1 : -1);
  }
  return s;
};

const lemniscate = (cx: number, cy: number, w: number) => {
  const h = w * 0.45;
  return path(`M${cx} ${cy} C${n(cx + w * 0.3)} ${n(cy - h)} ${n(cx + w)} ${n(cy - h)} ${n(cx + w)} ${cy} C${n(cx + w)} ${n(cy + h)} ${n(cx + w * 0.3)} ${n(cy + h)} ${cx} ${cy} C${n(cx - w * 0.3)} ${n(cy - h)} ${n(cx - w)} ${n(cy - h)} ${n(cx - w)} ${cy} C${n(cx - w)} ${n(cy + h)} ${n(cx - w * 0.3)} ${n(cy + h)} ${cx} ${cy}Z`, 'tn');
};

const tri = (cx: number, cy: number, r: number, down: boolean, bar: boolean, c: Cls = 'tn') => {
  const pts: P[] = down ? [[cx - r, cy - r * 0.7], [cx + r, cy - r * 0.7], [cx, cy + r]] : [[cx, cy - r], [cx + r, cy + r * 0.7], [cx - r, cy + r * 0.7]];
  return poly(pts, c) + (bar ? line(cx - r * 0.7, cy + (down ? -0.1 : 0.1) * r, cx + r * 0.7, cy + (down ? -0.1 : 0.1) * r, c === 'tn' ? 'tn' : 'ln') : '');
};

// ───────────────────────── engraved figures ─────────────────────────

const move = (s: string, x: number, y: number, k = 1, r = 0, flip = 1) => g(s, `translate(${n(x)} ${n(y)}) rotate(${n(r)}) scale(${n(k * flip * 100) / 100} ${n(k * 100) / 100})`);

/** Short engraving strokes along a line, for shading and fleece. */
const hatch = (pts: P[], dx: number, dy: number) => pts.map(([x, y]) => path(`M${n(x)} ${n(y)} q${n(dx * 0.6 - dy * 0.15)} ${n(dy * 0.4 + dx * 0.15)} ${n(dx)} ${n(dy)}`, 'vn')).join('');

/** Little curls, as an engraver draws wool. */
const curls = (pts: P[], r = 5) => pts.map(([x, y]) => path(`M${n(x - r)} ${n(y)} a${r} ${r} 0 1 1 ${n(r * 1.5)} ${n(r * 0.7)} a${n(r * 0.5)} ${n(r * 0.5)} 0 1 1 ${n(-r * 0.6)} ${n(-r * 0.7)}`, 'vn')).join('');

/** A calm human face, for the sun. */
const sunFace = (r: number) =>
  mirrored(
    path(`M${n(r * 0.16)} ${n(-r * 0.14)} Q${n(r * 0.36)} ${n(-r * 0.32)} ${n(r * 0.56)} ${n(-r * 0.12)} Q${n(r * 0.36)} ${n(-r * 0.02)} ${n(r * 0.16)} ${n(-r * 0.14)}Z`, 'tn') + circle(r * 0.36, -r * 0.16, r * 0.07, 'ac') +
    path(`M${n(r * 0.12)} ${n(-r * 0.3)} Q${n(r * 0.36)} ${n(-r * 0.5)} ${n(r * 0.64)} ${n(-r * 0.26)}`, 'tn') + path(`M${n(r * 0.5)} ${n(r * 0.16)} q${n(r * 0.1)} ${n(r * 0.1)} ${n(r * 0.02)} ${n(r * 0.26)}`, 'vn'),
  ) +
  path(`M${n(-r * 0.09)} ${n(-r * 0.24)} Q${n(-r * 0.03)} ${n(r * 0.06)} ${n(-r * 0.13)} ${n(r * 0.2)} Q0 ${n(r * 0.3)} ${n(r * 0.13)} ${n(r * 0.2)}`, 'tn') +
  path(`M${n(-r * 0.24)} ${n(r * 0.46)} Q${n(-r * 0.08)} ${n(r * 0.36)} 0 ${n(r * 0.42)} Q${n(r * 0.08)} ${n(r * 0.36)} ${n(r * 0.24)} ${n(r * 0.46)} Q0 ${n(r * 0.66)} ${n(-r * 0.24)} ${n(r * 0.46)}Z M${n(-r * 0.24)} ${n(r * 0.46)} Q0 ${n(r * 0.54)} ${n(r * 0.24)} ${n(r * 0.46)}`, 'tn') +
  path(`M${n(-r * 0.12)} ${n(r * 0.74)} Q0 ${n(r * 0.8)} ${n(r * 0.12)} ${n(r * 0.74)}`, 'vn');

/** The sun's rays: straight blades and waving flames, by turns. */
const sunRays = (r: number, len: number, count = 16) =>
  ring(count, r, (i) =>
    i % 2
      ? path(`M${n(-len * 0.17)} 0 C${n(-len * 0.32)} ${n(-len * 0.35)} ${n(len * 0.2)} ${n(-len * 0.5)} 0 ${n(-len)} C${n(len * 0.34)} ${n(-len * 0.55)} ${n(-len * 0.02)} ${n(-len * 0.35)} ${n(len * 0.17)} 0Z`, 'fg')
      : poly([[-len * 0.19, 0], [0, -len * 0.94], [len * 0.19, 0]], 'hl') + line(0, 0, 0, -len * 0.8, 'vn'));

/** The crescent moon with a sleeping face in profile. dir 1 looks right, -1 left. */
const faceMoon = (cx: number, cy: number, r: number, dir = 1) => {
  const inner: Pt[] = [[0.35, -0.94, 1], [0.06, -0.66], [-0.05, -0.36], [-0.02, -0.22], [0.2, 0.02], [0.17, 0.09], [0.02, 0.11], [0.1, 0.2], [0.02, 0.27], [0.09, 0.35], [-0.01, 0.43], [0.09, 0.58], [0.14, 0.7], [0.35, 0.94, 1]];
  const d = `M${n(0.35 * r)} ${n(0.94 * r)}A${n(r)} ${n(r)} 0 1 1 ${n(0.35 * r)} ${n(-0.94 * r)}` + smoothD(inner.map(([x, y, k]) => [x * r, y * r, k] as Pt), false, false) + 'Z';
  let s = path(d, 'fg');
  s += path(`M${n(-0.34 * r)} ${n(-0.12 * r)} Q${n(-0.2 * r)} ${n(-0.03 * r)} ${n(-0.07 * r)} ${n(-0.1 * r)}`, 'tn') + path(`M${n(-0.38 * r)} ${n(-0.28 * r)} Q${n(-0.22 * r)} ${n(-0.38 * r)} ${n(-0.07 * r)} ${n(-0.3 * r)}`, 'tn') + path(`M${n(-0.14 * r)} ${n(0.27 * r)} Q${n(-0.05 * r)} ${n(0.3 * r)} ${n(0.03 * r)} ${n(0.27 * r)}`, 'tn');
  for (let i = 0; i < 13; i++) { // engraved shading round the outer limb
    const a = ((100 + i * 13.5) * Math.PI) / 180, q = r * (i % 2 ? 0.8 : 0.72);
    s += line(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95, Math.cos(a) * q, Math.sin(a) * q, 'vn');
  }
  return move(s, cx, cy, 1, 0, dir);
};

/** A stoppered wave line, for seas and streams. */
const sea = (y: number, w: number, c: Cls = 'tn') => curve(Array.from({ length: 15 }, (_, i) => [-w + (i / 14) * 2 * w, y + (i % 2 ? 4 : -3)] as Pt), c);

/** A robed figure, for the Twins: right-hand one, facing the centre. */
const twin = () =>
  blob([[52, -52], [68, -34], [80, -12], [86, -16], [90, -8], [78, 0], [64, -18], [48, -32]], 'fg') +
  blob([[24, -56], [36, -62], [50, -56], [57, -40], [54, -18], [58, 20], [70, 72], [80, 96, 1], [54, 102], [26, 98], [12, 92, 1], [20, 50], [24, 10], [22, -20], [18, -40]], 'fg') +
  curve([[34, -10], [32, 40], [24, 90]], 'vn') + curve([[42, -10], [44, 44], [44, 98]], 'vn') + curve([[50, -10], [54, 40], [64, 92]], 'vn') + curve([[23, -10], [38, -6], [54, -12]], 'tn') + curve([[26, -54], [36, -40], [50, -52]], 'vn') +
  blob([[24, -52], [10, -38], [0, -22], [0, -12], [14, -18], [28, -34]], 'fg') +
  blob([[30, -62], [32, -72], [40, -72], [42, -62], [36, -56]], 'fg') + circle(35, -80, 13, 'fg') + path('M25 -79 q3 2.5 6 0 M34 -79 q3 2.5 6 0 M29 -72 q3 2.5 6 0', 'tn') + path('M23 -78 C20 -98 46 -100 49 -84 C50 -74 47 -68 46 -66 C44 -76 38 -86 23 -78Z', 'hl');

/** A crab's or scorpion's claw, open, pointing up from (0,0). */
const claw = () =>
  blob([[0, 4, 1], [-12, -8], [-14, -28], [-4, -46], [8, -56, 1], [6, -40], [2, -28, 1], [14, -38], [20, -46, 1], [20, -26], [12, -6]], 'fg') + curve([[-7, -10], [-8, -26], [-1, -40]], 'vn');

const fish = () =>
  blob([[-46, 0, 1], [-28, -14], [-2, -18], [20, -8], [34, 0, 1], [20, 8], [-2, 16], [-28, 12]], 'fg') + blob([[30, 0, 1], [44, -16, 1], [42, 0], [46, 15, 1]], 'hl') + blob([[-12, -16, 1], [2, -28, 1], [14, -11, 1]], 'hl') + blob([[-10, 14, 1], [2, 25, 1], [10, 12, 1]], 'hl') +
  circle(-33, -3, 2.6, 'ac') + path('M-24 -13 Q-17 0 -24 11', 'tn') + [-12, -2, 8, 17].map((x) => path(`M${x} -11 q6 5 0 10 q6 5 0 10`, 'vn')).join('') + path('M-45 1 L-38 3', 'vn');

export const CELESTIAL_EMBLEMS: (() => string)[] = [
  // 0 The Fool — the Wanderer: walking off the edge of the world, a comet overhead, the small dog at heel
  () =>
    comet(66, -66, 106, -104) +
    path('M-112 88 L30 88 L46 96 L40 112', 'ln') + hatch([[-96, 92], [-76, 93], [-56, 92], [-36, 93], [-16, 92], [4, 93], [24, 94]], -6, 10) +
    line(16, -28, -48, -82, 'ln') + blob([[-48, -82, 1], [-62, -92], [-74, -82], [-72, -66], [-58, -62], [-46, -70]], 'fg') + path('M-48 -82 Q-58 -78 -62 -66', 'vn') +
    blob([[-12, 14], [-16, 44], [-40, 66], [-52, 76], [-40, 88, 1], [-58, 88, 1], [-68, 74], [-50, 54], [-36, 38], [-28, 14]], 'fg') +
    blob([[2, 14], [22, 40], [22, 70], [40, 82], [42, 88, 1], [12, 88, 1], [10, 48], [-14, 16]], 'fg') +
    blob([[-14, -54], [0, -58], [12, -52], [18, -34], [16, -12], [30, 14], [32, 24, 1], [16, 20, 1], [4, 28, 1], [-10, 20, 1], [-28, 26, 1], [-20, -4], [-20, -34]], 'fg') +
    curve([[-18, -6], [0, -2], [17, -8]], 'tn') + curve([[-10, 2], [-14, 18]], 'vn') + curve([[4, 2], [6, 20]], 'vn') + curve([[14, 0], [20, 16]], 'vn') +
    blob([[8, -48], [28, -34], [50, -44], [56, -38], [32, -20], [8, -30]], 'fg') + star(60, -46, 8, 'ac', 5, 0.45) +
    circle(0, -72, 12, 'fg') + blob([[-16, -74, 1], [-10, -90], [6, -94], [16, -80], [20, -72, 1], [0, -78]], 'hl') + move(blade(34, 5, -14, 'hl', { veins: 1 }), -6, -86, 1, -40) +
    move(blob([[-22, 0], [-4, -6], [8, -14], [10, -26, 1], [17, -18], [28, -14], [28, -8], [16, -3], [12, 12], [16, 30, 1], [8, 30, 1], [2, 12], [-14, 12], [-18, 30, 1], [-26, 30, 1], [-28, 8]], 'fg') + curve([[-26, 2], [-36, -8], [-34, -20]], 'ln') + circle(17, -13, 1.5, 'ac'), -90, 62, 0.85) +
    circle(5, -73, 1.4, 'ac') + path('M11 -72 l3 4 l-3 1 M4 -65 q3 2 6 0', 'vn') +
    constellation([[2, -86, 3], [-4, -46, 2], [28, -28, 3], [-2, -8, 1], [18, 42, 3], [-34, 48, 3]], [[0, 1], [1, 2], [1, 3], [3, 4], [3, 5]]),
  // 1 The Magician — Mercury: the winged caduceus within the planet's quick orbits; the four elements below
  () =>
    lemniscate(0, -104, 24) +
    orbit(0, 0, 112, 40, -18) + orbit(0, 0, 84, 28, -18) + circle(106, -35, 6, 'ac') + circle(-80, 26, 4, 'ac') +
    // staff, serpents, wings
    rect(-3.5, -56, 7, 142, 'fg', 3) +
    [1, -1].map((k) => curve([[k * -4, 78], [k * 18, 60], [0, 40], [k * -22, 18], [0, -6], [k * 24, -26], [k * 12, -46]], 'ln').replace('class="ln"', 'class="ln" style="stroke-width:5"') + ellipse(k * 11, -50, 8, 4.5, 'fg', k * -30) + circle(k * 10, -51, 1.4, 'ac')).join('') +
    mirrored([[-34, 74, 9], [-14, 66, 8], [6, 52, 7]].map(([a, len, w], i) => move(blade(len, w, 10, 'fg', { veins: 1, peak: 0.6 }), 4, -58 + i * 4, 1, 56 + a * 0.9 + 20)).join('')) +
    circle(0, -66, 13, 'fg') + star(0, -66, 9, 'ac', 8, 0.4) +
    tri(-66, 76, 12, false, false) + tri(-34, 98, 12, true, false) + tri(34, 96, 12, false, true) + tri(66, 78, 12, true, true),
  // 2 The High Priestess — the Moon: her phases arched above, the sleeping crescent between two pillars
  () => {
    const pillar = (k: number, c: Cls) =>
      rect(k * 78 - 11, -50, 22, 124, c, 2) + rect(k * 78 - 16, -60, 32, 10, 'fg', 2) + rect(k * 78 - 17, 74, 34, 10, 'fg', 2) + rect(k * 78 - 21, 84, 42, 8, 'fg', 2) +
      [-5, 0, 5].map((d) => line(k * 78 + d, -44, k * 78 + d, 68, 'vn')).join('') + move(ring(5, 0, () => blade(15, 4, 0, 'hl'), 0), k * 78, -70, 1, 0);
    return MOON_PHASES(-94, 10, 7, 150) +
      path('M-78 -52 Q0 -18 78 -52', 'vn') + path('M-78 -46 Q0 -6 78 -46', 'vn') +
      pillar(-1, 'hl') + pillar(1, 'fg') + rays(4, 14, 58, 70, 24, 'vn', 6) + faceMoon(0, 14, 50, 1) +
      star(32, 10, 7, 'ac', 8, 0.35) + star(44, -16, 4, 'ac', 4) + star(42, 40, 4, 'ac', 4) + sea(100, 60) + sea(110, 38, 'vn');
  },
  // 3 The Empress — Venus: the morning star, and the rose her path traces around the earth over eight years
  () => {
    const pts: P[] = [];
    for (let i = 0; i <= 420; i++) { const t = (i / 420) * Math.PI * 16; pts.push([(Math.cos(t) - 0.723 * Math.cos((t * 13) / 8)) * 50, (Math.sin(t) - 0.723 * Math.sin((t * 13) / 8)) * 50 + 12]); }
    let s = circle(0, 12, 92, 'tn') + g(ring(60, 0, (i) => line(0, -92, 0, i % 5 ? -88 : -84, 'vn')), 'translate(0 12)');
    s += path(`M${pts.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}Z`, 'tn');
    s += g(ring(5, 0, () => blade(24, 11, 0, 'fg', { peak: 0.6, veins: 1 })) + ring(5, 0, () => blade(15, 7, 0, 'hl', { peak: 0.6 }), 36) + circle(0, 0, 4.5, 'ac'), 'translate(0 12)');
    // her crown of twelve stars, the brightest above
    for (let i = 0; i < 12; i++) { const a = ((i - 5.5) * 13 * Math.PI) / 180; s += star(Math.sin(a) * 110, 12 - Math.cos(a) * 110, 5, 'ac', 5, 0.42); }
    return s + circle(0, -72, 12, 'fg') + star(0, -72, 18, 'ac', 8, 0.28);
  },
  // 4 The Emperor — Aries: the ram, with Hamal burning at the root of his horn
  () =>
    blob([[62, 34], [50, 60], [58, 92, 1], [44, 92, 1], [36, 62], [42, 30]], 'fg') +
    blob([[-34, 26], [-62, 40], [-72, 66, 1], [-84, 62, 1], [-78, 32], [-52, 8]], 'fg') +
    blob([[-32, -46], [-12, -44], [8, -48], [30, -44], [52, -46], [74, -34], [88, -10], [84, 18], [82, 42], [88, 62], [84, 92, 1], [69, 92, 1], [70, 66], [58, 44], [36, 42], [16, 46], [-8, 42], [-14, 64], [-10, 92, 1], [-25, 92, 1], [-30, 62], [-40, 38], [-56, 16], [-58, -10]], 'fg') +
    blob([[86, -14], [98, -8], [97, 8], [88, 12]], 'fg') +
    curls([[-34, -4], [-18, -26], [-16, 6], [2, -28], [4, -8], [2, 18], [22, -30], [22, -10], [24, 14], [42, -32], [42, -12], [46, 12], [62, -26], [64, -4], [66, 18], [-28, 20], [12, 32], [38, 30], [74, 4]], 5.5) +
    blob([[-50, -64], [-68, -62], [-86, -46], [-102, -26], [-106, -14], [-98, -6], [-84, -8], [-72, -12], [-56, -4], [-40, -22]], 'fg') + ellipse(-78, -36, 3, 2.4, 'ac') + path('M-105 -12 Q-98 -14 -92 -12', 'tn') + circle(-101, -21, 1.2, 'ac') +
    // the horn: a ridged spiral
    blob([[-70, -60], [-62, -80], [-40, -88], [-18, -76], [-10, -52], [-20, -30], [-40, -22], [-56, -32], [-56, -48], [-44, -54], [-36, -46], [-38, -40, 1], [-42, -44], [-46, -40], [-42, -34], [-32, -36], [-26, -50], [-34, -66], [-50, -66]], 'hl') +
    hatch([[-60, -78], [-48, -86], [-34, -86], [-22, -78], [-13, -64], [-11, -50], [-17, -34]], -2, 14) +
    constellation([[-88, -30, 3], [-54, -58, 1], [-6, -40, 2], [38, -38, 3], [78, -22, 3], [62, 38, 3]], [[0, 1], [1, 2], [2, 3], [3, 4], [3, 5]]),
  // 5 The Hierophant — Taurus: the bull's face, red Aldebaran for an eye, stars at the tips of the horns
  () =>
    mirrored(blob([[30, -4], [58, 14], [84, 50], [92, 92], [60, 104], [20, 108], [14, 50]], 'fg') + curve([[40, 20], [56, 56], [58, 98]], 'vn') + curve([[28, 40], [36, 70], [34, 102]], 'vn') + curve([[56, 22], [74, 56], [76, 94]], 'vn')) +
    mirrored(blob([[34, -26], [56, -38], [78, -28], [66, -12], [40, -10]], 'fg') + curve([[42, -20], [56, -28], [68, -24]], 'vn') +
      blob([[14, -44], [40, -48], [62, -62], [74, -98, 1], [84, -66], [70, -40], [44, -26], [18, -26]], 'hl') + hatch([[26, -46], [36, -47], [46, -50], [56, -56]], 3, 18)) +
    symBlob([[0, -44], [24, -42], [38, -26], [36, 0], [28, 26], [24, 46], [26, 62], [16, 76], [0, 80]], 'fg') +
    mirrored(path('M10 -4 Q20 -14 30 -4 Q20 4 10 -4Z', 'tn') + ellipse(11, 60, 5, 3.6, 'ac', -20) + curve([[30, 10], [22, 30], [20, 48]], 'vn') + curve([[24, 10], [16, 28], [14, 44]], 'vn') + curve([[8, -18], [20, -22], [32, -14]], 'tn')) +
    curls([[-14, -34], [0, -38], [14, -34], [-8, -26], [8, -26]], 5) + path('M-22 50 Q0 38 22 50', 'tn') + path('M-10 71 Q0 66 10 71', 'tn') +
    `<circle cx="0" cy="82" r="11" class="ln"/>` +
    constellation([[-74, -98, 2], [74, -98, 2], [-20, -4, 1], [20, -4, 3], [-10, 28, 3], [10, 28, 3], [0, 54, 2]], [[0, 2], [2, 4], [4, 6], [6, 5], [5, 3], [3, 1]]) +
    cluster(0, -78, 15, 7, 2),
  // 6 The Lovers — Gemini: the twins Castor and Pollux, hand in hand, under sun and moon
  () =>
    mirrored(twin()) +
    circle(-92, -42, 9, 'hl') + rays(-92, -42, 12, 18, 12, 'tn') + crescent(94, -42, 11, 'hl', -1) +
    constellation(
      [[-35, -106, 1], [-36, -46, 3], [-40, -8, 3], [-64, 78, 3], [-26, 78, 3], [35, -106, 1], [36, -46, 3], [40, -8, 3], [64, 78, 3], [26, 78, 3], [0, -18, 2]],
      [[0, 1], [1, 2], [2, 3], [2, 4], [5, 6], [6, 7], [7, 8], [7, 9], [1, 10], [10, 6]],
    ),
  // 7 The Chariot — Cancer: the crab, the Beehive cluster glowing in its shell
  () =>
    mirrored(
      [0, 1, 2, 3].map((i) => curve([[36, 8 + i * 9], [70 + i * 2 - (i === 3 ? 10 : 0), -8 + i * 17], [92 - i * 9, 26 + i * 24]], 'ln').replace('class="ln"', 'class="ln" style="stroke-width:6"') + curve([[36, 8 + i * 9], [70 + i * 2 - (i === 3 ? 10 : 0), -8 + i * 17], [92 - i * 9, 26 + i * 24]], 'ln').replace('class="ln"', 'class="ln" style="stroke-width:2.6;stroke:#1c2558"')).join('') +
      blob([[28, -18], [50, -36], [62, -50], [70, -42], [58, -22], [38, -4]], 'fg') + move(claw(), 66, -46, 1.05, -8) + line(10, -30, 13, -44, 'ln') + circle(13.5, -46, 3.6, 'ac'),
    ) +
    symBlob([[0, -32], [18, -34], [40, -22], [54, 2], [48, 28], [28, 46], [0, 52]], 'fg') +
    mirrored(curve([[44, -12], [48, 8], [36, 32]], 'vn') + curve([[14, -26], [30, -18], [38, -4]], 'vn') + curve([[10, 44], [22, 38], [32, 26]], 'vn')) +
    cluster(0, 6, 25, 15, 3) +
    constellation([[-66, -70, 2], [66, -70, 2], [0, -14, 3], [0, 20, 2], [0, 46, 3]], [[0, 2], [1, 2], [2, 3], [3, 4]]) +
    path('M-66 -92 Q0 -128 66 -92', 'vn') + star(-34, -104, 4, 'ac', 4) + star(0, -110, 6, 'ac', 4) + star(34, -104, 4, 'ac', 4),
  // 8 Strength — Leo: the lion, Regulus at his heart; the lemniscate above
  () =>
    lemniscate(14, -96, 28) +
    path('M84 -8 C116 -14 116 -52 94 -58', 'ln') + blob([[96, -52], [84, -58], [82, -72, 1], [94, -74], [104, -64]], 'hl') +
    blob([[62, 26], [46, 54], [52, 90, 1], [32, 90, 1], [32, 56], [42, 24]], 'fg') + blob([[-42, 28], [-64, 40], [-82, 60, 1], [-96, 46, 1], [-80, 24], [-52, 6]], 'fg') +
    blob([[-20, -34], [16, -26], [50, -30], [78, -22], [92, 2], [86, 28], [88, 54], [92, 90, 1], [70, 90, 1], [70, 62], [58, 38], [22, 32], [-10, 38], [-14, 60], [-10, 90, 1], [-32, 90, 1], [-36, 58], [-46, 30], [-44, 0]], 'fg') +
    hatch([[70, -8], [78, 4], [76, 16], [64, 24], [-4, 26], [8, 24], [20, 22], [32, 24]], -8, 8) + [-28, -20, 76, 84].map((x) => line(x, 84, x, 90, 'vn')).join('') +
    // mane, in two layers of flame-shaped locks
    move(ring(15, 22, (i) => blade(i % 2 ? 26 : 32, 8, i % 2 ? 7 : -7, 'hl', { veins: 1 })) + ring(13, 16, (i) => blade(20, 7, i % 2 ? 5 : -5, 'fg', { veins: 1 }), 12), -48, -26) +
    blob([[-62, -54], [-46, -56], [-32, -42], [-32, -22], [-44, -8], [-60, -2], [-78, -6], [-86, -16], [-84, -24], [-74, -32], [-70, -46]], 'fg') +
    circle(-36, -52, 7, 'fg') + path('M-72 -34 Q-64 -40 -57 -34 Q-64 -30 -72 -34Z', 'tn') + circle(-65, -34.5, 2, 'ac') + blob([[-87, -23], [-78, -25], [-80, -17], [-87, -16]], 'ac') + path('M-82 -15 Q-74 -6 -62 -12', 'tn') + path('M-74 -14 l-10 3 M-73 -12 l-9 6', 'vn') +
    constellation(
      [[-30, 26, 1], [-26, -2, 3], [-12, -26, 2], [-28, -52, 3], [-52, -62, 3], [-72, -50, 3], [52, -22, 3], [88, 0, 2], [58, 30, 3]],
      [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [2, 6], [6, 7], [7, 8], [8, 0]],
    ),
  // 9 The Hermit — Virgo: the cloaked wanderer on the peaks, Spica for a lantern
  () =>
    path('M-116 104 L-84 66 L-62 88 L-30 46 L-6 74', 'tn') + path('M116 104 L86 58 L66 80 L48 58', 'tn') + hatch([[-84, 68], [-80, 74], [86, 60], [90, 68], [-30, 50], [-26, 56]], 8, 14) +
    line(52, -78, 58, 108, 'ln') + circle(52, -82, 5, 'fg') +
    blob([[2, -106, 1], [18, -92], [24, -72], [36, -52], [46, -12], [50, 40], [60, 108, 1], [-44, 108, 1], [-34, 50], [-32, 0], [-28, -44], [-18, -62], [-16, -86]], 'fg') +
    ellipse(-3, -76, 10, 14, 'hl', 8) + path('M-10 -66 C-14 -46 -6 -30 0 -22 C6 -34 8 -52 4 -64', 'fg') + curve([[-4, -58], [-3, -44], [0, -32]], 'vn') +
    curve([[22, -50], [28, 10], [38, 100]], 'vn') + curve([[10, -20], [12, 40], [16, 104]], 'vn') + curve([[-4, -10], [-6, 50], [-10, 104]], 'vn') + curve([[-18, 0], [-22, 54], [-30, 102]], 'vn') +
    blob([[-10, -48], [-40, -50], [-68, -54], [-72, -46], [-46, -30], [-40, -10], [-16, -20]], 'fg') + curve([[-24, -44], [-34, -34], [-38, -18]], 'vn') +
    blob([[38, -40], [54, -44], [58, -36], [46, -20], [38, -18]], 'fg') +
    line(-72, -50, -72, -40, 'tn') + poly([[-84, -30], [-72, -42], [-60, -30]], 'fg') + poly([[-86, -30], [-58, -30], [-62, 0], [-82, 0]], 'hl') + rect(-85, 0, 26, 5, 'fg', 2) + rays(-72, -14, 24, 38, 16, 'tn', 6) +
    constellation([[-72, -14, 1], [-26, -36, 3], [2, -44, 3], [22, -8, 3], [6, 34, 3], [40, 60, 3], [-24, 66, 3]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [4, 6]]),
  // 10 Wheel of Fortune — Jupiter: the banded giant at the hub of the turning zodiac, his four great moons in a line
  () => {
    const signs = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces'];
    let s = circle(0, 0, 116, 'fg') + circle(0, 0, 112, 'tn') + circle(0, 0, 82, 'fg') + circle(0, 0, 78, 'tn');
    signs.forEach((z, i) => {
      const a = ((i * 30 - 90) * Math.PI) / 180, b = a + Math.PI / 12;
      s += line(Math.cos(b) * 82, Math.sin(b) * 82, Math.cos(b) * 112, Math.sin(b) * 112, 'tn');
      s += move(GLYPHS[z]().replace(/class="ln"/g, 'class="ln" style="stroke-width:2"'), Math.cos(a) * 97, Math.sin(a) * 97, 0.58);
    });
    s += ring(8, 46, () => poly([[-5, 0], [0, -30], [5, 0]], 'hl'), 22.5) + orbit(0, 0, 74, 14, -14);
    s += circle(0, 0, 44, 'fg');
    for (const [y, h] of [[-30, 6], [-14, 9], [6, 7], [24, 8]] as P[]) {
      const w = (yy: number) => Math.sqrt(44 * 44 - yy * yy);
      s += path(`M${n(-w(y))} ${y} Q-14 ${y + 6} 0 ${y + 3} T${n(w(y))} ${y} L${n(w(y + h))} ${y + h} Q14 ${y + h + 5} 0 ${y + h + 3} T${n(-w(y + h))} ${y + h}Z`, 'hl');
    }
    s += ellipse(16, 17, 9, 5.5, 'fg') + ellipse(16, 17, 4.5, 2.4, 'tn');
    for (const [x, r] of [[-70, 4], [-56, 5], [56, 5.5], [70, 4.5]] as P[]) s += circle(x, -x * 0.25, r, 'ac');
    return s;
  },
  // 11 Justice — Libra: the balance hung on an upright sword, a feather against a heart of stars
  () =>
    poly([[0, 114], [9, 96], [8, -60], [-8, -60], [-9, 96]], 'fg') + line(0, -52, 0, 98, 'vn') + rect(-4.5, -92, 9, 26, 'fg', 2) + circle(0, -98, 8, 'hl') + path('M-26 -62 Q0 -76 26 -62 Q28 -54 22 -56 Q0 -66 -22 -56 Q-28 -54 -26 -62Z', 'hl') +
    blob([[-92, -34, 1], [-60, -46], [-22, -42], [0, -50], [22, -42], [60, -46], [92, -34, 1], [58, -36], [22, -30], [0, -36], [-22, -30], [-58, -36]], 'fg') + circle(0, -42, 9, 'fg') + star(0, -42, 7, 'ac', 8, 0.4) +
    mirrored(circle(88, -35, 4, 'ac') + line(88, -34, 64, 38, 'tn') + line(88, -34, 88, 34, 'tn') + line(88, -34, 112, 38, 'tn') + blob([[58, 38, 1], [88, 44], [118, 38, 1], [106, 58], [88, 63], [70, 58]], 'fg') + path('M62 40 Q88 32 114 40', 'tn') + path('M72 52 Q88 58 104 52', 'vn')) +
    move(blade(48, 8, 12, 'hl', { veins: 2 }), 86, 38, 1, 8) + path('M-88 38 C-108 26 -104 10 -94 12 C-90 13 -88 17 -88 19 C-88 17 -86 13 -82 12 C-72 10 -68 26 -88 38Z', 'hl') +
    constellation([[-88, -35, 1], [0, -42, 2], [88, -35, 2], [-88, 48, 3], [88, 48, 3], [0, 40, 3]], [[0, 1], [1, 2], [0, 3], [2, 4], [1, 5]]),
  // 12 The Hanged Man — Water: a figure hung by one foot from the bough, haloed, the sea below
  () =>
    mirrored(blob([[84, 84], [80, 20], [86, -40], [80, -84], [94, -92], [98, -40], [93, 20], [97, 84]], 'fg') + curve([[88, 74], [86, 10], [91, -60]], 'vn')) +
    blob([[-108, -84], [-60, -92], [0, -88], [60, -94], [108, -86], [106, -74], [50, -80], [0, -75], [-50, -79], [-106, -72]], 'fg') + curve([[-90, -82], [-20, -84], [40, -86]], 'vn') +
    [-70, -44, 46, 72].map((x, i) => move(blade(20, 5, i % 2 ? 4 : -4, 'hl', { veins: 1 }), x, -80, 1, 168 + i * 8)).join('') +
    path('M0 -78 L0 -62 M-6 -60 L7 -57 M-6 -56 L7 -53', 'ln') +
    `<circle cx="0" cy="58" r="27" class="hl"/>` + rays(0, 58, 30, 38, 24, 'tn', 4) +
    blob([[10, -10], [30, -18], [50, -24], [54, -34], [44, -40], [16, -40], [-10, -40], [-26, -38], [-28, -30, 1], [-10, -30], [24, -30], [4, -22], [-6, -12]], 'fg') +
    blob([[-4, -62], [-16, -72], [-14, -78, 1], [4, -72], [7, -58], [8, -36], [11, -12], [-13, -12], [-8, -34]], 'fg') +
    mirrored(blob([[10, 40], [28, 36], [46, 20], [40, 10], [16, 2], [12, 10], [28, 18], [22, 26], [8, 28]], 'fg')) +
    symBlob([[0, -16], [14, -14], [15, 4], [17, 22], [16, 38], [6, 44], [0, 44]], 'fg') + curve([[-14, -4], [0, 0], [14, -4]], 'tn') + line(0, 4, 0, 36, 'vn') + [10, 18, 26].map((y) => circle(0, y, 1.3, 'ac')).join('') +
    rect(-4, 40, 8, 8, 'fg', 2) + circle(0, 57, 11.5, 'fg') + mirrored(curve([[4, 67], [7, 76], [5, 84]], 'tn') + curve([[1, 68], [2, 78], [1, 86]], 'tn') + path('M2.5 58 q2.5 2 5 0', 'tn')) + path('M-3 52 q3 2 6 0', 'vn') +
    constellation([[0, -58, 3], [0, -12, 2], [48, -31, 3], [0, 34, 2], [-41, 17, 3], [41, 17, 3]], [[0, 1], [1, 2], [1, 3], [3, 4], [3, 5]]) +
    sea(98, 74) + sea(108, 50),
  // 13 Death — Scorpio: the scorpion, red Antares at its heart, the sting raised
  () => {
    const seg: [number, number, number][] = [[-22, -34, 21], [-14, -16, 23], [-5, 2, 23], [4, 20, 20], [14, 36, 16]];
    const tail: [number, number, number][] = [[28, 52, 11], [45, 64, 10.5], [64, 68, 10], [82, 60, 9.5], [92, 43, 9], [92, 24, 8.5]];
    const ang = (l: [number, number, number][], i: number) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)]; return (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI; };
    let s = '';
    const leg = (x: number, y: number, k: number, a: number) => move(curve([[0, 0], [30, -20], [56, 4]], 'ln').replace('class="ln"', 'class="ln" style="stroke-width:5"') + curve([[0, 0], [30, -20], [56, 4]], 'ln').replace('class="ln"', 'class="ln" style="stroke-width:1.8;stroke:#1c2558"'), x, y, 1, a, k);
    for (let i = 0; i < 4; i++) s += leg(-8 + i * 7, -26 + i * 15, 1, -44 + i * 16) + leg(-26 + i * 8, -14 + i * 15, -1, -16 + i * 14);
    // arms and claws
    s += blob([[-34, -52], [-56, -54], [-74, -44], [-80, -50], [-70, -64], [-48, -68], [-28, -62]], 'fg') + move(claw(), -78, -46, 0.92, -152, -1);
    s += blob([[-24, -56], [-22, -78], [-2, -94], [6, -86], [-6, -72], [-10, -54]], 'fg') + move(claw(), 2, -88, 0.92, 74);
    tail.slice().reverse().forEach(([x, y, r], j) => { const i = tail.length - 1 - j; s += ellipse(x, y, r * 1.12, r, 'fg', ang(tail, i)) + ellipse(x, y, r * 0.4, r * 0.62, 'vn', ang(tail, i)); });
    s += blob([[84, 20], [82, 4], [92, -8], [84, -28, 1], [104, -10], [102, 10], [98, 20]], 'hl');
    seg.slice().reverse().forEach(([x, y, r], j) => { const i = seg.length - 1 - j; s += ellipse(x, y, r * 0.72, r, 'fg', ang(seg, i)) + ellipse(x, y, r * 0.3, r * 0.72, 'vn', ang(seg, i)); });
    s += blob([[-40, -50], [-24, -62], [-8, -56], [-6, -42], [-20, -32], [-38, -36]], 'fg') + circle(-30, -48, 2.2, 'ac') + circle(-20, -52, 2.2, 'ac');
    return s + constellation(
      [[-84, -78, 3], [40, -92, 3], [-24, -44, 3], [-5, 2, 1], [4, 20, 3], [14, 38, 3], [45, 64, 3], [82, 60, 3], [92, 24, 3], [86, -24, 2]],
      [[0, 2], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9]]);
  },
  // 14 Temperance — Sagittarius: the drawn bow above, starlight poured from cup to cup below
  () => {
    const cupShape = path('M-24 -26 C-25 0 -14 10 -4 13 L-5 24 Q-16 26 -18 32 L18 32 Q16 26 5 24 L4 13 C14 10 25 0 24 -26Z', 'fg') + ellipse(0, -26, 24, 6, 'hl') + path('M-22 -12 Q0 -4 22 -12', 'vn') + path('M-19 -5 Q0 4 19 -5', 'vn');
    let s = line(0, 26, 0, -112, 'ln') + poly([[0, -122], [9, -98], [0, -104], [-9, -98]], 'hl') + mirrored(path('M0 26 L12 34 L12 14 L0 4', 'hl') + path('M0 16 L12 24', 'vn'));
    s += path('M-86 -30 L0 24 L86 -30', 'tn');
    s += symBlob([[0, -72], [30, -70], [60, -56], [80, -34], [94, -34, 1], [88, -22], [78, -24], [54, -44], [28, -58], [0, -60]], 'fg') + mirrored(curve([[14, -65], [44, -56], [70, -36]], 'vn')) + rect(-8, -76, 16, 20, 'hl', 4);
    s += move(cupShape, -50, 44, 1, 62) + move(cupShape, 42, 78, 1);
    // the stream of stars
    for (let i = 0; i < 22; i++) { const t = i / 21, w = ((i * 7) % 5) - 2; s += star(-22 + t * 62 + w, 52 - Math.sin(t * Math.PI * 0.75) * 20 + t * 14 + w * 1.6, i % 4 ? 2.6 : 5, 'ac', 4, 0.36); }
    s += curve([[-24, 50], [6, 28], [38, 50]], 'vn') + curve([[-20, 60], [8, 40], [34, 52]], 'vn');
    return s + constellation([[-86, -30, 3], [-44, -52, 3], [0, -66, 2], [44, -52, 3], [86, -30, 3], [0, 24, 2]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]]);
  },
  // 15 The Devil — Capricorn: the sea-goat, horned before and scaled behind
  () =>
    // tail fin, then the body curling into it
    blob([[66, -40, 1], [44, -62], [40, -88, 1], [62, -76], [74, -56], [84, -80], [108, -86, 1], [98, -58], [78, -36, 1]], 'hl') + curve([[68, -44], [56, -62], [48, -78]], 'vn') + curve([[76, -42], [88, -62], [100, -78]], 'vn') +
    blob([[-32, 26], [-36, 58], [-28, 92, 1], [-44, 92, 1], [-52, 60], [-50, 22]], 'fg') + blob([[-44, 6], [-72, 18], [-84, 42], [-78, 62, 1], [-92, 64, 1], [-100, 40], [-82, 8], [-54, -12]], 'fg') +
    blob([[-38, -34], [-14, -22], [16, -16], [42, -6], [60, -2], [70, -14], [66, -40, 1], [80, -38, 1], [96, -10], [94, 24], [70, 50], [34, 56], [0, 46], [-24, 46], [-44, 30], [-54, 4]], 'fg') +
    [[10, 6], [24, 14], [38, 20], [54, 20], [68, 12], [78, -4], [8, 24], [22, 32], [38, 38], [56, 36], [72, 26], [84, 8]].map(([x, y]) => path(`M${x - 8} ${y - 6} q12 1 8 14 M${x - 8} ${y - 6} q-3 10 8 14`, 'vn')).join('') + curls([[-32, -10], [-18, -4], [-34, 10], [-16, 14], [-26, 26], [-6, 2]], 5) + curve([[2, -18], [-4, 12], [4, 44]], 'tn') +
    // head, beard, horns
    blob([[-46, -26], [-38, -44], [-30, -56], [-46, -60, 1], [-46, -66], [-62, -64], [-80, -46], [-96, -26], [-94, -14], [-80, -12], [-64, -18], [-52, -8]], 'fg') +
    blob([[-84, -14, 1], [-82, 10, 1], [-72, -4], [-68, -16, 1]], 'hl') + move(blade(24, 6, 6, 'fg', { veins: 1 }), -44, -52, 1, 96) + ellipse(-70, -42, 3, 2.3, 'ac') + path('M-94 -18 Q-86 -20 -80 -16', 'tn') + circle(-90, -26, 1.2, 'ac') +
    blob([[-60, -62], [-54, -88], [-30, -108], [2, -104, 1], [-20, -94], [-38, -78], [-46, -58]], 'hl') + hatch([[-58, -76], [-52, -86], [-43, -95], [-32, -101], [-20, -103]], 9, 6) +
    constellation([[-70, -42, 2], [-50, -64, 3], [-20, -22, 3], [22, -10, 3], [60, 0, 3], [74, -36, 2], [92, 6, 3], [44, 52, 3], [-26, 40, 3]], [[1, 0], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 2]]),
  // 16 The Tower — Mars: the red planet over a tower whose crown is struck off by falling stars
  () => {
    let s = planet(76, -66, 24, { cap: true }) + ellipse(70, -58, 7, 3, 'vn', -20) + ellipse(84, -72, 5, 2.5, 'vn', 10) + circle(108, -44, 3.5, 'ac') + circle(46, -94, 3, 'ac');
    s += path('M-100 104 L-62 88 L-46 96 L20 92 L44 100 L92 104', 'tn') + hatch([[-88, 102], [-68, 94], [36, 98], [60, 102]], 6, 8);
    // the tower
    s += poly([[-56, 96], [-46, -34], [10, -34], [20, 96]], 'fg') + poly([[-54, -34], [-54, -50], [-42, -50], [-42, -42], [-30, -44], [-22, -36], [-10, -48], [-2, -40], [8, -50], [18, -50], [18, -34]], 'fg');
    for (let r = 0; r < 9; r++) { const y = -22 + r * 13, w = 27 + r * 0.95 + 1, off = r % 2 ? 8 : 0; s += line(-18 - w, y, -18 + w, y, 'vn'); for (let x = -40 + off; x < 12; x += 16) s += line(x, y, x, y + 13, 'vn'); }
    s += path('M-26 6 L-26 -8 Q-18 -18 -10 -8 L-10 6Z', 'hl') + path('M-26 42 L-26 28 Q-18 18 -10 28 L-10 42Z', 'hl') + path('M-30 96 L-30 72 Q-18 56 -6 72 L-6 96Z', 'hl');
    // crown knocked off, flames at the break
    s += move(blob([[-24, 14], [-28, -10, 1], [-14, 2, 1], [0, -18, 1], [14, 2, 1], [28, -10, 1], [24, 14], [0, 18]], 'hl') + curve([[-24, 8], [0, 12], [24, 8]], 'tn'), -62, -74, 0.95, -34);
    s += [-40, -26, -12, 0].map((x, i) => move(blade(26 + (i % 2) * 10, 7, i % 2 ? 7 : -7, 'hl', { peak: 0.36 }), x, -44)).join('');
    s += path('M10 -116 L-10 -84 L2 -84 L-16 -50 L22 -92 L8 -92 L26 -116Z', 'ac');
    return s + meteor(-112, -20, -74, 22) + meteor(56, 0, 34, 34) + meteor(106, 10, 66, 62) + meteor(-104, 30, -78, 66) + star(-92, -44, 4, 'ac', 4) + star(44, -24, 4, 'ac', 4);
  },
  // 17 The Star — Aquarius: the great star, and the water-bearer's two urns pouring out the sky
  () => {
    let s = rays(0, -52, 34, 62, 32, 'vn', 12) + star(0, -52, 52, 'fg', 8, 0.4) + g(ring(8, 0, () => line(0, 0, 0, -48, 'vn')), 'translate(0 -52)') + star(0, -52, 24, 'hl', 8, 0.5, -67.5) + circle(0, -52, 6, 'ac');
    for (const [x, y] of [[-62, -92], [62, -92], [-88, -50], [88, -50], [-52, -20], [52, -20], [0, 12]] as P[]) s += star(x, y, 9, 'ac', 8, 0.35);
    const urn = blob([[-9, -30], [9, -30], [8, -20], [20, -8], [22, 10], [10, 26], [-10, 26], [-22, 10], [-20, -8], [-8, -20]], 'fg') + ellipse(0, -31, 11, 4, 'hl') + curve([[-21, 0], [0, 6], [21, 0]], 'tn') + curve([[-21, 8], [0, 14], [21, 8]], 'tn') + path('M10 -26 C26 -30 28 -10 20 -6', 'ln');
    s += mirrored(curve([[52, 38], [38, 52], [34, 92]], 'tn') + curve([[56, 42], [44, 56], [40, 92]], 'vn') + curve([[48, 34], [30, 50], [26, 92]], 'vn') + curve([[46, 33], [24, 48], [18, 92]], 'tn') + move(urn, 72, 24, 0.95, -112));
    for (let i = 0; i < 12; i++) { const t = i / 11; for (const k of [-1, 1]) s += star(k * (46 - t * 16 + (i % 3) * 3), 40 + t * 48, i % 3 ? 2.2 : 4, 'ac', 4, 0.36); }
    return s + sea(94, 82) + sea(103, 62) + sea(112, 40, 'vn');
  },
  // 18 The Moon — Pisces: two fish bound by a cord of stars, under the sleeping moon
  () =>
    rays(0, -52, 52, 66, 28, 'vn', 7) + faceMoon(0, -52, 46, -1) +
    curve([[-24, 62], [-6, 92], [0, 104], [10, 84], [34, 44]], 'tn') +
    move(fish(), -62, 40, 1, 32) + move(fish(), 66, 48, 1, -38, -1) +
    [-16, 0, 16].map((x, i) => path(`M${x} ${22 + (i % 2) * 8} q3.5 7 0 10 q-3.5 -3 0 -10Z`, 'ac')).join('') +
    constellation([[-90, 24, 3], [-62, 40, 3], [-28, 62, 3], [0, 104, 2], [34, 74, 3], [66, 48, 3], [94, 26, 3]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6]]),
  // 19 The Sun — the sun's calm face in glory, the planets on their rings around it
  () => {
    let s = '';
    [92, 104, 116].forEach((r, i) => {
      s += circle(0, 0, r, 'tn');
      for (const k of [0, 1]) { const a = (i * 97 + 24 + k * 163) * (Math.PI / 180), x = Math.cos(a) * r, y = Math.sin(a) * r; s += i === 2 && k ? planet(x, y, 6, { ring: true }) : circle(x, y, 3.6 + ((i + k) % 3) * 1.4, k ? 'ac' : 'fg'); }
    });
    return s + sunRays(42, 44, 24) + circle(0, 0, 44, 'fg') + circle(0, 0, 40, 'vn') + sunFace(38);
  },
  // 20 Judgement — Fire: the last trumpet sounding out of a new star's burst, small stars rising to it
  () => {
    let s = g(ring(48, 28, (i) => (i % 3 ? line(0, 0, 0, i % 3 === 1 ? -26 : -34, 'vn') : poly([[-3, 0], [0, i % 6 ? -38 : -58], [3, 0]], 'ac'))) + circle(0, 0, 26, 'fg') + star(0, 0, 22, 'ac', 8, 0.3), 'translate(0 -44)');
    // trumpet with its banner
    s += move(poly([[4, 0], [44, 0], [44, 46], [24, 38], [4, 46]], 'fg') + line(24, 4, 24, 36, 'tn') + line(10, 18, 38, 18, 'tn') +
      blob([[-66, -3], [-20, -4], [30, -5], [58, -12], [76, -26, 1], [78, 0], [76, 26, 1], [58, 12], [30, 5], [-20, 4], [-66, 3]], 'hl') + ellipse(76, 0, 6, 26, 'fg') + rect(-72, -5, 8, 10, 'fg', 2) + rect(-24, -6.5, 6, 13, 'fg', 2) + rect(26, -8, 6, 16, 'fg', 2), 6, 16, 1.18, 14);
    for (const [x, h] of [[-84, 60], [-56, 78], [-28, 86], [2, 92]] as P[]) s += line(x, 112 - Math.abs(x) * 0.12, x, h + 10, 'tn') + star(x, h, 8, 'ac', 5, 0.42) + mirroredAt(x, line(3, h + 20, 9, h + 10, 'tn'));
    return s + sea(108, 60, 'vn');
  },
  // 21 The World — Saturn: the ringed planet within a laurel of stars, the four royal stars at the corners
  () => {
    let s = '';
    for (const k of [-1, 1]) for (let i = 0; i < 15; i++) {
      const a = ((i + 0.5) / 15) * Math.PI, x = k * Math.sin(a) * 74, y = Math.cos(a) * 104, dir = (Math.atan2(k * Math.cos(a) * 74, Math.sin(a) * 104) * 180) / Math.PI;
      s += move(blade(24, 5.5, 0, i % 2 ? 'fg' : 'hl', { veins: 1 }), x, y, 1, dir - 26) + move(blade(24, 5.5, 0, 'fg', { veins: 1 }), x, y, 1, dir + 26);
    }
    s += ellipse(0, 0, 74, 104, 'tn') + star(0, -106, 13, 'ac', 8, 0.35) + path('M-14 112 Q0 96 14 112 M-10 100 Q0 112 10 100', 'ln');
    // Saturn: the far side of the rings, the globe, the near side
    const ringArc = (rx: number, ry: number, front: boolean, c: Cls) => path(`M${-rx} 0 A${rx} ${ry} 0 0 ${front ? 0 : 1} ${rx} 0`, c);
    s += g(
      [58, 53, 48, 41].map((r) => ringArc(r, r * 0.3, false, r === 58 || r === 41 ? 'ln' : 'tn')).join('') + circle(0, 0, 30, 'fg') +
      [[-18, 24], [-8, 29], [8, 29], [18, 24]].map(([y, w]) => path(`M${-w} ${y} Q0 ${y + 7} ${w} ${y}`, 'vn')).join('') +
      `<path d="M-58 0 A58 17.4 0 0 0 58 0 L41 0 A41 12.3 0 0 1 -41 0Z" class="hl"/>` + [53, 48].map((r) => ringArc(r, r * 0.3, true, 'tn')).join(''), 'rotate(-18)');
    for (const [x, y] of [[-34, -56], [36, 58], [-30, 62], [34, -60]] as P[]) s += star(x, y, 4, 'ac', 4);
    for (const [x, y] of [[-104, -112], [104, -112], [-104, 112], [104, 112]] as P[]) s += starAt(x, y, 1);
    return s;
  },
];

/** A stroke and its mirror image about x. */
const mirroredAt = (x: number, s: string) => g(mirrored(s), `translate(${x} 0)`);

/** The faint meridians and parallels of a star chart, inside a circle of radius r. */
export function atlasGrid(r: number) {
  let s = '';
  const faint = (d: string) => `<path d="${d}" class="tn" style="opacity:0.32"/>`;
  for (const k of [0.35, 0.72]) s += faint(`M0 ${-r} A${n(r * k)} ${r} 0 0 0 0 ${r} A${n(r * k)} ${r} 0 0 0 0 ${-r}`);
  s += faint(`M0 ${-r} L0 ${r}`);
  for (const y of [-0.66, -0.33, 0, 0.33, 0.66]) {
    const yy = y * r, half = Math.sqrt(r * r - yy * yy);
    s += faint(`M${n(-half)} ${n(yy)} Q0 ${n(yy + y * 22)} ${n(half)} ${n(yy)}`);
  }
  return s;
}

// ───────────────────────── courts: celestial bodies ─────────────────────────

export function celestialCourt(rank: number, symbol: () => string): string {
  const sym = (x: number, y: number, s: number) => g(symbol(), `translate(${x} ${y}) scale(${s})`);
  switch (rank) {
    case 11: // Page — the morning star rising over the mountains
      return (
        halfRays(0, 74, 44, 92, 17) + path('M-118 78 L-84 40 L-66 58 L-40 26 L-18 58 M118 78 L88 44 L64 62 L42 30 L20 58', 'tn') + hatch([[-84, 44], [-80, 50], [-40, 32], [-36, 38], [88, 48], [92, 54], [42, 36], [46, 42]], 7, 14) +
        symBlob([[0, 62], [60, 68], [112, 80], [80, 100], [0, 112]], 'fg') + [84, 94, 102].map((y, i) => path(`M${-78 + i * 18} ${y} Q0 ${y - 8} ${78 - i * 18} ${y}`, 'vn')).join('') +
        rays(0, -90, 30, 46, 16, 'tn', 8) + star(0, -90, 30, 'fg', 8, 0.36) + star(0, -90, 13, 'ac', 8, 0.4) + star(-56, -70, 5, 'ac', 4) + star(56, -70, 5, 'ac', 4) + sym(0, 14, 1.25)
      );
    case 12: { // Knight — the comet, charging across the sky
      let s = '';
      for (const [k, len] of [[-30, 150], [-18, 186], [-6, 206], [6, 200], [18, 178], [30, 142]] as P[]) s += move(blade(len, 7, k * 1.3, 'fg', { peak: 0.24, veins: 1 }), 72, -72, 1, -135 + k * 0.42);
      s += rays(74, -74, 24, 34, 16, 'tn', 5) + circle(74, -74, 20, 'fg') + star(74, -74, 18, 'ac', 8, 0.32);
      return s + star(-104, -40, 5, 'ac', 4) + star(-40, -104, 6, 'ac', 4) + star(104, 20, 5, 'ac', 4) + star(52, 94, 6, 'ac', 4) + sym(-6, 14, 1.3);
    }
    case 13: { // Queen — the sleeping moon cradling her suit, attended by stars
      let s = rays(-14, 0, 104, 116, 44, 'vn', 6) + faceMoon(-14, 0, 98, 1);
      for (const [x, y, r] of [[56, -84, 9], [92, -50, 5], [102, 2, 7], [90, 54, 5], [54, 86, 9]] as [number, number, number][]) s += star(x, y, r, 'ac', 8, 0.36);
      return s + sym(50, 4, 1.12);
    }
    default: // King — the sun in glory
      return circle(0, 0, 122, 'tn') + sunRays(70, 48, 24) + circle(0, 0, 73, 'fg') + circle(0, 0, 67, 'tn') + ring(24, 70, () => circle(0, 0, 1.4, 'ac')) + rays(0, 0, 44, 62, 32, 'vn', 8) + sym(0, 2, 1.12);
  }
}

// ───────────────────────── pips: joined like an asterism ─────────────────────────

/** Fine lines joining the pips, each to its nearest already-joined neighbour. */
export function asterismLinks(points: P[]): string {
  if (points.length < 2) return '';
  const done = [0];
  const rest = points.map((_, i) => i).slice(1);
  let s = '';
  while (rest.length) {
    let best = [0, 0, Infinity];
    for (const r of rest) for (const d of done) {
      const dist = Math.hypot(points[r][0] - points[d][0], points[r][1] - points[d][1]);
      if (dist < best[2]) best = [r, d, dist];
    }
    const [r, d] = best;
    const [x1, y1] = points[r], [x2, y2] = points[d];
    s += `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" class="tn" style="stroke-width:1.8"/>`;
    s += star((x1 + x2) / 2, (y1 + y2) / 2, 4.5, 'ac', 4, 0.3);
    done.push(r);
    rest.splice(rest.indexOf(r), 1);
  }
  return s + points.map(([x, y]) => star(x, y, 4, 'ac', 4, 0.3)).join('');
}
