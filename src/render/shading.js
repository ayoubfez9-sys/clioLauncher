// Matériaux maison, légers pour mobile. Une seule palette partagée (uniforms) pilote toute la scène :
// quand la musique change d'intensité, une onde de couleur part de la balle et repeint le monde.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PAL_KEYS } from '../core/worlds.js';

export function toPal(arr) { const o = {}; PAL_KEYS.forEach((k, i) => (o[k] = new THREE.Color(arr[i]))); return o; }

export class Palette {
  constructor(list) {
    this.list = list.map(toPal); this.idx = 0; this.wave = 999;
    this.cur = toPal(PAL_KEYS.map(() => 0)); for (const k of PAL_KEYS) this.cur[k].copy(this.list[0][k]);
    const two = (k) => ({ value: [this.list[0][k].clone(), this.list[0][k].clone()] });
    this.u = {
      uTile: two('tile'), uAlt: two('alt'), uSide: two('side'), uAccT: two('acc'),
      uMain: { value: this.cur.obs }, uObs2: { value: this.cur.obs2 }, uDark: { value: this.cur.dark }, uAcc: { value: this.cur.acc }, uHor: { value: this.cur.hor },
      uWave: { value: 999 }, uWaveO: { value: new THREE.Vector2() }, uBall: { value: new THREE.Vector3() },
      uBeat: { value: 0 }, uPulse: { value: 0 }, uMood: { value: 0 }, uTime: { value: 0 }, uNight: { value: 0 },
    };
  }
  set(i, ball, instant) {
    if (i === this.idx && !instant) return;
    const T = this.list[i];
    for (const [u, k] of [['uTile', 'tile'], ['uAlt', 'alt'], ['uSide', 'side'], ['uAccT', 'acc']]) { const v = this.u[u].value; v[0].copy(instant ? T[k] : v[1]); v[1].copy(T[k]); }
    this.idx = i; this.u.uWave.value = instant ? 999 : 0;
    if (ball) this.u.uWaveO.value.set(ball.x, -ball.z);
    if (instant) for (const k of PAL_KEYS) this.cur[k].copy(T[k]);
  }
  update(dt) {
    this.u.uWave.value = Math.min(999, this.u.uWave.value + dt * 75);
    const T = this.list[this.idx], k = 1 - Math.exp(-dt * 6);
    for (const n of PAL_KEYS) this.cur[n].lerp(T[n], k);
  }
}

// ------------------------------------------------------------------ dalles de piste
export function tileMaterial(pal) {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, pal.u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aT; varying vec4 vT; varying vec3 vLoc; varying vec3 vNo; varying vec3 vWp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvT = aT; vLoc = position; vNo = normal; vWp = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec4 vT; varying vec3 vLoc; varying vec3 vNo; varying vec3 vWp;
        uniform vec3 uTile[2]; uniform vec3 uAlt[2]; uniform vec3 uSide[2]; uniform vec3 uAccT[2];
        uniform float uWave; uniform vec2 uWaveO; uniform vec3 uBall; uniform float uBeat; uniform float uPulse; uniform float uMood; uniform float uTime; uniform float uNight;
        float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }`)
      .replace('#include <color_fragment>', `
        float dW = distance(vWp.xz, uWaveO); float wv = 1.0 - smoothstep(uWave - 2.5, uWave, dW);
        vec3 cTop = mix(mix(uTile[0], uAlt[0], vT.x), mix(uTile[1], uAlt[1], vT.x), wv);
        vec3 cSide = mix(uSide[0], uSide[1], wv); vec3 cAcc = mix(uAccT[0], uAccT[1], wv);
        cTop *= 0.96 + 0.08 * vT.w;
        float top = smoothstep(0.35, 0.8, vNo.y); vec3 emi = vec3(0.0);
        float e = max(abs(vLoc.x), abs(vLoc.z)); float kind = vT.y;
        cTop = mix(cTop, cTop * 1.16 + 0.02, smoothstep(0.415, 0.43, e));          // chanfrein clair
        cSide *= mix(0.42, 1.12, smoothstep(-0.62, -0.05, vLoc.y));                  // flanc qui s'assombrit vers le bas
        cSide = mix(cSide, cAcc, smoothstep(-0.13, -0.11, vLoc.y) * (1.0 - smoothstep(-0.075, -0.06, vLoc.y)) * 0.8); // liseré
        if (kind > 0.5) {
          if (kind < 1.5) { cTop = mix(cTop, cAcc, 0.38); emi += cAcc * 0.10 * top; }                       // verre
          else if (kind < 2.5) { float n = vn(vWp.xz * 2.2 + vec2(uTime * 0.5, uTime * 0.3)) * 0.6 + vn(vWp.xz * 5.0 - uTime * 0.6) * 0.4; vec3 lv = mix(vec3(0.75, 0.06, 0.0), vec3(1.0, 0.72, 0.1), smoothstep(0.35, 0.7, n)); cTop = vec3(0.0); emi += lv * top * (0.9 + 0.3 * uPulse); }
          else if (kind < 3.5) { float f = fract((vLoc.z + abs(vLoc.x) * 0.8) * 1.6 + uTime * 1.8); float ch = smoothstep(0.45, 0.5, f) * (1.0 - smoothstep(0.92, 0.97, f)) * step(e, 0.4); cTop = mix(cTop * 0.45, cAcc, ch); emi += cAcc * ch * top * (0.25 + 0.4 * uPulse); }
          else if (kind < 4.5) { float ck = mod(floor((vLoc.x + 0.5) * 4.0) + floor((vLoc.z + 0.5) * 4.0), 2.0); cTop = mix(vec3(0.05), vec3(1.0), ck); }
          else if (kind < 5.5) { vec2 q = vLoc.xz * 3.0 + vT.w * 20.0; float n = abs(vn(q) - vn(q * 1.9 + 3.0)); float cr = 1.0 - smoothstep(0.02, 0.07, n); cTop = mix(cTop * 0.82, cSide * 0.5, cr); cTop = mix(cTop, vec3(1.0, 0.45, 0.2), vT.z * 0.45); }
          else if (kind < 6.5) { float hz = step(0.5, fract((vLoc.x + vLoc.z) * 2.5)) * step(0.3, e) * step(e, 0.42); cTop = mix(cTop, vec3(1.0, 0.25, 0.12), max(vT.z, 0.55 * hz)); emi += vec3(1.0, 0.2, 0.05) * vT.z * 0.5 * top; }
          else { float rm = smoothstep(0.33, 0.35, e) * (1.0 - smoothstep(0.4, 0.42, e)); cTop = mix(cTop, cAcc, rm); emi += cAcc * rm * 0.3 * top; }
        }
        // onde de rythme qui file vers l'avant, front de l'onde de couleur, halo sous la balle
        float dz = uBall.z - vWp.z; float ring = dz - uBeat * 26.0;
        emi += cAcc * exp(-ring * ring * 0.35) * (1.0 - uBeat) * uMood * 0.16 * step(0.0, dz) * top;
        emi += cAcc * exp(-pow(dW - uWave, 2.0) * 0.5) * 0.7 * step(uWave, 80.0);
        float bd = distance(vWp.xz, uBall.xz);
        emi += cAcc * exp(-bd * bd * 0.5) * (0.06 + 0.22 * uNight) * top;
        diffuseColor.rgb = mix(cSide, cTop, top);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += emi;');
  };
  return m;
}

// ------------------------------------------------------------------ pièces (obstacles) : 4 encres (principale, seconde, sombre, lumineuse)
const INK = { main: [1, 0, 0, 0], alt: [0, 1, 0, 0], dark: [0, 0, 1, 0], glow: [0, 0, 0, 1] };
export function pieceMaterial(pal, opts = {}) {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff, ...opts });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, pal.u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 ink; varying vec4 vInk; varying vec3 vN2; varying vec3 vV2; varying float vH;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvInk = ink; vN2 = normalize(transformedNormal); vV2 = normalize(-mvPosition.xyz); vH = position.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vInk; varying vec3 vN2; varying vec3 vV2; varying float vH; uniform vec3 uMain; uniform vec3 uObs2; uniform vec3 uDark; uniform vec3 uAcc; uniform float uPulse;')
      .replace('#include <color_fragment>', `
        diffuseColor.rgb = vInk.x * uMain + vInk.y * uObs2 + vInk.z * uDark + vInk.w * uAcc * 0.4;
        float rim = pow(1.0 - max(0.0, dot(normalize(vN2), normalize(vV2))), 3.0);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vInk.w * uAcc * (0.7 + 0.5 * uPulse) + rim * mix(uMain, vec3(1.0), 0.5) * 0.28 * (1.0 - vInk.w) + (vInk.x * uMain + vInk.y * uObs2) * 0.14;');
  };
  return m;
}

// Assembleur de géométries : facettes nettes + encre ou couleur par pièce, le tout en un seul maillage.
export class Kit {
  constructor() { this.parts = []; }
  add(geo, ink, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], smooth = false } = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    const sc = Array.isArray(s) ? s : [s, s, s];
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...sc)));
    if (!smooth) g.computeVertexNormals();
    const n = g.attributes.position.count;
    if (typeof ink === 'string') { const a = new Float32Array(n * 4), v = INK[ink]; for (let i = 0; i < n; i++) a.set(v, i * 4); g.setAttribute('ink', new THREE.BufferAttribute(a, 4)); }
    else { // couleur directe [hex, lueur]
      const [hx, gl = 0] = Array.isArray(ink) ? ink : [ink], c = new THREE.Color(hx), a = new Float32Array(n * 3), b = new Float32Array(n);
      for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; b[i] = gl; }
      g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('glow', new THREE.BufferAttribute(b, 1));
    }
    this.parts.push(g); return this;
  }
  build() { return mergeGeometries(this.parts); }
}

// décor : couleurs peintes + lueur battant avec la musique, teinté par l'horizon au loin
export function propMaterial(pal) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, pal.u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow; varying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow; uniform float uPulse;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor.rgb * vGlow * (0.75 + 0.6 * uPulse);');
  };
  return m;
}

// géométrie de dalle : boîte chanfreinée sans dessous (18 triangles au lieu de ~300)
export function tileGeometry() {
  const a = 0.485, b = 0.43, h = 0.055, H = 0.62, P = [], N = [], I = [];
  const quad = (v, n) => { const o = P.length / 3; for (const q of v) { P.push(...q); N.push(...n); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  quad([[-b, 0, b], [b, 0, b], [b, 0, -b], [-b, 0, -b]], [0, 1, 0]);
  for (let k = 0; k < 4; k++) {
    const c = Math.round(Math.cos(k * Math.PI / 2)), s = Math.round(Math.sin(k * Math.PI / 2)), R = (x, y, z) => [x * c + z * s, y, -x * s + z * c], q = Math.SQRT1_2;
    quad([R(-a, -h, a), R(a, -h, a), R(b, 0, b), R(-b, 0, b)], R(0, q, q));
    quad([R(-a, -H, a), R(a, -H, a), R(a, -h, a), R(-a, -h, a)], R(0, 0, 1));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I);
  return g;
}
