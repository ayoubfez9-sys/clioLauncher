// Solveur : recherche en largeur sur les décisions latérales (-1, 0, +1 colonne par rangée)
// en utilisant EXACTEMENT la physique du jeu, avec des marges de sécurité pour garantir
// que chaque niveau est réalisable par un humain.
import { newBall, cloneBall, step } from './physics.js';

export const SOLVE_OPTS = { hitMargin: 0.07, supportMargin: 0.07, noShield: true, substep: 1 / 120, landTol: 0.22 };
const CAP = 40;

function key(b) {
  return `${Math.round(b.x * 6)}|${Math.round(b.tx)}|${b.air ? 1 : 0}|${Math.round(b.y * 4)}|${Math.round(b.vy / 2)}|${b.usedPortals.size}`;
}

// Avance le ballon jusqu'à la frontière de rangée z = r (entier)
function advanceTo(L, b, zTarget, opts) {
  while (b.alive && !b.won && b.z < zTarget - 1e-7) {
    const dt = Math.min(1 / 60, (zTarget - b.z) / L.speed);
    step(L, b, dt, opts);
  }
  return b;
}

export function startFrontier(L, row, x) {
  const b = newBall(L, row, x);
  return [{ b, parent: null, tx: x, cost: 0, row: Math.floor(b.z) }];
}

// Fait progresser une frontière de la rangée actuelle jusqu'à rEnd (exclu). Retourne la nouvelle frontière.
export function advanceFrontier(L, frontier, rEnd, opts = SOLVE_OPTS) {
  let cur = frontier;
  while (cur.length) {
    const z0 = cur[0].b.z;
    const rNext = Math.floor(z0 + 1e-6) + 1;
    if (rNext > rEnd) break;
    const map = new Map();
    for (const node of cur) {
      if (node.b.won) { map.set('won', node); continue; }
      const base = Math.round(node.b.tx);
      for (const d of [0, -1, 1]) {
        const b = cloneBall(node.b);
        const decided = base + d;
        b.tx = decided;
        advanceTo(L, b, rNext, opts);
        if (!b.alive) continue;
        if (d !== 0 && opts.robust !== false) {
          // équité : la manœuvre doit aussi réussir avec ~35 ms de retard de réaction
          const late = cloneBall(node.b);
          const tDecide = late.t + 0.035;
          const z1 = Math.min(rNext, tDecide * L.speed);
          advanceTo(L, late, z1, opts);
          late.tx = decided;
          advanceTo(L, late, rNext, opts);
          if (!late.alive) continue;
        }
        const cost = node.cost + (d ? 1 : 0) + Math.abs(b.tx - L.off[Math.min(L.rows - 1, rNext)]) * 0.02;
        const k = b.won ? 'won' : key(b);
        const prev = map.get(k);
        if (!prev || prev.cost > cost) map.set(k, { b, parent: node, tx: decided, cost, row: rNext });
      }
    }
    cur = [...map.values()].sort((a, b) => a.cost - b.cost).slice(0, CAP);
    if (cur.some((n) => n.b.won)) return cur.filter((n) => n.b.won).slice(0, 1);
  }
  return cur;
}

export function extractPath(node) {
  const out = [];
  for (let n = node; n; n = n.parent) out.push({ row: n.row, tx: n.tx, x: n.b.x, y: n.b.y, air: n.b.air });
  return out.reverse();
}

// Résout entièrement depuis (row, x) ; retourne le chemin ou null
export function solveFrom(L, row, x, opts = SOLVE_OPTS) {
  const f = advanceFrontier(L, startFrontier(L, row, x), L.rows, opts);
  const won = f.find((n) => n.b.won);
  return won ? extractPath(won) : null;
}

// Rejoue un chemin (tx par rangée) avec la physique réelle du jeu et un pas variable.
export function replay(L, path, { row = 0, x = 0, dtFn = () => 1 / 60, opts = {} } = {}) {
  const b = newBall(L, row, x);
  const tx = new Map(path.map((p) => [p.row, p.tx]));
  let frames = 0, lastRow = Math.floor(b.z) - 1;
  const control = (bb) => {
    // décision prise une seule fois à l'entrée de chaque rangée (comme le solveur)
    const r = Math.floor(bb.z + 1e-9);
    if (r !== lastRow) { lastRow = r; if (tx.has(r + 1)) bb.tx = tx.get(r + 1); }
  };
  control(b);
  while (b.alive && !b.won && frames < 200000) {
    step(L, b, dtFn(frames), { ...opts, control });
    frames++;
  }
  return b;
}
