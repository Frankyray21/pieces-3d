// Extrémité mécanique (figures 2A et 2B) : vilebrequin à excentriques et roue, arbre à pignon, bielles, crosses,
// garnitures de tige, paliers, couvercle arrière embouti.
import * as THREE from 'three';
import * as S from '../../viewer/shapes.js';
import { IN, arrondi, rect, cercle, enveloppe, geoCoulee as C, geoTour as T, geoPans, geoVis, enPouces, filet, piece, retourner, decalque, po } from '../_eau/outils.js';
import { COTE, RELEVE, CY, XV, AR, ZC, DENTURE, BIELLE, PALIER, BOITIER, FACE_ENTRAINEMENT, NEZ, CALAGE, maneton, xPied, rad } from './cotes.js';
import { bati, X_AVANT } from './bati.js';
import { mat, withFinish } from '../../viewer/materials.js';
import { BLEU, BLEU_L, PAPIER } from './matieres.js';
const PLAQUE = withFinish(mat('zinc').clone(), 'machined', { tint: 0.03 }); PLAQUE.name = 'bean-plaque-alu'; PLAQUE.color.set(0xd3d7dc); PLAQUE.roughness = 0.5; PLAQUE.metalness = 0.35; PLAQUE.userData.patine = { crasse: 0.3 };

const B = RELEVE.bati, ZROUE = -1.5, X1 = B.x1;

function vilebrequin() {
  const g = [], ec = CALAGE.map(maneton), z = (r, a, b, x = XV, y = CY) => T([[0, a], [r - 0.04, a], [r, a + 0.04], [r, b - 0.04], [r - 0.04, b], [0, b]], { axe: 'z', pos: [x, y, 0], seg: 44 });
  ZC.forEach((c, i) => g.push(z(COTE.maneton / 2, c - 0.66, c + 0.66, ...ec[i])));
  // Flasque du côté borgne, d'un excentrique à l'autre (figure 2A) ; épaulements et tourillons.
  g.push(C(enveloppe([[...ec[1], 1.5], [...ec[2], 1.5], [XV, CY, 1.2]]), 0.66, 2.34, { r: 0.12 }));
  g.push(z(1.6, -3.95, -3.6), z(1.6, 3.6, 3.95), z(0.78, -4.98, -3.9), z(0.78, 3.9, 4.98), z(1.5, -2.34, -0.66));
  const roue = S.gear((DENTURE.roue - 0.125) * IN, (DENTURE.roue + 0.1) * IN, DENTURE.z2, DENTURE.largeur * IN, 'steel', { axis: 'z', pos: po(XV, CY, ZROUE) });
  return S.group(piece('steel', g), piece('darkSteel', enPouces(roue)));
}
function arbre() {
  const r = AR.d / 2, w = AR.clavette.w, L = AR.clavette.len;
  // Bout clavetée : disque entaillé, extrudé sur la longueur de la rainure ; centre d'usinage au bout.
  const ent = []; const a0 = Math.asin(w / 2 / r);
  for (let i = 0; i <= 44; i++) { const a = a0 + ((2 * Math.PI - 2 * a0) * i) / 44; ent.push([r * Math.cos(a), r * Math.sin(a)]); }
  ent.push([r - w / 2, -w / 2], [r - w / 2, w / 2]);
  const g = [C(ent.map(([x, y]) => [x + AR.x, y + AR.y]), -AR.bout, -AR.bout + L, { trous: [[AR.x, AR.y, 0.12]], r: 0.045, seg: 2 })];
  const z0 = -AR.bout + L - 0.001;
  g.push(T([[0, z0], [r, z0], [r, -5.55], [0.68, -5.5], [0.68, -4.8], [0.78, -4.75], [0.78, -2.1], [0, -2.1]], { axe: 'z', pos: [AR.x, AR.y, 0], seg: 40 }));
  g.push(T([[0, -0.9], [0.78, -0.9], [0.78, 4.75], [0.68, 4.8], [0.68, 5.46], [0, 5.46]], { axe: 'z', pos: [AR.x, AR.y, 0], seg: 40 }));
  const pig = S.gear((DENTURE.pignon - 0.125) * IN, (DENTURE.pignon + 0.1) * IN, DENTURE.z1, 1.25 * IN, 'steel', { axis: 'z', pos: po(AR.x, AR.y, ZROUE) });
  return S.group(piece('steel', g, enPouces(pig)), piece('steel', T([[0, 0.3], [0.05, 0.27], [0.121, 0.13], [0.121, 0.02]], { axe: 'z', pos: [AR.x, AR.y, -AR.bout], seg: 20 })));
}
/** Bielle dans son repère : maneton à l'origine, pied vers −X, puis posée. */
function bielle(z, i) {
  const g = [C(cercle(0, 0, 1.86, 48), -0.6, 0.6, { trous: [[0, 0, 1.505]], r: 0.06, seg: 1 }), C(cercle(-BIELLE, 0, 0.8, 32), -0.52, 0.52, { trous: [[-BIELLE, 0, 0.51]], r: 0.05, seg: 1 })];
  g.push(C([[-1.75, 0.66], [-5.05, 0.5], [-5.05, -0.5], [-1.75, -0.66]], -0.24, 0.24, { r: 0.05, seg: 1 }));
  for (const s of [-1, 1]) {
    g.push(C(s > 0 ? [[-1.75, 0.45], [-1.75, 0.66], [-5.05, 0.5], [-5.05, 0.33]] : [[-1.75, -0.45], [-5.05, -0.33], [-5.05, -0.5], [-1.75, -0.66]], -0.42, 0.42, { r: 0.04, seg: 1 }));
    g.push(C(arrondi([[-1.05, s * 1.35], [1.2, s * 1.35], [1.2, s * 2.42], [-1.05, s * 2.42]], 0.18), -0.5, 0.5, { r: 0.05, seg: 1 }));
  }
  const v = [-1, 1].flatMap((s) => [geoTour1(0.219, -1.2, 1.75, s * 2.12), geoPans(0.625, -1.32, -1.05, { axe: 'x', pos: [0, s * 2.12, 0] }), geoPans(0.625, 1.2, 1.58, { axe: 'x', pos: [0, s * 2.12, 0] })]);
  const o = S.group(piece('castIron', g), piece('steel', v)), [x, y] = maneton(CALAGE[i]), p = xPied(CALAGE[i]);
  o.position.set(...po(x, y, z)); o.rotation.z = Math.atan2(y - CY, x - p);
  return S.group(o);
}
const geoTour1 = (r, a, b, y) => T([[0, a], [r, a], [r, b], [0, b]], { axe: 'x', pos: [0, y, 0], seg: 14 });
function coussinet(z, i) {
  const [x, y] = maneton(CALAGE[i]), r = COTE.maneton / 2;
  return piece('brass', T([[r, -0.58], [r + 0.065, -0.58], [r + 0.065, 0.58], [r, 0.58], [r, -0.58]], { axe: 'z', pos: [x, y, z], seg: 48 }));
}
/** Crosse et tige (figure 2B) : fût de Ø 2,75 po ouvert vers la bielle, tige de 3/4 po, bout fileté de 1/2 po. */
function crosse(z, i) {
  const x = xPied(CALAGE[i]), R = COTE.crosse / 2, p = { axe: 'x', pos: [x, CY, z], seg: 44 };
  return S.group(
    piece('castIron', T([[0, -1.47], [R - 0.05, -1.47], [R, -1.42], [R, 0.88], [1.17, 0.88], [1.17, -0.93], [0, -0.93]], p)),
    piece('chrome', T([[0, -5.63], [0.34, -5.63], [0.375, -5.59], [0.375, -1.47], [0, -1.47]], { ...p, seg: 28 })),
    piece('steel', T([[0, -7.86], [0.2, -7.86], ...filet(0.25, -7.81, -7.1), [0.25, -7.05], [0.25, -5.62], [0, -5.62]], { ...p, seg: 20 })),
  );
}

/** Contours des brides de palier et d'arbre (figure 7) : bossages des vis tangents au corps rond. */
const bridePalier = (r = 0.42, R = 2.36) => enveloppe([[XV, CY, R], ...PALIER.angles.map((a) => [XV + PALIER.r * Math.cos(rad(a)), CY + PALIER.r * Math.sin(rad(a)), r])]).filter((p) => p[0] < B.bride - 0.03);
const brideArbre = (r = 0.4, R = 1.32) => enveloppe([[AR.x, AR.y, R], ...BOITIER.angles.map((a) => [AR.x + BOITIER.r * Math.cos(rad(a)), AR.y + BOITIER.r * Math.sin(rad(a)), r])]);
const cote = (s, a, b) => (s > 0 ? [a, b] : [-b, -a]);

function boitierPalier(s) {
  const z0 = B.z + PALIER.jeu, z1 = z0 + PALIER.bride, axe = s > 0 ? 'z' : '-z';
  return S.group(piece(BLEU, C(bridePalier(), ...cote(s, z0, z1), { r: 0.06, seg: 2 }),
    PALIER.angles.map((a) => T([[0, z1 - 0.02], [0.38, z1 - 0.02], [0.36, z1 + 0.03], [0, z1 + 0.03]], { axe, pos: [XV + PALIER.r * Math.cos(rad(a)), CY + PALIER.r * Math.sin(rad(a)), 0], seg: 24 }))),
  piece('castIron', T([[1.72, 4.14], [1.95, 4.14], [1.95, z0 + 0.02], [0, z0 + 0.02], [0, 5.3], [1.5, 5.3], [1.72, 5.05], [1.72, 4.14]], { axe, pos: [XV, CY, 0], seg: 40 })));
}
function boitierArbre(s) {
  const z0 = B.z + BOITIER.joint, z1 = FACE_ENTRAINEMENT, axe = s > 0 ? 'z' : '-z', pos = [AR.x, AR.y, 0], trou = 0.62;
  const g = [C(brideArbre(), ...cote(s, z0, z1), { trous: s < 0 ? [[AR.x, AR.y, trou]] : [], r: 0.06, seg: 2 })];
  if (s < 0) g.push(T([[1.2, z1 - 0.03], [1.2, z1 + 0.02], [1.14, z1 + 0.06], [1.12, z1 + 0.14], [1.06, z1 + 0.19], [0.9, z1 + 0.19], [0.84, z1 + 0.23], [0.83, NEZ - 0.05], [0.78, NEZ], [trou, NEZ], [trou, z0]], { axe, pos, seg: 44, pli: 0.55 }));
  else g.push(T([[1.05, z1 - 0.02], [0.92, z1 + 0.09], [0.8, z1 + 0.13], [0, z1 + 0.13]], { axe, pos, seg: 40, pli: 0.55 }));
  const o = S.group(piece(BLEU, g));
  if (s < 0) o.add(piece('rubber', T([[0.565, NEZ - 0.12], [trou + 0.005, NEZ - 0.12], [trou + 0.005, NEZ - 0.03], [0.565, NEZ - 0.06]], { axe, pos, seg: 32 })));
  return o;
}
const joint = (pts, s, a, b, trou, m) => piece(m, C(pts, ...cote(s, a, b), { trous: [trou], r: 0 }));

/** Couvercle arrière (15) : tôle emboutie, bombée en hauteur (figure 2B), arrondie aux deux bouts (figure 2A). */
const PROFIL = [[1.45, 0], [2.02, 0.17], [2.6, 0.36], [2.9, 0.77], [3.9, 0.77], [5.25, 0.77], [6.66, 0.64], [8.03, 0.31], [9.04, 0]];
const COURBE = new THREE.CatmullRomCurve3(PROFIL.map(([y, x]) => new THREE.Vector3(y, x, 0)), false, 'centripetal').getSpacedPoints(300);
const FOND = COTE.long + RELEVE.avant, TC = 0.13, X0 = X1 + 0.03; // fond de l'embouti : 23,219 po hors tout
const bombe = (y) => { let i = 1; while (i < 300 && COURBE[i].x < y) i++; const a = COURBE[i - 1], b = COURBE[i], t = (y - a.x) / (b.x - a.x || 1); return Math.max(0, Math.min(0.77, a.y + (b.y - a.y) * t)); };
const lisse = (t) => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u); };
function couvercle() {
  const nz = 36, ny = 32, xs = X0 + TC, k = (FOND - xs) / 0.77;
  const nappe = (dx) => {
    const P = [], I = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nz; i++) {
      const y = 1.45 + (7.59 * j) / ny, u = (i / nz) * 2 - 1, z = 5.1 * Math.sign(u) * (1 - (1 - Math.abs(u)) ** 1.6);
      P.push(xs + 0.002 + dx + k * bombe(y) * lisse((5.1 - Math.abs(z)) / 0.95), y, z);
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nz; i++) { const a = j * (nz + 1) + i, b = a + 1, c = a + nz + 1, d = c + 1; I.push(a, d, b, a, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    return g.toNonIndexed();
  };
  const g = [C(rect(-5.85, 5.85, 0.26, 10.28, 0.45), X0, xs, { axe: 'x', trous: [rect(-4.8, 4.8, 1.7, 8.8, 0.4)], r: 0.04, seg: 2 }), nappe(0), retourner(nappe(-0.11))];
  // Bossage soudé du robinet de niveau.
  g.push(T([[0, FOND - 0.05], [0.5, FOND - 0.05], [0.5, FOND - 0.02], [0.46, FOND - 0.001], [0, FOND - 0.001]], { axe: 'x', pos: [0, 3.37, 2.6], seg: 30 }));
  return piece(BLEU_L, g);
}
const VIS_COUVERCLE = [...[-3, 0, 3].flatMap((z) => [[z, 9.98], [z, 0.55]]), ...[-5.42, 5.42].flatMap((z) => [[z, 9.3], [z, 6.6], [z, 3.95], [z, 1.22]])];
function robinet() {
  const p = { axe: 'x', pos: [0, 3.37, 2.6] }, x = FOND - 0.02;
  return piece('brass', geoPans(0.42, x, x + 0.26, p), T([[0, x + 0.26], [0.13, x + 0.26], [0.14, x + 0.36], [0.22, x + 0.44], [0.25, x + 0.56], [0.22, x + 0.68], [0.13, x + 0.76], [0.1, x + 0.95], [0.13, x + 1.0], [0.13, x + 1.08], [0.08, x + 1.12], [0, x + 1.12]], { ...p, seg: 24, pli: 0.6 }),
    T([[0, 2.98], [0.07, 2.98], [0.07, 3.05], [0.11, 3.08], [0.11, 3.66], [0.08, 3.7], [0, 3.7]], { pos: [x + 0.56, 0, 2.6], seg: 16 }),
    C(arrondi([[x + 0.5, 3.68], [x + 0.62, 3.68], [x + 0.72, 3.84], [x + 1.04, 3.86], [x + 1.04, 3.95], [x + 0.6, 3.95]], 0.04), 2.53, 2.67, { r: 0.03, seg: 2 }));
}
/** Bouchon de remplissage (photo) : chapeau bombé à bord rond, plus large que la goulotte, au-dessus d'un col fileté. */
function bouchon() {
  const p = { pos: [XV - 0.03, 0, 0], seg: 48 };
  return piece(BLEU_L, T([[0, 10.52], [1.16, 10.52], [1.24, 10.55], [1.28, 10.63], [1.28, 10.72], [1.25, 10.81], [1.17, 10.88], [1.0, 10.935], [0.6, 10.98], [0, 11]], { ...p, pli: 0.9 }), T([[0, 9.9], ...filet(0.88, 9.95, 10.54, 1 / 8), [0, 10.54]], p));
}

export function P02(api, opts = {}) {
  const vu = new Set(), put = (r, o, e) => { api.part(r, o, e, { noLabel: vu.has(r) }); vu.add(r); };
  put('1', bati(), [0, 0, 0]);
  put('2', vilebrequin(), [0.62, 0, 0]);
  put('3', arbre(), [0, 0.02, -0.5]);
  const K = AR.clavette;
  put('26', piece('steel', C(rect(AR.x + AR.d / 2 - K.w / 2, AR.x + AR.d / 2 + K.w / 2, AR.y - K.w / 2, AR.y + K.w / 2), -AR.bout + 0.05, -AR.bout + K.len - 0.05, { r: 0.015, seg: 1 })), [0.05, 0.05, -0.5]);
  ZC.forEach((z, i) => {
    const e = (z / 3) * 0.04, x = xPied(CALAGE[i]), p = { axe: 'x', pos: [0, CY, z], seg: 32 };
    put('4', bielle(z, i), [0.62, 0, e]);
    put('5', coussinet(z, i), [0.62, -0.18, e]);
    put('6', S.cyl((COTE.axePied / 2) * IN, 2.3 * IN, 'chrome', { axis: 'z', seg: 28, pos: po(x, CY, z) }), [0.5, 0.2, e]);
    put('30', piece('blackOxide', T([[0, 0], [0.156, 0], [0.156, 0.5], [0, 0.5]], { axe: 'x', pos: [x - 1.2, CY, z + 0.95], seg: 12 })), [0.42, -0.12, e]);
    put('7', crosse(z, i), [0.38, 0, e]);
    // Garniture de tige : porte-joint, deux joints à lèvre, écrou à créneaux, joint plat (coupe 2B).
    put('8', piece('steel', T([[0.66, 5.68], [0.92, 5.68], [0.98, 5.74], [0.98, 6.6], [0.5, 6.6], [0.5, 6.3], [0.66, 6.25], [0.66, 5.68]], p)), [0, 0.2, e]);
    for (const [a, d] of [[5.7, -0.02], [6.0, 0.02]]) put('9', piece('rubber', T([[0.38, a], [0.65, a], [0.65, a + 0.24], [0.52, a + 0.24], [0.5, a + 0.1], [0.38, a + 0.06], [0.38, a]], p)), [d, 0.27, e]);
    const g10 = [T([[0.42, 5.42], [0.98, 5.42], [1.02, 5.46], [1.02, 5.64], [0.98, 5.68], [0.42, 5.68], [0.42, 5.42]], p)];
    for (let k = 0; k < 12; k++) g10.push(C(rect(-0.13, 0.13, 0.98, 1.09), 5.44, 5.66, { axe: 'x', r: 0.02, seg: 1 }).rotateX((k * Math.PI) / 6).translate(0, CY, z));
    put('10', piece('brass', g10), [-0.06, 0.2, e]);
    put('11', piece(PAPIER, T([[0.5, 6.6], [0.98, 6.6], [0.98, 6.66], [0.5, 6.66], [0.5, 6.6]], p)), [-0.03, 0.14, e]);
    const pg = { pos: [6.37, 0, z], seg: 20 };
    put('22', S.group(piece('brass', T([[0, 6.3], [0.1, 6.3], [0.1, 7.0], [0, 7.0]], pg)),
      piece(BLEU_L, geoPans(0.4375, 6.99, 7.16, { pos: [6.37, 0, z], tourne: 0.3 + 1.9 * i })),
      piece('zinc', T([[0, 7.12], [0.15, 7.12], [0.15, 7.17], [0.115, 7.2], [0.1, 7.27], [0.075, 7.29], [0.075, 7.32], [0.125, 7.36], [0.13, 7.39], [0.09, 7.44], [0.04, 7.455], [0.035, 7.44], [0, 7.44]], { ...pg, pli: 0.8 }))), [0, 0.35, e]);
  });
  let n = 0;
  for (const s of [-1, 1]) {
    const axe = s > 0 ? 'z' : '-z', f = [0, 0, s * 0.3], zp = B.z + PALIER.jeu + PALIER.bride;
    put('12', boitierPalier(s), f);
    put('14', joint(bridePalier(0.35, 2.28), s, B.z, B.z + 0.015, [XV, CY, 1.96], PAPIER), [0, 0, s * 0.2]);
    // Cinq cales au total : trois d'un côté, deux de l'autre (répartition supposée).
    for (let k = 0; k < (s < 0 ? 3 : 2); k++, n++) put('13', joint(bridePalier(0.35, 2.28), s, B.z + 0.016 + k * 0.014, B.z + 0.028 + k * 0.014, [XV, CY, 1.96], 'brass'), [0, 0, s * (0.23 + k * 0.012)]);
    const pal = { axe, pos: [XV, CY, 0], seg: 40 };
    put('24', piece('steel', T([[1.42, 4.2], [1.71, 4.2], [1.71, 4.9], [1.3, 4.9], [1.42, 4.2]], pal)), [0, 0, s * 0.42]);
    const g23 = [T([[0.79, 4.02], [1.02, 4.02], [0.95, 4.95], [0.79, 4.95], [0.79, 4.02]], pal)];
    for (let k = 0; k < 16; k++) g23.push(T([[0, 4.2], [0.17, 4.2], [0.14, 4.86], [0, 4.86]], { axe, pos: [1.19, 0, 0], seg: 10 }).rotateZ((k * Math.PI) / 8).translate(XV, CY, 0));
    put('23', piece('steel', g23), [0, 0, s * 0.5]);
    put('34', piece(BLEU_L, geoVis(0.5, 0.75, axe, [XV, CY, s * zp])), [0, 0, s * 0.36]);
    for (const a of PALIER.angles) put('27', piece(BLEU_L, geoVis(0.375, 0.75, axe, [XV + PALIER.r * Math.cos(rad(a)), CY + PALIER.r * Math.sin(rad(a)), s * (zp + 0.03)])), [0, 0, s * 0.36]);
    put(s < 0 ? '17' : '18', boitierArbre(s), f);
    put('20', joint(brideArbre(0.33, 1.25), s, B.z, B.z + BOITIER.joint, [AR.x, AR.y, 1.22], PAPIER), [0, 0, s * 0.22]);
    put('25', S.bearing(1.22 * IN, 0.69 * IN, 0.64 * IN, 'steel', { axis: 'z', pos: po(AR.x, AR.y, s * 5.14) }), [0, 0, s * 0.42]);
    // Option entrainement : sur le tube à l'eau, les vis de la cloche remplacent les trois vis du côté de l'arbre.
    if (!(opts.entrainement && s < 0)) for (const a of BOITIER.angles) put('27', piece(BLEU_L, geoVis(0.375, 0.75, axe, [AR.x + BOITIER.r * Math.cos(rad(a)), AR.y + BOITIER.r * Math.sin(rad(a)), s * FACE_ENTRAINEMENT])), [0, 0, s * 0.36]);
    put('32', piece(BLEU_L, geoPans(0.56, B.z, B.z + 0.3, { n: 4, axe, pos: [16.85, 1.38, 0] }), T([[0, B.z - 0.2], [0.42, B.z - 0.2], [0.42, B.z + 0.06], [0, B.z + 0.06]], { axe, pos: [16.85, 1.38, 0], seg: 24 })), [0, -0.05, s * 0.15]);
  }
  put('16', piece(PAPIER, C(rect(-5.8, 5.8, 0.31, 10.23, 0.45), X1, X0, { axe: 'x', trous: [rect(-4.95, 4.95, 0.95, 9.5, 0.5)], r: 0 })), [0.2, 0, 0]);
  put('15', couvercle(), [0.3, 0, 0]);
  for (const [z, y] of VIS_COUVERCLE) put('29', piece(BLEU_L, geoVis(0.375, 0.5, 'x', [X0 + TC, y, z])), [0.4, 0, 0]);
  put('19', robinet(), [0.42, 0, 0]);
  put('33', bouchon(), [0, 0.2, 0]);
  const g31 = C(rect(4.11, 5.82, -3.98, 3.98, 0.1), 7.3, 7.37, { axe: 'y', r: 0.02, seg: 2 }).applyMatrix4(new THREE.Matrix4().set(1, 0, 0, 0, 0.045, 1, 0, -0.045 * 3.99, 0, 0, 1, 0, 0, 0, 0, 1));
  put('31', piece(BLEU_L, g31), [0, 0.42, 0]);
  // Plaque signalétique et ses deux vis, sur la paroi avant du carter (repères 21 et 28 de la figure 2B, photo page 7).
  // Aluminium gravé ; seuls le nom du fabricant et le modèle, écrits au manuel, sont repris : le reste est illisible sur la photo.
  const pl = piece(PLAQUE, C(rect(-2.25, 2.25, 7.3, 9.05, 0.07), X_AVANT - 0.05, X_AVANT, { axe: 'x', r: 0.012, seg: 1 }));
  const tx = decalque('bean-plaque', 4.4, 1.65, (c) => {
    c.strokeStyle = c.fillStyle = 'rgba(24,27,33,.9)'; c.lineWidth = 0.014; c.textAlign = 'center';
    c.strokeRect(0.08, 0.08, 4.24, 1.49);
    c.font = '700 .25px Arial, Helvetica, sans-serif'; c.fillText('AMERICAN MANUFACTURING', 2.2, 0.39, 3.5);
    c.font = '600 .15px Arial, Helvetica, sans-serif'; c.fillText('ST. JOSEPH, MINNESOTA', 2.2, 0.6, 2.4);
    c.font = '700 .3px Arial, Helvetica, sans-serif'; c.fillText('AL0918B', 1.12, 1.24);
    // Cases gravées, laissées vides : ce qu'elles portent est illisible sur la photo.
    c.strokeRect(0.24, 0.78, 1.76, 0.64); for (const y of [0.78, 1.12]) c.strokeRect(2.16, y, 2.0, 0.3);
  });
  tx.rotation.y = -Math.PI / 2; tx.position.set(...po(X_AVANT - 0.053, 8.175, 0));
  put('21', S.group(pl, tx), [-0.09, 0.1, 0]);
  for (const s of [-1, 1]) put('28', piece('steel', T([[0, 0], [0.13, 0], [0.11, 0.05], [0.05, 0.075], [0, 0.075]], { axe: '-x', pos: [X_AVANT - 0.05, 8.175, s * 2.1], seg: 18, pli: 0.7 })), [-0.13, 0.1, 0]);
  return { view: { dir: [-0.75, 0.6, -1] } };
}
