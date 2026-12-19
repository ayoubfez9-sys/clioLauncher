// Génère et vérifie les 20 niveaux, écrit src/levels.json et test/paths.json
import fs from 'fs';
import { LEVEL_META } from '../src/core/worlds.js';
import { generateLevel } from '../src/core/levelgen.js';
import { replay, solveFrom } from '../src/core/solver.js';
import { Level } from '../src/core/level.js';
const levels = [], paths = [];
let ok = true;
for (const meta of LEVEL_META) {
  const t0 = Date.now();
  const { L, path } = generateLevel(meta);
  const data = L.toData();
  // relecture depuis les données sérialisées : on teste exactement ce qui est livré
  const L2 = Level.fromData(JSON.parse(JSON.stringify(data)));
  const res = [];
  for (const dt of [1 / 60, 1 / 30, 1 / 120]) {
    const b = replay(L2, path, { dtFn: (f) => dt * (0.85 + 0.3 * ((f * 7919) % 13) / 13) });
    res.push(b.won ? 'ok' : `ÉCHEC(${b.death}@${b.z.toFixed(1)})`);
    if (!b.won) ok = false;
  }
  const crowns = L2.crowns.map((r) => { const it = L2.items.find((i) => i.k === 'crown' && i.r === r); const p = solveFrom(L2, r, it.x); if (!p) ok = false; return p ? 'ok' : 'ÉCHEC'; });
  const ic = {}; L2.items.forEach((i) => ic[i.k] = (ic[i.k] || 0) + 1);
  const oc = {}; L2.obs.forEach((o) => oc[o.k] = (oc[o.k] || 0) + 1);
  console.log(`${meta.id} ${meta.name.padEnd(24)} ${String(L2.rows).padStart(5)} rangées  rejeu:${res.join(',')}  couronnes:${crowns.join(',')}  ${Object.entries(ic).map(([k, v]) => k + ':' + v).join(' ')}  | ${Object.entries(oc).map(([k, v]) => k + ':' + v).join(' ')}  ${Date.now() - t0}ms`);
  levels.push(data);
  paths.push(path.map((p) => [p.row, p.tx]));
}
fs.writeFileSync('src/levels.json', JSON.stringify(levels));
fs.mkdirSync('test', { recursive: true });
fs.writeFileSync('test/paths.json', JSON.stringify(paths));
console.log('taille levels.json', (fs.statSync('src/levels.json').size / 1024).toFixed(0), 'Ko');
if (!ok) { console.error('Des niveaux ont échoué'); process.exit(1); }
