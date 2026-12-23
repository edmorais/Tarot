// Small objects that stand at the far-left corner of the spread, one set per table:
// a brass armillary sphere under the stars, an inkwell and quill on parchment,
// quartz beside the candle on stone. (The candles live in atmosphere.ts.)
import * as THREE from 'three';

export interface PropMats {
  brass: THREE.MeshStandardMaterial;
  quartz: THREE.MeshPhysicalMaterial;
  glass: THREE.MeshPhysicalMaterial;
}

export function propMats(): PropMats {
  return {
    brass: new THREE.MeshStandardMaterial({ color: '#a07a3c', metalness: 0.9, roughness: 0.36, envMapIntensity: 0.4 }),
    quartz: new THREE.MeshPhysicalMaterial({ color: '#7d7596', roughness: 0.25, clearcoat: 0.6, clearcoatRoughness: 0.2, flatShading: true, transparent: true, opacity: 0.9, envMapIntensity: 0.3 }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#141b2e', roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 0.45 }),
  };
}

const shadowed = (o: THREE.Group) => {
  o.traverse((m) => {
    if (m instanceof THREE.Mesh) m.castShadow = m.receiveShadow = true;
  });
  return o;
};

const lathe = (pts: [number, number][], mat: THREE.Material, seg = 36) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg), mat);

/** A small armillary sphere; `rings` turns slowly. */
export function armillary(m: PropMats) {
  const group = new THREE.Group();
  const rings = new THREE.Group();
  const hoop = (r: number, thick: number, rx: number, ry: number, parent: THREE.Object3D) => {
    const h = new THREE.Mesh(new THREE.TorusGeometry(r, thick, 8, 64), m.brass);
    h.rotation.set(rx, ry, 0);
    parent.add(h);
  };
  group.add(lathe([[0, 0], [0.22, 0], [0.23, 0.025], [0.15, 0.05], [0.05, 0.075], [0.028, 0.13], [0.045, 0.16], [0.02, 0.19], [0.02, 0.25], [0, 0.25]], m.brass));
  rings.position.y = 0.58;
  hoop(0.34, 0.012, 0, 0, group);
  group.children[1].position.y = 0.58;
  hoop(0.31, 0.009, 0, 0, rings);
  hoop(0.31, 0.009, 0, Math.PI / 2, rings);
  hoop(0.31, 0.009, Math.PI / 2, 0, rings);
  hoop(0.285, 0.02, Math.PI / 2 - 0.41, 0, rings); // the ecliptic
  rings.add(new THREE.Mesh(new THREE.SphereGeometry(0.075, 24, 16), m.glass), new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.64, 6), m.brass));
  rings.rotation.z = 0.41;
  group.add(rings);
  return { group: shadowed(group), rings };
}

function featherTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 512;
  const g = c.getContext('2d')!;
  // half-width of the vane at height t (0 = quill end, 1 = tip)
  const half = (t: number, side: number) => (t < 0.24 ? 0 : 50 * Math.sin(Math.PI * ((t - 0.24) / 0.76) ** 0.62) ** 0.7 * (side > 0 ? 1 : 0.72));
  for (const side of [-1, 1]) {
    for (let i = 0; i < 520; i++) {
      const t = 0.24 + (i / 520) * 0.75;
      const w = half(t, side) * (i % 61 < 4 ? 0.55 : 0.94 + ((i * 7) % 11) / 160); // a few splits in the vane
      const y = 512 - t * 512;
      g.strokeStyle = i % 3 ? '#efe7d6' : '#d5c8ae';
      g.lineWidth = 1.7;
      g.beginPath();
      g.moveTo(64, y + 12);
      g.quadraticCurveTo(64 + side * w * 0.6, y + 2, 64 + side * w, y - 16);
      g.stroke();
    }
  }
  g.strokeStyle = '#a98a58';
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(64, 512);
  g.lineTo(64, 18);
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function inkwell(m: PropMats) {
  const group = new THREE.Group();
  group.add(
    lathe([[0, 0], [0.2, 0], [0.225, 0.03], [0.22, 0.13], [0.17, 0.2], [0.09, 0.225], [0.085, 0.25]], m.glass),
    lathe([[0.075, 0.23], [0.1, 0.235], [0.105, 0.265], [0.085, 0.275], [0.07, 0.265], [0.07, 0.2], [0, 0.2]], m.brass),
    lathe([[0, 0], [0.31, 0], [0.32, 0.02], [0.3, 0.026], [0, 0.02]], m.brass),
  );
  const geo = new THREE.PlaneGeometry(0.27, 1.05, 4, 18);
  geo.translate(0, 0.525, 0);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), x = p.getX(i);
    p.setZ(i, -0.16 * (y / 1.05) ** 2 - x * x * 1.6);
  }
  geo.computeVertexNormals();
  const quill = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: featherTexture(), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.8 }));
  quill.position.set(0, 0.16, 0);
  quill.rotation.set(-0.5, 0, -0.95);
  group.add(quill);
  return shadowed(group);
}

/** A cluster of quartz points and a few river pebbles. */
export function crystals(m: PropMats) {
  const group = new THREE.Group();
  const point = (h: number, r: number, x: number, z: number, lean: number, dir: number) => {
    // a six-sided prism drawn up to an off-centre tip
    const geo = new THREE.CylinderGeometry(r, r * 0.9, h, 6, 1).toNonIndexed();
    const tip = new THREE.ConeGeometry(r, r * 1.7, 6, 1).toNonIndexed();
    tip.translate(0, r * 0.85, 0);
    const a = new THREE.Mesh(geo, m.quartz), b = new THREE.Mesh(tip, m.quartz);
    a.position.y = h / 2;
    b.position.y = h;
    const c = new THREE.Group();
    c.add(a, b);
    c.position.set(x, -0.03, z);
    c.rotation.set(Math.cos(dir) * lean, dir * 0.7, -Math.sin(dir) * lean);
    group.add(c);
  };
  point(0.36, 0.085, 0, 0, 0.08, 0.4);
  point(0.24, 0.065, 0.11, 0.05, 0.42, 1.4);
  point(0.2, 0.06, -0.1, 0.04, 0.45, -1.3);
  point(0.16, 0.05, 0.02, 0.13, 0.6, 0.1);
  const pebble = new THREE.SphereGeometry(1, 20, 14);
  for (const [x, z, s, c] of [[0.34, 0.16, 0.09, '#55585c'], [0.24, 0.27, 0.06, '#7a766d'], [-0.24, 0.2, 0.07, '#43484a']] as [number, number, number, string][]) {
    const p = new THREE.Mesh(pebble, new THREE.MeshStandardMaterial({ color: c, roughness: 0.45 }));
    p.scale.set(s, s * 0.5, s * 0.78);
    p.position.set(x, s * 0.42, z);
    p.rotation.y = x * 9;
    group.add(p);
  }
  return shadowed(group);
}
