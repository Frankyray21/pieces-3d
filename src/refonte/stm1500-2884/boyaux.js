// Boyaux de l'unité 2884 (photos 60901 et 60902). Les boyaux de la tête se couchent sur la poutre vers l'arrière, passent
// par-dessus son bord −Z et reviennent vers l'avant, sous ruban spiralé, jusqu'à la plaque passe-boyaux à huit trous de la
// poutre (page 1.3) ; une seconde gaine pend de cette plaque et rentre dans la poutre par son bout arrière. De la plaque,
// les boyaux retombent au plancher et filent vers la console. Branchements du schéma hydraulique de la page 4.14.
import * as THREE from 'three';
import { mat } from '../../viewer/materials.js';
import { prise } from '../_commun/raccords.js';
import { RAYON } from '../stm-1500/foreuse/boyaux.js';
import { orifices, orificesMoteur, outilsPose } from '../_machines/stm.js';
import { toron } from '../stm-1500/pose-boyau.js';
import { placeStm, capuchon, VERS_26A } from '../_machines/stm-place.js';
import { gaineFaisceau } from '../_machines/gaines.js';
import { gainesTextiles } from '../_machines/stm-boyaux.js';
import { bouchonsAttache, manchons, inscriptions, bride } from './details.js';
import { salir, ternir, terni } from './matieres.js';

export const POSE = { incl: 0, relevage: 914, avance: 0, treuil: -700, rallonge: false, jambes: null };
const ID = 'stm1500-2884', PL = 'Plaque passe-boyaux de la poutre';
const FLANC = -0.2415;   // flanc −Z de la poutre (m)
const RR = RAYON[16], RP = RAYON[8], RV = RAYON[12];
/** Point du mât (m, relevé avec un relevage de 600 mm) ramené à la pose. */
const M = ([x, y, z]) => [x - (POSE.relevage - 600) / 1000, y, z];

/** Moteur de rotation, transmission et mandrin, à contourner (m). */
const TETE = [[-0.54, -0.38, 1.1, 1.42, -0.47, -0.24], [-0.38, -0.19, 1.1, 1.47, -0.47, -0.24], [-0.93, -0.57, 1.0, 1.4, -0.16, 0.16], [-0.6, -0.19, 1.0, 1.415, -0.16, 0.16]];
/** Trous de la plaque (mat.js, x 1192 à 1204 avant relevage) : [z, y] en mm ; cote : +1 vers l'arrière, −1 vers l'avant. */
const TROUS = { rotA: [-515, 857], rotB: [-515, 780], drain: [-452, 857], mandrin: [-452, 780], avA: [-389, 857], avB: [-389, 780] };
const plaque = (nom, cote) => { const [z, y] = TROUS[nom]; return prise([((cote > 0 ? 1204 : 1192) - POSE.relevage) / 1000, y / 1000, z / 1000], [cote, 0, 0]); };

/** Axe du faisceau de la tête : couché sur la glissière, replié par-dessus le bord, puis contre le flanc jusqu'à la plaque. */
const HAUT_TETE = [[0.66, 1.155, -0.325], [0.78, 1.075, -0.285], [0.91, 1.026, -0.25], [1.08, 1.018, -0.24], [1.24, 1.022, -0.265], [1.345, 1.008, -0.32], [1.425, 0.955, -0.375], [1.452, 0.885, -0.41], [1.425, 0.815, -0.43], [1.35, 0.768, -0.435], [1.24, 0.752, -0.44], [1.1, 0.766, -0.465], [1.0, 0.786, -0.478], [0.92, 0.805, -0.484]];
/** Faisceaux de la tête et du vérin d'avance, sous ruban spiralé. */
function faisceaux(api, F) {
  const poser = (g) => { ternir(g, { varier: true }); salir(g); g.traverse((q) => { if (/^spirale/.test(q.material?.name || '')) q.userData.usureProfil = { neuve: true }; }); api.add(g); return g; };
  const o = orifices(F), [r1, r2] = orificesMoteur(POSE), O = outilsPose(POSE);
  for (const q of [r1, r2]) q.p.addScaledVector(q.d, -0.014);      // l'écrou se visse sur le bout fileté du coude laiton
  const drain = prise(O.m(O.tete([494, 1440, -349])), [0, 1, 0]);   // raccord du dessus du moteur
  const nip = new THREE.Mesh(new THREE.CylinderGeometry(0.0105, 0.0105, 0.05, 16), terni(0)); nip.position.copy(drain.p).setY(drain.p.y - 0.024); api.add(nip);
  const nu = { adapt: false };
  poser(gaineFaisceau({
    cle: `${ID}/TETE`,
    trajet: HAUT_TETE.map(M),
    boyaux: [
      { A: r1, B: plaque('rotA', 1), r: RR, raccordA: nu, viaA: [[0.44, 1.37, -0.47]].map(M), circuit: ['rotation-a', 'Rotation A : plaque passe-boyaux → moteur de la tête', PL, 'Tête : orifice A du moteur de rotation (repère 24 du schéma)'] },
      { A: r2, B: plaque('rotB', 1), r: RR, raccordA: nu, circuit: ['rotation-b', 'Rotation B : plaque passe-boyaux → moteur de la tête', PL, 'Tête : orifice B du moteur de rotation (repère 24 du schéma)'] },
      { A: drain, B: plaque('drain', 1), r: RP, versA: [1, 0, 0], viaA: [[0.2, 1.47, -0.348], [0.45, 1.38, -0.34]].map(M), circuit: ['drain', 'Drain du moteur de rotation', 'Tête : moteur de rotation, drain du carter', PL] },
      { A: o.MANDRIN[0], B: plaque('mandrin', 1), r: RP, raccordA: nu, viaA: [[-0.26, 1.45, -0.02], [-0.12, 1.5, -0.045], [0.08, 1.5, -0.08], [0.4, 1.37, -0.18]].map(M), circuit: ['mandrin', 'Mandrin : plaque passe-boyaux → mandrin Boyles', PL, 'Tête : mandrin Boyles H (coude 2501-8-6)'] },
    ],
    rubans: [[0.1, 0.42], [0.6, 0.97]], ruban: { largeur: 0.05, pas: 0.051, ep: 0.004 }, boites: TETE, sol: false,
  }));
  // Le faisceau est tenu contre le flanc par deux colliers boulonnés.
  for (const [i, j] of [[9, 10], [10, 11]]) { const p = M(HAUT_TETE[i]), q = M(HAUT_TETE[j]); api.add(bride(p.map((v, n) => (i === 9 ? v * 0.7 + q[n] * 0.3 : v * 0.65 + q[n] * 0.35)), q.map((v, n) => v - p[n]), 0.054, FLANC, terni(1))); }
  // Gaine pendante : boyaux du vérin d'avance, couchés dans la poutre à côté du vérin.
  poser(gaineFaisceau({
    cle: `${ID}/VERIN`,
    trajet: [[0.86, 0.69, -0.445], [0.94, 0.6, -0.485], [1.06, 0.53, -0.52], [1.24, 0.55, -0.545], [1.43, 0.68, -0.54], [1.54, 0.85, -0.47], [1.55, 0.99, -0.34], [1.46, 1.04, -0.21], [1.29, 0.95, -0.15], [1.08, 0.87, -0.145], [0.7, 0.855, -0.145], [0.3, 0.85, -0.145], [0.06, 0.84, -0.145]].map(M),
    boyaux: [
      { A: plaque('avA', 1), B: o.AVANCE_A[0], r: RV, raccordB: nu, versB: [1, 0, 0], viaB: [[-0.2, 0.8, -0.175], [-0.5, 0.775, -0.17]].map(M), circuit: ['avance', "Avance : plaque passe-boyaux → vérin d'avance, orifice avant", PL, "Vérin d'avance UM-064-100Z : orifice avant du fût (6801-12-12)"] },
      { A: plaque('avB', 1), B: o.AVANCE_B[0], r: RV, raccordB: nu, versB: [1, 0, 0], circuit: ['recul', "Recul : plaque passe-boyaux → vérin d'avance, orifice arrière", PL, "Vérin d'avance UM-064-100Z : orifice arrière du fût (6801-12-12)"] },
    ],
    rubans: [[0.02, 0.3], [0.33, 0.42]], ruban: { largeur: 0.04, pas: 0.041, ep: 0.0034 }, sol: false,
  }));
}

/**
 * Deux boyaux d'eau jaunes, du refroidisseur de la tête aux deux sorties du bloc d'eau de la console (60900 et 60902 : ils tombent ensemble,
 * se croisent et filent vers la console). Quel boyau va à quelle sortie : supposé.
 */
function eau(api, W) {
  const O = outilsPose(POSE), T = (q) => O.m(O.tete(q)), r = 0.0175, C = W.console, H = C.an('EAU');
  // Sortie du bas du bloc d'eau : la même que celle du haut, 178 mm plus bas ; son bouchon du modèle de type est retiré.
  const B = { p: [H.p[0], H.p[1] - 0.178, H.p[2]], d: H.d, male: true }, q = new THREE.Vector3(...B.p).addScaledVector(new THREE.Vector3(...B.d), 0.012);
  C.o.updateWorldMatrix(true, true); let bouchon = null;
  C.o.traverse((m) => { if (!m.isMesh || bouchon) return; m.geometry.boundingBox || m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld); if (b.getSize(new THREE.Vector3()).length() < 0.12 && b.getCenter(new THREE.Vector3()).distanceTo(q) < 0.04) bouchon = m; });
  if (!bouchon) throw new Error('2884 : bouchon de la sortie d\'eau du bas introuvable'); bouchon.removeFromParent();
  const dev = (P, d, h, c = 0) => [P.p[0] + P.d[0] * d + P.d[2] * c, h, P.p[2] + P.d[2] * d - P.d[0] * c], y = 0.03;
  const haut = prise(T([-237, 1404, -436]), [0, 1, 0]), bas = prise(T([-237, 1098, -436]), [0, -1, 0]);
  const JAUNES = [[-0.9, -1.2], [-0.32, -1.55], [-0.5, -2.15], [0.12, -2.45], [-0.02, -3.05], [0.55, -3.5], [1.2, -3.42]]; // ensemble, en se croisant (60900, 60902)
  W.mener('EAU_haut', haut, H, r, { versA: [0, 0.2, -1], via: [T([-250, 1300, -640]), T([-240, 700, -700]), [-1.04, 0.1, -0.86], ...toron(JAUNES, 0, { ecart: 0.13 }), dev(H, 0.5, 0.08, -0.05), dev(H, 0.24, 0.42)], mou: 1.02, mat: JAUNE(), circuit: ['eau-refroidisseur', 'Eau du refroidisseur (haut) : console', "Console : bloc d'eau, sortie du haut", 'Refroidisseur de la tête, tête du haut'] });
  W.mener('EAU_bas', bas, B, r, { via: [T([-245, 800, -560]), [-1.06, 0.12, -0.76], ...toron(JAUNES, 2, { ecart: 0.15, graine: 1 }), dev(B, 0.5, 0.05, 0.04), dev(B, 0.22, 0.26)], mou: 1.02, mat: JAUNE(), circuit: ['eau-refroidisseur', 'Eau du refroidisseur (bas) : console', "Console : bloc d'eau, sortie du bas", 'Refroidisseur de la tête, tête du bas'] });
}
let JAU = null;
const JAUNE = () => { if (!JAU) { JAU = mat('hose').clone(); JAU.name = 'caoutchouc-jaune'; } return JAU; };

/** Foreuse (F) déjà posée : console, groupe et tous les boyaux. */
export function place(api, F) {
  faisceaux(api, F);
  // Groupe : derrière la console, à la même place par rapport à elle que sur le modèle de type.
  const W = placeStm(api, POSE, F, { cle: ID, console: [[2.25, 0, -2.85], 1.95], branches: ['SETUP_1', 'SETUP_2'], treuil: { capot: 0.68 } });
  const { O, obs, orif, console: C, boyaux } = W, y = 0.03, L = W.LIGNES, HAUT = [...obs.support, ...obs.poutre, ...obs.tete];
  /** Point à d mètres devant le coupleur c du dos de la console, à la hauteur h. */
  const av = (c, d, h, cote = 0) => { const q = C.an(c); return [q.p[0] + q.d[0] * d + q.d[2] * cote, h, q.p[2] + q.d[2] * d - q.d[0] * cote]; };
  // Console → plaque : au plancher, puis en gerbe à l'avant du support jusqu'aux trous de la plaque (60901). x : où le boyau monte.
  const POUTRE = [...obs.poutre, ...obs.tete];   // sans le gabarit plein du support : ces boyaux passent entre ses traverses et son bord
  const monte = (z, x, h) => [[x + 0.02, 0.05, -1.08], [x - 0.1, 0.28, -0.88], [x - 0.14, 0.52, -0.76], [x - 0.1, h - 0.08, -0.66], [x + 0.03, h + 0.01, (z - 0.62) / 2]];
  const TAS = [[1.18, -2.42], [0.8, -2.38], [0.52, -1.95], [0.12, -1.75], [0.06, -1.4], [-0.04, -1.15]], PIED = [[1.12, -2.45], [0.6, -2.25], [0.1, -1.9], [-0.35, -1.45], [-0.6, -1.0]]; // axes du tas au plancher
  [['ROT_A', 'rotA', RR, 0, 0], ['ROT_B', 'rotB', RR, 0.05, 1], ['MANDRIN', 'mandrin', RP, -0.04, 2], ['AVANCE_A', 'avA', RV, -0.14, 3], ['AVANCE_B', 'avB', RV, -0.1, 4]].forEach(([n, trou, r, x, i]) => {
    const [z, h] = TROUS[trou].map((v) => v / 1000), c = L[n][0], p = C.an(c).p;
    W.ligne(n, plaque(trou, -1), r, { vers: `${PL}, puis ${L[n][4]}`, boites: POUTRE, mou: 1.03, via: [av(c, 0.28, p[1] * 0.75), av(c, 0.58, 0.04), ...toron(TAS, i, { ecart: 0.17 + 0.03 * (i % 3), graine: 2 }), ...monte(z, x, h)] });
  });
  // Pilote du moteur (ligne 6, jaune, du schéma) : de la plaque à la console ; coupleur SETUP 2 supposé.
  { const [z, h] = TROUS.drain.map((v) => v / 1000);
    W.mener('DRAIN', plaque('drain', -1), C.an('SETUP_2'), RP, { boites: POUTRE, poids: 3, mou: 1.04, via: [...monte(z, -0.08, h).reverse(), ...toron(TAS, 5, { ecart: 0.12 }).reverse(), av('SETUP_2', 0.6, 0.12), av('SETUP_2', 0.42, 0.45), av('SETUP_2', 0.25, 0.82)], circuit: ['drain', 'Petite ligne du moteur de rotation : plaque passe-boyaux → console', PL, 'Console : coupleur SETUP 2 (supposé)'] }); }
  // Console → sélecteur gauche (26A) : par-dessus le patin, devant le poteau avant.
  W.ligne('INCL_A', orif('DF1_1_-1'), RAYON[8], { ...VERS_26A.INCL_A, via: [av('INCL_A', 0.28, 0.26), av('INCL_A', 0.58, 0.04), ...toron(PIED, 6), ...VERS_26A.INCL_A.via.slice(-7)] });
  W.ligne('WIRE_LINE', orif('DF1_0_-1'), RAYON[10], { ...VERS_26A.WIRE_LINE, via: [av('WIRE_LINE', 0.25, 0.9), av('WIRE_LINE', 0.38, 0.4), av('WIRE_LINE', 0.6, 0.06), ...toron(PIED, 7), ...VERS_26A.WIRE_LINE.via.slice(-6)] });
  // Console → serre-tiges : même orifice que sur l'unité 2873 (dessus du corps).
  W.ligne('SERRE', prise(O.m(O.mat([-515, 1383, 0])), [0, 1, 0]), RAYON[8], { boites: HAUT, versB: [0.1, 0, -1], via: [av('SETUP_1', 0.25, 0.8), av('SETUP_1', 0.4, 0.3), av('SETUP_1', 0.62, 0.05), ...toron([[1.1, -2.5], [0.5, -2.35], [-0.1, -2.05], [-0.7, -1.65], [-1.2, -1.25]], 8), [-1.5, 0.15, -0.92], [-1.5, 0.85, -0.6], [-1.43, 1.3, -0.4], [-1.429, 1.46, -0.2]] });
  // WATER PUMP OUT et MUD MIX OUT : bouchés à la console (la pompe à eau et le malaxeur ne sont pas sur la place).
  eau(api, W);
  // Boyaux noirs, gras et boueux, raccords brunis (60901, 60903), groupe et console compris.
  // Gaines textiles : les gros boyaux du plancher paraissent larges comme le poignet, et aucun n'a tout à fait la même grosseur (60901, 60902).
  gainesTextiles(boyaux, { ep: (r, i) => (r > 0.024 ? 0.12 : r > 0.014 ? 0.34 : 0.2 + 0.12 * (i % 3)) * r, garde: (o) => !/jaune/.test(o.material.name) });
  ternir(boyaux, { varier: true }); for (const o of [boyaux, W.groupe.o, C.o]) salir(o);
  const V = (v) => new THREE.Vector3(...v), coup = { orif: (n) => { const q = C.an(n); return { p: V(q.p), d: V(q.d), r: q.r }; } };
  bouchonsAttache(api, coup);
  manchons(api, coup, W.poses.map((g) => ({ l: g.userData.points, r: g.userData.rayon * 1.32 })));
  inscriptions(api, boyaux);
  return W;
}
/** Treuil sous le support : ses boyaux montent du sélecteur gauche par l'avant de son bâti. */
export const BOYAUX = { cle: ID, finir: (g) => { ternir(g, { varier: true }); salir(g); },
  viaA: { versB: [-1, 0, 0.1], via: [[-0.2, 0.28, 0.33], [0.05, 0.24, 0.3], [0.3, 0.2, 0.25], [0.48, 0.32, 0.2]] }, viaB: { versB: [-0.6, 0, -1], via: [[-0.12, 0.2, 0.31], [0.1, 0.19, 0.24], [0.35, 0.2, 0.14], [0.52, 0.34, 0.07]] } };
