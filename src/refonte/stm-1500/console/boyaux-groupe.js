// Boyaux du groupe hydraulique (repère de la page 3.2) : schéma hydraulique de la page 4.14 (repères cités : 2, 3, 4 pompes ;
// 7A, 7B filtres ; 8 refroidisseurs ; 35 vanne 3 po ; 36 vanne de démarrage ; 43 bloc de retour), raccords des listes 3.2, 3.3,
// 3.5 et 3.6. Le manuel ne dessine pas ces boyaux : le tracé est supposé, les bouts sont ceux des raccords modélisés.
import * as THREE from 'three';
import * as S from '../../../viewer/shapes.js';
import { withFinish } from '../../../viewer/materials.js';
import { gaine } from '../../_commun/raccords.js';
import { poseBoyau, trace, boitesDe } from '../pose-boyau.js';

const MALE = { adapt: false };
const m = new THREE.MeshStandardMaterial({ color: 0x1d1e20, metalness: 0, roughness: 0.82 }); m.name = 'stmBoyauAspiration';
export const ASPIRATION = withFinish(m, 'rubber');

/** Obstacles du groupe (m) : moteur, coffrets, pompes, réservoir, échangeurs, longerons, traverses, montants, support. */
export const BOITES = [
  [-1.05, -0.1, 0.15, 0.74, -0.285, 0.285], [-0.89, -0.27, 0.24, 0.72, 0.2, 0.41], [-0.1, 0.22, 0.15, 0.665, -0.206, 0.206], [0.214, 0.56, 0.3, 0.6, -0.115, 0.115], [0.56, 0.955, 0.38, 0.555, -0.075, 0.075],
  [-0.068, 1.045, 0.775, 1.247, -0.468, 0.468], [-0.065, 0.085, 1.24, 1.36, 0.28, 0.43], [-0.065, 0.085, 1.24, 1.36, -0.225, -0.075], [-0.88, -0.27, 0.755, 1.38, 0.29, 0.49], [-0.93, -0.222, 0.685, 1.38, 0.3, 0.482],
  [-1.09, 1.09, 0, 0.148, 0.35, 0.56], [-1.09, 1.09, 0, 0.148, -0.56, -0.35], [-0.112, -0.058, 0.14, 1.36, 0.502, 0.556], [1.034, 1.092, 0.14, 1.39, 0.5, 0.558], [-0.212, -0.138, 0.685, 0.955, 0.44, 0.536],
  [0.69, 0.83, 0.15, 0.39, -0.03, 0.03], [0.52, 0.62, 0.15, 0.24, 0.32, 0.64], [0.925, 1.025, 0.15, 0.24, 0.32, 0.64], [-1.09, 1.09, 1.355, 1.41, 0.5, 0.56], [-0.02, 1.03, 0.775, 0.832, 0.45, 0.503],
];

/** Boyau d'aspiration enfilé sur deux mamelons cannelés et serré par des colliers à boulon (pas d'embout serti sur du 3 po). */
function aspire(A, B, r, rn, circuit, o) {
  const g = new THREE.Group(), e = 0.07, q = (P) => ({ p: new THREE.Vector3(...P.p).addScaledVector(new THREE.Vector3(...P.d), -e), d: P.d });
  const c = gaine(trace('P068/aspiration', q(A), q(B), r, { courbe: 4.6, pas: 0.03, ...o }), r, ASPIRATION, { radial: 18, pas: 0.55 });
  Object.assign(c.userData, { circuit: circuit[0], circuitLabel: circuit[1], circuitFrom: circuit[2], circuitTo: circuit[3] });
  g.add(c);
  for (const P of [A, B]) {
    const d = new THREE.Vector3(...P.d), Q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
    // Bout du boyau : tranche de caoutchouc autour du mamelon, puis deux colliers.
    const t = new THREE.Group(); t.add(S.ring(r, rn, 0.001, ASPIRATION, { pos: [0, -e, 0], seg: 28 }), ...[-0.052, -0.026].flatMap((y) => [S.ring(r + 0.0022, r - 0.002, 0.013, 'zinc', { pos: [0, y, 0], seg: 28 }), S.box(0.016, 0.012, 0.03, 'zinc', { pos: [r + 0.009, y, 0], r: 0.002 }), S.cyl(0.0042, 0.052, 'zinc', { axis: 'z', pos: [r + 0.011, y, 0], seg: 10 })]));
    t.quaternion.copy(Q); t.position.set(...P.p); g.add(t);
  }
  return g;
}

/** Les boyaux du groupe. q : prises nommées, en mètres (voir P068). */
export function boyauxGroupe(q) {
  const l = [], mene = (A, B, r, o) => l.push(poseBoyau(`P068/${l.length}`, A, B, r, { raccordA: MALE, raccordB: MALE, boites: () => [...BOITES, ...l.flatMap(boitesDe)], sol: 0.15, mou: 1.02, ...o }));
  const col = (n) => `Collecteur de retour UM-064-600PP : ${n}`;
  // Drains des carters : dessus des pompes → les trois raccords +Z du collecteur, en contournant le montant du milieu par dehors.
  mene(q.A11_DRAIN, q.C602, 0.0135, { versA: [-0.25, 0, 1], versB: [1, -0.1, 0], via: [[0.33, 0.6, 0.27], [0.2, 0.58, 0.42], [0.05, 0.69, 0.575]], circuit: ['drain', 'Drain du carter de la pompe A11VO130', 'Pompe A11VO130 : 6400-12-12', col('602P')] });
  mene(q.K_DRAIN, q.C601B, 0.011, { mou: 1.0, versA: [-0.3, 0, 1], versB: [1, 0, 0], via: [[0.56, 0.64, 0.27], [0.36, 0.71, 0.51], [0.08, 0.82, 0.605]], circuit: ['drain', 'Drain du carter de la pompe A10VO45K', 'Pompe A10VO45K : 6400-8-8', col('601P')] });
  mene(q.N_DRAIN, q.C601H, 0.011, { versB: [1, 0, 0], via: [[0.78, 0.61, 0.3], [0.56, 0.66, 0.5], [0.26, 0.76, 0.59], [0.05, 0.88, 0.6]], circuit: ['drain', 'Drain du carter de la pompe A10VO45N', 'Pompe A10VO45N : 6400-8-8 et coude 6500-08-08', col('601P')] });
  // Collecteur → réservoir par le coude du bouchon de remplissage.
  mene(q.C603, q.REMPLISSAGE, 0.019, { mou: 1.0, courbe: 8, via: [[-0.17, 1.17, 0.49], [-0.1, 1.29, 0.47], [0.06, 1.335, 0.462]], circuit: ['drain', 'Collecteur de retour → réservoir', col('603P'), 'Réservoir : bouchon de remplissage (coude 2501-16-20)'] });
  // Refroidisseurs → filtre de retour (schéma : 8 → 7B).
  mene({ ...q.REFROID_S }, q.FILTRE_1, 0.024, { raccordA: {}, versA: [0, -0.7, 0.7], versB: [0, -1, 0], courbe: 9, mou: 1.0, via: [[-0.7, 0.45, 0.5], [-0.46, 0.36, 0.47], [-0.22, 0.5, 0.455], [-0.172, 0.8, 0.38]], circuit: ['retour', 'Retour : refroidisseurs → filtre RTF-47', 'Refroidisseurs AB-1202 (repère 8 du schéma, page 4.14) : bossage du bas', 'Réservoir : filtre de retour RTF-47 (repère 7B), raccord 2404-24-24'] });
  // Vanne de démarrage → pompe A11VO130.
  mene(q.V_PILOTE, q.A11_PILOTE, 0.009, { via: [[-0.09, 0.95, 0.36], [-0.09, 0.76, 0.3], [0.12, 0.7, 0.27], [0.4, 0.66, 0.2]], circuit: ['pilotage', 'Pilotage de la vanne de démarrage', 'Vanne de démarrage DTDA-MHN-GAI (repère 36 du schéma) : coude 6500-06-06', 'Pompe A11VO130 : 6801F-06-06'] });
  // Aspiration 3 po, sous les pompes.
  l.push(aspire(q.A11_ASPIRATION, q.VANNE_3PO, 0.0505, 0.0425, ['aspiration', 'Aspiration de la pompe A11VO130 (3 po)', 'Pompe A11VO130 : coude de rue 3 po et mamelon cannelé 318TD', 'Réservoir : vanne 3 po 306TD (repère 35 du schéma), mamelon cannelé 318TD'], { boites: BOITES, sol: 0.15, mou: 1.0, via: [[0.74, 0.215, -0.3], [0.9, 0.22, -0.14], [0.915, 0.23, 0.08], [0.85, 0.3, 0.22]] }));
  return l;
}
