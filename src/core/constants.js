// Constantes partagées par la logique, le rendu et les tests.
export const W = 7;                // colonnes max de la piste (impair : colonnes centrées sur des entiers)
export const HALF = (W - 1) / 2;
export const RPB = 4;              // rangées par temps (1 rangée = une double-croche)
export const RPBAR = 16;           // rangées par mesure (4/4)
export const BALL_R = 0.3;         // rayon de la balle
export const LAT = 55;             // réactivité latérale (1/s)
export const JUMP_ROWS = 4;        // longueur d'un saut de tremplin (rangées)
export const SUBSTEP = 1 / 240;    // pas physique maximal

// Types de dalles
export const T = {
  EMPTY: 0,
  FLOOR: 1,
  CRUMBLE: 2,    // tombe juste avant l'arrivée (devient un trou)
  RISE: 3,       // surgit d'en bas juste avant l'arrivée (devient sol)
  LAVA: 4,       // zone mortelle
  JUMP: 5,       // tremplin
  BOOM: 6,       // explose avant l'arrivée
  BOOM_AFTER: 7, // explose après le passage (spectacle)
  FINISH: 8,
  GLASS: 9,      // sol normal, rendu « suspendu » translucide
};
export const TILE_CHARS = '.#crl^xXFg';
export const charToTile = (ch) => Math.max(0, TILE_CHARS.indexOf(ch));

// Temps des dalles dynamiques (relatif à l'arrivée de la balle sur la rangée, en secondes)
export const CRUMBLE_LEAD = 0.85;
export const CRUMBLE_WARN = 1.6;
export const RISE_LEAD = 0.42;
export const RISE_DUR = 0.22;
export const BOOM_LEAD = 0.55;
export const BOOM_WARN = 1.4;

export const TIERS = ['Facile', 'Normal', 'Difficile', 'Très difficile', 'Extrême'];
