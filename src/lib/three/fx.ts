// Visual effects: each table is rendered through a chain of screen passes.
//
//   scene → bloom → output (tone map + sRGB) → look
//
// Each table has its own look (THEME_LOOK). A look sets the bloom and the uniforms of one
// grading shader: split tone, vignette, grain, chromatic fringe, mist, nebula, sparkles
// and light shafts.
import * as THREE from 'three';
import type { ThemeId } from '../data/themes';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export type LookId = 'none' | 'candle' | 'mist' | 'astral' | 'sunbeam';

export const LOOK_NAME: Record<LookId, string> = {
  none: 'Plain', candle: 'Candleglow', mist: 'Enchanted Mist', astral: 'Astral', sunbeam: 'Sunlit Study',
};

/** the effect each table gets when Visual effects is on */
export const THEME_LOOK: Record<ThemeId, LookId> = {
  velvet: 'candle',
  stone: 'mist',
  starry: 'astral',
  parchment: 'sunbeam',
};

interface LookParams {
  bloom: [strength: number, radius: number, threshold: number] | null;
  bloomTint: [number, number, number];
  shadow: [number, number, number];
  high: [number, number, number];
  split: number;
  sat: number;
  contrast: number;
  vig: number;
  vigColor: [number, number, number];
  grain: number;
  ca: number;
  mist: number;
  mistColor: [number, number, number];
  nebula: number;
  sparkle: number;
  sparkColor: [number, number, number];
  drift: number;
  beams: number;
  beamColor: [number, number, number];
}

const BASE: LookParams = {
  bloom: null, bloomTint: [1, 1, 1],
  shadow: [1, 1, 1], high: [1, 1, 1], split: 0, sat: 1, contrast: 1,
  vig: 0, vigColor: [0, 0, 0], grain: 0, ca: 0,
  mist: 0, mistColor: [1, 1, 1], nebula: 0, sparkle: 0, sparkColor: [1, 1, 1], drift: 0,
  beams: 0, beamColor: [1, 1, 1],
};

const PARAMS: Record<Exclude<LookId, 'none'>, Partial<LookParams>> = {
  // Candlelit Velvet: flames and gold bloom with a warm halo; soft grain, a dark warm vignette
  candle: {
    bloom: [0.26, 0.4, 0.92], bloomTint: [1.15, 0.8, 0.52],
    shadow: [1.04, 0.97, 0.92], high: [1.02, 1.0, 0.95], split: 0.6,
    sat: 1.02, contrast: 1.05, vig: 0.5, vigColor: [0.22, 0.09, 0.04], grain: 0.018,
  },
  // Slate & Stone: mist drifting over the table, fireflies rising through it
  mist: {
    bloom: [0.28, 0.5, 0.88], bloomTint: [0.95, 1.1, 0.85],
    shadow: [0.9, 1.04, 1.0], high: [1.04, 1.02, 0.92], split: 0.7,
    sat: 0.98, contrast: 1.05, vig: 0.5, vigColor: [0.05, 0.1, 0.09], grain: 0.02,
    mist: 0.36, mistColor: [0.7, 0.8, 0.78], sparkle: 0.9, sparkColor: [1.0, 0.9, 0.45], drift: 1,
  },
  // Starry Night: a slow nebula in the dark, twinkling stars. The grade is gentle, so cards keep their colours
  astral: {
    bloom: [0.32, 0.5, 0.85], bloomTint: [0.75, 1.0, 1.25],
    shadow: [0.94, 1.0, 1.08], high: [1.05, 1.0, 0.92], split: 0.8,
    sat: 1.04, contrast: 1.05, vig: 0.6, vigColor: [0.06, 0.07, 0.2], grain: 0.012,
    nebula: 0.14, sparkle: 0.5, sparkColor: [0.85, 0.95, 1],
  },
  // Parchment: shafts of afternoon sun from the window, dust glinting where the light catches it.
  // No bloom: this table is bright enough to set it off everywhere; warm browns, never black.
  sunbeam: {
    shadow: [0.97, 0.95, 0.93], high: [1.01, 1.0, 0.96], split: 0.6,
    sat: 1.03, contrast: 1.06, vig: 0.3, vigColor: [0.55, 0.4, 0.28], grain: 0.012,
    beams: 0.26, beamColor: [1.0, 0.93, 0.8], sparkle: 0.55, sparkColor: [1.0, 0.95, 0.8], drift: 0.25,
  },
};

const VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

/** the grading shader: runs last, on display (sRGB) colours */
const LookShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uRes: { value: new THREE.Vector2(1, 1) },
    uShadow: { value: new THREE.Vector3(1, 1, 1) },
    uHigh: { value: new THREE.Vector3(1, 1, 1) },
    uSplit: { value: 0 },
    uSat: { value: 1 },
    uContrast: { value: 1 },
    uVig: { value: 0 },
    uVigColor: { value: new THREE.Vector3() },
    uGrain: { value: 0 },
    uCA: { value: 0 },
    uMist: { value: 0 },
    uMistColor: { value: new THREE.Vector3(1, 1, 1) },
    uNebula: { value: 0 },
    uSparkle: { value: 0 },
    uSparkColor: { value: new THREE.Vector3(1, 1, 1) },
    uDrift: { value: 0 },
    uBeams: { value: 0 },
    uBeamColor: { value: new THREE.Vector3(1, 1, 1) },
  },
  vertexShader: VERT,
  fragmentShader: /* glsl */ `
uniform sampler2D tDiffuse;
uniform float uTime;
uniform vec2 uRes;
uniform vec3 uShadow, uHigh, uVigColor, uMistColor, uSparkColor, uBeamColor;
uniform float uSplit, uSat, uContrast, uVig, uGrain, uCA, uMist, uNebula, uSparkle, uDrift, uBeams;
varying vec2 vUv;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0., a = .5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + vec2(17.1, 9.2); a *= .5; }
  return v;
}
float luma(vec3 c) { return dot(c, vec3(.299, .587, .114)); }

// a layer of twinkling four-point stars; drift makes them rise and wander like fireflies or dust
vec3 sparkles(vec2 p, float scale, float seed) {
  vec2 g = p * scale + vec2(0., -uTime * uDrift * 0.6);
  vec2 id = floor(g), f = fract(g) - .5;
  float h = hash(id + seed);
  if (h < .9) return vec3(0.);
  vec2 o = (vec2(hash(id + seed + 3.1), hash(id + seed + 7.7)) - .5) * .7;
  o += uDrift * .25 * vec2(sin(uTime * (.7 + h) + h * 30.), cos(uTime * (.5 + h) + h * 11.));
  vec2 q = f - o;
  float tw = pow(.5 + .5 * sin(uTime * (1.3 + h * 2.7) + h * 40.), 5.);
  float core = exp(-dot(q, q) * 420.);
  float rays = exp(-abs(q.x) * 70.) * exp(-abs(q.y) * 9.) + exp(-abs(q.y) * 70.) * exp(-abs(q.x) * 9.);
  float glow = uDrift > 0. ? exp(-dot(q, q) * 60.) * .5 : 0.;
  return uSparkColor * (core * 1.6 + rays * .55 * (1. - uDrift) + glow) * tw;
}

void main() {
  vec2 uv = vUv;
  vec2 d = uv - .5;
  float aspect = uRes.x / uRes.y;
  vec2 da = d * vec2(aspect, 1.);
  float r = length(da);

  // chromatic fringe, stronger toward the edges
  vec3 col;
  if (uCA > 0.) {
    vec2 off = d * uCA * r * 2.;
    col = vec3(texture2D(tDiffuse, uv + off).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - off).b);
  } else col = texture2D(tDiffuse, uv).rgb;

  // grade: saturation, contrast, split tone
  float lum = luma(col);
  col = mix(vec3(lum), col, uSat);
  col = (col - .5) * uContrast + .5;
  col *= mix(vec3(1.), mix(uShadow, uHigh, smoothstep(.05, .75, lum)), uSplit);
  col = max(col, 0.);
  lum = luma(col);

  // light shafts from the window, up and to the left of the table
  float beam = 0.;
  if (uBeams > 0.) {
    vec2 o = vec2(-.95 * aspect, 1.05);
    vec2 q = da - o;
    float ang = atan(q.y, q.x);
    float stripes = fbm(vec2(ang * 11., uTime * .05)) + .3 * noise(vec2(ang * 40., uTime * .2));
    beam = smoothstep(.55, .95, stripes) * smoothstep(2.6, .4, length(q));
    // sunlit stripes stay bright and warm; the shade between them darkens, so the light has shape
    col *= mix(vec3(1. - uBeams * .38), uBeamColor * (1. + uBeams * .25), beam);
  }

  // a slow nebula, only in the dark
  if (uNebula > 0.) {
    float n1 = fbm(da * 1.7 + vec2(uTime * .012, -uTime * .006));
    float n2 = fbm(da * 3.4 + n1 * 2.2 + vec2(-uTime * .01, 0.));
    vec3 neb = mix(vec3(.35, .12, .6), vec3(.05, .45, .6), n2) * smoothstep(.45, 1.05, n1 + n2 * .6);
    col += uNebula * neb * (1. - smoothstep(.04, .28, lum));
  }

  // drifting mist, thicker in the distance (the top of the screen) and around the edges
  if (uMist > 0.) {
    vec2 mp = vec2(da.x * 2.2, uv.y * 2.6);
    float m = fbm(mp + vec2(uTime * .035, -uTime * .012) + fbm(mp * 1.7 - uTime * .02) * .8);
    float mask = smoothstep(.3, .8, m) * (.4 + .6 * smoothstep(.1, .9, uv.y + r * .4));
    col = mix(col, uMistColor * (.3 + .5 * m), uMist * mask * (1. - lum * .6));
  }

  // sparkles, two layers for depth
  if (uSparkle > 0.) {
    vec3 s = sparkles(da, 14., 0.) + sparkles(da, 26., 5.3) * .6;
    // in sunbeams they are dust, seen only where the light catches them; elsewhere they dim over bright areas
    float where = uBeams > 0. ? beam * 2.5 : 1. - smoothstep(.35, .9, lum);
    col += s * uSparkle * where;
  }

  // vignette, tinted
  float v = smoothstep(.32, 1.0, r * 1.15);
  col = mix(col, col * uVigColor, v * uVig);

  // grain
  col += (hash(uv * uRes + fract(uTime * 7.1) * 100.) - .5) * uGrain;

  gl_FragColor = vec4(col, 1.);
}`,
};

const v3 = (a: [number, number, number]) => new THREE.Vector3(...a);

export class Fx {
  look: LookId = 'none';
  /** battery saver: the bloom pass is dropped, the grading stays */
  lowPower = false;

  private composer: EffectComposer;
  private render: RenderPass;
  private bloom: UnrealBloomPass;
  private grade: ShaderPass;
  private time = 0;
  private w = 0;
  private h = 0;
  private pr = 0;
  private params: LookParams = BASE;

  constructor(private renderer: THREE.WebGLRenderer, private scene: THREE.Scene) {
    this.composer = new EffectComposer(renderer);
    this.render = new RenderPass(scene, new THREE.PerspectiveCamera());
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.6, 0.5, 0.7);
    this.grade = new ShaderPass(LookShader);
    for (const p of [this.render, this.bloom, new OutputPass(), this.grade]) this.composer.addPass(p);
  }

  setLook(id: LookId) {
    this.look = id;
    const p = (this.params = { ...BASE, ...(id === 'none' ? {} : PARAMS[id]) });
    if (p.bloom) {
      [this.bloom.strength, this.bloom.radius, this.bloom.threshold] = p.bloom;
      for (const t of this.bloom.bloomTintColors) t.set(...p.bloomTint);
    }
    const u = this.grade.uniforms;
    u.uShadow.value = v3(p.shadow);
    u.uHigh.value = v3(p.high);
    u.uVigColor.value = v3(p.vigColor);
    u.uMistColor.value = v3(p.mistColor);
    u.uSparkColor.value = v3(p.sparkColor);
    u.uBeamColor.value = v3(p.beamColor);
    u.uSplit.value = p.split;
    u.uSat.value = p.sat;
    u.uContrast.value = p.contrast;
    u.uVig.value = p.vig;
    u.uGrain.value = p.grain;
    u.uCA.value = p.ca;
    u.uMist.value = p.mist;
    u.uNebula.value = p.nebula;
    u.uSparkle.value = p.sparkle;
    u.uDrift.value = p.drift;
    u.uBeams.value = p.beams;
  }

  private resize() {
    const s = this.renderer.getSize(new THREE.Vector2());
    const pr = this.renderer.getPixelRatio();
    if (s.x === this.w && s.y === this.h && pr === this.pr) return;
    this.w = s.x;
    this.h = s.y;
    this.pr = pr;
    // screens with small pixels hide jagged edges by themselves; the others need smoothing
    const samples = pr < 1.5 && !this.lowPower ? 4 : 0;
    for (const rt of [this.composer.renderTarget1, this.composer.renderTarget2]) {
      if (rt.samples !== samples) rt.dispose();
      rt.samples = samples;
    }
    this.composer.setPixelRatio(pr);
    this.composer.setSize(s.x, s.y);
    this.grade.uniforms.uRes.value.set(s.x * pr, s.y * pr);
  }

  /** draw a frame: straight to the screen when effects are off, through the passes otherwise */
  draw(camera: THREE.Camera, dt: number) {
    if (this.look === 'none') {
      this.renderer.render(this.scene, camera);
      return;
    }
    this.time += Math.min(dt, 0.1);
    this.resize();
    this.bloom.enabled = !!this.params.bloom && !this.lowPower;
    this.render.camera = camera;
    this.grade.uniforms.uTime.value = this.time;
    this.composer.render(dt);
  }
}
