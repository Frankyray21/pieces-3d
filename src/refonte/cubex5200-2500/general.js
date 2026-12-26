// F04 : l'unité 2500 telle que photographiée. Les sous-ensembles sont ceux du modèle de type refait ; la pose, les peintures,
// les bancs, les boyaux et les ajouts sont ceux de la machine.
import * as THREE from 'three';
import { S, G, T, P, PI, V, M, fondre, verin, tourne, tx, conge, tuyau } from '../cubex-mri-5200/outils.js';
import { F04 as F04type, alleger } from '../cubex-mri-5200/general.js';
import { ballon, BO } from '../cubex-mri-5200/plancher.js';
import { peinture, repeindre, pieces, retirer } from '../_machines/peinture.js';
import { POSE, SOL, PIV, DELTA, mSupport, mMat, duMat, appliquer, deplacer, mTable } from './pose.js';
import { finirChassis, finirMat, finirCuve } from '../cubex-mri-5200/finitions.js';
import { renfortTable, verinTable } from './pied.js';
import { banc, versArriere } from './bancs.js';
import { boyauxMachine, boyauxPhotos, boyauxBras, DECAL, EXT } from './boyaux.js';
import { toitUse, grille, partager } from './tolerie.js';
import { complements } from './complements.js';
import { teteLobes } from './tete.js';
import { cage, silencieux, leviers, ecussons, ecussonCuve } from './ajouts.js';

const cyl = (x, y0, y1, z, r, m = 'red', seg = 32) => T(S.cyl(r, y1 - y0, m, { seg }), [x, (y0 + y1) / 2, z]);

// ---------------------------------------------------------------- peintures relevées sur les photos
const PE = () => {
  const rouge = peinture('rouge-2500', 'red', 0x9c2226), brun = peinture('rouge-brun-cage', 'red', 0x6d2a26, null, { roughness: 0.78, clearcoat: 0.05 });
  return {
    rouge, brun,
    vif: peinture('rouge-vif', 'red', 0xc4101c, null, { roughness: 0.42, clearcoat: 0.45 }),   // tête, chariot, réservoir : repeints, gras (photos 1, 3, 12)
    carter: peinture('rouge-ecaille', 'red', 0x8f3034, null, { roughness: 0.78, clearcoat: 0.08 }),   // garde-courroie et réservoir d'air (photo 11) : rosé, piqué
    toit: peinture('toit-gris', 'black', 0x85837d, null, { roughness: 0.85, clearcoat: 0.04 }),
    pale: peinture('support-gris-pale', 'black', 0xc9c9c4, null, { roughness: 0.68, clearcoat: 0.08 }),
    moyeu: peinture('moyeu-gris-blanc', 'steel', 0xc6c4bc, null, { metalness: 0.35, roughness: 0.5 }),
    moteur: peinture('moteur-gris-bleu', 'blue', 0x59656f, null, { roughness: 0.78, clearcoat: 0.05 }),
    coffret: peinture('coffret-creme', 'lightGrey', 0xd3d0c3, null, { roughness: 0.7, clearcoat: 0.08 }),
    chenille: peinture('chenille-rouille', 'steel', 0x8a4f33, null, { metalness: 0.4, roughness: 0.78 }),
    longeron: peinture('longeron-rouille', 'black', 0x74442b, null, { roughness: 0.88, clearcoat: 0 }),
    creme: peinture('roue-folle-creme', 'lightGrey', 0xd6c699, null, { roughness: 0.75, clearcoat: 0.05 }),
    mat: peinture('rouge-mat', 'red', 0x8e3632, null, { roughness: 0.82, clearcoat: 0.03 }),
    // pied du mât (photos 1 et 12) : tables et cadres d'acier usé brun, vérins au rouge passé, mâchoires polies, axes graissés
    pied: peinture('acier-use-pied', 'steel', 0x6e5a4e, null, { metalness: 0.55, roughness: 0.6 }),
    reste: peinture('rouge-use-pied', 'red', 0x8b2a26, null, { roughness: 0.7, clearcoat: 0.08 }),
    poli: peinture('acier-poli-pied', 'steel', 0xa7a49d, null, { metalness: 0.88, roughness: 0.3 }),
    grasNoir: peinture('gras-noir', 'black', 0x17140f, null, { metalness: 0.2, roughness: 0.28, clearcoat: 0.7, clearcoatRoughness: 0.25 }),
    dessous: peinture('dessous-toit', 'black', 0x1d1c1a, null, { roughness: 0.95, clearcoat: 0 }),
    grille: peinture('grille-ouverte', 'steel', 0x5d5a54, null, { metalness: 0.5, roughness: 0.66 }),
    poulie: peinture('poulie-sombre', 'blackCast', 0x232120, null, { roughness: 0.85 }),
    filtre: peinture('filtre-gris', 'lightGrey', 0x8c8f90, null, { roughness: 0.6, clearcoat: 0.1 }),
    armoire: peinture('armoire-noire', 'black', 0x1f2022, null, { roughness: 0.55, clearcoat: 0.25 }),
    // barres polies par le chariot sous un film d'huile : reflet doré (photo 1) ; l'émission très faible les garde hors de l'usure
    guide: peinture('acier-dore', 'steel', 0xa8956e, null, { metalness: 0.95, roughness: 0.2, emissive: new THREE.Color(0x0b0906), emissiveIntensity: 1 }),
  };
};
const tous = (o, f) => o.traverse((m) => { if (m.isMesh) f(m); });

// ---------------------------------------------------------------- F08 : le support glisse, l'actionneur et les leviers basculent
function chassis(api, C) {
  const r = finirChassis(api.sub('F08')), glisse = new Set(['25', '14', '24', '16', '15', '22', '23', '17', '18']);
  // vérin de glissière : le fût suit le support, la tige traversante reste entre ses platines
  for (const o of pieces(r, '1')) for (const m of o.children) if (!['chrome', 'steel'].includes(m.material.name)) m.position.z += POSE.cote;
  const R = new THREE.Matrix4().makeTranslation(PIV[0], PIV[1], 0).multiply(new THREE.Matrix4().makeRotationZ(DELTA)).multiply(new THREE.Matrix4().makeTranslation(-PIV[0], -PIV[1], 0));
  const haut0 = V([1.178, 1.678, 0]), bas = V([1.13, 0.957, 0]), haut = haut0.clone().applyMatrix4(R);
  // bouts des tourillons : moyeu gris-blanc à rondelles empilées et vis (photos 1 et 3), non le rouge du corps
  for (const s of [1, -1]) { const b = (r2, e, z, m) => T(S.cyl(r2, e, m, { axis: 'z', seg: 32 }), [PIV[0], PIV[1], -0.008 + s * z]), g = fondre(b(0.0485, 0.009, 0.4125, 'grey'), b(0.034, 0.005, 0.4195, 'zinc'), b(0.0215, 0.004, 0.424, 'grey'), T(S.nut(0.027, 0.012, 'zinc', { axis: 'z' }), [PIV[0], PIV[1], -0.008 + s * 0.432])); repeindre(g, { grey: C.moyeu }); pieces(r, '15')[0].add(...g.children); }
  const vue = new Map();
  for (const o of [...r.children]) {
    const ref = o.userData.partRef;
    if (!glisse.has(ref)) continue;
    const n = vue.get(ref) || 0; vue.set(ref, n + 1);
    if (['15', '22', '23', '17', '18'].includes(ref) || (ref === '16' && n % 2 === 0)) appliquer(o, R);
    if (ref === '24') {
      // vérin de bascule : fût sur l'oreille du support, tige rentrée jusqu'au levier tourné
      const z = -0.008 + (n ? -1 : 1) * 0.255;
      o.clear(); o.add(...fondre(verin([bas.x, bas.y, z], [haut.x, haut.y, z], 0.0475, 0.0225, 0.5, { ro: 0.03, eo: 0.034 })).children);
    }
    deplacer(o, 0, 0, POSE.cote);
  }
  return r;
}

// ---------------------------------------------------------------- F14 : tête descendue, vérins refaits à leur course
function mat(api) {
  const r = finirMat(api.sub('F14', { monte: POSE.monte, tete: true })), h = POSE.monte, dy = POSE.chariot;
  for (const o of pieces(r, 'F16', '1', '2')) deplacer(o, 0, dy, 0);
  for (const o of pieces(r, '3')) {
    // vérin d'avance télescopique, fût entraîné par le chariot : la grosse tige sort par le haut, collier, tige mince au sommet
    const x = -0.036, y = (v) => v + dy, c = 2.05;
    o.clear(); o.add(...fondre(T(G(
      tourne([[0, y(0.985)], [0.094, y(0.985)], [0.1, y(0.991)], [0.1, y(1.02)], [0.098, y(1.022)], [0.098, y(2.195)], [0.1, y(2.197)], [0.1, y(2.232)], [0.094, y(2.238)], [0, y(2.238)]], 'red', 'y', [x, 0, 0], 52), T(S.box(0.062, 0.062, 0.31, 'red', { r: 0.006 }), [x, y(1.66), 0]),
      cyl(x, 0.33, y(0.986), 0, 0.034, 'steel'), cyl(x, y(2.237), c, 0, 0.0505, 'chrome', 40), cyl(x, c - 0.004, c + 0.022, 0, 0.0545, 'steel', 40), cyl(x, c + 0.02, 3.1, 0, 0.0255, 'chrome', 32), T(S.nut(0.075, 0.03, 'zinc'), [x, 0.3, 0]), cyl(x, 3.045, 3.1, 0, 0.055, 'steel', 40),
      ...[1.06, 2.16].map((q) => G(T(S.cyl(0.016, 0.035, 'red', { axis: 'x', seg: 18 }), [x + 0.111, y(q), -0.035]))),
    ), [0, h, 0])).children);
  }
  for (const o of pieces(r, '6')) {
    // vérin d'extension : sur cette machine le fût est en bas, au pied du mât, et la tige monte à la table F17
    const xe = -0.2345, ze = 0.46, y1 = 1.952 - h, ch = (m) => G(...[1, -1].map((s) => T(tx(conge([[-0.021, -0.06], [0.021, -0.06], [0.021, 0.021, 0.02], [-0.021, 0.021, 0.02]]), 0.012, m, { trous: [[0, 0, 0.0132]] }), [s * 0.02, 0, 0])), T(S.box(0.052, 0.018, 0.042, m, { r: 0.002 }), [0, -0.062, 0]), T(S.cyl(0.0128, 0.075, 'zinc', { axis: 'x', seg: 20 }), [0, 0, 0]), T(S.cyl(0.018, 0.006, 'zinc', { axis: 'x', seg: 20 }), [-0.0405, 0, 0]));
    o.clear(); o.add(...fondre(T(G(T(ch('zinc'), [xe, y1, ze]), T(ch('red'), [xe, 0.155, ze], [PI, 0, 0]),
      tourne([[0, 0.222], [0.036, 0.222], [0.038, 0.23], [0.038, 1.19], [0.041, 1.194], [0.041, 1.235], [0.036, 1.24], [0, 1.24]], 'red', 'y', [xe, 0, ze], 36), cyl(xe, 1.235, y1 - 0.06, ze, 0.019, 'chrome', 28),
      ...EXT.map((q) => T(S.cyl(0.0125, 0.02, 'red', { axis: 'x', seg: 16 }), [xe - 0.044, q, ze]))), [0, h, 0])).children);
  }
  // vérin d'appui : la tige du bas sort jusqu'au sol
  const f15 = pieces(r, '4')[0], tige = pieces(f15, '38')[0];
  if (tige) { const y0 = LSTINGER; tige.add(cyl(-0.07, y0, 0.14, 0.51, 0.031, 'chrome', 36), T(S.cyl(0.031, 0.012, 'steel', { seg: 36 }), [-0.07, y0 + 0.004, 0.51])); }
  fermer(f15);
  return r;
}
/** Tables, fourrures, retenue et leurs vérins tournés ensemble autour des axes 21 ; vérins de table refaits à leur course. */
function fermer(f15) {
  const b = new THREE.Box3(), c = new THREE.Vector3(); f15.updateMatrixWorld(true); const inv = f15.matrixWorld.clone().invert();
  for (const o of pieces(f15, '12', '26', '1', '3', '5', '6', '7', '8', '9', '10', '11', '14', '15', '16')) { const s = b.setFromObject(o).applyMatrix4(inv).getCenter(c).z > 0 ? 1 : -1; appliquer(o, mTable(s)); if (['12', '26'].includes(o.userData.partRef)) { const g = renfortTable(s); g.applyMatrix4(o.matrix.clone().invert().multiply(mTable(s))); o.add(g); } }
  for (const o of pieces(f15, '20')) { const s = b.setFromObject(o).applyMatrix4(inv).getCenter(c).z > 0 ? 1 : -1; o.clear(); o.add(verinTable(s)); }
}
// Longueur de tige qui touche le sol.
const LSTINGER = (() => { const a = duMat([-0.07, 0, 0.51]), b = duMat([-0.07, 1, 0.51]); return (0.002 - a.y) / (b.y - a.y); })();

// ---------------------------------------------------------------- F09 : bancs refaits, coffrets écartés, silencieux remplacé
function plancher(api) {
  const r = api.sub('F09', { aspiration: false });
  retirer(r, '14', '16', '11', '12', '23', '26', '27');       // 14 et 16 : ligne 13 ; 23, 26 et 27 : ligne 12 ; 11 et 12 absents des photos
  const e = versArriere(0, [DECAL, 0, 0]);
  for (const o of pieces(r, '9', '10')) deplacer(o, ...e);
  for (const o of pieces(r, '20')) { o.clear(); o.add(...banc0().children); }
  retirer(r, '19');
  return r;
}
const banc0 = () => { const b = banc(0); const g = new THREE.Group(); g.add(b); b.position.y -= SOL; return g; };

/** Matières du pied, pièce par pièce (repères de F15). */
function habillerPied(o, C) {
  const r = o.userData.partRef;
  if (['12', '26'].includes(r)) {
    // photos 1 et 12 : charnons noirs de graisse, face d'accouplement et entaille polies par le tube, capots et
    // chant du dessus au rouge usé, dessous et nervures sombres ; parois et dessus d'acier brun
    const tole = [...o.children].filter((m) => m.isMesh && m.material.name === 'red');
    repeindre(o, { red: C.pied, lightGrey: C.reste, black: C.grasNoir });
    for (const m of tole) {
      partager(m, (c) => Math.hypot(c.x - 0.1, Math.abs(c.z) - 0.347) < 0.05, C.grasNoir);
      partager(m, (c) => Math.hypot(c.x - 0.62, Math.abs(c.z) - 0.505) < 0.1 || ((c.x - 0.62) * -0.891 + (Math.abs(c.z) - 0.505) * 0.454 < 0.062 && c.y > 0.13), C.poli);
      partager(m, (c, n) => c.y > 0.287 || (Math.abs(n.y) < 0.4 && c.y > 0.268), C.reste);
      partager(m, (c) => c.y < 0.128, C.longeron);
    }
  }
  else if (['1', '3', '14', '17', '27', '5', '7', '10'].includes(r)) repeindre(o, { red: C.poli, grey: C.poli, zinc: C.poli });
  else if (r === '21') repeindre(o, { steel: C.poli, zinc: C.grasNoir });
  else if (['6', '8'].includes(r)) repeindre(o, { black: C.reste, red: C.reste });
  else if (r === '20') repeindre(o, { red: C.reste, black: C.grasNoir });
  else repeindre(o, { red: C.reste });
}

export const F04 = (api) => {
  const C = PE(), ici = new Map();
  const poser = (ref, o, e, opt) => api.part(ref, o, e, opt), haut = (o) => T(G(o), [0, SOL, 0]);
  const R = { red: C.rouge };

  const ch = { acierChenille: C.chenille, jauneChenille: C.chenille, black: C.longeron, steel: C.chenille, darkSteel: C.longeron };
  for (const s of [1, -1]) {
    const f = alleger(api.sub('F05', { cote: s }));
    repeindre(f, ch);
    for (const o of pieces(f, '17')) repeindre(o, { [C.longeron.name]: C.creme, blackCast: C.creme });
    poser('F05', haut(f), [0, -0.55, s * 0.75], s > 0 ? { labelAt: [-0.3, 0.3, 0.87] } : { noLabel: true });
  }
  const f8 = repeindre(chassis(api, C), R);
  for (const o of pieces(f8, '25')) repeindre(o, { black: C.pale, noirBras: C.pale });
  poser(5, haut(f8), [0, 0, 0], { labelAt: [0.55, 0.45, 0.52] });
  const f9 = repeindre(plancher(api), R);
  for (const o of pieces(f9, '29')) {
    repeindre(o, { black: C.carter, noirCarter: C.carter });
    for (const m of [...o.children]) if (m.material.name === 'tolePercee') o.remove(m);
    o.add(grille([BO.x + 0.005, 1.155], 0.209, -0.8445, C.grille));
  }
  for (const o of pieces(f9, '24')) repeindre(o, Object.fromEntries(['red', 'rouge-2500', 'blackCast', 'fonteRouge', 'lightGrey', 'steel', 'castAlu'].map((k) => [k, C.poulie])));
  for (const o of pieces(f9, '21')) repeindre(o, { fonteNoire: M.fonteR });
  for (const o of pieces(f9, '9', '10')) repeindre(o, { lightGrey: C.coffret });
  for (const o of pieces(f9, 'F10')) repeindre(o, { blue: C.moteur, fonteBleue: C.moteur });
  poser(4, haut(f9), [0, 0.75, 0], { labelAt: [0.3, 0.86, 0.7] });
  // Panier, attelage, console : pièces du modèle de type, prises dans sa vue d'ensemble (après F09 : elle en lit les orifices)
  const relais = { ...api, part: (ref, o) => { ici.set(String(ref), o); return o; }, sub: () => new THREE.Group() };
  F04type(relais);
  const f13 = repeindre(api.sub('F13'), R);
  toitUse(f13, pieces, C.toit, C.dessous);
  poser('F13', haut(f13), [0, 1.6, 0], { labelAt: [-0.6, 1.7, 0.3] });
  const f11 = repeindre(finirCuve(api.sub('F11')), { red: C.vif });
  for (const o of pieces(f11, '7')) repeindre(o, { [C.vif.name]: C.filtre });                                    // photo 10 : un filtre gris, un noir
  for (const o of pieces(f11, '18')) for (const m of [...o.children]) if (m.material.name === 'lightGrey') { m.material = C.armoire; partager(m, (c) => c.x < -2.5515, C.coffret); }   // armoire noire, porte claire (photo 3)
  for (const o of pieces(f11, '26')) { repeindre(o, { black: C.vif }); for (const m of [...o.children]) if (m.userData.imprime || m.material?.map) o.remove(m); const q = ecussonCuve(); q.position.y -= SOL; o.add(q); }
  poser(3, haut(f11), [-1.0, 0.45, 0], { labelAt: [-1.75, 1.3, 0.5] });
  const m14 = mat(api), corps = pieces(m14, '4')[0];
  // corps du mât terni par la boue et la poussière, tables et mâchoires du pied brunes ; tête, vérins et appui restent rouges
  corps.updateMatrixWorld(true);
  const bas = new THREE.Box3(); for (const o of corps.children) if (o.userData.partRef && o.userData.partRef !== 'M' && bas.setFromObject(o).max.y < 0.75) habillerPied(o, C);
  // le caisson est sec et poudreux ; seules les glissières sont grasses (photos 1 et 12)
  for (const o of pieces(corps, 'M')) { repeindre(o, { red: C.mat }); o.userData.patine = { gras: 0.1 }; }
  for (const o of pieces(m14, '1')) teteLobes(o, repeindre, C.moyeu);
  for (const o of pieces(m14, 'F16', '1', '2', '3')) repeindre(o, { red: C.vif });
  const f14 = repeindre(m14, { ...R, acierGuide: C.guide }), g14 = G(f14);
  mMat.decompose(g14.position, g14.quaternion, g14.scale);
  poser('F14', g14, [1.3, 0, 0], { labelAt: [1.75, 2.9, 0.2] });
  poser(2, repeindre(ici.get('2'), { red: C.brun }), [-2.0, 0.25, 0], { labelAt: [-2.6, 1.5, 0.55] });
  poser(1, ici.get('1'), [-2.6, 0.1, 0]);
  poser(8, repeindre(ici.get('8'), { black: C.carter, noirLaque: C.carter }), [0, 1.3, -0.5], { labelAt: [-0.55, 1.66, -0.78] });
  // console devant la machine, tournée vers elle
  for (const [ref, y] of [['6', 0], ['7', 0.826]]) { const o = repeindre(ici.get(ref), R); o.position.set(POSE.console.x, y, POSE.console.z); o.rotation.y = POSE.console.rot; poser(ref, o, [0, y ? 0.35 : 0, 0.35], { labelAt: y ? [POSE.console.x, 0.95, POSE.console.z] : [POSE.console.x + 0.22, 0.45, POSE.console.z + 0.2] }); }
  poser(9, G(boyauxMachine(), complements()), [0, 0.4, 0.9], { labelAt: [-0.9, 0.95, 0.78] });
  poser(11, cage(), [-1.5, 0, 0.3], { labelAt: [-2.6, 0.6, 0.7] });
  poser(12, silencieux(), [0, 0.7, -0.6], { labelAt: [-1.14, 1.85, -0.78] });
  poser(13, repeindre(leviers(), R), [0.05, 0.35, 0.6], { labelAt: [-0.5, 1.2, 0.72] });
  poser(14, boyauxPhotos(), [0.3, 0.3, 0.5], { labelAt: [1.5, 1.15, -0.9] });
  poser(15, boyauxBras(), [0.4, 0.1, -0.5], { labelAt: [1.25, 1.35, -0.4] });
  ecussons().forEach((o, i) => poser(16, o, [0, 0.35, 0.95], { noLabel: i > 0 }));
  return { view: { dir: [0.95, 0.42, 1.1], cadre: { min: [-2.45, 0.1, -0.75], max: [2.75, 2.95, 1.2] } } };
};
