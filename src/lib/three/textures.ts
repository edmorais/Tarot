import * as THREE from 'three';
import { mulberry32 } from '../story/rng';

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!] as const;
}

function tex(c: HTMLCanvasElement, repeat = 1, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

// ───────────────────────── Card backs ─────────────────────────

export const CARD_PX = { w: 600, h: 1050 };

function paperNoise(g: CanvasRenderingContext2D, w: number, h: number, amount: number, seed = 7) {
  const rng = mulberry32(seed);
  const img = g.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rng() - 0.5) * amount;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
}

function roundRectPath(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}

export function backMarseille(): HTMLCanvasElement {
  const { w, h } = CARD_PX;
  const [c, g] = canvas(w, h);
  const red = '#a3352b', blue = '#2c4d83', cream = '#efe2c2';
  g.fillStyle = cream;
  g.fillRect(0, 0, w, h);
  // diamond lattice
  g.save();
  roundRectPath(g, 44, 44, w - 88, h - 88, 8);
  g.clip();
  g.strokeStyle = red;
  g.lineWidth = 5;
  const step = 52;
  for (let k = -h; k < w + h; k += step) {
    g.beginPath(); g.moveTo(k, 0); g.lineTo(k + h, h); g.stroke();
    g.beginPath(); g.moveTo(k, h); g.lineTo(k + h, 0); g.stroke();
  }
  g.fillStyle = blue;
  for (let y = 0; y < h + step; y += step) {
    for (let x = 0; x < w + step; x += step) {
      const ox = (Math.round(y / step) % 2) * (step / 2);
      g.beginPath(); g.arc(x + ox + 13, y + step / 2 - 13, 5, 0, Math.PI * 2); g.fill();
    }
  }
  g.restore();
  g.strokeStyle = blue; g.lineWidth = 10;
  roundRectPath(g, 38, 38, w - 76, h - 76, 10); g.stroke();
  g.strokeStyle = red; g.lineWidth = 2.5;
  roundRectPath(g, 26, 26, w - 52, h - 52, 14); g.stroke();
  // woodcut wear
  paperNoise(g, w, h, 34, 11);
  const rng = mulberry32(5);
  g.fillStyle = 'rgba(239,226,194,0.5)';
  for (let k = 0; k < 900; k++) g.fillRect(rng() * w, rng() * h, 1 + rng() * 3, 1 + rng() * 2);
  return c;
}

export function marseilleBackTexture(): THREE.Texture {
  const t = tex(backMarseille(), 1);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

// ───────────────────────── Glow & dust ─────────────────────────

export function glowTexture(): THREE.Texture {
  const [c, g] = canvas(256, 256);
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, 'rgba(255,255,255,0.85)');
  grd.addColorStop(0.45, 'rgba(255,255,255,0.28)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  const t = tex(c, 1);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

export function dotTexture(): THREE.Texture {
  const [c, g] = canvas(64, 64);
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.3, 'rgba(255,255,255,0.45)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  const t = tex(c, 1);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}
