// Buse de lavage réglable en laiton, au bout du boyau d'eau (1 po) : refaite à neuf par Opus 5.6 d'après la photo
// fournie par François (page P01) et les cotes de la fiche. Voir RELEVE.md. Demande : quand on tourne la buse, le jet
// passe de concentré à diffus (P02, animée).
//
// Repère, en millimètres : y le long de l'axe, 0 au bout du pare-chocs (sortie de l'eau, vers −Y), le boyau vers +Y.
import * as THREE from 'three';
import { MM, TAU, borne, doux, mel, fondre, texel, rvb, alea, fbm, bruit, grain, rayure, conges, tour, hexa, cuire, unie } from '../_graisse/outils.js';

// ------------------------------------------------------------------ cotes (mm ; photo redressée, échelle : embout, voir RELEVE.md)
const PC = { r: 35, h: 16 };                                            // pare-chocs
const MA = { r: 23.4, y1: 90, collet: 28.6, bandes: [[31.5, 38], [53.5, 60]], rBande: 24.3, nez: 8 }; // manchon
const CO = { r: 18.6, passage: 9.5 };                                   // corps, tige lisse visible
const ET = { y0: 103.5, y1: 125, r: 28.3, bandes: [[104.6, 111], [118, 124.2]] }; // écrou tournant
const CE = { y0: 134, y1: 143, s: 50 };                                 // contre-écrou
const SP = { y0: 151.5, y1: 161, epaule: 165, s: 36 };                  // six-pans du raccord et son épaulement
const EM = { y0: 165, y1: 192, r: 15.6, passage: 10 };                  // embout cannelé
const REG = { tour: 180, recul: 2.5 };                                  // réglage (supposé)
const JET = { r: 4.5, long: 0.9, cone: 0.34, demi: 35 };                // jet (supposé)

// ------------------------------------------------------------------ matières, d'après la photo
const LAITON = rvb(150, 126, 82), BRONZE = rvb(118, 95, 60), VIF = rvb(186, 160, 108), BRUN = rvb(74, 54, 36), NOIR = rvb(40, 34, 30), ROUILLE = rvb(146, 88, 46), DEPOT = rvb(168, 122, 70), TERRE = rvb(150, 134, 108);
const champs3 = (f) => (p) => [fbm(p.x, p.y * 0.55, p.z, f, 4), fbm(p.x + 40, p.y, p.z, f * 4, 3), fbm(p.x + 80, p.y * 0.16, p.z, f * 3, 3)];
/**
 * Laiton de chantier, tirant sur le bronze (photo) : patine brune en coulures, piqûres noires, dépôt orangé (depot), noir gras
 * au creux (creux(p) : 0 à 1), métal frotté sur les arêtes et là où la main passe (vif(p)), relief(p) en mm facultatif.
 */
const laiton = (nom, creux = () => 0, vif = () => 0, { bruni = 0.42, w = 1024, h = 256, relief = null, depot = () => 0, k = 1 } = {}) => cuire(`buse-${nom}`, (p, [g, m, v]) => {
  const { i, j } = p, f = grain(i, j), f2 = grain(j * 2 + 31, i * 2 + 87), ry = rayure(i / 12 + 60, j * 3 + 5);
  const b = borne(doux(0.7 - bruni * 0.6, 0.98 - bruni * 0.45, g * 0.45 + v * 0.55 + 0.07 * f) + 0.12 * f2);
  let c = fondre(LAITON, BRONZE, b), ro = 0.44 + 0.14 * b + 0.07 * f + 0.1 * (m - 0.5), me = 0.95 - 0.2 * b, z = 0.004 * f2 * k;
  c = fondre(c, BRUN, 0.42 * doux(0.42, 0.78, g * 0.6 + v * 0.4 + 0.05 * f)); // ternissure fondue
  const d = borne(depot(p) * (0.45 + 0.8 * f + (m - 0.4) * 2)); c = fondre(c, DEPOT, d * 0.7); ro = mel(ro, 0.75, d); me = mel(me, 0.25, d);
  const vf = borne(vif(p) * (0.55 + 0.5 * f + (m - 0.3))); c = fondre(c, VIF, vf * 0.8); ro = mel(ro, 0.34, vf); me = mel(me, 1, vf);
  const ra = doux(0.6, 0.92, ry) * doux(0.48, 0.62, m); c = fondre(c, VIF, ra * 0.14); ro -= 0.03 * ra;
  const pq = doux(0.82, 0.92, f2 * 0.6 + f * 0.4 + (m - 0.5) * 0.7) * k, n = borne(Math.max(creux(p) * (0.7 + 0.5 * f + (m - 0.5) * 1.4), pq * 0.8)); c = fondre(c, NOIR, n * 0.88); ro = mel(ro, 0.72, n); me = mel(me, 0.12, n); z -= pq * 0.03;
  return texel(c, ro, me, relief ? z + relief(p, f, m) : z);
}, { w, h, champs: champs3(0.09), ech: 8, reglages: { stretch: 1, fine: 0.006, tint: 0.02, rough: 0.05 } });
/** Acier noirci : gris bleuté, arêtes frottées à bord net, rouille piquée et terre dans les angles. */
const acier = (nom, creux = () => 0, vif = () => 0, terre = 0.25, fond = [112, 114, 121], w = 1024, h = 256) => { const A = rvb(...fond), B = rvb(...fond.map((x) => x * 0.68)), C = rvb(160, 163, 168); return cuire(`buse-${nom}`, (p, [g, m, v]) => {
  const { i, j } = p, f = grain(i, j), f2 = grain(j * 2 + 11, i * 2 + 47), ry = rayure(i / 14 + 90, j * 3 + 55);
  let c = fondre(A, B, borne(0.6 * doux(0.2, 0.8, g) + 0.18 * f)), ro = 0.5 + 0.08 * f + 0.08 * (m - 0.5), me = 0.9, z = 0.006 * f2 + 0.004 * f;
  const vf = doux(0.3, 0.9, vif(p) * (0.5 + 0.6 * f + m)); c = fondre(c, C, vf * 0.5); ro = mel(ro, 0.3, vf); me = mel(me, 1, vf);
  const ra = doux(0.62, 0.9, ry) * doux(0.5, 0.62, m); c = fondre(c, C, ra * 0.1);
  const t = borne(creux(p) * (0.62 + 0.25 * f + (m - 0.5) * 0.7)), rl = 0.6 * doux(0.66, 0.9, m * 0.6 + v * 0.4 + 0.11 * f + terre * 0.16);
  c = fondre(c, TERRE, t * 0.42); c = fondre(c, fondre(ROUILLE, BRUN, borne(0.55 + 0.9 * f2)), rl * 0.6); const s = Math.max(t, rl); ro = mel(ro, 0.84, s); me = mel(me, 0.15, s); z += rl * (0.03 + 0.02 * f);
  return texel(c, ro, me, z);
}, { w, h, champs: champs3(0.12), ech: 8, reglages: { stretch: 1, fine: 0.006, tint: 0.02, rough: 0.05 } }); };
/** Caoutchouc : noir mat un peu lustré par le frottement, poussière de roc fine, tassée dans l'angle (creux). */
const gomme = (nom, creux = () => 0) => cuire(`buse-${nom}`, (p, [g, m]) => {
  const f = grain(p.i, p.j), f2 = grain(p.j * 2 + 5, p.i * 2 + 99), t = borne(doux(0.5, 0.72, g * 0.6 + m * 0.4 + 0.1 * f) * 0.3 + 0.35 * doux(0.45, 0.85, f2) * doux(0.4, 0.6, g) + creux(p) * (0.45 + 0.6 * f + (m - 0.4)));
  return texel(fondre(rvbG, rvbP, t), 0.55 + 0.35 * t + 0.05 * f, 0, 0.012 * f2 + 0.008 * f);
}, { w: 1024, h: 256, fini: 'rubber', reglages: { fine: 0.02, tint: 0.02 }, champs: champs3(0.1), ech: 8 });
const rvbG = rvb(37, 38, 40), rvbP = rvb(128, 122, 112);
const eauM = (nom, o) => new THREE.MeshPhysicalMaterial({ name: nom, color: 0xffffff, vertexColors: true, metalness: 0, roughness: 0.12, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide });

const G = (...o) => { const g = new THREE.Group(); g.add(...o.flat()); return g; };
const pres = (v, c, l) => borne(1 - Math.abs(v - c) / l);

// ------------------------------------------------------------------ pièces

const EO = rvb(146, 116, 72), EB = rvb(94, 82, 66), EJ = rvb(172, 134, 82), EG = rvb(146, 144, 142), EN = rvb(44, 46, 54), EM2 = rvb(96, 100, 112);
/** 1. Raccord du boyau : filet mâle, six-pans à épaulement rond, embout à gradins. */
function raccord() {
  const pas = 25.4 / 11.5, y0 = ET.y0 + 7;
  // Filet hélicoïdal : le rayon suit (y / pas − angle), crêtes émoussées comme sur la photo.
  const pf = []; pf.push([16.4, y0], [16.4, CE.y0 - 5]); for (let y = CE.y0 - 5; y <= SP.y0 + 0.01; y += pas / 8) pf.push([16.6, y]);
  const filet = tour([[EM.passage, y0], ...pf, [16, SP.y0], [EM.passage, SP.y0]], acier('filet', (p) => borne(1.15 - 2.6 * Math.abs((((p.y / pas - p.a / TAU) % 1) + 1) % 1 - 0.5)) * 0.9, (p) => 0.4 * borne(2.6 * Math.abs((((p.y / pas - p.a / TAU) % 1) + 1) % 1 - 0.5) - 0.7), 0.4, [96, 94, 90]), {
    seg: 72, pli: 1.1, rayon: (a, r, y) => (r < 16.5 ? r : r - 1.25 * doux(0.15, 0.85, Math.abs((((y / pas - a / TAU) % 1) + 1) % 1 * 2 - 1))),
  });
  const six = hexa(SP.s, SP.y0, SP.y1, EM.passage, acier('six', () => 0, (p) => (pres(p.y, SP.y0, 1.5) + pres(p.y, SP.y1, 1.5)) * 0.55 + (p.r > 17 ? pres(((p.a + 0.3) % (TAU / 6)) / (TAU / 6), 0, 0.03) + pres(((p.a + 0.3) % (TAU / 6)) / (TAU / 6), 1, 0.03) : 0) * 0.7), { phase: 0.3, ch: 2 });
  const epaule = tour(conges([[17.6, SP.y1 - 0.3], [17.6, SP.epaule, 1], [EM.passage, SP.epaule]]), acier('epaule', (p) => pres(p.y, SP.y1, 1.6) * 0.8, () => 0.1, 0.5));
  // Embout à gradins larges (photo) : portée du bas, gradin, gorge creuse, second gradin en cône, puis bande lisse noircie.
  const e = EM.y0, ext = conges([[15.2, e], [15.2, e + 5.4], [14.7, e + 6, 0.3], [15.7, e + 6.7, 0.35], [15.6, e + 7.5, 0.4], [14, e + 10, 1.6], [13.8, e + 12.4, 0.7], [15.7, e + 13, 0.4], [15.7, e + 14, 0.5], [15, e + 18.6, 3], [15.3, e + 20], [15.3, e + 23]]);
  const embout = tour([...ext, ...conges([[15.3, e + 23.5], [15.3, EM.y1, 2], [EM.passage, EM.y1, 0.8], [EM.passage, y0]])], cuire('buse-embout', (p, [g, m, v]) => {
    const y = p.y - e, dehors = p.r > 12 ? 1 : 0, f = grain(p.i, p.j), f2 = grain(p.j * 2 + 9, p.i * 2 + 66), lg = rayure(p.j / 9 + 20, p.i * 2 + 40);
    const noir = dehors * doux(14.6, 19.6, y + (m - 0.5) * 2.2 + 0.35 * f) * (0.9 + 0.1 * f), cercle = dehors * rayure(p.i / 40 + 8, p.j * 2 + 13); // noirci au feu : bande régulière, bord fondu, rayée en cercles
    const cr = dehors * borne((pres(y, 7.1, 0.8) + pres(y, 13.5, 0.9)) * (0.8 + 0.6 * f)); // gradins frottés, gris
    const og = dehors * borne((pres(y, 9.4, 2.2) + pres(y, 16, 3) + pres(y, 2.5, 3.5)) * (0.75 + 0.3 * f + (m - 0.5) * 0.6));
    let c = fondre(EO, EB, borne(doux(0.32, 0.7, g) + 0.3 * f2)); c = fondre(c, EJ, og * 0.6);
    const li = dehors * borne(pres(y, 6, 0.6) + pres(y, 12.3, 0.8) * 0.8 + pres(y, 0, 0.9)) * (0.6 + 0.5 * f); c = fondre(c, NOIR, borne(li) * 0.8);
    c = fondre(c, EB, 0.4 * doux(0.4, 0.8, m * 0.8 + 0.2 * cercle + 0.05 * lg) * dehors);
    c = fondre(c, EG, cr * 0.75); c = fondre(c, fondre(EN, EM2, borne(0.18 + 0.25 * f2 + (m - 0.5) * 0.8)), noir * 0.96); c = fondre(c, EM2, noir * 0.5 * doux(0.3, 0.8, cercle));
    return texel(c, 0.58 - 0.14 * noir - 0.2 * cr + 0.12 * og + 0.07 * f, mel(0.55, 0.85, Math.max(noir, cr)) * (1 - 0.6 * og), 0.02 * og * f + 0.008 * f2 + 0.01 * f);
  }, { w: 1024, h: 512, champs: champs3(0.14), ech: 8, reglages: { stretch: 1, fine: 0.006, tint: 0.02 } }), { seg: 128 });
  const g = G(filet, six, epaule, embout);
  g.userData.hasInterior = true;
  return g;
}

/** 2. Contre-écrou : large six-pans plat, chanfrein tourné dessous et dessus. */
function contreEcrou() {
  return hexa(CE.s, CE.y0, CE.y1, 16.7, acier('contre-ecrou', (p) => pres(p.r, 17.7, 3.5) * (p.y > CE.y1 - 0.5 ? 0.9 : 0.2),
    (p) => (pres(p.y, CE.y0 + 1.2, 1.4) + pres(p.y, CE.y1 - 0.4, 1)) * 0.6 + (p.r > 21 ? pres((p.a % (TAU / 6)) / (TAU / 6), 0, 0.025) + pres((p.a % (TAU / 6)) / (TAU / 6), 1, 0.025) : 0) * 0.7, 0.1, [106, 108, 116], 1024, 256), { cb: 2.6, ch: 1.2 });
}

const JA = rvb(86, 70, 59), JB = rvb(62, 54, 50), JC = rvb(160, 120, 78);
/** 3. Écrou tournant : deux bandes rayées, gorge lisse entre elles ; joint et bague d'appui rouillés. */
function tournant() {
  const { y0, y1, r, bandes: [b0, b1] } = ET, N = 104;
  // Moletage droit (photo) : traits étroits taillés dans la matière, serrés, usés par places ; la bande lisse affleure.
  const trait = (a) => doux(0.66, 1, Math.abs((((a / TAU) * N) % 1) * 2 - 1)), use = (a, y) => 0.45 + 0.55 * doux(0.3, 0.6, fbm(Math.sin(a) * r, y * 0.6, Math.cos(a) * r, 0.11, 2));
  const bande = ([a, b], nom) => tour(conges([[r - 1, a - 0.5], [r - 0.1, a, 0.5], [r, a + 1], [r, b - 1], [r - 0.1, b, 0.5], [r - 1, b + 0.5]], 2),
    laiton(nom, (p) => trait(p.a) * 0.7 + pres(p.y, a - 0.4, 0.8) * 0.6 + pres(p.y, b + 0.4, 0.8) * 0.6, (p) => (1 - trait(p.a)) * 0.25,
      { bruni: 0.6, w: 1024, h: 128, k: 0.4 }), { seg: N * 6, pli: 0.6, rayon: (a, q, y) => (q < r - 0.4 ? q : q - 0.36 * trait(a) * use(a, y)) });
  const milieu = tour(conges([[r - 1, b0[1] + 0.4], [r - 0.45, b0[1] + 0.8, 0.3], [r - 0.15, (b0[1] + b1[0]) / 2, 9], [r - 0.45, b1[0] - 0.8, 0.3], [r - 1, b1[0] - 0.4]]),
    laiton('milieu', (p) => pres(p.y, b0[1] + 0.5, 0.8) * 0.8 + pres(p.y, b1[0] - 0.5, 0.8) * 0.8, () => 0.2, { bruni: 0.6, h: 96 }));
  const dedans = tour(conges([[16.8, y0], [r - 2, y0, 0.6], [r - 1, b0[0] - 0.5]]).concat([]), laiton('dessous', () => 0.35, undefined, { w: 512, h: 64 }));
  const dessus = tour([[r - 1, b1[1] + 0.5], [r - 1.8, y1 + 0.3], [16.8, y1 + 0.3], [16.8, y0]], laiton('dessus', (p) => pres(p.r, 25.2, 1.2) * 0.8, undefined, { w: 512, h: 96 }));
  // Filet écrasé, terreux et effiloché, puis bague d'appui d'acier brune, plate (photo).
  const sale = (nom, fil) => cuire(`buse-${nom}`, (p, [g, m]) => {
    const f = grain(p.i, p.j), f2 = grain(p.j * 2 + 3, p.i * 2 + 21), l = rayure(p.i / 10 + 9, p.j * 3 + 130);
    return texel(fondre(fondre(JA, JB, borne(0.25 + 0.5 * g + 0.2 * f + (fil ? 0.5 * l : 0))), JC, borne((fil ? 0.45 : 0.12) * doux(0.35, 0.75, m) + (fil ? 0.35 * l : 0.05 * f2))), 0.74 + 0.08 * f, 0.3, 0.02 * f + (fil ? 0.07 * l : 0.012 * f2));
  }, { w: 1024, h: 128, champs: champs3(0.16), ech: 8, reglages: { stretch: 1, fine: 0.006 } });
  const ondes = (a, q, y, k) => (q > 20 ? q + (fbm(Math.sin(a) * 25 + y * 9, y * 3, Math.cos(a) * 25, 0.25, 2) - 0.5) * k : q);
  const joint = tour(conges([[17, y1 + 0.2], [26, y1 + 0.2], [25.7, y1 + 0.9, 0.3], [25.2, y1 + 1.15, 0.2], [25.5, y1 + 1.7, 0.3], [24.8, y1 + 2.05, 0.2], [25.1, y1 + 2.7, 0.3], [24.6, y1 + 3.3], [17, y1 + 3.3]], 3), sale('joint', true), { seg: 200, pli: 1.4, rayon: (a, q, y) => ondes(a, q, y * 0.02, 0.8) });
  const bague = tour(conges([[17, y1 + 3.2], [25, y1 + 3.2, 0.5], [25.1, CE.y0 - 0.9, 0.7], [23.6, CE.y0 + 0.05], [17, CE.y0 + 0.05]]), sale('bague', false), { seg: 144, rayon: (a, q, y) => ondes(a, q, 0, 0.35) });
  const g = G(bande(b0, 'bande-t0'), bande(b1, 'bande-t1'), milieu, dedans, dessus, joint, bague);
  g.userData.hasInterior = true;
  return g;
}

/** 4. Corps : col visible, noyau dans le manchon, pointeau au centre tenu par trois bras (intérieur supposé). */
function corps() {
  const P = CO.passage, col = tour(conges([
    [P, 26], [12.4, 26, 0.6], [12.4, 60], [16.4, 62, 0.6], [16.4, 74], [CO.r, 76, 0.6], [CO.r, ET.y0 + 6], [P, ET.y0 + 6], [P, 26]]),
  laiton('corps', (p) => doux(94, 78, p.y) * 0.5 * (p.r > 15 ? 1 : 0.3) + pres(p.y, ET.y0, 2) * 0.5, () => 0.1, { bruni: 0.7, w: 512 }), { seg: 72 });
  const ptx = tour(conges([[0, 5], [3.6, 5, 1], [6.2, 8.5, 1.2], [6.2, 10.5, 1.5], [3, 16, 3], [3, 34, 1], [1.6, 36, 0.8], [0, 36]]), laiton('pointeau', () => 0.1, () => 0.3, { w: 256, h: 128 }), { seg: 48 });
  const bras = [0, 1, 2].map((i) => { const m = new THREE.Mesh(new THREE.BoxGeometry((P - 2) * MM, 6 * MM, 1.8 * MM), unie('buse-bras', 0xa8874e, { metal: 0.9, rug: 0.45 })); const a = (i * TAU) / 3 + 0.5; m.position.set(Math.cos(a) * 6.2 * MM, 30 * MM, -Math.sin(a) * 6.2 * MM); m.rotation.y = a; return m; });
  const torique = new THREE.Mesh(new THREE.TorusGeometry(12.3 * MM, 0.95 * MM, 10, 60), unie('buse-torique', 0x1d1d1e, { rug: 0.7, fini: 'rubber' }));
  torique.rotation.x = Math.PI / 2; torique.position.y = 56 * MM;
  const g = G(col, ptx, bras, torique);
  g.userData.hasInterior = true;
  return g;
}

/** 5. Manchon réglable : collet évasé sur le pare-chocs, deux bandes de prise à stries, lèvre mince en haut. */
function manchon() {
  const { r, y1, collet: rc, bandes, rBande, nez } = MA, N = 60;
  // Taches sombres de la photo : angle, hauteur, demi-largeurs.
  const taches = [[-0.5, 78, 2.2, 2.4], [-0.16, 70, 2.8, 1.4], [-0.62, 14.5, 1.9, 1.3]];
  const tache = (p) => taches.reduce((s, [a, y, l, h]) => {
    let d = p.a - a; d -= TAU * Math.round(d / TAU);
    if (Math.abs(p.y - y) > h * 3 || Math.abs(d * r) > l * 3) return s;
    return Math.max(s, doux(1.7, 0.6, Math.hypot((d * r) / l, (p.y - y) / h) + 0.5 * grain(p.i, p.j) + 0.25 * grain(p.j * 2, p.i * 2 + 50)));
  }, 0);
  // Lèvre du haut (photo) : devant, elle est mangée de 3 mm ; marche franche à droite, déchirure en biais à gauche.
  const mange = (a) => { let d = a; d -= TAU * Math.round(d / TAU); return 3 * doux(1.42, 1.34, d) * doux(-1.25, -0.8, d + 0.06 * Math.sin(d * 37)) + 0.35 * (fbm(Math.sin(a) * r, 5, Math.cos(a) * r, 0.2, 2) - 0.5); };
  const coupe = (a, q, y) => (y > y1 - 5 && q > 16 ? [q, y - mange(a) * doux(y1 - 5, y1 - 1.6, y)] : [q, y]);
  const ext = tour(conges([
    [nez, 3], [rc - 3, 3], [rc - 0.3, 7.6, 0.6], [rc, 9.2, 0.5], [rc - 0.7, 9.9, 0.4], [rc - 2.6, 11.4, 1.2], [r + 0.7, 17.5, 5], [r, 25, 3], [r, bandes[0][0]], [r, bandes[0][1]], [r, bandes[1][0]], [r, bandes[1][1]],
    [r, 72], [r, y1 - 5], [r, y1 - 1.6], [r, y1 - 0.4, 0.4], [r - 0.7, y1, 0.4], [r - 1.5, y1 - 0.4, 0.4], [r - 1.7, y1 - 5], [r - 1.8, y1 - 12], [17.2, y1 - 16], [13.4, y1 - 22], [13.4, 24], [nez + 1.6, 10, 2], [nez, 6, 1], [nez, 3]]),
  laiton('manchon', (p) => (p.r < r - 1.2 && p.y > 20 ? 0.45 : borne(tache(p) * 0.85 + bandes.reduce((s, [a, b]) => s + pres(p.y, a - 0.5, 1.3) * 0.7 + pres(p.y, b + 0.5, 1.2) * 0.6, 0) + pres(p.r, rc - 1, 1.2) * (p.y < 10.5 ? 0.5 : 0))),
    (p) => pres(p.y, y1 - 0.8, 1.6) * 0.8 + pres(p.y, 9.6, 0.7) * 0.6, { bruni: 0.72, w: 1024, h: 896, depot: (p) => (p.r > r - 0.5 ? doux(24, 11, p.y) * 0.35 + bandes.reduce((s, [, b]) => s + pres(p.y, b + 1.4, 2), 0) * 0.2 : 0) }), { seg: 160, deplace: coupe });
  const fente = (a) => doux(0.62, 1, Math.abs(((a / TAU) * N) % 1 * 2 - 1));
  const stries = bandes.map(([a, b], i) => tour(conges([[r - 0.3, a], [rBande - 0.1, a + 0.1, 0.3], [rBande, a + 0.9], [rBande, b - 0.9], [rBande - 0.1, b - 0.1, 0.3], [r - 0.3, b]], 2),
    laiton(`strie-${i}`, (p) => fente(p.a) * 0.85 + pres(p.y, a, 1) * 0.5, (p) => (1 - fente(p.a)) * 0.2, { bruni: 0.75, w: 1024, h: 128, k: 0.5 }),
    { seg: N * 6, pli: 0.6, rayon: (t, q) => (q < r ? q : q - 0.7 * fente(t)) }));
  const g = G(ext, stries);
  g.userData.hasInterior = true;
  return g;
}

/** 6. Pare-chocs : gros bourrelet de caoutchouc au nez du manchon. */
function pareChocs() {
  const { r, h } = PC;
  return tour(conges([[nezPC, 0.6], [14, 0, 0.8], [r - 7, 0, 7], [r, h * 0.48, 8], [r - 4, h, 5], [MA.collet + 0.5, h - 2.2, 1.6], [MA.collet + 0.1, 9], [MA.collet - 3, 2.85], [nezPC, 2.85], [nezPC, 0.6]], 9), gomme('pare-chocs', (p) => (p.y > 7 ? doux(MA.collet + 2.2, MA.collet + 0.4, p.r) * 0.7 : 0)), { seg: 112 });
}
const nezPC = 9.4;

// ------------------------------------------------------------------ buse et jet (même interface que l'ancien modèle)

/** Buse montée : { groupe, reglage(k) }, k de 0 (jet concentré) à 1 (diffus) : manchon et pare-chocs tournent et avancent. */
export function buse(S, { parts = null } = {}) {
  const fixes = [raccord(), contreEcrou(), tournant(), corps()], mobile = G(manchon(), pareChocs()), groupe = G(...fixes, mobile);
  const reglage = (k) => { mobile.rotation.y = (-REG.tour * Math.PI / 180) * k; mobile.position.y = -REG.recul * MM * k; };
  reglage(0);
  if (parts) parts({ fixes, mobile });
  return { groupe, reglage };
}

/**
 * Jet sortant vers −Y depuis y = 0 : { groupe, reglage(k) }. k = 0 : filet clair, à peine ridé, qui se défait en
 * gouttes au loin ; k = 1 : nappe conique de 70° rayée de filets, qui se déchire en gouttes. `gouttes`, `echelle` : comme avant.
 */
export function jet(S, { gouttes = 220, echelle = 1 } = {}) {
  const groupe = new THREE.Group();
  groupe.name = 'Jet de la buse';
  const NA = 60, NL = 22, rnd = alea(5), stries = Array.from({ length: NA }, () => rnd());
  const nappe = (nom, o) => {
    const g = new THREE.CylinderGeometry(1, 1, 1, NA, NL, true);
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 4), 4));
    const m = new THREE.Mesh(g, eauM(nom, o)); m.frustumCulled = false; groupe.add(m); return m;
  };
  const filet = nappe('buse-jet-filet', 0.85), cone = nappe('buse-jet-cone', 0.75);
  const gM = eauM('buse-jet-gouttes', 0.8); gM.vertexColors = false; gM.color.set(0xa9cfe2);
  const pluie = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), gM, gouttes);
  pluie.frustumCulled = false; groupe.add(pluie);
  groupe.children.forEach((m) => { m.userData.noEdges = true; m.renderOrder = 2; });
  const graines = Array.from({ length: gouttes }, () => [rnd(), rnd(), rnd(), rnd()]);
  const mat = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), d = new THREE.Vector3(), sc = new THREE.Vector3(), Y = new THREE.Vector3(0, -1, 0);
  /** f(t, j) → [rayon, distance, opacité, blancheur] d'un point de la nappe (t : 0 au nez, 1 au bout). */
  const plier = (m, f) => {
    const p = m.geometry.attributes.position, c = m.geometry.attributes.color;
    for (let i = 0; i <= NL; i++) for (let j = 0; j <= NA; j++) {
      const [r, l, o, b] = f(i / NL, j % NA), a = (j / NA) * TAU, n = i * (NA + 1) + j;
      p.setXYZ(n, Math.sin(a) * r * echelle, -l * echelle, Math.cos(a) * r * echelle);
      c.setXYZW(n, mel(0.22, 0.8, b), mel(0.5, 0.9, b), mel(0.68, 0.96, b), o);
    }
    p.needsUpdate = c.needsUpdate = true; m.geometry.computeVertexNormals();
  };
  const reglage = (k) => {
    const s = k * k * (3 - 2 * k), ang = Math.max(0.004, s) * JET.demi * Math.PI / 180, tg = Math.tan(ang), L = mel(JET.long, JET.cone, Math.pow(s, 0.6));
    filet.visible = s < 0.75;
    if (filet.visible) plier(filet, (t, j) => {
      const l = t * L, onde = 1 + (0.05 + 0.3 * t) * (bruit(j * 0.35 * (1 - Math.abs(j / NA - 0.5)), l * 95, 3) - 0.5);
      return [JET.r * MM * (1 + 0.5 * t) * onde + l * tg * 0.5, l, (1 - s * 1.33) * (1 - doux(0.55, 1, t) * 0.9), 0.25 + 0.65 * t];
    });
    cone.visible = s > 0.02;
    if (cone.visible) plier(cone, (t, j) => {
      const l = t * L * (0.9 + 0.2 * stries[j]);
      return [JET.r * MM * 1.3 + l * tg, l, doux(0, 0.25, s) * (0.3 + 0.7 * stries[j] * stries[(j * 7) % NA]) * (1 - doux(0.35, 1, t) * 0.95), 0.2 + 0.7 * t];
    });
    const n = Math.round(gouttes * mel(0.22, 1, s));
    for (let i = 0; i < n; i++) {
      const [u, w, t, z] = graines[i], a = t * TAU, av = (u + k * 2.5) % 1; // les gouttes avancent pendant le réglage
      const dist = mel(0.45 + 0.6 * av, 0.12 + 1.05 * av, s) * L, th = mel(0.012 * w, ang * (0.72 + 0.34 * w), s);
      d.set(Math.sin(th) * Math.sin(a), -Math.cos(th), Math.sin(th) * Math.cos(a));
      v.copy(d).multiplyScalar(dist * echelle);
      const e = (0.6 + 1.3 * z * z) * MM * echelle * mel(1, 0.95, s) * Math.sin(Math.PI * borne(av, 0.12, 0.9));
      mat.compose(v, q.setFromUnitVectors(Y, d), sc.set(e, e * (2.6 - z), e));
      pluie.setMatrixAt(i, mat);
    }
    pluie.count = n; pluie.instanceMatrix.needsUpdate = true;
  };
  // Tampons remplis une première fois à pleine ouverture, puis bornes justes (cadrage) au jet concentré.
  reglage(1); reglage(0);
  [filet, cone].forEach((m) => { m.geometry.computeBoundingBox(); m.geometry.computeBoundingSphere(); });
  pluie.computeBoundingBox(); pluie.computeBoundingSphere();
  return { groupe, reglage };
}

// ------------------------------------------------------------------ assemblages

/** P01 : la buse debout sur son pare-chocs, comme sur la photo. */
export function P01(api) {
  const ex = (y) => [0, y, 0], lab = (y, r) => ({ labelAt: [0, y * MM, r * MM] });
  api.part('1', raccord(), ex(0.14), lab(178, EM.r));
  api.part('2', contreEcrou(), ex(0.09), lab(138.5, CE.s / 2));
  api.part('3', tournant(), ex(0.045), lab(114, ET.r));
  api.part('4', corps(), ex(0.0), lab(96, CO.r));
  api.part('5', manchon(), ex(-0.085), lab(68, MA.r));
  api.part('6', pareChocs(), ex(-0.12), lab(6, PC.r));
  return { view: { dir: [0.25, 0.45, 1], section: { axis: 'z', pos: 0.5 } } };
}

/** Étapes de P02. */
export const ETAPES = [
  { label: 'Concentré', title: 'Manchon vissé : jet concentré', text: 'Le manchon est vissé à fond sur le corps : son nez serre le pointeau, l\'eau sort en un filet droit et lisse qui porte loin. C\'est le réglage pour décoller la boue à distance.' },
  { title: 'Tourner le manchon : le jet s\'ouvre', text: 'On tourne le manchon d\'un demi-tour (180°) : il se dévisse de 2,5 mm sur le corps, son nez s\'écarte du pointeau et l\'eau sort en cône. Jet diffus : il mouille large, de près, sans éclabousser.' },
  { title: 'Revisser : de nouveau concentré', text: 'On revisse le manchon : le cône se referme et le filet revient. Entre les deux, tous les réglages intermédiaires.' },
];

/** P02 : la buse au bout de son boyau, à l'horizontale ; on tourne le manchon, le jet passe de concentré à diffus. */
export function P02(api) {
  const { S } = api, b = buse(S), j = jet(S), tout = G(b.groupe, j.groupe);
  // Boyau de 1 po : bout franc gonflé par les cannelures, puis il retombe.
  const y0 = EM.y0 + 1.5, bout = tour(conges([[14.6, y0], [19, y0, 1], [19.4, y0 + 6], [19, y0 + 11], [19.4, y0 + 15], [19, y0 + 30], [19, y0 + 40]], 4), gomme('boyau-bout'), { seg: 64 });
  const pts = [[0, y0 + 38, 0], [0, y0 + 75, 0], [-6, y0 + 135, 0], [-38, y0 + 205, 0], [-96, y0 + 255, 0], [-160, y0 + 280, 0]].map((p) => new THREE.Vector3(...p).multiplyScalar(MM));
  const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), boyau = new THREE.Mesh(new THREE.TubeGeometry(c, 64, 19 * MM, 40), unie('buse-boyau', 0x2b2b2d, { rug: 0.7, fini: 'rubber' }));
  boyau.userData.noEdges = true;
  // Bout coupé : tranche et âme du boyau.
  const tranche = tour(conges([[12.7, -30], [12.7, 0, 0.6], [19, 0, 0.8], [19, -1.5]]).reverse(), gomme('boyau-tranche'), { seg: 48 });
  tranche.position.copy(c.getPointAt(1)); tranche.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), c.getTangentAt(1));
  tout.add(bout, boyau, tranche);
  tout.rotation.z = Math.PI / 2; // le jet vers +X, le boyau tombe vers −Y
  tout.position.set(-0.1, 0.25, 0);
  api.part('1', tout, [0, 0, 0]);
  const k = [0, 0], maj = () => { const v = borne(k[0] - k[1]); b.reglage(v); j.reglage(v); };
  [1, 2].forEach((step, i) => { const g = new THREE.Group(); g.userData.stepAnim = { step, delay: 200, dur: 2600, update: (u) => { k[i] = u; maj(); } }; api.add(g); });
  maj();
  const cam = { pos: [0.16, 0.4, 0.66], tgt: [0.08, 0.24, 0] };
  return { view: { dir: [0.15, 0.3, 1], steps: ETAPES.map((s) => ({ ...s, cam })), stepsAuto: true, stepsPlay: true } };
}

export default { P01, P02 };
export const refonte = { date: '2026-12-22', sources: 'photo de la buse fournie par le client (page P01) et cotes de la fiche relevées sur cette photo' };
