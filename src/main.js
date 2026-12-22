// Point d'entrée : assemble rendu, audio, sauvegarde, interface et cycle de vie mobile.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import LEVELS from './levels.json';
import { LEVEL_META } from './core/worlds.js';
import { SaveManager } from './core/save.js';
import { AudioEngine } from './audio/engine.js';
import { Renderer } from './render/renderer.js';
import { initGeometries, GEO } from './render/assets.js';
import { SKINS, skinMaterial } from './render/ball.js';
import { Game } from './game.js';
import { UI } from './ui/ui.js';
import { ACHIEVEMENTS } from './achievements.js';

const Cap = () => window.Capacitor && window.Capacitor.Plugins;

class Haptics {
  constructor(app) { this.app = app; }
  _on() { return this.app.save.data.settings.vibe; }
  tick() { if (!this._on()) return; const H = Cap() && Cap().Haptics; if (H) H.selectionChanged().catch(() => {}); }
  tap() { if (!this._on()) return; const H = Cap() && Cap().Haptics; if (H) H.impact({ style: 'LIGHT' }).catch(() => {}); else if (navigator.vibrate) navigator.vibrate(12); }
  impact(strong) { if (!this._on()) return; const H = Cap() && Cap().Haptics; if (H) H.impact({ style: strong ? 'HEAVY' : 'MEDIUM' }).catch(() => {}); else if (navigator.vibrate) navigator.vibrate(strong ? [40, 30, 60] : 30); }
}

class App {
  async init() {
    const params = new URLSearchParams(location.search);
    this.test = params.get('autotest');
    this.levels = LEVELS;
    this.setLoading(10, 'Chargement de la sauvegarde…');
    this.save = new SaveManager(); await this.save.init();
    this.audio = new AudioEngine();
    this.haptics = new Haptics(this);
    this.setLoading(30, 'Préparation du moteur 3D…');
    this.renderer = new Renderer(document.getElementById('gl'));
    this.touchLayer = document.getElementById('touch');
    initGeometries();
    this.applySettings(true);
    this.setLoading(55, 'Création des balles…');
    await this._previews();
    this.game = new Game(this);
    this.ui = new UI(this);
    this.setLoading(80, 'Construction du monde…');
    await new Promise((r) => setTimeout(r, 30));
    this._lifecycle();
    this.ui.show('menu');
    this.setLoading(100, '');
    setTimeout(() => document.getElementById('loading').classList.add('off'), 250);
    this.last = performance.now(); this.fpsAcc = []; this.autoT = 0;
    requestAnimationFrame((t) => this.loop(t));
    if (this.test) this._autotest(params);
  }

  setLoading(p, txt) { const b = document.querySelector('#loading i'); if (b) b.style.width = p + '%'; const t = document.querySelector('#loading small'); if (t && txt != null) t.textContent = txt; }

  applySettings(qualityChanged) {
    const st = this.save.data.settings;
    this.audio.setVolumes(st.music, st.sfx);
    if (qualityChanged && this.renderer) {
      const q = st.quality === 'auto' ? (this.autoQ || this._guessQuality()) : st.quality;
      if (q !== this.renderer.qName) { this.renderer.setQuality(q); if (this.game && this.game.L) this._rebuild(); }
    }
    this.fpsCap = st.fps === 30 ? 30 : 60;
  }
  _guessQuality() {
    const dpr = window.devicePixelRatio || 1, mem = navigator.deviceMemory || 4, cores = navigator.hardwareConcurrency || 4;
    if (mem <= 2) return 'low';
    if (mem >= 4 && cores >= 6 && dpr >= 2) return 'high';
    return 'medium';
  }
  _rebuild() {
    const g = this.game, st = g.state, i = g.meta.index;
    if (st === 'showcase') { g.load(i); g.showcase(i); }
  }

  // aperçus des balles (petit rendu hors écran)
  async _previews() {
    this.previews = {};
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    r.setSize(160, 160); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping;
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0x404060, 1.6));
    const dl = new THREE.DirectionalLight(0xffffff, 2.2); dl.position.set(2, 3, 4); scene.add(dl);
    const pm = new THREE.PMREMGenerator(r); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose();
    const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 10); cam.position.set(0, 0.4, 3.2); cam.lookAt(0, 0, 0);
    for (const s of SKINS) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.8, 48, 32), skinMaterial(s)); m.rotation.set(0.4, -0.6, 0.2);
      if (s.glass) { const c = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 16), new THREE.MeshBasicMaterial({ color: 0x9ff4ff })); m.add(c); }
      scene.add(m); r.render(scene, cam); this.previews[s.id] = r.domElement.toDataURL('image/png'); scene.remove(m);
    }
    r.dispose(); r.forceContextLoss && r.forceContextLoss();
  }
  preview(id) { return this.previews[id]; }

  nextLevelIndex() {
    const S = this.save;
    const firstOpen = LEVEL_META.find((m) => S.level(m.id).unlocked && !S.level(m.id).done);
    if (firstOpen) return firstOpen.index;
    let last = 0; LEVEL_META.forEach((m) => { if (S.level(m.id).unlocked) last = m.index; });
    return last;
  }
  playNext() { this.startLevel(this.nextLevelIndex()); }
  showcase(i) { if (this.game) this.game.showcase(i); }

  startLevel(i, opts = {}) {
    const lv = this.save.level(LEVEL_META[i].id);
    if (!lv.unlocked) return;
    this.audio.unlock();
    this._fullscreen();
    const ld = document.getElementById('loading');
    ld.classList.remove('off'); ld.classList.add('quick');
    this.setLoading(40, `${LEVEL_META[i].name}`);
    setTimeout(() => {
      let shield = false;
      if (opts.shield && this.save.data.shields > 0) { this.save.data.shields--; shield = true; this.save.touch(); }
      this.game.load(i, { shield });
      this.ui.show('game');
      this.setLoading(100, '');
      setTimeout(() => ld.classList.add('off'), 120);
    }, 60);
  }

  toMenu(screen = 'menu') { this.ui.show(screen); if (screen !== 'menu') this.game.showcase(this.game.meta ? this.game.meta.index : 0); }

  unlock(id) {
    const S = this.save; if (S.data.ach[id]) return;
    const a = ACHIEVEMENTS.find((x) => x.id === id); if (!a) return;
    S.data.ach[id] = Date.now(); S.data.diamonds += a.reward; S.touch();
    this.ui && this.ui.achievement(a);
  }
  checkAchievements() { for (const a of ACHIEVEMENTS) if (a.test && a.test(this.save.data)) this.unlock(a.id); }

  _fullscreen() {
    const d = document.documentElement;
    if (Cap() || document.fullscreenElement || !d.requestFullscreen) return;
    d.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('portrait').catch(() => {})).catch(() => {});
  }

  // ------------------------------------------------------------ cycle de vie mobile
  _lifecycle() {
    const onHide = () => {
      if (this.game && this.game.pause()) this.ui.showPause();
      if (this.game && this.game.state !== 'play') this.audio.pause();
      this.save.flush();
    };
    const onShow = () => { if (this.game && this.game.state !== 'paused') this.audio.resume(); };
    document.addEventListener('visibilitychange', () => (document.hidden ? onHide() : onShow()));
    window.addEventListener('pagehide', onHide);
    window.addEventListener('blur', () => { if (this.game && this.game.state === 'play') onHide(); });
    const P = Cap();
    if (P && P.App) {
      P.App.addListener('pause', onHide);           // appel entrant, notification, retour à l'accueil
      P.App.addListener('resume', onShow);
      P.App.addListener('backButton', () => {
        const s = this.ui.current;
        if (s === 'game') { if (this.game.pause()) this.ui.showPause(); }
        else if (s === 'pause') this.ui.resumeCountdown();
        else if (s === 'menu') P.App.exitApp();
        else if (s === 'detail') this.ui.show('levels');
        else if (s === 'defeat' || s === 'victory') { this.game.quit(); this.toMenu('levels'); }
        else this.ui.show('menu');
      });
    }
    if (P && P.StatusBar) P.StatusBar.hide().catch(() => {});
    if (P && P.ScreenOrientation) P.ScreenOrientation.lock({ orientation: 'portrait' }).catch(() => {});
    if (P && P.SplashScreen) P.SplashScreen.hide().catch(() => {});
    document.getElementById('rotate-go').addEventListener('click', () => document.body.classList.add('allow-landscape'));
    // pas de zoom / défilement accidentels
    document.addEventListener('gesturestart', (e) => e.preventDefault());
    document.addEventListener('touchmove', (e) => { if (!e.target.closest('.scroller, input')) e.preventDefault(); }, { passive: false });
  }

  // ------------------------------------------------------------ boucle principale
  loop(now) {
    requestAnimationFrame((t) => this.loop(t));
    const minDt = this.fpsCap === 30 ? 1 / 30 - 0.004 : 0; // sinon : cadence native de l'écran (60, 90, 120 Hz)
    let dt = (now - this.last) / 1000;
    if (dt < minDt) return;
    this.last = now; dt = Math.min(dt, 0.1);
    if (this.testClock) this.testClock.advance(dt);
    if (this.game.state === 'play') this.save.data.stats.seconds += dt;
    this.game.frame(dt);
    this._adapt(dt);
  }

  // qualité automatique : on baisse si l'appareil peine, on monte s'il est à l'aise
  _adapt(dt) {
    if (this.save.data.settings.quality !== 'auto' || this.game.state !== 'play') { this.fpsAcc.length = 0; return; }
    this.fpsAcc.push(dt);
    if (this.fpsAcc.length < 120) return;
    const avg = this.fpsAcc.reduce((a, b) => a + b, 0) / this.fpsAcc.length; this.fpsAcc.length = 0;
    const target = this.fpsCap === 30 ? 1 / 30 : 1 / 58;
    const R = this.renderer;
    if (avg > target * 1.25) {
      if (R.scale > 0.65) { R.scale = Math.max(0.6, R.scale - 0.15); R.resize(); }
      else if (R.qName === 'high') { this.autoQ = 'medium'; R.setQuality('medium'); R.prepare(this.game.scene); }
      else if (R.qName === 'medium') { this.autoQ = 'low'; R.setQuality('low'); R.prepare(this.game.scene); }
    } else if (avg < target * 1.04 && R.scale < 1) { R.scale = Math.min(1, R.scale + 0.1); R.resize(); }
  }

  // ------------------------------------------------------------ test automatique (?autotest=N)
  _autotest(params) {
    const paths = window.__TEST_PATHS; if (!paths) return;
    const speed = +(params.get('speed') || 1);
    const self = this;
    this.testClock = { t: 0, advance(dt) { this.t += dt * speed; } };
    this.audio.songTime = function () { return self.testClock.t; };
    this.audio.startSong = function (m, s, from) { self.testClock.t = from; };
    window.__runLevel = (i) => new Promise((resolve) => {
      for (const m of LEVEL_META) this.save.level(m.id).unlocked = true;
      this.startLevel(i);
      setTimeout(() => {
        const g = this.game; const tx = new Map(paths[i].map((p) => [p[0], p[1]])); let last = -1;
        g.bot = { control(b) { const r = Math.floor(b.z + 1e-9); if (r !== last) { last = r; if (tx.has(r + 1)) b.tx = tx.get(r + 1); } } };
        g._go();
        const iv = setInterval(() => {
          if (g.state === 'won' || g.state === 'dead') { clearInterval(iv); resolve({ state: g.state, progress: g.progress(), death: g.ball.death, diamonds: g.runStats.diamonds, z: g.ball.z }); }
        }, 50);
      }, 300);
    });
    window.__app = this;
  }
}

window.addEventListener('DOMContentLoaded', () => {
  const app = new App();
  app.init().catch((e) => { console.error(e); const t = document.querySelector('#loading small'); if (t) t.textContent = 'Erreur : ' + e.message; });
});
