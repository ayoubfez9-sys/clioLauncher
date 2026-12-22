// Visuels des obstacles : chaque obstacle = un ou deux maillages fusionnés, repeints par la palette du moment.
// Les positions animées sont lues dans la logique (OBSTACLES) : une seule source de vérité.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { OBSTACLES } from '../core/level.js';
import { HALF } from '../core/constants.js';
import { glowTexture } from './assets.js';
import { Kit, pieceMaterial } from './shading.js';

const PI = Math.PI;
const Bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const RB = (w, h, d, r = 0.07) => new RoundedBoxGeometry(w, h, d, 2, r);
const Cy = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n);
const Sp = (r, n = 18) => new THREE.SphereGeometry(r, n, Math.round(n * 0.7));
const Cone = (r, h, n = 6) => new THREE.ConeGeometry(r, h, n);

export class ObstacleFactory {
  constructor(world, pal) {
    this.w = world; this.pal = pal;
    this.mat = pieceMaterial(pal);
    this.fakeMat = pieceMaterial(pal, { transparent: true, opacity: 0.86 });
    this.beamMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, toneMapped: false });
    this.haloMat = new THREE.MeshBasicMaterial({ map: glowTexture(), color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    this.pools = new Map(); this.geos = new Map();
  }
  tick() { this.beamMat.color.copy(this.pal.cur.obs).lerp(new THREE.Color(1, 1, 1), 0.35); this.haloMat.color.copy(this.pal.cur.obs); }
  acquire(k) { const p = this.pools.get(k); if (p && p.length) { const v = p.pop(); v.group.visible = true; return v; } return this.make(k); }
  release(v) { v.group.visible = false; if (!this.pools.has(v.k)) this.pools.set(v.k, []); this.pools.get(v.k).push(v); }
  geo(name, fn) { if (!this.geos.has(name)) { const k = new Kit(); fn(k); this.geos.set(name, k.build()); } return this.geos.get(name); }
  mesh(name, fn, mat = this.mat) { const m = new THREE.Mesh(this.geo(name, fn), mat); m.castShadow = true; m.receiveShadow = false; return m; }

  // corps d'un bloc selon le monde (hauteur 0.8, sommet lumineux)
  _block(k, ink = 'main') {
    switch (this.w.decor) {
      case 'forest': k.add(Cy(0.4, 0.42, 0.66, 9), 'dark', { p: [0, 0.33, 0] }).add(Cy(0.43, 0.43, 0.14, 9), ink, { p: [0, 0.72, 0] }).add(Cy(0.26, 0.26, 0.04, 9), 'alt', { p: [0, 0.8, 0] }); break;
      case 'desert': k.add(Bx(0.84, 0.34, 0.84), ink, { p: [0, 0.17, 0] }).add(Bx(0.7, 0.26, 0.7), 'alt', { p: [0, 0.46, 0], r: [0, 0.12, 0] }).add(Bx(0.56, 0.22, 0.56), ink, { p: [0, 0.7, 0] }); break;
      case 'ice': k.add(Cone(0.36, 0.95, 5), ink, { p: [0, 0.47, 0] }).add(Cone(0.24, 0.62, 5), 'alt', { p: [0.24, 0.3, 0.14], r: [0.1, 0, -0.35] }).add(Cone(0.22, 0.55, 5), 'alt', { p: [-0.24, 0.27, -0.12], r: [0, 0, 0.38] }); break;
      case 'volcano': k.add(new THREE.DodecahedronGeometry(0.44), 'dark', { p: [0, 0.38, 0], s: [1, 0.95, 1] }).add(new THREE.DodecahedronGeometry(0.4), ink, { p: [0, 0.44, 0], r: [0.5, 0.6, 0.2] }).add(Sp(0.13, 8), 'glow', { p: [0.12, 0.74, 0.16] }); break;
      default: k.add(RB(0.86, 0.8, 0.86, 0.09), ink, { p: [0, 0.4, 0], smooth: true }).add(Bx(0.56, 0.03, 0.56), 'glow', { p: [0, 0.81, 0] }).add(Bx(0.5, 0.42, 0.03), 'dark', { p: [0, 0.38, 0.43] }).add(Bx(0.3, 0.22, 0.035), 'alt', { p: [0, 0.38, 0.44] });
    }
  }

  make(k) {
    const w = this.w, g = new THREE.Group(), v = { k, group: g, parts: {} }, P = v.parts, put = (n, m) => { P[n] = m; g.add(m); return m; };
    switch (k) {
      case 'block': put('m', this.mesh('block', (K) => this._block(K))); break;
      case 'popper': put('m', this.mesh('popper', (K) => this._block(K, 'alt'))); put('f', this.mesh('popbase', (K) => K.add(new THREE.TorusGeometry(0.4, 0.035, 5, 4), 'glow', { p: [0, 0.03, 0], r: [PI / 2, 0, PI / 4] }))); P.f.castShadow = false; break;
      case 'wall': case 'fakewall': put('m', this.mesh('wall', (K) => {
        K.add(RB(0.92, 1.5, 0.94, 0.06), 'main', { p: [0, 0.75, 0], smooth: true }).add(Bx(0.96, 0.14, 0.98), 'dark', { p: [0, 1.5, 0] }).add(Bx(0.7, 0.05, 0.7), 'glow', { p: [0, 1.58, 0] });
        K.add(Bx(0.62, 0.12, 0.02), 'alt', { p: [0, 1.12, 0.475] }).add(Bx(0.62, 0.12, 0.02), 'alt', { p: [0, 0.8, 0.475] }).add(Bx(0.62, 0.12, 0.02), 'alt', { p: [0, 0.48, 0.475] });
      }, k === 'fakewall' ? this.fakeMat : this.mat)); break;
      case 'pillar': put('m', this.mesh('pillar', (K) => {
        if (w.decor === 'forest') K.add(Cy(0.17, 0.3, 1.5, 8), 'dark', { p: [0, 0.75, 0] }).add(new THREE.SphereGeometry(0.72, 14, 6, 0, PI * 2, 0, PI / 2), 'main', { p: [0, 1.35, 0], s: [1, 0.75, 1], smooth: true }).add(Sp(0.13, 8), 'alt', { p: [0.3, 1.72, 0.22] }).add(Sp(0.1, 8), 'alt', { p: [-0.26, 1.76, 0.3] }).add(Sp(0.09, 8), 'alt', { p: [0, 1.62, 0.55] });
        else if (w.decor === 'desert') { K.add(new THREE.CapsuleGeometry(0.27, 1.5, 4, 9), 'alt', { p: [0, 0.95, 0] }); for (const s of [-1, 1]) K.add(new THREE.CapsuleGeometry(0.12, 0.42, 3, 7), 'alt', { p: [s * 0.45, 1.15 + s * 0.15, 0] }).add(new THREE.CapsuleGeometry(0.1, 0.2, 3, 7), 'alt', { p: [s * 0.3, 0.9 + s * 0.15, 0], r: [0, 0, PI / 2] }); K.add(Sp(0.13, 7), 'main', { p: [0, 1.98, 0] }); } else if (w.decor === 'ice') K.add(Cy(0.02, 0.34, 2.3, 6), 'main', { p: [0, 1.15, 0] }).add(Cy(0.02, 0.18, 1.1, 5), 'alt', { p: [0.24, 0.5, 0.1], r: [0, 0, -0.18] }).add(Cy(0.02, 0.16, 0.9, 5), 'alt', { p: [-0.22, 0.42, 0.12], r: [0, 0, 0.2] });
        else if (w.decor === 'volcano') for (const [x, z, h, a] of [[0, 0, 1.9, 0.24], [0.22, 0.1, 1.2, 0.17], [-0.2, 0.12, 1.45, 0.17], [0.02, -0.2, 1.6, 0.17]]) K.add(Cy(a, a, h, 6), h > 1.7 ? 'main' : 'dark', { p: [x, h / 2, z] }).add(Cy(a * 0.7, a * 0.7, 0.03, 6), 'glow', { p: [x, h + 0.01, z] });
        else K.add(Cy(0.36, 0.38, 0.22, 10), 'dark', { p: [0, 0.11, 0] }).add(Cy(0.26, 0.28, 1.6, 10), 'main', { p: [0, 0.95, 0] }).add(Cy(0.3, 0.3, 0.08, 10), 'glow', { p: [0, 0.6, 0] }).add(Cy(0.3, 0.3, 0.08, 10), 'glow', { p: [0, 1.25, 0] }).add(Cy(0.36, 0.3, 0.2, 10), 'alt', { p: [0, 1.82, 0] });
      })); break;
      case 'spikes': put('m', this.mesh('spikes', (K) => { K.add(Bx(0.8, 0.07, 0.8), 'dark', { p: [0, 0.035, 0] }); for (const x of [-0.22, 0.22]) for (const z of [-0.22, 0.22]) K.add(Cone(0.17, 0.46, 4), 'main', { p: [x, 0.3, z] }); K.add(Cone(0.16, 0.6, 4), 'alt', { p: [0, 0.36, 0] }); })); break;
      case 'barrier': put('m', this.mesh('barrier', (K) => { for (let i = 0; i < 6; i++) K.add(Bx(1 / 6, 0.26, 0.2), i % 2 ? 'main' : 'alt', { p: [(i + 0.5) / 6 - 0.5, 0.42, 0] }); K.add(Bx(1, 0.07, 0.24), 'dark', { p: [0, 0.58, 0] }); })); put('a', this.mesh('bpost', (K) => K.add(Cy(0.1, 0.14, 0.62, 8), 'dark', { p: [0, 0.31, 0] }).add(Sp(0.1, 8), 'glow', { p: [0, 0.68, 0] }))); put('b', new THREE.Mesh(P.a.geometry, this.mat)); P.b.castShadow = true; break;
      case 'hammer': {
        put('gan', this.mesh('gantry', (K) => { const X = HALF + 1.35; for (const s of [-1, 1]) K.add(Bx(0.26, 5.2, 0.26), 'dark', { p: [s * X, 1, 0] }).add(Bx(0.5, 0.3, 0.5), 'alt', { p: [s * X, 0.05, 0] }).add(Bx(0.18, 0.9, 0.18), 'dark', { p: [s * (X - 0.4), 3.15, 0], r: [0, 0, s * 0.8] }); K.add(Bx(X * 2 + 0.3, 0.12, 0.16), 'dark', { p: [0, 3.6, 0] }).add(Cy(0.24, 0.24, 0.56, 12), 'alt', { p: [0, 3.45, 0], r: [PI / 2, 0, 0] }); }));
        put('arm', this.mesh('hammer', (K) => { K.add(Cy(0.075, 0.09, 2.6, 8), 'dark', { p: [0, -1.3, 0] }).add(Cy(0.12, 0.12, 0.16, 8), 'glow', { p: [0, -2.2, 0] }); K.add(RB(0.94, 0.76, 0.62, 0.1), 'main', { p: [0, -2.9, 0], smooth: true }); for (const s of [-1, 1]) K.add(RB(0.16, 0.92, 0.76, 0.05), 'alt', { p: [s * 0.45, -2.9, 0], smooth: true }); K.add(Bx(0.36, 0.36, 0.04), 'glow', { p: [0, -2.9, 0.32], r: [0, 0, PI / 4] }); })); P.arm.position.y = 3.45; break;
      }
      case 'slider': put('m', this.mesh('slider', (K) => { // scie circulaire sur rail
        const n = 14; K.add(Cy(0.4, 0.4, 0.14, 24), 'alt', { r: [PI / 2, 0, 0] }).add(Cy(0.2, 0.2, 0.2, 12), 'main', { r: [PI / 2, 0, 0] }).add(Cy(0.09, 0.09, 0.24, 8), 'glow', { r: [PI / 2, 0, 0] });
        for (let i = 0; i < n; i++) { const a = i / n * PI * 2; K.add(Cone(0.075, 0.16, 3), 'main', { p: [Math.cos(a) * 0.44, Math.sin(a) * 0.44, 0], r: [0, 0, a - PI / 2 - 0.5], s: [1, 1, 0.8] }); }
      })); P.m.position.y = 0.36; put('rail', this.mesh('rail', (K) => K.add(Bx(1, 0.04, 0.2), 'dark', { p: [0, 0.02, 0] }).add(Bx(1, 0.045, 0.05), 'glow', { p: [0, 0.025, 0] }))); P.rail.castShadow = false; break;
      case 'door': for (const n of ['a', 'b']) { put(n, this.mesh('door', (K) => { K.add(Bx(1, 1.5, 0.3), 'main', { p: [0, 0.75, 0] }).add(Bx(1, 0.14, 0.36), 'dark', { p: [0, 1.52, 0] }).add(Bx(1, 0.1, 0.34), 'alt', { p: [0, 0.3, 0] }).add(Bx(1, 0.1, 0.34), 'alt', { p: [0, 1.15, 0] }); })); put('e' + n, this.mesh('dooredge', (K) => K.add(Bx(0.12, 1.66, 0.42), 'dark', { p: [0, 0.83, 0] }).add(Bx(0.05, 1.5, 0.46), 'glow', { p: [0, 0.8, 0] }))); } break;
      case 'sweeper': put('a', this.mesh('sweep', (K) => { for (let i = 0; i < 5; i++) K.add(Bx(0.2, 0.5, 0.34), i % 2 ? 'alt' : 'main', { p: [(i + 0.5) / 5 - 0.5, 0.4, 0] }); K.add(Bx(1, 0.08, 0.4), 'dark', { p: [0, 0.68, 0] }); })); put('ea', this.mesh('sweeptip', (K) => K.add(RB(0.2, 0.74, 0.5, 0.06), 'dark', { p: [0, 0.4, 0], smooth: true }).add(Bx(0.06, 0.5, 0.52), 'glow', { p: [0, 0.4, 0] }))); break;
      case 'spinner': put('rot', this.mesh('spinner', (K) => { for (const s of [-1, 1]) { K.add(Bx(0.95, 0.2, 0.24), 'main', { p: [s * 0.62, 0.3, 0] }).add(Bx(0.34, 0.24, 0.28), 'alt', { p: [s * 0.62, 0.3, 0] }).add(Sp(0.2, 10), 'alt', { p: [s * 1.16, 0.3, 0], smooth: true }).add(Cone(0.1, 0.2, 6), 'glow', { p: [s * 1.36, 0.3, 0], r: [0, 0, -s * PI / 2] }); } })); put('hub', this.mesh('hub', (K) => K.add(Cy(0.22, 0.32, 0.62, 10), 'dark', { p: [0, 0.31, 0] }).add(Sp(0.15, 10), 'glow', { p: [0, 0.66, 0] }))); break;
      case 'laser': { for (const n of ['e1', 'e2']) put(n, this.mesh('emitter', (K) => K.add(RB(0.34, 0.8, 0.42, 0.06), 'dark', { p: [0, 0.4, 0], smooth: true }).add(Bx(0.36, 0.1, 0.44), 'main', { p: [0, 0.62, 0] }).add(Sp(0.12, 10), 'glow', { p: [0, 0.32, 0.1] }))); put('beam', new THREE.Mesh(Cy(0.055, 0.055, 1, 8).rotateZ(PI / 2), this.beamMat)); P.beam.position.y = 0.32; put('halo', new THREE.Mesh(new THREE.PlaneGeometry(1, 0.7), this.haloMat)); P.halo.position.y = 0.32; put('floor', new THREE.Mesh(new THREE.PlaneGeometry(1, 0.8).rotateX(-PI / 2), this.haloMat)); P.floor.position.y = 0.02; break; }
      case 'orbiter': put('p', this.mesh('orb', (K) => K.add(Sp(0.34, 16), 'main', { smooth: true }).add(new THREE.TorusGeometry(0.5, 0.045, 5, 26), 'alt', { r: [PI / 2.4, 0.2, 0] }).add(Sp(0.1, 8), 'alt', { p: [0.2, 0.2, 0.18] }))); put('core', this.mesh('orbcore', (K) => K.add(new THREE.OctahedronGeometry(0.17), 'glow').add(new THREE.TorusGeometry(0.26, 0.02, 4, 24), 'glow', { r: [PI / 2, 0, 0] }))); P.core.position.y = 0.4; put('orbit', this.mesh('orbit', (K) => K.add(new THREE.TorusGeometry(1, 0.016, 3, 56), 'glow', { r: [PI / 2, 0, 0] }))); P.orbit.position.y = 0.04; P.orbit.castShadow = false; break;
      case 'bumper': put('m', this.mesh('bumper', (K) => K.add(Cy(0.34, 0.38, 0.34, 14), 'dark', { p: [0, 0.17, 0] }).add(new THREE.TorusGeometry(0.3, 0.13, 8, 18), 'alt', { p: [0, 0.4, 0], r: [PI / 2, 0, 0], smooth: true }).add(Sp(0.19, 10), 'glow', { p: [0, 0.46, 0] }))); break;
      case 'portal': for (const n of ['a', 'b']) { put(n, this.mesh('portal' + n, (K) => { K.add(new THREE.TorusGeometry(0.5, 0.07, 8, 28), n === 'a' ? 'glow' : 'main', { smooth: true }); for (let i = 0; i < 6; i++) { const a = i * PI / 3; K.add(Bx(0.12, 0.2, 0.18), 'dark', { p: [Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0], r: [0, 0, a] }); } })); P[n].position.y = 0.62; put('d' + n, new THREE.Mesh(new THREE.CircleGeometry(0.5, 24), this.haloMat)); P['d' + n].position.y = 0.62; } break;
      case 'movplat': put('m', this.mesh('plat', (K) => K.add(Bx(1, 0.34, 1), 'dark', { p: [0, -0.18, 0] }).add(Bx(1, 0.05, 1), 'alt', { p: [0, -0.025, 0] }))); P.m.castShadow = false; P.m.receiveShadow = true; put('e', this.mesh('platedge', (K) => { for (const s of [-1, 1]) K.add(Bx(0.06, 0.07, 1), 'glow', { p: [s * 0.47, -0.02, 0] }); })); P.e.castShadow = false; put('j', this.mesh('jet', (K) => K.add(Cone(0.22, 0.5, 8), 'glow', { p: [0, -0.6, 0], r: [PI, 0, 0] }))); P.j.castShadow = false; break;
      case 'crusher': put('m', this.mesh('crusher', (K) => { K.add(RB(0.88, 0.5, 0.88, 0.06), 'main', { p: [0, 0.27, 0], smooth: true }).add(Bx(0.92, 0.12, 0.92), 'alt', { p: [0, 0.5, 0] }).add(Bx(0.7, 0.05, 0.9), 'glow', { p: [0, 0.27, 0] }).add(Cy(0.2, 0.2, 3.2, 10), 'dark', { p: [0, 2.1, 0] }).add(Cy(0.27, 0.27, 0.12, 10), 'alt', { p: [0, 1.0, 0] }); })); put('t', this.mesh('target', (K) => { K.add(new THREE.TorusGeometry(0.42, 0.03, 4, 4), 'main', { p: [0, 0.025, 0], r: [PI / 2, 0, PI / 4] }); })); P.t.castShadow = false; break;
      case 'boulder': put('m', this.mesh('boulder', (K) => { K.add(new THREE.IcosahedronGeometry(0.46, 1), w.decor === 'forest' || w.decor === 'desert' ? 'dark' : 'main'); K.add(new THREE.TorusGeometry(0.42, 0.09, 5, 16), 'alt', { r: [0, PI / 2, 0] }); for (const s of [-1, 1]) K.add(Sp(0.13, 8), 'glow', { p: [s * 0.4, 0, 0] }); })); P.m.position.y = 0.47; break;
      case 'topple': put('m', this.mesh('mast' + w.decor, (K) => { // mât allongé suivant +X depuis le pivot, longueur 1 (étirée)
        K.add(Bx(1, 0.42, 0.42), 'main', { p: [0.5, 0, 0] }); for (const x of [0.2, 0.45, 0.7]) K.add(Bx(0.07, 0.5, 0.5), 'alt', { p: [x, 0, 0] }); K.add(Bx(0.05, 0.56, 0.56), 'glow', { p: [0.97, 0, 0] }); })); put('base', this.mesh('mastbase', (K) => K.add(Cy(0.34, 0.5, 0.7, 8), 'dark', { p: [0, 0, 0] }).add(Cy(0.2, 0.2, 0.9, 10), 'alt', { p: [0, 0.3, 0], r: [PI / 2, 0, 0] }))); break;
      default: break;
    }
    return v;
  }

  // Place / anime le visuel selon l'état logique au temps t
  update(v, o, t, L) {
    const g = v.group, y = L.hgt[o.r], z = -(o.r + 0.5), P = v.parts, def = OBSTACLES[o.k];
    g.visible = true;
    switch (o.k) {
      case 'wall': case 'fakewall': { const n = o.len || 1; g.position.set(o.x, y, -(o.r + n / 2)); P.m.scale.z = n; return; }
      case 'barrier': { const wd = o.x1 - o.x0 + 0.9; g.position.set((o.x0 + o.x1) / 2, y, z); P.m.scale.x = wd; P.a.position.x = -wd / 2; P.b.position.x = wd / 2; return; }
      case 'hammer': g.position.set(o.x, y, z); P.arm.rotation.z = def.angle(o, t); return;
      case 'slider': g.position.set(o.x, y, z); P.m.position.x = def.pos(o, t) - o.x; P.m.rotation.z = -t * 9; P.rail.scale.x = o.amp * 2 + 0.9; return;
      case 'door': {
        const gp = def.gap(o, t), l = L.off[o.r] - HALF - 0.5, r = L.off[o.r] + HALF + 0.5; g.position.set(0, y, z);
        const lw = o.gx - gp - l, rw = r - o.gx - gp;
        P.a.visible = P.ea.visible = lw > 0.02; P.a.scale.x = Math.max(0.01, lw); P.a.position.x = l + lw / 2; P.ea.position.x = o.gx - gp - 0.06;
        P.b.visible = P.eb.visible = rw > 0.02; P.b.scale.x = Math.max(0.01, rw); P.b.position.x = r - rw / 2; P.eb.position.x = o.gx + gp + 0.06;
        return;
      }
      case 'sweeper': { const e = def.edge(o, t, L), far = L.off[o.r] + o.side * (HALF + 1.4), wd = Math.max(0.02, Math.abs(e - far)); g.position.set(0, y, z); P.a.scale.x = wd; P.a.position.x = (e + far) / 2; P.ea.position.x = e + o.side * 0.1; return; }
      case 'spinner': g.position.set(o.x, y, z); P.rot.rotation.y = def.ang(o, t); return;
      case 'popper': { const h = def.height(o, t, L); g.position.set(o.x, y, z); P.m.visible = h > 0.01; P.m.scale.set(1, Math.max(0.001, h / 0.85), 1); P.f.visible = h < 0.8; return; }
      case 'laser': {
        const on = def.on(o, t, L), wd = o.x1 - o.x0 + 1; g.position.set((o.x0 + o.x1) / 2, y, z);
        P.e1.position.x = -wd / 2 - 0.2; P.e2.position.x = wd / 2 + 0.2; const j = 1 + 0.25 * Math.sin(t * 70);
        P.beam.scale.set(wd + 0.4, on ? j : 0.16, on ? j : 0.16); P.halo.visible = P.floor.visible = on; P.halo.scale.x = P.floor.scale.x = wd * 1.25; return;
      }
      case 'orbiter': { const [px, pz] = def.pos(o, t); g.position.set(o.x, y, z); P.p.position.set(px - o.x, 0.4, -(pz - (o.r + 0.5))); P.p.rotation.y = t * 2; P.core.rotation.y = -t * 3; P.orbit.scale.setScalar(o.rad); return; }
      case 'portal': { g.position.set(0, y, z); P.a.position.x = P.da.position.x = o.x; P.b.position.x = P.db.position.x = o.tx; P.a.rotation.z = t * 2.5; P.b.rotation.z = -t * 2.5; const s = 1 + 0.1 * Math.sin(t * 8); P.da.scale.setScalar(s); P.db.scale.setScalar(s); return; }
      case 'movplat': { const wd = o.w || 1; g.position.set(def.pos(o, t), y, -(o.r + o.len / 2)); P.m.scale.set(wd - 0.04, 1, o.len - 0.04); P.e.scale.set(wd, 1, o.len); P.j.scale.setScalar(0.9 + 0.2 * Math.sin(t * 40)); return; }
      case 'crusher': { const h = def.height(o, t); g.position.set(o.x, y, z); P.m.position.y = h; P.t.visible = h > 0.15; P.t.scale.setScalar(1 - 0.12 * h / 2.7); return; }
      case 'boulder': { const zp = def.zpos(o, t, L), d = zp - o.r - 0.5; g.position.set(o.x, L.floorY(Math.max(0, Math.min(L.rows - 1, zp))), -zp); P.m.rotation.x = d / 0.46; g.visible = d > -3 && d < 24; if (d > 20) P.m.scale.setScalar((24 - d) / 4); else P.m.scale.setScalar(1); return; }
      case 'topple': { const far = L.off[o.r] + o.side * (HALF + 1.1), len = Math.abs(o.xe - far), f = def.fall(o, t, L), b = f >= 1 ? Math.max(0, Math.sin(Math.min(1, (t - ((o.r + 0.5) / L.speed - o.lead) - 0.3) * 6) * PI)) * 0.05 : 0; g.position.set(far, y + 0.3, z); P.m.scale.x = len; P.m.rotation.set(0, o.side < 0 ? 0 : PI, 0); P.m.rotation.z = (1 - f) * PI * 0.47 + b; return; }
      default: g.position.set(o.x, y, z); return;
    }
  }
}
