// The Art Nouveau deck is a herbarium: each Major Arcana card is told through
// its flower in the Victorian language of flowers, each suit has its own plant,
// and the courts show that plant growing from bud to fruit.
// Drawn in natural colours (see Cls in kit.ts) in a box about ±118 wide, from -175 to +145 tall.
import {
  blade, blob, circle, curve, ellipse, g, line, mirrored, path, poly, rays, rect, ring, star, symBlob,
  cup, wand, sword, pentacle, type Cls, type Pt,
} from './kit';

type P = [number, number];
const n = (v: number) => +v.toFixed(1);
const at = (x: number, y: number, s = 1, r = 0) => `translate(${n(x)} ${n(y)}) rotate(${n(r)}) scale(${n(s * 100) / 100})`;

/** A stem: an inked line with a green core, so it reads as a round stalk. */
export function stem(pts: P[], w = 5) {
  const d = curve(pts, 'ln');
  return d.replace('class="ln"', `class="ln" style="stroke-width:${w + 3}"`) + d.replace('class="ln"', `class="ln" style="stroke-width:${w};stroke:#86a873"`);
}

/** A veined leaf growing from (x, y); angle 0 points up, positive leans right. */
export const lf = (x: number, y: number, len: number, angle: number, c: Cls = 'lf', bend = len * 0.22) =>
  g(blade(len, len * 0.23, angle < 0 ? -bend : bend, c, { peak: 0.42, veins: 2 }), at(x, y, 1, angle));

/** A tendril ending in a curl. */
const tendril = (x: number, y: number, s: number, flip = 1, rot = 0) =>
  g(path('M0 0 C4 -22 26 -26 28 -10 C29 0 16 2 16 -7 C16 -12 22 -13 23 -9', 'tn'), `translate(${n(x)} ${n(y)}) rotate(${rot}) scale(${n(s * flip)} ${n(s)})`);

const water = (y: number, w = 112) => {
  let s = '';
  for (const [dy, k] of [[0, 1], [9, 0.78], [18, 0.5]] as P[]) {
    const half = w * k;
    s += curve(Array.from({ length: 13 }, (_, i) => [-half + (i / 12) * 2 * half, y + dy + (i % 2 ? 3 : -2)] as Pt), dy ? 'vn' : 'tn');
  }
  return s;
};

// ───────────────────────── the flowers ─────────────────────────

/** A broad petal with a notched, rolled edge. */
const broad = (len: number, w: number, c: Cls) =>
  path(`M0 0 C${n(w * 0.9)} ${n(-len * 0.1)} ${n(w * 1.35)} ${n(-len * 0.98)} ${n(w * 0.3)} ${n(-len)} Q0 ${n(-len * 0.9)} ${n(-w * 0.3)} ${n(-len)} C${n(-w * 1.35)} ${n(-len * 0.98)} ${n(-w * 0.9)} ${n(-len * 0.1)} 0 0Z`, c);

/** A garden rose, open: three whorls of petals around a furled heart. */
export function rose(x: number, y: number, r: number, c: Cls = 'ro', inner: Cls = 'bh') {
  let s = ring(5, -r * 0.1, () => blade(r * 1.12, r * 0.16, 0, 'lf'), 36); // sepals
  s += ring(5, 0, () => broad(r, r * 0.58, c) + curve([[-r * 0.3, -r * 0.86], [0, -r * 0.76], [r * 0.3, -r * 0.86]], 'vn'));
  s += ring(5, 0, () => broad(r * 0.74, r * 0.46, inner) + curve([[-r * 0.2, -r * 0.62], [0, -r * 0.54], [r * 0.2, -r * 0.62]], 'vn'), 36);
  s += ring(4, 0, () => broad(r * 0.48, r * 0.34, c), 10);
  s += circle(0, 0, r * 0.22, inner);
  const spiral: Pt[] = Array.from({ length: 12 }, (_, i) => { const a = i * 0.95, q = r * 0.2 * (1 - i / 13); return [Math.cos(a) * q, Math.sin(a) * q]; });
  return g(s + curve(spiral, 'tn'), at(x, y));
}

export function rosebud(s = 1, c: Cls = 'ro', inner: Cls = 'bh') {
  return g(
    symBlob([[0, -46], [12, -38], [17, -20], [12, -4], [0, 0]], c) + blob([[-2, -46], [10, -34], [4, -14], [-6, -4], [-4, -26]], inner) +
    g(blade(30, 6, -6, 'lf'), 'rotate(-24)') + g(blade(30, 6, 6, 'lf'), 'rotate(24)') + ellipse(0, 2, 7, 5, 'dk'),
    `scale(${s})`,
  );
}

/** A trumpet lily from the side, petals curling back at the rim. */
export function lily(s = 1, open = 1, c: Cls = 'wh', back: Cls = 'bh') {
  let o = g(blade(70, 13, -26, back, { peak: 0.62 }), `rotate(${-46 * open})`) + g(blade(70, 13, 26, back, { peak: 0.62 }), `rotate(${46 * open})`);
  for (const a of [-20, -7, 7, 20]) {
    const r = (a * open * Math.PI) / 180;
    o += line(0, -20, Math.sin(r) * 80, -Math.cos(r) * 80, 'tn') + ellipse(Math.sin(r) * 83, -Math.cos(r) * 83, 3, 6.5, 'or', a * 3);
  }
  o += g(blade(74, 15, -22, c, { peak: 0.6, veins: 1 }), `rotate(${-24 * open})`) + g(blade(74, 15, 22, c, { peak: 0.6, veins: 1 }), `rotate(${24 * open})`);
  o += blade(62, 14, 0, c, { peak: 0.6, veins: 1 });
  return g(o + symBlob([[0, -20], [8, -10], [6, 8], [0, 14]], 'lf'), `scale(${s})`);
}

export function iris(s = 1, c: Cls = 'vi', pale: Cls = 'bl') {
  let o = g(blade(58, 17, 0, pale, { peak: 0.6, veins: 1 }), '') ;
  o += g(blade(66, 19, 20, c, { peak: 0.62, veins: 1 }), 'rotate(-30)') + g(blade(66, 19, -20, c, { peak: 0.62, veins: 1 }), 'rotate(30)');
  // the falls sweep out and hang, each with its golden beard
  for (const k of [-1, 1]) {
    o += g(blob([[0, 0, 1], [26, -12], [54, -4], [70, 24], [62, 52], [46, 58], [36, 40], [24, 16]], c) +
      curve([[8, 0], [34, 8], [50, 38]], 'vn') + curve([[14, -6], [44, 2], [60, 34]], 'vn') + curve([[10, 4], [28, 16], [44, 46]], 'vn') +
      curve([[6, 0], [22, 3], [34, 14]], 'ln').replace('class="ln"', 'class="ln" style="stroke:#e8b545;stroke-width:6"'), `scale(${k} 1)`);
  }
  o += blob([[0, -6, 1], [15, 14], [18, 42], [8, 62], [0, 66], [-8, 62], [-18, 42], [-15, 14]], c) + curve([[0, 8], [0, 30], [0, 54]], 'vn') + curve([[-6, 14], [-9, 34], [-6, 52]], 'vn') + curve([[6, 14], [9, 34], [6, 52]], 'vn');
  o += curve([[0, 0], [0, 14], [0, 28]], 'ln').replace('class="ln"', 'class="ln" style="stroke:#e8b545;stroke-width:7"');
  return g(o, `scale(${s})`);
}

export function poppy(s = 1, c: Cls = 're') {
  // four crumpled petals, the back pair first
  const p = () => blob([[0, 4, 1], [28, -8], [46, -34], [36, -56], [16, -52], [2, -60], [-16, -52], [-36, -57], [-46, -34], [-28, -8]], c) +
    curve([[0, -10], [10, -32], [18, -46]], 'vn') + curve([[0, -10], [-10, -32], [-18, -46]], 'vn') + curve([[4, -10], [24, -28], [34, -44]], 'vn') + curve([[-4, -10], [-24, -28], [-34, -44]], 'vn') +
    blob([[0, 0], [12, -12], [6, -24], [-6, -24], [-12, -12]], 'ac');
  let o = g(p(), 'rotate(0)') + g(p(), 'rotate(180)') + g(p(), 'rotate(90)') + g(p(), 'rotate(-90)');
  o += rays(0, 0, 12, 25, 26, 'tn', 4);
  for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, r = i % 2 ? 21 : 25; o += circle(Math.cos(a) * r, Math.sin(a) * r, 1.8, 'ac'); }
  return g(o + circle(0, 0, 13, 'lf') + rays(0, 0, 3, 11, 9, 'tn'), `scale(${s})`);
}

export function sunflower(s = 1) {
  let o = ring(18, 24, () => blade(42, 8.5, 0, 'or', { peak: 0.42 }), 10) + ring(18, 22, (i) => blade(40, 8, i % 2 ? 4 : -4, 'ye', { peak: 0.42, veins: 1 }));
  o += circle(0, 0, 30, 'br') + circle(0, 0, 13, 'lf');
  for (let i = 1; i < 90; i++) {
    const r = 2.95 * Math.sqrt(i), a = i * 2.39996;
    o += circle(Math.cos(a) * r, Math.sin(a) * r, 0.7 + r * 0.035, 'ac');
  }
  return g(o, `scale(${s})`);
}

/** A water lily (or lotus): two fans of pointed petals over a round pad. */
export function waterLily(s = 1, pad = true, c: Cls = 'ro', pale: Cls = 'bh') {
  let o = pad ? blob([[-88, 16], [-50, 4], [0, 2], [50, 4], [88, 16], [58, 31], [8, 34], [0, 18, 1], [-12, 34], [-58, 31]], 'lf') + [-70, -40, 40, 70].map((x) => line(0, 12, x, 20, 'vn')).join('') : '';
  for (const a of [-78, 78, -56, 56, -30, 30, 0]) o += g(blade(58 - Math.abs(a) * 0.08, 12, a * 0.1, pale, { veins: 1 }), `rotate(${a})`);
  for (const a of [-62, 62, -36, 36, -13, 13]) o += g(blade(45, 11, a * 0.12, c, { veins: 1 }), `rotate(${a})`);
  for (const a of [-24, -8, 8, 24]) o += g(line(0, -4, 0, -20, 'tn') + circle(0, -21, 2.6, 'ye'), `rotate(${a})`);
  for (const a of [-40, 40, 0]) o += g(blade(27, 10, 0, pale, { veins: 1 }), `translate(0 5) rotate(${a})`);
  return g(o, `scale(${s})`);
}

export function passionflower(s = 1) {
  let o = ring(5, 8, () => blade(56, 12, 0, 'lf', { veins: 1 }), 36) + ring(5, 8, () => blade(56, 13, 0, 'wh', { veins: 1 })) + ring(5, 8, () => blade(48, 9, 0, 'wh'), 18) ;
  o += circle(0, 0, 40, 'pa');
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2, r2 = i % 2 ? 45 : 39, w = 0.12;
    o += `<path d="M${n(Math.cos(a) * 13)} ${n(Math.sin(a) * 13)}Q${n(Math.cos(a + w) * 28)} ${n(Math.sin(a + w) * 28)} ${n(Math.cos(a) * r2)} ${n(Math.sin(a) * r2)}" style="fill:none;stroke:#7a62b8;stroke-width:2.4;vector-effect:non-scaling-stroke"/>`;
  }
  o += circle(0, 0, 22, 'tn') + circle(0, 0, 14, 'pl');
  o += ring(5, 6, () => line(0, 0, 0, -12, 'ln') + ellipse(0, -15, 8, 4, 'ye'));
  o += ring(3, 2, () => line(0, 0, 0, -11, 'ln') + circle(0, -12, 3.6, 'pl'), 30);
  return g(o + circle(0, 0, 6, 'lf'), `scale(${s})`);
}

export function pomegranate(s = 1) {
  let o = blob([[0, -42], [26, -38], [45, -14], [44, 14], [26, 38], [0, 45], [-26, 38], [-44, 14], [-45, -14], [-26, -38]], 're');
  o += blob([[-13, -38], [-20, -62, 1], [-8, -50], [0, -66, 1], [8, -50], [20, -62, 1], [13, -38], [0, -34]], 'or');
  // split open to show the seeds
  o += blob([[2, -30, 1], [16, -20], [30, -14], [34, 4], [28, 24], [8, 34, 1], [-6, 22], [-12, 4], [-6, -14]], 'wh');
  for (const [x, y, k] of [[5, -16, 0], [15, -10, 1], [24, -2, 0], [2, -4, 1], [12, 2, 0], [22, 9, 1], [-3, 8, 0], [7, 14, 1], [17, 20, 0], [6, 25, 0]] as [number, number, number][])
    o += ellipse(x, y, 5.6, 4.6, k ? 'ro' : 're', 40) + circle(x - 1.6, y - 1.6, 1.1, 'wh');
  return g(o + curve([[-32, -18], [-36, 0], [-30, 20]], 'vn') + curve([[-24, -26], [-28, 0], [-20, 28]], 'vn'), `scale(${s})`);
}

export function wheat(len = 110, bend = 14) {
  let o = curve([[0, 0], [0, -len * 0.5], [bend, -len]], 'ln');
  for (let i = 0; i < 7; i++) {
    const t = 1 - i * 0.075, x = bend * t ** 3, y = -len * t;
    for (const k of [-1, 1]) o += g(blade(19, 4.6, 0, 'ye', { veins: 1 }) + line(0, -17, 0, -34, 'vn'), at(x, y, 1, k * 28 + bend * 0.7));
  }
  return o + g(blade(20, 4.6, 0, 'ye'), at(bend, -len, 1, bend)) + lf(0, -len * 0.18, 44, bend > 0 ? -30 : 30);
}

export function butterfly(s = 1, c: Cls = 'or', spot: Cls = 'ye') {
  const wing =
    blob([[2, 2, 1], [16, 6], [30, 18], [24, 34], [12, 34], [5, 20]], spot) + circle(18, 24, 3.4, 'ac') + curve([[4, 6], [14, 16], [18, 32]], 'vn') +
    blob([[2, -2, 1], [14, -24], [36, -38], [48, -32], [42, -10], [26, 6], [8, 5]], c) + curve([[4, -2], [22, -14], [44, -30]], 'vn') + curve([[4, 0], [22, -4], [40, -12]], 'vn') + curve([[4, 2], [18, 1], [28, 2]], 'vn') +
    circle(35, -25, 4.5, 'ac') + circle(35, -25, 1.8, 'wh') + curve([[2, -12], [6, -24], [13, -29]], 'tn') + circle(13, -29, 1.7, 'ac');
  return g(mirrored(wing) + ellipse(0, 4, 3, 15, 'ac') + circle(0, -12, 3.6, 'ac'), `scale(${s})`);
}

export function moth(s = 1) {
  const wing =
    blob([[2, 6, 1], [20, 8], [36, 22], [28, 36], [12, 32], [4, 20]], 'wh') + curve([[8, 26], [20, 28], [32, 26]], 'vn') + circle(20, 20, 3, 'pl') +
    blob([[2, -6, 1], [24, -20], [56, -26], [66, -14], [50, 4], [30, 14], [6, 10]], 'br') +
    curve([[14, 6], [22, -4], [22, -17]], 'vn') + curve([[30, 12], [42, -4], [46, -24]], 'vn') + curve([[4, -2], [30, -12], [60, -18]], 'vn') +
    circle(34, -8, 5.5, 'ye') + circle(34, -8, 2.4, 'ac') + g(blade(24, 4, 8, 'br', { veins: 2 }), 'translate(2 -12) rotate(28)');
  return g(mirrored(wing) + symBlob([[0, -14], [7, -8], [7, 6], [4, 22], [0, 30]], 'br') + [-2, 6, 14].map((y) => line(-5, y, 5, y, 'vn')).join(''), `scale(${s})`);
}

export const oakLeaf = (len: number, c: Cls = 'lf') => {
  const k = len / 100;
  const half: Pt[] = [[2, -6], [12, -14], [22, -14], [20, -24], [14, -30], [26, -36], [34, -46], [28, -54], [18, -56], [28, -64], [30, -76], [20, -82], [12, -84], [10, -94], [0, -100]];
  const right = half.map(([x, y]) => [x * k, y * k] as Pt), left = half.slice(0, -1).reverse().map(([x, y]) => [-x * k, y * k] as Pt);
  let s = blob([[0, 0, 1], ...right, ...left], c) + line(0, len * 0.1, 0, -len * 0.92, 'vn');
  for (const y of [20, 46, 72]) s += mirrored(line(0, -y * k + 10 * k, 20 * k, -y * k - 2 * k, 'vn'));
  return s;
};

export const acorn = (x: number, y: number, s = 1, rot = 0) =>
  g(symBlob([[0, -2], [10, 0], [10, 12], [4, 22], [0, 26, 1]], 'or') + curve([[-5, 4], [-6, 12], [-3, 18]], 'vn') +
    symBlob([[0, -13], [9, -10], [13, 0], [0, 4]], 'br') + mirrored(line(0, -10, 8, 1, 'vn') + line(3, -12, 12, -2, 'vn')) + line(0, -12, 2, -22, 'ln'), at(x, y, s, rot));

/** A six-petalled star of Bethlehem. */
export const starFlower = (x: number, y: number, r: number, c: Cls = 'wh') =>
  g(ring(3, 0, () => blade(r, r * 0.24, 0, c, { peak: 0.55, veins: r > 30 ? 1 : 0 }), 60) + ring(3, 0, () => blade(r, r * 0.24, 0, c, { peak: 0.55, veins: r > 30 ? 1 : 0 })) +
    ring(6, 0, () => line(0, 0, 0, -r * 0.3, 'tn') + circle(0, -r * 0.32, r * 0.05 + 0.8, 'ye'), 30) + circle(0, 0, r * 0.13, 'lf'), at(x, y));

/** A snowdrop: grey-green leaves, an arched stalk and a hanging bell. */
export const snowdrop = (x: number, y: number, s = 1, flip = 1) =>
  g(g(blade(62, 6, -14, 'dk', { veins: 1 }), 'rotate(-10)') + g(blade(54, 6, 16, 'lf', { veins: 1 }), 'rotate(14)') +
    path('M0 0 C-2 -44 -2 -84 12 -92 Q24 -96 28 -80', 'ln') + ellipse(28, -77, 4, 5.5, 'lf') +
    g(blade(34, 9, -5, 'wh', { peak: 0.62 }), 'translate(28 -73) rotate(154)') + g(blade(34, 9, 5, 'wh', { peak: 0.62 }), 'translate(28 -73) rotate(206)') +
    g(blade(36, 9.5, 0, 'wh', { peak: 0.62, veins: 1 }), 'translate(28 -73) rotate(180)'), `translate(${x} ${y}) scale(${s * flip} ${s})`);

/** A moonflower seen face-on: a wide fluted disc with a five-rayed star. */
export const trumpetFace = (x: number, y: number, r: number, c: Cls = 'wh') => {
  const rim: Pt[] = Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * Math.PI * 2 - Math.PI / 2, q = r * (i % 4 === 0 ? 1.05 : i % 4 === 2 ? 0.93 : 1); return [Math.cos(a) * q, Math.sin(a) * q]; });
  return g(blob(rim, c) + ring(5, 0, () => blade(r * 0.98, r * 0.12, 0, 'bl', { peak: 0.3, veins: 1 })) + ring(5, 0, () => curve([[0, -r * 0.2], [r * 0.1, -r * 0.55], [0, -r * 0.88]], 'vn'), 36) +
    circle(0, 0, r * 0.2, 'ye') + circle(0, 0, r * 0.08, 'ac'), at(x, y));
};

/** A trailing willow branch, hung with narrow leaves. */
const willow = (x: number, y: number, len: number, sway: number) => {
  const pt = (t: number): P => [x + sway * Math.sin(t * 2.4), y + len * t];
  let o = '';
  for (let i = 1; i <= 9; i++) {
    const [px, py] = pt(i / 10);
    o += g(blade(24, 3.6, i % 2 ? 4 : -4, i % 3 ? 'lf' : 'dk'), at(px, py, 1, i % 2 ? 152 : 208));
  }
  return curve([pt(0), pt(0.25), pt(0.5), pt(0.75), pt(1)], 'ln') + o + g(blade(22, 3.6, 0, 'lf'), at(...pt(1), 1, 180));
};

/** A laurel arc: pairs of leaves along a circle, from one angle to the other (0 = up). */
export const laurel = (r: number, from: number, to: number, count: number, len = 26, c: Cls = 'lf') => {
  let o = '';
  const dir = Math.sign(to - from);
  for (let i = 0; i < count; i++) {
    const a = from + ((to - from) * i) / (count - 1);
    o += g([-1, 1].map((k) => g(blade(len, len * 0.2, 0, i % 3 ? c : 'dk', { veins: 1 }), `rotate(${90 * dir + k * 26})`)).join('') + (i % 3 === 1 ? circle(0, 6, 3.4, 're') : ''), `rotate(${n(a)}) translate(0 ${-r})`);
  }
  return o;
};

const key = (c: Cls) =>
  ring(3, 11, () => circle(0, 0, 9, c)) + circle(0, 0, 6, 'pa') + rect(-3.5, 14, 7, 74, c, 2) + rect(3.5, 66, 14, 6, c) + rect(3.5, 78, 10, 6, c) + ellipse(0, 22, 7, 3.5, c);

const lantern = () =>
  path('M-9 -34 Q0 -48 9 -34', 'ln') + poly([[-14, -20], [0, -36], [14, -20]], 'br') + poly([[-16, -20], [16, -20], [13, 24], [-13, 24]], 'ye') +
  star(0, 2, 13, 'wh', 6, 0.55, -90) + circle(0, 2, 3, 'or') + line(-5.5, -20, -4.5, 24, 'tn') + line(5.5, -20, 4.5, 24, 'tn') + rect(-17, 24, 34, 7, 'br', 2);

const crownOf = (w: number) => {
  const k = w / 60;
  return g(blob([[-30, 14], [-34, -16, 1], [-17, 0, 1], [0, -26, 1], [17, 0, 1], [34, -16, 1], [30, 14], [0, 18]], 'ye') + curve([[-29, 6], [0, 10], [29, 6]], 'tn') +
    circle(0, -28, 4, 're') + circle(-34, -18, 3.2, 'bl') + circle(34, -18, 3.2, 'bl'), `scale(${n(k * 10) / 10})`);
};

const drop = (x: number, y: number, s = 1) => g(blob([[0, -9, 1], [5, 2], [0, 7], [-5, 2]], 'bl'), at(x, y, s));

const infinity = (y: number, w: number) =>
  g(path('M0 0 C14 -18 46 -20 46 0 C46 20 14 18 0 0 C-14 -18 -46 -20 -46 0 C-46 20 -14 18 0 0Z', 'ln') + [[-38, 14, -140], [-24, -15, -30], [24, -15, 30], [38, 14, 140]].map(([x, yy, a]) => lf(x, yy, 14, a)).join(''), at(0, y, w / 46));

// ───────────────────────── the 22 compositions ─────────────────────────

export const NOUVEAU_EMBLEMS: (() => string)[] = [
  // 0 The Fool — the white rose of innocence, and a butterfly taking flight
  () => stem([[-34, 140], [-16, 84], [-26, 30], [-10, -30]]) + stem([[-20, 66], [18, 40], [46, 18]], 3) + g(rosebud(0.9, 'wh', 'bh'), at(46, 20, 1, 34)) +
    lf(-18, 96, 58, -62) + lf(-17, 84, 52, 58, 'dk') + lf(-24, 40, 46, -70, 'dk') + lf(22, 38, 30, 120) +
    rose(-10, -46, 60, 'wh', 'bh') + g(butterfly(1.05), at(66, -112, 1, 22)) +
    `<path d="M22 -58 C44 -52 34 -84 58 -84" class="tn" style="stroke-dasharray:3 5"/>`,
  // 1 The Magician — the iris, messenger of the gods, rising from the four tools
  () => [[-1, 116], [1, 104], [-1, 84], [1, 76]].map(([k, len], i) => g(blade(len + 26, 9, k * (26 + i * 8), i % 2 ? 'dk' : 'lf', { veins: 1 }), at(k * (4 + i * 2), 120, 1, k * (10 + i * 7)))).join('') +
    stem([[0, 124], [0, 60], [0, -40]]) + g(iris(1.12), at(0, -58)) + infinity(-156, 30) +
    g(cup('ye', 're', 'ac'), at(-88, 104, 0.6)) + g(wand('br', 'lf', 're'), at(-42, 108, 0.62, -14)) + g(sword('st2', 'ye', 're'), at(42, 108, 0.62, 14)) + g(pentacle('ye', 'or', 'ac'), at(88, 106, 0.6)),
  // 2 The High Priestess — the lotus opening on still water, a bulrush on either side, the moon above
  () => path('M-22 -166 A36 36 0 1 0 26 -122 A30 30 0 1 1 -22 -166Z', 'ye') +
    mirrored(stem([[92, 126], [94, 40], [88, -40]], 3) + ellipse(88, -58, 8, 25, 'br', -3) + line(87, -83, 86, -100, 'ln') + g(blade(150, 6, 20, 'dk', { veins: 1 }), at(92, 126, 1, -14)) + g(blade(110, 6, 18, 'lf', { veins: 1 }), at(96, 126, 1, 6))) +
    g(waterLily(1.22), at(0, 60)) + mirrored(blob([[34, 118], [58, 111], [84, 116], [70, 126], [44, 127]], 'dk')) + water(112),
  // 3 The Empress — the pomegranate of abundance between ripe wheat
  () => g(wheat(190, -26), at(-54, 138)) + g(wheat(190, 26), at(54, 138)) + g(wheat(150, -34), at(-66, 138, 1, -10)) + g(wheat(150, 34), at(66, 138, 1, 10)) +
    stem([[0, 138], [6, 96], [0, 50]]) + lf(4, 108, 50, -56) + lf(4, 96, 50, 58, 'dk') + g(pomegranate(1.4), at(0, 6)) +
    // her crown of twelve stars
    Array.from({ length: 12 }, (_, i) => { const a = ((i - 5.5) * 17 * Math.PI) / 180; return star(Math.sin(a) * 62, -84 - Math.cos(a) * 58, i % 2 ? 5 : 7, 'ye', 5); }).join(''),
  // 4 The Emperor — the oak: strength and steadfast rule, its acorns ripe, crowned
  () => stem([[0, 138], [-3, 70], [0, 0]], 9) + stem([[0, 60], [-44, 26], [-84, 20]], 4) + stem([[0, 44], [44, 14], [84, 12]], 4) +
    g(oakLeaf(82, 'dk'), at(-50, 28, 1, -118)) + g(oakLeaf(82, 'dk'), at(52, 18, 1, 118)) + g(oakLeaf(88), at(-26, 14, 1, -66)) + g(oakLeaf(88), at(26, 8, 1, 66)) +
    g(oakLeaf(92, 'dk'), at(-10, -4, 1, -30)) + g(oakLeaf(92, 'dk'), at(10, -4, 1, 30)) + g(oakLeaf(104), at(0, 2)) +
    acorn(-34, 66, 1.35, 14) + acorn(30, 60, 1.35, -12) + acorn(-4, 92, 1.5, 4) + g(crownOf(58), at(0, -138)),
  // 5 The Hierophant — the olive branch of tradition across the crossed keys
  () => g(g(key('ye'), 'translate(0 -44)'), at(0, 10, 1.45, -36)) + g(g(key('st2'), 'translate(0 -44)'), at(0, 10, 1.45, 36)) +
    g(stem([[-104, 128], [-60, 96], [0, 86], [60, 96], [104, 128]], 3) +
    mirrored([[14, 86, 28], [34, 88, 158], [52, 94, 40], [72, 102, 168], [90, 114, 60], [104, 128, 120]].map(([x, y, a], i) => lf(x, y, 34, a, i % 2 ? 'dk' : 'lf', 3)).join('') + ellipse(24, 100, 6, 9, 'pl') + ellipse(62, 82, 6, 9, 'pl')), 'translate(0 4) scale(0.86)') +
    mirrored([[10, -118, 30], [30, -108, 60]].map(([x, y, a]) => lf(x, y, 36, a, 'lf', 3)).join('')) + starFlower(0, -118, 24),
  // 6 The Lovers — a red rose and a white, their stems twined into one
  () => stem([[-26, 140], [22, 96], [-20, 46], [-52, -20]]) + stem([[26, 140], [-22, 96], [20, 46], [52, -20]]) +
    lf(-12, 82, 50, -74) + lf(12, 82, 50, 74, 'dk') + lf(-32, 22, 44, -88, 'dk') + lf(32, 22, 44, 88) +
    rose(-54, -44, 52, 're', 'ro') + rose(54, -44, 52, 'wh', 'bh') +
    g(path('M0 -118 C-10 -140 -40 -132 -30 -112 C-24 -100 -8 -92 0 -84 C8 -92 24 -100 30 -112 C40 -132 10 -140 0 -118Z', 'ro'), 'translate(0 -20)'),
  // 7 The Chariot — the laurel of victory around a turning wheel, morning glory climbing it
  () => laurel(98, 200, 344, 11) + laurel(98, 160, 16, 11) + circle(0, 0, 70, 'br') + circle(0, 0, 57, 'pa') +
    ring(8, 12, () => symBlob([[0, -46], [3, -40], [5, -18], [3, 0], [0, 2]], 'or')) + circle(0, 0, 15, 'ye') + circle(0, 0, 6, 're') + ring(16, 63.5, () => circle(0, 0, 2.2, 'ac')) +
    poly([[0, -150], [9, -122], [0, -112], [-9, -122]], 'ye') + mirrored(lf(8, -112, 32, 64, 'dk')) +
    curve([[-46, 96], [0, 112], [46, 96]], 'ln') + trumpetFace(0, 106, 24, 'bl') + mirrored(lf(24, 106, 36, 100)),
  // 8 Strength — the sunflower, a lion's mane of petals; the lemniscate of vine above
  () => stem([[0, 142], [4, 100], [0, 40]], 8) + lf(2, 124, 78, -70) + lf(2, 108, 74, 68, 'dk') + g(sunflower(1.45), at(0, -18)) + infinity(-146, 40),
  // 9 The Hermit — snowdrops, hope in winter, and a lantern hung from a bare branch
  () => blob([[-122, -96], [-60, -118], [0, -120], [52, -136], [96, -140, 1], [50, -122], [0, -108], [-60, -104], [-122, -80]], 'br') + curve([[-40, -112], [-56, -140], [-78, -152]], 'ln') + curve([[34, -128], [44, -108], [66, -100]], 'ln') +
    line(4, -110, 4, -70, 'tn') + `<circle cx="4" cy="-14" r="52" fill="#fff6d0" opacity="0.6"/>` + rays(4, -14, 40, 52, 16, 'tn', 5) + g(lantern(), at(4, -20, 1.35)) +
    blob([[-104, 130], [-64, 117], [-10, 111], [54, 115], [104, 129], [56, 138], [-56, 139]], 'wh') +
    snowdrop(-72, 124, 1.2) + snowdrop(-34, 120, 0.85, -1) + snowdrop(74, 124, 1.2, -1) + snowdrop(40, 120, 0.85) + snowdrop(0, 122, 0.7),
  // 10 Wheel of Fortune — the passionflower, its corona a turning wheel
  () => curve([[-110, 126], [-80, 70], [-96, 10], [-70, -60], [-84, -120]], 'ln') + curve([[110, 126], [80, 70], [96, 10], [70, -60], [84, -120]], 'ln') +
    mirrored(lf(86, 84, 48, 120) + lf(92, 30, 46, 60, 'dk') + lf(76, -80, 44, -30) + lf(84, -120, 40, 30, 'dk') + tendril(78, -56, 1, 1, 10) + tendril(88, 100, 1, -1, 160)) +
    g(passionflower(1.75), at(0, 0)),
  // 11 Justice — a sword of living steel for a stem, a blossom in each pan of the balance
  () => lf(0, 136, 50, -58) + lf(0, 136, 50, 58, 'dk') +
    g(sword('st2', 'ye', 're'), at(0, 14, 2, 180)) +
    blob([[-96, -70], [-50, -78], [0, -90], [50, -78], [96, -70], [50, -68], [0, -76], [-50, -68]], 'br') + circle(0, -84, 9, 'ye') +
    mirrored(line(88, -70, 66, 14, 'tn') + line(88, -70, 110, 14, 'tn') + line(88, -70, 88, 8, 'tn') + g(poppy(0.42), at(88, 2)) + blob([[60, 12, 1], [88, 17], [116, 12, 1], [104, 30], [88, 35], [72, 30]], 'ye') + lf(60, -76, 26, 20) + lf(30, -84, 24, -24, 'dk')) +
    starFlower(0, -134, 28),
  // 12 The Hanged Man — the weeping willow, and a single blossom hanging upside down
  () => blob([[-122, -128], [-60, -146], [0, -142], [60, -152], [122, -140], [60, -134], [0, -124], [-60, -128], [-122, -112]], 'br') + curve([[-90, -132], [-20, -134], [50, -142]], 'vn') +
    willow(-96, -128, 190, -12) + willow(-66, -134, 160, 12) + willow(96, -138, 200, 12) + willow(66, -138, 166, -12) + willow(-38, -132, 96, -8) + willow(38, -138, 100, 8) +
    `<circle cx="0" cy="44" r="46" fill="#fff6d0" opacity="0.7"/>` + rays(0, 44, 40, 54, 20, 'tn', 7) +
    stem([[0, -132], [4, -80], [0, -26]], 4) + lf(2, -84, 26, 140) + g(lily(0.95), at(0, -26, 1, 180)) + water(118, 100),
  // 13 Death — the poppy of sleep, a butterfly leaving its chrysalis
  () => stem([[-8, 142], [6, 84], [-12, -20]]) + stem([[2, 96], [44, 70], [58, 22]], 3) + lf(0, 112, 64, -64, 'dk') + lf(4, 104, 50, 100) +
    // a seed head, already ripe
    g(blob([[0, 8], [14, 0], [17, -14], [10, -26], [0, -28], [-10, -26], [-17, -14], [-14, 0]], 'lf') + ellipse(0, -28, 15, 5, 'br') + mirrored(line(4, 6, 8, -24, 'vn')), at(58, 14)) +
    g(poppy(1.24), at(-26, -40)) + line(20, -172, 20, -154, 'ln') + blob([[20, -156], [28, -144], [26, -126], [20, -114, 1], [14, -126], [12, -144]], 'br') + line(14, -138, 26, -134, 'vn') + g(butterfly(0.85, 'wh', 'bl'), at(80, -98, 1, 20)),
  // 14 Temperance — two cups of blossom, water poured between them, iris standing by
  () => stem([[88, 140], [92, 80], [86, 10]], 4) + g(iris(0.72), at(86, -14)) + g(blade(120, 8, 14, 'lf', { veins: 1 }), at(94, 140, 1, 6)) + g(blade(96, 8, -12, 'dk', { veins: 1 }), at(82, 140, 1, -10)) +
    blob([[-26, -58], [2, -44], [16, 0], [16, 56], [2, 56], [0, 10], [-10, -28], [-34, -46]], 'bl') + curve([[-22, -50], [4, -30], [10, 50]], 'vn') +
    g(cup('ye', 'bl', 're'), at(-62, -62, 1.05, 62)) + g(waterLily(0.7, false), at(-88, -92, 1, -40)) +
    g(cup('ye', 'bl', 're'), at(8, 86, 1.15)) + g(waterLily(0.66, true), at(-72, 116)) + water(126, 104),
  // 15 The Devil — the bramble: canes that bind, and berries that tempt
  () => {
    const a: P[] = [[-92, 138], [-98, 60], [-60, -10], [0, -40], [60, -10], [70, 50], [30, 88], [-24, 74], [-40, 28], [-10, -4], [30, 12]];
    const b: P[] = [[92, 138], [102, 40], [70, -60], [10, -96], [-60, -86], [-96, -120]];
    const thorns = (ps: P[]) => ps.slice(1, -1).map(([x, y], i) => { const [px, py] = ps[i], ang = (Math.atan2(y - py, x - px) * 180) / Math.PI; return [0.33, 0.8].map((t, k) => g(poly([[-5, 0], [0, -13], [5, 0]], 'br'), at(px + (x - px) * t, py + (y - py) * t, 1, ang + (k ? 180 : 0)))).join(''); }).join('');
    const berry = (x: number, y: number, s: number, c: Cls = 'pl') => {
      let o = '';
      for (const [bx, by] of [[0, -14], [-9, -9], [9, -9], [-13, 1], [0, -2], [13, 1], [-8, 10], [8, 10], [0, 17]] as P[]) o += circle(bx, by, 7.4, c) + circle(bx - 2, by - 2.4, 1.6, 'wh');
      return g(ring(5, 0, () => blade(15, 4, 0, 'lf'), 0) , at(x, y - 18 * s, s)) + g(o, at(x, y, s));
    };
    return thorns(b) + stem(b, 5) + thorns(a) + stem(a, 6) +
      lf(-98, 60, 48, -50) + lf(96, 0, 50, 60, 'dk') + lf(70, -60, 46, 30) + lf(-60, -86, 46, -160, 'dk') + lf(-96, -120, 36, -40) + lf(-24, 74, 40, 200) + lf(62, 66, 40, 130) +
      berry(4, 34, 1.5) + berry(-56, -44, 1, 're') + berry(38, -122, 0.95) + berry(76, 96, 1, 're');
  },
  // 16 The Tower — the oak struck by lightning, split, its leaves falling
  () => {
    let o = blob([[-104, 133], [-40, 123], [0, 126], [40, 123], [104, 133], [0, 142]], 'lf');
    // the trunk split in two by the strike, each half leaning away
    o += blob([[-46, 132, 1], [-36, 70], [-40, 10], [-62, -40], [-92, -70, 1], [-56, -58], [-58, -104, 1], [-40, -52], [-22, -20], [-14, -44, 1], [-6, 20], [-14, 70], [-6, 128, 1]], 'br');
    o += blob([[48, 132, 1], [38, 70], [44, 16], [64, -30], [98, -52, 1], [60, -52], [66, -100, 1], [42, -46], [26, -10], [20, -36, 1], [6, 26], [14, 76], [4, 128, 1]], 'br');
    o += curve([[-30, 118], [-26, 60], [-32, 6], [-46, -30]], 'vn') + curve([[-18, 118], [-20, 70], [-18, 14]], 'vn') + curve([[32, 118], [28, 60], [34, 10], [46, -26]], 'vn') + curve([[20, 118], [22, 74], [20, 24]], 'vn');
    o += poly([[10, -178], [-22, -100], [-2, -104], [-16, -44], [2, -52], [-4, 24], [26, -72], [8, -66], [24, -118], [6, -114], [26, -178]], 'ye');
    return o + g(oakLeaf(38, 'or'), at(-88, -8, 1, -50)) + g(oakLeaf(36), at(92, 6, 1, 70)) + g(oakLeaf(34, 'or'), at(82, 86, 1, 150)) + g(oakLeaf(36), at(-84, 82, 1, -130)) + g(oakLeaf(32, 'or'), at(-94, -110, 1, 20)) + g(oakLeaf(32), at(92, -120, 1, -30)) + acorn(-70, 40, 1.1, 40) + acorn(74, 44, 1.1, -30);
  },
  // 17 The Star — the star of Bethlehem: one great bloom and seven small ones, dew falling
  () => {
    let o = stem([[0, 134], [3, 80], [0, -30]]) + [-1, 1].map((k) => g(blade(110, 8, k * 44, k > 0 ? 'dk' : 'lf', { veins: 1 }), at(k * 3, 132, 1, k * 24)) + g(blade(80, 7, k * 44, k > 0 ? 'lf' : 'dk', { veins: 1 }), at(k * 5, 132, 1, k * 46))).join('');
    o += starFlower(0, -42, 86);
    for (const [x, y, r] of [[-92, -92, 24], [-56, -136, 24], [0, -154, 28], [56, -136, 24], [92, -92, 24], [-98, -18, 20], [98, -18, 20]] as [number, number, number][]) o += starFlower(x, y, r, 'ye');
    for (const [x, y, s] of [[-40, 52, 1.2], [42, 48, 1], [-66, 84, 0.9], [68, 80, 1.1], [-20, 78, 0.8], [24, 86, 0.9]] as [number, number, number][]) o += drop(x, y, s);
    return o + water(132, 108);
  },
  // 18 The Moon — the moonflower, blooming only at night, a moth drawn to it under the crescent
  () => path('M-46 -168 A42 42 0 1 0 2 -106 A35 35 0 1 1 -46 -168Z', 'ye') +
    stem([[-86, 140], [-70, 96], [-20, 70], [-8, 30]]) + stem([[-40, 78], [28, 104], [72, 80]], 3) + lf(-74, 106, 50, -70, 'dk') + lf(-34, 76, 52, -34) + lf(20, 100, 44, 130, 'dk') + tendril(70, 82, 1.1, 1, 30) +
    g(blob([[0, 4], [9, -8], [11, -34], [4, -52], [0, -58, 1], [-4, -52], [-11, -34], [-9, -8]], 'wh') + curve([[-4, -4], [4, -26], [-1, -50]], 'vn') + curve([[4, -4], [8, -24], [2, -46]], 'vn') + ellipse(0, 4, 8, 5, 'lf'), at(74, 78, 1, 24)) +
    trumpetFace(-10, 12, 62) + g(moth(1), at(62, -82, 1, -16)),
  // 19 The Sun — the sunflower, turning to the light
  () => g(ring(24, 104, (i) => blade(i % 2 ? 26 : 40, 5, 0, i % 2 ? 'or' : 'ye')), 'translate(0 -26)') +
    stem([[0, 142], [-3, 110], [0, 60]], 9) + lf(-2, 132, 70, -76) + lf(-2, 124, 70, 74, 'dk') + g(sunflower(1.62), at(0, -26)),
  // 20 Judgement — three Easter lilies, trumpets of resurrection, rising together
  () => stem([[-16, 140], [-24, 80], [-54, 4]]) + stem([[16, 140], [24, 80], [54, 4]]) + stem([[0, 142], [0, 60], [0, -40]]) +
    [[-14, 116, -64, 'lf'], [14, 116, 64, 'dk'], [-24, 74, -80, 'dk'], [24, 74, 80, 'lf'], [0, 60, -30, 'lf'], [0, 40, 30, 'dk']].map(([x, y, a, c]) => g(blade(56, 7, (a as number) * 0.25, c as Cls, { veins: 1 }), at(x as number, y as number, 1, a as number))).join('') +
    g(lily(0.98), at(-56, 0, 1, -30)) + g(lily(0.98), at(56, 0, 1, 30)) + g(lily(1.2), at(0, -48)),
  // 21 The World — a wreath with the four flowers of the elements: rose, lily, iris, poppy
  () => g(laurel(100, 188, 352, 15, 30) + laurel(100, 172, 8, 15, 30), 'scale(0.96 1.22)') + starFlower(0, 0, 58) + ring(12, 74, (i) => star(0, 0, i % 3 ? 4 : 6, 'ye', 5)) +
    rose(0, -122, 32, 'ro', 'bh') + g(poppy(0.55), at(-94, 0)) + g(iris(0.52), at(94, -4)) + g(lily(0.62), at(0, 134)) + mirrored(lf(20, 132, 40, 80)),
];

// ───────────────────────── the suits ─────────────────────────

/** The suit symbols in the deck's own colours. */
export const NOUVEAU_SUITS: Record<string, () => string> = {
  wands: () => wand('br', 'lf', 're'),
  cups: () => cup('ye', 'bl', 're'),
  swords: () => sword('st2', 'ye', 're'),
  pentacles: () => pentacle('ye', 'or', 'ac'),
};

const SUIT_FLOWER: Record<string, (s?: number) => string> = {
  wands: (s = 1) => lily(s, 1, 'or', 're'),
  cups: (s = 1) => waterLily(s, false),
  swords: (s = 1) => iris(s),
  pentacles: (s = 1) => sunflower(s),
};
const BUD: Record<string, [Cls, Cls]> = { wands: ['or', 're'], cups: ['ro', 'bh'], swords: ['vi', 'bl'], pentacles: ['ye', 'or'] };

/** The suit flower at the rank's stage: Page a bud, Knight opening, Queen in bloom, King crowned, with offshoots. */
export function nouveauCourt(rank: number, suit: string, symbol: () => string): string {
  const flower = SUIT_FLOWER[suit] ?? SUIT_FLOWER.cups;
  const bud = (s: number) => rosebud(s, ...(BUD[suit] ?? BUD.cups));
  const item = (x: number, y: number, s: number) => g(symbol(), at(x, y, s));
  const lift = suit === 'wands' ? 26 : suit === 'cups' ? 14 : 0; // side-on flowers grow up from their base
  switch (rank) {
    case 11: // Page: a closed bud, two young leaves
      return stem([[0, 140], [6, 60], [0, -48]]) + lf(3, 74, 74, -48) + lf(4, 52, 70, 48, 'dk') + lf(2, 0, 40, -40, 'dk') + g(bud(1.7), at(0, -46)) +
        rays(0, -88, 62, 76, 20, 'tn', 7) + item(0, 92, 1.05);
    case 12: // Knight: half-open, bending in the wind, petals blown loose
      return stem([[-30, 140], [-26, 60], [6, -10], [44, -52]]) + stem([[-26, 56], [-58, 10], [-50, -36]], 3) + g(bud(0.95), at(-50, -36, 1, 10)) +
        lf(-28, 96, 66, -70) + lf(-20, 40, 62, 78, 'dk') + lf(-44, 26, 36, -80, 'dk') +
        g(flower(1.08), at(44, -56 + lift * 0.4, 1, 32)) +
        [[-96, -92, 1], [-104, -64, 0.8], [-92, -122, 0.9]].map(([x, y, k]) => curve([[x, y], [x + 30 * k, y - 8], [x + 62 * k, y + 2]], 'tn')).join('') + item(-34, 98, 1.05);
    case 13: // Queen: full bloom between two buds
      return stem([[0, 140], [5, 60], [0, -58]]) + stem([[2, 62], [-52, 40], [-88, -2]], 3) + stem([[2, 48], [52, 34], [88, -2]], 3) +
        lf(2, 86, 74, -66) + lf(3, 72, 74, 66, 'dk') + g(bud(0.95), at(-88, -2, 1, -18)) + g(bud(0.95), at(88, -2, 1, 18)) +
        g(flower(1.4), at(0, -72 + lift)) + item(0, 98, 1.05);
    default: // King: three blooms under a crown
      return stem([[0, 140], [4, 60], [0, -40]], 6) + stem([[2, 74], [-40, 46], [-74, 2]], 4) + stem([[2, 60], [40, 40], [74, 2]], 4) +
        lf(2, 100, 62, -86) + lf(2, 90, 62, 86, 'dk') + lf(1, 20, 40, -40, 'dk') + lf(1, 14, 40, 40) +
        g(flower(0.76), at(-76, -8 + lift * 0.5, 1, -20)) + g(flower(0.76), at(76, -8 + lift * 0.5, 1, 20)) + g(flower(1.16), at(0, -64 + lift)) +
        g(crownOf(suit === 'pentacles' ? 46 : 52), at(0, -154)) + item(0, 100, 1.05);
  }
}

// ───────────────────────── pips: a flowering vine behind the suit ─────────────────────────

/** Where the vine flowers on each pip card: the gaps the symbols leave. */
const BLOOMS: Record<number, [number, number, number][]> = {
  2: [[-92, 0, 0.62], [92, 0, 0.62]],
  3: [[-92, -92, 0.5], [92, -92, 0.5], [-92, 92, 0.5], [92, 92, 0.5]],
  4: [[0, 0, 0.95]],
  5: [[0, -138, 0.5], [0, 138, 0.5]],
  6: [[0, -88, 0.55], [0, 88, 0.55]],
  7: [[0, 92, 0.6]],
  8: [[0, 0, 0.5]],
  9: [[0, -134, 0.45], [0, 134, 0.45]],
  10: [[0, 0, 0.45]],
};

/**
 * A central stem with paired leaves, flowering where the card is empty.
 * Leaves keep clear of the pips on the stem itself, so every symbol can be counted at a glance.
 */
export function pipVine(suit: string, count: number, points: P[]): string {
  const slim = suit === 'wands' || suit === 'swords';
  const reach = slim ? (count <= 3 ? 82 : 62) : 0;
  const onStem = points.filter(([x]) => x === 0).map(([, y]) => y);
  const clear = (y: number) => onStem.every((p) => Math.abs(p - y) > reach);
  const flower = SUIT_FLOWER[suit] ?? SUIT_FLOWER.cups;
  const lift = suit === 'wands' ? 26 : suit === 'cups' ? 16 : 0;
  let s = '';
  if (slim && onStem.length) {
    // a sword or wand on the stem would vanish into it, so the stem breaks off either side
    const gap = count <= 3 ? 72 : 54;
    let from = 244;
    for (const y of [...onStem].sort((a, b) => b - a)) {
      if (from - (y + gap) > 16) s += stem([[0, from], [0, y + gap]], 3);
      from = y - gap;
    }
    if (from > -198) s += stem([[0, from], [0, -214]], 3);
  } else s = stem([[0, 244], [7, 150], [-7, 50], [7, -50], [-7, -150], [0, -214]], 3);
  for (let i = 0; i < 9; i++) {
    const y = 214 - i * 50;
    if (!clear(y - 7)) continue;
    s += lf(0, y, count > 7 ? 26 : 34, -58, i % 2 ? 'dk' : 'lf') + lf(0, y - 14, count > 7 ? 26 : 34, 58, i % 2 ? 'lf' : 'dk');
  }
  if (clear(-226)) s += g(rosebud(0.6, ...(BUD[suit] ?? BUD.cups)), at(0, -212));
  for (const [x, y, k] of BLOOMS[count] ?? []) {
    if (x) s += stem([[0, y + 46], [x * 0.5, y + 30], [x, y + 8]], 2) + lf(x * 0.5, y + 32, 26, x > 0 ? 130 : -130);
    s += g(flower(k), at(x, y + lift * k));
  }
  return s;
}
