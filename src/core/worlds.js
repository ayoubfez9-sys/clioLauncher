// Les 10 mondes originaux de Lumiroll. Chaque monde = 2 niveaux.
// Couleurs en hexadécimal ; features = obstacles introduits / utilisés par le générateur.
export const WORLDS = [
  {
    id: 'prisma', name: 'Prisma', desc: 'Formes géométriques et structures futuristes',
    sky: [0x7fd3ff, 0xffd6f0], fog: 0xbfe3ff, fogNear: 22, fogFar: 95,
    tile: 0xf4f7ff, tileSide: 0x8aa0d8, tileAlt: 0xe3e9ff, accent: 0xff5fa2, accent2: 0x5fd0ff,
    obstacle: 0xff5fa2, obstacle2: 0x7a6cff, light: 0xffffff, amb: 0xbcd6ff,
    particles: 'sparkle', decor: 'geometric', below: null,
    music: { style: 'pop', root: 60, scale: 'lydian' },
    features: ['holes', 'blocks', 'spikes', 'curve', 'barrier', 'pillars'],
    levels: ['Premier Prisme', 'Kaléidoscope'],
  },
  {
    id: 'neon', name: 'Néon Nocturne', desc: 'Néons, étoiles et ville endormie',
    sky: [0x07051a, 0x3a1060], fog: 0x1a0b3a, fogNear: 20, fogFar: 90,
    tile: 0x2a2450, tileSide: 0x120e2a, tileAlt: 0x342c63, accent: 0xff2fd0, accent2: 0x29f3ff,
    obstacle: 0x29f3ff, obstacle2: 0xff2fd0, light: 0xb9a6ff, amb: 0x4a3a90,
    particles: 'stars', decor: 'city', below: null, night: true,
    music: { style: 'synthwave', root: 57, scale: 'minor' },
    features: ['holes', 'blocks', 'pillars', 'sliders', 'crumble', 'curve', 'narrow'],
    levels: ['Minuit Électrique', 'Boulevard Fluo'],
  },
  {
    id: 'sylve', name: 'Sylve', desc: 'Forêt suspendue, mousse et lucioles',
    sky: [0x9fe0b0, 0xfff1c4], fog: 0xcfe8c0, fogNear: 18, fogFar: 85,
    tile: 0xd9c49a, tileSide: 0x6b4f2e, tileAlt: 0xcbb486, accent: 0x7ccf4a, accent2: 0xffd35c,
    obstacle: 0x8a5a33, obstacle2: 0xe2483d, light: 0xfff2d0, amb: 0x9fc890,
    particles: 'fireflies', decor: 'forest', below: null,
    music: { style: 'folk', root: 62, scale: 'dorian' },
    features: ['holes', 'blocks', 'poppers', 'jump', 'movplat', 'curve', 'pillars', 'sliders'],
    levels: ['Clairière', 'Racines Profondes'],
  },
  {
    id: 'dunes', name: 'Dunes d’Ocre', desc: 'Sable, roches et soleil brûlant',
    sky: [0xffb062, 0xffe9b8], fog: 0xf6d39a, fogNear: 20, fogFar: 92,
    tile: 0xf2d29b, tileSide: 0xb07a43, tileAlt: 0xe9c588, accent: 0xe8643a, accent2: 0x3aa6c8,
    obstacle: 0xc8743a, obstacle2: 0x4f8f3a, light: 0xfff0c8, amb: 0xe6b27a,
    particles: 'sand', decor: 'desert', below: null,
    music: { style: 'desert', root: 64, scale: 'phrygianDom' },
    features: ['holes', 'pillars', 'slopes', 'sweepers', 'crumble', 'blocks', 'jump', 'spikes'],
    levels: ['Mirage', 'Tempête de Sable'],
  },
  {
    id: 'givre', name: 'Givre', desc: 'Glace, neige et cristaux',
    sky: [0xcfefff, 0xffffff], fog: 0xe3f4ff, fogNear: 18, fogFar: 80,
    tile: 0xeaf8ff, tileSide: 0x7fb6d8, tileAlt: 0xd5efff, accent: 0x52b8ff, accent2: 0xb48cff,
    obstacle: 0x7fd8ff, obstacle2: 0x3a7bd5, light: 0xffffff, amb: 0xb8dcff, glassy: true,
    particles: 'snow', decor: 'ice', below: null,
    music: { style: 'crystal', root: 61, scale: 'minorPenta' },
    features: ['holes', 'spikes', 'narrow', 'doors', 'rise', 'sliders', 'curve', 'glass'],
    levels: ['Cristal Sonore', 'Blizzard'],
  },
  {
    id: 'magma', name: 'Magma', desc: 'Lave, roches incandescentes et geysers',
    sky: [0x1a0402, 0x7a1d05], fog: 0x3a0c04, fogNear: 18, fogFar: 85,
    tile: 0x3b302c, tileSide: 0x1a1210, tileAlt: 0x463a34, accent: 0xff5a1f, accent2: 0xffc13a,
    obstacle: 0x2a2220, obstacle2: 0xff5a1f, light: 0xffb38a, amb: 0x7a2a14, night: true,
    particles: 'embers', decor: 'volcano', below: 'lava',
    music: { style: 'magma', root: 52, scale: 'phrygian' },
    features: ['holes', 'lava', 'boom', 'poppers', 'hammers', 'blocks', 'jump', 'spikes'],
    levels: ['Cœur Ardent', 'Éruption'],
  },
  {
    id: 'circuit', name: 'Circuit', desc: 'Circuits imprimés et flux de données',
    sky: [0x020b10, 0x053a3a], fog: 0x032326, fogNear: 20, fogFar: 88,
    tile: 0x0f2a2e, tileSide: 0x041214, tileAlt: 0x123439, accent: 0x2bff9e, accent2: 0xff3b6b,
    obstacle: 0x16353a, obstacle2: 0x2bff9e, light: 0x9cffe0, amb: 0x0f5a50, night: true,
    particles: 'pixels', decor: 'circuit', below: 'board',
    music: { style: 'chip', root: 57, scale: 'minor' },
    features: ['holes', 'lasers', 'sliders', 'portals', 'blocks', 'narrow', 'boom', 'curve'],
    levels: ['Bus de Données', 'Surcharge'],
  },
  {
    id: 'nuees', name: 'Nuées', desc: 'Nuages et îles flottantes',
    sky: [0x6fb8ff, 0xfff3fa], fog: 0xe6f1ff, fogNear: 20, fogFar: 95,
    tile: 0xffffff, tileSide: 0xc9d8f0, tileAlt: 0xf1f6ff, accent: 0xffb14a, accent2: 0x7fd0ff,
    obstacle: 0xffffff, obstacle2: 0xffb14a, light: 0xfff8ea, amb: 0xc7dcff,
    particles: 'feathers', decor: 'sky', below: 'clouds',
    music: { style: 'airy', root: 65, scale: 'majorPenta' },
    features: ['holes', 'movplat', 'jump', 'crumble', 'bumpers', 'rise', 'curve', 'glass', 'slopes'],
    levels: ['Archipel', 'Ciel de Traîne'],
  },
  {
    id: 'rouages', name: 'Rouages', desc: 'Engrenages, pistons et vapeur',
    sky: [0x2b2018, 0x7a5a3a], fog: 0x4a3828, fogNear: 18, fogFar: 85,
    tile: 0x8a7458, tileSide: 0x3a2c1e, tileAlt: 0x9a8264, accent: 0xffb23a, accent2: 0x5ac8c8,
    obstacle: 0xb08a4a, obstacle2: 0x6a6a72, light: 0xffe1b0, amb: 0x7a5a3a,
    particles: 'steam', decor: 'gears', below: null,
    music: { style: 'industrial', root: 55, scale: 'mixolydian' },
    features: ['hammers', 'spinners', 'doors', 'sweepers', 'holes', 'blocks', 'poppers', 'movplat'],
    levels: ['Horlogerie', 'Machine Infernale'],
  },
  {
    id: 'cosmos', name: 'Cosmos', desc: 'Galaxies, planètes et portails',
    sky: [0x02010a, 0x1c0a40], fog: 0x0a0520, fogNear: 22, fogFar: 100,
    tile: 0x1d1840, tileSide: 0x0a0820, tileAlt: 0x262052, accent: 0xb26bff, accent2: 0x4ae0ff,
    obstacle: 0x3a2f80, obstacle2: 0xff6bd5, light: 0xd7c8ff, amb: 0x3a2a80, night: true,
    particles: 'stars', decor: 'cosmic', below: null,
    music: { style: 'epic', root: 50, scale: 'minor' },
    features: ['portals', 'orbiters', 'lasers', 'spinners', 'holes', 'hammers', 'sliders', 'jump', 'crumble', 'boom', 'doors'],
    levels: ['Nébuleuse', 'Horizon des Événements'],
  },
];

// Méta des 20 niveaux, dans l’ordre de progression.
export const LEVEL_META = [];
WORLDS.forEach((w, wi) => {
  w.levels.forEach((name, li) => {
    const i = wi * 2 + li;
    LEVEL_META.push({
      index: i,
      id: `L${String(i + 1).padStart(2, '0')}`,
      name,
      world: wi,
      tier: Math.min(4, Math.floor(i / 4)),
      d: i / 19,                                   // difficulté 0..1
      bpm: Math.round(112 + i * 2.6),
      seconds: Math.round(70 + i * 2.6),           // durée approximative
      seed: 1009 * (i + 1) + 77,
    });
  });
});
