// Sauvegarde locale versionnée, avec une interface d'adaptateur prête pour une sauvegarde cloud.
const KEY = 'lumiroll.save.v1';

export const DEFAULT_SAVE = () => ({
  v: 1,
  diamonds: 0,
  shields: 1,
  levels: {},                 // id -> { unlocked, best, done, stars:[0,0,0], secret, plays, wins, crowns }
  skins: { owned: ['classic'], equipped: 'classic' },
  settings: { music: 0.8, sfx: 0.9, vibe: true, quality: 'auto', fps: 60, sens: 1.0 },
  ach: {},
  stats: { plays: 0, wins: 0, deaths: 0, diamonds: 0, rows: 0, seconds: 0, stars: 0, secrets: 0, jumps: 0, portals: 0, shieldsUsed: 0 },
  updatedAt: 0,
});

// Adaptateur local (localStorage / WebView native)
export const LocalAdapter = {
  async load() { try { const s = localStorage.getItem(KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; } },
  async save(data) { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} },
};

// Adaptateur Capacitor Preferences si disponible (stockage natif persistant)
export const NativeAdapter = {
  available() { return !!(window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Preferences); },
  async load() { const r = await window.Capacitor.Plugins.Preferences.get({ key: KEY }); return r && r.value ? JSON.parse(r.value) : null; },
  async save(data) { await window.Capacitor.Plugins.Preferences.set({ key: KEY, value: JSON.stringify(data) }); },
};

// Fusion pour une future synchronisation cloud : on garde le meilleur de chaque côté.
export function mergeSaves(a, b) {
  const out = JSON.parse(JSON.stringify(a.updatedAt >= b.updatedAt ? a : b));
  const other = out === a ? b : a;
  for (const id in other.levels) {
    const L = out.levels[id] || (out.levels[id] = {}), O = other.levels[id];
    L.unlocked = L.unlocked || O.unlocked; L.done = L.done || O.done; L.secret = L.secret || O.secret;
    L.best = Math.max(L.best || 0, O.best || 0);
    L.stars = [0, 1, 2].map((i) => ((L.stars || [])[i] || (O.stars || [])[i]) ? 1 : 0);
  }
  out.skins.owned = [...new Set([...out.skins.owned, ...other.skins.owned])];
  for (const k in other.ach) out.ach[k] = out.ach[k] || other.ach[k];
  return out;
}

export class SaveManager {
  constructor() { this.data = DEFAULT_SAVE(); this._t = null; this.adapters = [LocalAdapter]; }
  async init() {
    if (NativeAdapter.available()) this.adapters.unshift(NativeAdapter);
    let loaded = null;
    for (const a of this.adapters) { try { loaded = await a.load(); } catch (e) {} if (loaded) break; }
    if (loaded && loaded.v === 1) {
      const d = DEFAULT_SAVE();
      this.data = { ...d, ...loaded, settings: { ...d.settings, ...loaded.settings }, stats: { ...d.stats, ...loaded.stats }, skins: { ...d.skins, ...loaded.skins } };
    }
    this.level('L01').unlocked = true;
    return this.data;
  }
  level(id) { return this.data.levels[id] || (this.data.levels[id] = { unlocked: false, best: 0, done: false, stars: [0, 0, 0], secret: false, plays: 0, wins: 0 }); }
  touch() { this.data.updatedAt = Date.now(); clearTimeout(this._t); this._t = setTimeout(() => this.flush(), 400); }
  async flush() { clearTimeout(this._t); for (const a of this.adapters) { try { await a.save(this.data); } catch (e) {} } }
  reset() { this.data = DEFAULT_SAVE(); this.level('L01').unlocked = true; this.flush(); }
}
