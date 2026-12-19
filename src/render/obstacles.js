// Visuels des obstacles : un constructeur par type, regroupés en pools réutilisables.
// Les positions animées sont lues dans la logique (OBSTACLES) : une seule source de vérité.
import * as THREE from 'three';
import { OBSTACLES } from '../core/level.js';
import { GEO, canvasTex, glowTexture } from './assets.js';

const stripeTex = () => canvasTex('stripes', 128, 32, (g, w, h) => {
  g.fillStyle = '#ffd23a'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1b24';
  for (let x = -h; x < w + h; x += 24) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 12, 0); g.lineTo(x + 12 - h, h); g.lineTo(x - h, h); g.fill(); }
}, { repeat: [3, 1] });

export class ObstacleFactory {
  constructor(world) {
    this.w = world;
    const c = (n) => new THREE.Color(n);
    const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.1, ...o });
    this.mat = {
      main: std({ color: c(world.obstacle), emissive: c(world.obstacle2), emissiveIntensity: world.night ? 0.35 : 0.08 }),
      alt: std({ color: c(world.obstacle2), emissive: c(world.obstacle2), emissiveIntensity: world.night ? 0.6 : 0.2 }),
      glow: new THREE.MeshBasicMaterial({ color: c(world.accent), toneMapped: false }),
      glow2: new THREE.MeshBasicMaterial({ color: c(world.accent2), toneMapped: false }),
      metal: std({ color: 0xc9ced8, metalness: 0.85, roughness: 0.25 }),
      dark: std({ color: 0x2a2a34, metalness: 0.6, roughness: 0.4 }),
      wood: std({ color: 0x8a5a33, roughness: 0.8 }),
      leaf: std({ color: 0x4f9a3a, roughness: 0.7 }),
      red: std({ color: 0xe2483d, emissive: 0x501010, roughness: 0.5 }),
      cactus: std({ color: 0x4f8f3a, roughness: 0.7 }),
      ice: std({ color: 0xbfeaff, emissive: 0x3a7bd5, emissiveIntensity: 0.25, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.88 }),
      rock: std({ color: 0x2e2420, emissive: 0xff4a10, emissiveIntensity: 0.25, roughness: 0.9, flatShading: true }),
      stripes: std({ map: stripeTex(), roughness: 0.5 }),
      bumper: std({ color: 0xff7ab8, emissive: 0xff2f8a, emissiveIntensity: 0.4, roughness: 0.3 }),
      fake: std({ color: c(world.obstacle), emissive: c(world.accent2), emissiveIntensity: 0.15, transparent: true, opacity: 0.9 }),
      beam: new THREE.MeshBasicMaterial({ color: c(world.accent2 === 0x2bff9e ? 0xff3b6b : world.accent), toneMapped: false, transparent: true, opacity: 1 }),
      portalA: new THREE.MeshBasicMaterial({ color: 0x4ae0ff, toneMapped: false }),
      portalB: new THREE.MeshBasicMaterial({ color: 0xff6bd5, toneMapped: false }),
      disc: new THREE.MeshBasicMaterial({ map: glowTexture(), color: 0x9a7bff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
      plat: std({ color: c(world.tile), emissive: c(world.accent), emissiveIntensity: 0.25, roughness: 0.4 }),
    };
    this.pools = new Map();
  }

  acquire(k) {
    const p = this.pools.get(k);
    if (p && p.length) { const v = p.pop(); v.group.visible = true; return v; }
    return this.make(k);
  }
  release(v) { v.group.visible = false; if (!this.pools.has(v.k)) this.pools.set(v.k, []); this.pools.get(v.k).push(v); }

  mesh(geo, mat, shadow = true) { const m = new THREE.Mesh(geo, mat); m.castShadow = shadow; m.receiveShadow = false; return m; }

  make(k) {
    const w = this.w, M = this.mat, g = new THREE.Group();
    const v = { k, group: g, parts: {} };
    switch (k) {
      case 'block': {
        let m;
        if (w.decor === 'forest') { m = this.mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.84, 12).rotateZ(Math.PI / 2).translate(0, 0.4, 0), M.wood); }
        else if (w.decor === 'ice') { m = this.mesh(GEO.crystal, M.ice); m.scale.set(1.2, 0.5, 1.2); m.position.y = 0.45; }
        else if (w.decor === 'volcano' || w.decor === 'desert') { m = this.mesh(GEO.lowSphere, w.decor === 'volcano' ? M.rock : M.main); m.scale.set(0.46, 0.44, 0.46); m.position.y = 0.42; }
        else { m = this.mesh(GEO.block, M.main); const e = this.mesh(GEO.box, M.glow, false); e.scale.set(0.86, 0.05, 0.86); e.position.y = 0.82; g.add(e); }
        g.add(m); break;
      }
      case 'wall': case 'fakewall': {
        const m = this.mesh(GEO.rbox, k === 'fakewall' ? M.fake : M.main); m.position.y = 1.2; g.add(m); v.parts.m = m;
        const top = this.mesh(GEO.box, M.glow, false); top.position.y = 2.42; g.add(top); v.parts.top = top;
        break;
      }
      case 'pillar': {
        if (w.decor === 'desert') {
          const t = this.mesh(new THREE.CylinderGeometry(0.28, 0.32, 2.4, 10).translate(0, 1.2, 0), M.cactus); g.add(t);
          for (const s of [-1, 1]) { const a = this.mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.7, 8), M.cactus, false); a.position.set(s * 0.38, 1.2 + s * 0.2, 0); g.add(a); const b = this.mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.35, 8).rotateZ(Math.PI / 2), M.cactus, false); b.position.set(s * 0.24, 0.9 + s * 0.2, 0); g.add(b); }
        } else if (w.decor === 'forest') {
          g.add(this.mesh(new THREE.CylinderGeometry(0.24, 0.34, 2.2, 8).translate(0, 1.1, 0), M.wood));
          const cap = this.mesh(new THREE.SphereGeometry(0.75, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.red); cap.position.y = 2.1; g.add(cap);
        } else if (w.decor === 'ice') {
          const m = this.mesh(GEO.crystal, M.ice); m.scale.set(0.7, 1, 0.7); m.position.y = 0.9; g.add(m);
        } else {
          g.add(this.mesh(GEO.cyl, M.main));
          const r = this.mesh(new THREE.TorusGeometry(0.37, 0.04, 6, 20).rotateX(Math.PI / 2), M.glow, false); r.position.y = 1.0; g.add(r);
          const r2 = r.clone(); r2.position.y = 2.2; g.add(r2);
        }
        break;
      }
      case 'spikes': g.add(this.mesh(GEO.spikes, w.decor === 'ice' ? M.ice : M.metal)); break;
      case 'barrier': { const m = this.mesh(GEO.rbox, M.stripes); m.position.y = 0.3; g.add(m); v.parts.m = m; break; }
      case 'hammer': {
        const arm = new THREE.Group(); arm.position.y = 3.45; g.add(arm); v.parts.arm = arm;
        const shaft = this.mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 8).translate(0, -1.3, 0), M.dark); arm.add(shaft);
        const head = this.mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.62, 16).rotateX(Math.PI / 2).translate(0, -2.9, 0), w.decor === 'gears' ? M.main : M.alt); arm.add(head);
        const hub = this.mesh(new THREE.SphereGeometry(0.16, 12, 8), M.metal, false); hub.position.y = 3.45; g.add(hub);
        const bar = this.mesh(GEO.box, M.dark, false); bar.scale.set(5.6, 0.14, 0.14); bar.position.y = 3.55; g.add(bar);
        break;
      }
      case 'slider': { const m = this.mesh(GEO.rbox, M.alt); m.scale.set(0.88, 0.8, 0.84); m.position.y = 0.4; g.add(m); const e = this.mesh(GEO.box, M.glow, false); e.scale.set(0.9, 0.06, 0.86); e.position.y = 0.82; g.add(e); v.parts.m = m; break; }
      case 'door': case 'sweeper': {
        const a = this.mesh(GEO.rbox, k === 'door' ? M.main : M.stripes), b = this.mesh(GEO.rbox, M.main);
        g.add(a); g.add(b); v.parts.a = a; v.parts.b = b;
        const ea = this.mesh(GEO.box, M.glow, false), eb = this.mesh(GEO.box, M.glow, false); g.add(ea); g.add(eb); v.parts.ea = ea; v.parts.eb = eb;
        break;
      }
      case 'spinner': {
        const rot = new THREE.Group(); g.add(rot); v.parts.rot = rot;
        if (w.decor === 'gears') { const ge = this.mesh(GEO.gear, M.main); ge.scale.set(0.4, 1, 0.4); ge.position.y = 0.3; rot.add(ge); }
        const bar = this.mesh(GEO.rbox, M.alt); bar.scale.set(2.5, 0.32, 0.32); bar.position.y = 0.28; rot.add(bar);
        const hub = this.mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.7, 12).translate(0, 0.35, 0), M.metal); g.add(hub);
        break;
      }
      case 'popper': {
        let m;
        if (w.decor === 'forest') { m = new THREE.Group(); m.add(this.mesh(new THREE.CylinderGeometry(0.15, 0.2, 0.55, 8).translate(0, 0.27, 0), M.wood)); const cap = this.mesh(new THREE.SphereGeometry(0.42, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.red); cap.position.y = 0.5; m.add(cap); }
        else { m = this.mesh(GEO.block, w.decor === 'volcano' ? M.rock : M.alt); }
        g.add(m); v.parts.m = m; break;
      }
      case 'laser': {
        const e1 = this.mesh(GEO.rbox, M.dark), e2 = this.mesh(GEO.rbox, M.dark); e1.scale.set(0.3, 0.7, 0.3); e2.scale.set(0.3, 0.7, 0.3); e1.position.y = e2.position.y = 0.35; g.add(e1); g.add(e2);
        const l1 = this.mesh(GEO.box, M.beam, false), l2 = this.mesh(GEO.box, M.beam, false); l1.scale.set(0.32, 0.08, 0.32); l2.scale.set(0.32, 0.08, 0.32); l1.position.y = l2.position.y = 0.72; g.add(l1); g.add(l2);
        const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 8).rotateZ(Math.PI / 2), M.beam.clone()); beam.position.y = 0.32; g.add(beam);
        const glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.5), new THREE.MeshBasicMaterial({ map: glowTexture(), color: M.beam.color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); glow.position.y = 0.32; g.add(glow);
        v.parts = { e1, e2, l1, l2, beam, glow }; break;
      }
      case 'orbiter': {
        const p = this.mesh(GEO.sphere, M.alt); p.scale.setScalar(0.36); g.add(p); v.parts.p = p;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.035, 6, 30), M.glow2); ring.rotation.x = Math.PI / 2.4; p.add(ring);
        const core = new THREE.Mesh(GEO.sphere, M.glow); core.scale.setScalar(0.14); core.position.y = 0.4; g.add(core); v.parts.core = core;
        const orbit = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 4, 64).rotateX(Math.PI / 2), M.glow2); orbit.position.y = 0.4; g.add(orbit); v.parts.orbit = orbit;
        break;
      }
      case 'bumper': { const m = this.mesh(GEO.rbox, M.bumper); m.scale.set(0.68, 0.7, 0.8); m.position.y = 0.35; g.add(m); v.parts.m = m; break; }
      case 'portal': {
        const a = new THREE.Mesh(GEO.torus, M.portalA), b = new THREE.Mesh(GEO.torus, M.portalB);
        const da = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24), M.disc), db = da.clone();
        a.position.y = b.position.y = da.position.y = db.position.y = 0.6;
        g.add(a); g.add(b); g.add(da); g.add(db); v.parts = { a, b, da, db }; break;
      }
      case 'movplat': {
        const m = this.mesh(GEO.rbox, M.plat); m.receiveShadow = true; g.add(m); v.parts.m = m;
        const e = this.mesh(GEO.box, M.glow, false); g.add(e); v.parts.e = e; break;
      }
      default: break;
    }
    return v;
  }

  // Place / anime le visuel selon l'état logique au temps t
  update(v, o, t, L) {
    const g = v.group, y = L.hgt[o.r], z = -(o.r + 0.5);
    const def = OBSTACLES[o.k];
    switch (o.k) {
      case 'wall': case 'fakewall': {
        const n = o.len || 1; g.position.set(o.x, y, -(o.r + n / 2));
        v.parts.m.scale.set(0.94, 2.4, n - 0.06); v.parts.top.scale.set(0.96, 0.06, n - 0.04);
        if (o.k === 'fakewall') this.mat.fake.emissiveIntensity = 0.12 + 0.1 * Math.sin(t * 9);
        return;
      }
      case 'barrier': { g.position.set((o.x0 + o.x1) / 2, y, z); v.parts.m.scale.set(o.x1 - o.x0 + 0.9, 0.6, 0.24); return; }
      case 'hammer': g.position.set(o.x, y, z); v.parts.arm.rotation.z = def.angle(o, t); return;
      case 'slider': g.position.set(def.pos(o, t), y, z); return;
      case 'door': case 'sweeper': {
        g.position.set(0, 0, 0);
        const sh = def.shapes(o, t, L);
        const pa = [v.parts.a, v.parts.b], pe = [v.parts.ea, v.parts.eb];
        for (let i = 0; i < 2; i++) {
          const s = sh[i];
          if (!s) { pa[i].visible = pe[i].visible = false; continue; }
          pa[i].visible = pe[i].visible = true;
          pa[i].position.set(s.cx, s.cy, -s.cz); pa[i].scale.set(s.hx * 2, s.hy * 2, s.hz * 2);
          pe[i].position.set(s.cx, s.cy + s.hy + 0.03, -s.cz); pe[i].scale.set(s.hx * 2 + 0.02, 0.05, s.hz * 2 + 0.02);
        }
        return;
      }
      case 'spinner': g.position.set(o.x, y, z); v.parts.rot.rotation.y = def.ang(o, t); v.parts.rot.children.forEach((c) => { if (c.geometry === GEO.rbox) c.scale.x = o.len * 2; }); return;
      case 'popper': { const h = def.height(o, t, L); g.position.set(o.x, y, z); v.parts.m.scale.set(1, Math.max(0.001, h / 0.85), 1); g.visible = h > 0.01; return; }
      case 'laser': {
        const on = def.on(o, t, L); const P = v.parts, w = o.x1 - o.x0 + 1.0;
        g.position.set((o.x0 + o.x1) / 2, y, z);
        P.e1.position.x = P.l1.position.x = -w / 2 - 0.15; P.e2.position.x = P.l2.position.x = w / 2 + 0.15;
        P.beam.scale.set(w + 0.3, on ? 1 : 0.4, on ? 1 : 0.4); P.beam.material.opacity = on ? 1 : 0.15;
        P.glow.scale.set(w + 0.6, on ? 1 : 0.01, 1); P.glow.visible = on;
        return;
      }
      case 'orbiter': { const [px, pz] = def.pos(o, t); g.position.set(o.x, y, z); v.parts.p.position.set(px - o.x, 0.4, -(pz - (o.r + 0.5))); v.parts.p.rotation.y = t * 2; v.parts.orbit.scale.setScalar(o.rad); return; }
      case 'bumper': { g.position.set(o.x, y, z); return; }
      case 'portal': {
        g.position.set(0, y, z); const P = v.parts;
        P.a.position.x = P.da.position.x = o.x; P.b.position.x = P.db.position.x = o.tx;
        P.a.rotation.z = t * 3; P.b.rotation.z = -t * 3; const s = 1 + 0.08 * Math.sin(t * 8); P.da.scale.setScalar(s); P.db.scale.setScalar(s);
        return;
      }
      case 'movplat': {
        const px = def.pos(o, t), w = o.w || 1;
        g.position.set(px, y, -(o.r + o.len / 2));
        v.parts.m.scale.set(w - 0.04, 0.4, o.len - 0.04); v.parts.m.position.y = -0.2;
        v.parts.e.scale.set(w + 0.02, 0.04, o.len); v.parts.e.position.y = 0.0;
        return;
      }
      default: g.position.set(o.x, y, z); return;
    }
  }
}
