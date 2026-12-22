// Vue 3D d'un niveau : ciel, lumières, piste instanciée, dalles dynamiques, obstacles (pool),
// objets à collecter, décor par monde, particules d'ambiance, synchronisation au rythme.
import * as THREE from 'three';
import { W, HALF, T, CRUMBLE_LEAD, CRUMBLE_WARN, RISE_LEAD, RISE_DUR, BOOM_LEAD, BOOM_WARN } from '../core/constants.js';
import { OBSTACLES } from '../core/level.js';
import { GEO, initGeometries, tileTexture, glowTexture, crackTexture, arrowTexture, finishTexture, lavaTexture, boardTexture, windowsTexture } from './assets.js';
import { ObstacleFactory } from './obstacles.js';
import { mulberry32 } from '../core/rng.js';

const AHEAD = 95, BEHIND = 12;
// La piste se construit devant la balle : invisible au-delà de FAR rangées, en place à NEAR rangées.
const FAR = 44, NEAR = 25;
const STYLES = ['rise', 'drop', 'side', 'flip', 'wave', 'drop', 'rise'];
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeOut = (u) => 1 - Math.pow(1 - u, 3);
const easeBack = (u) => { const c = 1.6; const x = u - 1; return 1 + (c + 1) * x * x * x + c * x * x; };
const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3(), tmpP = new THREE.Vector3(), tmpE = new THREE.Euler(), tmpC = new THREE.Color();

export class WorldView {
  constructor(quality) { this.q = quality; initGeometries(); }

  build(L, world, fx) {
    this.L = L; this.w = world; this.fx = fx;
    const scene = this.scene = new THREE.Scene();
    const q = this.q;
    scene.fog = new THREE.Fog(world.fog, world.fogNear * (q.level === 0 ? 0.8 : 1), world.fogFar * (q.level === 0 ? 0.75 : 1));
    this._sky(world);
    // lumières
    this.hemi = new THREE.HemisphereLight(world.amb, world.tileSide, world.night ? 0.95 : 0.9); scene.add(this.hemi);
    const sun = this.sun = new THREE.DirectionalLight(world.light, world.night ? 1.1 : 1.7);
    sun.position.set(5, 12, 4);
    if (q.shadows) {
      sun.castShadow = true; sun.shadow.mapSize.set(q.shadows, q.shadows);
      const c = sun.shadow.camera; c.left = -9; c.right = 9; c.top = 12; c.bottom = -12; c.near = 1; c.far = 40;
      sun.shadow.bias = -0.0015; sun.shadow.normalBias = 0.02;
    }
    scene.add(sun); scene.add(sun.target);
    this.ballLight = new THREE.PointLight(world.accent2, world.night ? 6 : 0, 7, 1.8); scene.add(this.ballLight);

    this._track(L, world);
    this.obsF = new ObstacleFactory(world);
    this.obsSorted = L.obs.filter((o) => o.k !== 'fakewall' || true).slice().sort((a, b) => a.r - b.r);
    this.active = new Map(); this.obsLo = 0;
    this.obsRoot = new THREE.Group(); scene.add(this.obsRoot);
    this._items(L, world);
    this._decor(L, world);
    this._ambient(world);
    this._finish(L, world);
    this._speedLines(world);
    this.collected = new Set();
    this.mood = 0;
    this.relayout(0.5);
    return scene;
  }

  // ------------------------------------------------------------------ ciel
  _sky(w) {
    const g = new THREE.SphereGeometry(400, 32, 16);
    const m = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color(w.sky[0]) }, bot: { value: new THREE.Color(w.sky[1]) }, stars: { value: w.night ? 1 : 0 }, glow: { value: new THREE.Color(w.accent) }, mood: { value: 0 }, time: { value: 0 } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: `uniform vec3 top; uniform vec3 bot; uniform vec3 glow; uniform float stars; uniform float mood; uniform float time; varying vec3 vP;
        float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164)))*43758.5453); }
        void main(){ float y = vP.y*0.5+0.5; vec3 c = mix(bot, top, smoothstep(0.35, 0.95, y));
          c += glow * mood * 0.12 * (1.0 - abs(vP.y));
          if (stars > 0.5) { vec3 q = floor(vP*220.0); float s = step(0.996, h(q)); c += vec3(s) * (0.6 + 0.4*sin(time*2.0 + h(q)*50.0)) * smoothstep(0.4, 0.7, y); }
          gl_FragColor = vec4(c, 1.0); }`,
    });
    this.sky = new THREE.Mesh(g, m); this.sky.renderOrder = -1; this.scene.add(this.sky);
    // astre
    const sunCol = w.night ? 0xffffff : 0xfff3c0;
    const disc = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: w.decor === 'volcano' ? 0xff6a2a : sunCol, fog: false, depthWrite: false, transparent: true, opacity: w.night ? 0.7 : 0.9 }));
    disc.scale.setScalar(w.decor === 'desert' ? 120 : 70); this.sunDisc = disc; this.scene.add(disc);
  }

  // ------------------------------------------------------------------ piste
  _track(L, w) {
    const tex = tileTexture(w);
    const mk = (o) => new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.08, vertexColors: true, map: tex, ...o });
    this.floorMat = mk({ color: 0xffffff, emissive: new THREE.Color(w.accent), emissiveIntensity: 0 });
    const glassMat = mk({ color: new THREE.Color(w.accent2).lerp(new THREE.Color(0xffffff), 0.5), transparent: true, opacity: 0.62, emissive: new THREE.Color(w.accent2), emissiveIntensity: 0.3, roughness: 0.1 });
    const lavaTex = lavaTexture(); lavaTex.wrapS = lavaTex.wrapT = THREE.RepeatWrapping; this.lavaTex = lavaTex;
    const lavaMat = new THREE.MeshStandardMaterial({ map: lavaTex, emissive: 0xff5a10, emissiveMap: lavaTex, emissiveIntensity: 1.3, roughness: 0.8, vertexColors: true });
    this.jumpMat = mk({ map: arrowTexture(), color: 0xffffff, emissive: new THREE.Color(w.accent), emissiveMap: arrowTexture(), emissiveIntensity: 1 });
    const finishMat = mk({ map: finishTexture(), color: 0xffffff });
    this.dynMat = mk({ map: crackTexture(), color: 0xffffff });
    const groups = { [T.FLOOR]: [], [T.GLASS]: [], [T.LAVA]: [], [T.JUMP]: [], [T.FINISH]: [] };
    const dyn = [];
    const tileCol = new THREE.Color(w.tile), altCol = new THREE.Color(w.tileAlt);
    for (let r = 0; r < L.rows; r++) for (let c = 0; c < W; c++) {
      const tp = L.cells[r][c]; if (tp === T.EMPTY) continue;
      const e = { r, c, x: L.colX(r, c), y: L.hgt[r], tp };
      if (groups[tp]) groups[tp].push(e); else dyn.push(e);
    }
    const inst = (list, mat) => {
      const m = new THREE.InstancedMesh(GEO.tile, mat, Math.max(1, list.length));
      m.count = list.length; m.receiveShadow = true; m.frustumCulled = false;
      list.forEach((e, i) => {
        const slope = (L.floorY(e.r + 1) - L.floorY(e.r)) ;
        tmpE.set(Math.atan(slope), 0, 0); tmpQ.setFromEuler(tmpE);
        tmpM.compose(tmpP.set(e.x, e.y, -(e.r + 0.5)), tmpQ, tmpS.set(1, 1, 1));
        m.setMatrixAt(i, tmpM);
        m.setColorAt(i, (e.r + e.c) % 2 ? tileCol : altCol);
        e.ang = Math.atan(slope); e.sy = 1;
      });
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      this.tileSets.push({ m, list, lo: 0 });
      this.scene.add(m); return m;
    };
    this.tileSets = [];
    // style d'apparition par section (déterministe)
    const R = mulberry32(L.meta.seed + 7);
    this.secAnim = (L.sections || []).map((s, i) => ({
      style: s.kind === 'outro' ? 'rise' : STYLES[Math.floor(R() * STYLES.length)],
      fall: (s.kind === 'rush' || s.kind === 'finale' || (s.kind === 'mix' && R() < 0.5)) && !w.below,
    }));
    inst(groups[T.FLOOR], this.floorMat);
    if (groups[T.GLASS].length) inst(groups[T.GLASS], glassMat);
    if (groups[T.LAVA].length) inst(groups[T.LAVA], lavaMat);
    if (groups[T.JUMP].length) inst(groups[T.JUMP], this.jumpMat);
    inst(groups[T.FINISH], finishMat);
    // dalles dynamiques
    this.dyn = dyn; this.dynLo = 0;
    this.dynMesh = new THREE.InstancedMesh(GEO.tile, this.dynMat, Math.max(1, dyn.length));
    this.dynMesh.receiveShadow = true; this.dynMesh.frustumCulled = false;
    dyn.forEach((e, i) => { tmpM.compose(tmpP.set(e.x, e.y, -(e.r + 0.5)), tmpQ.identity(), tmpS.set(1, 1, 1)); this.dynMesh.setMatrixAt(i, tmpM); this.dynMesh.setColorAt(i, tileCol); e.i = i; e.boomed = false; });
    this.scene.add(this.dynMesh);
    // supports suspendus sous la piste
    if (!w.below || w.below === 'clouds') {
      const sup = [];
      for (let r = 4; r < L.rows; r += 9) { const cs = []; for (let c = 0; c < W; c++) if (L.cells[r][c] === T.FLOOR) cs.push(c); if (!cs.length) continue; sup.push([L.colX(r, cs[0]), L.hgt[r], r], [L.colX(r, cs[cs.length - 1]), L.hgt[r], r]); }
      const geo = new THREE.CylinderGeometry(0.06, 0.06, 1, 6); geo.translate(0, -0.5, 0);
      const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: w.tileSide, roughness: 0.6, metalness: 0.4 }), Math.max(1, sup.length));
      sup.forEach(([x, y, r], i) => { tmpM.compose(tmpP.set(x, y - 0.45, -(r + 0.5)), tmpQ.identity(), tmpS.set(1, 26, 1)); m.setMatrixAt(i, tmpM); });
      m.frustumCulled = false; this.scene.add(m);
      this.tileSets.push({ m, list: sup.map(([x, y, r]) => ({ r, c: 3, x, y: y - 0.45, ang: 0, sy: 26 })), lo: 0 });
    }
  }

  // ------------------------------------------------------------------ objets
  _items(L, w) {
    const dia = L.items.filter((i) => i.k === 'diamond');
    this.diaList = dia; this.diaLo = 0;
    const dMat = new THREE.MeshStandardMaterial({ color: 0x9ff4ff, emissive: 0x2ad0ff, emissiveIntensity: 0.9, metalness: 0.3, roughness: 0.15, flatShading: true });
    this.diaMesh = new THREE.InstancedMesh(GEO.diamond, dMat, Math.max(1, dia.length)); this.diaMesh.frustumCulled = false;
    dia.forEach((d, i) => { d.i = i; tmpM.compose(tmpP.set(d.x, L.floorY(d.z) + d.y, -d.z), tmpQ.identity(), tmpS.set(1, 1, 1)); this.diaMesh.setMatrixAt(i, tmpM); });
    this.scene.add(this.diaMesh);
    this.special = [];
    const gold = new THREE.MeshStandardMaterial({ color: 0xffd34a, emissive: 0xffa000, emissiveIntensity: 0.6, metalness: 0.7, roughness: 0.25 });
    for (const it of L.items) {
      if (it.k === 'diamond') continue;
      let m;
      if (it.k === 'star') m = new THREE.Mesh(GEO.star, gold);
      else if (it.k === 'crown') m = new THREE.Mesh(GEO.crown, gold);
      else if (it.k === 'shield') m = new THREE.Mesh(GEO.lowSphere, new THREE.MeshStandardMaterial({ color: 0x7fd0ff, emissive: 0x2a8aff, emissiveIntensity: 0.8, transparent: true, opacity: 0.75, flatShading: true }));
      else if (it.k === 'magnet') m = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.08, 8, 20, Math.PI), new THREE.MeshStandardMaterial({ color: 0xff3b4a, emissive: 0xaa0010, emissiveIntensity: 0.6 }));
      else if (it.k === 'secret') m = new THREE.Mesh(GEO.diamond, new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xff66ff, emissiveIntensity: 1.2, flatShading: true }));
      if (!m) continue;
      if (it.k === 'shield') m.scale.setScalar(0.28);
      if (it.k === 'secret') m.scale.setScalar(1.6);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: it.k === 'shield' ? 0x7fd0ff : it.k === 'secret' ? 0xff66ff : 0xffd34a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.6 }));
      halo.scale.setScalar(1.4);
      const g = new THREE.Group(); g.add(m); g.add(halo); g.position.set(it.x, L.floorY(it.z) + it.y, -it.z);
      g.userData = { it, m }; this.scene.add(g); this.special.push(g);
    }
  }

  // ------------------------------------------------------------------ décor
  _decor(L, w) {
    const R = mulberry32(L.meta.seed + 99);
    const q = this.q;
    this.decorSets = []; this.decorMats = [];
    const span = 150;
    const add = (geo, mat, n, place, opts = {}) => {
      n = Math.max(1, Math.round(n * (q.level === 0 ? 0.5 : q.level === 1 ? 0.8 : 1)));
      const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.castShadow = false;
      const items = [];
      for (let i = 0; i < n; i++) { const it = { z: (i / n) * span, seed: R() }; place(it, R); items.push(it); }
      this.decorSets.push({ m, items, place, span, R, spin: opts.spin || 0 });
      if (mat.emissive) this.decorMats.push([mat, mat.emissiveIntensity || 0]);
      this.scene.add(m);
      this._layoutDecor(this.decorSets[this.decorSets.length - 1], 0, true);
    };
    const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0.1, ...o });
    const side = (R) => (R() < 0.5 ? -1 : 1);
    switch (w.decor) {
      case 'geometric': {
        const cols = [0xff5fa2, 0x5fd0ff, 0xffd35c, 0x7a6cff, 0x6dffb0];
        add(new THREE.OctahedronGeometry(1, 0), std({ color: 0xffffff, vertexColors: false, emissive: 0x7a6cff, emissiveIntensity: 0.25, flatShading: true }), 40, (it, R) => { it.x = side(R) * (7 + R() * 18); it.y = -4 + R() * 14; it.s = 0.6 + R() * 2.2; it.c = cols[Math.floor(R() * cols.length)]; }, { spin: 0.4 });
        add(new THREE.TorusGeometry(2.5, 0.25, 8, 32), std({ color: 0xffffff, emissive: 0xff5fa2, emissiveIntensity: 0.6 }), 10, (it, R) => { it.x = side(R) * (10 + R() * 14); it.y = 2 + R() * 10; it.s = 0.6 + R(); it.c = cols[Math.floor(R() * cols.length)]; }, { spin: 0.25 });
        break;
      }
      case 'city': {
        const win = windowsTexture(); win.wrapS = win.wrapT = THREE.RepeatWrapping;
        add(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), std({ color: 0x333355, map: win, emissive: 0xffffff, emissiveMap: win, emissiveIntensity: 1.2 }), 50, (it, R) => { it.x = side(R) * (13 + R() * 24); it.y = -30; it.sx = 2 + R() * 4; it.sy = 18 + R() * 34; it.c = 0xffffff; });
        add(GEO.box, new THREE.MeshBasicMaterial({ color: 0xff2fd0, toneMapped: false }), 20, (it, R) => { it.x = side(R) * (8 + R() * 18); it.y = -2 + R() * 10; it.sx = 0.08; it.sy = 4 + R() * 6; it.c = R() < 0.5 ? 0xff2fd0 : 0x29f3ff; });
        break;
      }
      case 'forest':
        add(GEO.tree, std({ color: 0xffffff, flatShading: true }), 60, (it, R) => { it.x = side(R) * (6 + R() * 22); it.y = -6 - R() * 10; it.s = 2 + R() * 3.5; it.c = [0x3f8a3a, 0x58a845, 0x2f6e33, 0x7fbf4a][Math.floor(R() * 4)]; });
        add(new THREE.IcosahedronGeometry(1, 1), std({ color: 0x6aa84f, flatShading: true }), 20, (it, R) => { it.x = side(R) * (12 + R() * 20); it.y = -9; it.s = 3 + R() * 5; it.c = 0x6aa84f; });
        break;
      case 'desert':
        add(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), std({ color: 0xe9b871, flatShading: true }), 30, (it, R) => { it.x = side(R) * (10 + R() * 30); it.y = -8; it.sx = 8 + R() * 10; it.sy = 3 + R() * 5; it.c = [0xe9b871, 0xd99a55, 0xf0c98a][Math.floor(R() * 3)]; });
        add(new THREE.DodecahedronGeometry(1, 0), std({ color: 0xb0703a, flatShading: true }), 30, (it, R) => { it.x = side(R) * (6 + R() * 18); it.y = -3 - R() * 6; it.s = 0.8 + R() * 2.5; it.c = [0xb0703a, 0x9a5a2a][Math.floor(R() * 2)]; });
        break;
      case 'ice':
        add(GEO.crystal, std({ color: 0xffffff, emissive: 0x52b8ff, emissiveIntensity: 0.4, roughness: 0.1, metalness: 0.3, flatShading: true, transparent: true, opacity: 0.85 }), 60, (it, R) => { it.x = side(R) * (6 + R() * 20); it.y = -5 + R() * 6; it.s = 1 + R() * 4; it.c = [0xdff4ff, 0xb8e4ff, 0xd8c8ff][Math.floor(R() * 3)]; }, { spin: 0.1 });
        add(new THREE.ConeGeometry(1, 2, 6), std({ color: 0xffffff, flatShading: true }), 16, (it, R) => { it.x = side(R) * (18 + R() * 20); it.y = -14; it.s = 6 + R() * 8; it.c = 0xf0f8ff; });
        break;
      case 'volcano':
        add(new THREE.DodecahedronGeometry(1, 0), std({ color: 0x2e2420, emissive: 0xff4a10, emissiveIntensity: 0.35, flatShading: true }), 50, (it, R) => { it.x = side(R) * (6 + R() * 20); it.y = -7 + R() * 5; it.s = 1 + R() * 3.5; it.c = 0x3a2e28; }, { spin: 0.05 });
        add(new THREE.ConeGeometry(1, 1.6, 7), std({ color: 0x241a16, emissive: 0xff3a00, emissiveIntensity: 0.2, flatShading: true }), 10, (it, R) => { it.x = side(R) * (25 + R() * 25); it.y = -12; it.s = 14 + R() * 10; it.c = 0x2a1e1a; });
        break;
      case 'circuit':
        add(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), std({ color: 0x0f2a2e, emissive: 0x2bff9e, emissiveIntensity: 0.15 }), 40, (it, R) => { it.x = side(R) * (14 + R() * 24); it.y = -16; it.sx = 1 + R() * 2.5; it.sy = 6 + R() * 16; it.c = 0x123439; });
        add(GEO.box, new THREE.MeshBasicMaterial({ color: 0x2bff9e, toneMapped: false }), 40, (it, R) => { it.x = side(R) * (6 + R() * 18); it.y = -2 + R() * 12; it.sx = 0.2 + R() * 0.3; it.sy = 0.2 + R() * 0.3; it.c = R() < 0.6 ? 0x2bff9e : 0xff3b6b; }, { spin: 1 });
        break;
      case 'sky':
        add(GEO.cloud, std({ color: 0xffffff, roughness: 0.9, flatShading: true }), 40, (it, R) => { it.x = side(R) * (7 + R() * 26); it.y = -6 + R() * 14; it.s = 1.4 + R() * 3; it.c = 0xffffff; });
        add(new THREE.CylinderGeometry(1, 0.2, 1.4, 7), std({ color: 0x8a6a4a, flatShading: true }), 14, (it, R) => { it.x = side(R) * (14 + R() * 22); it.y = -2 + R() * 8; it.s = 2 + R() * 3; it.c = 0x7fc85a; });
        break;
      case 'gears':
        add(GEO.gear, std({ color: 0xb08a4a, metalness: 0.8, roughness: 0.35 }), 26, (it, R) => { it.x = side(R) * (6 + R() * 18); it.y = -2 + R() * 10; it.s = 1 + R() * 3; it.c = [0xb08a4a, 0x8a8a92, 0xc9a35a][Math.floor(R() * 3)]; it.rx = Math.PI / 2; }, { spin: 0.8 });
        add(new THREE.CylinderGeometry(0.4, 0.4, 1, 10), std({ color: 0x6a6a72, metalness: 0.8, roughness: 0.3 }), 20, (it, R) => { it.x = side(R) * (8 + R() * 18); it.y = -20; it.sx = 1; it.sy = 20 + R() * 10; it.c = 0x6a6a72; });
        break;
      case 'cosmic':
        add(GEO.sphere, std({ color: 0xffffff, roughness: 0.8 }), 12, (it, R) => { it.x = side(R) * (20 + R() * 30); it.y = -5 + R() * 25; it.s = 2 + R() * 7; it.c = [0x6a4aff, 0xff6bd5, 0x4ae0ff, 0xffb04a][Math.floor(R() * 4)]; }, { spin: 0.1 });
        add(new THREE.TorusGeometry(1, 0.05, 4, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, opacity: 0.6 }), 12, (it, R) => { it.x = side(R) * (20 + R() * 30); it.y = -5 + R() * 25; it.s = 4 + R() * 9; it.c = 0xb26bff; it.rx = 1.2; });
        break;
    }
    // sous-sol
    if (w.below === 'lava') {
      const t = lavaTexture().clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(20, 60); t.needsUpdate = true; this.belowTex = t;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(220, 600), new THREE.MeshBasicMaterial({ map: t, color: 0xffffff, fog: true }));
      m.rotation.x = -Math.PI / 2; m.position.y = -10; this.below = m; this.scene.add(m);
    } else if (w.below === 'board') {
      const t = boardTexture();
      const m = new THREE.Mesh(new THREE.PlaneGeometry(220, 600), new THREE.MeshBasicMaterial({ map: t, color: 0xffffff }));
      m.rotation.x = -Math.PI / 2; m.position.y = -14; this.below = m; this.belowTex = t; this.scene.add(m);
    } else if (w.below === 'clouds') {
      add(GEO.cloud, std({ color: 0xffffff, roughness: 1, flatShading: true }), 50, (it, R) => { it.x = (R() - 0.5) * 70; it.y = -16 - R() * 4; it.s = 4 + R() * 5; it.c = 0xf6f8ff; });
    }
  }

  _layoutDecor(set, camZ, all) {
    const { m, items, span } = set;
    let changed = false;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      while (it.z < camZ - 20) { it.z += span; set.place(it, set.R); changed = true; }
      if (all || changed || set.spin) {
        const rot = set.spin ? (performance.now() / 1000) * set.spin * (it.seed - 0.5) * 2 : it.seed * 6;
        tmpE.set(it.rx || 0, rot, set.spin && !it.rx ? rot * 0.5 : 0); tmpQ.setFromEuler(tmpE);
        const sx = it.sx || it.s || 1, sy = it.sy || it.s || 1;
        tmpM.compose(tmpP.set(it.x, it.y + (this.L ? this.L.floorY(Math.min(this.L.rows - 1, Math.max(0, it.z))) * 0.5 : 0), -it.z), tmpQ, tmpS.set(sx, sy, it.sx ? sx : (it.s || 1)));
        m.setMatrixAt(i, tmpM);
        if (it.c != null) m.setColorAt(i, tmpC.set(it.c));
      }
    }
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }

  // ------------------------------------------------------------------ particules d'ambiance
  _ambient(w) {
    const n = Math.round(260 * this.q.particles);
    const pos = new Float32Array(n * 3); const R = mulberry32(5);
    for (let i = 0; i < n; i++) { pos[i * 3] = (R() - 0.5) * 40; pos[i * 3 + 1] = (R() - 0.3) * 18; pos[i * 3 + 2] = -R() * 70; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const col = { sparkle: 0xffffff, stars: 0xd8d0ff, fireflies: 0xfff27a, sand: 0xffd59a, snow: 0xffffff, embers: 0xff7a2a, pixels: 0x2bff9e, feathers: 0xffffff, steam: 0xd8d0c8 }[w.particles] || 0xffffff;
    const size = { snow: 0.22, steam: 0.9, sand: 0.12, embers: 0.2, fireflies: 0.3, pixels: 0.18, feathers: 0.25, stars: 0.18, sparkle: 0.2 }[w.particles] || 0.2;
    const m = new THREE.PointsMaterial({ color: col, size, map: glowTexture(), transparent: true, depthWrite: false, blending: w.particles === 'steam' || w.particles === 'snow' || w.particles === 'feathers' ? THREE.NormalBlending : THREE.AdditiveBlending, opacity: w.particles === 'steam' ? 0.25 : 0.9 });
    this.amb = new THREE.Points(g, m); this.amb.frustumCulled = false; this.scene.add(this.amb);
    this.ambVel = { snow: [0, -2, 0], embers: [0, 2.5, 0], sand: [-6, 0, 2], steam: [0, 1.2, 0], fireflies: [0, 0.3, 0], feathers: [0.5, -0.8, 0], pixels: [0, 1, 0] }[w.particles] || [0, 0, 0];
  }

  // traits de vitesse, visibles dans les passages intenses
  _speedLines(w) {
    const n = Math.round(70 * Math.max(0.5, this.q.particles));
    const pos = new Float32Array(n * 6);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.lines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    this.lines.frustumCulled = false; this.scene.add(this.lines);
    this.lineR = mulberry32(3); this.lineInit = false;
  }
  _updateLines(ball, dt) {
    const a = this.lines.geometry.attributes.position.array, R = this.lineR, n = a.length / 6;
    const cz = -ball.z + 8, k = Math.max(0, Math.min(1, (this.mood - 1.6) / 1.2));
    this.lines.material.opacity += (k * 0.55 - this.lines.material.opacity) * Math.min(1, dt * 3);
    if (this.lines.material.opacity < 0.01 && this.lineInit) return;
    for (let i = 0; i < n; i++) {
      const o = i * 6;
      if (!this.lineInit || a[o + 2] > cz + 2) {
        const ang = R() * Math.PI * 2, rad = 3.2 + R() * 7;
        const x = ball.x + Math.cos(ang) * rad, y = ball.y + 1.5 + Math.sin(ang) * rad * 0.8, z = cz - 10 - R() * 60, len = 2.5 + R() * 4;
        a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = x; a[o + 4] = y; a[o + 5] = z - len;
      }
    }
    this.lineInit = true;
    this.lines.geometry.attributes.position.needsUpdate = true;
  }

  _finish(L, w) {
    const r = Math.floor(L.finishRow), y = L.hgt[r], z = -(r + 0.5);
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: w.accent, emissiveIntensity: 0.6 });
    const g = new THREE.Group();
    for (const s of [-1, 1]) { const p = new THREE.Mesh(GEO.cyl, mat); p.position.set(L.off[r] + s * (HALF + 0.9), y, z); g.add(p); }
    const top = new THREE.Mesh(GEO.box, new THREE.MeshBasicMaterial({ map: finishTexture(), toneMapped: false })); top.scale.set(W + 2.6, 0.6, 0.2); top.position.set(L.off[r], y + 3.2, z); g.add(top);
    this.scene.add(g);
  }

  // ------------------------------------------------------------------ mise à jour par image
  update(t, ball, dt, camZ) {
    const L = this.L, w = this.w, zb = ball.z, rb = Math.floor(zb);
    // humeur musicale : intensité de la section en cours, pulsation au temps
    const sec = this.sectionAt(rb);
    const target = sec ? sec.energy : 1;
    this.mood += (target - this.mood) * Math.min(1, dt * 1.5);
    const beatPhase = ((t * L.bpm / 60) % 1 + 1) % 1;
    const pulse = Math.exp(-beatPhase * 7) * (this.mood >= 0.8 ? 1 : 0.3);
    this.pulse = pulse;
    this.floorMat.emissiveIntensity = (w.night ? 0.05 : 0.0) + pulse * (w.night ? 0.06 + this.mood * 0.06 : 0.03);
    this.jumpMat.emissiveIntensity = 0.6 + pulse;
    this.sky.material.uniforms.mood.value = this.mood / 3 + pulse * 0.3;
    this.sky.material.uniforms.time.value = t;
    this.sky.position.set(ball.x, 0, -zb);
    this.sunDisc.position.set(ball.x - 60, 70, -zb - 260);
    if (this.lavaTex) this.lavaTex.offset.set(t * 0.03, t * 0.05);
    if (this.belowTex) this.belowTex.offset.y = (w.below === 'lava' ? t * 0.02 : 0);
    if (this.below) this.below.position.set(ball.x, this.below.position.y, -zb - 150);

    // lumière / ombres qui suivent la balle
    this.sun.position.set(ball.x + 4, ball.y + 12, -zb + 3); this.sun.target.position.set(ball.x, ball.y, -zb - 4);
    this.ballLight.position.set(ball.x, ball.y + 1.2, -zb);
    this.ballLight.intensity = w.night ? 4 + pulse * 3 : 0;

    this.zb = zb;
    this._layoutTiles(zb, false);
    this._updateDyn(t, rb);
    this._updateObstacles(t, rb);
    this._updateItems(t, rb, ball);
    for (const s of this.decorSets) this._layoutDecor(s, camZ, false);
    this._updateAmbient(dt, ball);
    this._updateLines(ball, dt);
    for (const [m, base] of this.decorMats) m.emissiveIntensity = base * (1 + pulse * 0.9) + pulse * 0.08 * this.mood;
  }

  sectionAt(r) { const S = this.L.sections; if (!S) return null; let s = S[0]; for (const x of S) if (r >= x.row) s = x; return s; }

  _updateDyn(t, rb) {
    const L = this.L, m = this.dynMesh, dyn = this.dyn;
    while (this.dynLo < dyn.length && dyn[this.dynLo].r < rb - BEHIND) this.dynLo++;
    let any = false;
    for (let i = this.dynLo; i < dyn.length; i++) {
      const e = dyn[i]; if (e.r > rb + AHEAD) break;
      const tr = L.rowTime(e.r);
      let y = e.y, s = 1, rx = 0, rz = 0, col = null;
      if (e.tp === T.CRUMBLE) {
        const tf = tr - CRUMBLE_LEAD, tw = tr - CRUMBLE_WARN;
        if (t > tw && t < tf) { const k = (t - tw) / (tf - tw); rx = Math.sin(t * 60 + e.c) * 0.04 * k; rz = Math.cos(t * 55 + e.r) * 0.04 * k; }
        if (t >= tf) { const d = t - tf; y -= 9 * d * d + d; rx = d * 1.5; rz = d * (e.c % 2 ? 1 : -1); if (d > 1.4) s = 0; }
      } else if (e.tp === T.RISE) {
        const ts = tr - RISE_LEAD;
        const u = Math.min(1, Math.max(0, (t - ts) / RISE_DUR)), k = u * u * (3 - 2 * u);
        y = e.y - 5 * (1 - k); if (t < ts - 0.5) s = 0;
      } else if (e.tp === T.BOOM || e.tp === T.BOOM_AFTER) {
        const tb = e.tp === T.BOOM ? tr - BOOM_LEAD : tr + 0.12;
        const tw = tb - BOOM_WARN;
        if (t > tw && t < tb) { const f = 0.5 + 0.5 * Math.sin((t - tw) * (8 + 18 * (t - tw) / BOOM_WARN)); col = tmpC.set(this.w.tile).lerp(new THREE.Color(0xff3a2a), f * 0.85); }
        if (t >= tb) { s = 0; if (!e.boomed && this.fx) { e.boomed = true; this.fx.burst(e.x, e.y + 0.1, -(e.r + 0.5), 0xff7a2a, 22, 5); this.fx.shards(e.x, e.y, -(e.r + 0.5), 0xff5a2a, 8); } }
        else e.boomed = false;
      }
      const A = this.assemble(e.r, e.c, this.zb);
      tmpE.set(rx + A.rx, 0, rz + A.rz); tmpQ.setFromEuler(tmpE);
      const ss = s * A.s;
      tmpM.compose(tmpP.set(e.x + A.dx, y + A.dy, -(e.r + 0.5)), tmpQ, tmpS.set(ss, ss, ss)); m.setMatrixAt(e.i, tmpM);
      if (e.tp === T.BOOM || e.tp === T.BOOM_AFTER) m.setColorAt(e.i, col || tmpC.set(this.w.tile));
      any = true;
    }
    if (any) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }

  _updateObstacles(t, rb) {
    const L = this.L, list = this.obsSorted;
    // retirer ceux qui sont sortis de la fenêtre
    for (const [o, v] of this.active) {
      if (o.r + (o.len || 1) < rb - 1 || o.r > rb + AHEAD || this.destroyed && this.destroyed.has(o)) {
        this.obsF.release(v); this.active.delete(o);
      }
    }
    while (this.obsLo < list.length && list[this.obsLo].r + (list[this.obsLo].len || 1) < rb - 1) this.obsLo++;
    for (let i = this.obsLo; i < list.length; i++) {
      const o = list[i]; if (o.r > rb + AHEAD) break;
      if (this.destroyed && this.destroyed.has(o)) continue;
      let v = this.active.get(o);
      if (!v) { v = this.obsF.acquire(o.k); if (!v.group.parent) this.obsRoot.add(v.group); this.active.set(o, v); }
      this.obsF.update(v, o, t, L);
      const u = clamp01((FAR - 6 - (o.r - this.zb)) / 12);
      if (u <= 0) v.group.visible = false;
      else if (u < 1) { v.group.position.y += (1 - easeBack(u)) * 9; v.group.visible = v.group.visible !== false; }
      else if (o.k !== 'popper') v.group.visible = true;
    }
  }

  _updateItems(t, rb, ball) {
    const L = this.L, m = this.diaMesh, list = this.diaList;
    while (this.diaLo < list.length && list[this.diaLo].r < rb - 4) this.diaLo++;
    const spin = t * 2.5;
    for (let i = this.diaLo; i < list.length; i++) {
      const d = list[i]; if (d.r > rb + AHEAD) break;
      const got = this.collected.has(d.id);
      let px = d.x, py = L.floorY(d.z) + d.y + Math.sin(t * 3 + d.r) * 0.06, pz = -d.z;
      if (d.pull != null && !got) { const k = d.pull; px += (ball.x - px) * k; py += (ball.y + 0.3 - py) * k; pz += (-ball.z - pz) * k; }
      tmpE.set(0, spin + d.r, 0); tmpQ.setFromEuler(tmpE);
      const ua = clamp01((FAR - 2 - (d.r - this.zb)) / 6);
      tmpM.compose(tmpP.set(px, py, pz), tmpQ, tmpS.setScalar(got ? 0 : (1 + this.pulse * 0.25) * easeOut(ua)));
      m.setMatrixAt(d.i, tmpM);
    }
    m.instanceMatrix.needsUpdate = true;
    for (const g of this.special) {
      const { it, m: mesh } = g.userData;
      g.visible = !this.collected.has(it.id) && it.r - rb < FAR - 3 && it.r > rb - 4;
      if (!g.visible) continue;
      mesh.rotation.y = t * 2; g.position.y = L.floorY(it.z) + it.y + Math.sin(t * 2.5) * 0.08;
    }
  }

  _updateAmbient(dt, ball) {
    const p = this.amb.geometry.attributes.position, a = p.array, v = this.ambVel, n = p.count;
    const cx = ball.x, cy = ball.y, cz = -ball.z;
    for (let i = 0; i < n; i++) {
      let x = a[i * 3] + v[0] * dt, y = a[i * 3 + 1] + v[1] * dt, z = a[i * 3 + 2] + v[2] * dt;
      if (z > cz + 8) z -= 75; if (z < cz - 70) z += 75;
      if (x > cx + 22) x -= 44; if (x < cx - 22) x += 44;
      if (y > cy + 14) y -= 22; if (y < cy - 8) y += 22;
      a[i * 3] = x; a[i * 3 + 1] = y; a[i * 3 + 2] = z;
    }
    p.needsUpdate = true;
  }

  markCollected(it) { this.collected.add(it.id); }
  // transformation d'apparition / d'effondrement d'une dalle de la rangée r, colonne c
  assemble(r, c, zb) {
    const out = this._A || (this._A = { dx: 0, dy: 0, rx: 0, rz: 0, s: 1 });
    out.dx = out.dy = out.rx = out.rz = 0; out.s = 1;
    const sec = this.secIdx(r), an = this.secAnim && this.secAnim[sec];
    if (!an) return out;
    const d = r - zb;
    if (d > NEAR - 1) {
      let u = clamp01((FAR - d) / (FAR - NEAR) - (an.style === 'wave' || an.style === 'side' ? Math.abs(c - 3) * 0.07 : 0));
      if (u <= 0) { out.s = 0; return out; }
      const k = 1 - u;
      switch (an.style) {
        case 'rise': { const e = easeOut(u); out.dy = -(1 - e) * 7; out.rx = (1 - e) * 0.9; out.s = 0.35 + 0.65 * e; break; }
        case 'wave': { const e = easeBack(u); out.dy = -(1 - e) * 5; out.s = Math.min(1, 0.2 + u); break; }
        case 'drop': { const e = easeBack(u); out.dy = (1 - e) * 11; out.rz = k * (c - 3) * 0.3; out.s = 0.5 + 0.5 * u; break; }
        case 'side': { const e = easeOut(u); out.dx = (c < 3 ? -1 : c > 3 ? 1 : (r % 2 ? 1 : -1)) * (1 - e) * 10; out.dy = (1 - e) * 1.5; out.rz = (c < 3 ? 1 : -1) * k * 1.2; break; }
        case 'flip': { const e = easeOut(u); out.rx = (1 - e) * Math.PI; out.dy = -(1 - e) * 2.5; out.s = e; break; }
      }
      return out;
    }
    if (an.fall && d < -2.5) {
      const f = -d - 2.5;
      if (f > 12) { out.s = 0; return out; }
      out.dy = -(f * f * 0.35 + f * 0.4) * (1 + ((r * 7 + c * 3) % 5) * 0.12); out.rx = f * 0.12 * ((c % 2) ? 1 : -1); out.rz = f * 0.08 * (c - 3);
    }
    return out;
  }
  secIdx(r) {
    const S = this.L.sections; if (!S) return -1;
    if (this._sr == null || r < S[this._sr].row || (this._sr + 1 < S.length && r >= S[this._sr + 1].row)) {
      let i = 0; while (i + 1 < S.length && r >= S[i + 1].row) i++; this._sr = i;
    }
    return this._sr;
  }
  _layoutTiles(zb, all) {
    const rb = Math.floor(zb);
    for (const set of this.tileSets) {
      const { m, list } = set;
      let lo = Infinity, hi = -1;
      let i0 = 0, i1 = list.length;
      if (!all) {
        while (set.lo < list.length && list[set.lo].r < rb - 15) set.lo++;
        i0 = set.lo;
      } else set.lo = 0;
      for (let i = i0; i < i1; i++) {
        const e = list[i];
        if (!all && e.r > rb + FAR + 2) break;
        const A = this.assemble(e.r, e.c, zb);
        tmpE.set(e.ang + A.rx, 0, A.rz); tmpQ.setFromEuler(tmpE);
        tmpM.compose(tmpP.set(e.x + A.dx, e.y + A.dy, -(e.r + 0.5)), tmpQ, tmpS.set(A.s, A.s * e.sy, A.s));
        m.setMatrixAt(i, tmpM);
        if (i < lo) lo = i; if (i > hi) hi = i;
      }
      if (hi >= lo) {
        if (m.instanceMatrix.addUpdateRange && !all) { m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(lo * 16, (hi - lo + 1) * 16); }
        m.instanceMatrix.needsUpdate = true;
      }
    }
  }
  relayout(zb) { this.zb = zb; this._sr = null; for (const s of this.tileSets) s.lo = 0; this._layoutTiles(zb, true); }

  resetCollected(keep) { this.collected = new Set(keep); for (const d of this.diaList) d.pull = null; this.dynLo = 0; this.obsLo = 0; this.diaLo = 0; for (const e of this.dyn) e.boomed = false; }

  dispose() {
    this.scene.traverse((o) => { if (o.isInstancedMesh) o.dispose(); });
  }
}
