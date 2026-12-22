// Extrémité hydraulique (figure 3) : boîte à clapets, clapets à billes, culasses et brides, chemises, pistons.
import * as S from '../../viewer/shapes.js';
import { arrondi, rect, enveloppe, geoCoulee as C, geoTour as T, geoPans, filet, piece, decalque, po } from '../_eau/outils.js';
import { COTE, RELEVE, CY, ZC, CALAGE, xPied } from './cotes.js';
import { BLEU, BLEU_L, CERAMIQUE, FOURREAU } from './matieres.js';

const G = RELEVE.goujon, Q = RELEVE.collecteur, BT = RELEVE.bout, BL = RELEVE.bloc, K = RELEVE.colonne;
/** Goujons d'angle (59) : en haut côté arbre, en bas de l'autre côté (photo de la page 7). */
const ANGLE = [[-4.5, 1.5], [4.5, -1.5]];
const X51 = 0.965; // goujons des couvercles de clapet, devant et derrière l'axe

function boite() {
  const g = [];
  const culasses = ZC.map((z) => [z, CY, 1.42]), gj = G.z.flatMap((z) => [-1, 1].map((s) => [z, CY + s * G.y, 0.27]));
  // Bloc des cylindres : face avant percée des culasses, jupe creuse vers le bâti.
  g.push(C(rect(-BL.z, BL.z, BL.y0, BL.y1, 0.3), BL.x0, 1.5, { axe: 'x', trous: [...culasses, ...gj], r: 0.11 }));
  g.push(C(rect(-BL.z + 0.01, BL.z - 0.01, BL.y0 + 0.01, BL.y1 - 0.01, 0.3), 1.3, BL.x1, { axe: 'x', trous: [rect(-4.9, 4.9, BL.y0 + 0.31, BL.y1 - 0.31, 0.2)], r: 0.08 }));
  // Collecteur de refoulement et ses deux blocs de bout, plus hauts et plus larges, coins de 0,65 po.
  g.push(C(arrondi([[-Q.x, Q.y0, 0.16], [Q.x, Q.y0, 0.16], [Q.x, Q.y1, 0.16], [-Q.x, Q.y1, 0.16]]), -5.5, 5.5, { r: 0.05 }));
  for (const z of ZC) g.push(T([[1.3, Q.y1 - 0.05], [1.3, Q.y1 + 0.02], [1.22, Q.y1 + 0.07], [0.96, Q.y1 + 0.07], [0.96, Q.y1 - 0.05]], { pos: [0, 0, z], seg: 36 }));
  for (const s of [-1, 1]) {
    const c = arrondi([[-BT.x, BT.y0], [BT.x, BT.y0], [BT.x, BT.y1], [-BT.x, BT.y1]], BT.r, 9), z = s > 0 ? [5.3, BT.z] : [-BT.z, -5.3];
    g.push(C(c, ...z, { trous: [[0, COTE.refoulement, 0.66]], r: 0.16, seg: 4, pli: 0.5 }));
  }
  // Colonnes d'aspiration réunies par le bas du bloc, collets et orifices de 1 1/2 po NPT.
  for (const z of ZC) g.push(T([[0.98, K.y0], [K.collet - 0.09, K.y0], [K.collet, K.y0 + 0.09], [K.collet, K.y1 - 0.11], [K.r + 0.03, K.y1], [K.r, K.y1 + 0.05], [K.r, 2.8], [K.r + 0.08, 3.0], [K.r + 0.22, 3.12], [0, 3.12]], { pos: [0, 0, z], seg: 36, pli: 0.7 }));
  g.push(C(rect(-0.85, 0.85, 2.05, 3.2, 0.2), -3, 3, { r: 0.05 }));
  // Nervures de la face avant, entre les culasses (vue éclatée FMC).
  for (const z of [-4.5, -1.5, 1.5, 4.5]) g.push(C(rect(z - 0.33, z + 0.33, 5.95, 6.95, 0.28), BL.x0 - 0.13, BL.x0 + 0.1, { axe: 'x', r: 0.1 }));
  const o = S.group(piece(BLEU, g));
  // Intérieur taraudé des trois aspirations.
  o.add(piece('castIron', ZC.map((z) => T([[0.9, 3.05], [0.9, 2.1], ...filet(0.985, 0, 0.82, 1 / 11.5).map(([r, y]) => [r, 2.1 - y]), [0.99, K.y0 + 0.01]], { pos: [0, 0, z], seg: 24, pli: 0.2 })), ZC.map((z) => T([[0, 3.04], [0.95, 3.04]], { pos: [0, 0, z], seg: 28 }))));
  // Marquage blanc du collecteur (photo de la page 7), lu depuis les culasses.
  const t = decalque('bean-collecteur', 10.2, 1.5, (c) => {
    c.fillStyle = 'rgba(240,244,248,.95)'; c.textAlign = 'center'; c.font = '700 .74px "Myriad Pro", Arial, Helvetica, sans-serif';
    c.fillText('AMERICAN', 2.75, 0.68, 4.2); c.fillText('MANUFACTURING', 2.75, 1.38, 4.6);
    c.font = '400 .33px "Myriad Pro", Arial, Helvetica, sans-serif'; c.fillText('www.american-manufacturing.com', 7.7, 0.5, 4.3);
  });
  t.rotation.y = -Math.PI / 2; t.position.set(...po(-Q.x - 0.006, 8.18, 0)); o.add(t);
  // En dernier : les deux orifices de refoulement, 1 po NPT (le contrôle les lit là). Taraudage en anneau plein, son dehors
  // noyé dans le bloc : au ras de l'arrondi de l'orifice, on en voyait l'envers.
  for (const s of [-1, 1]) {
    const f = filet(0.575, 0, 0.69, 1 / 11.5).map(([r, y]) => [r + 0.045, y]);
    o.add(piece('castIron', T([[0, 0.72], [0.6, 0.72], ...f.reverse(), [0.67, 0], [0.7, 0], [0.7, 0.74], [0, 0.74]], { axe: s > 0 ? '-z' : 'z', pos: [0, COTE.refoulement, s * BT.z], seg: 30, pli: 0.2 })));
  }
  o.userData.hasInterior = true;
  return o;
}

/** Siège à cage (figure 3) : cône emmanché, quatre doigts autour de la bille. y : bas du siège. */
function siege(z, y) {
  const a = [T([[0.39, 0], [0.55, 0], [0.61, 0.62], [0.6, 0.66], [0.47, 0.66], [0.39, 0.5], [0.39, 0]], { pos: [0, y, z], seg: 22 })];
  for (let i = 0; i < 4; i++) { const t = (i / 4) * 2 * Math.PI + Math.PI / 4; a.push(C(rect(-0.13, 0.13, 0.62, 1.12, 0.05), 0.48, 0.6, { axe: 'x', r: 0 }).rotateY(t).translate(0, y, z)); }
  return piece('inox', a);
}
/** Goujon 1/2-13 : lisse au milieu, fileté aux bouts, axe x (vers l'avant) ou y. */
function goujon(a, b, axe, pos) {
  // Un seul bout fileté se voit (sous l'écrou) ; l'autre est vissé dans la fonte. Entre les deux, le corps lisse de la photo.
  const r = 0.25, L = b - a, f0 = 0.66, f = filet(r, 0.04, f0, 1 / 13).map(([q, y]) => [q === r ? r : r - 0.034, y]);
  const g = T([[0, L], [r - 0.012, L], [r - 0.012, f0 + 0.03], ...f.reverse(), [r - 0.06, 0], [0, 0]].map(([q, y]) => [q, L - y]), { axe: axe === 'y' ? 'y' : '-x', pos: [0, 0, 0], seg: 18, pli: 0.55 });
  return piece(BLEU_L, axe === 'y' ? g.translate(pos[0], a, pos[2]) : g.translate(b, pos[1], pos[2]));
}
/** Écrou 1/2-13 chanfreiné. */
const ecrou = (axe, pos, h = 0.437) => piece(BLEU_L, geoPans(0.75, 0, h, { axe, pos }));

/** Bride de couvercle de clapet (51) : deux bossages ronds, voûte entre eux, pied en V au milieu (photo, figure 3). */
function brideClapet(z) {
  const y0 = 9.75, y1 = 10.7, g = [];
  for (const s of [-1, 1]) g.push(T([[0.27, y0], [0.5, y0], [0.55, y0 + 0.05], [0.55, y1 - 0.06], [0.49, y1], [0.27, y1], [0.27, y0]], { pos: [s * X51, 0, z], seg: 32 }));
  g.push(C(arrondi([[-1, 10.62, 0.1], [1, 10.62, 0.1], [1, 9.98, 0.1], [0.34, 9.52, 0.12], [-0.34, 9.52, 0.12], [-1, 9.98, 0.1]]), z - 0.36, z + 0.36, { r: 0.1 }));
  return piece(BLEU, g);
}
/** Bride de culasse (57) : barre en diagonale, du goujon bas vers le goujon haut voisin côté borgne (photo). */
function brideCulasse(z) {
  const L = Math.hypot(3, 3) / 2, g = [];
  for (const s of [-1, 1]) g.push(T([[0.27, 0], [0.55, 0], [0.62, 0.07], [0.62, 1.06], [0.55, 1.13], [0.27, 1.13], [0.27, 0]], { axe: 'x', pos: [-3.2, 0, s * L], seg: 34 }));
  // Corps à face avant plane et dos en V qui appuie au centre de la culasse.
  g.push(C(arrondi([[-3.13, -L], [-3.13, L], [-2.12, L], [-1.52, 0.35, 0.12], [-1.52, -0.35, 0.12], [-2.12, -L]]), -0.5, 0.5, { axe: 'y', r: 0.1 }));
  const m = piece(BLEU, g.map((q) => q.rotateX(-Math.PI / 4))); // +Z local → +Z, +Y
  m.position.set(...po(0, CY, z)); return m;
}

export function P03(api) {
  const vu = new Set(), put = (r, o, e) => { api.part(r, o, e, { noLabel: vu.has(r) }); vu.add(r); };
  put('38', boite(), [0, 0, 0]);
  ZC.forEach((z, i) => {
    const e = (z / 3) * 0.02;
    // Clapets : aspiration en bas, refoulement en haut (figure 3).
    for (const [y, up] of [[2.77, -1], [6.57, 1]]) {
      put('39', siege(z, y), [0, up > 0 ? 0.13 : -0.12, e]);
      put('62', S.ball((RELEVE.bille / 2) * 0.0254, 'inox', { pos: po(0, y + 0.76, z) }), [0, up > 0 ? 0.17 : -0.17, e]);
    }
    put('50', piece('rubber', T([[0.7, 8.98], [0.95, 8.98], [0.95, 9.04], [0.7, 9.04], [0.7, 8.98]], { pos: [0, 0, z] })), [0, 0.2, e]);
    put('49', piece(BLEU_L, T([[0, 7.95], [0.46, 7.95], [0.5, 7.99], [0.5, 9.04], [0.93, 9.04], [0.93, 9.24], [0.86, 9.27], [0.86, 9.34], [0.95, 9.37], [0.95, 9.51], [0.9, 9.55], [0, 9.55]], { pos: [0, 0, z], seg: 40 })), [0, 0.24, e]);
    put('51', brideClapet(z), [0, 0.3, e]);
    for (const s of [-1, 1]) { put('52', goujon(8.7, COTE.haut, 'y', [s * X51, 0, z]), [0, 0.07, e]); put('53', ecrou('y', [s * X51, 10.7, z]), [0, 0.35, e]); }
    // Bouchons de la face avant, vis-à-vis des sièges.
    for (const [x, y] of [[-1.455, 7.3], [-1.33, 3.42]]) put('47', piece(BLEU_L, geoPans(0.5, 0, 0.24, { axe: '-x', pos: [x - 0.02, y, z] }), T([[0, -0.4], [0.24, -0.4], ...filet(0.26, -0.38, 0, 1 / 18, 0.01), [0, 0.02]], { axe: '-x', pos: [x, y, z], seg: 10 })), [-0.05, 0, e]);
    // Culasse : plateau, joint, corps qui entre jusqu'aux clapets ; bride.
    put('55', piece('rubber', T([[1.0, -1.0], [1.38, -1.0], [1.38, -0.94], [1.0, -0.94], [1.0, -1.0]], { axe: 'x', pos: [0, CY, z], seg: 40 })), [-0.13, 0, e]);
    put('54', piece(BLEU_L, T([[0, -1.52], [1.3, -1.52], [1.37, -1.46], [1.37, -1.38], [1.32, -1.35], [1.32, -1.3], [1.37, -1.27], [1.37, -0.98], [0.96, -0.98], [0.96, 0.33], [0.88, 0.42], [0, 0.42]], { axe: 'x', pos: [0, CY, z], seg: 44 })), [-0.18, 0, e]);
    put('57', brideCulasse(z), [-0.27, 0, e]);
    // Chemise : céramique emmanchée dans un fourreau d'acier renflé au milieu (figure 3, deux hachures), et joints.
    const H = RELEVE.chemise;
    const ch = { axe: 'x', pos: [0, CY, z], seg: 48 }, ri = 1.25, rm = H.ro - 0.045;
    put('56', S.group(piece(CERAMIQUE, T([[1.125, H.x0 + 0.05], [1.175, H.x0], [ri, H.x0], [ri, H.x1], [1.175, H.x1], [1.125, H.x1 - 0.05], [1.125, H.x0 + 0.05]], ch)),
      piece(FOURREAU, T([[ri, H.x0], [rm, H.x0], [rm, 1.52], [H.ro, 1.55], [H.ro, 3.4], [rm, 3.43], [rm, H.x1], [ri, H.x1]], ch))), [0.13, 0, e]);
    for (const [x, d] of [[H.x0 - 0.06, 0.09], [H.x1, 0.17]]) put('46', piece('copper', T([[1.13, x], [1.37, x], [1.37, x + 0.06], [1.13, x + 0.06], [1.13, x]], { axe: 'x', pos: [0, CY, z], seg: 44 })), [d, 0, e]);
    // Piston : épaulement de la tige à 5,63 po de l'axe de pied (figure 2B), pièces mesurées sur la figure 3.
    const X = xPied(CALAGE[i]) - 5.63, p = { axe: 'x', pos: [X, CY, z], seg: 36 }, r2 = COTE.alesage / 2;
    put('60', piece('steel', T([[0.32, -0.12], [0.44, -0.12], [0.44, 0], [0.32, 0], [0.32, -0.12]], p)), [0.33, 0, e]);
    put('45', S.at(S.torus(0.281 * 0.0254, 0.031 * 0.0254, 'rubber', { axis: 'x' }), po(X - 0.15, CY, z)), [0.31, 0, e]);
    put('41', piece('steel', T([[0.255, -1.8], [0.38, -1.8], [0.38, -0.95], [0.86, -0.5], [1.06, -0.5], [1.06, -0.42], [0.98, -0.4], [0.98, -0.3], [0.86, -0.3], [0.86, -0.13], [0.255, -0.13], [0.255, -1.8]], p)), [0.29, 0, e]);
    put('40', piece('rubber', T([[0.4, -0.95], [0.6, -1.12], [0.86, -1.3], [r2 - 0.05, -1.46], [r2, -1.42], [r2, -0.95], [1.06, -0.52], [0.88, -0.52], [0.4, -0.95]], { ...p, seg: 44, pli: 0.8 })), [0.25, 0, e]);
    put('44', piece('steel', T([[0.4, -1.12], [0.72, -1.12], [0.72, -1.05], [0.5, -0.92], [0.4, -0.92], [0.4, -1.12]], p)), [0.22, 0, e]);
    const g43 = [T([[0.4, -1.5], [0.72, -1.5], [0.75, -1.47], [0.75, -1.12], [0.4, -1.12], [0.4, -1.5]], p)];
    for (let k = 0; k < 4; k++) g43.push(C(enveloppe([[0, 0.66, 0.09], [0, 0.6, 0.09]], 12).map(([a, b]) => [a * 2.2, b]), -2.05, -1.48, { axe: 'x', r: 0.02, seg: 1 }).rotateX((k * Math.PI) / 2).translate(X, CY, z));
    put('43', piece('steel', g43), [0.19, 0, e]);
    put('42', piece('steel', geoPans(0.75, -2.17, -1.8, { axe: 'x', pos: [X, CY, z] })), [0.16, 0, e]);
  });
  // Goujons de culasse et goujons d'angle, écrous.
  for (const z of G.z) for (const s of [-1, 1]) {
    const an = ANGLE.some(([a, b]) => a === z && b === s * G.y), y = CY + s * G.y;
    const x0 = an ? -1.95 : RELEVE.avant;
    put(an ? '59' : '58', goujon(x0, 4.7, 'x', [0, y, z]), [an ? -0.1 : -0.33, 0, 0]);
    if (an) put('61', ecrou('-x', [BL.x0 - 0.13 * (s > 0), y, z]), [-0.14, 0, 0]); else put('61', ecrou('-x', [-3.2, y, z]), [-0.4, 0, 0]);
  }
  // Deux aspirations bouchées sur trois (photo : celle du milieu reste ouverte), bouchons à tête carrée.
  for (const z of [-3, 3]) put('48', piece(BLEU_L, geoPans(1.36, 0.62, 1.1, { n: 4, pos: [0, 0, z], tourne: 0.35 }), T([[0, 1.06], [0.84, 1.06], ...filet(0.93, 1.1, 1.7, 1 / 11.5, 0.03), [0, 1.7]], { pos: [0, 0, z], seg: 24, pli: 0.2 })), [0, -0.1, 0]);
  return { view: { dir: [-1, 0.5, -0.75] } };
}
