// Balle et ses peaux, traînée lumineuse, effets de particules propres à chaque peau.
import * as THREE from 'three';
import { BALL_R } from '../core/constants.js';
import { GEO, ballTexture, glowTexture } from './assets.js';

export const SKINS = [
  { id: 'classic', name: 'Classique', price: 0, desc: 'La fidèle compagne', trail: 0xff5fa2, emissive: 0xff2f7d, ei: 0.25 },
  { id: 'glow', name: 'Lumineuse', price: 300, desc: 'Brille dans la nuit', trail: 0xfff2a0, emissive: 0xffe680, ei: 1.6, halo: 0xfff2a0 },
  { id: 'fire', name: 'Feu', price: 600, desc: 'Laisse des braises', trail: 0xff7a2a, emissive: 0xff5a10, ei: 1.3, halo: 0xff7a2a, emit: 0xff9a3a },
  { id: 'ice', name: 'Glace', price: 600, desc: 'Fraîcheur cristalline', trail: 0x9fe4ff, rough: 0.05, metal: 0.3, emissive: 0x3a8aff, ei: 0.35, emit: 0xdff6ff },
  { id: 'electric', name: 'Électrique', price: 900, desc: 'Crépite d’étincelles', trail: 0x4af2ff, emissive: 0x4af2ff, ei: 1.4, emissiveMap: true, halo: 0x4af2ff, emit: 0x9ffaff },
  { id: 'galaxy', name: 'Galaxie', price: 1200, desc: 'Un univers en poche', trail: 0xc07aff, emissive: 0xffffff, ei: 0.9, emissiveMap: true, halo: 0xb26bff },
  { id: 'metal', name: 'Métal', price: 1500, desc: 'Chromée et lourde', trail: 0xdde4ee, rough: 0.12, metal: 1.0 },
  { id: 'glass', name: 'Transparente', price: 2000, desc: 'Un cœur de lumière', trail: 0xbff8ff, glass: true },
  { id: 'prism', name: 'Prisme', price: -1, desc: 'Secret : trouve 10 objets secrets', trail: 0xff9aff, emissive: 0xffffff, ei: 0.5, emissiveMap: true, halo: 0xffffff },
];

export function skinMaterial(s) {
  const tex = ballTexture(s.id);
  if (s.glass) return new THREE.MeshStandardMaterial({ map: tex, color: 0xffffff, transparent: true, opacity: 0.32, roughness: 0.02, metalness: 0.2 });
  return new THREE.MeshStandardMaterial({
    map: tex, roughness: s.rough ?? 0.35, metalness: s.metal ?? 0.05,
    emissive: s.emissive ? new THREE.Color(s.emissive) : new THREE.Color(0), emissiveIntensity: s.ei || 0,
    emissiveMap: s.emissiveMap ? tex : null,
  });
}

export class BallView {
  constructor(scene, skin, quality) {
    this.scene = scene; this.skin = skin; this.q = quality;
    this.group = new THREE.Group(); scene.add(this.group);
    this.mesh = new THREE.Mesh(GEO.sphere, skinMaterial(skin)); this.mesh.scale.setScalar(BALL_R); this.mesh.castShadow = true;
    this.group.add(this.mesh);
    if (skin.glass) { const core = new THREE.Mesh(GEO.sphere, new THREE.MeshBasicMaterial({ color: 0x9ff4ff, toneMapped: false })); core.scale.setScalar(0.35); this.mesh.add(core); }
    if (skin.halo) { this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: skin.halo, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55 })); this.halo.scale.setScalar(1.6); this.group.add(this.halo); }
    // contour pour toujours distinguer la balle du sol, et ombre de contact
    const night = !!(quality.world && quality.world.night);
    this.outline = new THREE.Mesh(GEO.sphere, new THREE.MeshBasicMaterial({ color: night ? 0xffffff : 0x120a2a, side: THREE.BackSide, toneMapped: false }));
    this.outline.scale.setScalar(BALL_R * 1.13); this.group.add(this.outline);
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowTexture(), color: 0x000000, transparent: true, opacity: 0.55, depthWrite: false }));
    this.blob.scale.setScalar(BALL_R * 3.2); scene.add(this.blob);
    this.shield = new THREE.Mesh(GEO.lowSphere, new THREE.MeshBasicMaterial({ color: 0x7fd0ff, transparent: true, opacity: 0.28, wireframe: true, toneMapped: false })); this.shield.scale.setScalar(0.5); this.shield.visible = false; this.group.add(this.shield);
    // traînée
    this.N = 26; this.hist = [];
    const pos = new Float32Array(this.N * 2 * 3), alpha = new Float32Array(this.N * 2);
    const idx = []; for (let i = 0; i < this.N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('alpha', new THREE.BufferAttribute(alpha, 1)); g.setIndex(idx);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { col: { value: new THREE.Color(skin.trail) } },
      vertexShader: 'attribute float alpha; varying float vA; void main(){ vA = alpha; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 col; varying float vA; void main(){ gl_FragColor = vec4(col, vA*0.55); }' });
    this.trail = new THREE.Mesh(g, m); this.trail.frustumCulled = false; scene.add(this.trail);
    this.emitT = 0;
  }

  update(ball, dt, fx, visible = true) {
    const g = this.group;
    g.visible = visible;
    g.position.set(ball.x, ball.y + BALL_R, -ball.z);
    // écrasement à l'atterrissage, étirement au saut
    this.squash = (this.squash || 0) * Math.exp(-dt * 9);
    const sq = this.squash; g.scale.set(1 + 0.22 * sq, 1 - 0.3 * sq, 1 + 0.22 * sq); g.position.y -= BALL_R * 0.3 * Math.max(0, sq);
    // roulis : avance (axe X) et déplacement latéral (axe Z)
    const dz = ball.z - (this.lz ?? ball.z), dx = ball.x - (this.lx ?? ball.x);
    this.lz = ball.z; this.lx = ball.x;
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-dz / BALL_R, 0, -dx / BALL_R));
    this.mesh.quaternion.premultiply(q);
    this.shield.visible = !!ball.shield; this.shield.rotation.y += dt * 2;
    if (this.floorY) { const fy = this.floorY(ball.z), hgt = ball.y - fy; this.blob.visible = visible && hgt > -0.3 && hgt < 4; this.blob.position.set(ball.x, fy + 0.015, -ball.z); this.blob.material.opacity = 0.55 * Math.max(0, 1 - hgt / 4); }
    if (this.halo) this.halo.material.opacity = 0.45 + 0.15 * Math.sin(performance.now() / 150);
    // traînée
    this.hist.unshift([ball.x, ball.y + BALL_R, -ball.z]);
    if (this.hist.length > this.N) this.hist.length = this.N;
    const p = this.trail.geometry.attributes.position.array, a = this.trail.geometry.attributes.alpha.array;
    for (let i = 0; i < this.N; i++) {
      const h = this.hist[Math.min(i, this.hist.length - 1)] || [ball.x, ball.y, -ball.z];
      const w = BALL_R * 0.9 * (1 - i / this.N);
      p[i * 6] = h[0] - w; p[i * 6 + 1] = h[1] - BALL_R * 0.4; p[i * 6 + 2] = h[2];
      p[i * 6 + 3] = h[0] + w; p[i * 6 + 4] = h[1] - BALL_R * 0.4; p[i * 6 + 5] = h[2];
      a[i * 2] = a[i * 2 + 1] = visible ? (1 - i / this.N) : 0;
    }
    this.trail.geometry.attributes.position.needsUpdate = true; this.trail.geometry.attributes.alpha.needsUpdate = true;
    // émission de particules de peau
    if (this.skin.emit && fx && visible) {
      this.emitT += dt;
      const rate = 0.035 / this.q.particles;
      while (this.emitT > rate) { this.emitT -= rate; fx.spark(ball.x + (Math.random() - 0.5) * 0.3, ball.y + BALL_R + (Math.random() - 0.5) * 0.3, -ball.z + 0.2, this.skin.emit); }
    }
  }

  resetTrail() { this.hist.length = 0; this.lx = this.lz = undefined; }
  dispose() { this.scene.remove(this.group); this.scene.remove(this.trail); this.scene.remove(this.blob); }
}
