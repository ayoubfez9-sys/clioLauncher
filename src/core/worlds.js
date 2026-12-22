// Les 10 mondes originaux de Lumiroll. Chaque monde = 2 niveaux.
// Couleurs en hexadécimal ; features = obstacles introduits / utilisés par le générateur.
export const WORLDS = [
  {
    id: 'prisma', name: 'Prisma', desc: 'Formes géométriques et structures futuristes',
    pal: [
      [0x3d8fe8, 0xffd0b0, 0x6a7be8, 0x5f70dc, 0x3440a0, 0xffe066, 0xff4f6f, 0xffd24a, 0x2a2a6a, 0xdfe8ff, 0xfff0d8],
      [0x6a4fd8, 0xffa0a8, 0x2aa8a8, 0x249c9c, 0x125e66, 0xfff07a, 0xff4a5e, 0xffe066, 0x1d3a5a, 0xe8dcff, 0xffe8d0],
      [0x2a1b70, 0xff7a6a, 0xe08a2e, 0xd47f26, 0x8a4a14, 0x5ff0ff, 0x4a3ad8, 0x5ff0ff, 0x2a1050, 0xd8c8ff, 0xffd8b0],
    ],
    sig: ['crushers', 'hammers'],
    sky: [0x5fb2e8, 0xe9b6d6], fog: 0xa9cbe8, fogNear: 22, fogFar: 95,
    tile: 0xb9c4ea, tileSide: 0x5c6fae, tileAlt: 0xa9b5e0, accent: 0xff5fa2, accent2: 0x5fd0ff,
    obstacle: 0xff5fa2, obstacle2: 0x7a6cff, light: 0xffffff, amb: 0xbcd6ff,
    particles: 'sparkle', decor: 'geometric', below: null,
    music: { style: 'pop', root: 60, scale: 'lydian' },
    features: ['holes', 'blocks', 'spikes', 'curve', 'barrier', 'pillars'],
    levels: ['Premier Prisme', 'Kaléidoscope'],
  },
  {
    id: 'neon', name: 'Néon Nocturne', desc: 'Néons, étoiles et ville endormie',
    pal: [
      [0x0a0830, 0x5a2a9a, 0x2b2a63, 0x343377, 0x12103a, 0x2ff3ff, 0xff3fb4, 0x2ff3ff, 0x14122a, 0x8a86ff, 0xc8c0ff],
      [0x12063a, 0xc02a8a, 0x1d3b7a, 0x244690, 0x0c1a42, 0xff4fd8, 0x2ff3ff, 0xffe14a, 0x101030, 0xb090ff, 0xffc8f0],
      [0x1c0440, 0xff5a4a, 0x4a1a72, 0x582086, 0x220a3a, 0xffe14a, 0xff6a3a, 0x2ff3ff, 0x180820, 0xd090ff, 0xffd0a0],
    ],
    sig: ['doorrun', 'sliders'],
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
    pal: [
      [0x3fa7c9, 0xffe9b0, 0x74ac42, 0x69a03a, 0x6a4526, 0xfff3a0, 0xb5522a, 0xffcf4a, 0x4a2f1a, 0xeaf6d8, 0xfff0c8],
      [0x1f7f8f, 0xffc46a, 0xb98045, 0xad753c, 0x5f3a1c, 0xc8ff6a, 0x2f8a5a, 0xff5a3a, 0x3a2413, 0xffeccc, 0xffe0a8],
      [0x162a5a, 0x3fae9a, 0x2f7f6a, 0x287360, 0x123a34, 0xffe66a, 0xe8653a, 0xffe66a, 0x1a2a28, 0xa8e0d8, 0xe0ffd8],
    ],
    sig: ['topples', 'boulders'],
    sky: [0x9fe0b0, 0xfff1c4], fog: 0xcfe8c0, fogNear: 18, fogFar: 85,
    tile: 0xb89c6a, tileSide: 0x5a3f22, tileAlt: 0xa88c5c, accent: 0x7ccf4a, accent2: 0xffd35c,
    obstacle: 0x8a5a33, obstacle2: 0xe2483d, light: 0xfff2d0, amb: 0x9fc890,
    particles: 'fireflies', decor: 'forest', below: null,
    music: { style: 'folk', root: 62, scale: 'dorian' },
    features: ['holes', 'blocks', 'poppers', 'jump', 'movplat', 'curve', 'pillars', 'sliders'],
    levels: ['Clairière', 'Racines Profondes'],
  },
  {
    id: 'dunes', name: 'Dunes d’Ocre', desc: 'Sable, roches et soleil brûlant',
    pal: [
      [0x2fa0c0, 0xffe0a0, 0xd89848, 0xcc8c3e, 0x8e4c22, 0x2fe8d8, 0xa83c28, 0x2f9fa0, 0x5a2c18, 0xfff0d8, 0xfff0c0],
      [0xd8603a, 0xffd08a, 0xa85c34, 0x9c522d, 0x582616, 0xffe08a, 0x2a9090, 0xffe08a, 0x3a1a10, 0xffe0c0, 0xffd8a0],
      [0x2a1850, 0xff7a4a, 0x6a3a6a, 0x5f325f, 0x301432, 0xffb04a, 0xff8a3a, 0x5fe0d0, 0x200c24, 0xd8a8e0, 0xffc090],
    ],
    sig: ['boulders', 'topples'],
    sky: [0xffb062, 0xffe9b8], fog: 0xf6d39a, fogNear: 20, fogFar: 92,
    tile: 0xd2ab6e, tileSide: 0x8a5a2e, tileAlt: 0xc49c60, accent: 0xe8643a, accent2: 0x3aa6c8,
    obstacle: 0xc8743a, obstacle2: 0x4f8f3a, light: 0xfff0c8, amb: 0xe6b27a,
    particles: 'sand', decor: 'desert', below: null,
    music: { style: 'desert', root: 64, scale: 'phrygianDom' },
    features: ['holes', 'pillars', 'slopes', 'sweepers', 'crumble', 'blocks', 'jump', 'spikes'],
    levels: ['Mirage', 'Tempête de Sable'],
  },
  {
    id: 'givre', name: 'Givre', desc: 'Glace, neige et cristaux',
    pal: [
      [0x3f8fd8, 0xd8f0ff, 0x6cb4e0, 0x60a8d6, 0x2a669e, 0xffffff, 0x5a4fd0, 0xbff6ff, 0x2a3a7a, 0xe8f6ff, 0xffffff],
      [0x1a3f8a, 0x8fe0e8, 0x3f7cc8, 0x3670bc, 0x193a7a, 0xaff8ff, 0xffb84a, 0xffffff, 0x1a2a5a, 0xc8e8ff, 0xf0ffff],
      [0x0a1240, 0x2fb898, 0x2a4a90, 0x244284, 0x0e1c46, 0x6affc8, 0xa88cff, 0x6affc8, 0x0c1430, 0x90d8e8, 0xd0ffe8],
    ],
    sig: ['crushers', 'doorrun'],
    sky: [0x8ec9ef, 0xdff1fb], fog: 0xc6e2f2, fogNear: 18, fogFar: 80,
    tile: 0xa9cde6, tileSide: 0x4f86ad, tileAlt: 0x98c0dc, accent: 0x52b8ff, accent2: 0xb48cff,
    obstacle: 0x7fd8ff, obstacle2: 0x3a7bd5, light: 0xffffff, amb: 0xb8dcff, glassy: true,
    particles: 'snow', decor: 'ice', below: null,
    music: { style: 'crystal', root: 61, scale: 'minorPenta' },
    features: ['holes', 'spikes', 'narrow', 'doors', 'rise', 'sliders', 'curve', 'glass'],
    levels: ['Cristal Sonore', 'Blizzard'],
  },
  {
    id: 'magma', name: 'Magma', desc: 'Lave, roches incandescentes et geysers',
    pal: [
      [0x1c0a10, 0xb5401a, 0x4a3a40, 0x544449, 0x1a1013, 0xff8a2a, 0xff5a1f, 0xffc13a, 0x1a1012, 0xffb090, 0xffc090],
      [0x2a0608, 0xff5a1a, 0x35323e, 0x3f3b48, 0x141118, 0xffc13a, 0xffa02a, 0xff4a1a, 0x16101a, 0xffa880, 0xffd0a0],
      [0x100414, 0xe82a2a, 0x5a1a22, 0x682028, 0x200608, 0xffe04a, 0xffd04a, 0xff5a1f, 0x14040a, 0xff9090, 0xffc0a0],
    ],
    sig: ['boulders', 'crushers'],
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
    pal: [
      [0x02141a, 0x0a6a64, 0x124a4c, 0x175759, 0x05201f, 0x2bffa0, 0xf0b43a, 0x2bffa0, 0x0a1a1c, 0x90f0e0, 0xd8fff0],
      [0x040a24, 0x1a4ab0, 0x1c2f6a, 0x22387a, 0x0a1230, 0x3fd0ff, 0xff5a4a, 0x3fd0ff, 0x0a0f22, 0x90b8ff, 0xd8e8ff],
      [0x180418, 0xb01a6a, 0x3a1550, 0x451a5e, 0x16051e, 0xff4f9a, 0x2bffa0, 0xffe14a, 0x12051a, 0xe8a0ff, 0xffd0f0],
    ],
    sig: ['lasergrid', 'crushers'],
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
    pal: [
      [0x3f8ff0, 0xffe0d0, 0xb48ae0, 0xa87dd6, 0x6c4aa8, 0xffe08a, 0xff8a4a, 0xffffff, 0x4a2f7a, 0xf4ecff, 0xfff4e0],
      [0xf07a70, 0xffe2a0, 0x6f80e0, 0x6374d4, 0x38429a, 0xffffff, 0xffb02a, 0xffffff, 0x2a2f6a, 0xffe8d8, 0xfff0c8],
      [0x3a2a80, 0xff9a9a, 0x4a5ac8, 0x4250ba, 0x202768, 0xffd86a, 0xffc04a, 0xffffff, 0x1a1a4a, 0xe0c8ff, 0xffd8c0],
    ],
    sig: ['boulders', 'hammers'],
    sky: [0x4f9ae6, 0xd9e6f6], fog: 0xc4d8ef, fogNear: 20, fogFar: 95,
    tile: 0xbccbe6, tileSide: 0x7f94bd, tileAlt: 0xadbde0, accent: 0xffb14a, accent2: 0x7fd0ff,
    obstacle: 0xffffff, obstacle2: 0xffb14a, light: 0xfff8ea, amb: 0xc7dcff,
    particles: 'feathers', decor: 'sky', below: 'clouds',
    music: { style: 'airy', root: 65, scale: 'majorPenta' },
    features: ['holes', 'movplat', 'jump', 'crumble', 'bumpers', 'rise', 'curve', 'glass', 'slopes'],
    levels: ['Archipel', 'Ciel de Traîne'],
  },
  {
    id: 'rouages', name: 'Rouages', desc: 'Engrenages, pistons et vapeur',
    pal: [
      [0x2a4650, 0xe8b068, 0xa07840, 0x946e38, 0x452c16, 0xffd070, 0x3f8f8f, 0xe8e0c8, 0x2a2420, 0xf0dcb8, 0xffe8c0],
      [0x3a1c14, 0xe0702a, 0x5f6a70, 0x566068, 0x23292f, 0xffb040, 0xd08a2a, 0x5ad0c8, 0x1c1a1a, 0xf0c8a0, 0xffd8a0],
      [0x120c18, 0xc03a2a, 0x7a3a2a, 0x6e3224, 0x2c0e09, 0xffe08a, 0xe8c060, 0x5ad0c8, 0x180a0c, 0xf0a890, 0xffd0a0],
    ],
    sig: ['crushers', 'hammers'],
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
    pal: [
      [0x05031a, 0x4a249a, 0x2c2a78, 0x34328a, 0x0e0c30, 0x4ae0ff, 0xff6bd5, 0x4ae0ff, 0x0c0a24, 0xa8a0ff, 0xe0d8ff],
      [0x0a0224, 0x9a2f9a, 0x5a2a90, 0x6632a0, 0x220a3c, 0xffd05a, 0x4ae0ff, 0xffd05a, 0x140622, 0xe0a0ff, 0xffe0f0],
      [0x020210, 0xf0683a, 0x1c4a7a, 0x22568c, 0x071830, 0xff9a4a, 0xffb84a, 0xff4a7a, 0x080c1a, 0xa0c8ff, 0xffd8b8],
    ],
    sig: ['lasergrid', 'boulders', 'crushers'],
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
export const PAL_KEYS = ['top', 'hor', 'tile', 'alt', 'side', 'acc', 'obs', 'obs2', 'dark', 'amb', 'sun'];
// Trois ambiances par niveau : calme, lancée, temps fort. Le 2e niveau d'un monde a son propre ordre.
export function levelPalettes(meta) {
  const p = WORLDS[meta.world].pal;
  return meta.index % 2 === 0 ? p : [p[1], p[2], p[0]];
}
export const PAL_OF_KIND = { intro: 0, plain: 0, outro: 0, learn: 1, mix: 1, precision: 1, rush: 2, finale: 2 };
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
