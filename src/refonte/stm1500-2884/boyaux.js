// Boyaux de l'unité 2884 (photos 60901 et 60902). Les boyaux de la tête se couchent sur la poutre vers l'arrière, passent
// par-dessus son bord −Z et reviennent vers l'avant, sous ruban spiralé, jusqu'à la plaque passe-boyaux à huit trous de la
// poutre (page 1.3) ; une seconde gaine pend de cette plaque et rentre dans la poutre par son bout arrière. De la plaque,
// les boyaux retombent au plancher et filent vers la console. Branchements du schéma hydraulique de la page 4.14.
import * as THREE from 'three';
import { mat } from '../../viewer/materials.js';
import { prise } from '../_commun/raccords.js';
import { RAYON } from '../stm-1500/foreuse/boyaux.js';
import { orifices, orificesMoteur, outilsPose } from '../_machines/stm.js';
import { placeStm, capuchon, VERS_26A } from '../_machines/stm-place.js';
import { gaineFaisceau } from '../_machines/gaines.js';
import { boyauJaune } from './peintures.js';
import { bouchonsAttache, manchons, inscriptions } from './details.js';

export const POSE = { incl: 0, relevage: 914, avance: 0, treuil: -1000, rallonge: false, jambes: null };
const ID = 'stm1500-2884', PL = 'Plaque passe-boyaux de la poutre';
const RR = RAYON[16], RP = RAYON[8], RV = RAYON[12];
/** Point du mât (m, relevé avec un relevage de 600 mm) ramené à la pose. */
const M = ([x, y, z]) => [x - (POSE.relevage - 600) / 1000, y, z];

/** Moteur de rotation, transmission et mandrin, à contourner (m). */
const TETE = [[-0.54, -0.38, 1.1, 1.42, -0.47, -0.24], [-0.38, -0.19, 1.1, 1.47, -0.47, -0.24], [-0.93, -0.57, 1.0, 1.4, -0.16, 0.16], [-0.6, -0.19, 1.0, 1.415, -0.16, 0.16]];
/** Trous de la plaque (mat.js, x 1192 à 1204 avant relevage) : [z, y] en mm ; cote : +1 vers l'arrière, −1 vers l'avant. */
const TROUS = { rotA: [-515, 857], rotB: [-515, 780], drain: [-452, 857], mandrin: [-452, 780], avA: [-389, 857], avB: [-389, 780] };
const plaque = (nom, cote) => { const [z, y] = TROUS[nom]; return prise([((cote > 0 ? 1204 : 1192) - POSE.relevage) / 1000, y / 1000, z / 1000], [cote, 0, 0]); };

/** Faisceaux de la tête et du vérin d'avance, sous ruban spiralé. */
function faisceaux(api, F) {
  const poser = (g) => { g.traverse((q) => { if (/^(hose|spirale)/.test(q.material?.name || '')) q.userData.usureProfil = { neuve: true }; }); api.add(g); };
  const o = orifices(F), [r1, r2] = orificesMoteur(POSE), O = outilsPose(POSE);
  for (const q of [r1, r2]) q.p.addScaledVector(q.d, -0.014);      // l'écrou se visse sur le bout fileté du coude laiton
  const drain = prise(O.m(O.tete([494, 1440, -349])), [0, 1, 0]);   // raccord du dessus du moteur
  const nip = new THREE.Mesh(new THREE.CylinderGeometry(0.0105, 0.0105, 0.05, 16), mat('zinc')); nip.position.copy(drain.p).setY(drain.p.y - 0.024); api.add(nip);
  const nu = { adapt: false };
  poser(gaineFaisceau({
    cle: `${ID}/TETE`,
    trajet: [[0.68, 1.16, -0.325], [0.79, 1.085, -0.305], [0.93, 1.038, -0.285], [1.1, 1.03, -0.285], [1.25, 1.06, -0.32], [1.39, 1.045, -0.41], [1.45, 0.955, -0.49], [1.41, 0.86, -0.53], [1.28, 0.815, -0.515], [1.05, 0.82, -0.49], [0.88, 0.825, -0.485]].map(M),
    boyaux: [
      { A: r1, B: plaque('rotA', 1), r: RR, raccordA: nu, viaA: [[0.44, 1.37, -0.47]].map(M), circuit: ['rotation-a', 'Rotation A : plaque passe-boyaux → moteur de la tête', PL, 'Tête : orifice A du moteur de rotation (repère 24 du schéma)'] },
      { A: r2, B: plaque('rotB', 1), r: RR, raccordA: nu, circuit: ['rotation-b', 'Rotation B : plaque passe-boyaux → moteur de la tête', PL, 'Tête : orifice B du moteur de rotation (repère 24 du schéma)'] },
      { A: drain, B: plaque('drain', 1), r: RP, versA: [1, 0, 0], viaA: [[0.2, 1.47, -0.348], [0.45, 1.38, -0.34]].map(M), circuit: ['drain', 'Drain du moteur de rotation', 'Tête : moteur de rotation, drain du carter', PL] },
      { A: o.MANDRIN[0], B: plaque('mandrin', 1), r: RP, raccordA: nu, viaA: [[-0.26, 1.45, -0.02], [-0.12, 1.5, -0.045], [0.08, 1.5, -0.08], [0.4, 1.37, -0.18]].map(M), circuit: ['mandrin', 'Mandrin : plaque passe-boyaux → mandrin Boyles', PL, 'Tête : mandrin Boyles H (coude 2501-8-6)'] },
    ],
    rubans: [[0.08, 0.42], [0.64, 0.99]], ruban: { largeur: 0.05, pas: 0.051, ep: 0.004 }, boites: TETE, sol: false,
  }));
  // Gaine pendante : boyaux du vérin d'avance, couchés dans la poutre à côté du vérin.
  poser(gaineFaisceau({
    cle: `${ID}/VERIN`,
    trajet: [[0.82, 0.74, -0.42], [0.92, 0.61, -0.48], [1.06, 0.53, -0.52], [1.24, 0.55, -0.53], [1.4, 0.7, -0.5], [1.48, 0.86, -0.42], [1.48, 0.99, -0.31], [1.4, 1.03, -0.2], [1.26, 0.94, -0.15], [1.08, 0.87, -0.145], [0.7, 0.855, -0.145], [0.3, 0.85, -0.145], [0.06, 0.84, -0.145]].map(M),
    boyaux: [
      { A: plaque('avA', 1), B: o.AVANCE_A[0], r: RV, raccordB: nu, versB: [1, 0, 0], viaB: [[-0.2, 0.8, -0.175], [-0.5, 0.775, -0.17]].map(M), circuit: ['avance', "Avance : plaque passe-boyaux → vérin d'avance, orifice avant", PL, "Vérin d'avance UM-064-100Z : orifice avant du fût (6801-12-12)"] },
      { A: plaque('avB', 1), B: o.AVANCE_B[0], r: RV, raccordB: nu, versB: [1, 0, 0], circuit: ['recul', "Recul : plaque passe-boyaux → vérin d'avance, orifice arrière", PL, "Vérin d'avance UM-064-100Z : orifice arrière du fût (6801-12-12)"] },
    ],
    rubans: [[0.02, 0.3], [0.33, 0.42]], ruban: { largeur: 0.04, pas: 0.041, ep: 0.0034 }, sol: false,
  }));
}

/** Deux boyaux d'eau jaunes : têtes du refroidisseur → plancher ; leur autre bout ne se voit sur aucune photo (bouchés). */
function eau(api, W) {
  const O = outilsPose(POSE), T = (q) => O.m(O.tete(q)), r = 0.0175;
  const haut = prise(T([-237, 1404, -436]), [0, 1, 0]), bas = prise(T([-237, 1098, -436]), [0, -1, 0]);
  [[haut, [0, 0.2, -1], [T([-250, 1300, -640]), T([-240, 700, -700]), [-0.95, 0.03, -0.95], [-0.55, 0.03, -1.5], [-0.1, 0.03, -2.2], [-0.35, 0.03, -2.9], [0.1, 0.03, -3.5]], [0.75, 0.036, -3.75], 'haut'],
    [bas, null, [T([-245, 800, -560]), [-1.0, 0.2, -0.75], [-0.8, 0.03, -1.1], [-0.35, 0.03, -1.65], [0.05, 0.03, -2.35], [0.0, 0.03, -3.0], [0.35, 0.03, -3.45]], [0.85, 0.036, -3.55], 'bas']].forEach(([A, v, via, fin, nom]) => {
    const B = prise(fin, [-1, 0, 0.12]);
    W.mener(`EAU_${nom}`, A, B, r, { versA: v, via, mou: 1.03, mat: boyauJaune(), raccordB: { adapt: false }, circuit: ['eau-refroidisseur', 'Eau du refroidisseur', `Refroidisseur de la tête (${nom})`, 'Bouchon au plancher (bout non visible sur les photos)'] });
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.05, 6), mat('brass')); b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.d); b.position.copy(B.p).addScaledVector(B.d, -0.025); api.add(b);
  });
}

/** Foreuse (F) déjà posée : console, groupe et tous les boyaux. */
export function place(api, F) {
  faisceaux(api, F);
  // Groupe : derrière la console, à la même place par rapport à elle que sur le modèle de type.
  const W = placeStm(api, POSE, F, { cle: ID, console: [[2.25, 0, -2.85], 1.95], branches: ['SETUP_1', 'WATER_PUMP'], treuil: { capot: 0.7 } });
  const { O, obs, orif, console: C, boyaux } = W, y = 0.03, L = W.LIGNES, HAUT = [...obs.support, ...obs.poutre, ...obs.tete];
  /** Point à d mètres devant le coupleur c du dos de la console, à la hauteur h. */
  const av = (c, d, h, cote = 0) => { const q = C.an(c); return [q.p[0] + q.d[0] * d + q.d[2] * cote, h, q.p[2] + q.d[2] * d - q.d[0] * cote]; };
  // Console → plaque : au plancher, puis en gerbe à l'avant du support jusqu'aux trous de la plaque (60901). x : où le boyau monte.
  const monte = (z, x, h) => [[x + 0.1, y, z - 0.75], [x - 0.06, 0.1, z - 0.52], [x - 0.09, 0.42, z - 0.35], [x, h - 0.08, z - 0.12]];
  [['ROT_A', 'rotA', RR, 0.0, 0], ['ROT_B', 'rotB', RR, -0.02, 1], ['MANDRIN', 'mandrin', RP, -0.13, 2], ['AVANCE_A', 'avA', RV, -0.24, 3], ['AVANCE_B', 'avB', RV, -0.26, 4]].forEach(([n, trou, r, x, i]) => {
    const [z, h] = TROUS[trou].map((v) => v / 1000), c = L[n][0], p = C.an(c).p;
    W.ligne(n, plaque(trou, -1), r, { vers: `${PL}, puis ${L[n][4]}`, boites: HAUT, mou: 1.03, courbe: 10, via: [av(c, 0.3, p[1] * 0.5), av(c, 0.6, y), [0.95 - i * 0.07, y, -2.35 + i * 0.09], [0.4 - i * 0.07, y, -1.85 + i * 0.07], ...monte(z, x, h)] });
  });
  // Drain du moteur : de la plaque au plancher ; son autre bout ne se voit sur aucune photo (bouché).
  { const [z, h] = TROUS.drain.map((v) => v / 1000), B = prise([-0.62, RP * 1.6, -1.95], [0.5, 0, 0.86]);
    W.mener('DRAIN', plaque('drain', -1), B, RP, { boites: HAUT, raccordB: { adapt: false }, mou: 1.03, via: [...monte(z, -0.16, h).reverse(), [-0.3, y, -1.45]], circuit: ['drain', 'Drain du moteur de rotation', PL, 'Bout non visible sur les photos (bouchon posé au sol)'] });
    boyaux.add(capuchon({ p: B.p, d: B.d.clone().negate() }, RP, 'zinc')); }
  // Console → sélecteur gauche (26A) : par-dessus le patin, devant le poteau avant.
  W.ligne('INCL_A', orif('DF1_1_-1'), RAYON[8], { ...VERS_26A.INCL_A, via: [av('INCL_A', 0.3, 0.2), av('INCL_A', 0.6, y), [0.8, y, -2.75], [0.1, y, -2.3], [-0.4, y, -1.6], [-0.56, y, -1.05], ...VERS_26A.INCL_A.via.slice(-6)] });
  W.ligne('WIRE_LINE', orif('DF1_0_-1'), RAYON[10], { ...VERS_26A.WIRE_LINE, via: [av('WIRE_LINE', 0.25, 0.9), av('WIRE_LINE', 0.38, 0.4), av('WIRE_LINE', 0.6, y), [0.75, y, -2.6], [0.0, y, -2.15], [-0.52, y, -1.5], [-0.68, y, -0.98], ...VERS_26A.WIRE_LINE.via.slice(-5)] });
  // Console → serre-tiges : même orifice que sur l'unité 2873 (dessus du corps).
  W.ligne('SERRE', prise(O.m(O.mat([-515, 1383, 0])), [0, 1, 0]), RAYON[8], { boites: HAUT, versB: [0.1, 0, -1], via: [av('SETUP_1', 0.25, 0.8), av('SETUP_1', 0.4, 0.3), av('SETUP_1', 0.7, y), [0.6, y, -3.0], [-0.3, y, -2.7], [-1.0, y, -2.0], [-1.45, y, -1.3], [-1.55, 0.25, -0.86], [-1.47, 0.85, -0.6], [-1.43, 1.3, -0.4], [-1.429, 1.46, -0.2]] });
  // WATER PUMP OUT : un gros boyau y est branché (60903) ; la pompe à eau qu'il mène (repère 18 du schéma) n'est pas sur la place, d'où un bouchon.
  { const A = C.an('WATER_PUMP'), B = prise([2.1, RAYON[16] * 1.5, -4.35], [-0.35, 0, 0.94]);
    W.mener('WATER_PUMP', A, B, RAYON[16], { raccordB: { adapt: false }, mou: 1.02, via: [av('WATER_PUMP', 0.28, 0.98), av('WATER_PUMP', 0.42, 0.5, -0.1), av('WATER_PUMP', 0.62, y, -0.35), [1.2, y, -3.3], [1.5, y, -3.9]], circuit: ['pompe-eau', 'Pompe à eau : console → moteur de la pompe', 'Console : coupleur WATER PUMP OUT', "Pompe à eau (repère 18 du schéma), absente de la place : bouchon posé au sol"] });
    boyaux.add(capuchon({ p: B.p, d: B.d.clone().negate() }, RAYON[16], 'zinc')); }
  boyaux.add(capuchon(C.an('EAU'), RAYON[16]));   // aucun boyau d'eau sur l'émerillon : il n'est pas monté
  eau(api, W);
  // Boyaux qui ont servi mais restent noirs (60901) : la poussière de l'usure « service » les ferait gris pâle.
  boyaux.traverse((q) => { if (/^(hose|caoutchouc)/.test(q.material?.name || '')) q.userData.usureProfil = { neuve: true }; });
  const V = (v) => new THREE.Vector3(...v), coup = { orif: (n) => { const q = C.an(n); return { p: V(q.p), d: V(q.d), r: q.r }; } };
  bouchonsAttache(api, coup);
  manchons(api, coup, W.poses.map((g) => ({ l: g.userData.points, r: g.userData.rayon })));
  inscriptions(api, boyaux);
  return W;
}
/** Treuil sous le support : ses boyaux montent du sélecteur gauche par l'avant de son bâti. */
export const BOYAUX = { cle: ID, finir: (g) => g.traverse((q) => { if (/^hose/.test(q.material?.name || '')) q.userData.usureProfil = { neuve: true }; }),
  viaA: { versB: [-1, 0, 0.1], via: [[-0.2, 0.28, 0.33], [-0.02, 0.36, 0.3], [0.13, 0.39, 0.2]] }, viaB: { versB: [-0.6, 0, -1], via: [[-0.12, 0.2, 0.31], [0.0, 0.28, 0.2], [0.12, 0.38, 0.08], [0.25, 0.41, 0.05]] } };
