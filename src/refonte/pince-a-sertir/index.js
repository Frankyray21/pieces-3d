// Pince à sertir de 30 po à trois empreintes (VEVOR), refaite à neuf d'après les vignettes de la fiche (P01) et le relevé
// de la vue de face (P02). Voir RELEVE.md : cotes publiées, relevées, supposées.
//
// Repère de l'outil, en millimètres : x vers la droite de la pince vue de face (tête en haut), s le long de l'axe depuis
// le bout des mâchoires, z vers l'observateur. Modèle : pince couchée, bout des mâchoires vers −X, face avant vers le haut.
import * as THREE from 'three';
import { avecPatine, outil } from '../../models/patine-outils.js'; // matière seulement (poussière, arêtes frottées)
import { arc, arrondir, balaye, courbe, cuire, filet, grille, piece, placer, prisme, sixPans, versZ } from '../_serrage/formes.js';
import { mot } from '../_serrage/marques.js';

const TAU = Math.PI * 2, RAD = Math.PI / 180, MM = 0.001;

// ------------------------------------------------------------------ cotes (mm)
const L = 762;
const EMPREINTES = [{ cable: '5/32', d: 8, s: 13 }, { cable: '1/4', d: 12, s: 25.5 }, { cable: '5/16', d: 16, s: 42.5 }];
const PIVOT = [25, 65], ARTIC = [30, 157], CENTRE = [0, 161];
const EP = { machoire: 8, eclisse: [8.3, 14.3], tete: 15, joue: 8.5, ame: 10.5 }; // demi-épaisseurs
const HAUT = 27; // du sol au plan milieu : la pince repose sur ses boulons arrière

// ------------------------------------------------------------------ matières
const M = {
  noir: () => outil('sertir-noir', 'gunmetal', { color: 0x2b2d30, roughness: 0.5, metalness: 0.55 }, 'oxide', { fine: 0.035, env: 1.7 }, { arete: 0.0003, eclats: 0, eraflures: 0.35, poussiere: 0.08, crasse: 0.2, fond: 0x7b7c7d, f: 9 }),
  eclisse: () => outil('sertir-eclisse', 'gunmetal', { color: 0x202225, roughness: 0.44, metalness: 0.55 }, 'oxide', { fine: 0.02, env: 1.7 }, { arete: 0.0005, eclats: 0.05, eraflures: 0.4, poussiere: 0.1, crasse: 0.15, fond: 0x8b8c8c, f: 9 }),
  rouge: () => outil('sertir-rouge', 'red', { color: 0xd4261c, roughness: 0.42, clearcoat: 0.75, clearcoatRoughness: 0.16 }, 'paint', { craie: 0.03, large: 0.08, tint: 0.05 }, { arete: 0.0003, eclats: 0.08, eraflures: 0.25, poussiere: 0.12, crasse: 0.18, fond: 0x7d7a76, f: 8 }),
  vis: () => outil('sertir-vis', 'blackOxide', { color: 0x2c2e31, roughness: 0.36 }, 'oxide', null, { arete: 0.0002, eclats: 0, eraflures: 0.3, poussiere: 0.1, crasse: 0.2, fond: 0x6f7072, f: 14 }),
  gomme: () => outil('sertir-gomme', 'rubber', { color: 0x161617, roughness: 0.55 }, 'rubber', { fine: 0.05 }, { arete: 0.0002, eclats: 0, eraflures: 0.2, poussiere: 0.09, crasse: 0.1, fond: 0x4a4947, fondMetal: 0, fondRugosite: 0.9, f: 9 }),
  or: () => outil('sertir-or', 'white', { color: 0xc79a55, roughness: 0.55, clearcoat: 0 }, 'paintSatin', null, { arete: 0, eclats: 0.12, eraflures: 0.5, poussiere: 0.15, crasse: 0.2, fond: 0x2a2b2d, f: 14 }),
};

// ------------------------------------------------------------------ cinématique : coupe-boulons (genouillère)
const B = Math.hypot(ARTIC[0] - CENTRE[0], ARTIC[1] - CENTRE[1]);
const PSI0 = Math.atan2(CENTRE[1] - ARTIC[1], CENTRE[0] - ARTIC[0]);
/** Tourne [x, s] autour de c : a > 0 écarte le bas de l'outil du côté droit. */
const tourne = ([x, s], c, a) => { const u = x - c[0], v = s - c[1], k = Math.cos(a), n = Math.sin(a); return [c[0] + u * k + v * n, c[1] - u * n + v * k]; };
/** Côté droit pour une mâchoire ouverte de phi : articulation J, boulon central C, angle psi de la poignée. */
function etat(phi) {
  const J = tourne(ARTIC, PIVOT, -phi), C = [0, J[1] + Math.sqrt(B * B - J[0] * J[0])];
  return { J, C, psi: PSI0 - Math.atan2(C[1] - J[1], C[0] - J[0]) };
}
const PHI_MAX = 10 * RAD;

// ------------------------------------------------------------------ pièces du côté droit ; le gauche est leur miroir
const miroir = (g) => cuire(g, new THREE.Matrix4().makeScale(-1, 1, 1));

function machoire(cote) {
  const dehors = courbe([[13, 0.2], [24, 3.8], [33.5, 12.5], [41.5, 28], [47, 48], [49.2, 68], [48.3, 92], [45.6, 116], [42.8, 138], [40.6, 157]], 46);
  const creux = [...EMPREINTES].reverse().flatMap((e) => arc(0, e.s, e.d / 2, 90, -90, 14)); // de la plus grande à la plus petite
  const c = [
    ...creux,
    [0.12, 5.5], ...arrondir([[4, 0.8, 0]]), ...dehors,
    ...arc(ARTIC[0], ARTIC[1], 10.6, 4, 172, 14),
    ...courbe([[19.4, 155], [17.3, 135], [14.6, 114], [12.4, 98]], 10), [11.2, 91], [8.4, 86], [3.6, 78], [1.4, 68], [0.12, 57],
  ].map(([x, s]) => [Math.max(x, 0.12), s]);
  // Corps, puis méplat en léger relief : le filet clair le long des bords de la queue, sur le gros plan.
  const g = [prisme(c, -EP.machoire + 0.5, EP.machoire - 0.5, 1.5, [], MM, 3)];
  const relief = [[12, 62], ...courbe([[45.2, 62], [45.5, 70], [44.9, 92], [42, 118], [38.8, 141]], 20), ...arrondir([[34.6, 143.5, 3], [23.5, 143.5, 3], [18.8, 114], [16.4, 99, 3], [12, 90]])];
  g.push(prisme(relief, -EP.machoire, EP.machoire, 0.45));
  if (cote < 0) g.forEach(miroir);
  return piece(...g.map((x) => [x, M.noir()]));
}

function eclisse(arriere) {
  const [z0, z1] = EP.eclisse, c = arrondir([[-39, 54, 6], [39, 54, 6], [39, 80, 6], [-39, 80, 6]]);
  const p = piece([prisme(c, z0, z1, 1, [], MM, 3), M.eclisse()]);
  if (arriere) p.rotation.y = Math.PI;
  // Entretoise entre les queues des mâchoires : le bloc sombre visible sous l'éclisse avant.
  if (arriere) p.add(new THREE.Mesh(prisme([[-2.2, 79], [2.2, 79], [5.6, 87], [5.6, 92.5], [-5.6, 92.5], [-5.6, 87]], -z0 - 0.2, z0 + 0.2, 0.6), M.eclisse()));
  else { const m = mot('VEVOR', 6.4, 1.05, M.or()); m.position.set(0, 67 * MM, (z1 + 0.06) * MM); m.scale.set(1, -1, 1); p.add(m); }
  return p;
}

/** Boulon le long de z : tête six pans à embase vers l'avant, posée à z = haut ; bout fileté qui dépasse derrière. */
function boulon(haut, bas, plats, tete, d = 12) {
  const g = [
    placer(sixPans(plats, tete), 0, 0, (haut + 1.1) * MM),
    placer(versZ(autourTete(plats / 2 + 1.6, 1.1)), 0, 0, haut * MM),
    placer(versZ(filet(d / 2, 0.9, 1.75, 0, haut - bas, { seg: 24, parPas: 4, fuite: [1.6, 6] })).rotateY(0), 0, 0, bas * MM),
  ];
  return piece(...g.map((x) => [x, M.vis()]));
}
const autourTete = (r, h) => grille([[0, r - 0.3], [0.3, r], [h - 0.35, r], [h, r - 0.5]].map(([x, q]) => Array.from({ length: 40 }, (_, j) => { const a = (j / 40) * TAU; return [x, Math.cos(a) * q, Math.sin(a) * q]; })), { crease: 0.4 });
const ecrou = (z) => { const g = sixPans(18, 9, { dessous: true, trou: 5.4 }); return piece([placer(g, 0, 0, (z - 9) * MM), M.vis()]); };

// Axe et demi-largeur d'un bras (relevés sur la vue de face).
const AXE = new THREE.SplineCurve([[29, 186], [29, 212], [29.4, 238], [36.5, 308], [43.6, 378], [49.6, 442], [52.8, 500], [54.6, 616], [55.6, 690], [56, 758]].map((p) => new THREE.Vector2(...p)));
const demi = (s) => 13.4 - 2 * THREE.MathUtils.smoothstep(s, 236, 520);
/** Section du bras : rond aplati près de la tête (faces avant et arrière planes sur le gros plan), rond ensuite. */
const section = (r, e, n = 32) => Array.from({ length: n }, (_, j) => { const a = (j / n) * TAU, c = Math.cos(a), s = Math.sin(a), k = (Math.abs(c) ** e + Math.abs(s) ** e) ** (-1 / e); return [r * c * k, r * s * k]; });

function poignee(cote) {
  const J = ARTIC, C = CENTRE, r = 12.6, T = EP.tete, devant = cote > 0 ? 1 : -1; // patte du boulon central : devant à droite, derrière à gauche
  const z = (a, b) => (devant > 0 ? [a, b] : [-b, -a]);
  // Joue simple : oreille de l'articulation, bord inférieur en courbe (marche visible sur le gros plan).
  const joue = [...arc(J[0], J[1], r, 180, 360, 18), [42.9, 172], [43.2, 191], ...courbe([[43, 191.5], [36.5, 188.8], [28, 181], [20.8, 170.5], [17.4, 157.5]], 14)];
  // Joue à patte : oreille et patte ronde du boulon central d'un seul tenant.
  const patte = [...arc(J[0], J[1], r, 235, 360, 14), [42.9, 172], [43.2, 191], ...arrondir([[36, 186, 6], [20, 181, 6]]), [12.5, 175.5], ...arc(C[0], C[1], 13, 62, 292, 24), ...arc(12.4, 137.2, 12.5, 118, 62, 6).map(([x, s]) => [x, s + 2.4])];
  const coeur = [...arc(C[0], C[1], 13, 62, 292, 24), [8, 151], ...arc(J[0], J[1], 11.6, 200, 96, 12), [30, 182], [14, 180]];
  // Âme : jour en trou de serrure, butée, départ des bras.
  const ame = [
    [42.4, 170], [42.4, 241], [16.2, 241], ...courbe([[16, 239], [13.4, 234], [8.5, 229.6], [3.4, 227.8]], 10), [0.15, 227.2], [0.15, 219.2],
    ...courbe([[4.4, 218], [9, 213.6], [11.2, 206.5], [10.3, 199.5], [8, 191], [7.6, 181.5], [9.8, 176], [14.2, 172.4]], 26), ...arc(J[0], J[1], 11.8, 128, 52, 8),
  ];
  const g = [
    prisme(patte, ...z(EP.joue, T), 1.1, [[C[0], C[1], 6.2], [J[0], J[1], 6.2]], MM, 3),
    prisme(joue, ...z(-T, -EP.joue), 1.1, [[J[0], J[1], 6.2]], MM, 3),
    prisme(coeur, ...z(0.25, EP.joue + 0.6), 0.6, [[C[0], C[1], 6.2]]),
    prisme(ame, -EP.ame, EP.ame, 1.6, [], MM, 3),
  ];
  // Nervure du bord extérieur de l'âme, puis bras tubulaire enfoncé dans la tête (trait du joint à 236 mm).
  const n = 92, axe = [], haut = [];
  for (let i = 0; i <= n; i++) { const p = AXE.getPointAt(i / n); axe.push([p.x, p.y]); }
  const manche = axe.filter((p) => p[1] <= 235.4), bras = [[29.35, 236.2], ...axe.filter((p) => p[1] > 238)];
  manche.push([29.32, 235.5]);
  for (const p of manche) haut.push(p);
  g.push(balaye(haut, (t) => { const k = THREE.MathUtils.smoothstep(t, 0, 0.32), q = 13.9 - 0.7 * THREE.MathUtils.smoothstep(t, 0.97, 1); return section(q, 3.2).map(([u, w]) => [u, w * (0.72 + 0.28 * k)]); }));
  g.push(balaye([[29.3, 233], ...bras], (t, i) => { const s = i ? bras[i - 1][1] : 233, q = demi(s) - (i < 2 ? 0.9 : 0); return section(q, 2 + 1.1 * (1 - THREE.MathUtils.smoothstep(s, 236, 430))); }));
  if (cote < 0) g.forEach(miroir);
  return piece(...g.map((x) => [x, M.rouge()]));
}

/** Manchon de caoutchouc : collerette, quatre creux de doigts du côté intérieur, bout évasé coupé en biais. */
function manchon(cote) {
  const S0 = 626, n = 84, axe = [], ss = [];
  const ligne = (s) => { let a = 0, b = 1; for (let k = 0; k < 24; k++) { const m = (a + b) / 2; if (AXE.getPoint(m).y < s) a = m; else b = m; } return AXE.getPoint((a + b) / 2).x; };
  const dur = [[S0, 13.6], [S0 + 0.8, 15.6], [S0 + 2.6, 16.9]];
  for (const [s] of dur) ss.push(s);
  for (let i = 0; i <= n; i++) ss.push(S0 + 4 + ((L - 7.5 - S0 - 4) * i) / n);
  ss.push(L - 5, L - 2.6, L - 0.9, L - 0.1);
  for (const s of ss) axe.push([s < 757 ? ligne(s) : 56, s]);
  const pas = 24, d0 = S0 + 25;
  const g = balaye(axe, (t, i) => {
    const s = ss[i], u = s - S0;
    let q = i < 3 ? dur[i][1] : 17.6 - 2.6 * THREE.MathUtils.smoothstep(u, 7, 21) + 1.9 * THREE.MathUtils.smoothstep(u, 92, 128);
    const fin = L - s; if (fin < 7) q -= 7 - Math.sqrt(Math.max(0, 49 - (7 - fin) ** 2));
    // Doigts : bossages vers l'autre poignée (u < 0 du côté intérieur), fondus sur le tour.
    const f = s > d0 - 12 && s < d0 + 4 * pas - 12 ? Math.cos(((s - d0) / pas) * TAU) : -1;
    return Array.from({ length: 36 }, (_, j) => {
      const a = (j / 36) * TAU, c = Math.cos(a), ins = Math.max(0, -c) ** 1.5, ex = Math.max(0, c);
      const b = u > 12 && fin > 8 ? (1.9 * f + 0.7) * ins : 0, coin = fin < 26 ? -ex * 3.4 * ((26 - fin) / 26) ** 2 : 0;
      const e = 2.35, k = (Math.abs(c) ** e + Math.abs(Math.sin(a)) ** e) ** (-1 / e);
      return [c * k * (q + b + coin), Math.sin(a) * k * (q * 0.98 + b * 0.3)];
    });
  }, { crease: 1 });
  if (cote < 0) miroir(g);
  return piece([g, M.gomme()]);
}

// ------------------------------------------------------------------ assemblage
// Le relevé (x à droite, s vers le bas, z vers l'observateur) est un repère gauche : les pièces sont cuites avec y = −s,
// puis l'outil est couché par une vraie rotation : x → −Z, s → +X, z → +Y.
const COUCHE = new THREE.Matrix4().set(0, -1, 0, 0, 0, 0, 1, HAUT * MM, -1, 0, 0, 0, 0, 0, 0, 1);
function droit(obj) {
  const g = new THREE.Group(), F = new THREE.Matrix4().makeScale(1, -1, 1);
  obj.updateMatrixWorld(true);
  obj.traverse((o) => { if (!o.isMesh) return; const m = new THREE.Mesh(cuire(o.geometry, F.clone().multiply(o.matrixWorld)), o.material); m.userData = o.userData; g.add(m); });
  return g;
}

/** Pose toutes les pièces ; rend poser(phi) qui place le mécanisme à l'ouverture phi. */
function monter(api) {
  const mob = [];
  const pose = (ref, obj, ecl, lab, f) => {
    const g = new THREE.Group();
    g.add(droit(obj));
    const v = new THREE.Vector3(lab[0], -lab[1], lab[2]).multiplyScalar(MM);
    api.part(ref, g, [ecl[1], ecl[2], -ecl[0]], { labelAt: v.toArray() });
    mob.push([g, f]);
  };
  // f(e) : [centre de rotation d'origine, sa place, angle] ; angle > 0 écarte le bas du côté droit.
  const fixe = (c) => () => [c, c, 0];
  for (const c of [1, -1]) {
    const m = ([x, s]) => [c * x, s];
    pose('1', machoire(c), [c * 0.05, -0.09, 0], [c * 30, 28, EP.machoire], (e) => [m(PIVOT), m(PIVOT), -c * e.phi]);
    pose('4', poignee(c), [c * 0.07, 0.05, 0], [c * 44, 360, 12], (e) => [m(ARTIC), m(e.J), c * e.psi]);
    pose('8', manchon(c), [c * 0.07, 0.17, 0], [c * 57, 700, 16], (e) => [m(ARTIC), m(e.J), c * e.psi]);
  }
  pose('2', eclisse(false), [0, -0.09, 0.06], [0, 58, 15], fixe([0, 0]));
  pose('2', eclisse(true), [0, -0.09, -0.06], [0, 76, -15], fixe([0, 0]));
  const vis = (ref, p, haut, bas, plats, tete, ecl, f, ecl7) => {
    const b = boulon(haut, bas - 11, plats, tete), n = ecrou(bas);
    b.position.set(p[0] * MM, p[1] * MM, 0); n.position.copy(b.position);
    pose(ref, b, ecl, [p[0], p[1], haut + tete], f);
    pose('7', n, ecl7, [p[0], p[1], bas - 9], f);
  };
  for (const c of [1, -1]) {
    const m = ([x, s]) => [c * x, s];
    vis('3', m(PIVOT), EP.eclisse[1], -EP.eclisse[1], 15, 4.4, [0, -0.09, 0.11], fixe([0, 0]), [0, -0.09, -0.1]);
    vis('5', m(ARTIC), EP.tete, -EP.tete, 17, 6.4, [c * 0.07, 0.05, 0.09], (e) => [m(ARTIC), m(e.J), 0], [c * 0.07, 0.05, -0.07]);
  }
  vis('6', CENTRE, EP.tete, -EP.tete, 17, 6.4, [0, 0.05, 0.09], (e) => [CENTRE, e.C, 0], [0, 0.05, -0.07]);
  const T = new THREE.Matrix4(), R = new THREE.Matrix4(), O = new THREE.Matrix4(), MI = new THREE.Matrix4(), MJ = new THREE.Matrix4();
  // userData.basePos retient la place d'origine : l'animation agit sur l'enfant, jamais sur la pièce elle-même.
  for (const [g] of mob) g.applyMatrix4(COUCHE);
  return (phi) => {
    const e = { phi, ...etat(phi) };
    for (const [g, f] of mob) {
      const [o, p, a] = f(e), k = g.children[0];
      if (!k.userData.m0) { k.updateMatrix(); k.userData.m0 = k.matrix.clone(); }
      T.makeTranslation(p[0] * MM, -p[1] * MM, 0); R.makeRotationZ(a); O.makeTranslation(-o[0] * MM, o[1] * MM, 0);
      k.matrix.copy(T).multiply(R).multiply(O).multiply(k.userData.m0);
      k.matrix.decompose(k.position, k.quaternion, k.scale);
      const bulle = g.children.find((x) => x.isCSS2DObject);
      if (bulle) bulle.position.copy(g.userData.labelAt).applyMatrix4(MI.copy(k.matrix).multiply(MJ.copy(k.userData.m0).invert())); // le repère suit la pièce
    }
  };
}

/** P01 : la pince fermée, comme sur les photos ; coupe proposée à mi-épaisseur. */
function P01(api) {
  monter(api)(0);
  return { view: { dir: [-0.35, 1, 0.75], section: { axis: 'y', pos: 0.5 } } };
}

const ETAPES = [
  { label: 'Départ', title: 'Pince fermée', text: 'Les deux mâchoires se touchent et les têtes des poignées sont en butée. Les trois boulons des poignées sont presque alignés : c\'est la position où la pince serre le plus fort.' },
  { title: 'Ouvrir les poignées', text: 'Les têtes des poignées tournent autour du boulon central et tirent les queues des mâchoires l\'une vers l\'autre : les mâchoires s\'écartent. Sur le modèle, chaque poignée s\'ouvre d\'environ 55° (environ 104 cm d\'un bout à l\'autre) et l\'empreinte de 5/16 po laisse un jour d\'environ 25 mm pour y poser le manchon.' },
  { title: 'Refermer : le sertissage', text: 'En refermant, les trois boulons se réalignent (genouillère) : la course des mâchoires devient très petite pour un grand mouvement des poignées, et l\'effort sur le manchon est maximal en fin de course. Le manchon se place dans l\'empreinte de la grandeur du câble.' },
];
/** P02 : la même pince en trois temps, fermée, ouverte, refermée. */
function P02(api) {
  const poser = monter(api), k = [0, 0], doux = (u) => u * u * (3 - 2 * u);
  const maj = () => poser(PHI_MAX * (doux(k[0]) - doux(k[1])));
  maj();
  k.forEach((_, i) => {
    const g = new THREE.Group();
    g.userData.stepAnim = { step: i + 1, delay: 300, dur: 2600, update: (v) => { k[i] = v; maj(); } };
    api.add(g);
  });
  const tgt = [0.44, HAUT * MM, 0], cam = { pos: [tgt[0] + 0.5, tgt[1] + 1.15, 0], tgt };
  return { view: { dir: [0.4, 1, 0.001], steps: ETAPES.map((s) => ({ ...s, cam })), stepsAuto: true } };
}
/** Valeurs du mécanisme ouvert, pour le contrôle (voir RELEVE.md). */
export const ouverture = () => {
  const e = etat(PHI_MAX), bout = tourne([56 + 17, 745], ARTIC, e.psi);
  return { psi: e.psi / RAD, horsTout: 2 * (bout[0] - ARTIC[0] + e.J[0]), jours: EMPREINTES.map((m) => m.d + 2 * tourne([0, m.s], PIVOT, -PHI_MAX)[0]) };
};

export default { P01: avecPatine(P01), P02: avecPatine(P02) };
export const refonte = { date: '2026-12-22', sources: 'vignettes de la fiche VEVOR (P01) et relevé de la vue de face (P02) ; épaisseurs, dos et visserie supposés' };
