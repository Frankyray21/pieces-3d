// Coupleur de câble 600 V Quik-Loc 4/0 AWG 325 A (Crouse-Hinds) dans son support en inox fait à la mine, refait à neuf
// d'après la photo du client (P01) et les cotes A et B du catalogue. Voir RELEVE.md : écrit, relevé, supposé.
//
// Repère en millimètres : y vers le haut, 0 à l'épaulement de la fiche mâle (bas de la bague), x vers la droite de la
// photo, z vers l'avant. Le modèle est remonté pour que son point le plus bas soit à y = 0.
import * as THREE from 'three';
import { avecPatine, outil } from '../../models/patine-outils.js'; // matière seulement
import { arc, arrondir, filet, grille, piece, placer, prisme, rond, sixPans, tour, versZ, fondre } from '../_serrage/formes.js';

const MM = 0.001, PO = 25.4, TAU = Math.PI * 2;
const A = 6.4375 * PO, B = 21.9375 * PO, NEZ = 85; // catalogue : Ø hors tout, longueur d'une fiche ; nez engagé (supposé)
const FIN = NEZ - B; // bas de la fiche mâle
const CABLE = 28.5, BAS = FIN - 110, HAUT = B + 120;
const COL = { haut: { y: 332, r: A / 2 }, milieu: { y: 80, r: 70 } }, LARGE = 32, EP = 4, OREILLE = 135;
const TIGE = { x: 118, r: 6.35, z: 19, y: 14 }, PATTE = { x: 118, z1: -5, ep: 6.35, l: 25.4 };

// ------------------------------------------------------------------ matières
const M = {
  noir: () => outil('quik-noir', 'rubber', { color: 0x29292a, roughness: 0.6 }, 'rubber', { fine: 0.06, tint: 0.2 }, { arete: 0.0005, eclats: 0, eraflures: 0.5, poussiere: 0.22, crasse: 0.1, f: 7, fond: 0x55524d, fondMetal: 0, fondRugosite: 0.9, terre: 0x6b5c49 }),
  terreux: () => outil('quik-terreux', 'rubber', { color: 0x403c35, roughness: 0.8 }, 'rubber', { fine: 0.08, tint: 0.35, cs: 5 }, { arete: 0.0004, eclats: 0, eraflures: 0.5, poussiere: 0.78, crasse: 0.35, f: 6, fond: 0x6b6458, fondMetal: 0, fondRugosite: 0.9, terre: 0x978b76 }),
  inox: () => outil('quik-inox', 'inox', { color: 0xaaa9a4, roughness: 0.38 }, 'machined', { fine: 0.03 }, { arete: 0.0003, eclats: 0, eraflures: 0.6, poussiere: 0.14, crasse: 0.25, f: 9, fond: 0xd2d1cb, fondMetal: 0.95, terre: 0x7b6d58 }),
  visserie: () => outil('quik-visserie', 'inox', { color: 0xb4b3ae, roughness: 0.3 }, 'machined', null, { arete: 0.0002, eclats: 0, eraflures: 0.2, poussiere: 0.1, crasse: 0.35, f: 14, fond: 0xd2d1cb, fondMetal: 0.95 }),
  bronze: () => outil('quik-bronze', 'brass', { color: 0xa9824a, roughness: 0.42 }, 'machined', null, { arete: 0.0003, eclats: 0, poussiere: 0.1, f: 9, fond: 0xd9bb7c, fondMetal: 0.95 }),
  ruban: () => outil('quik-ruban', 'white', { color: 0xdddcd6, roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.4 }, 'plastic', { fine: 0.05, wave: 0.03, tint: 0.05 }, { arete: 0.0002, eclats: 0, eraflures: 0.2, poussiere: 0.14, crasse: 0.22, f: 8, fond: 0xbdbab0, fondMetal: 0, fondRugosite: 0.8, terre: 0x8d8473 }),
  nylon: () => outil('quik-nylon', 'white', { color: 0xd3d3cc, roughness: 0.45, clearcoat: 0.1 }, 'plastic', null, { arete: 0, eclats: 0, poussiere: 0.12, crasse: 0.15, f: 14 }),
  jaune: () => outil('quik-gaine', 'rubber', { color: 0xd09a14, roughness: 0.62 }, 'rubber', { fine: 0.07, tint: 0.12 }, { arete: 0.0003, eclats: 0, eraflures: 0.5, poussiere: 0.2, crasse: 0.35, f: 7, fond: 0x8a7434, fondMetal: 0, fondRugosite: 0.9, terre: 0x6b5c49 }),
  isolant: () => outil('quik-isolant', 'rubber', { color: 0x1b1b1c, roughness: 0.6 }, 'rubber', null, { arete: 0, eclats: 0, poussiere: 0.05, crasse: 0 }),
  cuivre: () => outil('quik-cuivre', 'copper', {}, 'machined', null, { arete: 0, eclats: 0, poussiere: 0.05, crasse: 0.1 }),
  trou: () => outil('quik-trou', 'black', { color: 0x0b0b0c, roughness: 0.95, clearcoat: 0 }, 'rubber', null, { arete: 0, eclats: 0, eraflures: 0, poussiere: 0, crasse: 0 }),
};
const versY = (g) => g.rotateZ(Math.PI / 2); // axe X → axe Y
const revol = (profil, seg = 64, o = {}) => versY(tour(profil, seg, o));
/** Tube fermé vertical : profil bouclé [y, r]. */
const creux = (p) => { p.userData.hasInterior = true; return p; };

// ------------------------------------------------------------------ les deux fiches
function femelle() {
  const R = A / 2, rc = 63.5;
  // Corps : col sous le collier intermédiaire, cône jusqu'au collier supérieur, cylindre, puis presse-étoupe (hors photo).
  const corps = revol([[62, rc], [62, 67], [64, 69.4], [67, 70], [97, 70], [99, 71], [108, 72], [205, 76.6], [304, 80.9], [314, R], [350, R]], 72, { bouts: [0, 0] });
  const haut = revol([[350, R], [452, R], [466, R - 2.5], [476, R - 9], [500, 56], [520, 42.5], [526, 40.5], [532, 41.5], [549, 40.5], [555, 38.5], [B, 35], [B, CABLE], [B - 40, CABLE], [B - 40, 12], [88, 12], [88, rc], [62, rc]], 72, { bouts: [0, 0] });
  const p = piece([corps, M.terreux()], [haut, M.noir()],
    // Bague d'accouplement en bronze, visible entre le collier et le ruban : deux filets de bord.
    [revol([[0.6, rc], [0.6, 70.5], [2, 72], [54, 72], [56, 70.6], [58, 70.6], [60, 71.6], [62, 70.5], [62, rc]], 72, { ferme: true }), M.bronze()]);
  // Douilles de contact, trois phases et la terre au centre (supposées).
  for (const [x, z, q, r] of contacts()) p.add(new THREE.Mesh(placer(revol([[88, r], [88, q], [178, q], [178, r - 2], [170, r - 2], [170, r]], 24, { ferme: true }), x * MM, 0, z * MM), M.cuivre()));
  return creux(p);
}
const contacts = () => [...[90, 210, 330].map((d) => [34 * Math.cos((d * Math.PI) / 180), 34 * Math.sin((d * Math.PI) / 180), 11, 7.8]), [0, 0, 9, 6.3]];

function male() {
  const cone = (y) => 77.5 + (y / 209) * 11; // Ø 155 à l'épaulement, Ø 133 à 209 mm plus bas
  const p = piece(
    [revol([[FIN, CABLE], [FIN, 33], [FIN + 4, 34.5], [-345, 35], [-262, 41], [-240, 46], [-219, 55], [-213, 62], [-207, 65.6], [-200, cone(-200)], [-140, cone(-140)], [-70, cone(-70)], [-6, cone(-6)], [-1.6, 76.4], [0, 74.5], [0, 62], [NEZ - 3, 62], [NEZ, 59], [NEZ, 0]], 72, { bouts: [0, 1] }), M.noir()],
    // Trait clair moulé le long du corps, à gauche de l'axe sur la photo.
    [grille([-196, -8].map((y) => { const r = cone(y) + 0.35, a = -0.2; return [[-1, -0.6], [1, -0.6], [1, 0], [-1, 0]].map(([u, h]) => [Math.sin(a + u / r) * (r + h), y, Math.cos(a + u / r) * (r + h)]); })), M.ruban()],
  );
  for (const [x, z, , r] of contacts()) p.add(new THREE.Mesh(placer(revol([[NEZ - 6, r - 0.3], [NEZ + 70, r - 0.3], [NEZ + 74, r - 2], [NEZ + 75, r - 4]], 24), x * MM, 0, z * MM), M.bronze()));
  return creux(p);
}

// ------------------------------------------------------------------ support en inox
/** Collier : deux demi-colliers à oreilles, un devant, un derrière ; trous des tiges et perçage du devant (photo). */
function collier({ y, r }, trous, face) {
  const R = r + EP, g = [], j = 1.2, ze = j + EP; // jeu entre les oreilles
  const a1 = (Math.asin((ze + 5) / R) * 180) / Math.PI, a0 = (Math.asin(j / r) * 180) / Math.PI, pli = Math.cos((a1 * Math.PI) / 180) * R + 0.6;
  const demi = arrondir([[OREILLE, j], [OREILLE, ze], [pli, ze, 4], ...arc(0, 0, R, a1, 180 - a1, 40), [-pli, ze, 4], [-OREILLE, ze], [-OREILLE, j], ...arc(0, 0, r, 180 - a0, a0, 44)]);
  for (const s of [0, Math.PI]) g.push([prisme(demi, -LARGE / 2, LARGE / 2, 0.7).rotateX(Math.PI / 2).rotateY(s), M.inox()]);
  for (const x of trous) g.push([placer(versZ(tour([[0, 8.4], [0.12, 8.4]], 32)), x * MM, 0, ze * MM), M.trou()]);
  if (face) for (const a of face) g.push([versZ(tour([[R - 1.2, 5], [R - 0.05 + 0.2, 5]], 24)).rotateY(a), M.trou()]);
  const p = piece(...g);
  p.traverse((o) => { if (o.isMesh) o.geometry.translate(0, y * MM, 0); });
  return p;
}

/** Tige de 1/2 po : ses deux bouts pliés à l'équerre entrent dans l'oreille du haut et dans la patte ; bout bas fileté. */
function tige(c) {
  const { x, r, z, y } = TIGE, yh = COL.haut.y, q = 13, X = c * x;
  const pts = [[X, yh, -9], [X, yh, z - q], ...arc(0, 0, q, 0, 90, 8).slice(1).map(([u, v]) => [X, yh - q + Math.cos(Math.asin(v / q)) * q, z - q + v]), ...arc(0, 0, q, 0, 90, 8).map(([u, v]) => [X, y + q - v, z - q + u]), [X, y, z - q - 3], [X, y, -8]];
  return piece([rond(pts, r, { lisse: false, seg: 22 }), M.inox()],
    [placer(versZ(filet(r, 0.9, 1.95, -26, -7, { seg: 24, parPas: 4 })), X * MM, y * MM, 0), M.inox()],
    [placer(versZ(tour([[0, 11.5], [2.4, 11.5], [3.4, 9.6], [3.4, 6]], 36)), X * MM, y * MM, PATTE.z1 * MM), M.visserie()]);
}

/** Patte plate de 1 × 1/4 po, bout bas arrondi, percée de Ø 13 mm ; celle de droite est plus courte sur la photo. */
function patte(c) {
  const x = c * PATTE.x, h = PATTE.l / 2, bas = c < 0 ? -290 : -224, trous = c < 0 ? [-176, -273] : [-144, -209];
  const pts = [[x + h, 100], [x - h, 100], ...arc(x, bas + h, h, 180, 360, 18)];
  return piece([prisme(pts, PATTE.z1 - PATTE.ep, PATTE.z1, 0.7, trous.map((t) => [x, t, 6.5])), M.inox()]);
}

/** Boulon de 3/8 po : écrou et rondelle devant (vus sur la photo), tête et rondelle derrière. */
function boulon(x, y, zAv, zAr) {
  const rd = () => tour([[0, 9.6], [0.3, 10], [1.3, 10], [1.6, 9.6]], 32), z = (g, d) => placer(versZ(g), 0, 0, d * MM);
  const g = [
    z(rd(), zAv), placer(sixPans(14.3, 8.3, { trou: 4.3 }), 0, 0, (zAv + 1.6) * MM),
    z(filet(4.76, 0.7, 1.59, zAr, zAv + 13.5, { seg: 20, parPas: 4, fuite: [2, 2.4] }), 0),
    z(rd(), zAr - 1.6), placer(sixPans(14.3, 6.2).rotateX(Math.PI), 0, 0, (zAr - 1.6) * MM),
  ];
  const p = piece(...g.map((k) => [k, M.visserie()]));
  p.traverse((o) => { if (o.isMesh) o.geometry.translate(x * MM, y * MM, 0); });
  return p;
}

// ------------------------------------------------------------------ ruban, attache, câble
/** Tour de ruban entre y0 et y1 : profil r(y), penché (mm) vers l'azimut az, de l'angle a0 sur « long » radians. */
function bande(y0, y1, r, { ep = 0.9, pente = 0, az = 0, a0 = 0, long = TAU, jeu = 0, azJeu = 0, fuite = 0 } = {}) {
  const n = Math.max(12, Math.round((long / TAU) * 88)), m = 6, rangs = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + (long * i) / n, d = pente * Math.cos(a - az), pli = 0.35 * Math.sin(a * 5 + y0) + 0.25 * Math.sin(a * 11 + y1), g = jeu * Math.max(0, Math.cos(a - azJeu)) ** 2, f = fuite * (i / n) ** 6;
    const pt = (y, h) => { const q = r(y) + h + g + f; return [Math.sin(a) * q, y + d, Math.cos(a) * q]; };
    const s = [];
    for (let k = 0; k <= m; k++) { const t = k / m, y = y0 + (y1 - y0) * t; s.push(pt(y + (k === 0 || k === m ? pli : 0), k === 0 || k === m ? ep * 0.45 : ep + 0.14 * Math.sin(a * 7 + k * 2))); }
    for (let k = m; k >= 0; k -= 2) s.push(pt(y0 + (y1 - y0) * (k / m), -0.5));
    rangs.push(s);
  }
  const ferme = long >= TAU - 1e-3;
  return grille(rangs, { bouts: ferme ? [0, 0] : [1, 1], crease: 0.6 });
}
const rubanBague = () => {
  const r = (y) => 72 + 4.3 * (1 - THREE.MathUtils.smoothstep(y, -8, 6)) * 0.9 + 0.8;
  return piece(...[
    [bande(24, 55, (y) => r(y) - 0.2, { pente: 1.6, az: 0.8 })], [bande(16, 47, (y) => r(y) + 0.8, { pente: 2.2, az: 3.6, a0: 1 })], [bande(4, 38, (y) => r(y) + 1.7, { pente: 1.4, az: 2 })],
    // Dernier tour : son bout coupé dépasse en bas à gauche, devant, comme sur la photo.
    [bande(-7, 27, (y) => r(y) + 2.6, { pente: 2.6, az: 1.6, a0: -0.92 - 5.9, long: 5.9, fuite: 5 })],
  ].map(([g]) => [g, M.ruban()]));
};
const PRESSE = new THREE.SplineCurve([[-352, 36], [-318, 36.5], [-300, 38], [-287, 45], [-272, 50], [-256, 48], [-240, 50.5], [-226, 56], [-214, 66.5]].map((p) => new THREE.Vector2(...p))).getPoints(60);
const rPresse = (y) => { for (let i = 1; i < PRESSE.length; i++) if (y <= PRESSE[i].x) { const a = PRESSE[i - 1], b = PRESSE[i]; return a.y + ((b.y - a.y) * Math.min(1, Math.max(0, (y - a.x) / (b.x - a.x)))); } return 66.5; };
const rubanPresse = () => piece(...[
  [-350, -326, 1.5, 0.5, 0], [-338, -312, 2.4, 2.8, 0.7], [-322, -294, 2, 5.2, 0.2], [-306, -276, 3, 0.9, 1], [-292, -262, 3.4, 3.7, 0.4], [-276, -246, 4, 2.2, 1.1], [-262, -232, 3.5, 5.6, 0.6], [-244, -219, 3, 1.4, 1.2],
].map(([a, b, pente, az, h], i) => [bande(a, b, (y) => rPresse(y) + 0.6 + h + (i % 2) * 0.5, { pente, az, a0: i * 0.9 }), M.ruban()]),
// Boucle lâche : elle bâille à droite, devant (jour sombre sur la photo).
[bande(-296, -278, (y) => rPresse(y) + 2.6, { pente: 9, az: 0.9 + Math.PI, jeu: 9, azJeu: 1, ep: 1.1 }), M.ruban()]);

/** Attache autobloquante : fait le tour du presse-étoupe et passe dans le trou bas de la patte droite. */
function attache() {
  const pts = [], y0 = -236, R = 60.5;
  for (let i = 0; i <= 22; i++) { const a = 0.55 + ((TAU - 1.05) * i) / 22; pts.push([Math.cos(a) * R, y0 + 5 * Math.cos(a) , Math.sin(a) * R]); }
  const x = PATTE.x, boucle = [...pts, [84, y0 + 9, -30], [106, -212, -20], [x, -209, -14], [x, -209, -3], [x - 5, -211, 6], [84, -224, 24], pts[0].slice()];
  const o = { n: 170, seg: 8, ovale: [2.3, 0.65], bouts: [1, 1] };
  const t = pts[4], queue = rond([[t[0] - 4, t[1] + 1, t[2] + 1.5], [t[0] - 22, t[1] - 22, t[2] + 7], [t[0] - 52, t[1] - 62, t[2] + 2]], 1, { ...o, n: 20 });
  return piece([rond(boucle, 1, o), M.nylon()], [queue, M.nylon()], [placer(new THREE.BoxGeometry(7 * MM, 8 * MM, 5 * MM), t[0] * MM, t[1] * MM, (t[2] + 1.5) * MM), M.nylon()]);
}

/** Amorce de câble portatif 3 × 4/0, bout coupé net : trois conducteurs isolés dans la gaine jaune. */
function cable(pts, bout, dir) {
  const p = piece([rond(pts, (t) => CABLE + 0.08 * Math.sin(t * 23), { n: 50, seg: 40 }), M.jaune()]);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), new THREE.Vector3(...dir).normalize());
  const pose = (g, u, v, m) => { g.translate(0, u * MM, v * MM).applyQuaternion(q).translate(...bout.map((k) => k * MM)); p.add(new THREE.Mesh(g, m)); };
  pose(tour([[-1, 24], [0.3, 24]], 40), 0, 0, M.isolant());
  for (const a of [90, 210, 330]) {
    const u = 12.6 * Math.sin((a * Math.PI) / 180), v = 12.6 * Math.cos((a * Math.PI) / 180);
    pose(tour([[-1, 9.6], [0.5, 9.6], [0.8, 9.2]], 26), u, v, M.terreux());
    for (let k = 0; k < 7; k++) pose(tour([[0, 2.35], [1.1, 2.35], [1.4, 1.9]], 10), u + (k ? 4.5 * Math.cos(k * 1.0472) : 0), v + (k ? 4.5 * Math.sin(k * 1.0472) : 0), M.cuivre());
  }
  return p;
}

// ------------------------------------------------------------------ assemblage
/** P01 : le coupleur accouplé, suspendu dans son support. */
function P01(api) {
  const pose = (ref, o, ecl, lab) => { o = fondre(o); o.position.y = -BAS * MM; api.part(ref, o, ecl, lab ? { labelAt: lab.map((v) => v * MM) } : { noLabel: true }); };
  pose('1', femelle(), [0, 0.3, 0], [0, 400, A / 2]);
  pose('2', male(), [0, -0.3, 0], [0, -120, 71]);
  pose('3', collier(COL.haut, [-TIGE.x + 3, TIGE.x - 3], [0, 0.62]), [0, 0.3, 0.2], [20, COL.haut.y, COL.haut.r + EP]);
  pose('4', collier(COL.milieu, []), [0, 0.06, 0.22], [0, COL.milieu.y, COL.milieu.r + EP]);
  const av = 5.2, ar = -5.2, zP = PATTE.z1 - PATTE.ep;
  for (const c of [-1, 1]) {
    pose('5', tige(c), [c * 0.16, 0.12, 0.12], c < 0 && [-TIGE.x, 200, TIGE.z + 6]);
    pose('6', patte(c), [c * 0.2, -0.05, -0.12], c < 0 && [-PATTE.x, -60, PATTE.z1]);
    pose('7', boulon(c * 98, COL.haut.y, av, ar), [0, 0.3, 0.32], c < 0 && [-98, COL.haut.y, 20]);
    pose('7', boulon(c * 90, COL.milieu.y, av, ar), [0, 0.06, 0.34]);
    pose('7', boulon(c * 124, COL.milieu.y + 4, av - 0.4, zP), [c * 0.2, 0.06, 0.3]);
    const e = piece([placer(sixPans(19, 10.5, { trou: 5.8, dessous: true }), c * TIGE.x * MM, TIGE.y * MM, (zP - 10.5) * MM), M.visserie()]);
    pose('8', e, [c * 0.2, -0.05, -0.2], c < 0 && [-TIGE.x, TIGE.y, zP - 11]);
  }
  pose('9', rubanBague(), [0, 0.1, 0.12], [0, 20, 78]);
  pose('9', rubanPresse(), [0, -0.42, 0.1]);
  pose('10', attache(), [0.08, -0.36, 0.16], [90, -222, 22]);
  pose('11', cable([[0, B - 38, 0], [0, B + 50, 0], [0, HAUT, 0]], [0, HAUT, 0], [0, 1, 0]), [0, 0.42, 0], [0, B + 70, CABLE]);
  pose('11', cable([[0, FIN + 38, 0], [0, FIN, 0], [-2, FIN - 45, 0], [-15, BAS + 6, 0]], [-15, BAS + 6, 0], [-0.24, -1, 0]), [0, -0.5, 0]);
  return { view: { dir: [0.35, 0.12, 1], section: { axis: 'z', pos: 0.5 } } };
}

export default { P01: avecPatine(P01) };
export const refonte = { date: '2026-12-22', sources: 'photo du client (P01) et cotes A et B du catalogue Quik-Loc 600 V ; contacts et bout de la fiche femelle supposés' };
