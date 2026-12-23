// The two original deck styles. Each produces complete card SVGs (600×1050)
// and draws its lettering on a canvas afterwards, so it can use the app fonts.
import { type CardDef, type Element, type Suit } from '../data/cards';
import { mulberry32, hashString } from '../story/rng';
import {
  circle, crescent, g, glyphFor, line, path, PIP_LAYOUT, rays, rect, star, SUIT_SYMBOL,
} from './kit';
import { asterismLinks, atlasGrid, CELESTIAL_EMBLEMS, celestialCourt } from './celestial';
import { lf, NOUVEAU_EMBLEMS, NOUVEAU_SUITS, nouveauCourt, pipVine, rose, starFlower, stem } from './nouveau';

export type ArtDeckId = 'celestial' | 'nouveau';
export type Mode = 'color' | 'mask';

export const W = 600;
export const H = 1050;
const CX = 300;
const CY = 490;

const ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI'];

export interface ArtDeck {
  id: ArtDeckId;
  metal: boolean;
  face(card: CardDef, mode: Mode): string;
  back(mode: Mode): string;
  letter(ctx: CanvasRenderingContext2D, card: CardDef, mode: Mode): void;
}

const svgOpen = (defs: string, style: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${defs}</defs><style>${style}</style>`;

interface PictureOpts {
  majorScale: number;
  courtScale: number;
  /** how far apart the pips stand, across and down */
  pipSpread: [number, number];
  pipY: number;
  /** pip size on cards with up to 3, up to 6, up to 7 and more */
  pipSize: [number, number, number, number];
  aceExtra: string;
  /** this deck's own drawings for the 22 Major Arcana */
  emblems: (() => string)[];
  /** this deck's court composition */
  court: (rank: number, suit: Suit, symbol: () => string) => string;
  suits: Record<string, () => string>;
  /** drawn under the pips, given their positions (centred on the pips) */
  pipDecor?: (points: [number, number][], card: CardDef) => string;
}

/** The card's central picture: emblem, pips or court figure. */
function picture(card: CardDef, opts: PictureOpts): string {
  if (card.arcana === 'major') return g(opts.emblems[card.rank](), `translate(${CX} ${CY}) scale(${opts.majorScale})`);
  const suit = card.suit as Suit;
  const sym = opts.suits[suit];
  if (card.rank > 10) return g(opts.court(card.rank, suit, sym), `translate(${CX} ${CY}) scale(${opts.courtScale})`);
  if (card.rank === 1) return opts.aceExtra + g(sym(), `translate(${CX} ${CY}) scale(2.5)`);
  const s = opts.pipSize[card.rank <= 3 ? 0 : card.rank <= 6 ? 1 : card.rank === 7 ? 2 : 3];
  const [sx, sy] = opts.pipSpread;
  const tilt = suit === 'swords' || suit === 'wands' ? 18 : 0;
  const layout = PIP_LAYOUT[card.rank];
  const points = layout.map(([x, y]) => [x * sx, y * sy] as [number, number]);
  return (
    (opts.pipDecor ? g(opts.pipDecor(points, card), `translate(${CX} ${opts.pipY})`) : '') +
    layout
      .map(([x, y]) => {
        // swords and wands lean outward, like crossed blades and staves
        const rot = x === 0 ? 0 : x < 0 ? -tilt : tilt;
        return g(sym(), `translate(${CX + x * sx} ${opts.pipY + y * sy}) rotate(${rot}) scale(${s})`);
      })
      .join('')
  );
}

/** The card's astrological glyph in a small medallion. */
function medallion(card: CardDef, y: number, r: number, ring: string) {
  return ring + g(glyphFor(card.arcana, card.rank, card.element), `translate(${CX} ${y}) scale(${(r / 22).toFixed(2)})`);
}

/** Cards are lettered in Marcellus SC, the app's heading face. */
export const LETTER_FONT = "'Marcellus SC', Georgia, serif";

/** Mixed case on purpose: Marcellus SC turns lowercase into true small capitals. */
function titleOf(card: CardDef) {
  return card.name;
}

function numeralOf(card: CardDef) {
  if (card.arcana === 'major') return ROMAN[card.rank];
  return card.rank <= 10 ? ROMAN[card.rank] : '';
}

function fitFont(ctx: CanvasRenderingContext2D, text: string, font: (px: number) => string, start: number, maxW: number) {
  let px = start;
  ctx.font = font(px);
  while (ctx.measureText(text).width > maxW && px > 14) {
    px -= 1;
    ctx.font = font(px);
  }
}

function spaced(ctx: CanvasRenderingContext2D, px: number) {
  const c = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
  if ('letterSpacing' in c) c.letterSpacing = `${px}px`;
}

// ───────────────────────────── Celestial ─────────────────────────────

const GOLD = ['#f8e7ad', '#d9b464', '#9e7632', '#e9cd85'];

function celestialStyle(mode: Mode) {
  const gold = mode === 'mask' ? '#fff' : 'url(#gold)';
  return `
    .ln{fill:none;stroke:${gold};stroke-width:3.2;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke}
    .tn{fill:none;stroke:${gold};stroke-width:1.3;vector-effect:non-scaling-stroke}
    .fl{fill:${mode === 'mask' ? '#000' : 'rgba(217,180,100,0.10)'};stroke:${gold};stroke-width:3.2;stroke-linejoin:round;vector-effect:non-scaling-stroke}
    .hl{fill:${mode === 'mask' ? 'url(#hatchm)' : 'url(#hatch)'};stroke:${gold};stroke-width:2.2;vector-effect:non-scaling-stroke}
    .gd{fill:${gold};stroke:none}
    .ac{fill:${gold};stroke:none}
    .vn{fill:none;stroke:${gold};stroke-width:1.1;stroke-linecap:round;opacity:.6;vector-effect:non-scaling-stroke}
    .fg{fill:${mode === 'mask' ? '#000' : 'url(#figure)'};stroke:${gold};stroke-width:1.9;stroke-linejoin:round;vector-effect:non-scaling-stroke}
    .st{fill:${mode === 'mask' ? '#000' : '#fff'}}`;
}

function celestialDefs() {
  return `
    <!-- anchored to the card, not to each shape: a shape-relative gradient leaves
         perfectly horizontal or vertical lines (zero-height boxes) unpainted.
         Reflected bands give a foil-like sheen across the card. -->
    <linearGradient id="gold" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="170" y2="290" spreadMethod="reflect">
      <stop offset="0" stop-color="${GOLD[0]}"/><stop offset="0.45" stop-color="${GOLD[1]}"/>
      <stop offset="0.7" stop-color="${GOLD[2]}"/><stop offset="1" stop-color="${GOLD[3]}"/>
    </linearGradient>
    <linearGradient id="sky" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0" stop-color="#0a0e2a"/><stop offset="0.5" stop-color="#18205a"/><stop offset="1" stop-color="#090c24"/>
    </linearGradient>
    <!-- engraved figures: a solid, moonlit blue, so they stand in front of the chart lines -->
    <linearGradient id="figure" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stop-color="#3d4b96"/><stop offset="0.5" stop-color="#232e6c"/><stop offset="1" stop-color="#141b48"/></linearGradient>
    <radialGradient id="halo"><stop offset="0" stop-color="#f3d58c" stop-opacity="0.22"/><stop offset="1" stop-color="#f3d58c" stop-opacity="0"/></radialGradient>
    <filter id="glow" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="5"/></filter>
    <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
      <rect width="6" height="6" fill="rgba(217,180,100,0.10)"/><line x1="1" y1="0" x2="1" y2="6" stroke="#d9b464" stroke-width="1.2" opacity="0.6"/>
    </pattern>
    <pattern id="hatchm" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
      <rect width="6" height="6" fill="#000"/><line x1="1" y1="0" x2="1" y2="6" stroke="#fff" stroke-width="1.2" opacity="0.6"/>
    </pattern>
    ${NEBULA.map((c, i) => `<radialGradient id="nb${i}"><stop offset="0" stop-color="${c}" stop-opacity="0.38"/><stop offset="0.6" stop-color="${c}" stop-opacity="0.08"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join('')}`;
}

/** Gold art over a soft blurred copy of itself, so it seems to give off light. */
const luminous = (art: string, mode: Mode) =>
  mode === 'color' ? `<g filter="url(#glow)" opacity="0.5">${art}</g>${art}` : art;

const NEBULA = ['#7a4cc0', '#2f8a9a', '#b0508a', '#4a5ad0'];

/** Soft clouds of colour behind the stars, different on every card. */
function nebula(seed: string) {
  const rng = mulberry32(hashString(seed + ':nebula'));
  let s = '';
  for (let i = 0; i < 3; i++) {
    const x = 60 + rng() * (W - 120), y = 80 + rng() * (H - 160);
    const rx = 140 + rng() * 160, ry = 90 + rng() * 120;
    s += `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${rx.toFixed(0)}" ry="${ry.toFixed(0)}" fill="url(#nb${Math.floor(rng() * NEBULA.length)})" transform="rotate(${(rng() * 180).toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)})"/>`;
  }
  return s;
}

/** A filigree corner: two arcs, a curl and a star, drawn for the top-left. */
function filigree() {
  return (
    path('M32 92 A60 60 0 0 1 92 32', 'tn') + path('M32 70 A38 38 0 0 1 70 32', 'tn') +
    path('M44 104 Q44 60 64 52 Q74 48 72 58 Q70 66 62 62', 'tn') + path('M104 44 Q60 44 52 64 Q48 74 58 72 Q66 70 62 62', 'tn') +
    star(32, 32, 14, 'ac', 4, 0.3) + circle(54, 54, 3, 'ac')
  );
}

const corners = (draw: () => string) =>
  draw() + g(draw(), `translate(${W} 0) scale(-1 1)`) + g(draw(), `translate(0 ${H}) scale(1 -1)`) + g(draw(), `translate(${W} ${H}) scale(-1 -1)`);

function starfield(seed: string, count: number) {
  const rng = mulberry32(hashString(seed));
  let s = '';
  for (let i = 0; i < count; i++) {
    const x = 30 + rng() * (W - 60), y = 30 + rng() * (H - 60);
    s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.5 + rng() * 1.3).toFixed(2)}" class="st" opacity="${(0.25 + rng() * 0.65).toFixed(2)}"/>`;
  }
  for (let i = 0; i < 7; i++) s += star(40 + rng() * (W - 80), 40 + rng() * (H - 80), 4 + rng() * 4, 'ac', 4, 0.3);
  return s;
}

function celestialFrame() {
  let s = rect(20, 20, W - 40, H - 40, 'ln', 22).replace('class="ln"', 'class="ln" style="stroke-width:3"') + rect(32, 32, W - 64, H - 64, 'tn', 14);
  s += corners(filigree);
  // zodiac ring
  s += circle(CX, CY, 238, 'tn') + circle(CX, CY, 224, 'tn');
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const r2 = i % 6 === 0 ? 238 : 231;
    s += `<line x1="${(CX + Math.cos(a) * 224).toFixed(1)}" y1="${(CY + Math.sin(a) * 224).toFixed(1)}" x2="${(CX + Math.cos(a) * r2).toFixed(1)}" y2="${(CY + Math.sin(a) * r2).toFixed(1)}" class="tn"/>`;
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + Math.PI / 12;
    s += circle(CX + Math.cos(a) * 231, CY + Math.sin(a) * 231, 3, 'ac');
  }
  // numeral cartouche and title rules
  s += line(120, 116, 238, 116, 'tn') + line(362, 116, 480, 116, 'tn') + star(120, 116, 6, 'ac', 4, 0.3) + star(480, 116, 6, 'ac', 4, 0.3);
  s += line(80, 918, 520, 918, 'tn') + line(80, 1004, 520, 1004, 'tn') + star(CX, 918, 8, 'ac', 4, 0.3) + star(CX, 1004, 8, 'ac', 4, 0.3);
  return s;
}

const celestial: ArtDeck = {
  id: 'celestial',
  metal: true,
  face(card, mode) {
    return (
      svgOpen(celestialDefs(), celestialStyle(mode)) +
      `<rect width="${W}" height="${H}" fill="${mode === 'mask' ? '#000' : 'url(#sky)'}"/>` +
      (mode === 'color' ? nebula(card.id) : '') +
      starfield(card.id, 110) +
      (mode === 'color' ? `<circle cx="${CX}" cy="${CY}" r="260" fill="url(#halo)"/>` : '') +
      celestialFrame() +
      (card.arcana === 'major' ? g(atlasGrid(222), `translate(${CX} ${CY})`) : '') +
      luminous(
        picture(card, {
          majorScale: 1.82,
          courtScale: 1.5,
          pipSpread: [1.45, 1.42],
          pipY: CY,
          pipSize: [1.3, 1.08, 0.86, 0.78],
          suits: SUIT_SYMBOL,
          aceExtra: rays(CX, CY, 150, 200, 36, 'tn', 18) + circle(CX, CY, 150, 'tn'),
          emblems: CELESTIAL_EMBLEMS,
          court: (rank, _suit, sym) => celestialCourt(rank, sym),
          pipDecor: (points) => asterismLinks(points),
        }),
        mode,
      ) +
      // a faint arc of stars above the ring, the glyph medallion below it
      path(`M150 232 Q${CX} 150 450 232`, 'tn') + star(222, 196, 6, 'ac', 4, 0.3) + star(CX, 178, 8, 'ac', 4, 0.3) + star(378, 196, 6, 'ac', 4, 0.3) +
      medallion(
        card, 818, 30,
        circle(CX, 818, 42, 'tn') + circle(CX, 818, 35, 'tn') + line(180, 818, 252, 818, 'tn') + line(348, 818, 420, 818, 'tn') +
          star(174, 818, 5, 'ac', 4, 0.3) + star(426, 818, 5, 'ac', 4, 0.3),
      ) +
      '</svg>'
    );
  },
  back(mode) {
    let s = svgOpen(celestialDefs(), celestialStyle(mode)) +
      `<rect width="${W}" height="${H}" fill="${mode === 'mask' ? '#000' : 'url(#sky)'}"/>` +
      (mode === 'color' ? nebula('celestial-back') : '') + starfield('celestial-back', 150);
    s += rect(20, 20, W - 40, H - 40, 'ln', 22) + rect(32, 32, W - 64, H - 64, 'tn', 14) + corners(filigree);
    const cy = H / 2;
    s += circle(CX, cy, 236, 'ln') + circle(CX, cy, 222, 'tn') + circle(CX, cy, 130, 'tn');
    s += rays(CX, cy, 134, 214, 48, 'tn', 30);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      s += star(CX + Math.cos(a) * 229, cy + Math.sin(a) * 229, 8, 'ac', 4, 0.3);
    }
    s += circle(CX, cy, 76, 'fl') + rays(CX, cy, 82, 112, 16, 'ln', 10) + star(CX, cy, 46, 'hl', 8, 0.42) + circle(CX, cy, 12, 'ac');
    s += crescent(CX - 170, cy, 26, 'fl', -1) + crescent(CX + 170, cy, 26, 'fl', 1);
    s += star(CX, cy - 330, 22, 'ac', 8, 0.35) + star(CX, cy + 330, 22, 'ac', 8, 0.35);
    s += line(CX - 120, cy - 330, CX - 40, cy - 330, 'tn') + line(CX + 40, cy - 330, CX + 120, cy - 330, 'tn');
    s += line(CX - 120, cy + 330, CX - 40, cy + 330, 'tn') + line(CX + 40, cy + 330, CX + 120, cy + 330, 'tn');
    return s + '</svg>';
  },
  letter(ctx, card, mode) {
    const grad = ctx.createLinearGradient(0, 80, 0, 1010);
    if (mode === 'mask') {
      grad.addColorStop(0, '#fff');
      grad.addColorStop(1, '#fff');
    } else {
      grad.addColorStop(0, GOLD[0]);
      grad.addColorStop(0.5, GOLD[1]);
      grad.addColorStop(1, GOLD[3]);
    }
    ctx.fillStyle = grad;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const num = numeralOf(card);
    if (num) {
      spaced(ctx, 4);
      ctx.font = `400 42px ${LETTER_FONT}`;
      ctx.fillText(num, CX, 118);
    } else {
      ctx.beginPath();
      ctx.arc(CX, 116, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    spaced(ctx, 3);
    fitFont(ctx, titleOf(card), (px) => `400 ${px}px ${LETTER_FONT}`, 40, 430);
    ctx.fillText(titleOf(card), CX, 962);
    spaced(ctx, 0);
  },
};

// ───────────────────────────── Art Nouveau ─────────────────────────────

const INK = '#4b3a2c';
const PAPER = '#f4ecd9';
/** natural colours for the plants, so a poppy is red on every card */
const PLANT: Record<string, string> = {
  lf: '#a3bf86', dk: '#74a083', ro: '#e48f98', bh: '#f6cdc8', re: '#d8695b', wh: '#fcf6ea', ye: '#f0c765',
  or: '#e8a064', vi: '#9d86cc', bl: '#9fc3e0', br: '#b58a62', st2: '#bcc7d4', pl: '#77558c',
};
const PALETTE: Record<Element, [string, string, string]> = {
  Fire: ['#e7a78c', '#f8e4d7', '#efcd85'],
  Water: ['#8ec6bc', '#e1f1ec', '#c8b5dc'],
  Air: ['#b7ade0', '#ece8f7', '#f1d48e'],
  Earth: ['#b8c48a', '#eef0dc', '#e4b88a'],
};

function nouveauStyle(_p: [string, string, string]) {
  return `
    .ln{fill:none;stroke:${INK};stroke-width:3.4;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke}
    .tn{fill:none;stroke:${INK};stroke-width:1.4;vector-effect:non-scaling-stroke}
    .fl{fill:url(#wc1);stroke:${INK};stroke-width:3.4;stroke-linejoin:round;vector-effect:non-scaling-stroke}
    .hl{fill:url(#wc3);stroke:${INK};stroke-width:2.6;stroke-linejoin:round;vector-effect:non-scaling-stroke}
    .ac{fill:${INK};stroke:none}
    .pa{fill:url(#wc2);stroke:${INK};stroke-width:3.4;vector-effect:non-scaling-stroke}
    .gd{fill:url(#leaf);stroke:${INK};stroke-width:1.4;vector-effect:non-scaling-stroke}
    .vn{fill:none;stroke:${INK};stroke-width:1.1;stroke-linecap:round;opacity:.42;vector-effect:non-scaling-stroke}
    ${Object.keys(PLANT).map((k) => `.${k}{fill:url(#p-${k});stroke:${INK};stroke-width:2.3;stroke-linejoin:round;vector-effect:non-scaling-stroke}`).join('')}`;
}

/** Blend two hex colours; t = 0 gives a, t = 1 gives b. */
function mix(a: string, b: string, t: number) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t);
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0')}`;
}

/** A watercolour wash: light at the top of each shape, pooling deeper at the bottom. */
const wash = (id: string, c: string) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0.25" y2="1">
    <stop offset="0" stop-color="${mix(c, '#ffffff', 0.38)}"/><stop offset="0.55" stop-color="${c}"/><stop offset="1" stop-color="${mix(c, INK, 0.16)}"/>
  </linearGradient>`;

function nouveauDefs(seed: number, p: [string, string, string]) {
  return `
    ${wash('wc1', p[0])}${wash('wc2', p[1])}${wash('wc3', p[2])}${Object.entries(PLANT).map(([k, c]) => wash(`p-${k}`, c)).join('')}
    <linearGradient id="leaf" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#f4dc98"/><stop offset="0.45" stop-color="#cfa452"/><stop offset="0.75" stop-color="#a77c30"/><stop offset="1" stop-color="#e2c27a"/>
    </linearGradient>
    <filter id="shade" x="-10%" y="-10%" width="120%" height="125%">
      <feDropShadow dx="0" dy="5" stdDeviation="5" flood-color="${INK}" flood-opacity="0.22"/>
    </filter>
    <filter id="paper" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="${seed}"/>
      <feColorMatrix values="0 0 0 0 0.35  0 0 0 0 0.26  0 0 0 0 0.15  0 0 0 0.11 0"/>
    </filter>
    <radialGradient id="wash" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#fff" stop-opacity="0.55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`;
}

/** A whiplash curl with a bud, drawn for the top-left corner. */
function whiplash() {
  return (
    path('M46 360 C40 200 110 92 262 66', 'ln') +
    path('M262 66 C214 70 196 104 222 118 C244 128 252 100 236 96', 'ln') +
    path('M58 300 C70 230 96 190 130 170', 'tn') +
    lf(72, 254, 44, 28) + lf(98, 196, 40, 62, 'dk') + lf(152, 118, 34, 18) + lf(146, 122, 32, 108, 'dk') +
    circle(46, 372, 7, 'ac')
  );
}

/** A small star flower growing at the foot of the arch. */
function footFlower(x: number, y: number, flip: number, k: number) {
  return g(
    stem([[0, 0], [5, -44], [-3, -88], [4, -118]], 2.5) + lf(2, -14, 40, 52) + lf(3, -34, 38, -50, 'dk') + lf(-1, -70, 28, 50, 'dk') + starFlower(4, -132, 24, 'wh'),
    `translate(${x} ${y}) scale(${flip * k} ${k})`,
  );
}

function nouveauFrame(card: CardDef, p: [string, string, string]) {
  let s = `<rect width="${W}" height="${H}" fill="${PAPER}"/>`;
  s += `<rect width="${W}" height="${H}" filter="url(#paper)"/>`;
  s += rect(18, 18, W - 36, H - 36, 'ln', 22) + rect(30, 30, W - 60, H - 60, 'tn', 14);
  // arched window
  s += path('M86 868 L86 330 Q86 150 300 128 Q514 150 514 330 L514 868 Z', 'pa');
  s += `<path d="M86 868 L86 330 Q86 150 300 128 Q514 150 514 330 L514 868 Z" fill="url(#wash)"/>`;
  const pip = card.arcana !== 'major' && card.rank > 1 && card.rank <= 10;
  // mosaic halo behind a picture; a tall inner window behind the pips
  if (pip) {
    s += `<path d="M118 742 L118 340 Q118 190 300 170 Q482 190 482 340 L482 742 Z" fill="${p[0]}" fill-opacity="0.36" stroke="${INK}" stroke-width="2"/>`;
    s += path('M128 732 L128 344 Q128 202 300 182 Q472 202 472 344 L472 732 Z', 'tn');
    for (const x of [102, 498]) for (let i = 0; i < 12; i++) s += circle(x, 356 + i * 33, 4.5, 'gd');
  } else s += `<circle cx="${CX}" cy="${CY}" r="196" fill="${p[0]}" fill-opacity="0.38" stroke="${INK}" stroke-width="2"/>`;
  if (!pip) s += circle(CX, CY, 170, 'tn');
  for (let i = 0; i < (pip ? 0 : 40); i++) {
    const a = (i / 40) * Math.PI * 2;
    s += `<circle cx="${(CX + Math.cos(a) * 183).toFixed(1)}" cy="${(CY + Math.sin(a) * 183).toFixed(1)}" r="5" class="gd"/>`;
  }
  // corner whiplashes, mirrored
  s += whiplash() + g(whiplash(), `translate(${W} 0) scale(-1 1)`);
  const fk = pip ? 0.72 : 1;
  s += footFlower(124, 866, 1, fk) + footFlower(476, 866, -1, fk);
  // name plaque
  s += path('M74 884 L526 884 Q546 922 526 960 L74 960 Q54 922 74 884Z', 'fl');
  s += path('M74 884 C56 872 40 890 52 902 M526 884 C544 872 560 890 548 902', 'ln');
  // a sprig under the plaque
  s += line(150, 990, 262, 990, 'tn') + line(338, 990, 450, 990, 'tn') + lf(294, 990, 32, -90, 'lf', 0) + lf(306, 990, 32, 90, 'dk', 0) + circle(CX, 990, 6, 'gd');
  // numeral medallion
  if (card.arcana === 'major' || card.rank <= 10) s += circle(CX, 128, 36, 'gd') + circle(CX, 128, 29, 'pa');
  else s += circle(CX, 128, 22, 'gd') + star(CX, 128, 11, 'ac', 4, 0.35);
  return s;
}

const nouveau: ArtDeck = {
  id: 'nouveau',
  metal: false,
  face(card) {
    const p = PALETTE[card.element];
    return (
      svgOpen(nouveauDefs(hashString(card.id) % 1000, p), nouveauStyle(p)) +
      nouveauFrame(card, p) +
      // the picture casts a soft shadow onto the halo, like a cut-paper layer
      `<g filter="url(#shade)">${picture(card, {
        majorScale: 1.68,
        courtScale: 1.68,
        pipSpread: [1.72, 1.5],
        pipY: 466,
        pipSize: [1.25, 1.12, 0.94, 0.86],
        suits: NOUVEAU_SUITS,
        // a garland of leaves and small flowers around the ace
        aceExtra: Array.from({ length: 24 }, (_, i) => {
          const a = (i / 24) * Math.PI * 2;
          return lf(CX + Math.cos(a) * 158, CY + Math.sin(a) * 158, 50, (i / 24) * 360 + 180 + (i % 2 ? 28 : -28), i % 2 ? 'dk' : 'lf');
        }).join('') + [0, 1, 2, 3, 4, 5].map((i) => { const a = (i * 60 - 90) * (Math.PI / 180); return i % 3 ? starFlower(CX + Math.cos(a) * 158, CY + Math.sin(a) * 158, 34) : rose(CX + Math.cos(a) * 158, CY + Math.sin(a) * 158, 30); }).join(''),
        emblems: NOUVEAU_EMBLEMS,
        court: (rank, suit, sym) => nouveauCourt(rank, suit, sym),
        pipDecor: (points, c) => pipVine(c.suit as string, c.rank, points),
      })}</g>` +
      medallion(card, 784, 25, circle(CX, 784, 36, 'gd') + circle(CX, 784, 30, 'pa') + lf(CX - 36, 784, 40, -90, 'lf', 0) + lf(CX + 36, 784, 40, 90, 'lf', 0)) +
      '</svg>'
    );
  },
  back() {
    const p: [string, string, string] = ['#d7a7a0', '#efe3cf', '#a9c9bd'];
    const cy = H / 2;
    let s = svgOpen(nouveauDefs(7, p), nouveauStyle(p)) + `<rect width="${W}" height="${H}" fill="${PAPER}"/><rect width="${W}" height="${H}" filter="url(#paper)"/>`;
    s += rect(18, 18, W - 36, H - 36, 'ln', 22) + rect(30, 30, W - 60, H - 60, 'tn', 14) + rect(56, 56, W - 112, H - 112, 'pa', 40);
    // everything is drawn for the upper half and repeated by a half turn, so the back looks the same either way up
    const half =
      // two stems rise from the rosette and cross, ending in roses
      [-1, 1].map((k) => g(
        stem([[0, -170], [70, -236], [96, -300], [40, -352], [0, -392]], 4) +
        lf(52, -218, 58, 70) + lf(92, -276, 54, 80, 'dk') + lf(84, -318, 50, 20) + lf(40, -352, 46, 60, 'dk') + lf(78, -250, 48, -40, 'dk') + lf(66, -336, 44, -120),
        `scale(${k} 1)`)).join('') +
      rose(0, -392, 46, 'ro', 'bh') + starFlower(-98, -300, 30) + starFlower(98, -300, 30) + starFlower(0, -290, 34, 'ye');
    s += g(half, `translate(${CX} ${cy})`) + g(half, `translate(${CX} ${cy}) rotate(180)`);
    s += circle(CX, cy, 196, 'pa') + circle(CX, cy, 184, 'tn');
    for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2; s += circle(CX + Math.cos(a) * 190, cy + Math.sin(a) * 190, 4, 'gd'); }
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; s += lf(CX + Math.cos(a) * 146, cy + Math.sin(a) * 146, 44, i * 15 + 180 + (i % 2 ? 26 : -26), i % 2 ? 'dk' : 'lf'); }
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; s += i % 2 ? starFlower(CX + Math.cos(a) * 144, cy + Math.sin(a) * 144, 30) : rose(CX + Math.cos(a) * 144, cy + Math.sin(a) * 144, 27); }
    s += starFlower(CX, cy, 96) + starFlower(CX, cy, 46, 'ro');
    for (const [ty, sy] of [[0, 1], [H, -1]]) {
      s += g(whiplash() + g(whiplash(), `translate(${W} 0) scale(-1 1)`), `translate(0 ${ty}) scale(1 ${sy})`);
    }
    return s + '</svg>';
  },
  letter(ctx, card) {
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const num = numeralOf(card);
    if (num) {
      spaced(ctx, 1);
      fitFont(ctx, num, (px) => `400 ${px}px ${LETTER_FONT}`, 30, 50);
      ctx.fillText(num, CX, 130);
    }
    spaced(ctx, 2);
    fitFont(ctx, titleOf(card), (px) => `400 ${px}px ${LETTER_FONT}`, 36, 410);
    ctx.fillText(titleOf(card), CX, 923);
    spaced(ctx, 0);
  },
};

// ───────────────────────────── Rider–Waite–Smith back ─────────────────────────────

const RWS = { paper: '#f8f1e1', ink: '#4a6391', soft: '#c9d5e6', gold: '#b88c3e' };

/**
 * The back for the Rider–Waite–Smith scans: the Magician's roses and lilies in blue ink on ivory,
 * around a sun. It looks the same either way up, so it never gives away a reversed card.
 */
export function rwsBack(): string {
  const cy = H / 2;
  const { paper, ink, soft, gold } = RWS;
  const flat = (cls: string, fill: string, w = 1.6) => `.${cls}{fill:${fill};stroke:${ink};stroke-width:${w};stroke-linejoin:round;vector-effect:non-scaling-stroke}`;
  const style = `
    .ln{fill:none;stroke:${ink};stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke}
    .tn{fill:none;stroke:${ink};stroke-width:1.2;vector-effect:non-scaling-stroke}
    .vn{fill:none;stroke:${ink};stroke-width:.9;opacity:.55;stroke-linecap:round;vector-effect:non-scaling-stroke}
    .ac{fill:${ink}} .gd{fill:${gold}} .gl{fill:none;stroke:${gold};stroke-width:2.4;vector-effect:non-scaling-stroke}
    ${flat('pa', paper)}${flat('lf', '#dfe7f0')}${flat('dk', soft)}${flat('ro', '#e9b9b4')}${flat('bh', '#f7dfd8')}${flat('wh', '#fffaf0')}${flat('ye', '#ecd291')}`;
  let s = svgOpen(
    `<radialGradient id="ivory" cx="50%" cy="50%" r="75%"><stop offset="0" stop-color="#fdf9ef"/><stop offset="1" stop-color="#f0e5cd"/></radialGradient>
     <clipPath id="field"><rect x="62" y="62" width="${W - 124}" height="${H - 124}" rx="14"/></clipPath>
     <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 0.4  0 0 0 0 0.3  0 0 0 0 0.18  0 0 0 0.07 0"/></filter>`,
    style,
  ) + `<rect width="${W}" height="${H}" fill="url(#ivory)"/>`;

  // the field: an ogee trellis with a rose or a lily in each opening
  const DX = 119, DY = 154;
  let field = '';
  for (let j = -7; j <= 7; j++) {
    for (let i = -3; i <= 3; i++) {
      const x = CX + i * DX + (j % 2 ? DX / 2 : 0), y = cy + (j * DY) / 2;
      const w = DX / 2, h = DY / 2;
      field += path(`M${x} ${y - h} C${x + 6} ${y - h * 0.5} ${x + w} ${y - h * 0.5} ${x + w} ${y} C${x + w} ${y + h * 0.5} ${x + 6} ${y + h * 0.5} ${x} ${y + h}`, 'ln').replace('class="ln"', `class="ln" style="stroke-width:1.8;opacity:.75"`);
      field += path(`M${x} ${y - h} C${x - 6} ${y - h * 0.5} ${x - w} ${y - h * 0.5} ${x - w} ${y} C${x - w} ${y + h * 0.5} ${x - 6} ${y + h * 0.5} ${x} ${y + h}`, 'ln').replace('class="ln"', `class="ln" style="stroke-width:1.8;opacity:.75"`);
      field += circle(x, y - h, 4, 'gd');
      // flowers point up in the upper half and down in the lower; the middle row is hidden by the medallion or symmetric
      const up = j < 0 ? 0 : 180;
      field += j % 2
        ? g(rose(0, 0, 25), `translate(${x} ${y}) rotate(${up})`)
        : j === 0
          ? starFlower(x, y, 27)
          : g(lf(-2, 18, 27, -72, 'dk', 4) + lf(2, 18, 27, 72, 'dk', 4) + stem([[0, 34], [0, 10]], 1.5).replace('#86a873', soft) + fleur(), `translate(${x} ${y}) rotate(${up})`);
    }
  }
  s += `<g clip-path="url(#field)">${field}</g>`;

  // the frame
  s += `<path d="M0 0H${W}V${H}H0Z M76 62H${W - 76}A14 14 0 0 1 ${W - 62} 76V${H - 76}A14 14 0 0 1 ${W - 76} ${H - 62}H76A14 14 0 0 1 62 ${H - 76}V76A14 14 0 0 1 76 62Z" fill="url(#ivory)" fill-rule="evenodd"/>`;
  s += rect(24, 24, W - 48, H - 48, 'ln', 22) + rect(62, 62, W - 124, H - 124, 'ln', 14) + `<rect x="54" y="54" width="${W - 108}" height="${H - 108}" rx="18" class="gl"/>` + rect(32, 32, W - 64, H - 64, 'tn', 18);
  for (const y of [43, H - 43]) for (let x = 84; x <= W - 84; x += 24) s += star(x, y, 4.5, 'ac', 4, 0.36);
  for (const x of [43, W - 43]) for (let i = -18; i <= 18; i++) s += star(x, cy + i * 24.5, 4.5, 'ac', 4, 0.36);
  for (const x of [46, W - 46]) for (const y of [46, H - 46]) s += circle(x, y, 13, 'pa') + `<polygon points="${sunPts(x, y, 10)}" class="gd"/>`;

  // the medallion: a sun with a rose at its heart, ringed by the night's stars
  s += circle(CX, cy, 178, 'pa') + `<circle cx="${CX}" cy="${cy}" r="170" class="gl"/>` + circle(CX, cy, 178, 'ln') + `<circle cx="${CX}" cy="${cy}" r="163" fill="#d3dff0" stroke="${ink}" stroke-width="1.4"/>`;
  for (let i = 0; i < 24; i++) { const a = ((i + 0.5) / 24) * Math.PI * 2; s += star(CX + Math.cos(a) * 149, cy + Math.sin(a) * 149, i % 2 ? 4 : 7, 'wh', i % 2 ? 4 : 5, 0.42); }
  for (let i = 0; i < 32; i++) s += g(sunRay(i % 2 ? 56 : 74, i % 4 === 2), `translate(${CX} ${cy}) rotate(${i * 11.25}) translate(0 -58)`);
  s += circle(CX, cy, 66, 'pa') + `<circle cx="${CX}" cy="${cy}" r="60" class="gl"/>` + circle(CX, cy, 66, 'ln') + rose(CX, cy, 47);
  s += `<rect width="${W}" height="${H}" filter="url(#grain)"/>`;
  return s + '</svg>';
}

/** A small heraldic lily. */
const fleur = () =>
  path('M0 -34 C12 -22 11 -6 4 8 L-4 8 C-11 -6 -12 -22 0 -34Z', 'wh') +
  path('M5 8 C8 -8 14 -20 25 -17 C33 -14 30 -3 22 -4 C16 -4 13 2 10 10Z', 'wh') + path('M-5 8 C-8 -8 -14 -20 -25 -17 C-33 -14 -30 -3 -22 -4 C-16 -4 -13 2 -10 10Z', 'wh') +
  rect(-11, 8, 22, 5, 'ye', 2) + line(0, -26, 0, 4, 'vn');

const sunPts = (x: number, y: number, r: number) =>
  Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2, q = i % 2 ? r * 0.45 : r; return `${(x + Math.cos(a) * q).toFixed(1)},${(y + Math.sin(a) * q).toFixed(1)}`; }).join(' ');

/** A sun ray: straight, or waving like a flame. */
const sunRay = (len: number, wavy: boolean) =>
  path(wavy ? `M-5 0 C-9 ${-len * 0.35} 6 ${-len * 0.6} 0 ${-len} C9 ${-len * 0.55} -1 ${-len * 0.35} 5 0Z` : `M-5.5 0 L0 ${-len} L5.5 0Z`, 'ye');

export const ART_DECKS: Record<ArtDeckId, ArtDeck> = { celestial, nouveau };
