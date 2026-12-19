import { LEVEL_META } from './core/worlds.js';

const doneCount = (d) => LEVEL_META.filter((m) => d.levels[m.id] && d.levels[m.id].done).length;
const starCount = (d) => LEVEL_META.reduce((a, m) => a + ((d.levels[m.id] && d.levels[m.id].stars) || []).reduce((x, y) => x + y, 0), 0);

export const ACHIEVEMENTS = [
  { id: 'first_win', name: 'Premier tour', desc: 'Terminer un niveau', reward: 50, test: (d) => doneCount(d) >= 1, progress: (d) => [doneCount(d), 1] },
  { id: 'world_3', name: 'Explorateur', desc: 'Terminer 6 niveaux', reward: 150, test: (d) => doneCount(d) >= 6, progress: (d) => [doneCount(d), 6] },
  { id: 'half', name: 'À mi-chemin', desc: 'Terminer 10 niveaux', reward: 250, test: (d) => doneCount(d) >= 10, progress: (d) => [doneCount(d), 10] },
  { id: 'all', name: 'Maître des mondes', desc: 'Terminer les 20 niveaux', reward: 1000, test: (d) => doneCount(d) >= 20, progress: (d) => [doneCount(d), 20] },
  { id: 'dia_100', name: 'Poche pleine', desc: 'Collecter 100 diamants', reward: 50, test: (d) => d.stats.diamonds >= 100, progress: (d) => [d.stats.diamonds, 100] },
  { id: 'dia_1000', name: 'Trésorier', desc: 'Collecter 1 000 diamants', reward: 200, test: (d) => d.stats.diamonds >= 1000, progress: (d) => [d.stats.diamonds, 1000] },
  { id: 'dia_5000', name: 'Mine de cristal', desc: 'Collecter 5 000 diamants', reward: 500, test: (d) => d.stats.diamonds >= 5000, progress: (d) => [d.stats.diamonds, 5000] },
  { id: 'perfect', name: 'Perfection', desc: 'Obtenir les 3 étoiles d’un niveau', reward: 100 },
  { id: 'stars_30', name: 'Constellation', desc: 'Obtenir 30 étoiles', reward: 300, test: (d) => starCount(d) >= 30, progress: (d) => [starCount(d), 30] },
  { id: 'stars_60', name: 'Voie lactée', desc: 'Obtenir les 60 étoiles', reward: 800, test: (d) => starCount(d) >= 60, progress: (d) => [starCount(d), 60] },
  { id: 'secret_1', name: 'Œil de lynx', desc: 'Trouver un objet secret', reward: 100, test: (d) => d.stats.secrets >= 1, progress: (d) => [d.stats.secrets, 1] },
  { id: 'secret_10', name: 'Archéologue', desc: 'Trouver 10 objets secrets', reward: 400, test: (d) => d.stats.secrets >= 10, progress: (d) => [d.stats.secrets, 10] },
  { id: 'no_crown', name: 'D’une traite', desc: 'Terminer un niveau sans reprendre à une couronne', reward: 100 },
  { id: 'extreme', name: 'Extrémiste', desc: 'Terminer un niveau Extrême', reward: 400 },
  { id: 'deaths_50', name: 'Persévérance', desc: 'Chuter ou se heurter 50 fois', reward: 80, test: (d) => d.stats.deaths >= 50, progress: (d) => [d.stats.deaths, 50] },
  { id: 'jumps_100', name: 'Kangourou', desc: 'Faire 100 sauts', reward: 120, test: (d) => d.stats.jumps >= 100, progress: (d) => [d.stats.jumps, 100] },
  { id: 'portals_25', name: 'Voyageur', desc: 'Traverser 25 portails', reward: 150, test: (d) => d.stats.portals >= 25, progress: (d) => [d.stats.portals, 25] },
  { id: 'skins_4', name: 'Collectionneur', desc: 'Posséder 4 balles', reward: 200, test: (d) => d.skins.owned.length >= 4, progress: (d) => [d.skins.owned.length, 4] },
];
