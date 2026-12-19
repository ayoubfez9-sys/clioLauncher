// Effets : gerbes de particules (pool unique), éclats de destruction, confettis de victoire.
import * as THREE from 'three';
import { glowTexture } from './assets.js';

export class FX {
  constructor(scene, quality) {
    this.scene = scene;
    const N = this.N = Math.round(700 * Math.max(0.4, quality.particles));
    this.p = new Float32Array(N * 3); this.v = new Float32Array(N * 3); this.life = new Float32Array(N); this.max = new Float32Array(N); this.col = new Float32Array(N * 3); this.g = new Float32Array(N);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.p, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    geo.setAttribute('life', new THREE.BufferAttribute(this.life, 1));
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
      uniforms: { map: { value: glowTexture() }, scale: { value: 300 } },
      vertexShader: 'attribute float life; varying vec3 vC; varying float vL; uniform float scale; void main(){ vC = color; vL = life; vec4 mv = modelViewMatrix*vec4(position,1.0); gl_PointSize = life > 0.0 ? scale*0.18*(0.4+life)/-mv.z : 0.0; gl_Position = projectionMatrix*mv; }',
      fragmentShader: 'uniform sampler2D map; varying vec3 vC; varying float vL; void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vC, t.a*min(1.0, vL*2.0)); }',
    });
    this.points = new THREE.Points(geo, mat); this.points.frustumCulled = false; scene.add(this.points);
    this.k = 0;
    // éclats
    const SN = 40;
    this.shardMesh = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.12), new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.4 }), SN);
    this.shardMesh.frustumCulled = false; this.shardMesh.count = SN; scene.add(this.shardMesh);
    this.sh = Array.from({ length: SN }, () => ({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), w: new THREE.Vector3(), c: new THREE.Color() }));
    this.sk = 0; this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.s = new THREE.Vector3();
    this._hideShards();
  }
  _hideShards() { for (let i = 0; i < this.sh.length; i++) { this.m4.makeScale(0, 0, 0); this.shardMesh.setMatrixAt(i, this.m4); } this.shardMesh.instanceMatrix.needsUpdate = true; }

  _emit(x, y, z, vx, vy, vz, c, life, grav) {
    const i = this.k = (this.k + 1) % this.N;
    this.p[i * 3] = x; this.p[i * 3 + 1] = y; this.p[i * 3 + 2] = z;
    this.v[i * 3] = vx; this.v[i * 3 + 1] = vy; this.v[i * 3 + 2] = vz;
    this.col[i * 3] = c.r; this.col[i * 3 + 1] = c.g; this.col[i * 3 + 2] = c.b;
    this.life[i] = this.max[i] = life; this.g[i] = grav;
  }
  burst(x, y, z, color, n = 20, speed = 4, life = 0.8) {
    const c = new THREE.Color(color);
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2, b = Math.random() * Math.PI - Math.PI / 2, s = speed * (0.4 + Math.random() * 0.6);
      this._emit(x, y, z, Math.cos(a) * Math.cos(b) * s, Math.abs(Math.sin(b)) * s + 1, Math.sin(a) * Math.cos(b) * s, c, life * (0.6 + Math.random() * 0.6), 9);
    }
  }
  spark(x, y, z, color) { const c = new THREE.Color(color); this._emit(x, y, z, (Math.random() - 0.5) * 0.8, Math.random() * 0.8, 1 + Math.random(), c, 0.45, -1); }
  confetti(x, y, z) {
    const cols = [0xff5fa2, 0x5fd0ff, 0xffd35c, 0x6dffb0, 0xb26bff];
    for (let k = 0; k < 120; k++) this._emit(x + (Math.random() - 0.5) * 6, y + 3 + Math.random() * 2, z - Math.random() * 4, (Math.random() - 0.5) * 6, 2 + Math.random() * 5, (Math.random() - 0.5) * 6, new THREE.Color(cols[k % cols.length]), 1.8 + Math.random(), 5);
  }
  shards(x, y, z, color, n = 24) {
    for (let k = 0; k < n; k++) {
      const s = this.sh[this.sk = (this.sk + 1) % this.sh.length];
      s.life = 1.6; s.p.set(x, y + 0.3, z); s.v.set((Math.random() - 0.5) * 7, 2 + Math.random() * 5, (Math.random() - 0.5) * 7 - 2); s.r.set(Math.random() * 6, Math.random() * 6, 0); s.w.set(Math.random() * 10, Math.random() * 10, Math.random() * 10);
      s.c.set(color);
      this.shardMesh.setColorAt(this.sk, s.c);
    }
    if (this.shardMesh.instanceColor) this.shardMesh.instanceColor.needsUpdate = true;
  }

  update(dt) {
    const N = this.N;
    for (let i = 0; i < N; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt;
      this.v[i * 3 + 1] -= this.g[i] * dt;
      this.p[i * 3] += this.v[i * 3] * dt; this.p[i * 3 + 1] += this.v[i * 3 + 1] * dt; this.p[i * 3 + 2] += this.v[i * 3 + 2] * dt;
    }
    const a = this.points.geometry.attributes; a.position.needsUpdate = true; a.life.needsUpdate = true; a.color.needsUpdate = true;
    let any = false;
    for (let i = 0; i < this.sh.length; i++) {
      const s = this.sh[i]; if (s.life <= 0) continue; any = true;
      s.life -= dt; s.v.y -= 14 * dt; s.p.addScaledVector(s.v, dt); s.r.x += s.w.x * dt; s.r.y += s.w.y * dt;
      this.q.setFromEuler(s.r); const k = Math.max(0, Math.min(1, s.life)); this.m4.compose(s.p, this.q, this.s.set(k, k, k)); this.shardMesh.setMatrixAt(i, this.m4);
    }
    if (any) this.shardMesh.instanceMatrix.needsUpdate = true;
  }
  clear() { this.life.fill(0); for (const s of this.sh) s.life = 0; this._hideShards(); }
}
