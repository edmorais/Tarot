// The four table tops. Each is a seamless tile, painted pixel by pixel, with a matching
// height map so the light catches the nap of the velvet or the edge of a flagstone.
// Over it, under the spread, lies a centrepiece: gold embroidery, a star chart,
// a carved wheel or an inked compass rose, drawn as SVG like the cards.
import * as THREE from 'three';
import { mulberry32 } from '../story/rng';
import { svgToCanvas } from '../art/render';
import { blade, circle, crescent, curve, g, GLYPHS, line, mirrored, path, poly, ring, star } from '../art/kit';

export type TablePattern = 'velvet' | 'stars' | 'parchment' | 'stone';

export interface Surface {
  map: THREE.Texture;
  bump: THREE.Texture;
  bumpScale: number;
  roughness: number;
}

const S = 1024;
/** how much of the table one tile covers, in card widths */
const TILE = 7.5;
export const TABLE_SIZE = 90;

type RGB = [number, number, number];
const rgb = (hex: string): RGB => {
  const v = parseInt(hex.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
};
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Tileable fractal noise, 0 to 1 (mean 0.5). fx and fy are whole cells per tile, so it can be stretched into fibres. */
function fractal(seed: number, fx: number, fy: number, octaves: number): Float32Array {
  const rng = mulberry32(seed);
  const out = new Float32Array(S * S);
  let amp = 0.5, total = 0;
  for (let o = 0; o < octaves && Math.max(fx, fy) <= S; o++) {
    const lat = new Float32Array(fx * fy);
    for (let i = 0; i < lat.length; i++) lat[i] = rng();
    const x0 = new Uint16Array(S), x1 = new Uint16Array(S), wx = new Float32Array(S);
    for (let x = 0; x < S; x++) {
      const u = (x / S) * fx, i = Math.floor(u), f = u - i;
      x0[x] = i % fx;
      x1[x] = (i + 1) % fx;
      wx[x] = f * f * (3 - 2 * f);
    }
    for (let y = 0; y < S; y++) {
      const v = (y / S) * fy, j = Math.floor(v), f = v - j, wy = f * f * (3 - 2 * f);
      const r0 = (j % fy) * fx, r1 = ((j + 1) % fy) * fx;
      for (let x = 0, k = y * S; x < S; x++, k++) {
        const a = lat[r0 + x0[x]], b = lat[r0 + x1[x]], c = lat[r1 + x0[x]], d = lat[r1 + x1[x]];
        const top = a + (b - a) * wx[x], bot = c + (d - c) * wx[x];
        out[k] += (top + (bot - top) * wy) * amp;
      }
    }
    total += amp;
    amp *= 0.5;
    fx *= 2;
    fy *= 2;
  }
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}

/** What a painter returns for each pixel: colour, then height from 0 to 1. */
type Painter = (i: number, x: number, y: number, out: Float32Array) => void;

function canvas(): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = c.height = S;
  return [c, c.getContext('2d')!];
}

function velvet(base: RGB): Painter {
  const rng = mulberry32(4);
  const folds = fractal(11, 3, 2, 3); // where the cloth was brushed the other way
  const nap = fractal(12, 24, 80, 3);
  const pile = fractal(13, 256, 512, 2);
  return (i, _x, _y, o) => {
    const crushed = smooth(0.4, 0.62, folds[i] + (nap[i] - 0.5) * 0.22);
    const k = 0.74 + crushed * 0.42 + (nap[i] - 0.5) * 0.22 + (pile[i] - 0.5) * 0.34 + (rng() - 0.5) * 0.08;
    o[0] = base[0] * k + crushed * 5;
    o[1] = base[1] * k;
    o[2] = base[2] * k + crushed * 2;
    o[3] = folds[i] * 0.5 + nap[i] * 0.18 + pile[i] * 0.32;
  };
}

function nightSky(base: RGB): Painter {
  const rng = mulberry32(8);
  const cloud = fractal(21, 3, 3, 6);
  const warp = fractal(22, 2, 2, 4);
  const hue = fractal(23, 2, 3, 3);
  const dust = fractal(24, 7, 7, 5);
  return (i, _x, _y, o) => {
    // clouds of violet and teal, bright at the heart and cut by dark lanes of dust, over near-black
    const veil = smooth(0.38, 0.62, cloud[i] * 0.6 + warp[i] * 0.4);
    const core = smooth(0.48, 0.68, cloud[i]) * veil;
    const lane = 1 - smooth(0.5, 0.64, dust[i]) * 0.65;
    const h = smooth(0.36, 0.64, hue[i]);
    const k = 0.34 + warp[i] * 0.42 + (rng() - 0.5) * 0.05;
    const v = veil * lane, c = core * lane;
    o[0] = base[0] * k + v * (74 - 58 * h) + c * 74;
    o[1] = base[1] * k + v * (28 + 44 * h) + c * 66;
    o[2] = base[2] * k + v * (100 - 6 * h) + c * 74;
    o[3] = 0.5;
  };
}

function parchment(base: RGB): Painter {
  const rng = mulberry32(6);
  const tone = fractal(31, 3, 4, 5);
  const fibre = fractal(32, 40, 160, 3);
  const fibre2 = fractal(33, 170, 36, 3);
  const pores = fractal(34, 256, 256, 2);
  return (i, _x, _y, o) => {
    const f = (fibre[i] + fibre2[i]) / 2;
    const k = 1.02 + (tone[i] - 0.5) * 0.24 + (f - 0.5) * 0.12 - smooth(0.7, 0.9, pores[i]) * 0.07 + (rng() - 0.5) * 0.025;
    const warm = (tone[i] - 0.5) * 34; // darker skin is also redder
    o[0] = base[0] * k + 6;
    o[1] = base[1] * k + warm * 0.35;
    o[2] = base[2] * k + warm;
    o[3] = tone[i] * 0.4 + f * 0.4 + pores[i] * 0.2;
  };
}

function flagstones(base: RGB): Painter {
  const N = 4; // slabs each way in one tile
  const rng = mulberry32(19);
  const px = new Float32Array(N * N), py = new Float32Array(N * N), shade = new Float32Array(N * N), warmth = new Float32Array(N * N), lie = new Float32Array(N * N);
  for (let k = 0; k < N * N; k++) {
    px[k] = 0.16 + rng() * 0.68;
    py[k] = 0.16 + rng() * 0.68;
    shade[k] = 0.8 + rng() * 0.42;
    warmth[k] = rng() - 0.5;
    lie[k] = rng();
  }
  const wob = fractal(41, 12, 12, 4), wob2 = fractal(42, 12, 12, 4);
  const cloud = fractal(43, 6, 6, 5);
  const cleft = fractal(44, 10, 34, 5); // slate splits in long shallow steps
  const grit = fractal(45, 256, 256, 2);
  const moss = fractal(46, 5, 5, 5);
  return (i, x, y, o) => {
    const u = (x / S) * N + (wob[i] - 0.5) * 0.3, v = (y / S) * N + (wob2[i] - 0.5) * 0.3;
    const cu = Math.floor(u), cv = Math.floor(v);
    let d1 = 9, d2 = 9, id = 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      const k = ((cv + b + N) % N) * N + ((cu + a + N) % N);
      const dx = cu + a + px[k] - u, dy = cv + b + py[k] - v;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < d1) { d2 = d1; d1 = d; id = k; } else if (d < d2) d2 = d;
    }
    const edge = d2 - d1;
    const joint = 1 - smooth(0.02, 0.07, edge);
    const step = Math.floor(cleft[i] * 9) / 9;
    const k = shade[id] * (0.8 + (cloud[i] - 0.5) * 0.5 + (step - 0.5) * 0.5 + (grit[i] - 0.5) * 0.34) * (1 - joint * 0.72);
    const green = smooth(0.5, 0.68, moss[i] + (grit[i] - 0.5) * 0.2) * smooth(0.15, 0.02, edge) * 0.6;
    const w = warmth[id] * 9;
    o[0] = (base[0] + w) * k * (1 - green * 0.3) + green * 9;
    o[1] = (base[1] + w * 0.3) * k + green * 11 * (0.5 + grit[i]);
    o[2] = (base[2] - w) * k * (1 - green * 0.3);
    o[3] = (0.42 + lie[id] * 0.12 + step * 0.22 + grit[i] * 0.1) * smooth(0.0, 0.11, edge) + green * 0.2 * grit[i];
  };
}

/** The far stars, silver and a little gold. */
function farStars(ctx: CanvasRenderingContext2D) {
  const rng = mulberry32(77);
  const wrapped = (x: number, y: number, r: number, draw: (x: number, y: number) => void) => {
    for (const ox of x < r ? [0, S] : x > S - r ? [0, -S] : [0]) for (const oy of y < r ? [0, S] : y > S - r ? [0, -S] : [0]) draw(x + ox, y + oy);
  };
  for (let k = 0; k < 620; k++) {
    const x = rng() * S, y = rng() * S, r = 0.5 + rng() ** 3 * 1.5, a = 0.25 + rng() * 0.5;
    ctx.fillStyle = rng() < 0.2 ? `rgba(255,226,170,${a})` : `rgba(214,224,255,${a})`;
    wrapped(x, y, 3, (px, py) => { ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill(); });
  }
  for (let k = 0; k < 14; k++) {
    const x = rng() * S, y = rng() * S, r = 5 + rng() * 7;
    ctx.fillStyle = k % 3 ? 'rgba(216,226,255,0.8)' : 'rgba(255,222,160,0.8)';
    wrapped(x, y, r, (px, py) => {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const q = i % 2 ? r * 0.2 : r, t = (i * Math.PI) / 4;
        ctx.lineTo(px + Math.sin(t) * q, py - Math.cos(t) * q);
      }
      ctx.fill();
    });
  }
}

const SPEC: Record<TablePattern, { paint: (base: RGB) => Painter; bumpScale: number; roughness: number }> = {
  velvet: { paint: velvet, bumpScale: 5, roughness: 0.95 },
  stars: { paint: nightSky, bumpScale: 0, roughness: 0.9 },
  parchment: { paint: parchment, bumpScale: 0.9, roughness: 0.9 },
  stone: { paint: flagstones, bumpScale: 9, roughness: 0.72 },
};

/** Paint a table top. The caller disposes the two textures when the table changes. */
export function tableSurface(pattern: TablePattern, base: string): Surface {
  const spec = SPEC[pattern];
  const paint = spec.paint(rgb(base));
  const [cc, cg] = canvas();
  const [hc, hg] = canvas();
  const colour = cg.createImageData(S, S), height = hg.createImageData(S, S);
  const o = new Float32Array(4);
  for (let y = 0, i = 0; y < S; y++) {
    for (let x = 0; x < S; x++, i++) {
      paint(i, x, y, o);
      const p = i * 4;
      colour.data[p] = o[0];
      colour.data[p + 1] = o[1];
      colour.data[p + 2] = o[2];
      height.data[p] = height.data[p + 1] = height.data[p + 2] = o[3] * 255;
      colour.data[p + 3] = height.data[p + 3] = 255;
    }
  }
  cg.putImageData(colour, 0, 0);
  hg.putImageData(height, 0, 0);
  if (pattern === 'stars') farStars(cg);
  const tile = (c: HTMLCanvasElement, srgb: boolean) => {
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.setScalar(TABLE_SIZE / TILE);
    t.anisotropy = 8;
    return t;
  };
  return { map: tile(cc, true), bump: tile(hc, false), bumpScale: spec.bumpScale, roughness: spec.roughness };
}

// ───────────────────────── centrepieces ─────────────────────────
// Drawn in a 1000 × 1000 box around the origin, the outer edge at radius 490.

const DECAL_PX = 1536;

/** Kit classes in one or two flat colours. */
const inks = (main: string, second: string, width: number) =>
  `.ln,.tn,.vn{fill:none;stroke:${main};stroke-linecap:round;stroke-linejoin:round}.ln{stroke-width:${width}}.tn{stroke-width:${width * 0.55}}.vn{stroke-width:${width * 0.4};opacity:.7}
   .ac,.fl{fill:${main}}.hl{fill:${second};stroke:${main};stroke-width:${width * 0.5}}`;

const SIGNS = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces'];

const ticks = (r: number, count: number, len: (i: number) => number) => ring(count, r, (i) => line(0, 0, 0, len(i), 'tn'));

/** Velvet: a sunburst inside a laurel, stitched in gold thread. */
function embroidery(): string {
  const cord = (r: number, w: number) => ring(Math.round(r * 0.42), r, () => path(`M-7 ${w} Q0 ${w} 0 0 Q0 ${-w} 7 ${-w}`, 'tn'));
  return (
    circle(0, 0, 488, 'ln') + cord(476, 6) + circle(0, 0, 464, 'ln') +
    ring(48, 424, (i) => (i % 4 ? blade(34, 9, i % 2 ? 6 : -6, 'hl', { veins: 1 }) : star(0, -16, 13, 'ac', 8, 0.4)), 0) +
    circle(0, 0, 410, 'tn') +
    ring(24, 372, (i) => (i % 2 ? circle(0, -8, 5, 'ac') : mirrored(curve([[0, 22], [12, 6], [30, 2], [34, -14], [22, -18], [18, -8]], 'ln')) + blade(30, 7, 0, 'hl', { veins: 1 }))) +
    circle(0, 0, 340, 'tn') + cord(330, 5) + circle(0, 0, 320, 'tn') +
    ring(32, 150, (i) => (i % 2 ? blade(120, 9, 14, 'hl', { peak: 0.3 }) : poly([[-10, 0], [0, -158], [10, 0]], 'hl') + line(0, 0, 0, -140, 'tn'))) +
    circle(0, 0, 148, 'ln') + cord(138, 5) + circle(0, 0, 128, 'ln')
  );
}

/** Starry Night: the plate of an astrolabe. */
function starChart(): string {
  let s = circle(0, 0, 490, 'ln') + circle(0, 0, 470, 'tn') + ticks(490, 180, (i) => (i % 15 ? (i % 5 ? 8 : 13) : 20));
  s += circle(0, 0, 400, 'ln') + ticks(400, 72, (i) => (i % 6 ? 9 : 0));
  s += SIGNS.map((z, i) => {
    const a = ((i * 30 - 75) * Math.PI) / 180, b = a + Math.PI / 12;
    return g(GLYPHS[z](), `translate(${(Math.cos(a) * 435).toFixed(1)} ${(Math.sin(a) * 435).toFixed(1)}) scale(1.35)`) + line(Math.cos(b) * 400, Math.sin(b) * 400, Math.cos(b) * 470, Math.sin(b) * 470, 'tn');
  }).join('');
  // equator, tropics, and the ecliptic riding off-centre between them
  for (const r of [310, 220, 130]) s += circle(0, 0, r, 'tn');
  s += circle(0, -82, 228, 'ln') + circle(0, -82, 214, 'tn') + g(ticks(228, 72, () => 14), 'translate(0 -82)');
  s += ring(12, 0, () => line(0, -130, 0, -400, 'vn'));
  for (const k of [-1, 1]) for (const r of [360, 480, 700]) s += path(`M${k * 400} 0 A${r} ${r} 0 0 ${k > 0 ? 0 : 1} ${-k * 0} ${-400 + (700 - r) * 0.1}`, 'vn');
  const rng = mulberry32(12);
  for (let i = 0; i < 54; i++) {
    const a = rng() * Math.PI * 2, r = 60 + rng() * 320;
    s += star(Math.cos(a) * r, Math.sin(a) * r, 4 + rng() ** 2 * 11, 'ac', 4, 0.26);
  }
  return s + star(0, 0, 60, 'hl', 8, 0.4) + circle(0, 0, 16, 'ac');
}

/** Slate & Stone: a wheel of moons and seasons, cut into the slab. */
function carving(): string {
  let s = circle(0, 0, 486, 'ln') + circle(0, 0, 462, 'ln') + circle(0, 0, 352, 'ln') + circle(0, 0, 336, 'tn');
  s += ring(8, 407, (i) => {
    return i === 0 ? circle(0, 0, 32, 'ac') : i === 4 ? circle(0, 0, 32, 'ln') + circle(0, 0, 24, 'tn') : crescent(0, 0, 32, 'ac', i < 4 ? 1 : -1);
  });
  s += ring(8, 407, () => line(0, -46, 0, 46, 'ln') + mirrored(curve([[0, 20], [22, 14], [26, -8], [10, -14], [8, 0]], 'ln')), 22.5);
  // a chain of circles around an eight-rayed star
  s += ring(8, 231, () => circle(0, 0, 104, 'ln') + circle(0, 0, 8, 'ac'));
  return s + circle(0, 0, 126, 'tn') + star(0, 0, 112, 'ln', 8, 0.44) + circle(0, 0, 26, 'ln');
}

/** Parchment: a chart-maker's compass rose, its rhumb lines running off across the sheet. */
function compass(): string {
  let s = ring(32, 0, (i) => line(0, -120, 0, i % 2 ? -470 : -498, i % 4 ? 'vn' : 'tn'));
  s += circle(0, 0, 452, 'ln') + circle(0, 0, 440, 'tn') + circle(0, 0, 404, 'tn') + ticks(440, 180, (i) => (i % 15 ? (i % 5 ? 12 : 20) : 36));
  s += ring(16, 330, (i) => (i % 2 ? circle(0, 0, 5, 'ac') : mirrored(curve([[0, 16], [16, 8], [26, -6], [16, -16], [10, -6]], 'tn'))), 11.25);
  s += circle(0, 0, 300, 'ln') + circle(0, 0, 290, 'tn');
  const point = (len: number, w: number) => poly([[0, -len], [w, -w], [0, 0]], 'ac') + poly([[0, -len], [-w, -w], [0, 0]], 'hl');
  s += ring(8, 0, () => point(210, 24), 22.5) + ring(4, 0, () => point(280, 40), 45) + ring(4, 0, () => point(398, 52));
  // the lily that marks north
  s += g(blade(64, 15, 0, 'ac') + mirrored(curve([[4, -6], [22, -20], [34, -10], [28, 4]], 'ln')) + line(-16, 0, 16, 0, 'ln'), 'translate(0 -408)');
  return s + circle(0, 0, 34, 'hl') + circle(0, 0, 20, 'tn') + star(0, 0, 16, 'ac', 8, 0.4);
}

function decalSvg(pattern: TablePattern): string {
  const wrap = (style: string, body: string) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-500 -500 1000 1000" width="${DECAL_PX}" height="${DECAL_PX}"><style>${style}</style>${body}</svg>`;
  switch (pattern) {
    case 'velvet':
      return wrap(inks('#dcae58', 'rgba(150,92,34,0.75)', 3.4), embroidery());
    case 'stars':
      return wrap(inks('#b4c2f4', 'rgba(60,78,150,0.6)', 2.2), starChart());
    case 'parchment':
      return wrap(inks('#5a3614', 'rgba(236,216,178,0.5)', 2.6), compass());
    case 'stone': {
      // cut into the slab: shadow on the side toward the light, a lit lip on the far side
      const cut = carving();
      const layer = (id: string, c: string, w: number) => inks(c, 'none', w).replace(/(^|\}|,)\s*\./g, `$1.${id} .`);
      return wrap(
        layer('lip', 'rgba(214,210,198,0.4)', 5.5) + layer('cut', 'rgba(8,9,10,0.78)', 6),
        `<g class="lip" transform="translate(-2.4 3)">${cut}</g><g class="cut">${cut}</g>`,
      );
    }
  }
}

/** Rub the gold thread away unevenly, as if from years of hands and cards. */
function wear(c: HTMLCanvasElement) {
  const patches = fractal(51, 5, 5, 4), threads = fractal(52, 128, 128, 3);
  const [m, mg] = canvas();
  const img = mg.createImageData(S, S);
  for (let i = 0; i < S * S; i++) img.data[i * 4 + 3] = 255 * clamp01(smooth(0.36, 0.66, patches[i]) * 0.7 + (threads[i] - 0.5) * 0.9);
  mg.putImageData(img, 0, 0);
  const g2 = c.getContext('2d')!;
  g2.globalCompositeOperation = 'destination-out';
  g2.drawImage(m, 0, 0, c.width, c.height);
  return c;
}

const decals = new Map<TablePattern, Promise<HTMLCanvasElement>>();

export function centrepiece(pattern: TablePattern): Promise<HTMLCanvasElement> {
  let p = decals.get(pattern);
  if (!p) {
    p = svgToCanvas(decalSvg(pattern), DECAL_PX, DECAL_PX).then((c) => (pattern === 'velvet' ? wear(c) : c));
    decals.set(pattern, p);
    p.catch(() => decals.delete(pattern));
  }
  return p;
}
