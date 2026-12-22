// Compositeur procédural : chaque niveau a sa propre chanson originale, déterminée par
// son monde (style, gamme, tonalité), sa graine et l'énergie de ses sections.
import { mulberry32 } from '../core/rng.js';

export const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10], lydian: [0, 2, 4, 6, 7, 9, 11], mixolydian: [0, 2, 4, 5, 7, 9, 10],
  phrygianDom: [0, 1, 4, 5, 7, 8, 10], minorPenta: [0, 3, 5, 7, 10], majorPenta: [0, 2, 4, 7, 9],
};

// Paramètres sonores des styles (lus par le moteur audio)
export const STYLES = {
  pop:        { progs: [[0, 4, 5, 3], [0, 5, 3, 4], [3, 4, 0, 0]], bass: 'square', arp: 'square', lead: 'triangle', pad: 'sawtooth', kit: 'pop', swing: 0, arpRate: 2, reverb: 0.25, delay: 0.18 },
  synthwave:  { progs: [[0, 5, 2, 6], [0, 3, 5, 4], [5, 3, 0, 4]], bass: 'sawtooth', arp: 'sawtooth', lead: 'sawtooth', pad: 'sawtooth', kit: 'gated', swing: 0, arpRate: 1, reverb: 0.4, delay: 0.3 },
  folk:       { progs: [[0, 3, 6, 0], [0, 6, 3, 4], [0, 4, 3, 0]], bass: 'triangle', arp: 'pluck', lead: 'square', pad: 'triangle', kit: 'wood', swing: 0.12, arpRate: 2, reverb: 0.3, delay: 0.2 },
  desert:     { progs: [[0, 1, 0, 6], [0, 6, 5, 1], [0, 1, 6, 0]], bass: 'sawtooth', arp: 'pluck', lead: 'square', pad: 'sawtooth', kit: 'tribal', swing: 0.08, arpRate: 2, reverb: 0.35, delay: 0.25 },
  crystal:    { progs: [[0, 3, 1, 4], [0, 2, 3, 1], [3, 1, 0, 4]], bass: 'sine', arp: 'bell', lead: 'bell', pad: 'triangle', kit: 'soft', swing: 0, arpRate: 2, reverb: 0.55, delay: 0.35 },
  magma:      { progs: [[0, 1, 0, 5], [0, 5, 6, 1], [0, 0, 1, 6]], bass: 'sawtooth', arp: 'square', lead: 'sawtooth', pad: 'sawtooth', kit: 'heavy', swing: 0, arpRate: 1, reverb: 0.3, delay: 0.15, dist: true },
  chip:       { progs: [[0, 5, 3, 4], [0, 6, 5, 4], [0, 3, 6, 4]], bass: 'square', arp: 'square', lead: 'square', pad: 'square', kit: 'chip', swing: 0, arpRate: 4, reverb: 0.12, delay: 0.2 },
  airy:       { progs: [[0, 3, 4, 2], [0, 4, 1, 3], [3, 0, 4, 0]], bass: 'sine', arp: 'triangle', lead: 'triangle', pad: 'sawtooth', kit: 'soft', swing: 0.06, arpRate: 2, reverb: 0.6, delay: 0.35 },
  industrial: { progs: [[0, 6, 3, 4], [0, 4, 6, 0], [0, 3, 0, 6]], bass: 'square', arp: 'pluck', lead: 'sawtooth', pad: 'sawtooth', kit: 'metal', swing: 0.05, arpRate: 2, reverb: 0.3, delay: 0.2, dist: true },
  epic:       { progs: [[0, 5, 2, 6], [0, 3, 6, 4], [5, 6, 0, 0]], bass: 'sawtooth', arp: 'sawtooth', lead: 'sawtooth', pad: 'sawtooth', kit: 'big', swing: 0, arpRate: 2, reverb: 0.55, delay: 0.3 },
};

export function createSong(music, sections) {
  const R = mulberry32(music.seed * 31 + 7);
  const style = STYLES[music.style] || STYLES.pop;
  const scale = SCALES[music.scale] || SCALES.minor;
  const root = music.root;
  const prog = style.progs[Math.floor(R() * style.progs.length)];
  const N = scale.length;
  const deg = (d, oct = 0) => { const o = Math.floor(d / N); const i = ((d % N) + N) % N; return root + scale[i] + 12 * (o + oct); };

  // énergie par mesure
  const barInfo = [];
  for (const s of sections) for (let i = 0; i < s.bars; i++) barInfo.push({ e: s.energy, kind: s.kind, first: i === 0, last: i === s.bars - 1, idx: i });
  const energyAt = (bar) => (barInfo[bar] || { e: 1, kind: 'outro' });

  // deux motifs mélodiques de 2 mesures (A : question, B : réponse) pour des phrases de 8 mesures
  const mkMotif = (start) => {
    const out = []; let p = start;
    for (let s = 0; s < 32; s++) {
      const strong = s % 4 === 0;
      if (R() < (strong ? 0.75 : s % 2 === 0 ? 0.35 : 0.12)) {
        p += Math.floor(R() * 5) - 2; if (p < 0) p = 1; if (p > 9) p = 8;
        out.push({ s, d: p, len: strong && R() < 0.5 ? 3 : 1 });
      }
    }
    // la réponse se termine sur la tonique
    if (start === 0 && out.length) out[out.length - 1].d = 7;
    return out;
  };
  const motif = mkMotif(4), motifB = mkMotif(0);
  const arpShape = [[0, 1, 2, 1], [0, 2, 1, 2], [0, 1, 2, 3], [2, 1, 0, 1]][Math.floor(R() * 4)];
  const bassShape = [[0, 0, 7, 0], [0, 7, 0, 7], [0, 0, 0, 12], [0, 12, 7, 0]][Math.floor(R() * 4)];

  const cache = new Map();
  function barEvents(bar) {
    if (cache.has(bar)) return cache.get(bar);
    const info = energyAt(bar), e = info.e;
    const chordDeg = prog[bar % 4];
    const ev = [];
    const add = (inst, s, n, v, d = 1) => ev.push({ inst, s, n, v, d });
    const chord = [deg(chordDeg), deg(chordDeg + 2), deg(chordDeg + 4)];
    const outro = info.kind === 'outro';

    // pad
    if (e <= 1 || info.kind === 'finale' || outro || R() < 0.5) for (const n of chord) add('pad', 0, n, e === 0 ? 0.5 : 0.35, 16);
    // basse
    if (e >= 1 || outro) {
      for (let s = 0; s < 16; s += 2) {
        if (e === 1 && s % 4 !== 0) continue;
        const o = bassShape[(s / 2) % 4];
        add('bass', s, deg(chordDeg, -2) + o, s % 4 === 0 ? 0.9 : 0.7, e >= 3 ? 1.5 : 2);
      }
    }
    // arpège
    if (e >= 1 || info.kind === 'plain') {
      const rate = e >= 3 ? Math.max(1, Math.floor(style.arpRate / 2)) : style.arpRate;
      for (let s = 0; s < 16; s += rate) {
        const i = arpShape[(s / rate) % 4];
        add('arp', s, deg(chordDeg + i * 2, e >= 2 ? 1 : 0), 0.5 + (s % 4 === 0 ? 0.2 : 0), rate);
      }
    }
    // mélodie
    if (e >= 2 || (info.kind === 'plain' && bar % 2 === 1)) {
      const half = (bar % 2) * 16;
      const mm = bar % 8 < 4 ? motif : motifB;
      for (const m of mm) if (m.s >= half && m.s < half + 16) {
        const vary = (bar % 4 === 3 && m.s % 8 === 4) ? 2 : 0;
        add('lead', m.s - half, deg(chordDeg + m.d + vary, 1), 0.55, m.len * 2);
        if (info.kind === 'finale' || (e >= 3 && bar % 8 >= 4)) add('lead', m.s - half, deg(chordDeg + m.d + vary, 2), 0.3, m.len * 2);
      }
    }
    // batterie
    if (e >= 1 && !(info.kind === 'plain')) {
      for (let s = 0; s < 16; s += 4) add('kick', s, 0, 1);
      if (e >= 3 && style.kit !== 'soft') add('kick', 14, 0, 0.7);
    } else if (info.kind === 'plain' || e === 0) add('kick', 0, 0, 0.6);
    if (e >= 2) { add('snare', 4, 0, 0.9); add('snare', 12, 0, 0.9); if (style.kit === 'gated' || style.kit === 'big') add('clap', 12, 0, 0.6); }
    if (e >= 1) for (let s = 2; s < 16; s += 4) add('ohat', s, 0, e >= 2 ? 0.5 : 0.3);
    if (e >= 2) for (let s = 0; s < 16; s += (e >= 3 ? 1 : 2)) if (s % 4 !== 2) add('hat', s, 0, s % 2 ? 0.25 : 0.4);
    if (style.kit === 'metal' && e >= 2) { add('metal', 6, 0, 0.5); add('metal', 11, 0, 0.4); }
    if (style.kit === 'tribal' && e >= 1) { add('tom', 3, 0, 0.6); add('tom', 10, 0, 0.5); add('tom', 14, 0, 0.45); }
    if (style.kit === 'wood' && e >= 1) { add('wood', 6, 0, 0.5); add('wood', 14, 0, 0.4); }
    // roulement de fin de section vers une section plus intense
    const next = energyAt(bar + 1);
    if (info.last && next.e > e) for (let s = 8; s < 16; s++) add('snare', s, 0, 0.3 + (s - 8) * 0.08);
    if (info.last && next.e >= 3 && e < 3) add('riser', 0, 0, 0.8, 16);
    if (info.first && e >= 3) { add('crash', 0, 0, 0.8); add('impact', 0, 0, 1); }
    cache.set(bar, ev);
    return ev;
  }

  return { bpm: music.bpm, style, barEvents, energyAt, totalBars: barInfo.length };
}
