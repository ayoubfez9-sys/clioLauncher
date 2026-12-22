// Vue 3D d'un niveau : ciel, lumières, piste instanciée, dalles dynamiques, obstacles (pool),
// objets à collecter, décor par monde, particules d'ambiance, synchronisation au rythme.
import * as THREE from 'three';
import { W, HALF, T, CRUMBLE_LEAD, CRUMBLE_WARN, RISE_LEAD, RISE_DUR, BOOM_LEAD, BOOM_WARN } from '../core/constants.js';
import { OBSTACLES } from '../core/level.js';
import { GEO, initGeometries, glowTexture, finishTexture } from './assets.js';
import { ObstacleFactory } from './obstacles.js';
import { mulberry32 } from '../core/rng.js';
import { levelPalettes, PAL_OF_KIND } from '../core/worlds.js';
import { Palette, tileMaterial, tileGeometry } from './shading.js';
import { Decor } from './decor.js';

const AHEAD = 95, BEHIND = 12;
// La piste se construit devant la balle : invisible au-delà de FAR rangées, en place à NEAR rangées.
const FAR = 47, SPAN = 8, BACK = 15; // rangées visibles, durée d'assemblage, rangées gardées derrière
const TILE_GEO = tileGeometry();
const STYLES = ['rise', 'drop', 'side', 'flip', 'wave', 'drop', 'rise'];
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeOut = (u) => 1 - Math.pow(1 - u, 3);
const easeBack = (u) => { const c = 1.6; const x = u - 1; return 1 + (c + 1) * x * x * x + c * x * x; };
const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3(), tmpP = new THREE.Vector3(), tmpE = new THREE.Euler(), tmpC = new THREE.Color();

const SHARED = new Set();
export class WorldView {
  constructor(quality) { this.q = quality; initGeometries(); for (const k in GEO) SHARED.add(GEO[k]); }

  build(L, world, fx) {
    this.L = L; this.w = world; this.fx = fx;
    const scene = this.scene = new THREE.Scene();
    const q = this.q, pal = this.pal = new Palette(levelPalettes(L.meta));
    pal.u.uNight.value = world.night ? 1 : 0;
    scene.fog = new THREE.Fog(world.fog, world.fogNear, world.fogFar * (q.level === 0 ? 0.8 : 1));
    this._sky(world);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1.75); scene.add(this.hemi);
    const sun = this.sun = new THREE.DirectionalLight(0xffffff, 2.0);
    if (q.shadows) {
      sun.castShadow = true; sun.shadow.mapSize.set(q.shadows, q.shadows);
      const c = sun.shadow.camera; c.left = -9; c.right = 9; c.top = 17; c.bottom = -7; c.near = 1; c.far = 40;
      sun.shadow.bias = -0.002; sun.shadow.normalBias = 0.03; sun.shadow.intensity = 0.62;
    }
    scene.add(sun); scene.add(sun.target);
    this._track(L, world);
    this.obsF = new ObstacleFactory(world, pal);
    this.obsSorted = L.obs.slice().sort((a, b) => a.r - b.r);
    this.active = new Map(); this.obsLo = 0;
    this.obsRoot = new THREE.Group(); scene.add(this.obsRoot);
    this._items(L, world);
    this.decor = new Decor(L, world, pal, q, scene); this.decor.addGates(this.obsF.mat);
    this._ambient(world);
    this._finish(L, world);
    this._speedLines(world);
    this._applyLight(true);
    this.collected = new Set();
    this.mood = 0;
    this.relayout(0.5);
    return scene;
  }

  _applyLight() {
    const c = this.pal.cur;
    this.hemi.color.copy(c.amb); this.hemi.groundColor.copy(c.side).lerp(c.hor, 0.35);
    this.sun.color.copy(c.sun); this.scene.fog.color.copy(c.hor);
  }
  // ------------------------------------------------------------------ ciel
  _sky(w) {
    const c = this.pal.cur;
    const m = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: c.top }, hor: { value: c.hor }, low: { value: c.side }, acc: { value: c.acc }, stars: { value: w.night ? 1 : 0 }, mood: { value: 0 }, time: { value: 0 } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: `uniform vec3 top; uniform vec3 hor; uniform vec3 low; uniform vec3 acc; uniform float stars; uniform float mood; uniform float time; varying vec3 vP;
        float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164)))*43758.5453); }
        void main(){ float y = vP.y; vec3 c = y > 0.0 ? mix(hor, top, smoothstep(0.02, 0.42, y)) : mix(hor, mix(hor, low, 0.72), smoothstep(0.0, 0.5, -y));
          float d = length(vec2(vP.x*0.8, y - 0.12)); if (vP.z < 0.0) c += acc * exp(-d*d*16.0) * (0.10 + 0.14*mood);
          if (stars > 0.5 && y > 0.0) { vec3 q = floor(vP*170.0); float s = step(0.9965, h(q)); c += vec3(s) * (0.5 + 0.5*sin(time*2.5 + h(q.zxy)*50.0)) * smoothstep(0.03, 0.25, y); }
          c += (h(vP*917.0) - 0.5) / 255.0; gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 24), m); this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.scene.add(this.sky);
  }

  // ------------------------------------------------------------------ piste : une seule passe de dessin, uniquement les rangées visibles
  _track(L, w) {
    const R = mulberry32(L.meta.seed + 7);
    this.secAnim = (L.sections || []).map((s) => ({
      style: s.kind === 'outro' ? 'rise' : STYLES[Math.floor(R() * STYLES.length)],
      fall: s.kind === 'rush' || s.kind === 'finale' || (s.kind === 'mix' && R() < 0.5),
    }));
    const cap = (FAR + BACK + 4) * W, geo = TILE_GEO.clone();
    this.aT = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); this.aT.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aT', this.aT);
    this.tiles = new THREE.InstancedMesh(geo, tileMaterial(this.pal), cap);
    this.tiles.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.tiles.frustumCulled = false; this.tiles.receiveShadow = true; this.tiles.count = 0;
    this.scene.add(this.tiles); this.boomed = new Set();
  }
  _layoutTiles(zb, t) {
    const L = this.L, rb = Math.floor(zb), m = this.tiles, a = this.aT.array, cap = m.instanceMatrix.count; let n = 0;
    const KIND = { [T.GLASS]: 1, [T.LAVA]: 2, [T.JUMP]: 3, [T.FINISH]: 4, [T.CRUMBLE]: 5, [T.BOOM]: 6, [T.BOOM_AFTER]: 6, [T.RISE]: 7 };
    for (let r = Math.max(0, rb - BACK); r <= Math.min(L.rows - 1, rb + FAR); r++) {
      const cells = L.cells[r], tr = L.rowTime(r), ang = Math.atan((L.floorY(r + 1) - L.floorY(r)));
      for (let c = 0; c < W; c++) {
        const tp = cells[c]; if (tp === T.EMPTY || n >= cap) continue;
        const A = this.assemble(r, c, zb); if (A.s <= 0) continue;
        let y = L.hgt[r] + A.dy, rx = ang + A.rx, rz = A.rz, s = A.s, warn = 0; const x = L.colX(r, c);
        if (tp === T.CRUMBLE) {
          const tf = tr - CRUMBLE_LEAD, tw = tr - CRUMBLE_WARN;
          if (t > tw && t < tf) { const k = (t - tw) / (tf - tw); warn = k; rx += Math.sin(t * 60 + c) * 0.05 * k; rz += Math.cos(t * 55 + r) * 0.05 * k; }
          else if (t >= tf) { const d = t - tf; if (d > 1.1) continue; y -= 9 * d * d + d; rx += d * 1.5; rz += d * (c % 2 ? 1 : -1); warn = 1; }
        } else if (tp === T.RISE) {
          const ts = tr - RISE_LEAD, u = clamp01((t - ts) / RISE_DUR), k = u * u * (3 - 2 * u); y -= 5 * (1 - k); if (t < ts) s *= 0.8;
        } else if (tp === T.BOOM || tp === T.BOOM_AFTER) {
          const tb = tp === T.BOOM ? tr - BOOM_LEAD : tr + 0.12, tw = tb - BOOM_WARN, id = r * W + c;
          if (t >= tb) { if (!this.boomed.has(id) && this.fx && t - tb < 0.5) { this.boomed.add(id); this.fx.burst(x, y + 0.1, -(r + 0.5), 0xff8a2a, 20, 5); this.fx.shards(x, y, -(r + 0.5), this.pal.cur.tile, 7); } continue; }
          if (t > tw) warn = (0.5 + 0.5 * Math.sin((t - tw) * (8 + 18 * (t - tw) / BOOM_WARN))) * 0.9;
        }
        tmpE.set(rx, 0, rz); tmpQ.setFromEuler(tmpE); tmpM.compose(tmpP.set(x + A.dx, y, -(r + 0.5)), tmpQ, tmpS.setScalar(s)); m.setMatrixAt(n, tmpM);
        a[n * 4] = (r + c) % 2; a[n * 4 + 1] = KIND[tp] || 0; a[n * 4 + 2] = warn; a[n * 4 + 3] = ((r * 73 + c * 151) % 97) / 97; n++;
      }
    }
    m.count = n;
    for (const [at, k] of [[m.instanceMatrix, 16], [this.aT, 4]]) { at.clearUpdateRanges(); at.addUpdateRange(0, n * k); at.needsUpdate = true; }
  }

  // ------------------------------------------------------------------ objets
  _items(L, w) {
    const dia = L.items.filter((i) => i.k === 'diamond');
    this.diaList = dia; this.diaLo = 0;
    const dMat = new THREE.MeshStandardMaterial({ color: 0x9ff4ff, emissive: 0x2ad0ff, emissiveIntensity: 0.55, metalness: 0.2, roughness: 0.2, flatShading: true });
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
    const r = Math.floor(L.finishRow), g = new THREE.Mesh(this.decor.gateGeo, this.obsF.mat); g.position.set(L.off[r], L.hgt[r], -(r + 0.5)); this.scene.add(g);
    const top = new THREE.Mesh(GEO.box, new THREE.MeshBasicMaterial({ map: finishTexture() })); top.scale.set(W + 3.6, 1, 0.3); top.position.set(L.off[r], L.hgt[r] + 4.7, -(r + 0.5)); this.scene.add(top);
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
    const pal = this.pal, u = pal.u;
    pal.set(sec ? PAL_OF_KIND[sec.kind] : 0, ball); pal.update(dt); this._applyLight();
    u.uBall.value.set(ball.x, ball.y, -zb); u.uBeat.value = beatPhase; u.uPulse.value = pulse; u.uMood.value = Math.min(1, this.mood / 2.2); u.uTime.value = t;
    this.sky.material.uniforms.mood.value = this.mood / 3 + pulse * 0.4; this.sky.material.uniforms.time.value = t;
    this.sky.position.set(ball.x, L.floorY(zb), -zb);
    this.sun.position.set(ball.x + 4.5, ball.y + 13, -zb - 1); this.sun.target.position.set(ball.x, ball.y, -zb - 6);

    this.zb = zb;
    this._layoutTiles(zb, t);
    this.obsF.tick();
    this._updateObstacles(t, rb);
    this._updateItems(t, rb, ball);
    this.decor.update(t, ball, dt, pulse, t * L.bpm / 60);
    this._updateAmbient(dt, ball);
    this._updateLines(ball, dt);
  }

  sectionAt(r) { const S = this.L.sections; if (!S) return null; let s = S[0]; for (const x of S) if (r >= x.row) s = x; return s; }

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
      const u = clamp01((FAR - 5 - (o.r - this.zb)) / 9);
      if (u <= 0) v.group.visible = false;
      else if (u < 1) v.group.position.y += (1 - easeBack(u)) * 9;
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
    if (d > FAR - SPAN - 5) {
      const lag = an.style === 'wave' || an.style === 'side' ? Math.abs(c - 3) * 0.9 : ((r * 5 + c * 3) % 7) * 0.5;
      const u = clamp01((FAR - lag - d) / SPAN);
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
  relayout(zb) { this.zb = zb; this._sr = null; const s = this.sectionAt(Math.floor(zb)); this.pal.set(s ? PAL_OF_KIND[s.kind] : 0, null, true); this._applyLight(); }

  resetCollected(keep) { this.collected = new Set(keep); for (const d of this.diaList) d.pull = null; this.obsLo = 0; this.diaLo = 0; this.boomed.clear(); }

  dispose() {
    this.scene.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.geometry && !SHARED.has(o.geometry)) o.geometry.dispose(); if (o.material && o.material.dispose && !o.isSprite) o.material.dispose(); });
  }
}
