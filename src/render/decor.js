// Décors originaux : un monument animé à l'horizon de chaque monde (on s'en rapproche au fil du niveau),
// des îlots de part et d'autre de la piste, des portiques aux temps forts et un sol lointain.
import * as THREE from 'three';
import { HALF } from '../core/constants.js';
import { Kit, propMaterial } from './shading.js';
import { mulberry32 } from '../core/rng.js';

const PI = Math.PI, TAU = PI * 2;
const Bx = (w, h, d) => new THREE.BoxGeometry(w, h, d), Cy = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n), Sp = (r, n = 12) => new THREE.SphereGeometry(r, n, Math.round(n * 0.7));
const Co = (r, h, n = 7) => new THREE.ConeGeometry(r, h, n), Ico = (r, d = 1) => new THREE.IcosahedronGeometry(r, d), Oct = (r) => new THREE.OctahedronGeometry(r), To = (r, t, a = 6, b = 28, arc = TAU) => new THREE.TorusGeometry(r, t, a, b, arc);
const isle = (k, top, rock, r = 2) => k.add(Cy(r, r * 0.86, 0.5, 9), top, { p: [0, -0.25, 0] }).add(Co(r * 0.86, r * 1.7, 9), rock, { p: [0, -0.5 - r * 0.85, 0], r: [PI, 0, 0] });

// ------------------------------------------------------------------ îlots (sommet à y = 0)
const PROPS = {
  geometric: [
    (k) => isle(k, 0x8f9cf0, 0x4a4fb0).add(Oct(0.9), [0xff6f91, 0.15], { p: [0, 1.6, 0], s: [0.8, 1.7, 0.8] }).add(Oct(0.5), [0xffe066, 0.2], { p: [1, 0.7, 0.4], s: [0.8, 1.5, 0.8] }).add(Oct(0.4), [0x5ff0ff, 0.2], { p: [-0.9, 0.6, 0.5], s: [0.8, 1.5, 0.8] }),
    (k) => isle(k, 0x7fd8d0, 0x357f88, 1.7).add(To(1.1, 0.2, 6, 22), 0xffb0a0, { p: [0, 1.5, 0] }).add(Ico(0.45, 0), [0xffe066, 0.35], { p: [0, 1.5, 0] }),
    (k) => isle(k, 0xffc078, 0xa85a50, 1.8).add(Co(0.9, 2.6, 4), 0x6a7be8, { p: [0, 1.3, 0] }).add(Bx(0.7, 0.7, 0.7), 0xff6f91, { p: [1, 0.35, 0.5], r: [0, 0.6, 0] }).add(Sp(0.4), 0xffffff, { p: [-0.9, 0.4, 0.7], smooth: true }),
  ],
  city: [0, 1, 2].map((v) => (k) => {
    const h = [9, 6.5, 12][v], c = [0x2a2766, 0x3a1f6a, 0x1d2a66][v], n = [0x2ff3ff, 0xff4fd8, 0xffe14a][v];
    k.add(Bx(2.8, h + 8, 2.8), c, { p: [0, h / 2 - 6, 0] }).add(Bx(3, 0.18, 3), [n, 0.9], { p: [0, h - 1.9, 0] }).add(Bx(1.6, 1.2, 1.6), c, { p: [0, h - 1.3, 0] }).add(Cy(0.05, 0.05, 2, 5), 0x8888aa, { p: [0.4, h + 0.2, 0] }).add(Sp(0.14, 6), [0xff4a4a, 1], { p: [0.4, h + 1.2, 0] });
    const R = mulberry32(v + 4); for (let y = -5; y < h - 2.5; y += 0.8) for (let x = -1; x <= 1; x++) { if (R() < 0.55) k.add(Bx(0.5, 0.36, 0.05), [R() < 0.6 ? 0xffd890 : n, 0.75], { p: [x * 0.8, y, 1.41] }); for (const s of [-1, 1]) if (R() < 0.45) k.add(Bx(0.05, 0.36, 0.5), [R() < 0.6 ? 0xffd890 : n, 0.75], { p: [s * 1.41, y, x * 0.8] }); }
    k.add(Bx(0.3, 3, 0.9), [n, 0.85], { p: [1.7, h * 0.4, 1] });
  }),
  forest: [
    (k) => { isle(k, 0x86c05a, 0x6a4a30, 2.1).add(Cy(0.18, 0.28, 1.4, 7), 0x6a4526, { p: [0, 0.7, 0] }); for (let i = 0; i < 3; i++) k.add(Co(1.25 - i * 0.3, 1.4, 8), [0x2f8a5a, 0x3f9f5a, 0x62b85a][i], { p: [0, 1.7 + i * 0.85, 0], r: [0, i, 0] }); k.add(Ico(0.45, 0), 0x3f9f5a, { p: [1.2, 0.25, 0.7] }); },
    (k) => isle(k, 0x98cc62, 0x5f452c, 1.9).add(Cy(0.2, 0.34, 1.5, 7), 0x7a5230, { p: [0, 0.75, 0] }).add(Ico(1.15), 0xf0a03a, { p: [0, 2.2, 0] }).add(Ico(0.8), 0xffc04a, { p: [0.75, 1.8, 0.4] }).add(Ico(0.7), 0xe07a3a, { p: [-0.7, 1.9, 0.3] }).add(Sp(0.14, 7), [0xfff2a0, 1], { p: [0.9, 1.0, 0.7] }).add(Sp(0.14, 7), [0xfff2a0, 1], { p: [-0.8, 1.05, 0.8] }),
    (k) => { isle(k, 0x74ac42, 0x6a4a30, 1.7); for (const [x, z, h, c] of [[0, 0, 1.5, 0xd84a3a], [0.8, 0.5, 0.9, 0xf0c04a], [-0.7, 0.6, 0.7, 0xd84a3a]]) k.add(Cy(0.12 * h, 0.17 * h, h, 7), 0xf2e6cc, { p: [x, h / 2, z] }).add(new THREE.SphereGeometry(0.62 * h, 11, 5, 0, TAU, 0, PI / 2), c, { p: [x, h * 0.92, z], s: [1, 0.8, 1] }); },
  ],
  desert: [
    (k) => isle(k, 0xe8b468, 0x9a5a34, 2).add(Cy(1, 1.2, 1.4, 7), 0xc0683a, { p: [0, 0.7, 0] }).add(Cy(0.8, 1, 0.7, 7), 0xe08a4a, { p: [0.1, 1.7, 0] }).add(Cy(0.85, 0.75, 0.5, 7), 0xb0582f, { p: [0.05, 2.3, 0] }),
    (k) => { isle(k, 0xf0c078, 0x9a5a34, 1.7).add(new THREE.CapsuleGeometry(0.3, 1.7, 3, 8), 0x2f8a6a, { p: [0, 1.1, 0] }).add(Sp(0.17, 6), [0xff6f91, 0.2], { p: [0, 2.3, 0] }); for (const s of [-1, 1]) k.add(new THREE.CapsuleGeometry(0.16, 0.6, 3, 7), 0x2f8a6a, { p: [s * 0.62, 1.4 + s * 0.2, 0] }).add(new THREE.CapsuleGeometry(0.13, 0.3, 3, 7), 0x2f8a6a, { p: [s * 0.4, 1.05 + s * 0.2, 0], r: [0, 0, PI / 2] }); },
    (k) => isle(k, 0xe8b468, 0x8a4a2c, 1.8).add(Bx(0.7, 2.8, 0.7), 0xe8d0a0, { p: [-0.8, 1.4, 0] }).add(Bx(0.7, 2.2, 0.7), 0xe8d0a0, { p: [0.8, 1.1, 0] }).add(Bx(2.5, 0.45, 0.85), 0xd8b480, { p: [0, 2.6, 0], r: [0, 0, -0.17] }).add(Sp(0.24, 8), [0x2fe8d8, 0.8], { p: [0, 1.2, 0] }),
  ],
  ice: [
    (k) => isle(k, 0xf4fbff, 0x5f9ccc, 1.9).add(Co(0.55, 3, 5), 0x9fe0ff, { p: [0, 1.4, 0] }).add(Co(0.4, 2, 5), 0xc8f0ff, { p: [0.6, 0.9, 0.3], r: [0, 0, -0.3] }).add(Co(0.35, 1.7, 5), 0x7fb8f0, { p: [-0.55, 0.8, 0.3], r: [0, 0, 0.35] }),
    (k) => { isle(k, 0xffffff, 0x6aa4d0, 1.8).add(Cy(0.15, 0.22, 0.9, 6), 0x5a4a5a, { p: [0, 0.45, 0] }); for (let i = 0; i < 3; i++) k.add(Co(1.1 - i * 0.28, 0.55, 8), 0x2f6a8a, { p: [0, 1.0 + i * 0.72, 0] }).add(Co(0.98 - i * 0.28, 0.5, 8), 0xffffff, { p: [0, 1.2 + i * 0.72, 0] }); },
    (k) => isle(k, 0xe8f8ff, 0x5f9ccc, 1.5).add(To(0.95, 0.24, 5, 12, PI), 0xaee6ff, { p: [0, 0, 0], s: [1, 1.7, 1] }).add(Oct(0.35), [0xffffff, 0.5], { p: [0, 0.8, 0], s: [0.7, 1.4, 0.7] }),
  ],
  volcano: [
    (k) => { for (const [x, z, h, a] of [[0, 0, 3.4, 0.7], [0.9, 0.5, 2, 0.55], [-0.9, 0.3, 2.6, 0.6], [0.1, 1.1, 1.3, 0.5], [0.4, -0.9, 2.7, 0.6]]) k.add(Cy(a, a, h + 8, 6), 0x3a3038, { p: [x, h / 2 - 4, z] }).add(Cy(a * 0.72, a * 0.72, 0.06, 6), [0xff6a1f, 0.9], { p: [x, h + 0.02, z] }); },
    (k) => isle(k, 0x4a3a40, 0x241a20, 1.8).add(new THREE.DodecahedronGeometry(1.1), 0x5a4448, { p: [0, 0.7, 0] }).add(new THREE.DodecahedronGeometry(0.55), [0xff8a2a, 0.85], { p: [0.6, 1.1, 0.7] }).add(new THREE.DodecahedronGeometry(0.4), [0xffc13a, 0.9], { p: [-0.6, 0.5, 0.95] }),
    (k) => k.add(Co(1.9, 3.4, 8), 0x33272d, { p: [0, 0.2, 0] }).add(Cy(0.5, 0.62, 0.22, 8), [0xff5a1f, 1], { p: [0, 1.62, 0] }).add(Bx(0.32, 2.4, 0.1), [0xff8a2a, 0.9], { p: [0, 0.4, 1.02], r: [-0.5, 0, 0] }),
  ],
  circuit: [
    (k) => { k.add(Bx(3, 0.5, 3), 0x175759, { p: [0, -0.25, 0] }).add(Bx(1.9, 0.7, 1.9), 0x0c2226, { p: [0, 0.35, 0] }).add(Bx(1.2, 0.06, 1.2), [0x2bffa0, 0.8], { p: [0, 0.73, 0] }); for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) k.add(Bx(0.18, 0.16, 0.5), 0xe8c060, { p: [i * 0.36, 0.08, s * 1.15] }).add(Bx(0.5, 0.16, 0.18), 0xe8c060, { p: [s * 1.15, 0.08, i * 0.36] }); },
    (k) => { k.add(Bx(2.6, 0.5, 2.6), 0x124a4c, { p: [0, -0.25, 0] }); for (const [x, z, h, c] of [[-0.6, -0.4, 2.4, 0xff5a4a], [0.6, 0.1, 1.8, 0x3fd0ff], [-0.3, 0.8, 1.2, 0xf0b43a]]) k.add(Cy(0.42, 0.42, h, 12), c, { p: [x, h / 2, z] }).add(Cy(0.36, 0.36, 0.05, 12), [0xffffff, 0.35], { p: [x, h + 0.02, z] }).add(Bx(0.86, h * 0.8, 0.1), 0x0c2226, { p: [x, h / 2, z - 0.4] }); },
    (k) => { for (let i = 0; i < 4; i++) k.add(Bx(0.42, 5 + i * 1.3, 0.42), 0x0f2f34, { p: [(i - 1.5) * 0.75, (5 + i * 1.3) / 2 - 3, 0] }).add(Bx(0.46, 0.16, 0.46), [i % 2 ? 0xff3b6b : 0x2bffa0, 1], { p: [(i - 1.5) * 0.75, 1.6 + i * 1.3, 0] }).add(Bx(0.08, 3 + i, 0.44), [0x2bffa0, 0.5], { p: [(i - 1.5) * 0.75, i * 0.5, 0.02] }); },
  ],
  sky: [
    (k) => isle(k, 0x8fd070, 0xb08a68, 2).add(Cy(0.14, 0.2, 1, 6), 0x8a5a3a, { p: [-0.5, 0.5, 0] }).add(Ico(0.85), 0xffa0b8, { p: [-0.5, 1.6, 0] }).add(Bx(0.9, 0.8, 0.8), 0xfff4e0, { p: [0.8, 0.4, 0.3] }).add(Co(0.85, 0.7, 4), 0xff7a5a, { p: [0.8, 1.1, 0.3], r: [0, PI / 4, 0] }),
    (k) => { for (const [x, y, z, s] of [[0, 0, 0, 1.3], [1.3, -0.2, 0.1, 0.95], [-1.3, -0.15, 0.2, 0.9], [0.5, 0.6, -0.2, 0.9], [-0.5, 0.5, 0.1, 0.85]]) k.add(Ico(s), [0xffffff, 0.12], { p: [x, y, z], smooth: true }); },
    (k) => { k.add(Sp(1.25, 14), 0xff7a5a, { p: [0, 2.6, 0], s: [1, 1.12, 1], smooth: true }); for (let i = 0; i < 4; i++) k.add(To(1.27, 0.07, 4, 20), 0xffe2a0, { p: [0, 2.6, 0], r: [0, i * PI / 4, 0], s: [1, 1.12, 1] }); k.add(Bx(0.6, 0.45, 0.6), 0x9a6a3a, { p: [0, 0.3, 0] }).add(Cy(0.02, 0.02, 1, 4), 0x5a3a20, { p: [0.25, 1, 0.25] }).add(Cy(0.02, 0.02, 1, 4), 0x5a3a20, { p: [-0.25, 1, 0.25] }).add(Sp(0.13, 6), [0xffc04a, 1], { p: [0, 0.95, 0] }); },
  ],
  gears: [
    (k) => { k.add(Cy(1.7, 1.7, 0.4, 20), 0xc08a3a, { r: [PI / 2, 0, 0], p: [0, 1.2, 0] }).add(Cy(0.9, 0.9, 0.5, 14), 0x7a5228, { r: [PI / 2, 0, 0], p: [0, 1.2, 0] }).add(Cy(0.3, 0.3, 0.6, 10), [0xffd070, 0.6], { r: [PI / 2, 0, 0], p: [0, 1.2, 0] }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; k.add(Bx(0.42, 0.42, 0.4), 0xc08a3a, { p: [Math.cos(a) * 1.8, 1.2 + Math.sin(a) * 1.8, 0], r: [0, 0, a] }); } k.add(Bx(0.5, 9, 0.5), 0x3a2c22, { p: [0, -3.6, -0.5] }); },
    (k) => { k.add(Cy(0.5, 0.5, 11, 12), 0x5f6a70, { p: [0, -2.5, 0] }).add(Cy(0.62, 0.62, 0.3, 12), 0xc08a3a, { p: [0, 1.4, 0] }).add(Cy(0.62, 0.62, 0.3, 12), 0xc08a3a, { p: [0, -1.4, 0] }).add(To(0.7, 0.5, 8, 12, PI / 2), 0x5f6a70, { p: [0.7, 3, 0], r: [0, 0, PI / 2] }).add(Cy(0.5, 0.5, 1.6, 12), 0x5f6a70, { p: [1.4, 3.7, 0], r: [0, 0, PI / 2] }).add(Cy(0.42, 0.42, 0.1, 12), [0xffb040, 0.9], { p: [2.22, 3.7, 0], r: [0, 0, PI / 2] }); },
    (k) => k.add(Bx(2.2, 8, 2.2), 0x4a3226, { p: [0, -3.2, 0] }).add(Bx(2.5, 0.25, 2.5), 0xc08a3a, { p: [0, 0.8, 0] }).add(Cy(0.7, 0.7, 0.08, 20), [0xfff0c0, 0.6], { p: [0, -0.6, 1.13], r: [PI / 2, 0, 0] }).add(Bx(0.07, 0.5, 0.04), 0x2a1a12, { p: [0, -0.4, 1.2] }).add(Bx(0.35, 0.07, 0.04), 0x2a1a12, { p: [0.15, -0.6, 1.2] }).add(Cy(0.35, 0.45, 1.6, 8), 0x7a3a2a, { p: [0.4, 1.7, 0] }),
  ],
  cosmic: [
    (k) => k.add(Sp(1.3, 16), 0x7a5ae0, { p: [0, 1, 0], smooth: true }).add(To(2, 0.13, 4, 34), [0xffb0e8, 0.35], { p: [0, 1, 0], r: [1.25, 0.25, 0], s: [1, 1, 0.4] }).add(Sp(0.3, 8), 0xffd8a0, { p: [1.9, 1.9, 0.4], smooth: true }),
    (k) => k.add(new THREE.DodecahedronGeometry(1.3), 0x4a4488, { p: [0, 0.6, 0], s: [1.2, 0.9, 1] }).add(new THREE.DodecahedronGeometry(0.6), 0x5f58a0, { p: [1.3, 0.2, 0.5] }).add(Oct(0.4), [0x4ae0ff, 0.9], { p: [0, 1.7, 0.4], s: [0.7, 1.6, 0.7] }).add(Oct(0.28), [0x4ae0ff, 0.9], { p: [0.6, 1.4, 0.5], s: [0.7, 1.5, 0.7], r: [0, 0, -0.4] }),
    (k) => { k.add(Cy(0.4, 0.4, 2.6, 10), 0xc8c8e8, { p: [0, 1, 0] }).add(To(1.4, 0.2, 6, 26), 0x8a88c8, { p: [0, 1, 0], r: [PI / 2, 0, 0] }).add(Sp(0.42, 10), [0xffd05a, 0.7], { p: [0, 2.4, 0] }); for (let i = 0; i < 3; i++) k.add(Bx(2.6, 0.1, 0.1), 0xc8c8e8, { p: [0, 1, 0], r: [0, i * PI / 3, 0] }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; k.add(Bx(0.18, 0.18, 0.18), [0x4ae0ff, 1], { p: [Math.cos(a) * 1.6, 1, Math.sin(a) * 1.6] }); } },
  ],
};

// ------------------------------------------------------------------ monuments (échelle ~ 40 unités, base à y = 0)
// parts : [constructeur, animation(maillage, t, pulsation, battement)]
const LAND = {
  geometric: () => [
    [(k) => { k.add(Oct(13), [0xffffff, 0.12], { p: [0, 0, 0], s: [0.85, 1.5, 0.85] }).add(Oct(6), [0xff6f91, 0.5], { p: [0, 0, 0], s: [0.85, 1.5, 0.85], r: [0, 0.8, 0] }); }, (m, t, p) => { m.position.y = 22 + Math.sin(t * 0.7) * 1.5; m.rotation.y = t * 0.35; m.scale.setScalar(1 + p * 0.04); }],
    [(k) => { [0xff5f6f, 0xffa04a, 0xffe066, 0x5fe0a0, 0x4ab8ff, 0x9a7aff].forEach((c, i) => k.add(Bx(70, 1.5, 0.4), [c, 0.75], { p: [34, (i - 2.5) * 3.4, 0], r: [0, 0, (i - 2.5) * 0.075] })); }, (m, t, p) => { m.position.set(5, 23 + Math.sin(t * 0.7) * 1.5, -3); m.rotation.z = 0.12 + Math.sin(t * 0.3) * 0.05; m.scale.y = 1 + p * 0.12; }],
    [(k) => { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; k.add(Oct(1.4), i % 2 ? 0xffe066 : 0x7a8cff, { p: [Math.cos(a) * 21, Math.sin(i * 2) * 4, Math.sin(a) * 21], s: [0.8, 1.5, 0.8] }); } }, (m, t) => { m.position.y = 22; m.rotation.set(0.25, -t * 0.3, 0.1); }],
  ],
  city: () => [
    [(k) => { k.add(To(20, 0.6, 5, 48), [0xff4fd8, 0.9]).add(To(15.5, 0.3, 4, 40), [0x2ff3ff, 0.8]); for (let i = 0; i < 12; i++) k.add(Bx(20, 0.28, 0.28), 0x6a5ac0, { p: [Math.cos(i * PI / 6) * 10, Math.sin(i * PI / 6) * 10, 0], r: [0, 0, i * PI / 6] }).add(Bx(2.4, 2.4, 2), [i % 3 ? 0xffe14a : 0x2ff3ff, 0.7], { p: [Math.cos(i * PI / 6) * 20, Math.sin(i * PI / 6) * 20, 0], r: [0, 0, i * PI / 6] }); k.add(Sp(2.2, 10), [0xffffff, 0.8]); }, (m, t, p) => { m.position.y = 25; m.rotation.z = t * 0.22; m.scale.setScalar(1 + p * 0.03); }],
    [(k) => { for (const s of [-1, 1]) k.add(Bx(1.4, 42, 1.4), 0x2a2766, { p: [s * 8, 6, -2], r: [0, 0, s * 0.38] }); const R = mulberry32(8); for (let i = 0; i < 26; i++) { const x = (i - 12.5) * 5.2, h = 8 + R() * 20 * (Math.abs(x) < 24 ? 0.5 : 1); k.add(Bx(4.4, h + 40, 4), i % 2 ? 0x1a1650 : 0x241a60, { p: [x, h / 2 - 26, 4 + R() * 8] }); for (let j = 0; j < 6; j++) k.add(Bx(0.7, 0.5, 0.1), [R() < 0.5 ? 0xffd890 : 0xff8ad8, 0.8], { p: [x + (R() - 0.5) * 3, h - 8 - R() * (h * 0.7), 6 + 8.2] }); } }, () => {}],
  ],
  forest: () => [
    [(k) => { k.add(Cy(3.4, 6.5, 34, 9), 0x7a5230, { p: [0, 6, 0] }); for (const [x, y, r] of [[-7, 18, 0.9], [7, 20, -0.8], [0, 24, 0]]) k.add(Cy(1, 1.8, 14, 7), 0x7a5230, { p: [x, y, 0], r: [0, 0, r] }); }, () => {}],
    [(k) => { for (const [x, y, z, s, c] of [[0, 33, 0, 12, 0x4aa05a], [-13, 27, 1, 9, 0x3a8f58], [13, 28, -1, 9.5, 0x5ab45a], [-6, 37, -2, 8, 0x74c462], [7, 38, 1, 7.5, 0x8fd068], [0, 25, 6, 7, 0x3f9858]]) k.add(Ico(s), c, { p: [x, y, z], s: [1, 0.78, 1] }); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; k.add(Sp(0.9, 7), [0xfff2a0, 1], { p: [Math.cos(a) * (13 + (i % 3) * 3), 19 + (i % 4) * 2.4, 5 + Math.sin(a) * 6] }); } }, (m, t, p) => { m.scale.setScalar(1 + p * 0.025); m.rotation.z = Math.sin(t * 0.6) * 0.012; }],
  ],
  desert: () => [
    [(k) => k.add(Cy(17, 17, 0.5, 48), [0xfff0b0, 0.9], { r: [PI / 2, 0, 0] }).add(To(20, 0.5, 4, 48), [0xffd070, 0.7]), (m, t, p) => { m.position.set(0, 27, -14); m.scale.setScalar(1 + p * 0.03); }],
    [(k) => { for (let i = 0; i < 6; i++) k.add(Bx(40 - i * 6.4, 4, 26 - i * 3.6), i % 2 ? 0xd88a48 : 0xb8683a, { p: [0, i * 4 - 4, 0] }); k.add(Bx(7, 5, 6), 0x7a3a28, { p: [0, 21.5, 0] }).add(Bx(8.5, 1.2, 7.5), 0xe8b060, { p: [0, 24.4, 0] }).add(Bx(3, 4, 0.4), [0x2fe8d8, 0.9], { p: [0, 21.2, 3.1] }).add(Bx(3.6, 23, 1.2), 0xe8b060, { p: [0, 7, 11.5], r: [-0.42, 0, 0] }); for (const s of [-1, 1]) k.add(Cy(3, 5, 34, 7), 0xa85a34, { p: [s * 32, 4, -4] }).add(Cy(3.6, 3, 4, 7), 0xd88a48, { p: [s * 32, 22, -4] }); }, () => {}],
  ],
  ice: () => [
    [(k) => { const C = [0xbfe8ff, 0x8fccf4, 0xe8f8ff]; for (const [x, h, r, c] of [[0, 44, 6, 0], [-9, 31, 4.6, 1], [9, 34, 4.8, 2], [-17, 21, 4, 2], [17, 23, 4, 0], [-24, 13, 3.6, 1], [24, 14, 3.4, 1]]) k.add(Co(r, h, 6), C[c], { p: [x, h / 2 - 8, 0], r: [0, x, 0] }); k.add(Oct(2.6), [0xffffff, 0.9], { p: [0, 39, 0], s: [0.8, 1.5, 0.8] }); }, () => {}],
    [(k) => { for (let i = 0; i < 34; i++) { const x = (i - 16.5) * 3.4; k.add(Bx(3.5, 15 + Math.sin(i * 0.9) * 4, 0.2), [i % 5 < 2 ? 0x6affc8 : i % 5 < 4 ? 0x5fd8e8 : 0xa88cff, 0.42], { p: [x, Math.sin(i * 0.45) * 5, Math.cos(i * 0.5) * 6], r: [0, Math.sin(i * 0.45) * 0.5, 0] }); } }, (m, t, p) => { m.position.set(Math.sin(t * 0.2) * 5, 44, -25); m.scale.y = 1 + Math.sin(t * 0.8) * 0.15 + p * 0.15; }],
  ],
  volcano: () => [
    [(k) => { k.add(Cy(7, 34, 38, 11), 0x33262c, { p: [0, 9, 0] }).add(Cy(6.4, 6.4, 0.5, 11), [0xffc13a, 1], { p: [0, 28.2, 0] }); for (const [x, r, l] of [[-0.6, 0.14, 26], [4, -0.35, 20], [-6, 0.45, 18]]) k.add(Bx(2.4, l, 1), [0xff6a1f, 0.95], { p: [x + r * -14, 27 - l / 2, 13 + l * 0.12], r: [-0.62, 0, -r] }); }, () => {}],
    [(k) => { const R = mulberry32(3); for (let i = 0; i < 26; i++) { const a = R() * TAU, d = R() * 6; k.add(new THREE.DodecahedronGeometry(0.6 + R() * 1.1), [i % 2 ? 0xffc13a : 0xff5a1f, 1], { p: [Math.cos(a) * d * (0.4 + i * 0.05), i * 0.75, Math.sin(a) * d] }); } }, (m, t, p) => { m.position.y = 28; m.scale.set(1 + p * 0.25, 0.75 + p * 0.5, 1); m.rotation.y = t * 0.8; }],
    [(k) => { for (const [x, y, s] of [[0, 0, 7], [7, 3, 6], [-7, 2, 6], [3, 7, 6], [-4, 8, 5], [11, 9, 5]]) k.add(Ico(s), 0x3a2028, { p: [x, y, 0] }); }, (m, t) => { m.position.set(3 + Math.sin(t * 0.2) * 2, 49, -8); }],
  ],
  circuit: () => [
    [(k) => { k.add(Bx(15, 60, 9), 0x0c2a30, { p: [0, 8, 0] }); for (let i = 0; i < 11; i++) k.add(Bx(15.4, 0.5, 9.4), [i % 3 ? 0x2bffa0 : 0xffe14a, 0.85], { p: [0, -10 + i * 4.4, 0] }); for (const s of [-1, 1]) for (let j = 0; j < 3; j++) k.add(Bx(4.6 - j, 40 - j * 11, 6), 0x123a40, { p: [s * (11 + j * 5.4), -j * 5, 0] }).add(Bx(0.7, 34 - j * 11, 0.4), [0x3fd0ff, 0.8], { p: [s * (11 + j * 5.4), -j * 5, 3.1] }); }, () => {}],
    [(k) => k.add(To(8, 0.8, 4, 6), [0xff3b6b, 0.95]).add(To(5, 0.5, 4, 6), [0xffffff, 0.8]), (m, t, p) => { m.position.set(0, 26, 6); m.rotation.z = t * 0.6; m.scale.setScalar(1 + p * 0.12); }],
  ],
  sky: () => [
    [(k) => { k.add(Cy(20, 17, 4, 12), 0x86cc6a, { p: [0, 14, 0] }).add(Co(17, 26, 12), 0xb08a68, { p: [0, -1, 0], r: [PI, 0, 0] }).add(Cy(3.4, 4, 15, 9), 0xfff0dc, { p: [0, 23, 0] }).add(Co(5, 7, 9), 0xff7a5a, { p: [0, 34, 0] }).add(Bx(1.6, 2.6, 0.5), [0xffd86a, 0.9], { p: [0, 26, 3.6] }); for (const [x, h] of [[-9, 8], [9, 10], [-14, 5], [14.5, 6]]) k.add(Cy(2, 2.4, h, 8), 0xffe4c8, { p: [x, 16 + h / 2, 2] }).add(Co(3, 4.4, 8), 0x6a7ae0, { p: [x, 18 + h, 2] }); k.add(Ico(3.6), 0xffa0b8, { p: [-4.6, 19, 7] }).add(Ico(2.8), 0xffc0c8, { p: [5.4, 18.5, 8] }).add(Bx(4, 30, 0.6), [0xbff0ff, 0.6], { p: [6.5, 1, 16.6] }); }, (m, t) => { m.position.y = Math.sin(t * 0.5) * 1.2; }],
    [(k) => { for (const [x, y, z, s] of [[-26, 6, 8, 7], [-18, 3, 11, 6], [24, 8, 8, 8], [32, 5, 6, 6], [-34, 9, 4, 6], [0, -6, 18, 7], [10, -8, 17, 6], [-10, -8, 16, 6]]) k.add(Ico(s), [0xffffff, 0.1], { p: [x, y, z], s: [1.3, 0.8, 1], smooth: true }); }, (m, t) => { m.position.x = Math.sin(t * 0.15) * 4; }],
  ],
  gears: () => [
    [(k) => { k.add(Cy(19, 19, 3, 40), 0x7a4a2a, { r: [PI / 2, 0, 0] }).add(Cy(16.5, 16.5, 3.2, 40), [0xfff0c8, 0.28], { r: [PI / 2, 0, 0] }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; k.add(Bx(i % 3 ? 0.9 : 1.6, 3.2, 0.6), 0x3a2016, { p: [Math.sin(a) * 13.6, Math.cos(a) * 13.6, 1.8], r: [0, 0, -a] }); } for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; k.add(Bx(2.6, 2.6, 2.6), 0xc08a3a, { p: [Math.cos(a) * 20, Math.sin(a) * 20, 0], r: [0, 0, a] }); } }, (m) => { m.position.y = 24; }],
    [(k) => k.add(Bx(1.3, 14, 0.6), 0x2a1a12, { p: [0, 5.6, 0] }).add(Oct(1.4), [0xffb040, 0.8], { p: [0, 12.6, 0] }), (m, t, p, b) => { m.position.set(0, 24, 2.6); m.rotation.z = -(Math.floor(b) + Math.min(1, (b % 1) * 5)) * PI / 6; }],
    [(k) => k.add(Bx(1.6, 9.5, 0.6), 0x2a1a12, { p: [0, 3.6, 0] }), (m, t, p, b) => { m.position.set(0, 24, 3.2); m.rotation.z = -b * PI / 72; }],
    [(k) => k.add(Bx(0.9, 24, 0.9), 0xc08a3a, { p: [0, -12, 0] }).add(Cy(4.6, 4.6, 1.6, 20), [0xffc860, 0.35], { p: [0, -25, 0], r: [PI / 2, 0, 0] }), (m, t, p, b) => { m.position.set(0, 9, -3); m.rotation.z = Math.sin(b * PI) * 0.42; }],
  ],
  cosmic: () => [
    [(k) => k.add(Sp(10.5, 28), 0x000004, { smooth: true }), (m) => { m.position.y = 25; }],
    [(k) => { for (let i = 0; i < 6; i++) k.add(new THREE.RingGeometry(13 + i * 2.6, 15.2 + i * 2.6, 60), [[0xffffff, 0xffe0a0, 0xffb04a, 0xff7a4a, 0xe04a8a, 0x7a3ad8][i], 0.95 - i * 0.11], { r: [-PI / 2, 0, 0] }).add(new THREE.RingGeometry(13 + i * 2.6, 15.2 + i * 2.6, 60), [[0xffffff, 0xffe0a0, 0xffb04a, 0xff7a4a, 0xe04a8a, 0x7a3ad8][i], 0.95 - i * 0.11], { r: [PI / 2, 0, 0] }); }, (m, t, p) => { m.position.y = 25; m.rotation.set(0.24, 0, 0.18 + Math.sin(t * 0.2) * 0.04); m.scale.setScalar(1 + p * 0.05); }],
    [(k) => k.add(To(11.6, 0.55, 5, 52), [0xffe8c0, 0.95]), (m, t, p) => { m.position.set(0, 25, 1); m.scale.setScalar(1 + p * 0.05); }],
  ],
};

// sol lointain (shader léger) : 0 aucun, 1 lave, 2 grille, 3 dunes, 4 mer gelée, 5 brume végétale, 6 nuages
const GROUND = { volcano: [1, -9], circuit: [2, -11], city: [2, -22], desert: [3, -9], ice: [4, -10], forest: [5, -13], sky: [6, -13] };

export class Decor {
  constructor(L, w, pal, q, scene) {
    this.L = L; this.w = w; this.pal = pal; this.q = q; this.R = mulberry32(L.meta.seed + 99);
    this.mat = propMaterial(pal); this.group = new THREE.Group(); scene.add(this.group);
    // monument
    this.land = new THREE.Group(); this.landMat = propMaterial(pal); this.landMat.fog = false;
    this.landParts = LAND[w.decor]().map(([fn, an]) => { const k = new Kit(); fn(k); const m = new THREE.Mesh(k.build(), this.landMat); m.frustumCulled = false; this.land.add(m); return [m, an]; });
    if (L.meta.index % 2) this.land.scale.x = -1;
    this.landMat.side = THREE.DoubleSide;
    this.group.add(this.land);
    // îlots : 3 modèles en instances, placés de façon déterministe le long de la piste
    this.step = q.level === 0 ? 5 : 3.4; this.ahead = q.level === 0 ? 56 : 78;
    this.sets = PROPS[w.decor].map((fn) => { const k = new Kit(); fn(k); const cap = Math.ceil((this.ahead + 12) / this.step) + 2, m = new THREE.InstancedMesh(k.build(), this.mat, cap); m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.group.add(m); return m; });
    // portiques aux entrées des temps forts
    const k = new Kit(), X = HALF + 2.1;
    for (const s of [-1, 1]) k.add(Bx(0.7, 9, 0.7), 'dark', { p: [s * X, 0.6, 0] }).add(Bx(0.95, 0.5, 0.95), 'main', { p: [s * X, 5.2, 0] }).add(Bx(0.12, 4.6, 0.74), 'glow', { p: [s * (X - 0.32), 2.6, 0] }).add(Oct(0.42), 'glow', { p: [s * X, 6.1, 0], s: [0.8, 1.4, 0.8] });
    k.add(Bx(X * 2 + 1.4, 0.55, 0.8), 'dark', { p: [0, 5.6, 0] }).add(Bx(X * 2, 0.12, 0.86), 'glow', { p: [0, 5.6, 0] });
    this.gateGeo = k.build();
    this.gates = [];
    if (GROUND[w.decor]) this._ground(...GROUND[w.decor]);
    this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = new THREE.Euler(); this.S = new THREE.Vector3(); this.P = new THREE.Vector3();
  }
  addGates(mat) { for (const s of this.L.sections || []) if (s.energy >= 3) { const m = new THREE.Mesh(this.gateGeo, mat); m.position.set(this.L.off[s.row], this.L.hgt[s.row], -s.row); m.userData.r = s.row; m.visible = false; this.group.add(m); this.gates.push(m); } }

  _ground(type, y) {
    const m = new THREE.ShaderMaterial({ depthWrite: true, fog: false, uniforms: { ...this.pal.u, uType: { value: type }, uFar: { value: this.w.fogFar } },
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
      fragmentShader: `precision highp float; varying vec3 vW; uniform float uType; uniform float uTime; uniform float uPulse; uniform vec3 uHor; uniform vec3 uAcc; uniform vec3 uDark; uniform vec3 uSide[2]; uniform vec3 uTile[2]; uniform float uFar;
        float h(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
        float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        void main(){ vec2 p = vW.xz; vec3 c; float a = n(p*0.13)*0.65 + n(p*0.42)*0.35;
          if (uType < 1.5) { float f = n(p*0.16+vec2(uTime*0.12,uTime*0.3))*0.6+n(p*0.5-uTime*0.25)*0.4; c = mix(vec3(0.03,0.005,0.01), mix(vec3(0.75,0.07,0.0),vec3(1.0,0.62,0.08),smoothstep(0.5,0.72,f)), smoothstep(0.36,0.5,f)) * (0.85+0.3*uPulse); }
          else if (uType < 2.5) { vec2 g = abs(fract(p*0.2)-0.5); float l = smoothstep(0.47,0.495,max(g.x,g.y)); float d = step(0.8,h(floor(p*0.2))); float mv = smoothstep(0.92,1.0,sin(p.y*0.16+uTime*4.0+floor(p.x*0.2)*1.7)); c = mix(uDark*0.7, uAcc*(0.22+0.8*mv+0.35*uPulse), l) + uAcc*d*0.05; }
          else if (uType < 3.5) { float r = sin(p.y*0.55+n(p*0.12)*9.0)*0.5+0.5; c = mix(uSide[1], uTile[1], 0.35+0.4*a+0.22*r); }
          else if (uType < 4.5) { float k = abs(n(p*0.22)-n(p*0.4+5.0)); c = mix(vec3(1.0), mix(uSide[1],uTile[1],0.45+0.5*a), smoothstep(0.012,0.05,k)); }
          else if (uType < 5.5) { c = mix(uSide[1]*0.55+vec3(0.0,0.07,0.03), uHor, smoothstep(0.25,0.8,a)*0.75); }
          else { float f = n(p*0.09+vec2(uTime*0.05,0.0))*0.6+n(p*0.25-uTime*0.05)*0.4; c = mix(uHor*0.82, vec3(1.0), smoothstep(0.35,0.7,f)); }
          float dist = length(vW - cameraPosition); c = mix(c, uHor, smoothstep(14.0, uFar*0.95, dist)); gl_FragColor = vec4(c,1.0);
          #include <colorspace_fragment>
        }` });
    this.ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 200).rotateX(-PI / 2), m); this.ground.position.y = y; this.ground.frustumCulled = false; this.group.add(this.ground);
  }

  update(t, ball, dt, pulse, beat) {
    const L = this.L, z = ball.z, prog = Math.min(1, z / L.finishRow), N = L.rows;
    const at = (r) => Math.max(0, Math.min(N - 1, Math.floor(r)));
    this.lx = this.lx == null ? ball.x : this.lx + (L.off[at(z)] - this.lx) * Math.min(1, dt * 1.5);
    this.land.position.set(this.lx, -10 + L.floorY(z) * 0.6, -z - 165 + prog * 62);
    this.landMat.color.setRGB(1, 1, 1).lerp(this.pal.cur.hor, 0.24);
    for (const [m, an] of this.landParts) an(m, t, pulse, beat);
    if (this.ground) this.ground.position.set(ball.x, this.ground.position.y, -z - 70);
    // îlots
    const cnt = this.sets.map(() => 0), i0 = Math.floor((z - 9) / this.step), i1 = Math.floor((z + this.ahead) / this.step);
    for (let i = i0; i <= i1; i++) {
      const R = (k) => { const v = Math.sin(i * 127.1 + k * 311.7 + L.meta.seed) * 43758.5453; return v - Math.floor(v); };
      const s = i % 2 ? 1 : -1, zr = i * this.step + R(1) * 1.5, r = at(zr); let mx = -99, mn = 99;
      for (let j = -4; j <= 4; j += 2) { const o = L.off[at(zr + j)]; if (o > mx) mx = o; if (o < mn) mn = o; }
      const k = Math.floor(R(2) * this.sets.length), near = R(3) < 0.6, sc = near ? 0.8 + R(4) * 0.5 : 1.3 + R(4) * 1.3;
      const x = (s > 0 ? mx : mn) + s * (HALF + 1.6 + 2.3 * sc + (near ? R(5) * 2 : 4 + R(5) * 11));
      const y = L.hgt[r] - 0.6 - (near ? R(6) * 1.6 : 1 + R(6) * 5), d = zr - z, u = Math.min(1, Math.max(0, (this.ahead - d) / 12)), e = 1 - Math.pow(1 - u, 3);
      const bob = Math.sin(t * 0.9 + R(7) * 6) * 0.14;
      this.P.set(x, y + bob - (1 - e) * 10, -zr); this.Q.setFromEuler(this.E.set(0, (this.w.decor === 'city' ? -s * 0.35 : R(8) * 1.6 - 0.8), 0));
      const g = sc * e; this.S.set(g, g * (1 + pulse * 0.07 * (near ? 1 : 0.4)), g); this.M.compose(this.P, this.Q, this.S);
      if (cnt[k] < this.sets[k].instanceMatrix.count) this.sets[k].setMatrixAt(cnt[k]++, this.M);
    }
    this.sets.forEach((m, k) => { m.count = cnt[k]; m.instanceMatrix.needsUpdate = true; });
    for (const g of this.gates) { const d = g.userData.r - z; g.visible = d > -7 && d < 42; if (g.visible) { const u = Math.min(1, (42 - d) / 8); const o = Math.max(0, 15 - d); g.position.y = L.hgt[g.userData.r] + (1 - u) * (1 - u) * 12 + o * o * 0.07; } }
  }
}
