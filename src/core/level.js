// Représentation d'exécution d'un niveau : dalles, hauteurs, décalages, obstacles, objets.
// Toutes les fonctions sont déterministes en fonction du temps de la chanson t (secondes).
import {
  W, HALF, T, RPB, BALL_R, charToTile, TILE_CHARS,
  CRUMBLE_LEAD, RISE_LEAD, RISE_DUR, BOOM_LEAD,
} from './constants.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- formes de collision
export const box = (cx, cy, cz, hx, hy, hz) => ({ k: 0, cx, cy, cz, hx, hy, hz });
export const cyl = (cx, cz, r, y0, y1) => ({ k: 1, cx, cz, r, y0, y1 });
export const seg = (ax, az, bx, bz, r, y0, y1) => ({ k: 2, ax, az, bx, bz, r, y0, y1 });

export function sphereHits(s, x, y, z, r) {
  if (s.k === 0) {
    const dx = Math.max(Math.abs(x - s.cx) - s.hx, 0);
    const dy = Math.max(Math.abs(y - s.cy) - s.hy, 0);
    const dz = Math.max(Math.abs(z - s.cz) - s.hz, 0);
    return dx * dx + dy * dy + dz * dz < r * r;
  }
  if (y + r < s.y0 || y - r > s.y1) return false;
  if (s.k === 1) {
    const dx = x - s.cx, dz = z - s.cz, rr = s.r + r;
    return dx * dx + dz * dz < rr * rr;
  }
  const ex = s.bx - s.ax, ez = s.bz - s.az;
  const l2 = ex * ex + ez * ez || 1e-6;
  const u = clamp(((x - s.ax) * ex + (z - s.az) * ez) / l2, 0, 1);
  const px = s.ax + ex * u - x, pz = s.az + ez * u - z, rr = s.r + r;
  return px * px + pz * pz < rr * rr;
}

// ---------------------------------------------------------------- définitions d'obstacles
// Chaque obstacle : { k: type, r: rangée, x: x monde, ...params }
// lethal : tue au contact ; reach : rangées couvertes (pour l'index spatial)
export const OBSTACLES = {
  block: {
    lethal: true, reach: (o) => [o.r, o.r],
    shapes(o, t, L) { const h = o.h || 0.8, y = L.hgt[o.r]; return [box(o.x, y + h / 2, o.r + 0.5, 0.42, h / 2, 0.42)]; },
  },
  wall: {
    lethal: true, reach: (o) => [o.r, o.r + (o.len || 1) - 1],
    shapes(o, t, L) { const n = o.len || 1, y = L.hgt[o.r]; return [box(o.x, y + 1.2, o.r + n / 2, 0.47, 1.2, n / 2 - 0.03)]; },
  },
  fakewall: { lethal: false, ghost: true, reach: (o) => [o.r, o.r], shapes: () => [] },
  pillar: {
    lethal: true, reach: (o) => [o.r, o.r],
    shapes(o, t, L) { const y = L.hgt[o.r]; return [cyl(o.x, o.r + 0.5, 0.32, y, y + 3)]; },
  },
  spikes: {
    lethal: true, reach: (o) => [o.r, o.r],
    shapes(o, t, L) { const y = L.hgt[o.r]; return [box(o.x, y + 0.2, o.r + 0.5, 0.36, 0.2, 0.36)]; },
  },
  barrier: { // barrière basse : x0..x1 (centres de colonnes)
    lethal: true, reach: (o) => [o.r, o.r],
    shapes(o, t, L) {
      const y = L.hgt[o.r], cx = (o.x0 + o.x1) / 2, hx = (o.x1 - o.x0) / 2 + 0.45;
      return [box(cx, y + 0.3, o.r + 0.5, hx, 0.3, 0.12)];
    },
  },
  hammer: { // marteau-pendule qui balaie la largeur
    lethal: true, reach: (o) => [o.r, o.r],
    angle(o, t) { return o.amp * Math.sin(TAU * t / o.per + o.ph); },
    shapes(o, t, L) {
      const y = L.hgt[o.r], a = this.angle(o, t), Lh = 2.9, py = y + 3.45;
      const hx = o.x + Lh * Math.sin(a), hy = py - Lh * Math.cos(a);
      return [box(hx, hy, o.r + 0.5, 0.42, 0.42, 0.3)];
    },
  },
  slider: { // bloc qui coulisse latéralement
    lethal: true, reach: (o) => [o.r, o.r],
    pos(o, t) { return o.x + o.amp * Math.sin(TAU * t / o.per + o.ph); },
    shapes(o, t, L) { const y = L.hgt[o.r]; return [box(this.pos(o, t), y + 0.4, o.r + 0.5, 0.44, 0.4, 0.42)]; },
  },
  door: { // portes qui s'ouvrent et se ferment autour de gx
    lethal: true, reach: (o) => [o.r, o.r],
    gap(o, t) { return 0.12 + 1.6 * (0.5 + 0.5 * Math.sin(TAU * t / o.per + o.ph)); },
    shapes(o, t, L) {
      const y = L.hgt[o.r], g = this.gap(o, t), left = L.off[o.r] - HALF - 0.5, right = L.off[o.r] + HALF + 0.5;
      const z = o.r + 0.5, a = [];
      const lw = (o.gx - g) - left; if (lw > 0.01) a.push(box(left + lw / 2, y + 1, z, lw / 2, 1, 0.16));
      const rw = right - (o.gx + g); if (rw > 0.01) a.push(box(o.gx + g + rw / 2, y + 1, z, rw / 2, 1, 0.16));
      return a;
    },
  },
  sweeper: { // barrière qui surgit d'un côté juste avant l'arrivée ; side=-1 gauche / +1 droite ; xe = bord intérieur final
    lethal: true, reach: (o) => [o.r, o.r],
    edge(o, t, L) {
      const tr = (o.r + 0.5) / L.speed, u = ease((t - (tr - o.lead)) / 0.32);
      const out = L.off[o.r] + o.side * (HALF + 1.2);
      return out + (o.xe - out) * u;
    },
    shapes(o, t, L) {
      const y = L.hgt[o.r], e = this.edge(o, t, L), far = L.off[o.r] + o.side * (HALF + 1.4);
      const a = Math.min(e, far), b = Math.max(e, far);
      return [box((a + b) / 2, y + 0.4, o.r + 0.5, (b - a) / 2, 0.4, 0.2)];
    },
  },
  spinner: { // barre (ou engrenage) en rotation horizontale
    lethal: true, reach: (o) => [o.r - 2, o.r + 2],
    ang(o, t) { return o.w * t + o.ph; },
    shapes(o, t, L) {
      const y = L.hgt[o.r], a = this.ang(o, t), c = Math.cos(a) * o.len, s = Math.sin(a) * o.len, z = o.r + 0.5;
      return [seg(o.x - c, z - s, o.x + c, z + s, 0.16, y, y + 0.55)];
    },
  },
  popper: { // bloc qui surgit du sol
    lethal: true, reach: (o) => [o.r, o.r],
    height(o, t, L) { const tr = (o.r + 0.5) / L.speed; return 0.85 * ease((t - (tr - o.lead)) / 0.14); },
    shapes(o, t, L) {
      const h = this.height(o, t, L); if (h < 0.12) return [];
      const y = L.hgt[o.r]; return [box(o.x, y + h / 2, o.r + 0.5, 0.42, h / 2, 0.42)];
    },
  },
  laser: { // faisceau pulsé au rythme : actif sur une fraction 'duty' de 'beats' temps
    lethal: true, reach: (o) => [o.r, o.r],
    on(o, t, L) { const b = t * L.bpm / 60 + o.ph; const f = ((b / o.beats) % 1 + 1) % 1; return f < o.duty; },
    shapes(o, t, L) {
      if (!this.on(o, t, L)) return [];
      const y = L.hgt[o.r], cx = (o.x0 + o.x1) / 2, hx = (o.x1 - o.x0) / 2 + 0.5;
      return [box(cx, y + 0.32, o.r + 0.5, hx, 0.07, 0.07)];
    },
  },
  orbiter: { // planète en orbite
    lethal: true, reach: (o) => [o.r - 2, o.r + 2],
    pos(o, t) { const a = o.w * t + o.ph; return [o.x + Math.cos(a) * o.rad, o.r + 0.5 + Math.sin(a) * o.rad]; },
    shapes(o, t, L) { const [px, pz] = this.pos(o, t), y = L.hgt[o.r]; return [cyl(px, pz, 0.36, y, y + 0.8)]; },
  },
  crusher: { // presse géante : s'abat pile sur le temps, remonte ensuite
    lethal: true, reach: (o) => [o.r, o.r],
    height(o, t) { // hauteur du dessous de la presse
      const f = ((t / o.per + o.ph) % 1 + 1) % 1, U = 2.7;
      if (f < 0.3) return 0;
      if (f < 0.55) return U * ease((f - 0.3) / 0.25);
      if (f < 0.9) return U;
      const u = (f - 0.9) / 0.1; return U * (1 - u * u);
    },
    shapes(o, t, L) { const y = L.hgt[o.r] + this.height(o, t); return [box(o.x, y + 1.1, o.r + 0.5, 0.43, 1.1, 0.43)]; },
  },
  boulder: { // rocher qui déboule vers la balle dans un couloir
    lethal: true, reach: (o) => [o.r - 2, o.r + 2],
    zpos(o, t, L) { return o.r + 0.5 + ((o.r + 0.5) / L.speed - t) * L.speed * 0.55; },
    shapes(o, t, L) { const z = this.zpos(o, t, L); return [cyl(o.x, z, 0.42, L.hgt[o.r], L.hgt[o.r] + 0.95)]; },
  },
  topple: { // mât qui bascule en travers de la piste et s'écrase sur un temps
    lethal: true, reach: (o) => [o.r, o.r],
    fall(o, t, L) { const tr = (o.r + 0.5) / L.speed, u = clamp((t - (tr - o.lead)) / 0.3, 0, 1); return u * u; },
    shapes(o, t, L) {
      if (this.fall(o, t, L) < 0.8) return [];
      const y = L.hgt[o.r], far = L.off[o.r] + o.side * (HALF + 1.4), a = Math.min(o.xe, far), b = Math.max(o.xe, far);
      return [box((a + b) / 2, y + 0.3, o.r + 0.5, (b - a) / 2, 0.3, 0.26)];
    },
  },
  bumper: { // coussin rebondissant : non mortel, repousse la balle d'une colonne
    lethal: false, bounce: true, reach: (o) => [o.r, o.r],
    shapes(o, t, L) { const y = L.hgt[o.r]; return [box(o.x, y + 0.35, o.r + 0.5, 0.34, 0.35, 0.4)]; },
  },
  portal: { // téléporte latéralement de x vers tx sur la même rangée
    lethal: false, portal: true, reach: (o) => [o.r, o.r], shapes: () => [],
  },
  movplat: { // plateforme mobile : rangées r..r+len-1, centre x, amplitude amp
    lethal: false, platform: true, reach: (o) => [o.r, o.r + o.len - 1], shapes: () => [],
    pos(o, t) { return o.x + o.amp * Math.sin(TAU * t / o.per + o.ph); },
  },
};

// ---------------------------------------------------------------- Niveau
export class Level {
  constructor(meta) {
    this.meta = meta;
    this.bpm = meta.bpm;
    this.speed = meta.bpm * RPB / 60;  // rangées par seconde
    this.cells = [];   // tableaux de types par rangée
    this.off = [];     // décalage latéral (entier)
    this.hgt = [];     // hauteur du sol (centre de rangée)
    this.obs = [];
    this.items = [];
    this.buckets = []; // index : rangée -> obstacles
    this.crowns = [];
    this.finishRow = Infinity;
  }
  get rows() { return this.cells.length; }

  addRow(cells, off, hgt) { this.cells.push(cells); this.off.push(off); this.hgt.push(hgt); this.buckets.push(null); }
  truncate(n) {
    this.cells.length = n; this.off.length = n; this.hgt.length = n; this.buckets.length = n;
    this.obs = this.obs.filter((o) => o.r < n);
    this.items = this.items.filter((i) => i.r < n);
    this.rebuildIndex();
  }
  addObs(o) { this.obs.push(o); this._index(o); return o; }
  _index(o) {
    const [a, b] = OBSTACLES[o.k].reach(o);
    for (let r = Math.max(0, a); r <= b; r++) {
      if (r >= this.buckets.length) break;
      (this.buckets[r] || (this.buckets[r] = [])).push(o);
    }
  }
  rebuildIndex() { this.buckets = this.buckets.map(() => null); this.obs.forEach((o) => this._index(o)); }

  colX(r, c) { return c - HALF + this.off[r]; }
  rowTime(r) { return (r + 0.5) / this.speed; }

  // hauteur du sol à la position z (interpolation linéaire entre centres de rangées)
  floorY(z) {
    const n = this.hgt.length; if (!n) return 0;
    const f = z - 0.5; let r = Math.floor(f); const u = f - r;
    if (r < 0) return this.hgt[0];
    if (r >= n - 1) return this.hgt[n - 1];
    return this.hgt[r] + (this.hgt[r + 1] - this.hgt[r]) * u;
  }

  // état d'une dalle dynamique au temps t : true = présente / solide
  tileSolid(type, r, t) {
    switch (type) {
      case T.EMPTY: return false;
      case T.CRUMBLE: return t < this.rowTime(r) - CRUMBLE_LEAD;
      case T.BOOM: return t < this.rowTime(r) - BOOM_LEAD;
      case T.RISE: return t > this.rowTime(r) - RISE_LEAD + RISE_DUR * 0.6;
      default: return true;
    }
  }

  // Support sous la balle. margin > 0 = plus strict (solveur).
  // Retourne { type, y, plat } ou null.
  support(x, z, t, margin = 0) {
    const r = Math.floor(z);
    if (r < 0 || r >= this.cells.length) return null;
    const lim = 0.5 - margin;
    const cf = x - this.off[r] + HALF;
    const c = Math.round(cf);
    if (c >= 0 && c < W && Math.abs(cf - c) <= lim) {
      const type = this.cells[r][c];
      if (type !== T.EMPTY && this.tileSolid(type, r, t)) return { type, y: this.floorY(z), r, c };
    }
    const b = this.buckets[r];
    if (b) for (const o of b) {
      if (o.k !== 'movplat') continue;
      const px = OBSTACLES.movplat.pos(o, t);
      if (Math.abs(x - px) <= (o.w || 1) / 2 - margin) return { type: T.FLOOR, y: this.hgt[o.r], plat: o, r, c: -1 };
    }
    return null;
  }

  // collision avec obstacles ; retourne l'obstacle touché ou null
  hit(x, y, z, t, r, skip) {
    const r0 = Math.floor(z);
    for (let rr = r0 - 1; rr <= r0 + 1; rr++) {
      const b = this.buckets[rr]; if (!b) continue;
      for (const o of b) {
        if (skip && skip.has(o)) continue;
        const def = OBSTACLES[o.k];
        if (!def.lethal && !def.bounce) continue;
        const shapes = def.shapes(o, t, this);
        for (const s of shapes) if (sphereHits(s, x, y, z, r)) return o;
      }
    }
    return null;
  }

  portalAt(x, z) {
    const r = Math.floor(z), b = this.buckets[r]; if (!b) return null;
    for (const o of b) if (o.k === 'portal' && Math.abs(x - o.x) < 0.42 && z - r > 0.35) return o;
    return null;
  }

  // -------------------------------------------- sérialisation compacte
  toData() {
    return {
      ...this.meta,
      cells: this.cells.map((row) => row.map((v) => TILE_CHARS[v]).join('')).join('|'),
      off: rle(this.off), hgt: rle(this.hgt.map((h) => Math.round(h * 8))),
      obs: this.obs.map((o) => ({ ...o })), items: this.items.map(roundObj), crowns: this.crowns,
      finishRow: this.finishRow, sections: this.sections, music: this.music,
    };
  }
  static fromData(d) {
    const L = new Level(d);
    const rows = d.cells.split('|');
    const off = unrle(d.off), hgt = unrle(d.hgt).map((h) => h / 8);
    rows.forEach((s, i) => L.addRow([...s].map(charToTile), off[i], hgt[i]));
    d.obs.forEach((o) => L.addObs({ ...o }));
    L.items = d.items.map((i, n) => ({ ...i, id: n }));
    L.crowns = d.crowns; L.finishRow = d.finishRow; L.sections = d.sections; L.music = d.music;
    return L;
  }
}

function roundObj(o) {
  const out = {};
  for (const k in o) { const v = o[k]; out[k] = typeof v === 'number' ? Math.round(v * 1000) / 1000 : v; }
  return out;
}
function rle(a) { const out = []; for (let i = 0; i < a.length;) { let j = i; while (j < a.length && a[j] === a[i]) j++; out.push(a[i], j - i); i = j; } return out; }
function unrle(a) { const out = []; for (let i = 0; i < a.length; i += 2) for (let k = 0; k < a[i + 1]; k++) out.push(a[i]); return out; }

export { clamp, ease };
