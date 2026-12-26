// Chaudières de 5 gallons (savon de lin, dégraisseur, chaudière coupée et sa guenille ; huile sur bac de rétention),
// refaites à neuf d'après la photo du client (P01). Relevé des cotes : RELEVE.md.
// Repère : y = 0 au sol, x vers la droite de la photo, z vers l'observateur. Cotes en mm, maillages en mètres.
import * as THREE from 'three';
import { MM, tour, conges, peau, maille, moule, toile, grains, eraflures, nettoyer, texte, imprime, lisse, hasard, bruit } from '../_racks/plastique.js';
import { nappe, coulures, raclures, frottements, faisceaux, gouttes, trace } from '../_racks/plastique-crasse.js';
import { creaseNormals } from '../../viewer/shapes.js';
import { bac, caillebotis, affiche, dessusCaillebotis, HORS_TOUT, CAILLEBOTIS } from '../bac-retention-100l/index.js';

const IN = 25.4;
export const SEAU = { haut: 14.5 * IN, dHaut: 11.91 * IN, dBas: 10.33 * IN, paroi: 2.3, talon: 6 }; // seau de 5 gal US usuel (supposé)
export const COLLIERS = [266, 308];          // dessous des deux colliers, proportion de la photo
export const COUVERCLE = { d: 12.3 * IN, jupe: 32, dessus: 6 };
export const ANSE = { y: 290, demi: 163, fleche: 210 }; // la poignée descend à environ 140 mm du sol (photo)
export const COUPE = 115;                    // chaudière coupée : hauteur relevée sur la photo
export const SAVON = 35;
export const ETIQUETTE = { large: 190, haut: 125, y: 136 }; // juste sous la nervure basse (photo)
const R = (y) => SEAU.dBas / 2 + ((SEAU.dHaut - SEAU.dBas) / 2) * (y / SEAU.haut);
const DESSUS = SEAU.haut + COUVERCLE.dessus - 4;
const DEMI = (COUVERCLE.d + 32) / 2;     // les anses ne touchent pas le seau voisin

// ------------------------------------------------------------------ matières

const V = (y) => y / 400;             // hauteur du seau dans la texture
const OCRE = [150, 104, 48], CRASSE = [122, 98, 64], BEIGE = [198, 178, 140], GRAISSE = '84,72,56';
const SOUS_JUPE = SEAU.haut - COUVERCLE.jupe;
// Orientations de la photo : savon, pivot de droite un peu vers l'arrière et anse devant ; dégraisseur, pivot tourné vers l'observateur, à
// gauche, et anse rabattue à droite, en travers de l'étiquette. TOUR : angle de chaque seau ; VERS : direction de son étiquette.
const TOUR = { savon: 0.52, degraisseur: 1.32 }, VERS = { savon: 0.2, degraisseur: 0.59 };
/** Place, dans la texture d'un seau, d'une direction de la photo (radians, 0 vers l'observateur, + à droite). */
const place = (nom, a) => (TOUR[nom] - 0.315 - a) / (2 * Math.PI);
/**
 * Paroi d'un seau qui a servi (photo) : polyéthylène blanc, à peine chaud. Voile beige fondu, plus dense au pied et sous les
 * nervures ; crasse brune prise dans des raclures couchées, en nuages ; éraflures fines par faisceaux ; quelques gouttes sèches.
 * Aucun bord découpé. fort : 0 à 1 ; dessous : couleur de ce qui a coulé sous le couvercle, et sa force.
 */
const paroi = (nom, graine, fort, rvb, dessous) => toile(`seau-${nom}`, 2048, 1024, (g, L, H) => {
  const h = hasard(graine), Y = (y) => H * (1 - V(y)), mm = L / 915;
  const sous = (v, y, d) => { const t = V(y) - v; return t < 0 ? 0 : Math.exp(-t / V(d)); }, pied = (v, d) => Math.exp(-v / V(d)), ventre = (v) => 1 - lisse(V(236), V(262), v);
  g.fillStyle = '#f1f2ef'; g.fillRect(0, 0, L, H);
  // Voile beige sans bord : il s'épaissit vers le pied, sous chaque nervure et sous la jupe du couvercle.
  nappe(g, L, H, BEIGE, (u, v, n) => fort * (0.74 * pied(v, 58) + 0.32 * Math.max(sous(v, COLLIERS[0], 16), sous(v, COLLIERS[1], 9), sous(v, SOUS_JUPE, 11)) + 0.035) * (0.3 + 1.3 * n), { graine, p: 8, q: 4, o: 4 });
  nappe(g, L, H, [182, 166, 136], (u, v, n) => 0.26 * fort * lisse(0.45, 0.95, n) * (0.3 + 0.7 * pied(v, 130)), { graine: graine + 1, p: 13, q: 9, o: 5, l: 768, h: 384 });
  // Frottements salis, chacun dans son sens : grands et pâles d'abord, puis petits et bruns, plus serrés vers le fond.
  // Ils se groupent là où le seau a porté (gros), au lieu d'être semés partout.
  const gros = bruit(graine + 40, 6, 4, 2), bas = (u, v) => (v > V(256) ? 0.03 : (0.13 + 0.87 * pied(v, 92)) * (0.12 + lisse(0.38, 0.7, gros(u, v))));
  frottements(g, L, H, [172, 150, 112], Math.round(150 * fort ** 1.4), 130, { graine: graine + 11, zone: bas, force: 0.5, jeu: 0.75, plat: 0.46 });
  frottements(g, L, H, [134, 108, 70], Math.round(240 * fort ** 1.4), 64, { graine: graine + 15, zone: bas, force: 0.6, jeu: 0.9 });
  frottements(g, L, H, [96, 74, 46], Math.round(280 * fort ** 1.4), 28, { graine: graine + 17, zone: bas, force: 0.66, jeu: 1.1, plat: 0.3, grain: 1.8 });
  frottements(g, L, H, [160, 140, 106], Math.round(40 * fort), 70, { graine: graine + 19, zone: (u, v) => 1 - ventre(v), force: 0.34, jeu: 0.12, plat: 0.2 });
  // Poussière prise dans l'angle : trait fin sur et sous chaque nervure, inégal le long du tour.
  nappe(g, L, H, CRASSE, (u, v, n) => fort * lisse(0.3, 0.8, n) * COLLIERS.reduce((t, y) => Math.max(t, 0.62 * Math.exp(-(((v - V(y + 4.4)) / 0.0042) ** 2)), 0.5 * sous(v, y - 0.5, 1.6)), 0), { graine: graine + 2, p: 26, q: 3, l: 1536, h: 768 });
  // Ce qui a débordé sous le couvercle : bande ocre et brune au col, visible sous la jupe, puis quelques filets.
  nappe(g, L, H, rvb, (u, v, n) => dessous(u) * lisse(0.3, 0.62, n) * lisse(V(SOUS_JUPE - 26 * n), V(SOUS_JUPE - 2), v), { graine: graine + 3, p: 16, q: 9, o: 5, l: 1536, h: 768, bas: V(SOUS_JUPE - 28) });
  nappe(g, L, H, [72, 50, 28], (u, v, n) => 0.85 * dessous(u) * lisse(0.5, 0.74, n) * lisse(V(SOUS_JUPE - 15 * n), V(SOUS_JUPE), v), { graine: graine + 4, p: 34, q: 14, o: 4, l: 1536, h: 768, bas: V(SOUS_JUPE - 17) });
  coulures(g, L, H, rvb, V(SOUS_JUPE), { graine: graine + 8, long: 0.1, force: 0.36 * fort, seuil: 0.58 });
  coulures(g, L, H, [160, 136, 98], V(COLLIERS[0]), { graine: graine + 9, long: 0.42, force: 0.2 * fort, seuil: 0.6, paquets: 5 });
  // Autour des pattes, prises grasses des doigts ; sous la poignée rabattue (u = 0), frottement du plastique contre la paroi.
  for (const u of [0.25, 0.75]) for (let i = 0; i < 8; i++) { const s = h() < 0.5 ? -1 : 1; trace(g, L * u + s * (22 + 20 * h()) * mm, Y(ANSE.y - 16 + 26 * h()), (4 + 7 * h()) * mm, (3 + 8 * h()) * mm, 0, GRAISSE, 0.13 * fort * (0.4 + 0.6 * h())); }
  for (const o of [0, L]) { const r = hasard(graine + 3); for (let i = 0; i < 10; i++) trace(g, o + (r() - 0.5) * 120 * mm, Y(132 - 34 * r()), (8 + 18 * r()) * mm, (2 + 3 * r()) * mm, (r() - 0.5) * 0.5, GRAISSE, 0.2 * fort * (0.4 + 0.6 * r())); }
  // Éraflures : faisceaux fins, bruns quand la saleté y est entrée, gris clair quand ils sont récents.
  faisceaux(g, L, H, Math.round(46 * fort + 5), 150, '112,90,60', { graine: graine + 5, zone: bas, force: 0.5, e: 1.5 });
  faisceaux(g, L, H, Math.round(30 * fort + 5), 210, '146,140,130', { graine: graine + 6, zone: bas, force: 0.42, e: 1.2 });
  gouttes(g, L, H, Math.round(110 * fort), 8, '118,92,56', { graine: graine + 7, zone: (u, v) => (v > V(250) ? 0.05 : 0.12 + 0.88 * pied(v, 70)), force: 0.36 });
  if (PROPRES[nom]) for (const t of [0, L]) { g.save(); g.translate(t, 0); PROPRES[nom](g, { X: (a) => place(nom, a) * L, Y, mm }); g.restore(); } // de part et d'autre du raccord
}, { repete: true });
/** Marques propres à chaque seau, relevées sur la photo : angle depuis l'observateur, hauteur (mm). */
const PROPRES = {
  savon(g, { X, Y, mm }) {
    // Colle brunie le long du bord droit de l'étiquette, et ce qui a coulé de son coin.
    const h = hasard(77), x = X(0.55);
    for (let i = 0; i < 26; i++) trace(g, x + (h() - 0.7) * 5 * mm, Y(134 + 96 * h() ** 1.4), (1.2 + 2.4 * h()) * mm, (5 + 12 * h()) * mm, (h() - 0.5) * 0.2, h() < 0.6 ? '150,112,58' : '112,78,40', 0.5 * (0.3 + 0.7 * h()));
    for (let i = 0; i < 12; i++) trace(g, x + (h() - 0.5) * 16 * mm, Y(128 - 34 * h()), (1.5 + 3 * h()) * mm, (4 + 9 * h()) * mm, (h() - 0.5) * 0.7, '124,92,52', 0.5 * (0.3 + 0.7 * h()));
    // Longue griffe sale et son ébarbure.
    g.strokeStyle = 'rgba(108,84,54,.5)'; g.lineWidth = 1.1 * mm; g.lineCap = 'round'; g.beginPath(); g.moveTo(X(0.16), Y(64)); g.quadraticCurveTo(X(0.3), Y(57), X(0.44), Y(60)); g.stroke();
    trace(g, X(0.36), Y(58), 9 * mm, 1.8 * mm, 0.1, '96,70,42', 0.55);
  },
  degraisseur(g, { X, Y, mm }) {
    // Deux marques brunes isolées, au bas, et la crasse frottée par la poignée, à droite.
    for (const [a, y, l, e, r, c, f] of [[-0.14, 74, 11, 3, -0.08, '116,92,60', 0.75], [-0.1, 75, 6, 1.6, -0.1, '88,66,38', 0.7], [0.26, 32, 4.4, 9, 0.35, '146,100,48', 0.8], [0.265, 33, 2.4, 5.5, 0.35, '112,72,34', 0.7]]) trace(g, X(a), Y(y), l * mm, e * mm, r, c, f);
    const h = hasard(5); for (let i = 0; i < 26; i++) trace(g, X(1.06 + 0.24 * (h() - 0.5)), Y(66 + 60 * (h() - 0.4)), (3 + 8 * h()) * mm, (3 + 7 * h()) * mm, h() * 3, h() < 0.5 ? '110,90,58' : '136,114,76', 0.3 * (0.4 + 0.6 * h()));
  },
};
/** Couvercle : bande du haut = jupe (u autour) ; carré du bas = dessus à plat. */
const dessusSale = (nom, graine, fort) => toile(`couvercle-${nom}`, nom.startsWith('huile') ? 1024 : 2048, nom.startsWith('huile') ? 1312 : 2624, (g, L, H) => {
  const h = hasard(graine), C = H - L / 2, q = L * (COUVERCLE.d / 2 / 320); // centre et rayon du dessus (320 mm sur L)
  g.fillStyle = '#f4f3f0'; g.fillRect(0, 0, L, H);
  const rayon = (u, v) => Math.hypot(u - 0.5, (v * H) / L - 0.5) * 320, creuxDe = (r) => Math.exp(-(((r - 137) / 5) ** 2)) + 0.45 * Math.exp(-(((r - 104) / 3.5) ** 2)) + 0.4 * Math.exp(-(((r - 45) / 3) ** 2));
  // Dessus : poussière et traces de seau posé dans la gorge du bord et contre les anneaux ; ailleurs, voile mince et raclures.
  nappe(g, L, H, BEIGE, (u, v, n) => { if (v > 0.78) return 0; const r = rayon(u, v); return fort * (0.5 * creuxDe(r) * (0.4 + n) + 0.3 * lisse(0.35, 0.85, n)); }, { graine, p: 7, q: 9, o: 5, l: 512, h: 656, haut: 0.78 });
  nappe(g, L, H, [142, 106, 72], (u, v, n) => { if (v > 0.78) return 0; return (0.1 + 0.62 * fort) * creuxDe(rayon(u, v)) * lisse(0.36, 0.78, n); }, { graine: graine + 1, p: 15, q: 19, o: 5, l: 1024, h: 1312, haut: 0.78 });
  const plat = (u, v) => (v > 0.74 || rayon(u, v) > 150 ? 0 : 0.35 + 0.65 * lisse(50, 140, rayon(u, v)));
  frottements(g, L, H, [172, 142, 108], Math.round(46 * fort + 4), L * 0.09, { graine: graine + 21, zone: plat, force: 0.42, jeu: 1.5, plat: 0.4, grain: L / 700 });
  frottements(g, L, H, [128, 92, 62], Math.round(70 * fort + 4), L * 0.045, { graine: graine + 25, zone: plat, force: 0.46, jeu: 1.5, grain: L / 800 });
  for (let i = 0; i < 9 * fort; i++) { const a = h() * 7, r = q * (0.4 + 0.5 * h()); trace(g, L / 2 + r * Math.cos(a), C + r * Math.sin(a), L * (0.012 + 0.02 * h()), L * (0.005 + 0.007 * h()), a + 0.4 * h(), GRAISSE, 0.22 * (0.4 + 0.6 * h())); }
  faisceaux(g, L, H, Math.round(34 * fort + 4), 0.13 * L, '120,98,70', { graine: graine + 5, force: 0.42, e: 1.6 * L / 1024, zone: (u, v) => (v < 0.74 ? 1 : 0) });
  // Jupe : poussière au bord du bas et dans la gorge du bourrelet, doigts, raclures couchées.
  nappe(g, L, H, [150, 122, 80], (u, v, n) => (v < 0.79 ? 0 : fort * (0.6 * lisse(0.3, 0.75, n) * lisse(0.85, 0.804, v) + 0.55 * lisse(0.32, 0.78, n) * Math.exp(-(((v - 0.867) / 0.007) ** 2)) + 0.12 * lisse(0.35, 0.85, n))), { graine: graine + 2, p: 34, q: 60, o: 4, l: 1024, h: 1312, bas: 0.79 });
  frottements(g, L, H, [146, 120, 84], Math.round(44 * fort), L * 0.035, { graine: graine + 27, zone: (u, v) => (v < 0.81 || v > 0.985 ? 0 : 1), force: 0.4, jeu: 0.2, plat: 0.24, grain: L / 800 });
  for (let i = 0; i < 12 * fort; i++) trace(g, h() * L, H * (0.03 + 0.14 * h()), L * (0.006 + 0.01 * h()), H * (0.003 + 0.004 * h()), 0, GRAISSE, 0.24 * (0.3 + 0.7 * h()));
  const X = (u) => u * L, Yj = (t) => H * (1 - 0.805 - 0.19 * t), mm = L / (Math.PI * COUVERCLE.d); // t : 0 au bord du bas, 1 en haut de la jupe
  if (nom === 'savon') for (const f of FENTES) { // crasse entrée dans l'entaille : elle déborde sur les deux lèvres
    const r = hasard(Math.round(900 + 50 * f.a)), u = 1 - f.a / (2 * Math.PI);
    for (let i = 0; i < 20; i++) { const t = r() * f.haut / 36; trace(g, X(u) + (r() - 0.5) * (2 + f.large) * mm, Yj(t), (0.8 + 2.4 * r()) * mm, (1 + 4 * r()) * mm * 1.6, 0, r() < 0.6 ? '124,86,48' : '86,58,32', 0.55 * (0.3 + 0.7 * r())); }
  }
  if (nom === 'degraisseur') { // fissure en crochet, à droite (photo)
    g.lineJoin = g.lineCap = 'round'; g.strokeStyle = 'rgba(96,74,50,.78)'; g.lineWidth = 0.8 * mm; g.beginPath();
    for (const [x, t] of [[-7, 0.2], [-7.4, 0.4], [-6, 0.6], [-1, 0.7], [2, 0.6], [6, 0.48]]) g.lineTo(X(0.925) + x * mm, Yj(t)); g.stroke();
    trace(g, X(0.925) - 6 * mm, Yj(0.4), 3 * mm, 7 * mm, 0, '120,92,60', 0.35);
  }
}, { repete: true });
/** Bas de seau scié (photo) : le même plastique blanc, sali de brun en surface : filets debout, mouchetures fines et fondues ; dedans presque propre. */
const brunie = () => toile('seau-coupee', 2048, 1024, (g, L, H) => {
  const dehors = (v) => 1 - lisse(0.415, 0.432, v), pied = (v) => 1 - lisse(0.08, 0.2, v), taille = (v) => 1 - 0.7 * lisse(0.385, 0.425, v);
  g.fillStyle = '#f2f0ea'; g.fillRect(0, 0, L, H);
  nappe(g, L, H, [208, 190, 154], (u, v, n) => dehors(v) * taille(v) * (0.3 + 0.46 * lisse(0.25, 0.8, n) + 0.2 * pied(v)), { graine: 701, p: 9, q: 5, o: 4, l: 768, h: 384 });
  nappe(g, L, H, [246, 243, 235], (u, v, n) => 0.55 * dehors(v) * lisse(0.5, 0.86, n), { graine: 706, p: 64, q: 5, o: 3, l: 1024, h: 512 }); // filets clairs, debout
  // Crasse prise dans la peau du plastique : filets debout, puis petites marques serrées par endroits (photo), toutes fondues.
  raclures(g, L, H, [160, 130, 86], (u, v) => 0.85 * dehors(v) * taille(v), { graine: 703, p: 150, q: 26, nuage: [14, 7], force: 0.34, onde: 0.012, l: 1536, h: 768 });
  raclures(g, L, H, [120, 90, 52], (u, v) => 0.62 * dehors(v) * taille(v), { graine: 709, p: 300, q: 84, nuage: [22, 13], force: 0.42, onde: 0.008, l: 1536, h: 768 });
  const au = (u, v) => dehors(v) * taille(v);
  frottements(g, L, H, [146, 116, 72], 230, 34, { graine: 717, zone: au, force: 0.42, jeu: 1.5, plat: 0.5, grain: 2.2 });
  frottements(g, L, H, [98, 72, 42], 210, 17, { graine: 719, zone: au, force: 0.5, jeu: 1.5, plat: 0.5, grain: 1.7 });
  gouttes(g, L, H, 60, 9, '116,84,46', { graine: 711, zone: (u, v) => dehors(v) * (v > 0.09 ? 1 : 0), force: 0.5, coule: 0.15 });
  faisceaux(g, L, H, 40, 170, '104,80,48', { graine: 705, zone: (u, v) => (v < 0.4 ? 1 : 0.1), force: 0.46, e: 1.6 });
  faisceaux(g, L, H, 26, 150, '244,241,234', { graine: 713, zone: (u, v) => (v < 0.4 ? 1 : 0.05), force: 0.5, e: 1.4 });
  raclures(g, L, H, [176, 154, 114], (u, v) => 0.4 * (1 - dehors(v)), { graine: 715, p: 30, q: 60, force: 0.4 });
}, { repete: true });
/**
 * Paroi mince un peu translucide : la lumière qui la traverse la réchauffe et adoucit ses ombres (lueur propre, teintée par la même
 * image que la surface, donc par sa saleté), et le bord vu de biais s'éclaire (velours très léger).
 */
const pehd = (nom, map, plus = {}) => moule(`chaudiere-pehd-${nom}`, { ...plus, color: 0xffffff, map, emissive: 0x565349, emissiveMap: map, emissiveIntensity: 1, sheen: 0.25, sheenRoughness: 0.6, sheenColor: new THREE.Color(0xfff4e2), roughness: 0.44 }, { tint: 0.015 });
// Sous la jupe : forte bande ocre au col du savon, surtout sous la partie arrachée de la jupe (photo) ; à peine un trait pour les autres.
const COL_SAVON = (u) => { const d = u - place('savon', 0.72); return 0.5 + 0.5 * Math.exp(-(((d - Math.round(d)) / 0.1) ** 2)); };
const PAROIS = { savon: [101, 1, OCRE, COL_SAVON], degraisseur: [118, 0.72, CRASSE, () => 0.3], 'huile-a': [410, 0.4, [140, 106, 46], () => 0.2], 'huile-b': [433, 0.32, [140, 106, 46], () => 0.16] };
const blanc = (nom) => pehd(nom, paroi(nom, ...PAROIS[nom]));
const COUVERCLES = { savon: [811, 1], degraisseur: [822, 0.45], 'huile-a': [833, 0.5], 'huile-b': [844, 0.4] };
const blancCouvercle = (nom) => pehd(`couvercle-${nom}`, dessusSale(nom, ...COUVERCLES[nom]));
/** Anse : même plastique, jauni et sali (photo) ; u autour de la bande, v d'un pivot à l'autre. Doigts gras à la poignée, crasse dans ses stries. */
const jaunie = () => toile('chaudiere-anse', 256, 2048, (g, L, H) => {
  const main = (v) => 1 - lisse(0.1, 0.17, Math.abs(v - 0.5)), bout = (v) => lisse(0.4, 0.49, Math.abs(v - 0.5));
  g.fillStyle = '#f0ece2'; g.fillRect(0, 0, L, H);
  nappe(g, L, H, [212, 196, 164], (u, v, n) => 0.2 + 0.42 * lisse(0.3, 0.85, n) + 0.12 * main(v), { graine: 901, p: 2, q: 22, o: 4, l: 64, h: 512 });
  raclures(g, L, H, [140, 112, 74], (u, v) => 0.42 + 0.35 * main(v) + 0.3 * bout(v), { graine: 903, p: 16, q: 40, nuage: [2, 26], force: 0.5, onde: 0.01, l: 128, h: 1024 });
  raclures(g, L, H, [96, 74, 48], (u, v) => 0.2 + 0.4 * main(v) + 0.45 * bout(v), { graine: 905, p: 20, q: 120, nuage: [3, 40], force: 0.42, onde: 0.01, l: 128, h: 1024 });
  faisceaux(g, L, H, 34, 130, '116,92,62', { graine: 907, force: 0.42, e: 1.6, sens: () => Math.PI / 2 });
  faisceaux(g, L, H, 24, 110, '250,247,240', { graine: 909, force: 0.5, e: 1.6, sens: () => Math.PI / 2 });
}, { repete: true });
const plastiqueAnse = () => pehd('anse', jaunie());

/** Papier collé sur une paroi translucide : il en reçoit la même lueur. */
const eclaire = (nom, map, { lueur, ...p }) => imprime(nom, map, { ...p, ...(map ? { emissive: lueur, emissiveMap: map } : {}) });

/** Étiquettes redessinées sans marque ; la photo ne se lit pas en entier. */
const dessins = {
  // Papier crème, lettres à empattements (photo : « …D SOAP », « … Lin »).
  savon(g, L, H) {
    g.fillStyle = '#f8f4e8'; g.fillRect(0, 0, L, H);
    g.strokeStyle = '#4a3a22'; g.lineWidth = H * 0.008; g.strokeRect(H * 0.05, H * 0.05, L - H * 0.1, H * 0.9);
    const serif = { police: 'Georgia, "Times New Roman", serif', couleur: '#2b2116' };
    texte(g, 'SAVON DE LIN', L / 2, H * 0.36, H * 0.25, L * 0.84, { ...serif, graisse: 700 });
    texte(g, 'LINSEED SOAP', L / 2, H * 0.6, H * 0.14, L * 0.8, { ...serif, graisse: 400 });
    g.fillStyle = '#7a5a1c'; g.fillRect(L * 0.2, H * 0.72, L * 0.6, H * 0.012);
    texte(g, '5 gallons US · 18,9 L', L / 2, H * 0.82, H * 0.085, L * 0.8, { ...serif, graisse: 400 });
  },
  // Papier vert pâle, bandeau orange qui retombe à droite, colonnes de petits textes, fruit orange et sa feuille (photo). Le nom du
  // produit est au-dessus de l'anse, qui barre l'étiquette en diagonale.
  degraisseur(g, L, H) {
    g.fillStyle = '#dbe6c4'; g.fillRect(0, 0, L, H);
    g.fillStyle = '#e2661c'; g.beginPath(); g.moveTo(0, 0); g.lineTo(L, 0); g.lineTo(L, H * 0.24); g.quadraticCurveTo(L * 0.93, H * 0.1, L * 0.7, H * 0.085); g.lineTo(0, H * 0.085); g.fill();
    texte(g, 'DÉGRAISSEUR', L * 0.585, H * 0.235, H * 0.17, L * 0.68, { couleur: '#1f3a1c' });
    texte(g, '5 gallons US · 18,9 L', L * 0.66, H * 0.385, H * 0.075, L * 0.5, { graisse: 600, couleur: '#2c3f26' });
    // Petits textes illisibles sur la photo : simples lignes, par pavés.
    const h = hasard(19); g.fillStyle = 'rgba(62,84,52,.42)';
    for (const [x, y, l, n] of [[0.035, 0.42, 0.2, 5], [0.035, 0.62, 0.3, 9], [0.37, 0.5, 0.22, 12]]) for (let i = 0; i < n; i++) g.fillRect(L * x, H * (y + 0.036 * i), L * l * (i === n - 1 ? 0.55 : 0.86 + 0.14 * h()), H * 0.013);
    g.fillStyle = '#1c1c1a'; for (let i = 0, x = 0.905; x < 0.965; i++) { const w = 0.002 + 0.004 * h(); g.fillRect(L * x, H * 0.62, L * w, H * 0.26); x += w + 0.002 + 0.004 * h(); }
    const x = L * 0.755, y = H * 0.665, r = H * 0.135, d = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.05);
    d.addColorStop(0, '#ffb05a'); d.addColorStop(0.6, '#ee6a1e'); d.addColorStop(1, '#c84c12');
    g.fillStyle = d; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.fillStyle = '#3c7a2c'; g.beginPath(); g.ellipse(x + r * 0.2, y - r * 1.16, r * 0.55, r * 0.2, -0.45, 0, 7); g.fill(); g.beginPath(); g.ellipse(x - r * 0.62, y - r * 1.02, r * 0.42, r * 0.17, 0.5, 0, 7); g.fill();
  },
  huile(g, L, H) {
    g.fillStyle = '#f6f4ec'; g.fillRect(0, 0, L, H);
    g.fillStyle = '#b8860b'; g.fillRect(0, 0, L, H * 0.16); g.fillRect(0, H * 0.92, L, H * 0.08);
    texte(g, 'HUILE', L / 2, H * 0.36, H * 0.27, L * 0.9); texte(g, 'HYDRAULIQUE', L / 2, H * 0.6, H * 0.19, L * 0.88);
    texte(g, '5 gallons US · 18,9 L', L / 2, H * 0.79, H * 0.085, L * 0.8, { graisse: 600 });
  },
};
const papier = (cle, usee) => eclaire(`etiquette-${cle}`, toile(`etiquette-${cle}`, 1520, 1000, (g, L, H) => {
  dessins[cle](g, L, H);
  if (!usee) { nappe(g, L, H, [150, 126, 90], (u, v, n) => 0.2 * lisse(0.55, 0.8, n), { graine: 71, p: 5, q: 3 }); return; }
  g.globalCompositeOperation = 'multiply';
  nappe(g, L, H, [212, 190, 148], (u, v, n) => 0.26 * lisse(0.35, 0.9, n), { graine: cle.length * 91, p: 5, q: 3 });
  nappe(g, L, H, [168, 134, 88], (u, v, n) => 0.2 * lisse(0.5, 0.95, n + 0.25 * Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5)) ** 2), { graine: cle.length * 53, p: 14, q: 9 });
  g.globalCompositeOperation = 'source-over';
  eraflures(g, L, H, 34, 170, '240,236,222', { jeu: 0.6, graine: cle.length, e: 2 });
  grains(g, L, H, 160, 7, '104,78,50', () => 0.7, cle.length + 9);
}), { roughness: 0.62, clearcoat: 0.12, clearcoatRoughness: 0.5, lueur: 0x45433d });

// ------------------------------------------------------------------ pièces

/** Étiquette collée : suit le cône ; coins un peu arrachés sur les seaux qui ont servi. */
function etiquette(cle, usee) {
  const E = ETIQUETTE, n = 40, m = 24, pos = [], uv = [], idx = [], ym = E.y + E.haut / 2, br = bruit(cle.length * 17, 9, 9, 3);
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
    let u = i / n, v = j / m;
    if (usee) { // bord déchiqueté, rentré de 0 à 6 mm
      const e = (a, b) => 0.03 * lisse(0.55, 0.8, br(a, b)) + 0.05 * lisse(0.72, 0.85, br(b + 0.3, a));
      const eu = Math.abs(u - 0.5) * 2, ev = Math.abs(v - 0.5) * 2;
      u = 0.5 + (u - 0.5) * (1 - e(v, u > 0.5 ? 0.2 : 0.7) * eu ** 8); v = 0.5 + (v - 0.5) * (1 - e(u, v > 0.5 ? 0.3 : 0.9) * ev ** 8);
    }
    const y = E.y + v * E.haut, a = (u - 0.5) * E.large / R(ym), r = R(y) + 0.35;
    pos.push(r * Math.sin(a) * MM, y * MM, r * Math.cos(a) * MM); uv.push(u, v);
    if (i && j) { const b = j * (n + 1) + i; idx.push(b - n - 2, b - n - 1, b, b - n - 2, b, b - 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return maille(g, papier(cle, usee));
}

/** Profil extérieur puis intérieur d'un seau coupé à la hauteur h ; colliers et bord si entier. */
function profil(h, entier, n = 4) {
  const t = SEAU.paroi, T = SEAU.talon, p = [[0, T], [R(0) - 11, T, 2], [R(0) - 9, 0, 1.5], [R(0) - 3, 0, 2.5], [R(6), 6, 3]];
  if (entier) {
    for (const [i, y] of COLLIERS.entries()) { const s = i ? 9 : 11; p.push([R(y), y, 2], [R(y) + s, y - 0.6, 1.1], [R(y) + s, y + 2.2, 1.1], [R(y) + 0.4, y + 3.4, 2.5]); }
    p.push([R(h - 34), h - 34, 1], [R(h) + 3, h - 30, 2], [R(h) + 3, h, 2], [R(h) - t, h, 1]);
  } else p.push([R(h), h, 0.5], [R(h) - t, h, 0.5]);
  p.push([R(T + t) - t, T + t, 5], [0, T + t]);
  return conges(p, n);
}

/** Repères 1, 2 et 11 : seau entier, renfort et bossage des pivots, étiquette. */
function seau(cle, { usee = true, peau: robe = cle, phase = 0, angle = 0, leger = false } = {}) {
  const P = profil(SEAU.haut, true, leger ? 3 : 4), M = blanc(robe);
  const h = P.map(([r, y]) => [r, y, Math.min(0.999, y / 400 + (r < 1 ? 0.03 : 0))]);
  const interieur = P.findIndex(([r, y], i) => i > 30 && y >= SEAU.haut - 0.01 && r < R(SEAU.haut)); // passage au dedans
  const g = new THREE.Group();
  g.add(maille(tour(h, {
    seg: leger ? 96 : 128, pli: 0.7, u0: phase,
    ton: (p, a, j) => {
      if (j >= interieur && interieur > 0) return 0.72;
      let k = 1; // creux sous les colliers et sous le couvercle
      for (const y of [...COLLIERS, SEAU.haut - COUVERCLE.jupe]) k -= 0.15 * Math.exp(-(((p[1] - y + 3) / 7) ** 2)) * (Math.hypot(p[0], p[2]) < R(p[1]) + 4 ? 1 : 0);
      return k * (0.9 + 0.1 * lisse(0, 20, p[1]));
    },
  }), M));
  // Pattes des pivots (photo) : bossage carré moulé avec la paroi, d'une nervure à l'autre, à fleur de la plus saillante ; flancs raccordés
  // par un congé, arêtes cassées. Même matière et même saleté que la paroi : l'image s'y prolonge.
  const y0 = COLLIERS[0] - 0.9, y1 = COLLIERS[1] + 1.4, ym = (y0 + y1) / 2, hh = (y1 - y0) / 2, pans = leger ? 24 : 36;
  for (const s of [-1, 1]) {
    const x0 = R(ym), lignes = [[-4, 4.6], [0.4, 4.2], [1.2, 2.4], [2.6, 1], [5, 0.3], [8.8, 0], [10.2, -0.4], [11, -1.3], [11.3, -2.6], [11.3, -9], [11.3, -17]].map(([d, w]) => ({
      v: 0.72, pts: Array.from({ length: pans }, (_, i) => { const a = (i / pans) * 2 * Math.PI, c = Math.cos(a), q = Math.sin(a), l = (Math.abs(c) ** 9 + Math.abs(q) ** 9) ** (-1 / 9), y = ym + l * q * (hh + Math.min(w, 0)), z = l * c * (18.5 + w); return [d + (d < 3 ? Math.sqrt(R(y) ** 2 - z * z) : x0), y, z]; }),
    }));
    const geo = peau(lignes, { pli: 0.7 }), p = geo.attributes.position, uv = geo.attributes.uv;
    if (s < 0) geo.rotateY(Math.PI);
    for (let i = 0; i < p.count; i++) uv.setXY(i, phase + 1 - Math.atan2(p.getX(i), p.getZ(i)) / (2 * Math.PI), p.getY(i) / MM / 400);
    g.add(maille(geo, M));
  }
  const e = etiquette(cle, usee); e.rotation.y = angle; g.add(e); // l'étiquette peut être ailleurs qu'entre les pivots
  g.userData.hasInterior = true;
  return g;
}

/**
 * Entailles de couteau à travers la jupe du couvercle du savon (photo) : une fente étroite devant, une déchirure à droite dont la languette
 * s'écarte. a : direction (rad) ; haut : sommet au-dessus du bord (mm) ; large : ouverture au bord ; penche : dérive du trait ; evase :
 * écart de chaque lèvre vers le dehors [gauche, droite].
 */
const FENTES = [{ a: 0.36, haut: 17, large: 2.6, penche: 0.6, evase: [0.4, 1] }, { a: 1.2, haut: 31, large: 6.5, penche: 4.5, evase: [1.2, 7.5] }];
/** Matière arrachée au bas de la jupe, à gauche de la déchirure (mm). */
const ARRACHE = (() => { const b = bruit(47, 40, 3, 3); return (a) => { const u = a / (2 * Math.PI) + 1, d = 1.2 - a; return d < 0 || d > 0.72 ? 0 : 8.5 * lisse(0.72, 0.5, d) * lisse(0, 0.05, d) * (0.45 + 0.9 * b(u, 0.3)); }; })();

/**
 * Pièce de révolution fendue : même peau que tour(), mais le profil s'ouvre aux fentes sous leur sommet ; les deux lèvres sont fermées
 * par une tranche à l'épaisseur de la jupe. P : profil du dedans vers le dehors, y0 : bord du bas.
 */
function tourFendu(P, y0, fentes, { seg, ton, u0, coupe }) {
  const F = [...fentes].sort((a, b) => a.a - b.a), pos = [], uv = [], col = [], idx = [], bas = P.reduce((m, p, j) => (p[1] < P[m][1] ? j : m), 0), rj = Math.max(...P.map((p) => p[0]));
  const dehors = (y) => { for (let j = bas; j < P.length - 1; j++) if (P[j + 1][1] >= y) { const [r0, a] = P[j], [r1, b] = P[j + 1]; return b > a ? r0 + ((r1 - r0) * (y - a)) / (b - a) : r1; } return rj; };
  const jupe = (r, y) => r > rj - 5.5 && y < y0 + 32;
  const lame = (f, r, y) => { const t = jupe(r, y) ? Math.max(0, (y0 + f.haut - y) / f.haut) : 0; return { t, m: f.penche * t, o: f.large * t ** 0.85 }; };
  F.forEach((A, k) => {
    const B = F[(k + 1) % F.length], fin = B.a + (k === F.length - 1 ? 2 * Math.PI : 0), n = Math.max(3, Math.round((seg * (fin - A.a)) / (2 * Math.PI))), M = n + 1, base = pos.length / 3;
    P.forEach(([r, y, v], j) => {
      const g = lame(A, r, y), d = lame(B, r, y), a0 = A.a + (g.m + g.o / 2) / rj, a1 = fin + (d.m - d.o / 2) / rj;
      for (let i = 0; i <= n; i++) {
        const a = a0 + ((a1 - a0) * i) / n; let R = r, Y = y;
        if (jupe(r, y)) {
          const c = y0 + coupe(a > 2 * Math.PI ? a - 2 * Math.PI : a);
          if (y < c) { Y = c; R = j < bas ? r : Math.min(r, dehors(c)); }
          R += A.evase[1] * g.t ** 1.5 * Math.exp(-(((a - a0) * rj / 17) ** 2)) + B.evase[0] * d.t ** 1.5 * Math.exp(-(((a1 - a) * rj / 17) ** 2));
        }
        const p = [R * Math.sin(a), Y, R * Math.cos(a)], c = ton(p); pos.push(...p.map((x) => x * MM)); uv.push(u0 - a / (2 * Math.PI) + 1, v); col.push(c, c, c);
        if (i && j) { const q = base + j * M + i; idx.push(q - M - 1, q - M, q - 1, q - M, q, q - 1); }
      }
    });
    // Tranches : le profil de la jupe, dedans et dehors, joint de haut en bas à chaque lèvre.
    for (const [i, f, s] of [[0, A, 1], [n, B, -1]]) {
      const I = [], O = []; for (let j = 0; j <= bas; j++) if (P[j][0] > rj - 5.5 && P[j][1] <= y0 + f.haut + 1.2) I.push(j); for (let j = P.length - 1; j >= bas; j--) if (P[j][0] > rj - 5.5 && P[j][1] <= y0 + f.haut + 1.2) O.push(j);
      const pt = (j) => { const q = (base + j * M + i) * 3; pos.push(pos[q], pos[q + 1], pos[q + 2]); uv.push(u0 - A.a / (2 * Math.PI) + 1, 0.806); col.push(0.86, 0.82, 0.74); return pos.length / 3 - 1; };
      if (!I.length || !O.length) continue;
      let x = 0, z = 0, p = pt(I[0]), q = pt(O[0]);
      while (x < I.length - 1 || z < O.length - 1) {
        const dedans = z >= O.length - 1 || (x < I.length - 1 && P[I[x + 1]][1] >= P[O[z + 1]][1]), m = dedans ? pt(I[++x]) : pt(O[++z]);
        if (s > 0) idx.push(p, m, q); else idx.push(p, q, m);
        if (dedans) p = m; else q = m;
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  return nettoyer(creaseNormals(g, 0.7));
}

/** Repère 3 : couvercle à jupe lisse et bourrelet du bas (photo), gorge, dessus en creux avec anneaux de renfort ; celui du savon est entaillé. */
function couvercle(robe, { cran = 0, leger = false, fentes = null } = {}) {
  const C = COUVERCLE, q = C.d / 2, h = SEAU.haut, y0 = h - C.jupe, y1 = h + C.dessus, yc = y1 - 4;
  const dedans = fentes ? [29, 25, 21, 17, 13, 9, 5].map((d) => [q - 3, y0 + d]) : [], flanc = fentes ? [21, 25, 29, 32].map((d) => [q - 0.3 + 0.012 * (d - 17), y0 + d]) : [];
  const P = conges([
    [0, yc - 2.6], [122, yc - 2.6, 1], [130, h + 0.4, 1], [q - 3, h + 0.4, 1], ...dedans, [q - 3, y0 + 1], [q - 2.4, y0, 0.8], [q + 0.9, y0, 2.4], [q + 1.3, y0 + 6, 3], [q - 0.6, y0 + 11, 1.6], [q - 0.9, y0 + 13, 1.6], [q - 0.3, y0 + 17, 3], ...flanc,
    [q, y1 - 0.4, 3.2], [q - 14, y1, 2], [q - 18, yc, 2], [112, yc, 0.6], [111, yc + 1.3, 0.6], [107, yc + 1.3, 0.6], [106, yc, 0.6], [52, yc, 0.6], [51, yc + 1, 0.6], [48, yc + 1, 0.6], [47, yc, 0.6], [0, yc],
  ], leger ? 2 : 3).map(([r, y]) => [r, y, 0.805 + 0.19 * Math.max(0, y - y0) / (y1 - y0)]);
  const M = blancCouvercle(robe), u0 = cran / 16;
  const ton = (p) => { const r = Math.hypot(p[0], p[2]); if (p[1] < h + 0.5 && r < q - 2.6) return 0.6; return 1 - 0.16 * Math.exp(-(((r - (q - 19)) / 4) ** 2)) * (p[1] < y1 - 1 ? 1 : 0) - 0.2 * (r > q - 3 ? Math.exp(-(((p[1] - y0 - 12.5) / 2.2) ** 2)) : 0); };
  const geo = fentes ? tourFendu(P, y0, fentes, { seg: 192, ton, u0, coupe: ARRACHE }) : tour(P, { seg: leger ? 96 : 180, pli: 0.7, u0, ton });
  // Dessus : coordonnées à plat (320 mm sur la largeur de la texture), tournées d'un cran à l'autre.
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv, ca = Math.cos(cran * 1.7), sa = Math.sin(cran * 1.7), K = 1 / 0.32;
  for (let i = 0; i < p.count; i += 3) {
    let r = 0; for (let k = i; k < i + 3; k++) r = Math.max(r, Math.hypot(p.getX(k), p.getZ(k)));
    if (p.getY(i) > (yc - 1) * MM && r < (q - 1.5) * MM && n.getY(i) > 0.1) for (let k = i; k < i + 3; k++) uv.setXY(k, 0.5 + (p.getX(k) * ca - p.getZ(k) * sa) * K, (0.5 + (p.getX(k) * sa + p.getZ(k) * ca) * K) * 1024 / 1312);
  }
  return maille(geo, M);
}

/** Repère 4 : anse rabattue vers l'avant : lanière plate moulée, large de 21 mm à l'œillet, qui s'amincit ; poignée striée (photo). */
function anse(leger = false) {
  const A = ANSE, m = leger ? 72 : 132, demiAngle = Math.PI / 2;
  // Inclinaison : la poignée s'appuie sur la paroi.
  let inc = 0.8;
  for (let k = 0; k < 12; k++) inc = Math.asin(Math.min(1, (R(A.y - A.fleche * Math.cos(inc)) + 8.5) / A.fleche));
  const X1 = 160.8; // plat de l'anse au ras des nervures
  const point = (t) => { // demi-ovale : t de −1 à 1
    const a = t * demiAngle, e = 0.8, x = Math.sign(a) * Math.abs(Math.sin(a)) ** e * X1, f = Math.abs(Math.cos(a)) ** 0.86 * A.fleche;
    return new THREE.Vector3(x, A.y - f * Math.cos(inc), f * Math.sin(inc));
  };
  const lignes = [], bord = 0.988; // la lanière part du bord de l'œillet, pas de son trou
  for (let i = 0; i <= m; i++) {
    const t = bord * (-1 + (2 * i) / m), p = point(t), d = point(Math.min(1, t + 0.01)).sub(point(Math.max(-1, t - 0.01))).normalize();
    const plan = new THREE.Vector3(0, Math.sin(inc), Math.cos(inc)), epais = new THREE.Vector3().crossVectors(plan, d).normalize(), bout = Math.abs(t);
    // Demi-épaisseur (vers l'axe) et demi-largeur : lanière mince et large au pivot, plus étroite ensuite, poignée renflée sans marche.
    const prise = 1 - lisse(0.2, 0.33, bout), col = Math.exp(-(((bout - 0.27) / 0.022) ** 2)), strie = !leger && bout < 0.24 ? 0.5 * (0.5 + 0.5 * Math.cos(t * 78)) : 0;
    const w = 3 - 0.9 * lisse(0.62, 0.86, bout) + 3.2 * prise + 0.9 * col - strie, e = 5 + 1.2 * lisse(0.45, 0.75, bout) + 4.3 * lisse(0.72, 0.95, bout) - 2.4 * lisse(0.95, 0.988, bout) + 3 * prise + 1 * col - strie; // (le bout rentre sous l'œillet)
    const N = leger ? 12 : 16, creux = 0.55 * (1 - prise) * (1 - lisse(0.93, 0.985, bout)); // section à coins ronds, face extérieure un peu creusée
    lignes.push({ v: i / m, pts: Array.from({ length: N }, (_, k) => { const a = ((k + 0.5) / N) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), l = (Math.abs(c) ** 4.5 + Math.abs(s) ** 4.5) ** (-1 / 4.5), x = l * c * w, y = l * s * e; return p.clone().addScaledVector(epais, x + Math.sign(c) * -creux * Math.max(0, 1 - (y / (0.72 * e)) ** 4) * (Math.abs(c) > 0.3 ? 1 : 0)).addScaledVector(plan, y).toArray(); }) });
  }
  const g = new THREE.Group().add(maille(peau(lignes, { inverse: true, pli: 0.8 }), plastiqueAnse()));
  // Œillet passé sur le pion du bossage : anneau plat, jeu sombre, tête à peine bombée.
  for (const s of [-1, 1]) {
    const plat = 0.02, anneau = tour(conges([[5.6, 0.2], [11.2, 0.2, 0.8], [11.2, 4.4, 1.2], [5.6, 4.4, 0.5], [5.6, 0.2]], 3).map(([r, y]) => [r, y, plat]), { seg: leger ? 24 : 40, ton: (p) => (Math.hypot(p[0], p[2]) < 5.8 && p[1] < 4 ? 0.45 : 1) });
    const pion = tour(conges([[0, -4], [4.7, -4], [4.7, 4.6, 0.9], [2.4, 5.3, 2], [0, 5.4]], 3).map(([r, y]) => [r, y, plat * 1.5]), { seg: leger ? 20 : 32, ton: (p) => (p[1] < 3.6 ? 0.5 : 0.98) });
    for (const o of [anneau, pion]) {
      const q = o.attributes.position, uv = o.attributes.uv; for (let i = 0; i < q.count; i++) uv.setXY(i, 0.5 + q.getX(i) / 0.05, 0.03 + q.getZ(i) / 0.45); // image à plat : aucun rayon
      const b = maille(o, plastiqueAnse()); b.rotation.z = -s * Math.PI / 2; b.position.set(s * (X1 - 2.4) * MM, A.y * MM, 0); g.add(b);
    }
  }
  const c = point(0); g.userData.poignee = [0, c.y * MM, c.z * MM];
  return g;
}

/** Repère 5 : le bas d'un seau, scié à la main : coupe ondulée, bavures, plastique bruni. */
function coupee() {
  const P = profil(COUPE, false), br = bruit(77, 60, 2, 3), haut = COUPE - 0.6;
  const M = pehd('coupee', brunie());
  const geo = tour(P.map(([r, y], i) => [r, y, 0.08 + (y / COUPE) * 0.35 + (i > P.length - 8 ? 0.4 : 0)]), {
    seg: 160, pli: 0.7, u0: 0.2,
    dr: (a, k, r, y) => { const t = lisse(60, haut, y); return [t * (1.6 * Math.sin(2 * a + 0.5)), t * (3.4 * Math.sin(2 * a + 1) + 1.5 * Math.sin(5 * a + 2.2) + (y > haut - 1 ? 1.6 * (br(a / (2 * Math.PI) + 1, 0.5) - 0.5) : 0))]; },
    ton: (p, a, j) => (j > P.length / 2 + 4 ? 0.62 + 0.38 * lisse(35, COUPE, p[1]) : 0.88 + 0.16 * lisse(COUPE - 20, COUPE, p[1])),
  });
  const m = maille(geo, M); m.userData.hasInterior = true;
  return new THREE.Group().add(m);
}

const Y0 = SEAU.talon + SEAU.paroi;
/** Repère 6 : savon de lin, pâte ambrée dont la surface garde les traces de la guenille. */
function savon() {
  const n = 22, seg = 72, y1 = Y0 + SAVON, br = bruit(31, 7, 7, 3), lignes = [[[0, Y0 + 0.4]], [[R(Y0) - 7, Y0 + 0.4]]].map(([p]) => p);
  const prof = [...lignes, [R(y1 - 3) - SEAU.paroi - 0.4, y1 - 3]];
  for (let k = 0; k <= n; k++) { const r = (R(y1) - SEAU.paroi - 0.6) * (1 - k / n); prof.push([r, y1]); }
  const geo = tour(prof, { seg, pli: 1.2, dr: (a, k, r) => { if (k < 3) return [0, 0]; const x = 0.5 + r * Math.cos(a) / 300, z = 0.5 + r * Math.sin(a) / 300, bord = lisse(1, 0.86, r / 128); return [0, 7 * (br(x, z) - 0.5) * bord + 1.2 * Math.sin(r * 0.2 + 3 * a) * bord + 1.8 * lisse(0.93, 1, r / 128)]; } });
  return maille(geo, unique());
}
const unique = () => imprime('savon-de-lin', null, { color: 0x8a5a17, roughness: 0.26, clearcoat: 0.8, clearcoatRoughness: 0.16, sheen: 0.4, sheenColor: new THREE.Color(0xffc870) });

/** Repère 7 : guenille de coton jetée en boule : drap simulé (ressorts), tombé dans la chaudière coupée. */
let drap = null;
function guenille() {
  const n = 44;
  if (!drap) {
    const pas = 330 / n, N = n + 1, p = new Float32Array(N * N * 3), q = new Float32Array(N * N * 3), h = hasard(12), br = bruit(5, 5, 5, 3), bz = bruit(9, 6, 6, 3);
    const sol = Y0 + SAVON + 3, paroi = (y) => R(Math.min(y, COUPE)) - 7;
    // Départ : drap déjà serré en plis irréguliers, au-dessus du savon.
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const u = i / n, v = j / n, k = (j * N + i) * 3;
      p[k] = (u - 0.5) * 175 + 60 * (br(u, v) - 0.5) + h(); p[k + 1] = sol + 25 + 120 * br(u + 0.4, v) + 30 * Math.sin(u * 17 + 5 * bz(u, v)); p[k + 2] = (v - 0.5) * 165 + 70 * (bz(u, v) - 0.5) + h();
    }
    q.set(p);
    const lie = (a, b, l, f) => { const x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], d = Math.hypot(x, y, z) || 1, c = (0.5 * f * (d - l)) / d; p[a] += x * c; p[a + 1] += y * c; p[a + 2] += z * c; p[b] -= x * c; p[b + 1] -= y * c; p[b + 2] -= z * c; };
    for (let t = 0; t < 260; t++) {
      for (let k = 0; k < p.length; k += 3) { for (let a = 0; a < 3; a++) { const v = (p[k + a] - q[k + a]) * 0.93; q[k + a] = p[k + a]; p[k + a] += v; } p[k + 1] -= 0.16; }
      for (let s = 0; s < 5; s++) {
        for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
          const k = (j * N + i) * 3;
          if (i < n) lie(k, k + 3, pas, 1); if (j < n) lie(k, k + N * 3, pas, 1);
          if (i < n && j < n) { lie(k, k + N * 3 + 3, pas * 1.414, 0.5); lie(k + 3, k + N * 3, pas * 1.414, 0.5); }
          if (i < n - 1) lie(k, k + 6, pas * 2, 0.12); if (j < n - 1) lie(k, k + N * 6, pas * 2, 0.12);
        }
        for (let k = 0; k < p.length; k += 3) {
          const r = Math.hypot(p[k], p[k + 2]), m = paroi(p[k + 1]);
          if (r > m) { p[k] *= m / r; p[k + 2] *= m / r; }
          // Le tissu déjà tassé dessous porte celui du dessus : plancher bosselé.
          const f = sol + 26 * br(0.5 + p[k] / 260, 0.5 + p[k + 2] / 260) * lisse(110, 40, r);
          if (p[k + 1] < f) { p[k + 1] = f; q[k] = p[k]; q[k + 2] = p[k + 2]; }
        }
      }
    }
    drap = p;
  }
  const geo = new THREE.PlaneGeometry(1, 1, n, n), P = geo.attributes.position, uv = geo.attributes.uv;
  for (let k = 0; k < P.count; k++) { P.setXYZ(k, drap[3 * k] * MM, drap[3 * k + 1] * MM, drap[3 * k + 2] * MM); uv.setXY(k, (k % (n + 1)) / n, Math.floor(k / (n + 1)) / n); }
  geo.computeVertexNormals();
  return maille(geo, imprime('guenille-coton', toile('guenille', 1024, 1024, (g, L, H) => {
    g.fillStyle = '#7d1c16'; g.fillRect(0, 0, L, H);
    nappe(g, L, H, [60, 16, 14], (u, v, n) => 0.55 * lisse(0.42, 0.7, n), { graine: 88, p: 6, q: 6 });
    nappe(g, L, H, [196, 120, 84], (u, v, n) => 0.3 * lisse(0.55, 0.75, n), { graine: 89, p: 9, q: 9 });
    g.fillStyle = 'rgba(255,190,170,.09)'; for (let x = 0; x < L; x += 4) g.fillRect(x, 0, 1.6, H); g.fillStyle = 'rgba(30,0,0,.12)'; for (let y = 0; y < H; y += 4) g.fillRect(0, y, L, 1.6);
    g.strokeStyle = 'rgba(70,10,8,.8)'; g.lineWidth = 6; g.strokeRect(18, 18, L - 36, H - 36);
  }), { roughness: 0.95, side: THREE.DoubleSide, sheen: 0.25, sheenRoughness: 0.8, sheenColor: new THREE.Color(0xa04a3c) }));
}

// ------------------------------------------------------------------ assemblages

const pose = (o, x, y = 0, z = 0) => { o.position.set(x * MM, y * MM, z * MM); return o; };
export function P01(api) {
  const tourne = (o, a) => { o.rotation.y = a; return o; };
  // Orientations de la photo (TOUR, VERS). Rien ne se touche entre les deux seaux.
  const A = [TOUR.savon, TOUR.degraisseur], vers = [VERS.savon, VERS.degraisseur];
  api.part('1', tourne(pose(seau('savon', { angle: vers[0] - A[0] }), -DEMI), A[0]), [0, 0, 0], { labelAt: [-R(150) * MM, 0.15, 0] });
  api.part('2', tourne(pose(seau('degraisseur', { angle: vers[1] - A[1] }), DEMI), A[1]), [0, 0, 0], { labelAt: [R(90) * Math.sin(0.4) * MM, 0.09, R(90) * Math.cos(0.4) * MM] });
  for (const s of [-1, 1]) {
    api.part('3', pose(couvercle(s < 0 ? 'savon' : 'degraisseur', { cran: 1 + s, fentes: s < 0 ? FENTES : null }), s * DEMI), [0, 0.14, 0], { labelAt: [0, (DESSUS + 2) * MM, s < 0 ? 0 : (COUVERCLE.d / 2 - 12) * MM] });
    const a = anse(), p = a.userData.poignee;
    api.part('4', tourne(pose(a, s * DEMI), s < 0 ? A[0] : A[1]), [0, 0, 0.14], { labelAt: [0.12, p[1] + 0.05, p[2] * 0.75] });
  }
  api.part('5', pose(coupee(), DEMI + 3, DESSUS, -2), [0, 0.3, 0], { labelAt: [0, 0.06, R(60) * MM] });
  api.part('6', pose(savon(), DEMI + 3, DESSUS, -2), [0, 0.42, 0], { labelAt: [-0.07, (Y0 + SAVON) * MM, 0.06] });
  api.part('7', pose(guenille(), DEMI + 3, DESSUS, -2), [0, 0.56, 0], { labelAt: [0, (Y0 + SAVON + 40) * MM, 0] });
  return { view: { dir: [0.28, 0.42, 0.86], section: { axis: 'z', pos: 0.5 } } };
}

/** Demande du client : bac de rétention avec au plus 5 chaudières d'huile ; 3 au fond, 2 devant, en quinconce. */
export function places() {
  const pas = 326, dz = Math.sqrt(pas * pas - (pas / 2) ** 2) / 2;
  return [[-pas, -dz], [0, -dz], [pas, -dz], [-pas / 2, dz], [pas / 2, dz]];
}
export function P02(api) {
  const y0 = dessusCaillebotis();
  api.part('8', bac(), [0, 0, 0], { labelAt: [(-HORS_TOUT.L / 2 + 50) * MM, 0.06, (HORS_TOUT.P / 2 - 18) * MM] });
  api.part('9', caillebotis(), [0, 0.12, 0], { labelAt: [(-CAILLEBOTIS.L / 2 + 30) * MM, y0 * MM, 0.2] });
  api.part('10', affiche(), [0, 0, 0.1], { labelAt: [0.15, 0.122, HORS_TOUT.P / 2 * MM] });
  places().forEach(([x, z], i) => {
    // Étiquette vers l'observateur ; anse rabattue dans un creux entre les voisines (jeu contrôlé : 4 mm au moins).
    const vers = 0.36 + [0.06, -0.04, -0.12, 0.05, -0.09][i], tour = [215, 290, 145, 330, 30][i] * Math.PI / 180, robe = i % 2 ? 'huile-b' : 'huile-a';
    const s = pose(seau('huile', { usee: false, peau: robe, phase: i > 1 && i < 4 ? 0.5 : 0, angle: vers - tour, leger: true }), x, y0, z);
    s.rotation.y = tour;
    api.part('11', s, [0, 0.25, 0], { labelAt: [Math.sin(vers - tour) * R(150) * MM, 0.15, Math.cos(vers - tour) * R(150) * MM] });
    api.part('3', pose(couvercle(robe, { cran: i * 3, leger: true }), x, y0, z), [0, 0.4, 0], { labelAt: [0, DESSUS * MM, 0] });
    const a = pose(anse(true), x, y0, z), p = a.userData.poignee;
    a.rotation.y = tour;
    api.part('4', a, [0, 0.25, z < 0 ? -0.1 : 0.1], { labelAt: p });
  });
  return { view: { dir: [0.4, 0.55, 0.75], section: { axis: 'z', pos: 0.5 } } };
}

export default { P01, P02 };
export const refonte = { date: '2026-12-22', sources: 'Photo du client (P01) et sa description ; cotes usuelles d’un seau de 5 gallons US ; bac d’après la fiche bac-retention-100l' };
