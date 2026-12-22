// Boyaux du groupe hydraulique (repère de la page 3.2) : schéma hydraulique de la page 4.14 (repères cités : 2, 3, 4 pompes N, K
// et A11 ; 7A, 7B filtres ; 8 refroidisseurs ; 34A, 34B vannes 1 1/2 po ; 35 vanne 3 po ; 36 vanne de démarrage ; 41, 42 pompe à
// main et son clapet ; 43 bloc de retour), raccords des listes 3.2, 3.3,
// 3.5 et 3.6. Le manuel ne dessine pas ces boyaux : le tracé est supposé, les bouts sont ceux des raccords modélisés.
import * as THREE from 'three';
import * as S from '../../../viewer/shapes.js';
import { withFinish } from '../../../viewer/materials.js';
import { gaine } from '../../_commun/raccords.js';
import { poseBoyau, boitesDe } from '../pose-boyau.js';

const MALE = { adapt: false };
const m = new THREE.MeshStandardMaterial({ color: 0x1d1e20, metalness: 0, roughness: 0.82 }); m.name = 'stmBoyauAspiration';
export const ASPIRATION = withFinish(m, 'rubber');

/** Obstacles du groupe (m) : moteur, coffrets, lanterne, pompes, réservoir, vannes, échangeurs, longerons, traverses, montants, support. */
export const BOITES = [
  [-1.05, -0.1, 0.15, 0.74, -0.285, 0.285], [-0.89, -0.27, 0.24, 0.72, 0.2, 0.41], [-0.12, -0.095, 0.249, 0.661, -0.206, 0.206], [-0.1, 0.195, 0.31, 0.6, -0.145, 0.145], [0.19, 0.218, 0.288, 0.622, -0.167, 0.167],
  [0.214, 0.56, 0.3, 0.6, -0.115, 0.115], [0.56, 0.955, 0.38, 0.555, -0.075, 0.075], [0.82, 0.925, 0.53, 0.775, 0.165, 0.365], [0.83, 0.955, 0.62, 0.775, -0.232, -0.148], [0.69, 0.82, 0.62, 0.775, -0.336, -0.252], [0.69, 0.82, 0.55, 0.775, -0.22, -0.136],
  [-0.068, 1.045, 0.775, 1.247, -0.468, 0.468], [-0.065, 0.085, 1.24, 1.36, 0.28, 0.43], [-0.065, 0.085, 1.24, 1.36, -0.225, -0.075], [-0.88, -0.27, 0.755, 1.38, 0.29, 0.49], [-0.93, -0.222, 0.685, 1.38, 0.3, 0.482],
  [-1.09, 1.09, 0, 0.148, 0.35, 0.56], [-1.09, 1.09, 0, 0.148, -0.56, -0.35], [-0.112, -0.058, 0.14, 1.36, 0.502, 0.556], [1.034, 1.092, 0.14, 1.39, 0.5, 0.558], [-0.212, -0.138, 0.685, 0.955, 0.44, 0.536],
  [0.69, 0.83, 0.15, 0.39, -0.03, 0.03], [0.52, 0.62, 0.15, 0.24, 0.32, 0.64], [0.925, 1.025, 0.15, 0.24, 0.32, 0.64], [-1.09, 1.09, 1.355, 1.41, 0.5, 0.56], [-0.02, 1.03, 0.775, 0.832, 0.45, 0.503],
];

/** Embout d'aspiration 1 1/2 po : écrou tournant, collet et douille courte (la douille commune, de 170 mm, ne tient pas sous les pompes). */
function emboutCourt(P, r) {
  const o = new THREE.Group(), d = new THREE.Vector3(...P.d);
  o.add(S.nut(0.057, 0.034, 'zinc', { pos: [0, 0.017, 0] }), S.lathe([[0.02, 0.03], [0.02, 0.042], [r * 1.02, 0.046], [r * 1.17, 0.05], ...[0, 1, 2].flatMap((i) => [[r * 1.17, 0.056 + i * 0.016], [r * 1.09, 0.058 + i * 0.016], [r * 1.09, 0.062 + i * 0.016], [r * 1.17, 0.064 + i * 0.016]]), [r * 1.17, 0.102], [r * 1.1, 0.105], [r * 0.97, 0.105], [r * 0.97, 0.08]], 'zinc', { seg: 24 }));
  o.position.set(...P.p); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
  return { objet: o, p: new THREE.Vector3(...P.p).addScaledVector(d, 0.09), d };
}
/** Ligne brisée aux angles arrondis au rayon R (un par angle) : boyau court et raide, qui ne pend pas. */
function arrondie(P, R, pas) {
  const V = P.map((v) => (v.isVector3 ? v.clone() : new THREE.Vector3(...v))), l = [V[0]];
  const droite = (b) => { const a = l.at(-1).clone(), L = a.distanceTo(b), n = Math.max(1, Math.round(L / pas)); for (let i = 1; i <= n; i++) l.push(a.clone().lerp(b, i / n)); };
  for (let i = 1; i + 1 < V.length; i++) {
    const u = V[i - 1].clone().sub(V[i]).normalize(), w = V[i + 1].clone().sub(V[i]).normalize(), t = Math.PI - u.angleTo(w), r = R[i - 1], e = r * Math.tan(t / 2), axe = new THREE.Vector3().crossVectors(w, u).normalize();
    const d = V[i].clone().addScaledVector(u, e), c = d.clone().addScaledVector(w.clone().sub(u.clone().multiplyScalar(u.dot(w))).normalize(), r), n = Math.max(3, Math.round((r * t) / pas));
    droite(d); const q = d.clone().sub(c);
    for (let k = 1; k <= n; k++) l.push(c.clone().add(q.clone().applyAxisAngle(axe, (t * k) / n)));
  }
  droite(V.at(-1));
  for (let k = 0; k < 4; k++) { const p = l.map((v) => v.clone()); for (let i = 3; i + 3 < l.length; i++) l[i].copy(p[i - 1]).add(p[i + 1]).addScaledVector(p[i], 2).multiplyScalar(0.25); }
  return l;
}
/**
 * Boyau d'aspiration. Bout cannelé (défaut) : enfilé sur le mamelon et serré par deux colliers à boulon ; bout jic : embout serti.
 * rn : rayon du mamelon ; coins : angles du tracé (le premier et le dernier dans l'axe des bouts) ; R : rayon de chaque angle.
 */
function aspire(A, B, r, rn, circuit, R, coins) {
  const g = new THREE.Group(), e = 0.07, barbes = [];
  const prend = (P) => { if (P.jic) { const a = emboutCourt(P, r); g.add(a.objet); return a; } barbes.push(P); return { p: new THREE.Vector3(...P.p).addScaledVector(new THREE.Vector3(...P.d), -e), d: P.d }; };
  const a = prend(A), b = prend(B), pts = arrondie([a.p, ...coins, b.p], R, r * 0.7), c = gaine(pts, r, ASPIRATION, { radial: r > 0.04 ? 18 : 14, pas: 0.55 });
  Object.assign(c.userData, { circuit: circuit[0], circuitLabel: circuit[1], circuitFrom: circuit[2], circuitTo: circuit[3] });
  g.add(c); g.userData.points = pts; g.userData.rayon = r;
  for (const P of barbes) {
    const Q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...P.d)), h = r > 0.04 ? 1 : 0.8;
    // Bout du boyau : tranche de caoutchouc autour du mamelon, puis deux colliers.
    const t = new THREE.Group(); t.add(S.ring(r, rn, 0.001, ASPIRATION, { pos: [0, -e, 0], seg: 28 }), ...[-0.052, -0.026].flatMap((y) => [S.ring(r + 0.0022, r - 0.002, 0.013 * h, 'zinc', { pos: [0, y, 0], seg: 28 }), S.box(0.016 * h, 0.012 * h, 0.03 * h, 'zinc', { pos: [r + 0.009 * h, y, 0], r: 0.002 }), S.cyl(0.0042 * h, 0.052 * h, 'zinc', { axis: 'z', pos: [r + 0.011 * h, y, 0], seg: 10 })]));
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
  // Vanne de démarrage : entre la pression et le LS de la pompe 3 (schéma), par-dessus les pompes.
  mene(q.V_PILOTE, q.K_PRISE, 0.009, { versB: [-1, 0, 0.12], via: [[-0.09, 0.95, 0.36], [-0.09, 0.78, 0.3], [0.1, 0.725, 0.26], [0.32, 0.705, 0.2], [0.52, 0.68, 0.14]], circuit: ['pilotage', 'Vanne de démarrage : pression de la pompe 3', 'Vanne de démarrage DTDA-MHN-GAI (repère 36 du schéma) : coude 6500-06-06', 'Pompe A10VO45K (repère 3 du schéma) : té du refoulement, supposé'] });
  mene(q.V_LS, q.K_LS, 0.009, { raccordB: {}, versB: [-1, 0, 0.1], via: [[0.08, 0.95, 0.505], [0.15, 0.85, 0.525], [0.21, 0.74, 0.47], [0.29, 0.68, 0.3], [0.38, 0.665, 0.1], [0.53, 0.63, 0.0]], circuit: ['pilotage', 'Vanne de démarrage : LS de la pompe 3', 'Vanne de démarrage DTDA-MHN-GAI (repère 36 du schéma) : 6400-6-6', 'Pompe A10VO45K (repère 3 du schéma) : orifice LS du régulateur'] });
  // Pompe à main → clapet → filtre 7A (schéma : 41, 42, 7A).
  mene(q.MAIN, q.FILTRE_7A, 0.011, { mou: 1.05, courbe: 8, versA: [-0.02, 0, -1], versB: [-1, 0, 0], via: [[-0.95, 1.1, 0.29], [-0.935, 1.1, 0.215], [-0.87, 1.1, 0.15], [-0.74, 1.12, 0.12], [-0.45, 1.17, 0.09], [-0.18, 1.27, 0.05]], circuit: ['retour', 'Remplissage : pompe à main → filtre 7A', 'Pompe à main FR150 et son clapet (repères 41 et 42 du schéma) : 2404-8-8', 'Réservoir : filtre RTF-47 (repère 7A), réduction 24 → 8 supposée'] });
  // Aspirations, sous les pompes : le châssis est ouvert entre ses traverses (x 0,20 à 0,48 ; 0,54 à 0,69 ; 0,83 à 1,03). La 3 po passe
  // sous la lanterne et ressort du côté +Z ; les deux 1 1/2 po bouclent du côté −Z. Au moins 3,8 rayons partout.
  const jic = (P) => ({ ...P, jic: true }), va = (n) => `Réservoir : vanne 1 1/2 po 307TD (repère ${n} du schéma), mamelon cannelé 317TD`, av = (P, n) => P.p.map((c, i) => c + P.d[i] * n);
  const [A3, V3, AK, VK, AN, VN] = [q.A11_ASPIRATION, q.VANNE_3PO, q.K_ASPIRATION, q.VANNE_K, q.N_ASPIRATION, q.VANNE_N];
  const c1 = av(A3, 0.19), c2 = [c1[0], c1[1], V3.p[2]];
  l.push(aspire(A3, V3, 0.0505, 0.0425, ['aspiration', 'Aspiration de la pompe A11VO130 (3 po)', 'Pompe A11VO130 : coude de rue 3 po et mamelon cannelé 318TD', 'Réservoir : vanne 3 po 306TD (repère 35 du schéma), mamelon cannelé 318TD'], [0.2, 0.21, 0.2], [c1, c2, [V3.p[0], c1[1], V3.p[2]]]));
  const k1 = av(AK, 0.34);
  l.push(aspire(jic(AK), VK, 0.0255, 0.0215, ['aspiration', 'Aspiration de la pompe A10VO45K (1 1/2 po)', 'Pompe A10VO45K : coude 2501-24-24', va('34B')], [0.103, 0.125], [k1, [VK.p[0], k1[1], VK.p[2]]]));
  const ex = VN.p[0] - AN.p[0], ez = VN.p[2] - AN.p[2], eL = Math.hypot(ex, ez), dx = (ex / eL) * 0.03, dz = (ez / eL) * 0.03, yb = 0.13; // la boucle s'évase de 3 cm de chaque côté
  l.push(aspire(jic(AN), VN, 0.0255, 0.0215, ['aspiration', 'Aspiration de la pompe A10VO45N (1 1/2 po)', 'Pompe A10VO45N : coude 6801-24-24', va('34A')], [0.2, 0.098, 0.098, 0.25], [av(AN, 0.125), [AN.p[0] - dx, yb, AN.p[2] - dz], [VN.p[0] + dx, yb, VN.p[2] + dz], [VN.p[0], 0.33, VN.p[2]]]));
  return l;
}
