// Trousse de déversement universelle Zenith, baril de 30 gal US, refaite à neuf d'après la photo du produit (P01), mise à
// l'échelle par la photo du chantier (P02) et la feuille de cotes (P03). Relevé : RELEVE.md.
// Repère : y = 0 au sol, axe du baril en x = z = 0, étiquette vers +z, levier du cerceau vers −z. Cotes en mm.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { withFinish } from '../../viewer/materials.js';
import { MM, tour, conges, peau, maille, moule, toile, voile, eraflures, griffes, taches, ruissellement, texte, imprime, unique, lisse, hasard, bruit, corpsChamp, versDehors, arrondir, rect } from '../_racks/plastique.js';

const IN = 25.4;
export const BARIL = { h: 29.5 * IN, hCouvercle: 29.875 * IN, r: 18.75 * IN / 2, rCerceau: 18.125 * IN / 2, paroi: 3, fond: 4 };
export const CEINTURE = [562, 616];           // bande en saillie, relevée sur la photo du produit
export const PIED = 90;                       // décrochement du pied
export const ETIQUETTE = { large: 250, haut: 150, y: 455 };
export const RANGEMENT = { boudin: 72, feuilles: 360, sacs: 20 };

/** Rayon extérieur de la paroi à la hauteur y (corps presque droit sous la ceinture, P01). */
const Rc = (y) => (y < PIED ? 215 + (y / PIED) * 5 : y < CEINTURE[0] ? 226 + 6 * ((y - PIED) / (CEINTURE[0] - PIED)) : 231.5);

// ------------------------------------------------------------------ matières

const saleBleu = () => toile('baril-bleu', 2048, 1024, (g, L, H) => {
  g.fillStyle = '#1b68ba'; g.fillRect(0, 0, L, H);
  const v0 = (y) => y / BARIL.h * 0.99, pli = (v, y, w) => Math.exp(-(((v - v0(y)) / w) ** 2)), gris = [170, 170, 166];
  // Poussière du plancher : film qui monte du sol, bord haut inégal et nuageux ; posée sur le dessus de la ceinture et de l'épaule.
  voile(g, L, H, gris, (u, v, n) => 0.62 * lisse(0.03 + 0.12 * n, 0, v) * (0.35 + 0.65 * n), { graine: 201, p: 26, q: 14, o: 6, l: 2048, h: 1024 });
  voile(g, L, H, gris, (u, v, n) => 0.05 + 0.2 * lisse(0.42, 0.78, n) * lisse(v0(540), v0(140), v), { graine: 202, p: 5, q: 3, o: 5, l: 1024, h: 512 }); // film mince sur le ventre, essuyé par places
  voile(g, L, H, gris, (u, v, n) => lisse(0.35, 0.7, n) * (0.24 * pli(v, CEINTURE[1] + 5, 0.005) + 0.14 * pli(v, 700, 0.012) + 0.16 * pli(v, PIED + 4, 0.009)), { graine: 203, p: 30, q: 16, o: 6, l: 2048, h: 512 });
  ruissellement(g, L, H, gris, v0(CEINTURE[0]), { graine: 208, long: 0.3, force: 0.12, seuil: 0.58, paquets: 5 });
  // Boue sèche : taches franches, rares au ventre, plus nombreuses au pied (photo du chantier, en bien plus propre).
  taches(g, L, H, [164, 156, 138], (u, v) => 0.58 * lisse(v0(170), 0, v) + 0.3 * lisse(v0(430), v0(60), v), { graine: 209, p: 30, q: 16, force: 0.36, bord: 0.06 });
  // Griffes isolées : bleu blanchi là où le baril porte (ceinture, pied), quelques-unes au ventre.
  griffes(g, L, H, 26, 150, '142,180,224', { graine: 206, force: 0.5, e: 2, zone: (u, v) => (Math.abs(v - v0(589)) < 0.032 ? 1 : 0.02) });
  griffes(g, L, H, 34, 190, '128,170,216', { graine: 207, force: 0.42, e: 1.9, zone: (u, v) => (v < 0.1 ? 0.7 : v < 0.73 ? 0.35 : 0.08) });
}, { repete: true });
const bleu = () => moule('baril-pehd-bleu', { ...(saleBleu() ? { map: saleBleu(), color: 0xffffff } : { color: 0x1766b8 }), roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.35, emissive: 0x021226, emissiveIntensity: 0.6 }, { fine: 0.03, wave: 0.03, cs: 1.6 });
const galva = () => unique('cerceau-galva', () => withFinish(new THREE.MeshStandardMaterial({ color: 0xc3c7ca, metalness: 0.95, roughness: 0.34 }), 'machined', { stretch: 1, rough: 0.3, tint: 0.08 }));

const galvaLevier = () => unique('levier-galva', () => withFinish(new THREE.MeshStandardMaterial({ color: 0x9ea4a9, metalness: 0.85, roughness: 0.46 }), 'machined', { stretch: 1, rough: 0.3, tint: 0.1 }));

/** Feutre de polypropylène gris : fibres soufflées ; points de soudure pour les feuilles. */
const feutre = (nom, points) => toile(nom, 1024, 1024, (g, L, H) => {
  g.fillStyle = points ? '#a7a5a4' : '#a2a6a4'; g.fillRect(0, 0, L, H);
  voile(g, L, H, [214, 214, 212], (u, v, n) => 0.75 * lisse(0.45, 0.8, n), { graine: 41, p: 26, q: 26, l: 512, h: 512 });
  voile(g, L, H, [92, 90, 90], (u, v, n) => 0.5 * lisse(0.5, 0.8, n), { graine: 43, p: 44, q: 44, l: 512, h: 512 });
  eraflures(g, L, H, 2600, 34, '232,232,230', { jeu: 3, graine: 44, e: 0.9 });
  eraflures(g, L, H, 2000, 30, '74,72,74', { jeu: 3, graine: 45, e: 0.8 });
  if (points) for (let j = 0; j < 24; j++) for (let i = 0; i < 24; i++) { const x = (i + (j % 2 ? 0.5 : 0)) * L / 24 + 8, y = (j + 0.5) * H / 24; g.fillStyle = 'rgba(50,48,50,.78)'; g.beginPath(); g.ellipse(x, y, 4.6, 3.4, 0.4, 0, 7); g.fill(); g.fillStyle = 'rgba(236,236,234,.5)'; g.beginPath(); g.ellipse(x + 1, y + 5, 4.4, 1.6, 0.4, 0, 7); g.fill(); }
}, { repete: true });
const matFeutre = (nom, points) => unique(nom, () => { const map = toile('x2', 1, 1, () => {}) && feutre(`img-${nom}`, points); return new THREE.MeshStandardMaterial({ color: 0xffffff, ...(map ? { map, bumpMap: map, bumpScale: 1.6 } : { color: 0xa6a6a4 }), roughness: 0.96, metalness: 0, vertexColors: true }); });
const nitrile = () => moule('gant-nitrile', { color: 0x3fa587, roughness: 0.56, clearcoat: 0.08 }, { fine: 0.09, fs: 60, wave: 0.03, cs: 9 });
const sacNoir = () => moule('sac-noir', { color: 0x1b1c1f, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.22 }, { fine: 0.02, wave: 0.09, cs: 6 });

// ------------------------------------------------------------------ baril

/** Repère 1 : baril soufflé : pied en retrait, corps conique, ceinture, épaulement, col à ouverture totale. */
function baril() {
  const h = BARIL.h, [c0, c1] = CEINTURE, t = BARIL.paroi;
  const ext = conges([
    [0, 5], [182, 5, 4], [192, 0, 3], [204, 0, 7], [214, 14, 14], [219.6, PIED - 4, 3], [225.8, PIED + 7, 5], [226.4, 121, 2], [227.3, 124, 1.5], [227.3, 127, 1.5], [226.6, 130, 2], [Rc(c0 - 12), c0 - 12, 9], [BARIL.r, c0 + 3, 9], [BARIL.r, c1 - 4, 9], [231.8, c1 + 9, 9], [231, 688, 11], [219, 706, 9], [214, 715, 4], [214, 722, 2],
    [221, 724, 1.5], [221, 729, 1.5], [215, 731, 2], [215, h, 1.5],
  ], 6);
  const int = conges([[215 - t, h, 1], [215 - t, 713, 6], [217, 703, 9], [228, 686, 10], [228.6, c1 + 5, 5], [BARIL.r - t, c1 - 3, 5], [BARIL.r - t, c0 + 2, 5], [Rc(c0 - 6) - t, c0 - 7, 5], [222.6, PIED + 7, 5], [216.6, PIED - 4, 3], [211, 16, 12], [201, BARIL.fond + 3, 6], [0, BARIL.fond + 3]], 6);
  const P = [...ext, ...int].map(([r, y], i) => [r, y, i < ext.length ? y / h * 0.99 : 0.3 + 0.4 * y / h]);
  const g = new THREE.Group().add(maille(tour(P, {
    seg: 160, pli: 0.6,
    dr: (a, k, r, y) => [y > 120 && y < 540 && r > 200 ? 0.7 * Math.sin(2 * a + 0.4) * Math.sin((y - 120) / 420 * Math.PI) : 0, 0], // paroi soufflée, à peine ovale
    ton: (p, a, j) => {
      if (j >= ext.length) return 0.5 + 0.28 * lisse(300, h, p[1]);
      const c = (y, w, f) => f * Math.exp(-(((p[1] - y) / w) ** 2));
      return 1 - c(PIED + 1, 6, 0.2) - c(c0 - 12, 6, 0.07) - c(c1 + 9, 5, 0.05) - c(716, 7, 0.34) - 0.22 * (1 - lisse(0, 18, p[1]));
    },
  }), bleu()));
  g.userData.hasInterior = true;
  return g;
}

/** Repère 2 : couvercle : bord roulé sous le cerceau, gorge, dessus en creux à anneau de renfort ; le dessous suit la gorge à
 *  l'épaisseur de la paroi. */
function couvercle() {
  const y = BARIL.hCouvercle, P = conges([[0, y - 15], [197.4, y - 15, 2], [206, y - 4.6, 2], [216, y - 4.6], [216, y - 20], [221, y - 20, 1], [221, y - 1, 3], [215, y, 2], [206, y, 3], [196, y - 12, 4], [142, y - 12, 2], [138, y - 8, 2], [128, y - 8, 2], [124, y - 12, 2], [34, y - 12, 1], [32, y - 10.5, 1], [0, y - 10.5]], 4);
  const geo = tour(P.map(([r, q]) => [r, q, 0.5]), { seg: 160, pli: 0.6, ton: (p) => { const r = Math.hypot(p[0], p[2]); return 1 - 0.32 * Math.exp(-(((r - 193) / 6) ** 2)) - 0.12 * Math.exp(-(((r - 122) / 4) ** 2)) - 0.1 * Math.exp(-(((r - 144) / 4) ** 2)); } });
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, 0.1 + p.getX(i) / 1.45, 0.5 + p.getZ(i) / 0.75);
  return new THREE.Group().add(maille(geo, bleu()));
}

/** Repère 3 : cerceau galvanisé en U, bouts rapprochés à l'arrière, levier articulé (supposé) et sa goupille. */
function cerceau() {
  const r = BARIL.rCerceau, y1 = BARIL.hCouvercle + 1.4, y0 = y1 - 32, n = 180, ouvert = 0.0001;
  const S = conges([[212, y1 - 0.2], [214, y1, 0.6], [r - 5, y1, 4], [r, y1 - 6, 4], [r - 1.3, (y0 + y1) / 2, 14], [r, y0 + 6, 4], [r - 5, y0, 4], [218, y0 + 3], [218.6, y0 + 4.4], [r - 6, y0 + 1.6, 3], [r - 1.8, y0 + 7, 3], [r - 3, (y0 + y1) / 2, 12], [r - 1.8, y1 - 7, 3], [r - 6, y1 - 1.6, 3], [212, y1 - 1.6]], 4);
  const lignes = Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI + ouvert + (i / n) * (2 * Math.PI - 2 * ouvert); return { v: 0, pts: S.map(([R, y]) => [R * Math.sin(a), y, R * Math.cos(a)]) }; });
  const ym = (y0 + y1) / 2, anneau = peau(lignes, { pli: 0.6 }), geos = [];
  // Plaque cintrée le long du cerceau : section [R, demi-hauteur] à coins ronds ; bouts arrondis dans le plan de la plaque.
  const plaque = (a0, a1, R0, R1, hh, rb = 6, m = 40) => peau(Array.from({ length: m + 1 }, (_, i) => {
    const t = (1 - Math.cos(Math.PI * i / m)) / 2, a = Math.PI + a0 + (a1 - a0) * t, d = Math.min(t, 1 - t) * (a1 - a0) * R1, k = d < rb ? Math.sqrt(Math.max(0, 1 - (1 - d / rb) ** 2)) : 1, H = Math.max(0.3, hh - rb + rb * k);
    return { v: 0, pts: arrondir([[R0, ym - H], [R1, ym - H], [R1, ym + H], [R0, ym + H]], Math.min(1.1, H * 0.9), 2).map(([R, y]) => [R * Math.sin(a), y, R * Math.cos(a)]) };
  }), { pli: 0.6 });
  const pion = (a, R, h, rr) => { const g = tour(conges([[0, -h], [rr, -h, 0.8], [rr, h, 0.8], [0, h]], 2), { seg: 20 }); g.translate(R * Math.sin(Math.PI + a) * MM, ym * MM, R * Math.cos(Math.PI + a) * MM); return g; };
  const rivet = (a, dy, R, rr = 3) => { const g = tour([[rr, 0], [rr * 0.92, 1], [rr * 0.6, 1.8], [0, 2.1]], { seg: 14 }); g.rotateX(Math.PI / 2); g.rotateY(Math.PI + a); g.translate(R * Math.sin(Math.PI + a) * MM, (ym + dy) * MM, R * Math.cos(Math.PI + a) * MM); return g; };
  // Levier : tôle de 2 mm pliée en U (dos et deux joues), oeil au pivot, bout relevé ; pattes rivées de part et d'autre de la fente.
  geos.push(plaque(-0.21, -0.012, r - 0.6, r + 2.2, 12), plaque(0.012, 0.2, r - 0.6, r + 2.2, 12)); // pattes
  geos.push(plaque(0.02, 0.62, r + 10, r + 12, 11.5, 9), plaque(0.13, 0.54, r + 11, r + 13.6, 3.2, 3)); // dos du levier et sa nervure
  const joue = (s) => { const g = peau(Array.from({ length: 37 }, (_, i) => { const t = i / 36, a = Math.PI + 0.058 + 0.52 * t, R0 = i % 36 ? r + 2.4 + 3.6 * lisse(0.45, 1, t) : r + 11.6, y = ym + s * 10.6; return { v: 0, pts: arrondir([[R0, y - 0.9], [r + 11.7, y - 0.9], [r + 11.7, y + 0.9], [R0, y + 0.9]], 0.5, 1).map(([R, q]) => [R * Math.sin(a), q, R * Math.cos(a)]) }; }), { pli: 0.6 }); return g; };
  geos.push(joue(-1), joue(1));
  geos.push(plaque(-0.13, 0.13, r + 3.4, r + 5.6, 6.5, 4)); // biellette de tirage
  geos.push(pion(-0.12, r + 4.5, 13, 3.6), pion(0.09, r + 7, 14, 3.6));
  for (const [a, dy] of [[-0.185, -6], [-0.185, 6], [-0.05, -7.5], [-0.05, 7.5], [0.05, 0]]) geos.push(rivet(a, dy, r + 2));
  return new THREE.Group().add(maille(versDehors(anneau), galva()), maille(mergeGeometries(geos.map(versDehors)), galvaLevier()));
}

const dessinEtiquette = () => toile('zenith-etiquette', 1750, 1050, (g, L, H) => {
  g.fillStyle = '#b9b7c8'; g.fillRect(0, 0, L, H); // liseré gris lilas de la photo
  g.fillStyle = '#fbfbfb'; g.fillRect(12, 12, L - 24, H - 24);
  // Marque : ZEN I TH, le I en flamme rouge et jaune.
  g.fillStyle = '#26262a'; g.textBaseline = 'alphabetic'; g.font = '500 178px "Helvetica Neue", Helvetica, Arial, sans-serif';
  const y = H * 0.33, a = g.measureText('ZEN').width, c = g.measureText('TH').width, e = 66, x = (L - a - c - e) / 2;
  g.textAlign = 'left'; g.fillText('ZEN', x, y); g.fillText('TH', x + a + e, y);
  const fx = x + a + e / 2; g.lineCap = 'round';
  g.strokeStyle = '#d8232a'; g.lineWidth = 24; g.beginPath(); g.moveTo(fx - 6, y - 12); g.quadraticCurveTo(fx - 12, y - 70, fx + 4, y - 122); g.stroke();
  g.strokeStyle = '#f3a51c'; g.lineWidth = 15; g.beginPath(); g.moveTo(fx + 16, y - 40); g.quadraticCurveTo(fx + 12, y - 90, fx + 22, y - 128); g.stroke();
  g.fillStyle = '#d8232a'; g.beginPath(); g.arc(fx + 6, y - 158, 15, 0, 7); g.fill();
  texte(g, 'UNIVERSAL SPILL KIT, 30-GALLON', L / 2, H * 0.43, 66, L * 0.86, { graisse: 700 });
  g.fillStyle = '#333'; g.fillRect(L * 0.12, H * 0.485, L * 0.76, 5);
  texte(g, 'TROUSSE DE DÉVERSEMENT', L / 2, H * 0.56, 66, L * 0.86, { graisse: 700 });
  texte(g, 'UNIVERSELLE, 30 GALLONS', L / 2, H * 0.64, 66, L * 0.86, { graisse: 700 });
  const h = hasard(6); let q = L / 2 - 130; g.fillStyle = '#111'; // code à barres : dessin, sans numéro
  while (q < L / 2 + 130) { const w = 4 + 4 * Math.floor(h() * 3); g.fillRect(q, H * 0.73, w, H * 0.16); q += w + 4 + 4 * Math.floor(h() * 3); }
  voile(g, L, H, [150, 134, 108], (u, v, n) => 0.07 * lisse(0.5, 0.8, n) + 0.16 * lisse(0.3, 0.8, n) * Math.max(lisse(0.05, 0, v), lisse(0.035, 0, Math.min(u, 1 - u))), { graine: 210, p: 40, q: 24, o: 4, l: 1024, h: 512 });
  eraflures(g, L, H, 14, 120, '176,172,164', { graine: 211, e: 2 });
});

/** Repère 4 : étiquette collée sur la paroi. */
function etiquette() {
  const E = ETIQUETTE, n = 40, m = 10, pos = [], uv = [], idx = [];
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
    const y = E.y + (j / m - 0.5) * E.haut, r = Rc(y) + 1.1, a = ((i / n) - 0.5) * E.large / r;
    pos.push(r * Math.sin(a) * MM, y * MM, r * Math.cos(a) * MM); uv.push(i / n, j / m);
    if (i && j) { const b = j * (n + 1) + i; idx.push(b - n - 2, b - n - 1, b, b - n - 2, b, b - 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return maille(g, imprime('zenith-etiquette', dessinEtiquette(), { roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.35 }));
}

// ------------------------------------------------------------------ contenu

/** Repère 5 : boudin de 3 po × 48 po : un tour, puis le bout rentré au centre (photo) ; bosses et plis du tissu. */
function boudin(y, tourne, graine) {
  const br = bruit(graine, 34, 8, 3), gros = bruit(graine + 1, 11, 4, 2), n = 190, m = 26, lg = 48 * IN, lignes = [], h = RANGEMENT.boudin;
  let a = 0, l = 0; const pas = lg / n;
  for (let i = 0; i <= n; i++) {
    const s = l / lg, r = 150 - 80 * lisse(0.74, 1, s), x = r * Math.sin(a), z = r * Math.cos(a);
    const bout = Math.min(1, Math.sqrt(Math.max(0.0005, Math.min(s, 1 - s) / 0.03))); // bouts froncés
    lignes.push({ v: s * 7, pts: Array.from({ length: m }, (_, k) => {
      const t = (k / m) * 2 * Math.PI, u = k / m, bo = 1 + 0.17 * (gros(u, s) - 0.5) + 0.1 * (br(u, s) - 0.5) + (bout < 1 ? 0.07 * Math.sin(6 * t) : 0);
      const R = 37 * bout * bo, d = Math.cos(t) * R, e = Math.max(-h / 2, Math.min(h / 2, Math.sin(t) * R));
      return [x + d * Math.sin(a), y + h / 2 + e, z + d * Math.cos(a)];
    }) });
    l += pas; a += pas / r;
  }
  const geo = peau(lignes, { pli: 1.4, ton: (p, i) => 0.72 + 0.28 * lisse(-0.6, 0.5, Math.sin((i / m) * 2 * Math.PI)) });
  const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 1.4);
  const o = maille(geo, matFeutre('feutre-boudin', false)); o.rotation.y = tourne; return new THREE.Group().add(o);
}

/** Repère 6 : 50 feuilles de 15 × 17 po, pliées en deux ; chacune un peu décalée et ondulée, bords irréguliers. */
function feuilles(y0) {
  const L = 15 * IN, P = 17 * IN / 2, n = 50, e = RANGEMENT.feuilles / n, h = hasard(33), geos = [];
  for (let f = 0; f < n; f++) {
    const dx = (h() - 0.5) * 7, dz = (h() - 0.5) * 6, rot = (h() - 0.5) * 0.018, ph = h() * 9, plat = f === n - 1;
    const onde = (x, z) => 1.5 * Math.sin(x * 0.021 + ph) * Math.sin(z * 0.03 + 2 * ph) + 0.8 * Math.sin(x * 0.05 + 3 * ph);
    // Contour de la feuille pliée, bord un peu effiloché ; le pli est du côté −z, arrondi.
    const c = arrondir(rect(L, P), 5, 2), fin = [];
    c.forEach((p, i) => { const s = c[(i + 1) % c.length], d = Math.hypot(s[0] - p[0], s[1] - p[1]), m = Math.max(1, Math.round(d / 26)); for (let j = 0; j < m; j++) fin.push([p[0] + (s[0] - p[0]) * j / m, p[1] + (s[1] - p[1]) * j / m]); });
    const jeu = fin.map(() => (h() - 0.5) * 2.2), niv = (r, v, b) => ({ v, pts: fin.map(([x, z], i) => { const X = x * r + Math.sign(x) * jeu[i] * b, Z = z * r + Math.sign(z) * jeu[i] * b; return [dx + X + Z * rot, y0 + f * e + v + onde(X, Z) * (f / n), dz + Z - X * rot]; }) });
    const l = [niv(0.985, 0.2, 1), niv(1, 1.6, 1), niv(1, e / 2 - 0.5, 1), niv(0.992, e / 2, 1), niv(1, e / 2 + 0.5, 1), niv(1, e - 1.4, 1), niv(0.985, e + 0.1, 1)];
    if (plat) for (const r of [0.85, 0.68, 0.5, 0.32, 0.15, 0]) l.push(niv(r, e + 0.4, 0));
    const g = peau(l, { pli: 1, ton: (p, i, j) => (j >= 6 ? 1 : [0.5, 0.82, 0.96, 0.6, 0.96, 0.9][j] * (0.92 + 0.12 * Math.abs(jeu[(f * 7) % jeu.length]))) });
    const p = g.attributes.position, no = g.attributes.normal, uv = g.attributes.uv; // à plat dessus, développé sur les tranches
    for (let i = 0; i < p.count; i++) { if (Math.abs(no.getY(i)) > 0.6) uv.setXY(i, p.getX(i) / 0.3, p.getZ(i) / 0.3); else uv.setXY(i, (p.getX(i) + p.getZ(i)) / 0.3 + f * 0.37, p.getY(i) / 0.3 + f * 0.21); }
    geos.push(g);
  }
  // Cœur de la pile : ce qu'on voit au fond des interstices.
  const coeur = arrondir(rect(L - 12, P - 12), 4, 2), etage = (v) => ({ v: 0.3, pts: coeur.map(([x, z]) => [x, y0 + v, z]) });
  geos.push(peau([etage(1), etage(RANGEMENT.feuilles - 2)], { ton: () => 0.4 }));
  return new THREE.Group().add(maille(mergeGeometries(geos), matFeutre('feutre-feuille', true)));
}

/** Repère 7 : cinq sacs noirs pliés en liasse : épaisseurs visibles, plis mous, un coin qui remonte. */
function sacs(y0) {
  const L = 300, P = 230, n = 5, geos = [], br = bruit(61, 5, 5, 3), h = hasard(62);
  for (let f = 0; f < n; f++) {
    const e = RANGEMENT.sacs / n, dx = (h() - 0.5) * 9, dz = (h() - 0.5) * 9, c = [], base = arrondir(rect(L - 6 * h(), P - 6 * h()), 7, 3);
    base.forEach((p, i) => { const s = base[(i + 1) % base.length], m = Math.max(1, Math.round(Math.hypot(s[0] - p[0], s[1] - p[1]) / 14)); for (let j = 0; j < m; j++) c.push([p[0] + (s[0] - p[0]) * j / m, p[1] + (s[1] - p[1]) * j / m]); });
    const z = (X, Z) => (f / n) * (4 * br(X / 300 + 0.5, Z / 230 + 0.5) + 7 * lisse(90, 200, X * 0.7 + Z * 0.7) + 1.6 * Math.sin((X + 2 * Z) * 0.045) - 1);
    const niv = (r, v) => ({ v: 0, pts: c.map(([x, q], i) => { const b = r > 0.97 ? 0.8 * Math.sin(i * 0.6 + f * 2) : 0, X = x * r + Math.sign(x) * b, Z = q * r + Math.sign(q) * b; return [dx + X, y0 + f * e + v + z(X, Z), dz + Z]; }) });
    geos.push(peau([niv(0.985, 0.1), niv(1, e * 0.3), niv(1, e * 0.75), niv(0.985, e), ...(f === n - 1 ? [0.9, 0.78, 0.65, 0.5, 0.35, 0.18, 0].map((r) => niv(r, e + 0.3)) : [niv(0.9, e)])], { pli: 1.3, ton: (p, i, j) => (j ? 1 : 0.7) }));
  }
  return new THREE.Group().add(maille(mergeGeometries(geos), sacNoir()));
}

/** Repère 8 : gant de nitrile vide : paume et doigts encore galbés, manchette creuse, ouverte au poignet. dessus : celui qui passe par-dessus l'autre. */
function gant(gauche, graine, dessus) {
  const h = hasard(graine), s = gauche ? -1 : 1;
  // Doigts vers −z : [x0, z0, x1, z1, rayon0, rayon1].
  const D = [[-30, -52, -39 - 6 * h(), -122, 12.5, 10], [-10, -58, -13 - 5 * h(), -143, 12.5, 10.5], [11, -57, 13 + 5 * h(), -136, 12.5, 10.5], [31, -48, 40 + 6 * h(), -108, 11.5, 9], [-32, 4, -70 - 6 * h(), -56, 14, 10.5]];
  const min = (a, b, k) => { const q = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - q * q * k * 0.25; };
  const br = bruit(graine + 5, 7, 9, 3), Z = 172, croise = (z) => lisse(-52, -8, z) * (1 - lisse(92, 140, z));
  const demi = (z) => (z < 40 ? 13 - 3 * lisse(-50, -90, z) : 13 + 4 * lisse(110, Z, z)) - 5 * croise(z); // demi-hauteur, écrasée où les gants se croisent
  const plis = (x, z) => 3 * (br(x / 170 + 0.5, z / 350 + 0.5) - 0.5) + lisse(0, 40, z) * (0.9 * Math.sin(z * 0.2 + 0.05 * x) + 0.6 * Math.sin(z * 0.37 - 0.09 * x));
  const large = (z) => 37 + 13 * lisse(30, Z, z) + (z > Z - 5 ? 1.4 : 0); // évasée, bourrelet au bord
  const ellipse = (x, y, a, b) => { const q = Math.hypot(x / a, y / b), g = Math.hypot(x / (a * a), y / (b * b)); return q < 0.02 ? -b : (q * (q - 1)) / g; };
  const cap = (x, y, z, [ax, az, bx, bz, r0, r1]) => { const dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - dx * t, z - az - dz * t, y) - (r0 + (r1 - r0) * t); };
  const f = (X, y0, z) => {
    const x = X * s, hh = demi(z), y = y0 - hh - 1.5 - plis(x, z) - (dessus ? 17.5 * croise(z) + 5 * lisse(110, Z, z) : 0);
    const bout = lisse(-70, -150, z), yd = (y + 3 * bout) * 1.18; // doigts : presque ronds, bouts qui retombent
    let d = ellipse(x, y, 41 - 3 * lisse(-10, 40, z), hh); d = Math.max(d, -62 - z, z - 60) ;
    for (const q of D) d = min(d, cap(x, yd, z, q), 7);
    const a = large(z), man = Math.max(ellipse(x + 1, y, a, hh + (z > Z - 5 ? 1.2 : 0)), 20 - z, z - Z);
    return min(d, man, 10);
  };
  const plein = corpsChamp(f, [-104, -6, -164], [104, dessus ? 56 : 40, 182], 3, { ton: (p) => 0.84 + 0.16 * lisse(2, 12, p[1]) });
  // Le poignet est ouvert : bout plein retiré, puis doublure rentrée de 1,2 mm, retournée et plus sombre vers le fond.
  const P = plein.attributes.position, N = plein.attributes.normal, C = plein.attributes.color, I = plein.index.array, n = P.count, dehors = [], dedans = [];
  for (let i = 0; i < I.length; i += 3) {
    const t = [I[i], I[i + 1], I[i + 2]], z = t.map((k) => P.getZ(k) / MM);
    if (Math.min(...z) > Z - 1.6) continue;
    dehors.push(...t); if (Math.min(...z) > 40) dedans.push(t[0] + n, t[2] + n, t[1] + n);
  }
  // Bord net : les sommets de l'ouverture (arêtes d'un seul triangle) sont ramenés dans le plan du poignet.
  const aretes = new Map(), bord = new Set();
  for (let i = 0; i < dehors.length; i += 3) for (let c = 0; c < 3; c++) { const x = dehors[i + c], y = dehors[i + (c + 1) % 3], k = Math.min(x, y) * n + Math.max(x, y); aretes.set(k, (aretes.get(k) || 0) + 1); }
  for (const [k, m] of aretes) if (m === 1) { bord.add(k % n); bord.add(Math.floor(k / n)); }
  for (const k of bord) if (P.getZ(k) > (Z - 8) * MM) P.setZ(k, Z * MM);
  const pos = new Float32Array(6 * n), nor = new Float32Array(6 * n), col = new Float32Array(6 * n);
  pos.set(P.array); nor.set(N.array); col.set(C.array);
  for (let k = 0; k < n; k++) {
    const z = P.getZ(k) / MM, e = 1.2 * lisse(Z - 1, Z - 9, z) * MM, q = 3 * (n + k), ton = 0.36 + 0.44 * lisse(50, Z, z);
    for (let c = 0; c < 3; c++) { pos[q + c] = P.array[3 * k + c] - e * N.array[3 * k + c]; nor[q + c] = -N.array[3 * k + c]; col[q + c] = ton; }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(4 * n), 2)); geo.setIndex([...dehors, ...dedans]);
  return maille(geo, nitrile());
}
const paireDe = (y, gauche, ry, x, z) => { const m = gant(gauche, gauche ? 71 : 83, gauche); m.rotation.y = ry; m.position.set(x * MM, y * MM, z * MM); return new THREE.Group().add(m); };

/** Repère 9 : sachet transparent : notice pliée et tube de mastic à bouchon rouge (photo). */
function sachet(y0) {
  const L = 230, P = 150, br = bruit(91, 5, 5, 3), g = new THREE.Group(), N = 26, M = 18, geo = new THREE.PlaneGeometry(L * MM, P * MM, N, M);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  const Z = (x, z) => 2 + 9 * (br(x / 230 + 0.5, z / 150 + 0.5) - 0.3) * (1 - Math.max(Math.abs(x) / 115, Math.abs(z) / 75) ** 6) + 9 * Math.exp(-(((z - 14 - x * 0.1) / 17) ** 2)) * (Math.abs(x) < 92 ? 1 : 0);
  for (let i = 0; i < p.count; i++) p.setY(i, Math.max(1, Z(p.getX(i) / MM, p.getZ(i) / MM)) * MM);
  geo.computeVertexNormals();
  const film = unique('sachet-film', () => new THREE.MeshPhysicalMaterial({ color: 0xe6edf2, metalness: 0, roughness: 0.12, transparent: true, opacity: 0.3, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide }));
  const dessous = new THREE.PlaneGeometry(L * MM, P * MM); dessous.rotateX(-Math.PI / 2); dessous.translate(0, 0.0006, 0);
  const notice = new THREE.PlaneGeometry(0.15, 0.1, 6, 6); notice.rotateX(-Math.PI / 2); { const q = notice.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, 0.0012 + 0.0018 * Math.sin(q.getX(i) * 40) ** 2); notice.computeVertexNormals(); }
  const papier = maille(notice, imprime('sachet-notice', toile('sachet-notice', 600, 400, (c, W, H) => { c.fillStyle = '#f2f1ec'; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(60,60,64,.55)'; for (let i = 0; i < 15; i++) c.fillRect(50, 60 + i * 19, 500 - 60 * ((i * 5) % 4), 6); }), { roughness: 0.8 }));
  papier.position.set(-0.012, 0, -0.018); papier.rotation.y = 0.12;
  // Tube : corps blanc à bande imprimée, bouchon rouge à stries.
  const tube = new THREE.Group(), blanc = moule('mastic-tube', { color: 0xf1f0ec, map: toile('mastic', 512, 256, (c, W, H) => { c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.fillStyle = '#c8232a'; c.fillRect(0, H * 0.3, W, H * 0.05); c.fillStyle = 'rgba(50,50,54,.7)'; for (let i = 0; i < 5; i++) c.fillRect(W * 0.1, H * (0.42 + 0.08 * i), W * 0.8, H * 0.03); }), roughness: 0.35 }), rouge = moule('mastic-bouchon', { color: 0xc91f2b, roughness: 0.4 });
  const corps = maille(tour(conges([[0, 0], [7.5, 0, 1.5], [7.5, 128, 2], [5, 131, 1], [0, 131]], 3), { seg: 28 }), blanc), bouchon = maille(tour(conges([[0, 129], [8.6, 129, 1], [8, 152, 1.5], [0, 152]], 3), { seg: 48, dr: (a, k, r) => [r > 7 ? 0.35 * Math.sin(24 * a) : 0, 0] }), rouge);
  tube.add(corps, bouchon); tube.rotation.set(0, 0.1, Math.PI / 2); tube.position.set(0.07, 0.0088, 0.008);
  const f1 = maille(geo, film), f2 = maille(dessous, film); f1.renderOrder = 2; f2.renderOrder = 1;
  g.add(f2, papier, tube, f1); g.position.y = y0 * MM;
  return g;
}

export function P01(api) {
  const H = BARIL.hCouvercle * MM, N = RANGEMENT, y5 = BARIL.fond + 4, y6 = y5 + 4 * N.boudin, y7 = y6 + N.feuilles + 1, y9 = y7 + N.sacs + 6, y8 = y9 + 18;
  api.part('1', baril(), [0, 0, 0], { labelAt: [-0.155, 0.2, 0.158] });
  api.part('2', couvercle(), [0, 0.42, 0], { labelAt: [0, H - 0.01, 0] });
  api.part('3', cerceau(), [0, 0.2, 0], { labelAt: [BARIL.rCerceau * MM, H - 0.012, 0] });
  api.part('4', etiquette(), [0, 0, 0.09]);
  for (let i = 0; i < 4; i++) api.part('5', boudin(y5 + i * N.boudin, i * 1.9 + 0.4, 21 + 7 * i), [-0.5, -y5 * MM, 0.1], { noLabel: i < 3 });
  api.part('6', feuilles(y6), [0.56, -y6 * MM, 0.12]);
  api.part('7', sacs(y7), [0.02, -y7 * MM, 0.52], { labelAt: [0.13, y7 * MM, 0.09] });
  api.part('9', sachet(y9), [0.02, -(y7 - 3) * MM, 0.52]);
  const auSol = -y8 + N.feuilles + 1.5; // éclaté : gants posés sur la pile, comme sur la photo
  api.part('8', paireDe(y8, false, 1.52, -14, -10), [0.56, auSol * MM, 0.12], { noLabel: true });
  api.part('8', paireDe(y8, true, 0.8, -14, -18), [0.56, auSol * MM, 0.12]);
  return { view: { dir: [0.2, 0.3, 0.93], section: { axis: 'x', pos: 0.5 } } };
}

export default { P01 };
export const refonte = { date: '2026-12-22', sources: 'Photo du produit (P01), photo du chantier (P02, échelle), feuille de cotes (P03)' };
