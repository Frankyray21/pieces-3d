// Boyaux de l'unité 2884 (photos 60901 et 60902). Les boyaux de la tête se couchent sur la poutre vers l'arrière, passent
// par-dessus son bord −Z et reviennent vers l'avant, sous ruban spiralé, jusqu'à la plaque passe-boyaux à huit trous de la
// poutre (page 1.3) ; une seconde gaine pend de cette plaque et rentre dans la poutre par son bout arrière. De la plaque,
// les boyaux retombent au plancher et filent vers la console.
import * as THREE from 'three';
import { mat } from '../../viewer/materials.js';
import { prise, brancher } from '../_commun/raccords.js';
import { orifices, orificesMoteur, outilsPose } from '../_machines/stm.js';
import { placeStm } from '../_machines/stm-place.js';
import { gaineFaisceau } from '../_machines/gaines.js';
import { boyauJaune } from './peintures.js';
import { bouchonsAttache, manchons, inscriptions } from './details.js';

export const POSE = { incl: 0, relevage: 914, avance: 0, treuil: -1000, rallonge: false, jambes: null };
const RR = 0.024, RP = 0.0125;
/** Point du mât (m, relevé avec un relevage de 600 mm) ramené à la pose. */
const M = ([x, y, z]) => [x - (POSE.relevage - 600) / 1000, y, z];

/** Moteur de rotation, transmission et mandrin, à contourner (m). */
const TETE = [[-0.54, -0.38, 1.1, 1.42, -0.47, -0.24], [-0.38, -0.19, 1.1, 1.47, -0.47, -0.24], [-0.93, -0.57, 1.0, 1.4, -0.16, 0.16]];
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
    trajet: [[0.68, 1.16, -0.325], [0.79, 1.085, -0.305], [0.93, 1.038, -0.285], [1.1, 1.03, -0.285], [1.25, 1.06, -0.32], [1.39, 1.045, -0.41], [1.45, 0.955, -0.49], [1.41, 0.86, -0.53], [1.28, 0.815, -0.515], [1.05, 0.82, -0.49], [0.88, 0.825, -0.485]].map(M),
    boyaux: [
      { A: r1, B: plaque('rotA', 1), r: RR, raccordA: nu, viaA: [[0.44, 1.37, -0.47]].map(M), circuit: ['rotation', 'Rotation A', 'Moteur de rotation', 'Plaque passe-boyaux'] },
      { A: r2, B: plaque('rotB', 1), r: RR, raccordA: nu, circuit: ['rotation', 'Rotation B', 'Moteur de rotation', 'Plaque passe-boyaux'] },
      { A: drain, B: plaque('drain', 1), r: RP, versA: [1, 0, 0], viaA: [[0.2, 1.47, -0.348], [0.45, 1.38, -0.34]].map(M), circuit: ['rotation', 'Drain du moteur', 'Moteur de rotation', 'Plaque passe-boyaux'] },
      { A: o.MANDRIN[0], B: plaque('mandrin', 1), r: RP, viaA: [[-0.28, 1.43, -0.005], [-0.12, 1.48, -0.03], [0.08, 1.49, -0.07], [0.4, 1.37, -0.18]].map(M), circuit: ['mandrin', 'Ouverture du mandrin', 'Mandrin', 'Plaque passe-boyaux'] },
    ],
    rubans: [[0.08, 0.42], [0.64, 0.99]], ruban: { largeur: 0.05, pas: 0.051, ep: 0.004 }, boites: TETE, sol: false,
  }));
  // Gaine pendante : boyaux du vérin d'avance, couchés dans la poutre à côté du vérin.
  poser(gaineFaisceau({
    trajet: [[0.82, 0.74, -0.42], [0.92, 0.61, -0.48], [1.06, 0.53, -0.52], [1.24, 0.55, -0.53], [1.4, 0.7, -0.5], [1.48, 0.86, -0.42], [1.48, 0.99, -0.31], [1.4, 1.03, -0.2], [1.26, 0.94, -0.15], [1.08, 0.87, -0.145], [0.7, 0.855, -0.145], [0.3, 0.85, -0.145], [0.06, 0.84, -0.145]].map(M),
    boyaux: [
      { A: plaque('avA', 1), B: o.AVANCE_A[0], r: RP, versB: [1, 0, 0], viaB: [[-0.2, 0.8, -0.175], [-0.5, 0.775, -0.17]].map(M), circuit: ['avance', 'Avance A', 'Plaque passe-boyaux', "Vérin d'avance"] },
      { A: plaque('avB', 1), B: o.AVANCE_B[0], r: RP, versB: [1, 0, 0], circuit: ['avance', 'Avance B', 'Plaque passe-boyaux', "Vérin d'avance"] },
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
    W.poseur.mener(A, B, r, { versA: v, via, mou: 1.03, courbe: 10, matiere: boyauJaune(), circuit: ['eau', 'Eau du refroidisseur', `Refroidisseur de la tête (${nom})`, 'Bouchon au plancher (bout non visible sur les photos)'] });
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.05, 6), mat('brass')); b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.d); b.position.copy(B.p).addScaledVector(B.d, -0.025); api.add(b);
  });
}

/** Foreuse (F) déjà posée : console, groupe et tous les boyaux. */
export function place(api, F) {
  faisceaux(api, F);
  const W = placeStm(api, POSE, F, { console: { p: [2.25, 0, -2.85], ry: 1.95 }, groupe: { p: [4.45, 0, -0.9], ry: Math.PI }, faisceau: null, sans: ['ROT_A', 'ROT_B', 'T_MANDRIN', 'T_AVANCE_A', 'T_AVANCE_B'] });
  const { poseur: P, console: C, orifices: o, bloc } = W, y = 0.03;
  // Console → plaque : rotation A et B.
  ['ROT_A', 'ROT_B'].forEach((n, i) => {
    const A = C.orif(n), B = plaque(i ? 'rotB' : 'rotA', -1), e = i * 0.09;
    P.mener(A, B, A.r, { via: [A.p.clone().addScaledVector(A.d, 0.34).setY(y).toArray(), [1.0, y, -2.75 - e], [0.25 - e, y, -2.3 - e], [-0.2 - e, y, -1.55], [-0.12 - e, 0.12, -0.95 - e * 0.6], [0.02, 0.55, -0.66 - e * 0.5]], mou: 1.05, courbe: 10, circuit: ['rotation', `Rotation ${i ? 'B' : 'A'}`, 'Console', 'Plaque passe-boyaux'] });
  });
  // Bloc du longeron → plaque : mandrin (pression 3) et drain du moteur.
  P.mener(bloc.sortie('PRESSION_3'), plaque('mandrin', -1), RP, { versA: [0, 0, -1], enjambe: false, via: [[0.85, 0.35, -0.58], [0.6, 0.28, -0.6], [0.25, 0.28, -0.58], [0.0, 0.48, -0.56], [0.03, 0.72, -0.48]], courbe: 11, circuit: ['mandrin', 'Pression 3 vers le mandrin', 'Bloc de raccords du traîneau', 'Plaque passe-boyaux'] });
  P.mener(bloc.sortie('SETUP_2'), plaque('drain', -1), RP, { versA: [0, 0, -1], enjambe: false, via: [[0.95, 0.3, -0.62], [0.6, 0.1, -0.74], [0.15, 0.14, -0.72], [-0.07, 0.45, -0.6], [-0.03, 0.78, -0.48]], courbe: 11, circuit: ['rotation', 'Drain du moteur', 'Plaque passe-boyaux', 'Bloc de raccords du traîneau'] });
  // Sélecteurs du traîneau → plaque : avance.
  [['DF-1_P', 'avA'], ['DF1_P', 'avB']].forEach(([a, b], i) => P.mener(o[a][0], plaque(b, -1), RP, { via: [[0.0, 0.2, i ? 0.2 : -0.26], [0.08, 0.26, -0.3 + i * 0.05], [-0.02 - i * 0.05, 0.5, -0.43], [-0.02 - i * 0.03, 0.72, -0.42]], enjambe: false, courbe: 11, circuit: ['avance', `Avance ${i ? 'B' : 'A'}`, 'Sélecteur mât / treuil DF10', 'Plaque passe-boyaux'] }));
  eau(api, W);
  // Boyaux qui ont servi mais restent noirs (60901) : la poussière de l'usure « service » les ferait gris pâle.
  W.boyaux.traverse((q) => { if (/^(hose|caoutchouc)/.test(q.material?.name || '')) q.userData.usureProfil = { neuve: true }; });
  bouchonsAttache(api, C);
  manchons(api, C, P.poses);
  inscriptions(api, P.racine);
  return W;
}
