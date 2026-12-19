import { LEVEL_META } from '../src/core/worlds.js';
import { generateLevel } from '../src/core/levelgen.js';
import { replay } from '../src/core/solver.js';
const i = +process.argv[2] || 0;
const t0 = Date.now();
const { L, path } = generateLevel(LEVEL_META[i], { log: console.log });
console.log('level', i, 'rows', L.rows, 'obs', L.obs.length, 'items', L.items.length, 'crowns', L.crowns, 'ms', Date.now() - t0);
const counts = {}; L.obs.forEach(o => counts[o.k] = (counts[o.k]||0)+1); console.log(counts);
const ic = {}; L.items.forEach(o => ic[o.k] = (ic[o.k]||0)+1); console.log(ic);
for (const dt of [1/60, 1/30, 1/90]) {
  const b = replay(L, path, { dtFn: (f) => dt * (0.8 + 0.4 * ((f * 7919) % 13) / 13) });
  console.log('replay dt', dt.toFixed(4), b.won ? 'WIN' : 'DEAD ' + b.death + ' z=' + b.z.toFixed(2) + ' x=' + b.x.toFixed(2) + ' ' + (b.hitObs ? b.hitObs.k : ''));
}
