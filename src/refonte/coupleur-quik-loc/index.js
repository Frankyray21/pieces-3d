// Coupleur de câble 600 V Quik-Loc 4/0 AWG 325 A (Crouse-Hinds) dans son support en inox fait à la mine, refait à neuf
// d'après la photo du client (P01) et les cotes A et B du catalogue. Voir RELEVE.md : écrit, relevé, supposé.
//
// Repère en millimètres : y vers le haut, 0 à l'épaulement de la fiche mâle (bas de la bague), x vers la droite de la
// photo, z vers l'avant. Le modèle est remonté pour que son point le plus bas soit à y = 0.
import * as THREE from 'three';
import { arc, arrondir, filet, grille, piece, placer, prisme, rond, sixPans, tour, versZ, fondre } from '../_serrage/formes.js';
import { avecVrai, vrai } from '../_serrage/vrai.js';

const MM = 0.001, PO = 25.4, TAU = Math.PI * 2;
const A = 6.4375 * PO, B = 21.9375 * PO, NEZ = 85; // catalogue : Ø hors tout, longueur d'une fiche ; nez engagé (supposé)
const FIN = NEZ - B; // bas de la fiche mâle
const CABLE = 28.5, BAS = FIN - 110, HAUT = B + 120;
const COL = { haut: { y: 332, r: A / 2 }, milieu: { y: 80, r: 70 } }, LARGE = 32, EP = 4, OREILLE = 135;
const TIGE = { x: 118, r: 6.35, z: 19, y: 14 }, PATTE = { x: 118, z1: -5, ep: 6.35, l: 25.4 };

// ------------------------------------------------------------------ matières
// Plaques de boue relevées sur la photo (mm, repère des fiches) ; joints : là où la poussière se loge.
const lieu = (c, r, t = 0, k = [1, 1, 1]) => ({ c: c.map((v) => v * MM), r: r * MM, t, k });
const BOUE_F = [lieu([-26, 186, 72], 48, 1, [1, 0.9, 0.7]), lieu([10, 126, 72], 44, 1, [0.7, 1.2, 0.7]), lieu([14, 215, 78], 84, 1.5, [1, 0.72, 0.6]), lieu([-20, 190, -76], 74, 1.5, [1, 0.72, 0.6]), lieu([26, 156, -74], 40, 1, [0.8, 0.7, 1]), lieu([0, 312, 0], 6, 0, [0, 1, 0]), lieu([0, 98, 0], 6, 0, [0, 1, 0])];
const BOUE_M = [lieu([10, -186, 60], 42, 1, [0.62, 1.35, 1]), lieu([-34, -196, -48], 26, 1, [0.8, 1.2, 1]), lieu([0, -205, 0], 11, 0, [0, 1, 0]), lieu([0, -2, 0], 8, 0, [0, 1, 0])];
const INOX = { f: 30, brosse: 0.16, grain: 0.004, fg: 2300, marbre: 0.1, couleur2: 0xa9a69d, mat: 0.18, arete: 0.0002, nu: 0xe8e7e2, nuMetal: 0.95, nuRug: 0.28, raies: 0.22, salete: 0.5, terre: 0x4a4034, poussiere: 0.03 };
const RUBAN = { f: 26, grain: 0.004, fg: 900, marbre: 0.05, couleur2: 0xc9c4b6, mat: 0.15, arete: 0, raies: 0, salete: 0.07, terre: 0xa79f90, poussiere: 0.03 };
const M = {
  noir: () => vrai('quik-noir', 'rubber', { color: 0x222223, roughness: 0.5 }, 'rubber', { env: 1.5 }, { f: 14, grain: 0.02, fg: 1500, marbre: 0.14, couleur2: 0x353432, mat: 0.25, arete: 0.0003, nu: 0x5d5a55, nuMetal: 0, nuRug: 0.9, raies: 0.3, salete: 0.4, terre: 0x5d5344, poussiere: 0.06, boue: 0x6f5f4a, lieux: BOUE_M }),
  terreux: () => vrai('quik-terreux', 'rubber', { color: 0x504e49, roughness: 0.56 }, 'rubber', { env: 1.4 }, { f: 9, sens: [1, 0.06, 1], brosse: 0.28, grain: 0.02, fg: 1300, marbre: 0.3, couleur2: 0x3a3936, mat: 0.3, arete: 0.0003, nu: 0x6b675e, nuMetal: 0, nuRug: 0.9, raies: 0.35, salete: 0.45, terre: 0x4a443a, poussiere: 0.12, boue: 0x8c7f64, lieux: BOUE_F }),
  inox: () => vrai('quik-inox', 'inox', { color: 0xdad9d4, roughness: 0.4, metalness: 0.86 }, 'machined', { env: 2.7 }, { ...INOX, sens: [1, 0.03, 1], lieux: [lieu([0, 92, 78], 26, 1, [0.45, 1.5, 1])] }),
  tige: () => vrai('quik-tige', 'inox', { color: 0xdedcd6, roughness: 0.24, metalness: 0.92 }, 'machined', { env: 2.5, rough: 0.02 }, { ...INOX, brosse: 0.08, sens: [1, 0.03, 1] }),
  collier: () => vrai('quik-collier', 'inox', { color: 0xd2d1cb, roughness: 0.4, metalness: 0.86 }, 'machined', { env: 2.7 }, { ...INOX, sens: [0.03, 1, 0.03], salete: 0.9, lieux: [lieu([-104, 332, 6], 12, 0), lieu([104, 332, 6], 12, 0), lieu([-96, 80, 6], 14, 0), lieu([96, 80, 6], 14, 0)] }),
  visserie: () => vrai('quik-visserie', 'inox', { color: 0xc6c5c0, roughness: 0.32 }, 'machined', { env: 2.4 }, { f: 60, grain: 0.015, marbre: 0.3, couleur2: 0x8f8c85, salete: 1, terre: 0x4d4335 }),
  bronze: () => vrai('quik-bronze', 'brass', { color: 0x7d6a48, roughness: 0.6, metalness: 0.7 }, 'machined', { env: 1.2 }, { f: 40, marbre: 0.6, couleur2: 0x4b4335, salete: 1, terre: 0x6b6252, poussiere: 0.25 }),
  ruban: () => vrai('quik-ruban', 'white', { color: 0xe6e5e0, roughness: 0.3, clearcoat: 0.55, clearcoatRoughness: 0.24 }, 'plastic', { env: 1.3 }, RUBAN),
  trait: () => vrai('quik-trait', 'rubber', { color: 0x98958c, roughness: 0.7 }, 'rubber', null, { marbre: 0.6, couleur2: 0x8a877f, arete: 0, raies: 0 }),
  nylon: () => vrai('quik-nylon', 'white', { color: 0xd8d8d1, roughness: 0.42, clearcoat: 0.1 }, 'plastic', null, { arete: 0, raies: 0, salete: 0.4, poussiere: 0.15 }),
  jaune: () => vrai('quik-gaine', 'rubber', { color: 0xbf8a14, roughness: 0.62 }, 'rubber', null, { f: 18, grain: 0.05, fg: 1200, marbre: 0.4, couleur2: 0x93701f, mat: 0.35, raies: 0.8, nu: 0x6d5a2a, nuMetal: 0, salete: 0.6, poussiere: 0.22, lieux: [lieu([0, B, 0], 12, 0, [0, 1, 0]), lieu([0, FIN, 0], 12, 0, [0, 1, 0])] }),
  isolant: () => vrai('quik-isolant', 'rubber', { color: 0x1b1b1c, roughness: 0.6 }, 'rubber', null, { arete: 0 }),
  cuivre: () => vrai('quik-cuivre', 'copper', {}, 'machined', null, { arete: 0, marbre: 0.3, couleur2: 0x8a5a3e }),
  trou: () => vrai('quik-trou', 'black', { color: 0x0b0b0c, roughness: 0.95, clearcoat: 0 }, 'rubber', null, { arete: 0, raies: 0, poussiere: 0 }),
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
    [grille([-158, -8].map((y) => { const r = cone(y) + 0.35, a = -Math.PI / 18; return [[-0.4, 0.3], [0.4, 0.3], [0.55, -0.6], [-0.55, -0.6]].map(([u, h]) => [Math.sin(a + u / r) * (r + h), y, Math.cos(a + u / r) * (r + h)]); })), M.trait()],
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
  for (const s of [0, Math.PI]) g.push([prisme(demi, -LARGE / 2, LARGE / 2, 0.7).rotateX(Math.PI / 2).rotateY(s), M.collier()]);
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
  return piece([rond(pts, r, { lisse: false, seg: 26 }), M.tige()],
    [placer(versZ(filet(r, 0.9, 1.95, -26, -7, { seg: 24, parPas: 4 })), X * MM, y * MM, 0), M.tige()],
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
const bruitT = (k) => { const x = Math.sin(k * 127.1) * 43758.5453; return x - Math.floor(x); };
const ondul = (x, g) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return (bruitT(i + g * 57) * (1 - u) + bruitT(i + 1 + g * 57) * u) * 2 - 1; };
/**
 * Un seul ruban enroulé, tour sur tour : largeur l, centre y(u), rayon porteur r(y), penché (mm par tour de face),
 * u de 0 à 1 sur « tours » ; lache(u, a) écarte le ruban ; queue : points [x, y, z] où le bout file, tangent au dernier tour.
 */
function enroule({ tours, a0, l, y, r, ep = 0.32, penche = 0, az = 0, lache = () => 0, g = 1, sens = 1, queue = null }) {
  const n = Math.round(tours * 66), m = 8, rangs = [];
  const rang = (O, N, V, L, amp) => { // O : milieu, N : dehors, V : travers
    const s = [];
    for (const [cote, h0] of [[1, 0.42], [-1, 0]]) for (let k = 0; k <= m; k++) {
      const v = cote > 0 ? k / m : 1 - k / m, h = h0 + amp(v), w = (v - 0.5) * L;
      s.push([O[0] + V[0] * w + N[0] * h, O[1] + V[1] * w + N[1] * h, O[2] + V[2] * w + N[2] * h]);
    }
    return s;
  };
  for (let i = 0; i <= n; i++) {
    const u = i / n, a = a0 + sens * u * tours * TAU, t = u * tours, yc = y(u) + penche * Math.min(1, u * 7) * Math.cos(a - az) + 1.2 * ondul(t * 5, g), S = Math.sin(a), C = Math.cos(a);
    const s = [];
    for (const cote of [1, -1]) for (let k = 0; k <= m; k++) {
      const v = cote > 0 ? k / m : 1 - k / m, yy = yc + (v - 0.5) * l;
      // Fronces en long, bord un peu relevé, tour précédent qui marque sous le ruban.
      const fronce = 0.34 * ondul(a * 3.1 + v * 1.7, g + 2) + 0.5 * Math.max(0, ondul(a * 4.3 + v * 6 + yy * 0.05, g + 21)) ** 2 + 0.22 * ondul(a * 9 + v * 4, g + 5) * Math.abs(2 * v - 1) + 0.28 * ondul(v * 5 + a * 0.8, g + 9);
      const R = r(yy) + ep * t + 0.5 + fronce + lache(u, a) * (0.6 + 0.4 * v) + (cote > 0 ? 0.42 : 0);
      s.push([S * R, yy, C * R]);
    }
    rangs.push(s);
  }
  if (queue) {
    const p0 = rangs[n], c0 = p0[m / 2].slice(), pts = new THREE.CatmullRomCurve3([c0, ...queue].map((p) => new THREE.Vector3(...p))), q = 26;
    for (let i = 1; i <= q; i++) {
      const t = i / q, P = pts.getPoint(t), T = pts.getTangent(t), V = new THREE.Vector3(0, 1, 0).addScaledVector(T, -T.y).normalize(), N = T.clone().cross(V).multiplyScalar(1);
      if (N.z < 0) N.negate();
      // Le bout étiré se resserre et se plisse dans sa longueur.
      const lib = rang(P.toArray(), N.toArray(), V.toArray(), l * (1 - 0.42 * t ** 0.8), (v) => (r(c0[1] + (v - 0.5) * l) - r(c0[1])) * Math.max(0, 1 - 1.6 * t) ** 2 + 0.5 * Math.sin(v * 16 + 2 * t) * t + 0.25 * ondul(v * 4 + t * 3, g + 11) + (Math.abs(v - 0.5) > 0.49 ? -0.1 : 0));
      // Départ : la section du dernier tour, transportée, se change peu à peu en bout libre ; déchirure en biais au bout.
      const k = THREE.MathUtils.smoothstep(t, 0, 0.45), D = P.clone().sub(new THREE.Vector3(...c0)), biais = 7 * Math.max(0, t - 0.55) ** 2 / 0.2;
      rangs.push(lib.map((q, j) => { const v = j <= m ? j / m : 1 - (j - m - 1) / m; return q.map((c, d) => p0[j][d] * (1 - k) + D.getComponent(d) * (1 - k) + c * k + T.getComponent(d) * biais * (v - 0.5 + 0.12 * ondul(v * 9, g + 31))); }));
    }
  }
  // Section décrite dehors puis dedans, de bas en haut : c'est quand le ruban tourne dans le sens direct (sens = 1) qu'il
  // faut la retourner pour que les faces regardent dehors.
  if (sens > 0) rangs.forEach((s) => s.reverse());
  return grille(rangs, { bouts: [1, 1], crease: 1.25 });
}
/** Ruban de la bague : quatre tours en biais, le bout tiré vers la gauche jusqu'à l'écrou de la tige (photo). */
const rubanBague = () => {
  const porte = (y) => 72 + 5 * (1 - THREE.MathUtils.smoothstep(y, -8, 5));
  return piece([enroule({ tours: 4.45, a0: -0.42 + 4.45 * TAU, sens: -1, l: 36, y: (u) => 41 - 25 * THREE.MathUtils.smoothstep(u, 0.1, 0.9), r: porte, ep: 0.55, penche: 3.2, az: 1.4, queue: [[-62, 11, 62], [-88, 10, 45], [-110, 11, 30]] }), M.ruban()]);
};
const PRESSE = [[-520, 28.8], [-481, 29.2], [-474, 35.2], [-400, 35.4], [-352, 36.5], [-318, 37], [-300, 38], [-287, 43], [-272, 47.5], [-256, 47.5], [-240, 50.5], [-226, 56], [-214, 65.5], [-200, 67.8]];
const rPresse = (y) => { for (let i = 1; i < PRESSE.length; i++) if (y <= PRESSE[i][0]) { const [a, b] = [PRESSE[i - 1], PRESSE[i]]; return b[1] + ((a[1] - b[1]) * (b[0] - y)) / (b[0] - a[0]); } return 67.8; };
/** Presse-étoupe : trois ou quatre tours lâches en bourrelets, puis le ruban serré sur ≈ 110 mm (photo) ; une boucle bâille devant. */
const rubanPresse = () => piece(
  [enroule({ tours: 4.3, a0: Math.PI, l: 34, y: (u) => -312 + 74 * u, r: rPresse, ep: 0.35, penche: 4, az: 0.6, g: 3 }), M.ruban()],
  ...[[-233, 1.25, 26, 5, 7, 0.4, 3.9], [-250, 1.2, 24, 7, 9, 2.1, 0.9], [-267, 1.15, 22, 8.5, 6, 4.4, 5.2], [-283, 1.1, 18, 8, 8, 1.2, 2.6]].map(([y0, t, l, e, pen, a, az], i) =>
    [enroule({ tours: t, a0: a, l, y: (u) => y0 + 5 * u, r: (y) => rPresse(y0) * 0.55 + rPresse(y) * 0.45 + e - 0.02 * (y - y0) ** 2, ep: 0.8, penche: pen, az, g: 7 + 5 * i, lache: (u, q) => 1.6 + 1.6 * Math.sin(q * 2 + i * 2) }), M.ruban()]),
  [enroule({ tours: 1.15, a0: -1.5, l: 13, y: (u) => -272 + 6 * u, r: (y) => rPresse(y) + 10, ep: 0.8, penche: 12, az: 4.1, g: 41, lache: (u, a) => 13 * Math.max(0, Math.cos(a - 0.95)) ** 2 }), M.ruban()],
);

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
  const pose = (ref, o, ecl, lab) => { o = fondre(o); if (ref === '9') o.traverse((k) => { k.userData.noEdges = true; k.geometry && (k.geometry.userData.edgeAngle = 180); }); o.position.y = -BAS * MM; api.part(ref, o, ecl, lab ? { labelAt: lab.map((v) => v * MM) } : { noLabel: true }); };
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

export default { P01: avecVrai(P01) };
export const refonte = { date: '2026-12-22', sources: 'photo du client (P01) et cotes A et B du catalogue Quik-Loc 600 V ; contacts et bout de la fiche femelle supposés' };
