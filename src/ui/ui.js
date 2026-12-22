// Interface tactile : menus, sélection des niveaux, boutique, collection, succès, stats,
// paramètres, HUD, pause, victoire, défaite. Tout en DOM léger au-dessus du canvas.
import { WORLDS, LEVEL_META } from '../core/worlds.js';
import { TIERS } from '../core/constants.js';
import { SKINS } from '../render/ball.js';
import { ACHIEVEMENTS } from '../achievements.js';

const $ = (sel, root = document) => root.querySelector(sel);
const h = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const k in attrs) {
    if (k === 'class') e.className = attrs[k];
    else if (k === 'style') e.style.cssText = attrs[k];
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), attrs[k]);
    else if (k === 'html') e.innerHTML = attrs[k];
    else e.setAttribute(k, attrs[k]);
  }
  for (const c of kids.flat()) if (c != null) e.append(c.nodeType ? c : document.createTextNode(c));
  return e;
};
const hex = (n) => '#' + n.toString(16).padStart(6, '0');
const DIA = '<svg class="ico" viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 12L2 9z" fill="#7ff0ff"/><path d="M2 9h20M8 3l4 18 4-18" stroke="#2aa8d8" stroke-width="1.2" fill="none"/></svg>';
const STAR = (on) => `<svg class="ico star ${on ? 'on' : ''}" viewBox="0 0 24 24"><path d="M12 2l3 7 7 .6-5.4 4.7 1.7 7.2L12 17.8 5.7 21.5l1.7-7.2L2 9.6 9 9z"/></svg>`;
const CROWN = (on) => `<svg class="ico crown ${on ? 'on' : ''}" viewBox="0 0 24 24"><path d="M3 18l-1-11 6 5 4-7 4 7 6-5-1 11z"/></svg>`;
const LOCK = '<svg class="ico" viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="11" rx="2" fill="currentColor"/><path d="M8 10V7a4 4 0 018 0v3" stroke="currentColor" stroke-width="2.4" fill="none"/></svg>';

export class UI {
  constructor(app) {
    this.app = app;
    this.root = $('#ui');
    this.screens = {};
    this.hud = new HUD(this);
    this._buildAll();
    // tap fantôme : on ignore les taps qui arrivent juste après un changement d'écran
    this.lockUntil = 0;
    document.addEventListener('click', (e) => { if (performance.now() < this.lockUntil) { e.stopPropagation(); e.preventDefault(); } }, true);
  }

  // bouton avec son, et protection contre les glissés accidentels
  btn(label, cls, fn) {
    const b = h('button', { class: 'btn ' + (cls || '') });
    b.innerHTML = label;
    let sx = 0, sy = 0, moved = false;
    b.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; moved = false; });
    b.addEventListener('pointermove', (e) => { if (Math.hypot(e.clientX - sx, e.clientY - sy) > 14) moved = true; });
    b.addEventListener('click', (e) => { if (moved) return; this.app.audio.unlock(); this.app.audio.sfxPlay(cls && cls.includes('back') ? 'back' : 'click'); this.app.haptics.tick(); fn && fn(e); });
    return b;
  }

  show(name) {
    for (const k in this.screens) this.screens[k].classList.toggle('on', k === name);
    this.current = name;
    this.lockUntil = performance.now() + 250;
    if (this['refresh_' + name]) this['refresh_' + name]();
  }

  _screen(name, cls = '') { const s = h('div', { class: 'screen ' + cls, id: 's-' + name }); this.root.append(s); this.screens[name] = s; return s; }

  topbar(title, back = 'menu') {
    return h('div', { class: 'topbar' },
      this.btn('<svg class="ico" viewBox="0 0 24 24"><path d="M15 4l-8 8 8 8" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/></svg>', 'icon back', () => this.show(back)),
      h('h2', {}, title),
      h('div', { class: 'pill dia', html: DIA + '<span class="dcount">0</span>' }));
  }
  refreshCounters() { const d = this.app.save.data.diamonds; this.root.querySelectorAll('.dcount').forEach((e) => e.textContent = d.toLocaleString('fr-FR')); }

  _buildAll() {
    // --------------------------------------------- menu principal
    const m = this._screen('menu', 'menu');
    m.append(
      h('div', { class: 'menu-top' }, h('div', { class: 'pill dia', html: DIA + '<span class="dcount">0</span>' }),
        this.btn('<svg class="ico" viewBox="0 0 24 24"><path d="M12 8a4 4 0 100 8 4 4 0 000-8zm8.6 5.5l1.9 1.5-2 3.4-2.3-.9a8 8 0 01-2 1.2L16 21h-4l-.3-2.3a8 8 0 01-2-1.2l-2.3.9-2-3.4 1.9-1.5a8 8 0 010-2.3L5.4 9.7l2-3.4 2.3.9a8 8 0 012-1.2L12 3h4l.3 2.3a8 8 0 012 1.2l2.3-.9 2 3.4-1.9 1.5a8 8 0 010 2.3z" fill="currentColor" transform="translate(-2 0)"/></svg>', 'icon', () => this.show('settings'))),
      h('div', { class: 'logo' }, h('span', { class: 'l1' }, 'LUMI'), h('span', { class: 'l2' }, 'ROLL'), h('div', { class: 'tag' }, 'Roule au rythme. Esquive. Brille.')),
      h('div', { class: 'menu-main' },
        this.btn('<span class="play-tri"></span>JOUER', 'big primary', () => this.app.playNext()),
        h('div', { class: 'menu-sub', id: 'menu-next' })),
      h('div', { class: 'menu-grid' },
        this.btn(ICON.levels + '<span>Niveaux</span>', 'tile', () => this.show('levels')),
        this.btn(ICON.balls + '<span>Balles</span>', 'tile', () => this.show('balls')),
        this.btn(ICON.shop + '<span>Boutique</span>', 'tile', () => this.show('shop')),
        this.btn(ICON.trophy + '<span>Succès</span>', 'tile', () => this.show('achievements')),
        this.btn(ICON.stats + '<span>Stats</span>', 'tile', () => this.show('stats'))),
    );

    // --------------------------------------------- niveaux
    const lv = this._screen('levels');
    lv.append(this.topbar('Niveaux'), h('div', { class: 'scroller', id: 'level-list' }));

    // --------------------------------------------- détail du niveau (modale)
    const d = this._screen('detail', 'modal');
    d.append(h('div', { class: 'card', id: 'detail-card' }));

    // --------------------------------------------- balles
    const b = this._screen('balls');
    b.append(this.topbar('Balles'), h('div', { class: 'scroller grid', id: 'ball-list' }));

    // --------------------------------------------- boutique
    const sh = this._screen('shop');
    sh.append(this.topbar('Boutique'), h('div', { class: 'scroller grid', id: 'shop-list' }));

    // --------------------------------------------- succès
    const a = this._screen('achievements');
    a.append(this.topbar('Succès'), h('div', { class: 'scroller list', id: 'ach-list' }));

    // --------------------------------------------- stats
    const st = this._screen('stats');
    st.append(this.topbar('Statistiques'), h('div', { class: 'scroller list', id: 'stat-list' }));

    // --------------------------------------------- paramètres
    const se = this._screen('settings');
    se.append(this.topbar('Paramètres'), h('div', { class: 'scroller list', id: 'set-list' }));

    // --------------------------------------------- jeu
    const g = this._screen('game', 'game');
    g.append(this.hud.el);

    // --------------------------------------------- pause
    const p = this._screen('pause', 'modal');
    p.append(h('div', { class: 'card center' }, h('h1', {}, 'Pause'), h('div', { class: 'sub', id: 'pause-sub' }),
      h('div', { class: 'col' },
        this.btn('Continuer', 'big primary', () => this.resumeCountdown()),
        this.btn('Recommencer', 'big', () => { this.app.game.restart(false); this.show('game'); }),
        this.btn('Quitter le niveau', 'big ghost', () => { this.app.game.quit(); this.app.toMenu('levels'); })),
      h('div', { class: 'row', id: 'pause-toggles' })));

    // --------------------------------------------- défaite / victoire
    this._screen('defeat', 'modal').append(h('div', { class: 'card center', id: 'defeat-card' }));
    this._screen('victory', 'modal').append(h('div', { class: 'card center', id: 'victory-card' }));

    // --------------------------------------------- compte à rebours
    this.count = h('div', { class: 'countdown' }); this.root.append(this.count);
    this.toastEl = h('div', { class: 'ach-toast' }); this.root.append(this.toastEl);
  }

  // ======================================================= rafraîchissements
  refresh_menu() {
    this.refreshCounters();
    const i = this.app.nextLevelIndex(), meta = LEVEL_META[i], w = WORLDS[meta.world], lv = this.app.save.level(meta.id);
    $('#menu-next').innerHTML = `<b>${meta.index + 1}. ${meta.name}</b> · ${w.name} · ${TIERS[meta.tier]} ${lv.best ? `· record ${lv.best}%` : ''}`;
    this.app.showcase(i);
  }

  refresh_levels() {
    this.refreshCounters();
    const list = $('#level-list'); list.innerHTML = '';
    const S = this.app.save;
    WORLDS.forEach((w, wi) => {
      const sec = h('div', { class: 'world', style: `--a:${hex(w.accent)};--b:${hex(w.sky[0])};--c:${hex(w.sky[1])}` },
        h('div', { class: 'world-head' }, h('b', {}, `Monde ${wi + 1} · ${w.name}`), h('span', {}, w.desc)));
      const row = h('div', { class: 'world-levels' });
      LEVEL_META.filter((m) => m.world === wi).forEach((meta) => {
        const L = S.level(meta.id);
        const stars = (L.stars || [0, 0, 0]).map((s) => STAR(s)).join('');
        const th = (window.__THUMBS || [])[meta.index];
        const card = this.btn(`${th ? `<div class="lc-img" style="background-image:url(${th})"></div>` : ''}
          <div class="lc-num">${meta.index + 1}</div>
          <div class="lc-name">${meta.name}</div>
          <div class="lc-tier t${meta.tier}">${TIERS[meta.tier]}</div>
          <div class="lc-bar"><i style="width:${L.best || 0}%"></i></div>
          <div class="lc-foot">${L.unlocked ? `<span>${L.best || 0}%</span><span class="stars">${stars}</span>` : `<span class="locked">${LOCK} Verrouillé</span>`}${L.secret ? '<span class="secret">✦</span>' : ''}</div>`,
          'lcard' + (L.unlocked ? '' : ' lock') + (L.done ? ' done' : ''), () => this.openDetail(meta.index));
        row.append(card);
      });
      sec.append(row); list.append(sec);
    });
  }

  openDetail(i) {
    const meta = LEVEL_META[i], w = WORLDS[meta.world], S = this.app.save, L = S.level(meta.id);
    const card = $('#detail-card'); card.innerHTML = '';
    card.style.setProperty('--a', hex(w.accent));
    const data = this.app.levels[i];
    const nDia = data.items.filter((x) => x.k === 'diamond').length;
    const dur = Math.round(data.finishRow / (meta.bpm * 4 / 60));
    const shieldOn = { v: false };
    const th = (window.__THUMBS || [])[i];
    if (th) card.append(h('div', { class: 'detail-img', style: `background-image:url(${th})` }));
    card.append(
      h('div', { class: 'detail-head' }, h('div', { class: 'lc-num big' }, String(i + 1)), h('div', {}, h('h1', {}, meta.name), h('div', { class: 'sub' }, `Monde ${meta.world + 1} · ${w.name} · `, h('span', { class: 'lc-tier t' + meta.tier }, TIERS[meta.tier])))),
      h('div', { class: 'detail-stats', html: `
        <div><small>Record</small><b>${L.best || 0}%</b></div>
        <div><small>Étoiles</small><b class="stars">${(L.stars || [0, 0, 0]).map((s) => STAR(s)).join('')}</b></div>
        <div><small>Diamants</small><b>${DIA} ${nDia}</b></div>
        <div><small>Durée</small><b>${Math.floor(dur / 60)}:${String(dur % 60).padStart(2, '0')}</b></div>
        <div><small>Tempo</small><b>${meta.bpm} bpm</b></div>
        <div><small>Secret</small><b>${L.secret ? '✦ trouvé' : '?'}</b></div>` }),
    );
    const actions = h('div', { class: 'row' });
    if (L.unlocked) {
      if (S.data.shields > 0) {
        const t = this.btn(`🛡 Bouclier de départ (${S.data.shields})`, 'toggle', () => { shieldOn.v = !shieldOn.v; t.classList.toggle('on', shieldOn.v); });
        actions.append(t);
      }
      actions.append(this.btn('<span class="play-tri"></span>JOUER', 'big primary', () => this.app.startLevel(i, { shield: shieldOn.v })));
    } else {
      const cost = 400;
      actions.append(h('div', { class: 'sub' }, 'Terminez le niveau précédent pour le débloquer.'));
      actions.append(this.btn(`Débloquer · ${DIA} ${cost}`, 'big' + (S.data.diamonds >= cost ? ' primary' : ' disabled'), () => {
        if (S.data.diamonds < cost) { this.app.audio.sfxPlay('error'); return; }
        S.data.diamonds -= cost; L.unlocked = true; S.touch(); this.app.audio.sfxPlay('buy'); this.openDetail(i); this.refresh_levels();
      }));
    }
    card.append(actions, this.btn('Fermer', 'ghost back', () => this.show('levels')));
    this.show('detail');
  }

  refresh_balls() {
    this.refreshCounters();
    const list = $('#ball-list'); list.innerHTML = '';
    const S = this.app.save;
    for (const s of SKINS) {
      const owned = S.data.skins.owned.includes(s.id), eq = S.data.skins.equipped === s.id;
      const secret = s.price < 0;
      const avail = secret ? S.data.stats.secrets >= 10 : true;
      let action;
      if (eq) action = '<span class="badge">Équipée</span>';
      else if (owned) action = '<span class="badge ghost">Équiper</span>';
      else if (secret) action = `<span class="badge ${avail ? '' : 'ghost'}">${avail ? 'Débloquer' : `✦ ${S.data.stats.secrets}/10`}</span>`;
      else action = `<span class="badge price">${DIA} ${s.price}</span>`;
      list.append(this.btn(`<img src="${this.app.preview(s.id)}" alt=""><b>${s.name}</b><small>${s.desc}</small>${action}`, 'bcard' + (eq ? ' eq' : ''), () => {
        if (owned) { S.data.skins.equipped = s.id; S.touch(); this.refresh_balls(); return; }
        if (secret) { if (!avail) { this.app.audio.sfxPlay('error'); return; } S.data.skins.owned.push(s.id); S.data.skins.equipped = s.id; S.touch(); this.app.audio.sfxPlay('buy'); this.refresh_balls(); this.app.checkAchievements(); return; }
        if (S.data.diamonds < s.price) { this.app.audio.sfxPlay('error'); this.flash(`Il manque ${s.price - S.data.diamonds} diamants`); return; }
        this.confirm(`Acheter la balle ${s.name} pour ${s.price} diamants ?`, () => {
          S.data.diamonds -= s.price; S.data.skins.owned.push(s.id); S.data.skins.equipped = s.id; S.touch(); this.app.audio.sfxPlay('buy'); this.refresh_balls(); this.app.checkAchievements();
        });
      }));
    }
  }

  refresh_shop() {
    this.refreshCounters();
    const list = $('#shop-list'); list.innerHTML = '';
    const S = this.app.save;
    const offers = [
      { icon: '🛡', name: '3 boucliers', desc: 'Encaissent un choc. À activer au départ d’un niveau.', price: 150, buy: () => { S.data.shields += 3; } },
      { icon: '🛡', name: '10 boucliers', desc: 'Le pack des intrépides.', price: 420, buy: () => { S.data.shields += 10; } },
      { icon: '🔓', name: 'Débloquer le niveau suivant', desc: 'Accédez au prochain niveau verrouillé.', price: 400, can: () => LEVEL_META.some((m) => !S.level(m.id).unlocked), buy: () => { const m = LEVEL_META.find((m) => !S.level(m.id).unlocked); if (m) S.level(m.id).unlocked = true; } },
    ];
    list.append(h('div', { class: 'shop-head' }, h('b', {}, 'Tous les achats se font avec des diamants gagnés en jouant.'), h('small', {}, ` Boucliers en stock : ${S.data.shields}`)));
    for (const o of offers) {
      const can = !o.can || o.can();
      list.append(this.btn(`<div class="sicon">${o.icon}</div><b>${o.name}</b><small>${o.desc}</small><span class="badge price">${DIA} ${o.price}</span>`, 'bcard' + (can ? '' : ' disabled'), () => {
        if (!can || S.data.diamonds < o.price) { this.app.audio.sfxPlay('error'); if (can) this.flash(`Il manque ${o.price - S.data.diamonds} diamants`); return; }
        this.confirm(`Acheter « ${o.name} » pour ${o.price} diamants ?`, () => { S.data.diamonds -= o.price; o.buy(); S.touch(); this.app.audio.sfxPlay('buy'); this.refresh_shop(); });
      }));
    }
    list.append(this.btn(`<div class="sicon">${ICON.balls}</div><b>Balles</b><small>8 balles à collectionner + 1 secrète</small><span class="badge ghost">Voir</span>`, 'bcard', () => this.show('balls')));
  }

  refresh_achievements() {
    this.refreshCounters();
    const list = $('#ach-list'); list.innerHTML = '';
    const S = this.app.save;
    const done = Object.keys(S.data.ach).length;
    list.append(h('div', { class: 'shop-head' }, h('b', {}, `${done} / ${ACHIEVEMENTS.length} succès`)));
    for (const a of ACHIEVEMENTS) {
      const got = !!S.data.ach[a.id];
      const [cur, max] = a.progress ? a.progress(S.data) : [got ? 1 : 0, 1];
      list.append(h('div', { class: 'achrow' + (got ? ' got' : ''), html: `<div class="aico">${got ? '🏆' : '🔒'}</div><div class="atext"><b>${a.name}</b><small>${a.desc}</small><div class="lc-bar"><i style="width:${Math.min(100, cur / max * 100)}%"></i></div></div><div class="areward">${DIA} ${a.reward}</div>` }));
    }
  }

  refresh_stats() {
    this.refreshCounters();
    const s = this.app.save.data.stats, S = this.app.save;
    const done = LEVEL_META.filter((m) => S.level(m.id).done).length;
    const stars = LEVEL_META.reduce((a, m) => a + (S.level(m.id).stars || []).reduce((x, y) => x + y, 0), 0);
    const rows = [
      ['Niveaux terminés', `${done} / 20`], ['Étoiles', `${stars} / 60`], ['Objets secrets', `${s.secrets} / 20`],
      ['Parties jouées', s.plays], ['Victoires', s.wins], ['Chutes et chocs', s.deaths],
      ['Diamants collectés', s.diamonds], ['Distance parcourue', `${Math.round(s.rows).toLocaleString('fr-FR')} m`],
      ['Temps de jeu', `${Math.floor(s.seconds / 60)} min`], ['Sauts', s.jumps], ['Portails traversés', s.portals], ['Boucliers brisés', s.shieldsUsed],
    ];
    const list = $('#stat-list'); list.innerHTML = '';
    for (const [k, v] of rows) list.append(h('div', { class: 'statrow' }, h('span', {}, k), h('b', {}, String(v))));
  }

  refresh_settings() {
    this.refreshCounters();
    const S = this.app.save, st = S.data.settings;
    const list = $('#set-list'); list.innerHTML = '';
    const slider = (label, key, min, max, step, fmt) => {
      const val = h('b', {}, fmt(st[key]));
      const inp = h('input', { type: 'range', min, max, step, value: st[key] });
      inp.addEventListener('input', () => { st[key] = +inp.value; val.textContent = fmt(st[key]); this.app.applySettings(); S.touch(); });
      return h('div', { class: 'setrow' }, h('span', {}, label), inp, val);
    };
    const seg = (label, key, opts) => {
      const box = h('div', { class: 'seg' });
      for (const [v, t] of opts) box.append(this.btn(t, st[key] === v ? 'on' : '', () => { st[key] = v; this.app.applySettings(true); S.touch(); this.refresh_settings(); }));
      return h('div', { class: 'setrow' }, h('span', {}, label), box);
    };
    const pct = (v) => Math.round(v * 100) + '%';
    list.append(
      slider('Musique', 'music', 0, 1, 0.05, pct),
      slider('Effets sonores', 'sfx', 0, 1, 0.05, pct),
      slider('Sensibilité du glissé', 'sens', 0.5, 1.8, 0.05, (v) => v.toFixed(2) + '×'),
      seg('Vibrations', 'vibe', [[true, 'Oui'], [false, 'Non']]),
      seg('Qualité graphique', 'quality', [['auto', 'Auto'], ['low', 'Basse'], ['medium', 'Moyenne'], ['high', 'Haute'], ['ultra', 'Ultra']]),
      seg('Images par seconde', 'fps', [[60, 'Max (60-120)'], [30, '30 (économie)']]),
      h('div', { class: 'setrow info' }, h('span', {}, 'Qualité actuelle'), h('b', {}, this.app.renderer.q.name + (st.quality === 'auto' ? ' (auto)' : ''))),
      h('div', { class: 'setrow' }, h('span', {}, 'Progression'), this.btn('Réinitialiser', 'danger', () => this.confirm('Effacer toute la progression ? Cette action est définitive.', () => { S.reset(); this.app.applySettings(true); this.show('menu'); }))),
      h('div', { class: 'credits' }, 'Lumiroll · jeu, niveaux, graphismes, musiques et sons originaux générés par le code du jeu.'),
    );
  }

  // ======================================================= jeu
  showPause() {
    $('#pause-sub').textContent = `${this.app.game.meta.name} · ${this.app.game.progress()}%`;
    const t = $('#pause-toggles'); t.innerHTML = '';
    const st = this.app.save.data.settings;
    t.append(this.btn(st.music > 0 ? '♪ Musique : oui' : '♪ Musique : non', 'toggle' + (st.music > 0 ? ' on' : ''), () => { st.music = st.music > 0 ? 0 : 0.8; this.app.applySettings(); this.showPause(); }));
    t.append(this.btn(st.vibe ? '📳 Vibrations : oui' : '📳 Vibrations : non', 'toggle' + (st.vibe ? ' on' : ''), () => { st.vibe = !st.vibe; this.app.save.touch(); this.showPause(); }));
    if (this.current !== 'pause') this.show('pause');
  }

  resumeCountdown() {
    this.show('game');
    let n = 3;
    const tick = () => {
      if (this.app.game.state !== 'paused') { this.count.classList.remove('on'); return; }
      if (n === 0) { this.count.classList.remove('on'); this.app.audio.sfxPlay('go'); this.app.game.resume(); return; }
      this.count.textContent = n; this.count.classList.remove('on'); void this.count.offsetWidth; this.count.classList.add('on');
      this.app.audio.ensure(); this.app.audio.resume().then(() => { this.app.audio.sfxPlay('count'); this.app.audio.pause(); });
      n--; setTimeout(tick, 600);
    };
    tick();
  }

  showDefeat(game) {
    const lv = this.app.save.level(game.meta.id), p = game.progress();
    const card = $('#defeat-card'); card.innerHTML = '';
    const why = { hit: 'Collision !', fall: 'Chute dans le vide', lava: 'Brûlé par la lave' }[game.ball.death] || 'Perdu';
    card.append(
      h('div', { class: 'sub' }, why),
      h('div', { class: 'bigpct' }, `${p}%`),
      h('div', { class: 'sub' }, game.newBest ? h('span', { class: 'newbest' }, '★ Nouveau record !') : `Record : ${lv.best}%`),
      h('div', { class: 'lc-bar wide' }, h('i', { style: `width:${p}%` }), h('em', { style: `left:${lv.best}%` })),
      h('div', { class: 'row gains', html: `${DIA} +${game.lastBanked || 0}` }),
    );
    const row = h('div', { class: 'col' });
    if (game.checkpoint) row.append(this.btn(`${CROWN(true)} Reprendre à la couronne`, 'big primary', () => { game.restart(true); this.show('game'); }));
    row.append(this.btn('Recommencer', 'big' + (game.checkpoint ? '' : ' primary'), () => { game.restart(false); this.show('game'); }));
    row.append(this.btn('Niveaux', 'big ghost', () => { game.quit(); this.app.toMenu('levels'); }));
    card.append(row);
    this.show('defeat');
  }

  showVictory(game, res) {
    const card = $('#victory-card'); card.innerHTML = '';
    const nextI = game.meta.index + 1;
    card.append(
      h('div', { class: 'sub' }, `${game.meta.name} · ${WORLDS[game.meta.world].name}`),
      h('h1', { class: 'win' }, 'Niveau terminé !'),
      h('div', { class: 'stars big', html: res.stars.map((s, i) => `<span style="animation-delay:${0.2 + i * 0.25}s">${STAR(s)}</span>`).join('') }),
      h('div', { class: 'row gains', html: `<span>${DIA} +${res.diamonds} diamants</span><span>+${res.bonus} bonus</span>${res.secret ? '<span>✦ secret</span>' : ''}${res.first ? '<span>Première victoire !</span>' : ''}` }),
    );
    const row = h('div', { class: 'row' });
    if (nextI < 20) row.append(this.btn('Niveau suivant ›', 'big primary', () => this.app.startLevel(nextI)));
    row.append(this.btn('Rejouer', 'big', () => { game.restart(false); this.show('game'); }));
    row.append(this.btn('Niveaux', 'big ghost', () => { game.quit(); this.app.toMenu('levels'); }));
    card.append(row);
    if (nextI >= 20) card.append(h('div', { class: 'sub' }, 'Vous avez terminé Lumiroll ! Cherchez maintenant toutes les étoiles et les secrets.'));
    this.show('victory');
  }

  // ======================================================= dialogues
  confirm(text, yes) {
    const ov = h('div', { class: 'screen modal on confirm' });
    ov.append(h('div', { class: 'card center' }, h('p', {}, text), h('div', { class: 'row' },
      this.btn('Annuler', 'big ghost back', () => ov.remove()),
      this.btn('Confirmer', 'big primary', () => { ov.remove(); yes(); }))));
    this.root.append(ov);
  }
  flash(text) { this.hud.toast(text, true); }
  dropFlash() { const f = document.getElementById('flash'); if (!f) return; f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); }
  achievement(a) {
    this.toastEl.innerHTML = `<span>🏆</span><div><small>Succès débloqué</small><b>${a.name}</b></div><em>${DIA} +${a.reward}</em>`;
    this.toastEl.classList.remove('on'); void this.toastEl.offsetWidth; this.toastEl.classList.add('on');
  }
}

// ========================================================= HUD
class HUD {
  constructor(ui) {
    this.ui = ui;
    this.el = h('div', { class: 'hud' });
    this.dia = h('div', { class: 'pill dia', html: DIA + '<span>0</span>' });
    this.bar = h('div', { class: 'pbar' }, h('i'), h('em'));
    this.pct = h('div', { class: 'ppct' }, '0%');
    this.crowns = h('div', { class: 'crowns', html: CROWN(false).repeat(3) });
    this.stars = h('div', { class: 'hstars', html: STAR(0).repeat(3) });
    this.pauseBtn = ui.btn('<svg class="ico" viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor"/></svg>', 'icon pausebtn', () => { if (ui.app.game.pause()) ui.showPause(); });
    this.hint = h('div', { class: 'hint', html: '<div class="hand"></div><b>Glissez pour rouler</b><small>Touchez l’écran pour démarrer</small>' });
    this.toastBox = h('div', { class: 'toasts' });
    this.el.append(h('div', { class: 'hud-top' }, this.dia, h('div', { class: 'hud-mid' }, this.bar, h('div', { class: 'hud-sub' }, this.crowns, this.pct, this.stars)), this.pauseBtn), this.hint, this.toastBox);
  }
  ready(game) {
    const lv = this.ui.app.save.level(game.meta.id);
    this.bar.querySelector('em').style.left = (lv.best || 0) + '%';
    this.hint.classList.add('on');
    this.hint.querySelector('small').textContent = game.checkpoint ? 'Reprise à la couronne · touchez pour repartir' : `${game.meta.name} · touchez l’écran pour démarrer`;
    this.progress(game.progress(), game.runStats, game.checkpoint);
  }
  pop(n) { const e = this[n]; e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); }
  playing() { this.hint.classList.remove('on'); }
  progress(p, rs, cp) {
    if (p !== this._p) { this._p = p; this.bar.querySelector('i').style.width = p + '%'; this.pct.textContent = p + '%'; }
    if (rs.diamonds !== this._d) { this._d = rs.diamonds; this.dia.querySelector('span').textContent = rs.diamonds; this.dia.classList.remove('pop'); void this.dia.offsetWidth; this.dia.classList.add('pop'); }
    const sk = rs.stars.join('');
    if (sk !== this._s) { this._s = sk; this.stars.innerHTML = rs.stars.map((s) => STAR(s)).join(''); }
    const g = this.ui.app.game, crownsGot = g && g.L ? g.L.items.filter((i) => i.k === 'crown' && g.got.has(i.id)).length : 0;
    if (crownsGot !== this._c) { this._c = crownsGot; this.crowns.innerHTML = [0, 1, 2].map((i) => CROWN(i < crownsGot)).join(''); }
  }
  toast(text, warn) {
    const t = h('div', { class: 'toast' + (warn ? ' warn' : '') }, text);
    this.toastBox.append(t); setTimeout(() => t.remove(), 1700);
    if (this.toastBox.children.length > 3) this.toastBox.firstChild.remove();
  }
}

const ICON = {
  levels: '<svg class="ico" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="2" fill="currentColor"/><rect x="14" y="3" width="7" height="7" rx="2" fill="currentColor" opacity=".7"/><rect x="3" y="14" width="7" height="7" rx="2" fill="currentColor" opacity=".7"/><rect x="14" y="14" width="7" height="7" rx="2" fill="currentColor" opacity=".45"/></svg>',
  balls: '<svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="currentColor"/><path d="M3.5 10c5 2 12 2 17 0" stroke="#000" stroke-opacity=".35" stroke-width="2" fill="none"/></svg>',
  shop: '<svg class="ico" viewBox="0 0 24 24"><path d="M4 8h16l-1.5 12h-13z" fill="currentColor"/><path d="M8 8a4 4 0 018 0" stroke="currentColor" stroke-width="2.2" fill="none"/></svg>',
  trophy: '<svg class="ico" viewBox="0 0 24 24"><path d="M7 3h10v5a5 5 0 01-10 0z" fill="currentColor"/><path d="M7 5H3c0 4 2 5 4 5M17 5h4c0 4-2 5-4 5" stroke="currentColor" stroke-width="2" fill="none"/><rect x="10" y="13" width="4" height="4" fill="currentColor"/><rect x="7" y="17" width="10" height="3" rx="1" fill="currentColor"/></svg>',
  stats: '<svg class="ico" viewBox="0 0 24 24"><rect x="3" y="12" width="4" height="9" rx="1" fill="currentColor"/><rect x="10" y="6" width="4" height="15" rx="1" fill="currentColor"/><rect x="17" y="2" width="4" height="19" rx="1" fill="currentColor"/></svg>',
};
