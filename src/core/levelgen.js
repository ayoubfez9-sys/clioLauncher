// Générateur modulaire de niveaux : sections alignées sur les mesures, motifs d'obstacles
// par monde, vérification de chaque section par le solveur (régénération si impossible).
import { W, HALF, T, RPBAR, JUMP_ROWS } from './constants.js';
import { Level } from './level.js';
import { WORLDS } from './worlds.js';
import { startFrontier, advanceFrontier, extractPath, solveFrom, SOLVE_OPTS } from './solver.js';

import { mulberry32 } from './rng.js';
export { mulberry32 };

const ENERGY = { intro: 1, plain: 0, learn: 1, mix: 2, precision: 2, rush: 3, finale: 3, outro: 1 };

// ------------------------------------------------------------------ plan des sections
function makePlan(meta, R) {
  const bars = Math.round(meta.seconds * meta.bpm / 60 / 4);
  const plan = [{ kind: 'intro', bars: 2 }];
  let used = 2;
  const body = bars - 2 - 6 - 2;
  const cycle = meta.d < 0.25
    ? ['learn', 'learn', 'plain', 'mix', 'learn', 'plain', 'mix', 'precision']
    : meta.d < 0.6
      ? ['learn', 'mix', 'plain', 'precision', 'mix', 'rush', 'plain', 'mix']
      : ['mix', 'rush', 'plain', 'precision', 'rush', 'mix', 'plain', 'rush'];
  let i = 0;
  while (used < 2 + body) {
    const kind = cycle[i % cycle.length];
    const len = kind === 'plain' ? 2 : Math.min(4, 2 + body - used);
    if (len <= 0) break;
    plan.push({ kind, bars: Math.max(1, len) }); used += Math.max(1, len); i++;
  }
  plan.push({ kind: 'finale', bars: 6 });
  plan.push({ kind: 'outro', bars: 2 });
  return plan;
}

// ------------------------------------------------------------------ générateur
export function generateLevel(meta, { log = () => {} } = {}) {
  const world = WORLDS[meta.world];
  const main = mulberry32(meta.seed); let R = main;
  const L = new Level(meta);
  const beat = 60 / meta.bpm;
  const feats = world.features;
  // obstacles communs à tous les mondes (marteaux dès le début), enrichis avec la difficulté
  const extras = ['hammers', 'sliders', 'blocks', 'holes'];
  if (meta.d >= 0.1) extras.push('spinners', 'doors', 'poppers', 'crumble');
  if (meta.d >= 0.15) extras.push('topples');
  if (meta.d >= 0.3) extras.push('boulders');
  if (meta.d >= 0.35) extras.push('lasers', 'sweepers', 'boom', 'jump', 'spikes');
  const available = [...new Set([...feats, ...extras])];
  const ri = (a, b) => a + Math.floor(R() * (b - a + 1));
  const beatPh = () => (R() < 0.5 ? 0 : Math.PI);
  // délai d'apparition tel que l'obstacle surgisse exactement sur un temps (au moins 'min' s avant l'arrivée)
  const beatLead = (r, min) => { const tr = (r + 0.5) / L.speed, half = beat / 2; const tPop = Math.floor((tr - min) / half) * half; return tr - tPop; };
  const pick = (arr) => arr[Math.floor(R() * arr.length)];

  // état géométrique courant
  const G = { off: 0, hgt: 0, lo: 1, hi: 5 };
  const band = []; // [lo, hi] par rangée

  function pushRow(lo, hi, type = T.FLOOR) {
    const cells = new Array(W).fill(T.EMPTY);
    for (let c = lo; c <= hi; c++) cells[c] = type;
    L.addRow(cells, G.off, G.hgt);
    band.push([lo, hi]);
  }

  // ---------------------------------------------- base géométrique d'une section
  function base(n, kind, q) {
    const a = L.rows;
    let lo = 1, hi = 5;
    const wide = kind === 'plain' || kind === 'intro' || kind === 'outro';
    if (wide && R() < 0.5) { lo = 0; hi = 6; }
    if (kind === 'precision' || (available.includes('narrow') && R() < 0.25 * q)) { lo = 2; hi = 4; }
    const curve = available.includes('curve') && kind !== 'intro' && R() < 0.55;
    const slope = available.includes('slopes') && kind !== 'intro' && R() < 0.6;
    let curveDir = R() < 0.5 ? -1 : 1, curveStep = ri(3, 5);
    let slopeDir = R() < 0.5 ? -1 : 1;
    for (let i = 0; i < n; i++) {
      if (curve && i > 2 && i < n - 3 && i % curveStep === 0) {
        if (Math.abs(G.off + curveDir) > 7) curveDir = -curveDir;
        G.off += curveDir;
        if (R() < 0.15) curveDir = -curveDir;
      }
      if (slope && i > 1 && i < n - 2) {
        const s = 0.25 * slopeDir;
        if (G.hgt + s > 5 || G.hgt + s < -4) slopeDir = -slopeDir;
        G.hgt += 0.25 * slopeDir;
        if (i % 12 === 11) slopeDir = -slopeDir;
      }
      pushRow(lo, hi);
    }
    if (available.includes('glass') && R() < 0.45) {
      for (let r = a; r < a + n; r++) for (let c = 0; c < W; c++) if (L.cells[r][c] === T.FLOOR && ((r + c) % 3 === 0)) L.cells[r][c] = T.GLASS;
    }
    // chemin étroit en serpent (précision)
    if (kind === 'precision' || (available.includes('narrow') && kind === 'mix' && R() < 0.35)) {
      let c = ri(band[a][0], band[a][1]);
      for (let r = a + 3; r < a + n - 3; r++) {
        const [blo, bhi] = band[r];
        if ((r - a) % ri(2, 4) === 0) c = Math.max(blo, Math.min(bhi, c + pick([-1, 1])));
        for (let cc = blo; cc <= bhi; cc++) if (cc !== c && !(q < 0.4 && Math.abs(cc - c) === 1 && R() < 0.5)) L.cells[r][cc] = T.EMPTY;
      }
      return { a, n, snake: true };
    }
    return { a, n, snake: false };
  }

  const cx = (r, c) => L.colX(r, c);
  const bandCols = (r) => { const out = []; for (let c = band[r][0]; c <= band[r][1]; c++) if (L.cells[r][c] !== T.EMPTY) out.push(c); return out; };
  const freeCell = (r, c) => L.cells[r][c] !== T.EMPTY && !L.obs.some((o) => o.r === r && Math.abs(o.x - cx(r, c)) < 0.6);

  // ---------------------------------------------- motifs (retournent l'étendue en rangées)
  const F = {
    holes(r, q) {
      const cols = bandCols(r); if (cols.length < 2) return 1;
      if (R() < 0.3 + q * 0.3) { // rangée-trou sauf 1-2 cases
        const keep = new Set([pick(cols)]); if (R() < 0.6 - q * 0.4) keep.add(pick(cols));
        const len = q > 0.6 && R() < 0.5 ? 2 : 1;
        for (let k = 0; k < len; k++) for (const c of cols) if (!keep.has(c)) L.cells[r + k][c] = T.EMPTY;
        return len;
      }
      const n = Math.min(cols.length - 1, 1 + Math.floor(R() * (1 + q * 2.5)));
      for (let k = 0; k < n; k++) L.cells[r][pick(cols)] = T.EMPTY;
      return 1;
    },
    lava(r, q) {
      const cols = bandCols(r); if (cols.length < 2) return 1;
      const n = Math.min(cols.length - 1, 1 + Math.floor(R() * (1 + q * 2.5)));
      const len = R() < 0.4 ? 2 : 1;
      for (let k = 0; k < n; k++) { const c = pick(cols); for (let j = 0; j < len; j++) if (L.cells[r + j][c] !== T.EMPTY) L.cells[r + j][c] = T.LAVA; }
      return len;
    },
    boom(r, q) {
      const cols = bandCols(r); if (cols.length < 2) return 1;
      const n = Math.min(cols.length - 1, 1 + Math.floor(R() * (1 + q * 2)));
      for (let k = 0; k < n; k++) L.cells[r][pick(cols)] = T.BOOM;
      for (const c of bandCols(r)) if (L.cells[r][c] === T.FLOOR && R() < 0.5) L.cells[r][c] = T.BOOM_AFTER;
      return 1;
    },
    blocks(r, q) {
      const cols = bandCols(r).filter((c) => freeCell(r, c)); if (cols.length < 2) return 1;
      const n = Math.min(cols.length - 1, 1 + Math.floor(R() * (1 + q * 2.5)));
      const used = new Set();
      for (let k = 0; k < n; k++) { const c = pick(cols); if (used.has(c)) continue; used.add(c); L.addObs({ k: R() < 0.25 ? 'wall' : 'block', r, x: cx(r, c), h: 0.8, len: 1 }); }
      return 1;
    },
    spikes(r, q) {
      const cols = bandCols(r).filter((c) => freeCell(r, c)); if (cols.length < 2) return 1;
      const n = Math.min(cols.length - 1, 1 + Math.floor(R() * (1 + q * 3)));
      const used = new Set();
      for (let k = 0; k < n; k++) { const c = pick(cols); if (used.has(c)) continue; used.add(c); L.addObs({ k: 'spikes', r, x: cx(r, c) }); }
      return 1;
    },
    pillars(r, q) {
      const cols = bandCols(r).filter((c) => freeCell(r, c)); if (cols.length < 2) return 1;
      const n = Math.min(cols.length - 1, 1 + Math.floor(R() * (1 + q * 1.5)));
      const used = new Set();
      for (let k = 0; k < n; k++) { const c = pick(cols); if (used.has(c)) continue; used.add(c); L.addObs({ k: 'pillar', r, x: cx(r, c) }); }
      return 1;
    },
    barrier(r, q) {
      const cols = bandCols(r); if (cols.length < 3) return 1;
      const gap = pick(cols), gw = q > 0.6 ? 0 : (R() < 0.5 ? 1 : 0);
      const segs = []; let s = null;
      for (const c of cols) {
        const free = c >= gap && c <= gap + gw;
        if (!free) { if (s === null) s = c; } else if (s !== null) { segs.push([s, c - 1]); s = null; }
      }
      if (s !== null) segs.push([s, cols[cols.length - 1]]);
      for (const [a, b] of segs) L.addObs({ k: 'barrier', r, x: cx(r, (a + b) / 2), x0: cx(r, a), x1: cx(r, b) });
      return 1;
    },
    walls(r, q) {
      const cols = bandCols(r); if (cols.length < 3) return 1;
      const gap = pick(cols), len = R() < 0.5 ? 2 : 1;
      for (const c of cols) if (c !== gap && !(q < 0.5 && Math.abs(c - gap) === 1 && R() < 0.4)) L.addObs({ k: 'wall', r, x: cx(r, c), len });
      return len;
    },
    sliders(r, q) {
      const [lo, hi] = band[r]; if (hi - lo < 2) return 1;
      const per = (q > 0.6 && R() < 0.5 ? 2 : 4) * beat;
      const runS = q > 0.45 && R() < 0.4 ? ri(2, 3) : 1;
      for (let k = 0; k < runS; k++) { const rr = r + k * 4; if (rr >= L.rows - 3) break; L.addObs({ k: 'slider', r: rr, x: cx(rr, (band[rr][0] + band[rr][1]) / 2), amp: (band[rr][1] - band[rr][0]) / 2, per, ph: beatPh() + (k % 2) * Math.PI }); }
      if (runS > 1) return (runS - 1) * 4 + 1;
      if (q > 0.7 && R() < 0.4 && hi - lo >= 4) L.addObs({ k: 'slider', r, x: cx(r, (lo + hi) / 2), amp: (hi - lo) / 2, per, ph: beatPh() + Math.PI });
      return 1;
    },
    crumble(r, q) {
      const len = ri(2, 3);
      for (let k = 0; k < len; k++) {
        const cols = bandCols(r + k); if (cols.length < 2) continue;
        const n = Math.min(cols.length - 1, 1 + Math.floor(R() * (1 + q * 2)));
        for (let j = 0; j < n; j++) { const c = pick(cols); if (L.cells[r + k][c] !== T.EMPTY) L.cells[r + k][c] = T.CRUMBLE; }
      }
      return len;
    },
    rise(r, q) {
      const len = ri(1, q > 0.5 ? 3 : 2);
      let c = pick(bandCols(r).length ? bandCols(r) : [3]);
      for (let k = 0; k < len; k++) {
        const [lo, hi] = band[r + k];
        for (let cc = lo; cc <= hi; cc++) L.cells[r + k][cc] = T.EMPTY;
        if (k > 0 && R() < 0.4) c = Math.max(lo, Math.min(hi, c + pick([-1, 1])));
        L.cells[r + k][c] = T.RISE;
        if (q < 0.5 && c + 1 <= hi) L.cells[r + k][c + 1] = T.RISE;
      }
      return len;
    },
    poppers(r, q) {
      const cols = bandCols(r).filter((c) => freeCell(r, c)); if (cols.length < 2) return 1;
      const n = Math.min(cols.length - 1, 1 + Math.floor(R() * (1 + q * 2)));
      const used = new Set();
      for (let k = 0; k < n; k++) { const c = pick(cols); if (used.has(c)) continue; used.add(c); L.addObs({ k: 'popper', r, x: cx(r, c), lead: beatLead(r, 0.42) }); }
      // vague : les blocs surgissent en diagonale, un par croche
      if (q > 0.5 && R() < 0.35) { let c = pick(bandCols(r) || [3]); for (let k = 1; k <= 3; k++) { const rr = r + k * 2; if (rr >= L.rows - 2) break; c = Math.max(band[rr][0], Math.min(band[rr][1], c + (k % 2 ? 1 : -1))); if (L.cells[rr][c] !== T.EMPTY && freeCell(rr, c)) L.addObs({ k: 'popper', r: rr, x: cx(rr, c), lead: beatLead(rr, 0.42) }); } return 7; }
      return 1;
    },
    hammers(r, q) {
      const [lo, hi] = band[r];
      const half = (hi - lo) / 2;
      const per = (q > 0.65 && R() < 0.5 ? 2 : 4) * beat, run = q > 0.2 && R() < 0.75 ? ri(2, 3) : 1, ph0 = beatPh();
      // couloir de marteaux : un toutes les 4 rangées (un temps), en alternance
      for (let k = 0; k < run; k++) { const rr = r + k * 4; if (rr >= L.rows - 3) break; const [l2, h2] = band[rr]; L.addObs({ k: 'hammer', r: rr, x: cx(rr, (l2 + h2) / 2), amp: Math.asin(Math.min(0.95, Math.max(1, (h2 - l2) / 2) / 2.9)) + 0.08, per, ph: ph0 + (k % 2) * Math.PI }); }
      return (run - 1) * 4 + 1;
    },
    doors(r, q) {
      const cols = bandCols(r); if (!cols.length) return 1;
      L.addObs({ k: 'door', r, gx: cx(r, pick(cols)), x: cx(r, 3), per: (q > 0.6 ? 2 : 4) * beat, ph: Math.PI / 2 + pick([0, Math.PI]) });
      return 1;
    },
    sweepers(r, q) {
      const [lo, hi] = band[r]; if (hi - lo < 2) return 1;
      const side = R() < 0.5 ? -1 : 1, cover = ri(1, Math.max(1, hi - lo - (q > 0.6 ? 0 : 1)));
      const xe = side < 0 ? cx(r, lo + cover - 1) + 0.48 : cx(r, hi - cover + 1) - 0.48;
      L.addObs({ k: 'sweeper', r, side, xe, x: xe, lead: beatLead(r, 0.5 + (1 - q) * 0.2) });
      return 1;
    },
    spinners(r, q) {
      const cols = bandCols(r).filter((c) => c > band[r][0] && c < band[r][1]); if (!cols.length) return 1;
      const dir = R() < 0.5 ? -1 : 1;
      L.addObs({ k: 'spinner', r, x: cx(r, pick(cols)), len: 1.25, w: dir * Math.PI * 2 / ((q > 0.6 ? 2 : 4) * beat), ph: pick([0, Math.PI / 2]) });
      return 2;
    },
    lasers(r, q) {
      const [lo, hi] = band[r];
      const runL = q > 0.5 && R() < 0.45 ? ri(2, 4) : 1, phL = pick([0, 0.5]);
      for (let k = 0; k < runL; k++) { const rr = r + k * 2; if (rr >= L.rows - 2) break; L.addObs({ k: 'laser', r: rr, x: cx(rr, (band[rr][0] + band[rr][1]) / 2), x0: cx(rr, band[rr][0]), x1: cx(rr, band[rr][1]), beats: q > 0.6 ? 1 : 2, duty: 0.5, ph: (phL + k * 0.5) % 1 }); }
      return (runL - 1) * 2 + 1;
    },
    orbiters(r, q) {
      const [lo, hi] = band[r];
      const dir = R() < 0.5 ? -1 : 1;
      L.addObs({ k: 'orbiter', r, x: cx(r, (lo + hi) / 2 + pick([-1, 0, 1])), rad: 1.1 + R() * 0.4, w: dir * Math.PI * 2 / (4 * beat), ph: pick([0, Math.PI / 2, Math.PI]) });
      return 2;
    },
    bumpers(r, q) {
      const [lo, hi] = band[r]; if (hi - lo < 3) return 1;
      const len = ri(2, 4);
      for (let k = 0; k < len; k++) {
        if (R() < 0.4) L.addObs({ k: 'bumper', r: r + k, x: cx(r + k, band[r + k][0]) });
        if (R() < 0.4) L.addObs({ k: 'bumper', r: r + k, x: cx(r + k, band[r + k][1]) });
      }
      return len;
    },
    jump(r, q) {
      const cols = bandCols(r); if (!cols.length) return 1;
      const narrowPad = q > 0.5 && R() < 0.5;
      const pc = pick(cols);
      for (const c of cols) L.cells[r][c] = narrowPad ? (Math.abs(c - pc) <= 0 ? T.JUMP : T.EMPTY) : T.JUMP;
      for (let k = 1; k < JUMP_ROWS; k++) for (let c = 0; c < W; c++) L.cells[r + k][c] = T.EMPTY;
      if (q > 0.45 && R() < 0.5) { // obstacle bas sous la trajectoire : décoratif-dangereux
        L.addObs({ k: 'spikes', r: r + JUMP_ROWS, x: cx(r + JUMP_ROWS, pick(bandCols(r + JUMP_ROWS).length ? bandCols(r + JUMP_ROWS) : [3])) });
      }
      return JUMP_ROWS + 1;
    },
    movplat(r, q) {
      const len = ri(4, q > 0.5 ? 7 : 5);
      const [lo, hi] = band[r];
      for (let k = 0; k < len; k++) for (let c = 0; c < W; c++) L.cells[r + k][c] = T.EMPTY;
      // les rangées de la plateforme suivent le décalage de la première
      for (let k = 0; k < len; k++) L.off[r + k] = L.off[r];
      L.addObs({ k: 'movplat', r, len, x: cx(r, (lo + hi) / 2), amp: Math.max(1, (hi - lo) / 2 - (q < 0.4 ? 1 : 0)), per: (q > 0.6 ? 4 : 8) * beat, ph: beatPh(), w: q < 0.35 ? 2 : 1 });
      return len + 1;
    },
    portals(r, q) {
      const [lo, hi] = band[r]; if (hi - lo < 2) return 1;
      const a = ri(lo, hi); let b = ri(lo, hi); let tries = 0;
      while (Math.abs(a - b) < 2 && tries++ < 20) b = ri(lo, hi);
      if (Math.abs(a - b) < 2) return 1;
      for (let k = -2; k <= 4; k++) {
        const rr = r + k;
        for (let c = 0; c < W; c++) L.cells[rr][c] = T.EMPTY;
        if (k < 0) L.cells[rr][a] = T.FLOOR;
        else if (k === 0) { L.cells[rr][a] = T.FLOOR; L.cells[rr][b] = T.FLOOR; }
        else L.cells[rr][b] = T.FLOOR;
        L.off[rr] = L.off[r - 2];
      }
      L.addObs({ k: 'portal', r, x: cx(r, a), tx: cx(r, b) });
      return 5;
    },
    crushers(r, q) { // herse de presses : des couloirs s'ouvrent pendant que les autres s'écrasent
      const cols = bandCols(r); if (cols.length < 3) return 1;
      const run = q > 0.5 ? ri(2, 3) : q > 0.3 ? 2 : 1;
      for (let k = 0; k < run; k++) {
        const rr = r + k * 4, cc = bandCols(rr); if (cc.length < 3) break;
        const open = pick(cc), wide = q < 0.55 ? 1 : 0;
        for (const c of cc) { const free = Math.abs(c - open) <= wide; if (free && R() < 0.4) continue; L.addObs({ k: 'crusher', r: rr, x: cx(rr, c), per: 2 * beat, ph: crushPh(rr, !free) }); }
      }
      return (run - 1) * 4 + 1;
    },
    boulders(r, q) {
      const n = q > 0.6 ? 3 : 2; let last = -9;
      for (let k = 0; k < n; k++) {
        const rr = r + k * 3, cc = bandCols(rr); let c = pick(cc.length ? cc : [3]); if (c === last) c = pick(cc); last = c;
        const x = cx(rr, c); let ok = true; // le couloir doit rester plein et droit devant le rocher
        for (let j = 0; j < 6; j++) { const c2 = Math.round(x - L.off[Math.min(L.rows - 1, rr + j)] + HALF); if (!L.cells[Math.min(L.rows - 1, rr + j)] || L.cells[Math.min(L.rows - 1, rr + j)][c2] === T.EMPTY) ok = false; }
        if (ok) L.addObs({ k: 'boulder', r: rr, x });
        if (ok && q > 0.7 && R() < 0.5) { const c3 = c + (R() < 0.5 ? -2 : 2); if (cc.includes(c3)) L.addObs({ k: 'boulder', r: rr, x: cx(rr, c3) }); }
      }
      return n * 3 + 1;
    },
    topples(r, q) {
      const n = q > 0.45 ? 3 : 2; let side = R() < 0.5 ? -1 : 1;
      for (let k = 0; k < n; k++) {
        const rr = r + k * 4, [lo, hi] = band[rr]; if (hi - lo < 2) return 1;
        const cover = ri(Math.max(1, Math.floor((hi - lo) / 2)), hi - lo - (q > 0.55 ? 0 : 1));
        const xe = side < 0 ? cx(rr, lo + cover - 1) + 0.46 : cx(rr, hi - cover + 1) - 0.46;
        L.addObs({ k: 'topple', r: rr, side, xe, x: xe, lead: beatLead(rr, 0.62) }); side = -side;
      }
      return (n - 1) * 4 + 1;
    },
    doorrun(r, q) { const n = q > 0.5 ? 3 : 2; for (let k = 0; k < n; k++) F.doors(r + k * 4, q); return (n - 1) * 4 + 1; },
    lasergrid(r, q) {
      const n = q > 0.5 ? 4 : 3, p0 = pick([0, 0.5]);
      for (let k = 0; k < n; k++) { const rr = r + k * 3, [lo, hi] = band[rr]; L.addObs({ k: 'laser', r: rr, x: cx(rr, (lo + hi) / 2), x0: cx(rr, lo), x1: cx(rr, hi), beats: 1, duty: 0.5, ph: (p0 + k * 0.25) % 1 }); }
      return (n - 1) * 3 + 1;
    },
  };
  // phase d'une presse : fermée (sur le temps) ou grande ouverte quand la balle passe
  const crushPh = (r, closed) => { const f = ((r + 0.5) / L.speed / (2 * beat)) % 1; return ((closed ? 0.12 : 0.72) - f + 2) % 1; };

  // recopie une mesure (16 rangées) en miroir : c'est ce qui donne des passages « chorégraphiés »
  function copyBar(src, dst, mirror) {
    const m = mirror ? -1 : 1;
    for (let i = 0; i < RPBAR; i++) {
      if (band[src + i][0] !== band[dst + i][0] || band[src + i][1] !== band[dst + i][1]) return false;
    }
    for (const o of L.obs.filter((o) => o.r >= src && o.r < src + RPBAR && (o.k === 'movplat' || o.k === 'portal'))) {
      const a = o.k === 'portal' ? -2 : 0, b = o.k === 'portal' ? 4 : o.len - 1, d = o.r - src + dst;
      for (let k = a; k <= b; k++) L.off[d + k] = L.off[d + a];
    }
    for (let i = 0; i < RPBAR; i++) { const c = L.cells[src + i].slice(); L.cells[dst + i] = mirror ? c.reverse() : c; }
    for (const o of L.obs.filter((o) => o.r >= src && o.r < src + RPBAR)) {
      const r = o.r - src + dst, X = (x) => L.off[r] + m * (x - L.off[o.r]), n = { ...o, r };
      for (const k of ['x', 'xe', 'gx', 'tx']) if (n[k] != null) n[k] = X(o[k]);
      if (o.x0 != null) { const a = X(o.x0), b = X(o.x1); n.x0 = Math.min(a, b); n.x1 = Math.max(a, b); }
      if (mirror) {
        if (o.side) n.side = -o.side;
        if (o.k === 'spinner') { n.w = -o.w; n.ph = -o.ph; }
        if (o.k === 'orbiter') { n.w = -o.w; n.ph = Math.PI - o.ph; }
        if (o.k === 'hammer' || o.k === 'slider' || o.k === 'movplat') n.ph = o.ph + Math.PI;
      }
      L.addObs(n);
    }
    return true;
  }
  const SPAN_NEED = { crushers: 9, boulders: 10, topples: 9, doorrun: 9, lasergrid: 10, hammers: 9, sliders: 9, poppers: 7, lasers: 7,  jump: JUMP_ROWS + 2, movplat: 9, portals: 6, crumble: 4, rise: 4, bumpers: 5, walls: 3, holes: 2, lava: 2, spinners: 3, orbiters: 3 };
  const featMap = { crushers: 1, boulders: 1, topples: 1, doorrun: 1, lasergrid: 1, holes: 'holes', blocks: 'blocks', spikes: 'spikes', pillars: 'pillars', barrier: 'barrier', sliders: 'sliders', crumble: 'crumble', rise: 'rise', poppers: 'poppers', hammers: 'hammers', doors: 'doors', sweepers: 'sweepers', spinners: 'spinners', lasers: 'lasers', orbiters: 'orbiters', bumpers: 'bumpers', jump: 'jump', movplat: 'movplat', portals: 'portals', lava: 'lava', boom: 'boom' };
  const obstacleFeats = available.filter((f) => featMap[f]);

  let showN = 0;
  function decorate(sec, kind, q, nf) {
    const { a, n, snake } = sec;
    let pool = obstacleFeats.slice();
    if (snake) pool = pool.filter((f) => ['holes', 'spikes', 'blocks', 'poppers', 'boom', 'lava', 'crumble', 'lasers', 'spinners'].includes(f));
    if (!pool.length) pool = ['holes'];
    const chosen = [];
    while (chosen.length < Math.min(nf, pool.length)) { const f = pick(pool); if (!chosen.includes(f)) chosen.push(f); }
    const gapMin = Math.max(3, Math.round(7 - q * 4.5));
    const fill = (r0, end, list) => {
      let r = r0, k = Math.floor(R() * list.length);
      while (r < end) {
        const f = list[k++ % list.length], need = SPAN_NEED[f] || 1;
        if (r + need > end) { if ((SPAN_NEED[f] || 1) <= 4 || list.every((x) => r + (SPAN_NEED[x] || 1) > end)) r++; if (k > 200) break; continue; }
        if (r % 2) { r++; if (r + need > end) continue; }
        r += F[f](r, q) + gapMin;
      }
    };
    if (snake) { fill(a + 3, a + n - 3, chosen); return; }
    // phrase musicale : A, A en miroir, A, puis B = grand moment propre au monde
    const bars = Math.floor(n / RPBAR), sig = world.sig.filter((f) => F[f]);
    const phrase = (b, list) => fill(a + b * RPBAR + (b === 0 ? 3 : 2), a + (b + 1) * RPBAR - (b === bars - 1 ? 3 : 1), list);
    // le grand moment alterne : obstacle signature du monde, marteaux, seconde signature…
    const show = [sig[0], 'hammers', sig[1] || sig[0], 'hammers', sig[2] || sig[0]];
    let last = null;
    for (let b = 0; b < bars; b++) {
      const role = b % 4;
      if (role === 0) { phrase(b, chosen); last = b; }
      else if (role === 3 || b === bars - 1) phrase(b, [show[showN++ % show.length], ...chosen.slice(0, 1)]);
      else if (!copyBar(a + last * RPBAR, a + b * RPBAR, role === 1)) phrase(b, chosen);
    }
  }

  // ---------------------------------------------- génération section par section avec vérification
  const plan = makePlan(meta, R);
  const sections = [];
  let frontier = null;
  let bar = 0;
  for (const sec of plan) {
    const n = sec.bars * RPBAR;
    const kindQ = { intro: 0, plain: 0, learn: 0.45, mix: 0.75, precision: 0.6, rush: 1, finale: 1, outro: 0 }[sec.kind];
    let ok = false;
    const show0 = showN;
    const startRow = L.rows, saveG = { ...G }, saveBand = band.length;
    for (let attempt = 0; attempt < 7 && !ok; attempt++) {
      showN = show0; L.truncate(startRow); band.length = saveBand; Object.assign(G, saveG);
      const q = Math.min(1, (0.3 + meta.d * 0.75) * kindQ * Math.pow(0.82, attempt));
      const kind = attempt >= 6 ? 'plain' : sec.kind;
      const s = base(n, kind, q);
      if (kind !== 'plain' && kind !== 'intro' && kind !== 'outro') {
        const nf = { learn: 2, mix: 3, precision: 2, rush: 4, finale: 4 }[kind] || 1;
        decorate(s, kind, q, nf);
      }
      if (sec.kind === 'outro') {
        // ligne d'arrivée
        const fr = startRow + 8;
        for (let c = 0; c < W; c++) L.cells[fr][c] = L.cells[fr][c] === T.EMPTY ? T.EMPTY : T.FINISH;
        L.finishRow = fr + 0.5;
      }
      if (!frontier) frontier = startFrontier(L, 0, 0);
      const f2 = advanceFrontier(L, frontier, L.rows - (sec.kind === 'outro' ? 0 : 1));
      if (f2.length) { frontier = f2; ok = true; sections.push({ bar, bars: sec.bars, kind, energy: ENERGY[kind], row: startRow }); }
      else log(`  section ${sec.kind} @${startRow} essai ${attempt} impossible`);
    }
    if (!ok) throw new Error('génération impossible');
    bar += sec.bars;
  }
  // rangées décoratives après l'arrivée
  for (let i = 0; i < 24; i++) pushRow(0, 6);
  const won = frontier.find((nd) => nd.b.won);
  if (!won) throw new Error('niveau non terminé par le solveur');
  const path = extractPath(won);
  L.sections = sections;
  placeItems(L, path, sections, R, meta);
  L.music = { ...world.music, seed: meta.seed, bpm: meta.bpm, bars: bar };
  return { L, path };
}

// ------------------------------------------------------------------ objets à collecter
function placeItems(L, path, sections, R, meta) {
  const xAt = new Map(); const airAt = new Map();
  for (const p of path) { xAt.set(p.row, p.x); airAt.set(p.row, p.air); }
  const items = [];
  const kindAt = (r) => { let k = 'intro'; for (const s of sections) if (r >= s.row) k = s.kind; return k; };
  const safeRow = (r) => xAt.has(r) && xAt.has(r + 1) && Math.abs(xAt.get(r) - Math.round(xAt.get(r))) < 0.08 && Math.abs(xAt.get(r + 1) - xAt.get(r)) < 0.08 && !airAt.get(r) && !airAt.get(r + 1);
  const finish = Math.floor(L.finishRow);
  // diamants
  for (let r = 6; r < finish - 2; r++) {
    if (!xAt.has(r + 1)) continue;
    const k = kindAt(r);
    const every = k === 'plain' ? 2 : k === 'intro' ? 4 : 5;
    if (r % every !== 0) continue;
    const x = (xAt.get(r) + xAt.get(r + 1)) / 2;
    items.push({ k: 'diamond', r, x: Math.round(x * 4) / 4, z: r + 0.5, y: airAt.get(r) ? 1.2 : 0.55 });
  }
  // étoiles : 3 par niveau, dans des sections difficiles
  const hard = sections.filter((s) => ['mix', 'rush', 'precision', 'finale'].includes(s.kind));
  const thirds = [0.3, 0.62, 0.92];
  for (const f of thirds) {
    const target = Math.floor(finish * f);
    let best = null;
    for (const s of hard) for (let r = s.row + 8; r < s.row + s.bars * 16 - 4; r++) if (safeRow(r) && (!best || Math.abs(r - target) < Math.abs(best - target))) best = r;
    if (best != null) items.push({ k: 'star', r: best, x: Math.round(xAt.get(best)), z: best + 0.5, y: 0.6 });
  }
  // objet secret : niche cachée derrière un faux mur, dans une section calme large
  for (const s of sections.filter((s) => s.kind === 'plain')) {
    const k = s.row + 8; if (k + 8 > L.rows) continue;
    const rows = [k - 1, k, k + 1, k + 2, k + 3, k + 4, k + 5];
    const offs = new Set(rows.map((r) => L.off[r])); if (offs.size !== 1) continue;
    const side = (L.off[k] > 0) ? 0 : W - 1; // côté extérieur au virage
    const inner = side === 0 ? 1 : W - 2;
    if (rows.some((r) => L.cells[r][inner] === T.EMPTY)) continue;
    // la niche : on n'empiète pas sur le chemin
    if (rows.some((r) => xAt.has(r) && Math.abs(xAt.get(r) - L.colX(r, inner)) < 0.6)) continue;
    for (const r of rows) L.cells[r][side] = T.FLOOR;
    L.addObs({ k: 'fakewall', r: k, x: L.colX(k, side) });
    for (let r = k + 1; r <= k + 4; r++) L.addObs({ k: 'wall', r, x: L.colX(r, inner), len: 1, secretWall: true });
    // vérification : la niche est atteignable puis on peut ressortir et finir
    const okIn = solveFrom(L, k - 1, L.colX(k - 1, side));
    if (okIn) { items.push({ k: 'secret', r: k + 2, x: L.colX(k + 2, side), z: k + 2.5, y: 0.6 }); break; }
    // annulation
    L.obs = L.obs.filter((o) => !(o.r >= k && o.r <= k + 4 && (o.k === 'fakewall' || o.secretWall))); L.rebuildIndex();
    for (const r of rows) L.cells[r][side] = T.EMPTY;
  }
  // couronnes (points de contrôle) au début des sections calmes, vérifiées par le solveur
  L.items = items; // provisoire pour la résolution (les objets n'influent pas sur la physique)
  const crowns = [];
  const calm = sections.filter((s) => s.kind === 'plain' || s.kind === 'learn');
  for (const f of [0.25, 0.5, 0.75]) {
    const target = finish * f;
    const cands = calm.map((s) => s.row + 3).filter((r) => safeRow(r) && !crowns.includes(r)).sort((a, b) => Math.abs(a - target) - Math.abs(b - target));
    for (const r of cands.slice(0, 4)) {
      const x = Math.round(xAt.get(r));
      if (solveFrom(L, r, x)) { crowns.push(r); items.push({ k: 'crown', r, x, z: r + 0.5, y: 0.6 }); break; }
    }
  }
  crowns.sort((a, b) => a - b);
  L.crowns = crowns;
  // bonus temporaires
  const bonusKinds = meta.d < 0.3 ? ['magnet'] : ['magnet', 'shield'];
  for (const bk of bonusKinds) {
    const s = sections.find((s, i) => i > 2 && s.kind === (bk === 'shield' ? 'plain' : 'learn') && !s._bonus);
    if (!s) continue; s._bonus = true;
    const r = s.row + 10; if (!safeRow(r)) continue;
    items.push({ k: bk, r, x: Math.round(xAt.get(r)), z: r + 0.5, y: 0.6 });
  }
  L.items = items.sort((a, b) => a.r - b.r);
}

export { solveFrom, SOLVE_OPTS };
