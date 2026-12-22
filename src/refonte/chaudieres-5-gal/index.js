// Chaudières de 5 gallons (savon de lin, dégraisseur, chaudière coupée et sa guenille ; huile sur bac de rétention),
// refaites à neuf d'après la photo du client (P01). Relevé des cotes : RELEVE.md.
// Repère : y = 0 au sol, x vers la droite de la photo, z vers l'observateur. Cotes en mm, maillages en mètres.
import * as THREE from 'three';
import { MM, tour, conges, peau, maille, moule, toile, voile, grains, eraflures, ruissellement, griffes, taches, texte, imprime, lisse, hasard, bruit } from '../_racks/plastique.js';
import { bac, caillebotis, affiche, dessusCaillebotis, HORS_TOUT, CAILLEBOTIS } from '../bac-retention-100l/index.js';

const IN = 25.4;
export const SEAU = { haut: 14.5 * IN, dHaut: 11.91 * IN, dBas: 10.33 * IN, paroi: 2.3, talon: 6 }; // seau de 5 gal US usuel (supposé)
export const COLLIERS = [266, 308];          // dessous des deux colliers, proportion de la photo
export const COUVERCLE = { d: 12.3 * IN, jupe: 32, dessus: 6 };
export const ANSE = { y: 290, demi: 163, fleche: 172 };
export const COUPE = 115;                    // chaudière coupée : hauteur relevée sur la photo
export const SAVON = 35;
export const ETIQUETTE = { large: 190, haut: 125, y: 48 };
const R = (y) => SEAU.dBas / 2 + ((SEAU.dHaut - SEAU.dBas) / 2) * (y / SEAU.haut);
const DESSUS = SEAU.haut + COUVERCLE.dessus - 4;
const DEMI = (COUVERCLE.d + 32) / 2;     // les anses ne touchent pas le seau voisin

// ------------------------------------------------------------------ matières

/** Traînée floue de doigts ou de graisse, sans contour net. */
function trace(g, x, y, l, e, angle, rvb, a) {
  g.save(); g.translate(x, y); g.rotate(angle); g.scale(l, e);
  const d = g.createRadialGradient(0, 0, 0, 0, 0, 1); d.addColorStop(0, `rgba(${rvb},${a})`); d.addColorStop(0.5, `rgba(${rvb},${a * 0.55})`); d.addColorStop(1, `rgba(${rvb},0)`);
  g.fillStyle = d; g.fillRect(-1, -1, 2, 2); g.restore();
}
const V = (y) => y / 400;             // hauteur du seau dans la texture
const SAVONNEUX = [150, 112, 58], CRASSE = [118, 98, 70], POUSSIERE = [160, 146, 122], GRAISSE = '74,66,56';
const SOUS_JUPE = SEAU.haut - COUVERCLE.jupe;
/**
 * Paroi d'un seau qui a servi (photo) : polyéthylène blanc froid, crasse mince et irrégulière prise dans les raclures, plus dense
 * au pied, sous les colliers et sous le couvercle ; raclures brunes et grises par groupes ; prises grasses aux pivots (u = 0,25 et
 * 0,75) et sous la poignée (u = 0). fort : 0 à 1.
 */
const paroi = (nom, graine, fort, rvb) => toile(`seau-${nom}`, 2048, 1024, (g, L, H) => {
  const h = hasard(graine), Y = (y) => H * (1 - V(y)), gros = bruit(graine + 40, 5, 3, 3), bas = (v) => lisse(V(170), 0, v);
  g.fillStyle = '#edeeea'; g.fillRect(0, 0, L, H);
  // Jaunissement large et crasse fine : elle ne tient que par plaques, où le plastique est rayé.
  voile(g, L, H, [206, 194, 164], (u, v, n) => 0.42 * fort * lisse(0.35, 0.75, n) * (0.5 + 0.5 * bas(v)), { graine, p: 4, q: 3, o: 3 });
  voile(g, L, H, CRASSE, (u, v, n) => 0.22 * fort * lisse(0.45, 0.8, n) * (0.4 + 0.6 * bas(v)), { graine: graine + 1, p: 9, q: 4, o: 5, l: 1024, h: 512 });
  // Taches franches et découpées (photo) : quelques plaques au ventre, plus serrées au pied ; brun olive puis brun.
  taches(g, L, H, [126, 108, 74], (u, v) => fort * (v > V(255) ? 0.1 : 0.24 + 0.4 * bas(v)) * (0.35 + 0.95 * gros(u, v)), { graine: graine + 21, p: 17, q: 8, o: 5, force: 0.4, bord: 0.07 });
  taches(g, L, H, [92, 70, 42], (u, v) => fort * (v > V(255) ? 0 : 0.18 + 0.4 * bas(v)) * (0.3 + gros(u + 0.37, v)), { graine: graine + 25, p: 30, q: 13, o: 5, force: 0.48, bord: 0.05 });
  voile(g, L, H, POUSSIERE, (u, v, n) => (0.2 + 0.5 * fort) * lisse(V(10 + 80 * n), 0, v), { graine: graine + 7, p: 18, q: 3, o: 5, l: 1536, h: 768 });
  // Crasse prise dans l'angle : sur et sous les colliers, sous la jupe (large sur la photo pour le savon).
  voile(g, L, H, CRASSE, (u, v, n) => 0.75 * fort * lisse(0.4, 0.72, n) * [...COLLIERS.map((y) => y + 4.6), ...COLLIERS.map((y) => y - 1.5)].reduce((t, y) => Math.max(t, Math.exp(-(((v - V(y)) / 0.0045) ** 2))), 0), { graine: graine + 2, p: 30, q: 3, l: 1536, h: 768 });
  voile(g, L, H, rvb, (u, v, n) => 0.8 * fort * lisse(0.44, 0.62, n) * lisse(V(SOUS_JUPE - 24 * n), V(SOUS_JUPE), v), { graine: graine + 3, p: 14, q: 9, o: 5, l: 1536, h: 768 });
  ruissellement(g, L, H, rvb, V(SOUS_JUPE), { graine: graine + 8, long: 0.12, force: 0.5 * fort, seuil: 0.56 });
  ruissellement(g, L, H, CRASSE, V(COLLIERS[0]), { graine: graine + 9, long: 0.5, force: 0.26 * fort, seuil: 0.6, paquets: 5 });
  // Prises : doigts gras autour des pivots et sous la poignée rabattue.
  for (const u of [0.25, 0.75]) for (let i = 0; i < 6; i++) trace(g, L * u + (h() - 0.5) * 210, Y(ANSE.y - 6 - 46 * h()), 24 + 40 * h(), 6 + 9 * h(), (h() - 0.5) * 1.3, GRAISSE, 0.3 * fort * (0.4 + 0.6 * h()));
  for (const o of [0, L]) { const r = hasard(graine + 3); for (let i = 0; i < 7; i++) trace(g, o + (r() - 0.5) * 330, Y(200 - 70 * r()), 24 + 50 * r(), 6 + 9 * r(), (r() - 0.5) * 0.9, GRAISSE, 0.22 * fort * (0.4 + 0.6 * r())); }
  // Griffes de manutention, isolées : ventre et pied surtout ; puis quelques éclats de boue sèche.
  const ventre = (u, v) => (v > V(262) ? 0.05 : 0.3 + 0.7 * bas(v)) * (0.3 + gros(u + 0.4, v));
  griffes(g, L, H, 26 * fort + 4, 130, '104,84,58', { graine: graine + 5, zone: ventre, force: 0.6, e: 2.6 });
  griffes(g, L, H, 14 * fort + 4, 160, '92,92,92', { graine: graine + 6, zone: ventre, force: 0.4, e: 2 });
  for (let i = 0; i < 9 * fort; i++) { // boue sèche : petits éclats anguleux
    const x = h() * L, y = Y(6 + 150 * h() ** 1.6), t = 3 + 9 * h() ** 2, a = h() * 3; g.fillStyle = `rgba(112,86,48,${0.35 + 0.4 * h()})`; g.beginPath();
    for (let k = 0; k < 7; k++) { const r = t * (0.35 + 0.8 * h()), q = a + (k / 7) * 6.28; g.lineTo(x + r * 1.7 * Math.cos(q) * Math.cos(a) - r * Math.sin(q) * Math.sin(a), y + r * 1.7 * Math.cos(q) * Math.sin(a) + r * Math.sin(q) * Math.cos(a)); } g.fill();
  }
}, { repete: true });
/** Couvercle : bande du haut = jupe (u autour) ; carré du bas = dessus à plat. */
const dessusSale = (nom, graine, fort) => toile(`couvercle-${nom}`, nom.startsWith('huile') ? 1024 : 2048, nom.startsWith('huile') ? 1312 : 2624, (g, L, H) => {
  const h = hasard(graine), C = H - L / 2, q = L * (COUVERCLE.d / 2 / 320); // centre et rayon du dessus (320 mm sur L)
  g.fillStyle = '#eff0ed'; g.fillRect(0, 0, L, H);
  const rayon = (u, v) => Math.hypot(u - 0.5, (v * H) / L - 0.5) * 320;
  // Dessus : crasse dans la gorge du bord et contre les anneaux, voile léger au milieu.
  voile(g, L, H, CRASSE, (u, v, n) => { if (v > 0.78) return 0; const r = rayon(u, v), gorge = Math.exp(-(((r - 137) / 4) ** 2)) + 0.5 * Math.exp(-(((r - 104) / 2.5) ** 2)) + 0.4 * Math.exp(-(((r - 45) / 2) ** 2)); return (0.12 + 0.6 * fort) * gorge * lisse(0.3, 0.65, n) + 0.26 * fort * lisse(0.4, 0.85, n) * lisse(150, 60, r); }, { graine, p: 12, q: 15, o: 6, l: 768, h: 984 });
  for (let i = 0; i < 6 * fort; i++) { const a = h() * 7, r = q * (0.55 + 0.4 * h()); trace(g, L / 2 + r * Math.cos(a), C + r * Math.sin(a), 20 + 30 * h(), 6 + 8 * h(), a + 0.4 * h(), GRAISSE, 0.2 * (0.4 + 0.6 * h())); }
  taches(g, L, H, [124, 104, 72], (u, v) => (v > 0.77 ? 0 : 0.42 * fort), { graine: graine + 21, p: 17, q: 22, force: 0.36, bord: 0.08, l: 1024, h: 1312 });
  griffes(g, L, H, 20 * fort + 3, 0.12 * L, '110,92,68', { graine: graine + 5, force: 0.5, e: 1.8 * L / 1024, zone: (u, v) => (v < 0.74 ? 1 : 0) });
  // Jupe : crasse au bord du bas et dans la gorge du bourrelet, doigts, raclures.
  voile(g, L, H, SAVONNEUX, (u, v, n) => (v < 0.79 ? 0 : fort * (0.75 * lisse(0.45, 0.65, n) * lisse(0.845, 0.806, v) + 0.6 * lisse(0.42, 0.66, n) * Math.exp(-(((v - 0.866) / 0.006) ** 2)) + 0.08 * lisse(0.5, 0.75, n))), { graine: graine + 2, p: 70, q: 90, o: 4, l: 1024, h: 1312 });
  for (let i = 0; i < 8 * fort; i++) trace(g, h() * L, H * (0.05 + 0.1 * h()), 14 + 22 * h(), 7 + 8 * h(), 0, GRAISSE, 0.2 * (0.3 + 0.7 * h()));
  // Coupures de la jupe (photo) : deux entailles de couteau à travers celle de gauche, une simple fissure en crochet à droite.
  const X = (u) => u * L, Yj = (t) => H * (1 - 0.805 - 0.19 * t), mm = L / (Math.PI * COUVERCLE.d); // t : 0 au bord du bas, 1 en haut de la jupe
  const forme = (u, pts) => { g.beginPath(); for (const [x, t] of pts) g.lineTo(X(u) + x * mm, Yj(t)); };
  if (nom === 'savon') for (const [u, pts] of [[0.807, [[-7, -0.03], [-4.5, 0.3], [-4, 0.55], [-1.6, 0.8], [-1, 0.82], [-1.4, 0.5], [0.4, 0.3], [5.5, 0.16], [8, -0.03]]], [0.022, [[-2.2, -0.03], [-1.6, 0.3], [-0.9, 0.52], [0.4, 0.55], [1.1, 0.3], [2.2, -0.03]]]]) {
    forme(u, pts); g.lineJoin = 'round'; g.strokeStyle = 'rgba(104,78,48,.55)'; g.lineWidth = 2.4 * mm; g.stroke(); // lèvre salie
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.fill(); g.globalCompositeOperation = 'source-over';
  }
  if (nom === 'degraisseur') { forme(0.925, [[-7, 0.22], [-6, 0.62], [0, 0.72], [6, 0.5]]); g.strokeStyle = 'rgba(96,74,50,.75)'; g.lineWidth = 0.9 * mm; g.stroke(); }
}, { repete: true });
/** Bas de seau scié (photo) : le même plastique blanc, terni par les mains et le savon : crasse beige fine, plaques encore blanches ; dedans plus propre. */
const brunie = () => toile('seau-coupee', 2048, 1024, (g, L, H) => {
  const gros = bruit(730, 5, 3, 3), dehors = (v) => 1 - 0.75 * lisse(0.42, 0.48, v), pied = (v) => 1 - lisse(0.06, 0.3, v);
  g.fillStyle = '#eae9e2'; g.fillRect(0, 0, L, H);
  voile(g, L, H, [196, 178, 140], (u, v, n) => dehors(v) * (0.16 + 0.42 * lisse(0.35, 0.72, n)), { graine: 701, p: 7, q: 5, o: 5, l: 1024, h: 512 });
  voile(g, L, H, [132, 104, 64], (u, v, n) => 0.26 * dehors(v) * lisse(0.4, 0.8, n) * (0.5 + 0.5 * pied(v)), { graine: 702, p: 60, q: 9, o: 4, l: 2048, h: 1024 }); // filets fins et verticaux (photo)
  taches(g, L, H, [128, 100, 60], (u, v) => dehors(v) * (0.34 + 0.35 * gros(u, v) + 0.2 * pied(v)), { graine: 703, p: 74, q: 32, o: 5, force: 0.36, bord: 0.12 });
  ruissellement(g, L, H, [140, 108, 60], 0.425, { graine: 707, long: 0.3, force: 0.4, seuil: 0.55 });
  griffes(g, L, H, 34, 130, '98,74,44', { graine: 705, zone: (u, v) => (v < 0.42 ? 0.5 + 0.5 * pied(v) : 0.08), force: 0.55, e: 2.6 });
}, { repete: true });
// Paroi mince un peu translucide : lueur propre chaude et faible, plus vive au bord (couleurs de sommet).
const pehd = (nom, map, plus = {}) => moule(`chaudiere-pehd-${nom}`, { ...plus, color: 0xf6f9ff, map, emissive: 0x24262a, emissiveIntensity: 0.35, roughness: 0.42 }, { tint: 0.015 });
const PAROIS = { savon: [101, 1, SAVONNEUX], degraisseur: [118, 0.72, CRASSE], 'huile-a': [410, 0.45, [140, 106, 46]], 'huile-b': [433, 0.35, [140, 106, 46]] };
const blanc = (nom) => pehd(nom, paroi(nom, ...PAROIS[nom]));
const COUVERCLES = { savon: [811, 1], degraisseur: [822, 0.45], 'huile-a': [833, 0.55], 'huile-b': [844, 0.45] };
const blancCouvercle = (nom) => pehd(`couvercle-${nom}`, dessusSale(nom, ...COUVERCLES[nom]), nom === 'savon' ? { alphaTest: 0.5 } : {}); // les entailles traversent la jupe
const plastiqueAnse = () => moule('chaudiere-anse', { color: 0xd6dbe2, roughness: 0.5, emissive: 0x25262a, emissiveIntensity: 0.3 });

/** Étiquettes redessinées sans marque ; la photo ne se lit pas en entier. */
const dessins = {
  // Papier crème, lettres à empattements (photo : « …D SOAP », « … Lin »).
  savon(g, L, H) {
    g.fillStyle = '#f3eedd'; g.fillRect(0, 0, L, H);
    g.strokeStyle = '#4a3a22'; g.lineWidth = H * 0.008; g.strokeRect(H * 0.05, H * 0.05, L - H * 0.1, H * 0.9);
    const serif = { police: 'Georgia, "Times New Roman", serif', couleur: '#2b2116' };
    texte(g, 'SAVON DE LIN', L / 2, H * 0.36, H * 0.25, L * 0.84, { ...serif, graisse: 700 });
    texte(g, 'LINSEED SOAP', L / 2, H * 0.6, H * 0.14, L * 0.8, { ...serif, graisse: 400 });
    g.fillStyle = '#7a5a1c'; g.fillRect(L * 0.2, H * 0.72, L * 0.6, H * 0.012);
    texte(g, '5 gallons US · 18,9 L', L / 2, H * 0.82, H * 0.085, L * 0.8, { ...serif, graisse: 400 });
  },
  // Papier vert pâle, bandeau orange, fruit orange et sa feuille (photo).
  degraisseur(g, L, H) {
    g.fillStyle = '#dbe6c4'; g.fillRect(0, 0, L, H);
    g.fillStyle = '#e2661c'; g.fillRect(0, 0, L, H * 0.13);
    texte(g, 'DÉGRAISSEUR', L / 2, H * 0.31, H * 0.2, L * 0.9, { couleur: '#1f3a1c' });
    texte(g, '5 gallons US · 18,9 L', L * 0.36, H * 0.52, H * 0.075, L * 0.56, { graisse: 600, couleur: '#2c3f26' });
    g.fillStyle = 'rgba(62,84,52,.45)'; // petits textes illisibles sur la photo : simples lignes
    for (let c = 0; c < 2; c++) for (let i = 0; i < 9; i++) g.fillRect(L * (0.06 + 0.31 * c), H * (0.6 + 0.036 * i), L * (0.28 - 0.05 * ((i * 7 + c) % 3)), H * 0.013);
    const x = L * 0.83, y = H * 0.72, r = H * 0.15, d = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.05);
    d.addColorStop(0, '#ffb05a'); d.addColorStop(0.6, '#ee6a1e'); d.addColorStop(1, '#c84c12');
    g.fillStyle = d; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.fillStyle = '#3c7a2c'; g.beginPath(); g.ellipse(x + r * 0.35, y - r * 1.18, r * 0.5, r * 0.2, -0.5, 0, 7); g.fill();
  },
  huile(g, L, H) {
    g.fillStyle = '#f6f4ec'; g.fillRect(0, 0, L, H);
    g.fillStyle = '#b8860b'; g.fillRect(0, 0, L, H * 0.16); g.fillRect(0, H * 0.92, L, H * 0.08);
    texte(g, 'HUILE', L / 2, H * 0.36, H * 0.27, L * 0.9); texte(g, 'HYDRAULIQUE', L / 2, H * 0.6, H * 0.19, L * 0.88);
    texte(g, '5 gallons US · 18,9 L', L / 2, H * 0.79, H * 0.085, L * 0.8, { graisse: 600 });
  },
};
const papier = (cle, usee) => imprime(`etiquette-${cle}`, toile(`etiquette-${cle}`, 1520, 1000, (g, L, H) => {
  dessins[cle](g, L, H);
  if (!usee) { voile(g, L, H, [150, 126, 90], (u, v, n) => 0.2 * lisse(0.55, 0.8, n), { graine: 71, p: 5, q: 3 }); return; }
  g.globalCompositeOperation = 'multiply';
  voile(g, L, H, [196, 172, 128], (u, v, n) => 0.35 * lisse(0.4, 0.8, n), { graine: cle.length * 91, p: 5, q: 3 });
  voile(g, L, H, [150, 118, 78], (u, v, n) => 0.2 * lisse(0.55, 0.85, n + 0.25 * Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5)) ** 2), { graine: cle.length * 53, p: 14, q: 9 });
  g.globalCompositeOperation = 'source-over';
  eraflures(g, L, H, 34, 170, '240,236,222', { jeu: 0.6, graine: cle.length, e: 2 });
  grains(g, L, H, 160, 7, '104,78,50', () => 0.7, cle.length + 9);
}), { roughness: 0.62, clearcoat: 0.12, clearcoatRoughness: 0.5 });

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
  // Pattes des pivots : bloc carré entre les deux colliers (photo), avec le bouton de l'anse.
  for (const s of [-1, 1]) {
    const x0 = R(ANSE.y) - 3, lignes = [[0, 17], [9, 17], [10.6, 15.6], [10.8, 14], [10.8, 0]].map(([d, w], k) => ({
      v: 0.72, pts: Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * 2 * Math.PI, c = Math.cos(a), q = Math.sin(a), e = 5, l = (Math.abs(c) ** e + Math.abs(q) ** e) ** (-1 / e); return [x0 + d, ANSE.y + l * q * w * 1.12 + (k ? 0 : 0), l * c * w * 0.8]; }),
    }));
    const b = maille(peau(lignes, { pli: 0.7, ton: (p, i, j) => (j ? 0.97 : 0.75) }), plastiqueAnse());
    if (s < 0) b.rotation.y = Math.PI;
    g.add(b);
  }
  const e = etiquette(cle, usee); e.rotation.y = angle; g.add(e); // l'étiquette peut être ailleurs qu'entre les pivots
  g.userData.hasInterior = true;
  return g;
}

/** Repère 3 : couvercle à jupe lisse et bourrelet du bas (photo), gorge, dessus en creux avec anneaux de renfort. */
function couvercle(robe, { cran = 0, leger = false } = {}) {
  const C = COUVERCLE, q = C.d / 2, h = SEAU.haut, y0 = h - C.jupe, y1 = h + C.dessus, yc = y1 - 4;
  const P = conges([
    [0, yc - 2.6], [122, yc - 2.6, 1], [130, h + 0.4, 1], [q - 3, h + 0.4, 1], [q - 3, y0 + 1], [q - 2.4, y0, 0.8], [q + 0.9, y0, 2.4], [q + 1.3, y0 + 6, 3], [q - 0.6, y0 + 11, 1.6], [q - 0.9, y0 + 13, 1.6], [q - 0.3, y0 + 17, 3],
    [q, y1 - 0.4, 3.2], [q - 14, y1, 2], [q - 18, yc, 2], [112, yc, 0.6], [111, yc + 1.3, 0.6], [107, yc + 1.3, 0.6], [106, yc, 0.6], [52, yc, 0.6], [51, yc + 1, 0.6], [48, yc + 1, 0.6], [47, yc, 0.6], [0, yc],
  ], leger ? 2 : 3);
  const M = blancCouvercle(robe);
  const geo = tour(P.map(([r, y]) => [r, y, 0.805 + 0.19 * Math.max(0, y - y0) / (y1 - y0)]), {
    seg: leger ? 96 : 192, pli: 0.7, u0: cran / 16,
    ton: (p) => { const r = Math.hypot(p[0], p[2]); if (p[1] < h + 0.5 && r < q - 2.6) return 0.6; return 1 - 0.16 * Math.exp(-(((r - (q - 19)) / 4) ** 2)) * (p[1] < y1 - 1 ? 1 : 0) - 0.2 * (r > q - 3 ? Math.exp(-(((p[1] - y0 - 12.5) / 2.2) ** 2)) : 0); },
  });
  // Dessus : coordonnées à plat (320 mm sur la largeur de la texture), tournées d'un cran à l'autre.
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv, ca = Math.cos(cran * 1.7), sa = Math.sin(cran * 1.7), K = 1 / 0.32;
  for (let i = 0; i < p.count; i += 3) {
    let r = 0; for (let k = i; k < i + 3; k++) r = Math.max(r, Math.hypot(p.getX(k), p.getZ(k)));
    if (p.getY(i) > (yc - 1) * MM && r < (q - 1.5) * MM && n.getY(i) > 0.1) for (let k = i; k < i + 3; k++) uv.setXY(k, 0.5 + (p.getX(k) * ca - p.getZ(k) * sa) * K, (0.5 + (p.getX(k) * sa + p.getZ(k) * ca) * K) * 1024 / 1312);
  }
  return maille(geo, M);
}

/** Repère 4 : anse rabattue vers l'avant. Bande moulée large au pivot, plus mince ensuite, poignée renflée (photo). */
function anse(leger = false) {
  const A = ANSE, m = leger ? 64 : 90, demiAngle = Math.PI / 2;
  // Inclinaison : la poignée s'appuie sur la paroi.
  let inc = 0.9;
  for (let k = 0; k < 12; k++) inc = Math.asin(Math.min(1, (R(A.y - A.fleche * Math.cos(inc)) + 10) / A.fleche));
  const X1 = 160.6; // plat de l'anse au ras des colliers
  const point = (t) => { // demi-ovale : t de −1 à 1
    const a = t * demiAngle, e = 0.8, x = Math.sign(a) * Math.abs(Math.sin(a)) ** e * X1, f = Math.abs(Math.cos(a)) ** 0.86 * A.fleche;
    return new THREE.Vector3(x, A.y - f * Math.cos(inc), f * Math.sin(inc));
  };
  const lignes = [];
  for (let i = 0; i <= m; i++) {
    const t = -1 + (2 * i) / m, p = point(t), d = point(Math.min(1, t + 0.01)).sub(point(Math.max(-1, t - 0.01))).normalize();
    const large = new THREE.Vector3(0, Math.sin(inc), Math.cos(inc)).cross(d).normalize(); // à plat contre le seau
    const ep = new THREE.Vector3().crossVectors(d, large).normalize(), bout = Math.abs(t);
    // Vers le pivot, la bande tourne à plat contre la paroi : mince en travers, large de 20 mm à l'attache (photo).
    const w = 4 - 2 * lisse(0.6, 0.86, bout) + 2.4 * (1 - lisse(0.26, 0.31, bout)), e = 2.3 + 2.2 * lisse(0.5, 0.7, bout) + 5.5 * lisse(0.66, 0.97, bout) + 5.2 * (1 - lisse(0.26, 0.3, bout));
    const N = leger ? 12 : 14; // section : rectangle à coins ronds
    lignes.push({ v: 0.6, pts: Array.from({ length: N }, (_, k) => { const a = (k / N) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), l = (Math.abs(c) ** 4 + Math.abs(s) ** 4) ** -0.25; const rainure = bout < 0.25 ? 1 - 0.05 * (1 + Math.cos(t * 260)) : 1; return p.clone().addScaledVector(large, l * c * w * rainure).addScaledVector(ep, l * s * e * rainure).toArray(); }) });
  }
  const g = new THREE.Group().add(maille(peau(lignes, { inverse: true, pli: 0.8, ton: (p, i, j) => 0.94 + 0.06 * Math.sin(j) }), plastiqueAnse()));
  // Œil plat dans le prolongement de la bande, sur son axe court ; petite tête à fleur.
  for (const s of [-1, 1]) {
    const b = maille(tour(conges([[0, 0], [5.5, 0], [5.5, 4.2, 0.4], [11, 4.2, 0.8], [11, 8.3, 1], [4.4, 8.3, 0.2], [3.9, 9.3, 0.8], [0, 9.3]], 3), { seg: 36 }), plastiqueAnse());
    b.rotation.z = -s * Math.PI / 2; b.position.set(s * (X1 - 6.2) * MM, A.y * MM, 0); g.add(b);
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
    voile(g, L, H, [60, 16, 14], (u, v, n) => 0.55 * lisse(0.42, 0.7, n), { graine: 88, p: 6, q: 6 });
    voile(g, L, H, [196, 120, 84], (u, v, n) => 0.3 * lisse(0.55, 0.75, n), { graine: 89, p: 9, q: 9 });
    g.fillStyle = 'rgba(255,190,170,.09)'; for (let x = 0; x < L; x += 4) g.fillRect(x, 0, 1.6, H); g.fillStyle = 'rgba(30,0,0,.12)'; for (let y = 0; y < H; y += 4) g.fillRect(0, y, L, 1.6);
    g.strokeStyle = 'rgba(70,10,8,.8)'; g.lineWidth = 6; g.strokeRect(18, 18, L - 36, H - 36);
  }), { roughness: 0.95, side: THREE.DoubleSide, sheen: 0.25, sheenRoughness: 0.8, sheenColor: new THREE.Color(0xa04a3c) }));
}

// ------------------------------------------------------------------ assemblages

const pose = (o, x, y = 0, z = 0) => { o.position.set(x * MM, y * MM, z * MM); return o; };
export function P01(api) {
  const tourne = (o, a) => { o.rotation.y = a; return o; };
  // Orientations de la photo : savon, pivot de droite un peu vers l'arrière et anse devant ; dégraisseur, pivot de gauche tourné vers
  // l'observateur et anse rabattue à droite. Rien ne se touche entre les deux seaux ; les étiquettes restent vers l'observateur.
  const A = [0.52, 1.02], vers = [0.16, 0.3];
  api.part('1', tourne(pose(seau('savon', { angle: vers[0] - A[0] }), -DEMI), A[0]), [0, 0, 0], { labelAt: [-R(150) * MM, 0.15, 0] });
  api.part('2', tourne(pose(seau('degraisseur', { angle: vers[1] - A[1] }), DEMI), A[1]), [0, 0, 0], { labelAt: [R(90) * Math.sin(0.4) * MM, 0.09, R(90) * Math.cos(0.4) * MM] });
  for (const s of [-1, 1]) {
    api.part('3', pose(couvercle(s < 0 ? 'savon' : 'degraisseur', { cran: 1 + s }), s * DEMI), [0, 0.14, 0], { labelAt: [0, (DESSUS + 2) * MM, s < 0 ? 0 : (COUVERCLE.d / 2 - 12) * MM] });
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
