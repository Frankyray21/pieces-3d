// Boyaux de l'unité 2873 : branchements du schéma hydraulique (page 4.14), allure des photos 60909, 60915, 60917 et 60918 : faisceau
// de la tête sous ruban spiralé jusqu'à la plaque de raccords du coin avant du support, boyau du serre-tiges, boyaux d'eau jaunes.
import * as THREE from 'three';
import { raccord, gaine } from '../_commun/raccords.js';
import { trace, toron, boitesDe } from '../stm-1500/pose-boyau.js';
import { boitesGroupe, males } from '../stm-1500/foreuse/ensemble.js';
import { RAYON } from '../stm-1500/foreuse/boyaux.js';
import { placeStm, plaqueRaccords, prise, VERS_26A, VERS_PIED } from '../_machines/stm-place.js';
import { peinture } from '../_machines/peinture.js';
import { prisesEau, rubanSpires } from './details.js';

const ID = 'stm1500-2873', V = (p) => (p.isVector3 ? p.clone() : new THREE.Vector3(...p));
const GROUPE = [[3.75, 0, -3.35], (112 * Math.PI) / 180];   // porte du coffret tournée vers la console (demande de François)

/** Axe commun au plancher : serré contre le châssis du groupe, autour du bout du moteur, puis tout droit vers le dos de la console. */
const COULOIR = (g) => [...[[-0.95, 0.72], [-1.32, 0.42], [-1.42, -0.1]].map(([x, z]) => { const q = g(x, 0, z); return [q[0], q[2]]; }), [2.95, -1.75], [2.3, -1.95], [1.7, -1.98], [1.2, -2.12]];
/** Groupe → console : par le côté ouvert, autour du bout du moteur, puis le long du plancher jusqu'au dos de la console. */
function relier(mener, G, C) {
  const g = (x, y, z) => G.au([x, y, z]), dg = (...d) => new THREE.Vector3(...d).transformDirection(G.M).toArray(), boites = () => boitesGroupe(G);
  const cons = (s) => `Console : coupleur ${s}`;
  [
    ['RETOUR', 'G_RETOUR', RAYON[24], dg(-0.3, 0, 1), [g(-0.45, 0.45, 0.7), g(-0.7, 0.12, 0.79)], 0, ['retour', 'Retour : console → groupe'], 'RETOUR'],
    ['DRAIN', 'G_DRAIN', RAYON[8], null, [g(-0.19, 0.42, 0.57), g(-0.24, 0.18, 0.68), g(-0.5, 0.04, 0.74)], 1, ['drain', 'Drain : console → groupe'], 'DRAIN'],
    ['PRESSION', 'G_PRESSION', RAYON[16], dg(0.7, 0, 1), [g(0.62, 0.5, 0.36), g(0.6, 0.26, 0.6), g(0.35, 0.05, 0.72), g(-0.1, 0.03, 0.74)], 2, ['pression', 'Pression : groupe → console'], 'PRESSION'],
  ].forEach(([n, c, r, versA, sortie, i, [id, nom], s]) => {
    const A = G.an(n), B = C.an(c), e = i * 0.1, sens = id === 'pression' ? [A.organe, cons(s)] : [cons(s), A.organe];
    mener(n, A, B, r, { ...males(A, B), versA, boites, via: [...sortie, ...toron(COULOIR(g), i, { ecart: 0.06 }), [B.p[0] + 0.05, B.p[1] * 0.6, -2.44 + e * 0.4]], circuit: [id, nom, ...sens] });
  });
  const A = G.an('PRESSION_3'), B = C.an('PRESSION_3');
  mener('PRESSION_3', A, B, RAYON[12], { ...males(A, B), boites, via: [g(0.76, 0.5, 0.42), g(0.8, 0.25, 0.62), g(0.5, 0.04, 0.72), g(-0.1, 0.05, 0.76), ...toron(COULOIR(g).slice(0, 5), 3, { ecart: 0.08 }), [1.75, 0.1, -1.95], [1.52, 0.5, -2.08], [1.36, 0.95, -2.45]], circuit: ['pression', 'Pression 3 : groupe → console', A.organe, cons('PRESSION 3')] });
}

export function boyaux2873(api, POSE, F, { bouche, GRIS, JAUNE, mat }) {
  const W = placeStm(api, POSE, F, { cle: ID, groupe: GROUPE, relier, branches: ['SETUP_1'], mat, treuil: { capot: 0.5 }, boites: [[0.75, 1.24, 0.3, 0.555, -0.28, 0.23]] });
  const { O, obs, orif, rot, boyaux } = W, tete = (q) => O.m(O.tete(q)), sup = (q) => O.m(O.support(q)), HAUT = [...obs.support, ...obs.poutre, ...obs.tete], y = 0.03;

  // ---------------- faisceau de la tête (60918) : rotation A et B, mandrin, jusqu'à la plaque de raccords
  const f = { plaque: [-585, 838, -640], via: [[1070, 1440, -430], [1230, 1200, -480], [1080, 910, -540]], attache: [1198, 812, -604], gaine: [0.4, 0.88], R: 0.052 };
  const pq = plaqueRaccords(O, f.plaque, { ROT_A: [30, 45], ROT_B: [30, -45], MANDRIN: [-40, 0] }); boyaux.add(pq.o);
  const [ma, mb] = rot, mandrin = orif('MANDRIN'), TB = [...obs.traineau, ...HAUT];
  const A0 = { p: V(mb.p).lerp(V(ma.p), 0.9), d: V(ma.d) }, B0 = { p: V(sup([f.plaque[0] + 5, f.plaque[1], f.plaque[2]])), d: pq.entree('ROT_A').d };
  const c = new THREE.CatmullRomCurve3(trace(`${ID}/FAISCEAU`, A0, B0, f.R, { via: f.via.map(tete), boites: TB, mou: 1.02, colliers: [O.m(O.mat(f.attache))], courbe: 3.2, raide: 6 }), false, 'centripetal').getSpacedPoints(80);
  const milieu = c.slice(Math.round(f.gaine[0] * 80), Math.round(f.gaine[1] * 80) + 1);
  boyaux.add(rubanSpires(milieu, f.R + 0.002));
  const tg = milieu.map((_, i) => milieu[Math.min(i + 1, milieu.length - 1)].clone().sub(milieu[Math.max(0, i - 1)]).normalize());
  const cote = tg.map((t) => V([0, 0, 1]).addScaledVector(t, -t.z).normalize()), haut = tg.map((t, i) => t.clone().cross(cote[i]).normalize());
  /** Un boyau du faisceau : orifice A de la tête → gaine → prise n de la plaque. */
  const lien = (nom, n, A, r, u, w, circuit, { raccordA = {}, versA = null, ruban = null, ...o }) => {
    const pts = milieu.map((q, i) => q.clone().addScaledVector(cote[i], u).addScaledVector(haut[i], w));
    const a = raccord(A, r, { vers: versA, adapt: false, ...raccordA }), b = raccord(pq.entree(n), r);
    const s1 = trace(`${ID}/${nom}-1`, a, { p: pts[0], d: tg[0].clone().negate() }, r, { boites: HAUT, sol: 0, mou: 1.03, souple: 6, ...o }), s2 = trace(`${ID}/${nom}-2`, { p: pts.at(-1), d: tg.at(-1) }, b, r, { sol: 0, mou: 1.01 });
    const m = gaine([...s1.slice(0, -1), ...pts.slice(1, -1), ...s2.slice(1)], r, mat);
    Object.assign(m.userData, { circuit: circuit[0], circuitLabel: circuit[1], circuitFrom: circuit[2], circuitTo: circuit[3] });
    boyaux.add(m, a.objet, b.objet);
    // Chaque gros boyau est enrubanné à part, du moteur au faisceau (60917, 60918).
    if (ruban) { const p = new THREE.CatmullRomCurve3(s1, false, 'centripetal').getSpacedPoints(60); boyaux.add(rubanSpires(p.slice(Math.round(ruban[0] * 60), Math.round(ruban[1] * 60) + 1), r + 0.0012, { pas: 0.05, levre: 0.0035, graine: 9 + ruban[2], serre: 0.97 })); }
  };
  const PL = 'Plaque de raccords du support';
  lien('TETE_A', 'ROT_A', ma, RAYON[16], 0.0215, -0.012, ['rotation-a', 'Rotation A : plaque de raccords → moteur de la tête', PL, W.LIGNES.ROT_A[4]], { ruban: [0.1, 0.96, 0], via: [tete([1000, 1450, -500]), tete([1180, 1330, -470])] });
  lien('TETE_B', 'ROT_B', mb, RAYON[16], -0.0215, -0.012, ['rotation-b', 'Rotation B : plaque de raccords → moteur de la tête', PL, W.LIGNES.ROT_B[4]], { ruban: [0.14, 0.94, 1], via: [tete([1000, 1455, -200]), tete([1200, 1360, -300])] });
  lien('TETE_M', 'MANDRIN', mandrin, RAYON[8], 0, 0.024, ['mandrin', 'Mandrin : plaque de raccords → mandrin Boyles', PL, W.LIGNES.MANDRIN[4]], { via: [[450, 1480, -40], [640, 1500, -170], [860, 1490, -350], [1050, 1400, -450], [1130, 1210, -490]].map(tete), mou: 0.97, boites: [...TB, [1.7, 2.05, 0.9, 1.26, 0.0, 0.3]] });
  const MONTE = (e) => [[-0.95 + e, 0.06, -0.96], [-1.06 + e, 0.38, -0.82], [-0.96 + e, 0.72, -0.7]];
  // Console → plaque : au plancher, puis à côté du traîneau jusque sous la plaque.
  const vers = (nom) => ({ vers: `${PL}, puis ${W.LIGNES[nom][4]}` });
  W.ligne('ROT_A', pq.sortie('ROT_A'), RAYON[16], { ...vers('ROT_A'), mou: 1.03, via: [[0.95, 0.25, -2.5], [0.93, 0.04, -2.2], ...toron(VERS_PIED, 5), ...MONTE(0)] });
  W.ligne('ROT_B', pq.sortie('ROT_B'), RAYON[16], { ...vers('ROT_B'), mou: 1.03, via: [[1.11, 0.25, -2.5], [1.08, 0.04, -2.2], ...toron(VERS_PIED, 6), ...MONTE(0.09)] });
  W.ligne('MANDRIN', pq.sortie('MANDRIN'), RAYON[8], { ...vers('MANDRIN'), mou: 1.03, via: [[1.17, 0.17, -2.5], [1.14, 0.04, -2.2], ...toron(VERS_PIED, 7), ...MONTE(0.17)] });

  // ---------------- console → vérin d'avance : derrière le support, par-dessus le patin et sous la poutre
  const sous = [...obs.support, ...obs.poutre], VOLANT = [1.12, 1.48, 0, 0.56, -0.41, -0.12], VERS_AVANCE = [[1.24, -1.85], [1.22, -1.4], [1.36, -1.0]];
  W.ligne('AVANCE_A', orif('AVANCE_A'), RAYON[12], { boites: [...sous, VOLANT, [0.38, 0.6, 0.1, 0.68, -0.46, -0.2]], via: [[1.23, 0.25, -2.5], [1.24, 0.04, -2.2], ...toron(VERS_AVANCE, 0, { ecart: 0.06 }), [1.4, 0.14, -0.68], [1.37, 0.47, -0.48], [1.22, 0.64, -0.3], [0.95, 0.62, -0.14], [0.81, 0.64, -0.121]] });
  W.ligne('AVANCE_B', orif('AVANCE_B'), RAYON[12], { versB: [0.5, -0.75, -0.4], boites: [...sous, VOLANT], via: [[1.29, 0.17, -2.5], [1.31, 0.04, -2.2], ...toron(VERS_AVANCE, 1, { ecart: 0.06 }), [1.5, 0.13, -0.74], [1.55, 0.36, -0.52], [1.46, 0.53, -0.34]] });
  // ---------------- console → sélecteur gauche (26A) : par-dessus le patin, devant le poteau avant
  W.ligne('INCL_A', orif('DF1_1_-1'), RAYON[8], VERS_26A.INCL_A);
  W.ligne('WIRE_LINE', orif('DF1_0_-1'), RAYON[10], VERS_26A.WIRE_LINE);
  // ---------------- console → serre-tiges : il tombe du dessus du corps au plancher (60918)
  W.ligne('SERRE', prise(O.m(O.mat([-515, 1383, 0])), [0, 1, 0]), RAYON[8], { boites: HAUT, versB: [0.1, 0, -1], via: [[1.25, 0.7, -2.45], [1.18, 0.2, -2.25], ...toron(VERS_PIED, 4), [-1.0, y, -1.02], [-1.24, 0.25, -0.86], [-1.2, 0.85, -0.6], [-1.12, 1.3, -0.4], [-1.115, 1.46, -0.2]] });

  // ---------------- eau de forage (60915, 60917) : bloc d'eau à trois voies de la console → raccord tournant derrière la broche
  { const A = W.console.an('EAU');
    W.mener('EAU', A, bouche, RAYON[16], { mat: GRIS, boites: [...obs.poutre, ...obs.tete, [1.85, 2.44, 0.45, 1.175, -0.115, 0.115], [1.8, 1.93, 0.78, 1.06, -0.2, 0.2]], via: [[0.615, 0.5, -2.98], [0.59, 0.3, -2.62], [0.62, 0.06, -2.22], [0.86, y, -1.74], [1.36, y, -1.6], [1.74, y, -1.2], [2.2, y, -1.24], [2.62, y, -1.3], [2.86, y, -0.98], [2.76, 0.06, -0.62], [2.62, 0.4, -0.45], [2.48, 0.85, -0.33], [2.3, 1.18, -0.17], [2.05, 1.26, -0.06]], circuit: ['eau', 'Eau : console → raccord tournant de la tête', "Console : sortie du haut du bloc d'eau 3 voies UM-020-643P (2404-16-16)", 'Tête : raccord tournant derrière la broche'] }); }
  // Deux boyaux d'eau jaunes (60918, 60915) : embouts du refroidisseur, deux grandes chutes inégales devant le support, puis au ras du
  // plancher vers la console. Leur autre bout est hors champ : branché au bloc d'eau à trois voies de la console (supposé).
  { const q = prisesEau(W.console.o), M = W.console.M, monde = ({ p, d, ...o }) => ({ ...o, p: V(p).applyMatrix4(M).toArray(), d: V(d).transformDirection(M).toArray() });
    const GAINE = boitesDe({ userData: { points: milieu.filter((_, i) => i % 3 === 0 || i === milieu.length - 1), rayon: f.R + 0.02 } }); // la gaine noire, à contourner
    const BLOC = "Console : bloc d'eau 3 voies UM-020-643P", J = (n, A, versA, B, o, circuit) => W.mener(n, A, B, 0.0175, { mat: JAUNE, versA, boites: () => [...HAUT, ...GAINE], mou: 1.02, ...o, circuit: ['eau-refroidisseur', ...circuit] });
    J('EAU_1', prise(tete([-237, 1404, -436]), [0, 1, 0]), [-1, 0, 0], monde(q.BAS), { via: [[0.36, 1.33, -0.47], [0.14, 1.0, -0.62], [0.0, 0.55, -0.82], [0.02, 0.12, -1.06], [0.16, y, -1.4], [0.22, y, -1.85], [0.18, y, -2.35], [0.36, 0.05, -2.8], [0.57, 0.26, -3.08]] }, ['Eau du refroidisseur : console → tête (haut)', 'Refroidisseur de la tête : embout du haut', `${BLOC}, sortie du bas (2404-16-16)`]);
    J('EAU_2', prise(tete([-277, 1118, -436]), [-1, 0, 0]), null, monde(q.TE), { versB: [0, -0.35, 1], via: [[0.42, 1.08, -0.5], [0.22, 0.84, -0.66], [0.12, 0.42, -0.9], [0.18, 0.08, -1.14], [0.28, y, -1.5], [0.1, y, -1.95], [0.02, y, -2.4], [0.12, 0.05, -2.85], [0.38, 0.28, -3.12]] }, ['Eau du refroidisseur : tête (bas) → console', 'Refroidisseur de la tête : embout du bas', `${BLOC}, té tournant 6602-16-16-16`]);
  }
  // Raccords ternis : zinc gris mat, sali de gras, d'une teinte un peu différente à chacun (60917, 60918).
  let n = 0; const vus = new Map();
  for (const q of [boyaux, W.groupe.o, W.console.o]) q.traverse((o) => { if (!o.isMesh || !/^(zinc|stmLaitonZinc)$/.test(o.material.name) || (q !== boyaux && gros(o))) return; if (!vus.has(o.parent)) vus.set(o.parent, n++); o.material = TERNI(vus.get(o.parent) % 3); });
  return W;
}
/** Tôles et plaques galvanisées du groupe et de la console : elles gardent leur zinc, seuls les raccords sont ternis. */
const gros = (o) => { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); return o.geometry.boundingSphere.radius > 0.12; };
const TERNI = (i) => peinture(`zinc-terni-2873-${i}`, 'castIron', [0x5b5751, 0x4a4742, 0x5a4f45][i], null, { roughness: [0.58, 0.66, 0.74][i], metalness: [0.5, 0.4, 0.3][i] });
