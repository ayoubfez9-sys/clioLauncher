// Textures procédurales (canvas) et géométries réutilisables. Aucun fichier externe.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const cache = new Map();
export function canvasTex(key, w, h, draw, { repeat = null, srgb = true } = {}) {
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  cache.set(key, t);
  return t;
}
const hex = (n) => '#' + n.toString(16).padStart(6, '0');
export const css = hex;

export function tileTexture(world) {
  return canvasTex('tile-' + world.id, 128, 128, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    const grd = g.createLinearGradient(0, 0, w, h); grd.addColorStop(0, 'rgba(255,255,255,0)'); grd.addColorStop(1, 'rgba(0,0,0,0.07)');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(0,0,0,0.16)'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
    g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 2; g.strokeRect(9, 9, w - 18, h - 18);
    if (world.decor === 'circuit') { g.strokeStyle = 'rgba(43,255,158,0.45)'; g.lineWidth = 2; g.beginPath(); g.moveTo(20, 64); g.lineTo(54, 64); g.lineTo(70, 40); g.lineTo(108, 40); g.stroke(); g.fillStyle = 'rgba(43,255,158,0.6)'; g.fillRect(104, 36, 8, 8); }
    if (world.decor === 'forest' || world.decor === 'desert') { for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.06})`; g.fillRect(Math.random() * w, Math.random() * h, 3 + Math.random() * 6, 2); } }
    if (world.decor === 'ice') { g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1.5; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(Math.random() * w, Math.random() * h); g.lineTo(Math.random() * w, Math.random() * h); g.stroke(); } }
  });
}

export function glowTexture() {
  return canvasTex('glow', 64, 64, (g, w, h) => {
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,0.7)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, w, h);
  });
}

export function crackTexture() {
  return canvasTex('crack', 128, 128, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 3;
    for (let k = 0; k < 4; k++) { g.beginPath(); let x = 64, y = 64; g.moveTo(x, y); for (let i = 0; i < 5; i++) { x += (Math.random() - 0.5) * 50; y += (Math.random() - 0.5) * 50; g.lineTo(x, y); } g.stroke(); }
    g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
  });
}

export function arrowTexture() {
  return canvasTex('arrow', 128, 128, (g, w, h) => {
    g.fillStyle = '#222'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff';
    for (let k = 0; k < 2; k++) { const y = 28 + k * 44; g.beginPath(); g.moveTo(20, y + 30); g.lineTo(64, y); g.lineTo(108, y + 30); g.lineTo(90, y + 30); g.lineTo(64, y + 14); g.lineTo(38, y + 30); g.fill(); }
  });
}

export function finishTexture() {
  return canvasTex('finish', 128, 128, (g, w, h) => {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#111' : '#fff'; g.fillRect(i * 32, j * 32, 32, 32); }
  });
}

export function lavaTexture() {
  return canvasTex('lava', 256, 256, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, w, h); grd.addColorStop(0, '#ff3a00'); grd.addColorStop(0.5, '#ffb000'); grd.addColorStop(1, '#ff2a00');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(80,0,0,${0.15 + Math.random() * 0.35})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 6 + Math.random() * 22, 0, 7); g.fill(); }
    for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(255,255,180,${Math.random() * 0.5})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 2 + Math.random() * 6, 0, 7); g.fill(); }
  }, { repeat: [1, 1] });
}

export function boardTexture() {
  return canvasTex('board', 512, 512, (g, w, h) => {
    g.fillStyle = '#021014'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(43,255,158,0.35)'; g.lineWidth = 2;
    for (let i = 0; i < 70; i++) {
      let x = Math.random() * w, y = Math.random() * h; g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 4; k++) { if (Math.random() < 0.5) x += (Math.random() - 0.5) * 160; else y += (Math.random() - 0.5) * 160; g.lineTo(x, y); }
      g.stroke(); g.fillStyle = 'rgba(43,255,158,0.6)'; g.fillRect(x - 3, y - 3, 6, 6);
    }
    for (let i = 0; i < 20; i++) { g.fillStyle = 'rgba(10,40,45,1)'; const x = Math.random() * w, y = Math.random() * h; g.fillRect(x, y, 30 + Math.random() * 40, 20 + Math.random() * 30); g.strokeStyle = 'rgba(43,255,158,0.5)'; g.strokeRect(x, y, 30, 20); }
  }, { repeat: [8, 30] });
}

export function windowsTexture() {
  return canvasTex('windows', 64, 128, (g, w, h) => {
    g.fillStyle = '#0b0820'; g.fillRect(0, 0, w, h);
    const cols = ['#ff2fd0', '#29f3ff', '#ffe066', '#ffffff'];
    for (let y = 4; y < h; y += 10) for (let x = 4; x < w; x += 10) if (Math.random() < 0.45) { g.fillStyle = cols[Math.floor(Math.random() * cols.length)]; g.globalAlpha = 0.4 + Math.random() * 0.6; g.fillRect(x, y, 5, 6); }
    g.globalAlpha = 1;
  });
}

// Peaux de balle
export function ballTexture(id) {
  return canvasTex('ball-' + id, 256, 128, (g, w, h) => {
    if (id === 'classic') {
      g.fillStyle = '#ff2f7d'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#ffffff'; g.fillRect(0, h * 0.42, w, h * 0.16);
      g.fillStyle = '#1b1240'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(w * (i + 0.5) / 4, h * 0.2, 10, 0, 7); g.fill(); g.beginPath(); g.arc(w * (i + 1) / 4, h * 0.8, 10, 0, 7); g.fill(); }
    } else if (id === 'glow') {
      const r = g.createLinearGradient(0, 0, 0, h); r.addColorStop(0, '#fffbe0'); r.addColorStop(0.5, '#ffe680'); r.addColorStop(1, '#fffbe0'); g.fillStyle = r; g.fillRect(0, 0, w, h);
    } else if (id === 'fire') {
      g.fillStyle = '#ff4800'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,${150 + Math.random() * 105},0,${Math.random()})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 3 + Math.random() * 12, 0, 7); g.fill(); }
    } else if (id === 'ice') {
      g.fillStyle = '#bfeaff'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 2; for (let i = 0; i < 30; i++) { g.beginPath(); g.moveTo(Math.random() * w, Math.random() * h); g.lineTo(Math.random() * w, Math.random() * h); g.stroke(); }
    } else if (id === 'electric') {
      g.fillStyle = '#081830'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#4af2ff'; g.lineWidth = 3;
      for (let i = 0; i < 9; i++) { g.beginPath(); let x = Math.random() * w, y = 0; g.moveTo(x, y); while (y < h) { x += (Math.random() - 0.5) * 30; y += 12; g.lineTo(x, y); } g.stroke(); }
    } else if (id === 'galaxy') {
      const r = g.createLinearGradient(0, 0, w, h); r.addColorStop(0, '#1a0640'); r.addColorStop(0.5, '#6a1ab0'); r.addColorStop(1, '#0a1a60'); g.fillStyle = r; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,120,220,${Math.random() * 0.25})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 10 + Math.random() * 25, 0, 7); g.fill(); }
      for (let i = 0; i < 200; i++) { g.fillStyle = '#fff'; g.globalAlpha = Math.random(); g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); }
      g.globalAlpha = 1;
    } else if (id === 'metal') {
      const r = g.createLinearGradient(0, 0, 0, h); r.addColorStop(0, '#f0f2f5'); r.addColorStop(0.5, '#9aa3ad'); r.addColorStop(1, '#e5e8ec'); g.fillStyle = r; g.fillRect(0, 0, w, h);
      g.fillStyle = '#5a6470'; g.fillRect(0, h * 0.47, w, h * 0.06);
    } else if (id === 'glass') {
      g.fillStyle = '#e8fbff'; g.fillRect(0, 0, w, h);
    } else if (id === 'prism') {
      for (let x = 0; x < w; x++) { g.fillStyle = `hsl(${(x / w) * 360},90%,62%)`; g.fillRect(x, 0, 1, h); }
    }
  });
}

// Géométries partagées
export const GEO = {};
export function initGeometries() {
  if (GEO.tile) return GEO;
  const tile = new RoundedBoxGeometry(0.97, 0.5, 0.97, 2, 0.07); tile.translate(0, -0.25, 0);
  // couleurs de sommets : dessus clair, côtés plus sombres
  const n = tile.attributes.normal, col = new Float32Array(n.count * 3);
  for (let i = 0; i < n.count; i++) { const k = n.getY(i) > 0.7 ? 1 : 0.55; col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = k; }
  tile.setAttribute('color', new THREE.BufferAttribute(col, 3));
  GEO.tile = tile;
  GEO.block = new RoundedBoxGeometry(0.84, 0.8, 0.84, 2, 0.08); GEO.block.translate(0, 0.4, 0);
  GEO.box = new THREE.BoxGeometry(1, 1, 1);
  GEO.rbox = new RoundedBoxGeometry(1, 1, 1, 2, 0.06);
  GEO.cyl = new THREE.CylinderGeometry(0.32, 0.36, 3, 16); GEO.cyl.translate(0, 1.5, 0);
  const cones = []; for (const [x, z] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18], [0, 0]]) { const c = new THREE.ConeGeometry(0.15, x === 0 && z === 0 ? 0.55 : 0.42, 8); c.translate(x, (x === 0 && z === 0 ? 0.55 : 0.42) / 2, z); cones.push(c); }
  const base = new THREE.BoxGeometry(0.74, 0.05, 0.74); base.translate(0, 0.025, 0); cones.push(base.toNonIndexed().index ? base : base);
  GEO.spikes = mergeGeometries(cones.map((g) => g.index ? g.toNonIndexed() : g));
  GEO.sphere = new THREE.SphereGeometry(1, 32, 24);
  GEO.lowSphere = new THREE.IcosahedronGeometry(1, 1);
  GEO.diamond = new THREE.OctahedronGeometry(0.22, 0); GEO.diamond.scale(1, 1.35, 1);
  GEO.torus = new THREE.TorusGeometry(0.55, 0.07, 10, 40);
  GEO.ring = new THREE.TorusGeometry(1.0, 0.03, 6, 60);
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 0.13 : 0.3; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? starShape.lineTo(x, y) : starShape.moveTo(x, y); }
  GEO.star = new THREE.ExtrudeGeometry(starShape, { depth: 0.08, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1 }); GEO.star.center();
  // couronne
  const crown = []; const band = new THREE.CylinderGeometry(0.26, 0.26, 0.14, 20, 1, true); crown.push(band);
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; const c = new THREE.ConeGeometry(0.06, 0.2, 6); c.translate(Math.cos(a) * 0.24, 0.17, Math.sin(a) * 0.24); crown.push(c); }
  GEO.crown = mergeGeometries(crown.map((g) => g.index ? g.toNonIndexed() : g));
  // engrenage
  const gear = [new THREE.CylinderGeometry(1, 1, 0.3, 24)];
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const t = new THREE.BoxGeometry(0.3, 0.3, 0.35); t.rotateY(-a); t.translate(Math.cos(a) * 1.1, 0, Math.sin(a) * 1.1); gear.push(t); }
  GEO.gear = mergeGeometries(gear.map((g) => g.index ? g.toNonIndexed() : g));
  GEO.tree = (() => {
    const parts = []; const trunk = new THREE.CylinderGeometry(0.15, 0.2, 1.2, 6); trunk.translate(0, 0.6, 0); parts.push(trunk);
    for (let i = 0; i < 3; i++) { const c = new THREE.ConeGeometry(0.9 - i * 0.22, 1.1, 7); c.translate(0, 1.3 + i * 0.6, 0); parts.push(c); }
    return mergeGeometries(parts.map((g) => g.index ? g.toNonIndexed() : g));
  })();
  GEO.crystal = new THREE.OctahedronGeometry(0.5, 0); GEO.crystal.scale(0.5, 1.8, 0.5);
  GEO.cloud = (() => {
    const parts = []; for (const [x, y, s] of [[0, 0, 1], [0.9, -0.1, 0.75], [-0.9, -0.15, 0.7], [0.4, 0.4, 0.7], [-0.4, 0.35, 0.6]]) { const g = new THREE.IcosahedronGeometry(s, 1); g.translate(x, y, 0); parts.push(g); }
    return mergeGeometries(parts.map((g) => g.index ? g.toNonIndexed() : g));
  })();
  return GEO;
}
