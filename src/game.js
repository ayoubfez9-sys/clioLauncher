// Contrôleur de partie : boucle, entrées tactiles, physique, collectes, points de contrôle,
// victoire / défaite, synchronisation avec l'horloge audio.
import { Level } from './core/level.js';
import { newBall, step } from './core/physics.js';
import { WORLDS, LEVEL_META } from './core/worlds.js';
import { WorldView } from './render/world.js';
import { BallView, SKINS } from './render/ball.js';
import { FX } from './render/fx.js';
import { CameraRig } from './render/renderer.js';

export class Game {
  constructor(app) {
    this.app = app; this.state = 'idle';
    this.rig = new CameraRig(app.renderer.camera); app.renderer.rigRef = this.rig;
    this.pointer = null;
    this.bot = null;
    this._bindInput();
  }

  // ------------------------------------------------------------ entrées tactiles
  _bindInput() {
    const el = this.app.touchLayer;
    const ok = (e) => e.pointerType === 'touch' || e.pointerType === 'pen';
    el.addEventListener('pointerdown', (e) => {
      if (!ok(e) || this.pointer) return;
      if (!(this.state === 'ready' || this.state === 'play')) return;
      this.pointer = { id: e.pointerId, x: e.clientX };
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
      if (this.state === 'ready') this._go();
      e.preventDefault();
    }, { passive: false });
    const moveEvt = 'onpointerrawupdate' in window ? 'pointerrawupdate' : 'pointermove';
    el.addEventListener(moveEvt, (e) => {
      if (!this.pointer || e.pointerId !== this.pointer.id) return;
      const dx = e.clientX - this.pointer.x; this.pointer.x = e.clientX;
      if (this.state === 'play' && this.ball && this.ball.alive) {
        const sens = this.app.save.data.settings.sens;
        this.ball.tx += dx * this.rig.unitsPerPx * sens;
      }
      e.preventDefault();
    }, { passive: false });
    const up = (e) => { if (this.pointer && e.pointerId === this.pointer.id) this.pointer = null; };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  // ------------------------------------------------------------ chargement d'un niveau
  load(index, { shield = false } = {}) {
    this.showIndex = -1;
    const data = this.app.levels[index];
    this.meta = LEVEL_META[index];
    this.world = WORLDS[this.meta.world];
    if (this.view) this.view.dispose();
    this.L = Level.fromData(data);
    const app = this.app;
    this.view = new WorldView(app.renderer.q);
    this.scene = this.view.build(this.L, this.world, null);
    this.fx = new FX(this.scene, app.renderer.q); this.view.fx = this.fx;
    const skin = SKINS.find((s) => s.id === app.save.data.skins.equipped) || SKINS[0];
    if (this.ballView) this.ballView.dispose();
    this.ballView = new BallView(this.scene, skin, { ...app.renderer.q, world: this.world });
    this.ballView.floorY = (z) => this.L.floorY(z);
    app.renderer.prepare(this.scene);
    this.useShield = shield;
    this.checkpoint = null; this.usedCrown = false;
    this.got = new Set(); this.runStats = { diamonds: 0, stars: [0, 0, 0], secret: false }; this.bankedIds = new Set();
    this._spawn(0, 0);
    // pré-compilation des shaders pour éviter les saccades au premier affichage
    try { app.renderer.r.compile(this.scene, app.renderer.camera); } catch (e) {}
  }

  _spawn(row, x) {
    this.ball = newBall(this.L, row, x);
    if (this.useShield && !this.checkpoint) this.ball.shield = true;
    if (this.checkpoint && this.checkpoint.shield) this.ball.shield = true;
    this.view.resetCollected(this.checkpoint ? this.checkpoint.got : []);
    this.got = new Set(this.checkpoint ? this.checkpoint.got : []);
    if (this.checkpoint) { this.runStats.diamonds = this.checkpoint.diamonds; this.runStats.stars = [...this.checkpoint.stars]; }
    this.view.destroyed = this.ball.destroyed;
    this.view.relayout(this.ball.z);
    this.fx.clear(); this.ballView.resetTrail(); this.rig.reset();
    this.deadT = 0; this.winT = 0; this.botRow = -1; this.lastSec = null;
    this.state = 'ready';
    this.app.audio.stopSong(0.05);
    this.app.ui.hud.ready(this);
    this.ballView.update(this.ball, 0, null);
    this.rig.update(this.ball, this.L, 1 / 60, 'play', this.world);
    this.view.update(this.ball.t, this.ball, 1 / 60, this.ball.z);
  }

  _go() {
    const app = this.app;
    app.audio.unlock();
    app.audio.startSong(this.L.music, this.L.sections, this.ball.t);
    this.clockOffset = null;
    this.state = 'play';
    app.ui.hud.playing();
    app.save.data.stats.plays++; app.save.level(this.meta.id).plays = (app.save.level(this.meta.id).plays || 0) + 1; app.save.touch();
  }

  restart(fromCrown = false) {
    if (fromCrown && this.checkpoint) { this.usedCrown = true; this._spawn(this.checkpoint.row, this.checkpoint.x); }
    else { this.checkpoint = null; this.usedCrown = false; this.runStats = { diamonds: 0, stars: [0, 0, 0], secret: false }; this.bankedIds = new Set(); this._spawn(0, 0); }
  }

  pause() {
    if (this.state !== 'play') return false;
    this.state = 'paused'; this.app.audio.pause(); this.pointer = null;
    return true;
  }
  resume() {
    if (this.state !== 'paused') return;
    this.app.audio.resume().then(() => { this.state = 'play'; this.lastFrameSong = null; });
  }
  quit() { this.state = 'idle'; this.app.audio.stopSong(0.2); this.pointer = null; }

  // vitrine du menu : caméra en orbite lente au-dessus du niveau
  showcase(index) {
    if (this.showIndex !== index || !this.L || this.meta.index !== index) { this.load(index); this.showIndex = index; }
    this.app.audio.stopSong(0.3);
    this.state = 'showcase'; this.showT = 0;
  }
  _showcaseFrame(dt) {
    this.showT += dt;
    const L = this.L, cam = this.app.renderer.camera, b = this.ball;
    const t = 4 + this.showT, z = 3 + (this.showT * 1.2) % 40;
    if (this._lastShowZ != null && z < this._lastShowZ) this.view.relayout(z);
    this._lastShowZ = z;
    b.z = z; b.t = z / L.speed; b.x = 0; b.y = L.floorY(z);
    const a = this.showT * 0.12;
    const cy = this._cy = this._cy == null ? L.floorY(z) : this._cy + (L.floorY(z) - this._cy) * Math.min(1, dt * 3);
    cam.position.set(Math.sin(a * 2) * 2.4, cy + 3.7, -z + 7.2);
    cam.lookAt(Math.sin(a * 2) * 0.5, cy + 1.5, -z - 7);
    this.ballView.update(b, dt, this.fx, true);
    this.view.update(t, b, dt, z);
    this.fx.update(dt);
    this.app.renderer.render(this.scene, this.view.pulse * 0.2);
  }

  // ------------------------------------------------------------ boucle
  frame(dt) {
    const app = this.app;
    if (!this.L || this.state === 'idle') return false;
    if (this.state === 'showcase') { this._showcaseFrame(dt); return true; }
    const b = this.ball;
    if (this.state === 'play') {
      let target = app.audio.songTime();
      if (this.bot) this.bot.control(b);
      let delta = target - b.t;
      if (delta > 0.25) { delta = 0.25; } // décrochage audio : on rattrape sans téléporter
      if (delta > 0) {
        const opts = { events: true, control: this.bot ? (bb) => this.bot.control(bb) : null };
        step(this.L, b, delta, opts);
        this._events(b);
        this._collect(b);
        app.save.data.stats.rows += delta * this.L.speed;
      }
      app.ui.hud.progress(this.progress(), this.runStats, this.checkpoint);
      if (!b.alive) this._die();
      else if (b.won) this._win();
    } else if (this.state === 'dead') {
      this.deadT += dt;
      if (b.death === 'fall' || b.death === 'lava') { b.vy -= 25 * dt; b.y += b.vy * dt; b.z += this.L.speed * dt * 0.4; }
      if (this.deadT > 0.8 && !this.shownDefeat) { this.shownDefeat = true; app.ui.showDefeat(this); }
    } else if (this.state === 'won') {
      this.winT += dt;
      b.z += this.L.speed * dt * Math.max(0.15, 1 - this.winT * 0.5); b.t += dt;
      b.x += (this.L.off[Math.min(this.L.rows - 1, Math.floor(b.z))] - b.x) * Math.min(1, dt * 2);
      if (this.winT > 2.2 && !this.shownWin) { this.shownWin = true; app.ui.showVictory(this, this.result); }
    }
    const visible = !(this.state === 'dead' && b.death === 'hit');
    this.ballView.update(b, dt, this.state === 'play' ? this.fx : null, visible);
    const sec = this.view.sectionAt(Math.floor(b.z));
    if (sec !== this.lastSec) {
      // entrée dans une section intense : à-coup de caméra, flash et vibration, sur le temps fort
      if (this.lastSec && sec && sec.energy >= 3 && this.state === 'play') { this.rig.punch(1); this.app.ui.flash && this.app.ui.dropFlash(); this.app.haptics.tap(); }
      this.lastSec = sec;
    }
    this.rig.update(b, this.L, dt, this.state === 'dead' ? 'dead' : 'play', this.world, { kind: sec && sec.kind, mood: this.view.mood, pulse: this.view.pulse || 0 });
    this.view.update(this.state === 'paused' ? b.t : Math.max(b.t, 0), b, this.state === 'paused' ? 0 : dt, b.z);
    if (this.state !== 'paused') this.fx.update(dt);
    app.renderer.render(this.scene, this.view.pulse * 0.25 + this.view.mood * 0.08);
    return true;
  }

  progress() { return Math.max(0, Math.min(100, Math.floor((this.ball.z / this.L.finishRow) * 100))); }

  _events(b) {
    const app = this.app, A = app.audio, H = app.haptics;
    for (const e of b.events) {
      switch (e.type) {
        case 'jump': this.ballView.squash = -0.6; A.sfxPlay('jump'); app.save.data.stats.jumps++; H.tap(); break;
        case 'land': A.sfxPlay('land'); this.ballView.squash = 1; this.fx.burst(b.x, b.y + 0.05, -b.z, this.world.accent2, 10, 2, 0.4); break;
        case 'bounce': A.sfxPlay('bounce'); H.tap(); this.rig.hit(0.15); break;
        case 'portal': A.sfxPlay('portal'); app.save.data.stats.portals++; this.fx.burst(b.x, b.y + 0.4, -b.z, 0x9a7bff, 24, 3); break;
        case 'shieldbreak': A.sfxPlay('shieldbreak'); H.impact(); this.rig.hit(0.4); this.fx.shards(e.data.x, this.L.hgt[e.data.r], -(e.data.r + 0.5), this.world.obstacle, 16); app.save.data.stats.shieldsUsed++; app.ui.hud.toast('Bouclier brisé !'); break;
      }
    }
    b.events.length = 0;
  }

  _collect(b) {
    const L = this.L, app = this.app;
    const r0 = Math.floor(b.z) - 1, r1 = Math.floor(b.z) + 4;
    const magnet = b.t < b.magnetUntil;
    for (const it of L.items) {
      if (it.r < r0) continue; if (it.r > r1) break;
      if (this.got.has(it.id)) continue;
      const dx = it.x - b.x, dz = it.z - b.z, dy = (L.floorY(it.z) + it.y) - (b.y + 0.3);
      const d2 = dx * dx + dz * dz;
      const reach = it.k === 'diamond' && magnet ? 2.6 : 0.62;
      if (it.k === 'diamond' && magnet && d2 < reach * reach) it.pull = Math.min(1, (it.pull || 0) + 0.25);
      if (d2 < (magnet && it.k === 'diamond' ? 0.5 : 0.62 * 0.62) && Math.abs(dy) < 1.0 || (it.pull >= 1)) {
        this.got.add(it.id); this.view.markCollected(it);
        const y = L.floorY(it.z) + it.y;
        switch (it.k) {
          case 'diamond': this.runStats.diamonds++; app.audio.sfxPlay('diamond'); this.fx.burst(it.x, y, -it.z, 0x7ff0ff, 8, 2.2, 0.5); break;
          case 'star': { const i = L.items.filter((x) => x.k === 'star').indexOf(it); this.runStats.stars[i] = 1; app.audio.sfxPlay('star'); this.fx.burst(it.x, y, -it.z, 0xffd34a, 26, 3.5); app.haptics.tap(); app.ui.hud.pop('stars'); break; }
          case 'crown': {
            app.audio.sfxPlay('crown'); this.fx.burst(it.x, y, -it.z, 0xffd34a, 30, 4); app.haptics.tap();
            this.checkpoint = { row: it.r, x: it.x, got: [...this.got], shield: b.shield, diamonds: this.runStats.diamonds, stars: [...this.runStats.stars] };
            app.ui.hud.pop('crowns'); break;
          }
          case 'magnet': b.magnetUntil = b.t + 7; app.audio.sfxPlay('bonus'); app.ui.hud.toast('Aimant à diamants !'); this.fx.burst(it.x, y, -it.z, 0xff3b4a, 20, 3); break;
          case 'shield': b.shield = true; app.audio.sfxPlay('bonus'); app.ui.hud.toast('Bouclier !'); this.fx.burst(it.x, y, -it.z, 0x7fd0ff, 20, 3); break;
          case 'secret': this.runStats.secret = true; app.audio.sfxPlay('secret'); app.ui.hud.toast('✦ Objet secret découvert !'); this.fx.burst(it.x, y, -it.z, 0xff66ff, 40, 4); app.haptics.impact(); break;
        }
      }
    }
  }

  _die() {
    const app = this.app, b = this.ball;
    this.state = 'dead'; this.shownDefeat = false; this.deadT = 0;
    app.audio.stopSong(0.15);
    app.audio.sfxPlay(b.death === 'hit' ? 'crash' : 'fall');
    setTimeout(() => app.audio.sfxPlay('lose'), 600);
    app.haptics.impact(true);
    if (b.death === 'hit') { this.fx.shards(b.x, b.y, -b.z, SKINS.find((s) => s.id === app.save.data.skins.equipped).trail, 28); this.fx.burst(b.x, b.y + 0.3, -b.z, 0xffffff, 30, 5); this.rig.hit(0.9); }
    if (b.death === 'lava') { this.fx.burst(b.x, b.y + 0.2, -b.z, 0xff6a1a, 40, 4); }
    b.vy = b.death === 'fall' ? b.vy : 0;
    const p = this.progress();
    const lv = app.save.level(this.meta.id);
    this.newBest = p > (lv.best || 0);
    lv.best = Math.max(lv.best || 0, p);
    app.save.data.stats.deaths++;
    this._bank(false);
    app.checkAchievements();
    app.save.touch();
  }

  _win() {
    const app = this.app, lv = app.save.level(this.meta.id);
    this.state = 'won'; this.shownWin = false; this.winT = 0;
    app.audio.stopSong(2.0);
    setTimeout(() => app.audio.sfxPlay('win'), 150);
    app.haptics.impact();
    this.fx.confetti(this.ball.x, this.ball.y, -this.ball.z - 4);
    const first = !lv.done;
    const starsBefore = (lv.stars || [0, 0, 0]).reduce((a, b) => a + b, 0);
    lv.done = true; lv.best = 100; lv.wins = (lv.wins || 0) + 1;
    lv.stars = [0, 1, 2].map((i) => ((lv.stars || [])[i] || this.runStats.stars[i]) ? 1 : 0);
    const starsAfter = lv.stars.reduce((a, b) => a + b, 0);
    const gotSecret = this.runStats.secret && !lv.secret;
    if (this.runStats.secret) lv.secret = true;
    const next = app.save.level(LEVEL_META[Math.min(19, this.meta.index + 1)].id); next.unlocked = true;
    const s = app.save.data.stats; s.wins++; s.stars += starsAfter - starsBefore; if (gotSecret) s.secrets++;
    const bonus = 50 + 25 * this.runStats.stars.reduce((a, b) => a + b, 0) + (first ? 100 : 0) + (gotSecret ? 150 : 0);
    this.result = { first, bonus, diamonds: this.runStats.diamonds, stars: this.runStats.stars, totalStars: lv.stars, secret: this.runStats.secret, noCrown: !this.usedCrown };
    this._bank(true, bonus);
    if (!this.usedCrown) app.unlock('no_crown');
    if (this.meta.tier === 4) app.unlock('extreme');
    if (starsAfter === 3) app.unlock('perfect');
    app.checkAchievements();
    app.save.touch(); app.save.flush();
  }

  // dépôt des diamants gagnés : chaque diamant n'est compté qu'une fois par tentative
  _bank(win, bonus = 0) {
    let d = 0;
    for (const it of this.L.items) if (it.k === 'diamond' && this.got.has(it.id) && !this.bankedIds.has(it.id)) { this.bankedIds.add(it.id); d++; }
    this.app.save.data.diamonds += d + bonus; this.app.save.data.stats.diamonds += d;
    this.lastBanked = d;
  }
}
