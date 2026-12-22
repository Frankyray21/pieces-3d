// Niveau à bulle de 4 pi (48 po), profilé caisson, refait à neuf par Opus 5.6 d'après la page de cotes du dossier et les
// données publiées. Ni photo ni plan : ce qui est publié et ce qui est supposé est séparé dans RELEVE.md.
// Repère (mm) : x le long du niveau (0 au milieu), y vers le haut (0 sous la face de mesure), z en travers.
import * as THREE from 'three';
import { MM, peau, matiere } from '../_niveaux/forme.js';

const L = 1219.2, H = 60, B = 30, EMB = 25, LP = L - 2 * EMB;
const FLANC = 2, SEMELLE = 2.5, AME = 1.5;
const APLOMB = L / 2 - 87;
/** Fenêtres traversantes : centre, longueur, hauteur, rayon des coins. */
const FEN = [
  { x: -APLOMB, l: 46, h: 40, r: 6 }, { x: -300, l: 120, h: 32, r: 16 }, { x: 0, l: 96, h: 34, r: 6 },
  { x: 300, l: 120, h: 32, r: 16 }, { x: APLOMB, l: 46, h: 40, r: 6 },
];

// ------------------------------------------------------------------ matières
const poudre = () => matiere('niveau-jaune', { color: 0xf0c814, roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.35 }, 'paint', { fine: 0.022, fs: 40, tint: 0.09, rough: 0.2, wave: 0.002, cs: 3, large: 0, craie: 0.05 });
const alu = () => matiere('niveau-alu', { color: 0xc9cbcb, metalness: 0.9, roughness: 0.36 }, 'machined', { fine: 0.02, wave: 0.001, fs: 14, stretch: 6, tint: 0.03, rough: 0.07, cs: 3, env: 1.5 });
const plastique = () => matiere('niveau-plastique', { color: 0x2b2c2f, roughness: 0.5 }, 'plastic', { fine: 0.03, fs: 45, tint: 0.1, cs: 6 });
const caoutchouc = () => matiere('niveau-caoutchouc', { color: 0x252527, roughness: 0.78, specularIntensity: 0.55 }, 'rubber', { fine: 0.05, fs: 45, tint: 0.14, cs: 6 });
const simple = (nom, o) => () => (simple.c ||= {})[nom] || (simple.c[nom] = Object.assign(new THREE.MeshPhysicalMaterial(o), { name: nom }));
const acrylique = simple('niveau-acrylique', { color: 0xeaf4f2, roughness: 0.05, transparent: true, opacity: 0.2, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.03 });
const liquide = simple('niveau-liquide', { color: 0xa9d010, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.04, emissive: 0x5c7400, emissiveIntensity: 0.55 });
const bulle = simple('niveau-bulle', { color: 0xf4fbd2, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03, emissive: 0xa9b56e, emissiveIntensity: 0.5 });
const cerne = simple('niveau-cerne', { color: 0x6f8c0c, roughness: 0.3 });
const trait = simple('niveau-trait', { color: 0x141516, roughness: 0.5, metalness: 0.3 });

/** Contour d'un rectangle arrondi, sens direct ; n points par coin. */
function arrondi(l, h, r, n = 10) {
  const p = [];
  [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].forEach(([sx, sy, q]) => {
    for (let i = 0; i <= n; i++) { const a = (q + i / n) * Math.PI / 2; p.push([sx * (l / 2 - r) + r * Math.cos(a), sy * (h / 2 - r) + r * Math.sin(a)]); }
  });
  return p;
}
const m = (pts) => pts.map(([a, b]) => [a * MM, b * MM]);

function profile(S) {
  const g = S.group(), y0 = 1.1;
  const trous = FEN.map((f) => m(arrondi(f.l, f.h, f.r, 14).map(([x, y]) => [x + f.x, y])));
  const h = H / 2 - y0, rect = m([[-LP / 2, -h], [LP / 2, -h], [LP / 2, h], [-LP / 2, h]]);
  for (const s of [-1, 1]) {
    const f = S.extrude(rect, FLANC * MM, poudre(), { holes: trous, bevel: 0 });
    f.position.set(0, H / 2 * MM, s * (B - FLANC) / 2 * MM); g.add(f);
  }
  // Semelles fraisées : aluminium nu, arête vive cassée ; un filet de métal borde la peinture des flancs.
  const e = B / 2, i = e - FLANC;
  const sem = [[-e + 0.5, 0], [e - 0.5, 0], [e, 0.5], [e, y0], [i, y0], [i, SEMELLE], [-i, SEMELLE], [-i, y0], [-e, y0], [-e, 0.5]];
  for (const haut of [false, true]) {
    const an = [-LP / 2, LP / 2].map((x) => sem.map(([z, y]) => [x, haut ? H - y : y, z]));
    g.add(new THREE.Mesh(peau(an, { angle: 0.3, inverse: !haut }), alu()));
  }
  // Âme centrale, coupée au droit des fenêtres.
  let x = -LP / 2;
  for (const f of [...FEN, { x: LP / 2 + 23, l: 46 }]) {
    const fin = f.x - f.l / 2;
    g.add(S.box((fin - x) * MM, AME * MM, 2 * i * MM, alu(), { pos: [(x + fin) / 2 * MM, H / 2 * MM, 0] }));
    x = f.x + f.l / 2;
  }
  return g;
}

/** Manchon de plastique d'une fenêtre : paroi de 2 mm, rebords de 2,5 mm sur les deux flancs, bords doux. */
function manchon(f, mat, saillie = 0.8) {
  const z = B / 2, t = z + saillie;
  const demi = [[-2, z - 1.6], [-1.85, z - 0.5], [-1.4, t - 0.25], [-0.6, t], [1.6, t], [2.25, t - 0.2], [2.5, z + 0.02], [0, z + 0.02]];
  const coupe = [...demi, ...demi.slice().reverse().map(([n, q]) => [n, -q])];
  const c = arrondi(f.l, f.h, f.r, 14), ann = c.map((p, i) => {
    const q = Math.floor(i / 15), a = (q + (i % 15) / 14) * Math.PI / 2;
    return coupe.map(([n, w]) => [p[0] + Math.cos(a) * n, H / 2 + p[1] + Math.sin(a) * n, w]);
  });
  ann.push(ann[0]);
  return new THREE.Mesh(peau(ann, { bouts: false, angle: 0.9 }), mat);
}

/** Pièce de surface posée sur le cylindre de rayon r (axe x), bornée par une ellipse : demi-long a, demi-angle b. */
function pastille(r, a, b, mat) {
  const ann = Array.from({ length: 9 }, (_, i) => Array.from({ length: 40 }, (_, j) => {
    const k = i / 8, t = j / 40 * 2 * Math.PI, phi = b * k * Math.sin(t);
    return [a * k * Math.cos(t), r * Math.cos(phi), r * Math.sin(phi)];
  }));
  return new THREE.Mesh(peau(ann, { bouts: false, angle: 1.2 }), mat);
}

/** Fiole d'axe x, centrée à l'origine : tube d'acrylique Ø 13, liquide en tonneau, deux traits de lecture à ±8,5 mm. */
function fiole(S, long, debout) {
  const g = S.group(), n = 16, R = (x) => 5.25 + 0.25 * (1 - (2 * x / long) ** 2);
  const tour = (pts, mat) => { const o = S.lathe(pts.map(([r, x]) => [r * MM, x * MM]), mat, { axis: 'x', seg: 40 }); g.add(o); return o; };
  const d = long / 2;
  tour([[0, -d + 1.5], [4.6, -d + 1.5], ...Array.from({ length: n + 1 }, (_, i) => { const x = -d + 2 + (long - 4) * i / n; return [R(x), x]; }), [4.6, d - 1.5], [0, d - 1.5]], liquide());
  for (const s of [-1, 1]) tour([[5.5, s * 8.5 - 0.3], [5.72, s * 8.5 - 0.3], [5.72, s * 8.5 + 0.3], [5.5, s * 8.5 + 0.3]], trait());
  // Bouchons collés aux bouts du tube.
  for (const s of [-1, 1]) tour(s < 0 ? [[0, -d], [6.2, -d], [6.2, -d + 1.5], [0, -d + 1.5]] : [[0, d - 1.5], [6.2, d - 1.5], [6.2, d], [0, d]], acrylique());
  if (debout) { // la bulle monte au bout du haut (+x) et occupe toute la section
    tour([[5.36, d - 8.3], [5.46, d - 8.1], [5.46, d - 7.5], [5.36, d - 7.3]], cerne());
    tour([[5.4, d - 7.6], [5.42, d - 5], [5.36, d - 2], [4.7, d - 1.45], [0, d - 1.45]], bulle());
  } else g.add(pastille(5.53, 7.4, 1.16, cerne()), pastille(5.58, 6.8, 1.06, bulle()));
  tour([[5.8, -d], [6.5, -d], [6.5, d], [5.8, d]], acrylique());
  return g;
}

/** Bloc de fiole : manchon noir, plaque d'acrylique clair de 6 mm au milieu, fiole. */
function bloc(S, f, debout) {
  const g = S.group(manchon({ ...f, x: 0 }, plastique()));
  const pl = S.extrude(m(arrondi(f.l - 4, f.h - 4, f.r - 2, 8)), 6 * MM, acrylique(), { bevel: 0.4 * MM });
  pl.position.y = H / 2 * MM; g.add(pl);
  const v = fiole(S, debout ? 35 : 50, debout);
  v.position.y = H / 2 * MM; if (debout) v.rotation.z = Math.PI / 2;
  g.add(v); g.position.x = f.x * MM;
  return g;
}

/** Embout creux de caoutchouc : dehors arrondi au bout, cavité de 22 mm, lèvre douce contre le profilé. */
function embout(s) {
  const h = H - 1, b = B + 2, an = [];
  const anneau = (x, e, r) => { const p = arrondi(b - 2 * e, h - 2 * e, Math.max(0.4, r - e), 8).map(([z, y]) => [s * (LP / 2 + x), H / 2 + y, z]); an.push(p); };
  anneau(22, 3.4, 1.6); anneau(21.4, 3, 1.6); anneau(0.6, 3, 1.6); anneau(0.1, 2.6, 1.6); anneau(0.1, 0.5, 1.6); anneau(0.25, 0.15, 1.6); anneau(0.7, 0, 1.6);
  anneau(EMB - 3, 0, 1.6);
  for (let i = 1; i <= 7; i++) { const a = i / 7 * Math.PI / 2; anneau(EMB - 3 + 3 * Math.sin(a), 3 * (1 - Math.cos(a)), 1.6 + 3 * (1 - Math.cos(a))); }
  return new THREE.Mesh(peau(an, { angle: 0.8, inverse: s > 0 }), caoutchouc());
}

export function P01(api) {
  const S = api.S;
  api.part('1', profile(S), null);
  api.part('2', bloc(S, FEN[2], false), [0, 0.09, 0]);
  api.part('3', bloc(S, FEN[0], true), [0, 0.09, 0]);
  api.part('3', bloc(S, FEN[4], true), [0, 0.09, 0], { noLabel: true });
  [FEN[1], FEN[3]].forEach((f, i) => {
    const o = manchon(f, caoutchouc()); o.position.x = f.x * MM;
    api.part('4', o, [0, 0, 0.09], { noLabel: i > 0 });
  });
  [-1, 1].forEach((s, i) => api.part('5', embout(s), [s * 0.08, 0, 0], { noLabel: i > 0 }));
  return { view: { dir: [-0.35, 0.45, 1], section: { axis: 'x', pos: 0.42 } } };
}

export default { P01 };
export const refonte = { date: '2026-12-22', sources: 'Page de cotes du dossier (aucune photo) ; données publiées du niveau Stabila 196-2 de 48 po ; forme des fioles, des fenêtres et des embouts supposée' };
