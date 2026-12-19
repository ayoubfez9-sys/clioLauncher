import { LEVEL_META } from '../src/core/worlds.js';
import { generateLevel } from '../src/core/levelgen.js';
import { newBall, step } from '../src/core/physics.js';
import { TILE_CHARS } from '../src/core/constants.js';
const i = +process.argv[2], r0 = +process.argv[3], r1 = +process.argv[4];
const { L, path } = generateLevel(LEVEL_META[i]);
for (let r = r0; r <= r1; r++) {
  const p = path.find(p => p.row === r);
  console.log(r, L.cells[r].map(v => TILE_CHARS[v]).join(''), 'off', L.off[r], 'h', L.hgt[r], 'tx', p && p.tx, 'x', p && p.x.toFixed(2), p && p.air ? 'AIR' : '', (L.buckets[r]||[]).map(o => o.k).join(','));
}
const tx = new Map(path.map(p => [p.row, p.tx])); let last = -1;
const b = newBall(L, 0, 0);
const control = (bb) => { const r = Math.floor(bb.z + 1e-9); if (r !== last) { last = r; if (tx.has(r + 1)) bb.tx = tx.get(r + 1); } };
control(b);
while (b.alive && !b.won) { step(L, b, 1/60, { control }); if (b.z > r0 && b.z < r1 + 1) console.log('z', b.z.toFixed(2), 'x', b.x.toFixed(2), 'tx', b.tx, 'y', b.y.toFixed(2), b.air ? 'air' : ''); }
console.log(b.death);
