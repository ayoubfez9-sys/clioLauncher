// Physique déterministe de la balle. Utilisée à l'identique par le jeu, le solveur et les tests.
import { T, BALL_R, LAT, JUMP_ROWS, SUBSTEP } from './constants.js';
import { OBSTACLES } from './level.js';

export function newBall(L, row = 0, x = 0) {
  const z = row + 0.5;
  return {
    t: z / L.speed, x, tx: x, z, y: L.floorY(z), vy: 0, gvy: 0, air: false,
    alive: true, won: false, death: null, shield: false, magnetUntil: -1,
    usedPortals: new Set(), destroyed: new Set(), lastBounce: -1, events: [],
  };
}

export function cloneBall(b) {
  return { ...b, usedPortals: new Set(b.usedPortals), destroyed: new Set(b.destroyed), events: [] };
}

// opts : { hitMargin, supportMargin, events:boolean }
export function step(L, b, dt, opts = {}) {
  if (!b.alive || b.won) return b;
  const n = Math.max(1, Math.ceil(dt / (opts.substep || SUBSTEP) - 1e-9));
  const h = dt / n;
  const g = L.speed * L.speed;            // gravité proportionnelle à la vitesse² → arcs constants
  const hitR = BALL_R + (opts.hitMargin || 0);
  const sm = opts.supportMargin || 0;
  for (let i = 0; i < n; i++) {
    b.t += h;
    const zPrev = b.z;
    b.z = b.t * L.speed;
    if (opts.control) opts.control(b);
    b.x += (b.tx - b.x) * (1 - Math.exp(-LAT * h));

    // ligne d'arrivée
    if (b.z >= L.finishRow) { b.won = true; ev(b, opts, 'win'); return b; }

    const sup = L.support(b.x, b.z, b.t, sm);
    const fy = L.floorY(b.z);
    if (!b.air) {
      if (sup) {
        b.y = sup.y;
        b.gvy = (L.floorY(b.z + 0.05) - L.floorY(b.z - 0.05)) / 0.1 * L.speed;
        if (sup.type === T.LAVA) return kill(b, opts, 'lava');
        if (sup.type === T.JUMP) {
          const T_air = JUMP_ROWS / L.speed;
          const land = L.floorY(b.z + JUMP_ROWS);
          b.vy = (land - b.y + 0.5 * g * T_air * T_air) / T_air;
          b.air = true; b.jumpFrom = sup.r; ev(b, opts, 'jump');
        }
      } else {
        b.air = true; b.vy = b.gvy; b.jumpFrom = -1;
      }
    } else {
      b.vy -= g * h;
      b.y += b.vy * h;
      if (sup && b.vy <= 0 && b.y <= sup.y && b.y > sup.y - (opts.landTol || 0.45)) {
        b.y = sup.y; b.air = false; b.vy = 0; ev(b, opts, 'land');
        if (sup.type === T.LAVA) return kill(b, opts, 'lava');
      }
      if (b.y < fy - 3.2) return kill(b, opts, 'fall');
    }

    // portails
    const p = L.portalAt(b.x, b.z);
    if (p && !b.usedPortals.has(p)) {
      b.usedPortals.add(p);
      const dx = p.tx - p.x; b.x += dx; b.tx += dx; ev(b, opts, 'portal', p);
    }

    // obstacles
    const o = L.hit(b.x, b.y + BALL_R, b.z, b.t, hitR, b.destroyed);
    if (o) {
      const def = OBSTACLES[o.k];
      if (def.bounce) {
        if (b.t - b.lastBounce > 0.18) {
          const dir = Math.sign(b.x - o.x) || (o.x > L.off[Math.floor(b.z)] ? -1 : 1);
          b.tx = Math.round(o.x + dir); b.x += dir * 0.12; b.lastBounce = b.t; ev(b, opts, 'bounce', o);
        }
      } else if (b.shield && !opts.noShield) {
        b.shield = false; b.destroyed.add(o); ev(b, opts, 'shieldbreak', o);
      } else {
        b.hitObs = o; return kill(b, opts, 'hit');
      }
    }
    if (b.z < zPrev) break;
  }
  return b;
}

function kill(b, opts, why) { b.alive = false; b.death = why; ev(b, opts, 'death', why); return b; }
function ev(b, opts, type, data) { if (opts.events) b.events.push({ type, data, t: b.t }); }
