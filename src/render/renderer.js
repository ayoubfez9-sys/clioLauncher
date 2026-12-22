// Moteur de rendu : WebGL, qualité adaptative (30/60 i/s, résolution, ombres, bloom), caméra.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export const QUALITY = {
  low:    { level: 0, name: 'Basse',   ratio: 1.0, shadows: 0,    bloom: false, particles: 0.35, env: false, aa: false },
  medium: { level: 1, name: 'Moyenne', ratio: 1.5, shadows: 512,  bloom: false, particles: 0.7,  env: true,  aa: true },
  high:   { level: 2, name: 'Haute',   ratio: 2.0, shadows: 1024, bloom: false, particles: 1.0,  env: true,  aa: true },
  ultra:  { level: 2, name: 'Ultra',   ratio: 2.0, shadows: 2048, bloom: true,  particles: 1.0,  env: true,  aa: true },
};

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
    this.r.outputColorSpace = THREE.SRGBColorSpace;
    this.r.toneMapping = THREE.NoToneMapping;
    this.r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.camera = new THREE.PerspectiveCamera(58, 16 / 9, 0.1, 600);
    const pm = new THREE.PMREMGenerator(this.r);
    this.envMap = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose();
    this.scale = 1; this.setQuality('medium');
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  setQuality(name) {
    this.qName = name; this.q = QUALITY[name];
    this.r.shadowMap.enabled = !!this.q.shadows;
    this.composer = null;
    this.resize();
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    const pr = Math.min(window.devicePixelRatio || 1, this.q.ratio) * this.scale;
    this.r.setPixelRatio(pr); this.r.setSize(w, h, false);
    this.camera.aspect = w / h;
    // en portrait, champ plus large pour garder la piste visible
    this.camera.fov = w < h ? 66 : 58;
    if (this.rigRef) this.rigRef.baseFov = this.camera.fov;
    this.camera.updateProjectionMatrix();
    if (this.composer) { this.composer.setPixelRatio(pr); this.composer.setSize(w, h); }
  }

  prepare(scene) {
    scene.environment = this.q.env ? this.envMap : null;
    scene.environmentIntensity = 0.35;
    if (this.q.bloom) {
      if (!this.composer) {
        this.composer = new EffectComposer(this.r, new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight, { type: THREE.HalfFloatType, samples: 4 }));
        this.rp = new RenderPass(scene, this.camera); this.composer.addPass(this.rp);
        this.bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth / 2, window.innerHeight / 2), 0.22, 0.5, 0.9);
        this.composer.addPass(this.bloom); this.composer.addPass(new OutputPass());
        this.resize();
      }
      this.rp.scene = scene;
    }
  }

  render(scene, bloomBoost = 0) {
    if (this.q.bloom && this.composer) { this.bloom.strength = 0.2 + bloomBoost * 0.4; this.composer.render(); }
    else this.r.render(scene, this.camera);
  }
}

// Caméra troisième personne : suit la balle, anticipe, s'incline, tremble, reste en place à la chute.
// Chaque type de section a son cadrage (plus haut au calme, plus bas et rasant dans les passages rapides),
// avec des à-coups de focale calés sur la musique.
const PRESETS = {
  intro:     { elev: 0.08, dist: 1.05, side: 0 },
  plain:     { elev: 0.10, dist: 1.08, side: 0 },
  learn:     { elev: 0.0,  dist: 1.0,  side: 0 },
  mix:       { elev: -0.03, dist: 0.97, side: 0.35 },
  precision: { elev: 0.16, dist: 1.0,  side: 0 },
  rush:      { elev: -0.1, dist: 0.92, side: -0.4 },
  finale:    { elev: -0.07, dist: 0.95, side: 0.6 },
  outro:     { elev: 0.12, dist: 1.12, side: 0 },
};
export class CameraRig {
  constructor(cam) {
    this.cam = cam; this.pos = new THREE.Vector3(); this.look = new THREE.Vector3(); this.shake = 0; this.roll = 0; this.init = false; this.frozenY = null;
    this.p = { elev: 0, dist: 1, side: 0 }; this.kick = 0; this.baseFov = cam.fov; this.unitsPerPx = 0.02; this.t = 0;
  }
  reset() { this.init = false; this.shake = 0; this.frozenY = null; this.kick = 0; }
  hit(s = 0.5) { this.shake = Math.max(this.shake, s); }
  punch(s = 1) { this.kick = Math.max(this.kick, s); }
  update(ball, L, dt, mode = 'play', world, ctx = {}) {
    this.t += dt;
    const z = ball.z, r = Math.max(0, Math.min(L.rows - 1, Math.floor(z)));
    const ahead = Math.min(L.rows - 1, r + 8);
    const trackX = L.off[ahead] * 0.6 + L.off[r] * 0.4;
    const groundY = L.floorY(z), aheadY = L.floorY(z + 6);
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    // cadrage de la section, avec transition douce
    const pr = PRESETS[ctx.kind] || PRESETS.learn;
    const kp = this.init ? 1 - Math.exp(-dt * 1.2) : 1;
    for (const k of ['elev', 'dist', 'side']) this.p[k] += (pr[k] - this.p[k]) * kp;
    // focale : à-coup sur les drops, légère pulsation sur les temps forts
    this.kick = Math.max(0, this.kick - dt * 2.2);
    const fov = this.baseFov + this.kick * 7 + (ctx.pulse || 0) * (ctx.mood >= 2.5 ? 0.9 : 0);
    if (Math.abs(this.cam.fov - fov) > 0.01) { this.cam.fov = fov; this.cam.updateProjectionMatrix(); }
    const halfH = Math.atan(Math.tan(this.baseFov * Math.PI / 360) * aspect);
    const dist = Math.max(5.9, Math.min(11, 6.4 / (2 * Math.tan(halfH)))) * this.p.dist;
    const elev = (aspect < 1 ? 0.62 : 0.55) + this.p.elev;
    const height = dist * Math.sin(elev) + (world && world.night ? 0.15 : 0);
    const back = dist * Math.cos(elev);
    const by = mode === 'dead' && this.frozenY != null ? this.frozenY : Math.max(ball.y, groundY - 0.2);
    if (mode === 'dead' && this.frozenY == null) this.frozenY = by;
    const sway = this.p.side * Math.sin(this.t * 0.6);
    const tx = ball.x * 0.72 + trackX * 0.28 + sway;
    const ty = by * 0.65 + Math.max(groundY, aheadY) * 0.35 + height;
    const tz = -z + back;
    const k = this.init ? 1 - Math.exp(-dt * 9) : 1, ky = this.init ? 1 - Math.exp(-dt * 5) : 1;
    this.pos.x += (tx - this.pos.x) * k; this.pos.y += (ty - this.pos.y) * ky; this.pos.z = tz;
    const lx = ball.x * 0.85 + L.off[ahead] * 0.15, ly = (by + aheadY) * 0.5 + 0.2, lz = -z - 7;
    if (!this.init) this.look.set(lx, ly, lz);
    this.look.x += (lx - this.look.x) * k; this.look.y += (ly - this.look.y) * ky; this.look.z = lz;
    this.init = true;
    // inclinaison dans les virages et lors des déplacements
    const lateral = (ball.x - this.pos.x);
    const curve = (L.off[Math.min(L.rows - 1, r + 14)] - L.off[r]) * 0.025;
    const targetRoll = -lateral * 0.035 - curve - sway * 0.03;
    this.roll += (targetRoll - this.roll) * (1 - Math.exp(-dt * 4));
    this.cam.position.copy(this.pos);
    if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt * 1.6); const s = this.shake * 0.25; this.cam.position.x += (Math.random() - 0.5) * s; this.cam.position.y += (Math.random() - 0.5) * s; }
    this.cam.lookAt(this.look);
    this.cam.rotateZ(this.roll);
    // échelle doigt → balle : un glissé de N pixels déplace la balle de N pixels à l'écran
    const d = this.cam.position.distanceTo(new THREE.Vector3(ball.x, by, -z));
    const visW = 2 * d * Math.tan(Math.atan(Math.tan(this.cam.fov * Math.PI / 360) * aspect));
    this.unitsPerPx = visW / Math.max(1, window.innerWidth);
  }
}
