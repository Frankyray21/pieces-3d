// P077 — Faisceau électrique 628-3100 « Harness Assembly » (manuel 2011076, pages 52 et 53 ; dessin du faisceau
// LP12 C4.4 HWD de l'unité 4845, feuilles P026 et P027, deux pages).
// Montage posé sur le porteur : repère du porteur (dim.js : origine au sol sous l'axe d'articulation, x vers l'avant,
// y vers le haut, z vers la droite).
// Le dessin donne les branches, les longueurs de gaine et les raccords ; il ne donne pas l'implantation : les tracés
// sont estimés, le long des tôles, d'après les places des organes dans les autres assemblages :
// - tableau de bord P069 sur la console de la cabine (P055 / P057, pose de P065) : sept presse-étoupes sous son fond
//   (1 à 7) ; gaines qui descendent dans la console, passent la cloison avant de la cabine (x = -2,68) côte à côte à
//   1,035 m (sous la traverse basse du radiateur P039, au-dessus du répartiteur de graissage P163, à gauche du
//   réservoir de carburant P035) et descendent devant le moteur ;
// - boîtier arrière P073 à la place que lui donne P065 (POSE_ARRIERE : face avant du caisson avant gauche, porte vers
//   l'avant) ; neuf presse-étoupes sous son fond (P073.SORTIES) ; gaines étagées sous le boîtier, montées dans la
//   fente entre le réservoir gauche et l'articulation (x ≈ -0,40 à -0,50, z ≈ -0,41), traversée vers la droite
//   au-dessus du bossage haut d'articulation (y = 1,012) ;
// - allées sur le dessus du cadre motorisé, le long de ses bords (z = -0,366 à -0,41 à gauche, 0,372 à 0,395 à
//   droite, y = 0,968 et 0,99) sous les longerons du cadre de transmission (P047), et sous le moteur (z = 0,17 à 0,22,
//   entre les supports avant du moteur) ; entrée sous les capots de transmission par l'ouverture basse de leur tôle
//   avant ; passage de l'articulation en boucle, puis le long du flanc en V gauche du cadre avant (P003), par-dessus
//   le flanc, dans le cadre par les trous de la tôle de 40 po, de la cloison de 62 po et de la tôle de 121 po, jusqu'aux
//   phares (P079) ; trous de flanc de 70 po vers les capteurs de vitesse des moteurs de roue avant ;
// - organes desservis : démarreur et connecteur J1 du calculateur (P031), alternateur (P067), pompe d'avancement
//   (P117 : bobines de cylindrée S1 S2, capteurs de pression M1 M2 de P079, capteur de cylindrée), bloc des
//   électrovalves de frein / vitesses (P117, bloc 9 sur le couvercle du caisson gauche : bobines PB1 PB2 MS1 MS2) et
//   capteurs de pression (bloc 13), valve de contrôle de traction (P117, ligne 5), filtre de gavage (P137), transducteur
//   de température du réservoir droit (P079), coupe-batterie (P079), pompe de graissage (P163), pompe de remplissage
//   d'huile (estimée), masse du cadre, capteur de direction P227 (cordon M12), capteurs de vitesse des roues (cordons
//   M12), feux arrière de la cabine, gyrophare (P079), extinction d'incendie (P147), pédales électroniques (P049).
// Cotes : gaines annelées PMA tailles 10, 12, 17, 23 (Ø ext. 13, 15,8, 21,2, 28,5 mm, du commerce), raccords Y / T /
// réductions à ces tailles, presse-étoupes 1/2 et 3/4 NPT, fiches DIN 43650 forme B (sur les connecteurs de bobine
// dessinés par P117), Deutsch DT 4 et 3 voies, cordons M12 coudés. Longueurs : la liste donne 7, 18, 19 et 25 m
// (tailles 23, 17, 12, 10) ; les tracés modélisés font 8,0, 15,9, 19,6 et 19,8 m (boucles de réserve non dessinées).
// Une ligne au mètre = un seul objet : toutes les gaines d'une taille en un maillage. Trousses (29, 30) non dessinées.
// Hors tout ≈ 8,2 × 1,5 × 2,1 m.
import * as THREE from 'three';
import { inch } from '../dim.js';
import { SORTIES, GAINE_OD } from './P073.js';
import { POSE_ARRIERE } from './P065.js';
import { sonde3848 } from './P079.js';
import { FILTRATION } from './P139.js';

const POSE_FAISCEAU = POSE_ARRIERE;

const I = inch;
const RG = { 10: GAINE_OD[10] / 2, 12: GAINE_OD[12] / 2, 17: GAINE_OD[17] / 2, 23: GAINE_OD[23] / 2 };

/** Point du repère du boîtier arrière ramené au repère du porteur. */
function boitier(p) {
  const [x, y, z] = p, q = POSE_FAISCEAU.rot[1];
  return [POSE_FAISCEAU.pos[0] + x * Math.cos(q) + z * Math.sin(q), POSE_FAISCEAU.pos[1] + y, POSE_FAISCEAU.pos[2] - x * Math.sin(q) + z * Math.cos(q)];
}
function boitierDir(d) {
  const q = POSE_FAISCEAU.rot[1];
  return [d[0] * Math.cos(q) + d[2] * Math.sin(q), d[1], -d[0] * Math.sin(q) + d[2] * Math.cos(q)];
}
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

/** Bout d'un presse-étoupe du boîtier arrière (n° de la légende) et un point 2 cm plus loin dans l'axe. */
function sortieR(n) {
  const s = SORTIES[n];
  const p = boitier(s.p), d = boitierDir(s.d);
  return [p, add(p, d, 0.025)];
}

/** Bout d'un presse-étoupe du tableau de bord (n° 1 à 7) : dessous de la console, gaine vers le bas. */
const PX_DASH = { 6: 493, 7: 547, 2: 600, 3: 653, 4: 707, 5: 760, 1: 814 };
function sortieD(n) {
  const x = -3.11 + (PX_DASH[n] - 535) * (0.62 / 740);
  return [[x, 1.506, -0.2075], [x, 1.48, -0.2075]]; // (bout de gaine sous l'écrou du presse-étoupe)
}

/** Gaine annelée le long des points (spline centripète) : nervures par modulation du rayon. */
function annele(pts, r, pas = 0.018) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  const L = curve.getLength();
  const n = Math.max(6, Math.round(L / (pas / 2)));
  const radial = 6;
  const geo = new THREE.TubeGeometry(curve, n, r, radial, false);
  const pos = geo.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    curve.getPointAt(i / n, c);
    const k = i % 2 ? 0.84 : 1;
    for (let j = 0; j <= radial; j++) {
      const idx = i * (radial + 1) + j;
      v.fromBufferAttribute(pos, idx).sub(c).multiplyScalar(k).add(c);
      pos.setXYZ(idx, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  geo.userData.edgeAngle = 80;
  return { geo, L };
}

export default function P077(api) {
  const { S } = api;
  const { at, group, box, cyl, lathe } = S;
  const V3 = (p) => new THREE.Vector3(...p);
  const Y = new THREE.Vector3(0, 1, 0);
  /** Oriente un objet construit le long de +y vers la direction d, posé en p. */
  const vers = (o, p, d) => {
    const g = group(o);
    g.position.copy(V3(p));
    g.quaternion.setFromUnitVectors(Y, V3(d).normalize());
    return g;
  };
  const dir = (a, b) => V3(b).sub(V3(a)).normalize().toArray();

  // ------------------------------------------------------------ tracés (taille, points)
  const routes = [];
  const R = (taille, ...pts) => { routes.push({ taille, pts }); return pts; };
  // Allées sur le pont du cadre motorisé, à ±0,33 (entre les cornières du capot de transmission, à ±0,35 et plus).
  const yA = 0.968, yB = 0.99;
  // Couloir du flanc gauche du cadre motorisé (repris de bout en bout) : nappe arrière à plat (y = yN) sous la fourrure
  // du capot de transmission et à côté des boyaux de P117 (z ≤ −0,3725), montée à x = xM derrière les chapes du vérin
  // de direction gauche, allée basse (y = yL) sous le vérin et à l'intérieur des descentes des boyaux de réservoir de
  // P117, passage par la lumière basse gauche de la traverse avant (x = −0,378, y = yT), éventail devant elle vers les
  // presse-étoupes du boîtier arrière. Ordre des gaines de l'extérieur vers l'intérieur : 5, 4, 3, 1, puis 7.
  // (le long des supports arrière du moteur, x ≈ −2,12 à −2,0, z ≈ −0,36 à −0,24, la nappe passe à l'intérieur, à yH,
  //  au-dessus de la conduite de graissage P201 couchée sur la trappe du pont)
  const yN = 0.976, yH = 1.0, yL = 0.655, yT = 0.63, xM = -1.09;
  const ZH = { 5: -0.236, 4: -0.22, 3: -0.196, 1: -0.166, 7: -0.142 };
  const ZN = { 5: -0.362, 4: -0.346, 3: -0.322, 1: -0.292, 7: -0.268 };
  const ZL = { 5: -0.342, 4: -0.326, 3: -0.302, 1: -0.272, 7: -0.248 };
  const ZT = { 5: -0.39, 4: -0.37, 3: -0.345, 1: -0.31 };
  /** Couloir de l'arrière (x = x0, nappe) vers la traverse : nappe, montée, allée basse, traversée, éventail (y avant yf). */
  const couloir = (n, x0, yf) => [...(x0 < -1.6 ? [[x0, yH, ZH[n]], [-1.85, yH, ZH[n]], [-1.62, yN, ZN[n]]] : [[x0, yN, ZN[n]]]), [xM - 0.03, yN, ZN[n]], [xM, 0.93, ZN[n] + 0.01], [xM, 0.7, ZL[n]], [xM + 0.03, yL, ZL[n]],
    [-0.45, yL, ZL[n]], [-0.4, yT, ZT[n]], [-0.355, yT, ZT[n]], [-0.345, yf, ZT[n]], [-0.335, yf, -0.43], [-0.325, yf, -0.45]];
  const SG = (n) => sortieR(n); // presse-étoupe du boîtier arrière
  const DG = (n) => sortieD(n); // presse-étoupe du tableau de bord
  // Descente dans la console et passage de la cloison avant de la cabine (x = -2,68) côte à côte à y = 1,035, à gauche
  // du réservoir de carburant (P035), au-dessus du répartiteur de graissage (P163) et sous la traverse basse du radiateur (P039) ; descente
  // devant le moteur (x = -2,26) vers les allées.
  const cab = (n, z) => { const [p, q] = DG(n); return [p, q, [p[0], 1.3, -0.2075], [p[0] + 0.05, 1.1, (z - 0.2075) / 2], [-2.76, 1.035, z], [-2.62, 1.035, z], [-2.36, 1.035, z], [-2.28, 1.02, z]]; };

  // Dash 1 → boîtier arrière 3 : tronc taille 23 (allée gauche basse, z = -0,41), montée derrière la face avant du
  // caisson gauche (x = -0,40), passage sous le boîtier (y = 0,55), presse-étoupe à 45°.
  {
    const [p, q] = SG(3);
    R(23, ...cab(1, -0.175), [-2.22, 1.01, -0.19], ...couloir(3, -2.14, 0.55), [-0.325, 0.55, -0.78], [-0.35, 0.63, -0.85], q, p);
  }
  // Dash 5 → connecteur J1 du calculateur moteur : taille 17, câble de communication (32) et résistance (33) au bout.
  const ecm = [-1.9, 1.36, 0.345];
  R(17, ...cab(5, -0.094), [-2.22, 0.99, 0.1], [-2.14, 0.985, 0.17], [-1.99, 0.985, 0.17], [-1.94, 1.0, 0.36], [-1.92, 1.2, 0.37], ecm);

  // Dash 3 → pompe d'avancement 1012935 (P117) : 17 jusqu'au Y (6), puis 12 et 10 : capteur de cylindrée (dessus),
  // bobines S1 S2 de la commande de cylindrée (flanc gauche de la pompe), capteurs de pression M1 M2 (P079).
  const y3 = [-1.2, 0.99, 0.26];
  R(17, ...cab(3, -0.067), [-2.22, 0.99, 0.12], [-2.14, 0.985, 0.195], [-1.3, 0.985, 0.195], y3);
  const t3 = [-1.2, 1.25, 0.24], y3b = [-1.2, 1.52, -0.19], y3c = [-1.06, 1.2, 0.22];
  R(12, y3, [-1.2, 1.1, 0.26], t3);
  R(12, t3, [-1.21, 1.42, 0.2], [-1.21, 1.53, 0.08], [-1.2, 1.54, -0.08], y3b);
  const dep = [-1.13, 1.5, 0.06];
  R(10, t3, [-1.13, 1.3, 0.23], [-1.1, 1.45, 0.14], [-1.12, 1.5, 0.08], dep);
  const s1 = [-1.23, 1.43, -0.17], s2 = [-1.17, 1.43, -0.17];
  R(10, y3b, [-1.225, 1.48, -0.18], s1);
  R(10, y3b, [-1.175, 1.48, -0.18], s2);
  R(12, y3, [-1.1, 1.05, 0.25], y3c);
  // Capteurs de pression M1 M2 de P079, vissés en haut des flancs du carter de la pompe (axe y = 1,38), inclinés de
  // (0 ; 0,55 ; ±0,835) : fiche Deutsch sur le haut du capteur (CAPT), bout de gaine au dos de la fiche.
  const CAPT = [[-1.14, -1], [-1.2, 1]].map(([x, s]) => ({ s, d: [0, 0.55, s * 0.835], p: [x, 1.38 + 0.094 * 0.55 + 0.08 * 0.55, s * (0.094 * 0.835 + 0.08 * 0.835)] }));
  const m2 = add(CAPT[1].p, CAPT[1].d, 0.05), m1 = add(CAPT[0].p, CAPT[0].d, 0.05);
  R(10, y3c, [-1.09, 1.3, 0.285], [-1.17, 1.42, 0.285], [-1.2, 1.5, 0.23], m2);
  R(10, y3c, [-1.115, 1.32, 0.24], [-1.12, 1.47, 0.215], [-1.095, 1.515, 0.12], [-1.075, 1.522, 0.0], [-1.1, 1.515, -0.14], [-1.13, 1.512, -0.2], m1);

  // (le long du flanc droit, à l'extérieur du flexible 31 de P083 qui descend au fond du vérin de direction droit)
  // Dash 2 → bloc des électrovalves de frein / vitesses (P117, bloc 9 sur le couvercle du caisson gauche) : allée
  // droite, montée dans le capot de transmission, traversée au-dessus des blocs, sortie par le flanc gauche du capot ;
  // capteurs de pression (frein de parc, gavage) sur la face avant du bloc, bobines PB1 PB2 MS1 MS2.
  const y2 = [-0.8, 1.42, -0.62], t2 = [-0.8, 1.46, -0.78], y2a = [-0.95, 1.46, -0.87], y2b = [-0.86, 1.46, -0.925]; // (y2b dans le coffre, à 2,5 cm de son flanc)
  R(17, ...cab(2, -0.04), [-2.22, 0.99, 0.14], [-2.14, 0.985, 0.22], [-1.0, 0.985, 0.22], [-0.9, 0.972, 0.25], [-0.78, 0.975, 0.31], [-0.68, 0.975, 0.32], [-0.6, 0.975, 0.305], [-0.585, 1.05, 0.27], [-0.6, 1.2, 0.25],
    [-0.6, 1.4, 0.15], [-0.6, 1.4, -0.3], [-0.64, 1.38, -0.44], [-0.75, 1.38, -0.53], y2);
  R(12, y2, [-0.8, 1.45, -0.7], t2);
  const capt = [-0.65, 1.38, -0.94];
  R(12, t2, [-0.72, 1.45, -0.88], [-0.66, 1.42, -0.93], capt);
  const COIL = [0, 1, 2, 3].map((k) => [-0.981 + 0.034 * k + 0.0215, 1.337, -0.91]);
  const fin = (c) => [c[0], c[1] + 0.03, c[2]];
  R(12, t2, [-0.88, 1.47, -0.83], y2a);
  R(10, y2a, [-0.958, 1.42, -0.9], fin(COIL[0]));
  R(10, y2a, [-0.926, 1.42, -0.9], fin(COIL[1]));
  R(12, y2, [-0.82, 1.44, -0.8], [-0.84, 1.47, -0.9], y2b);
  R(10, y2b, [-0.891, 1.42, -0.92], fin(COIL[2]));
  R(10, y2b, [-0.858, 1.42, -0.92], fin(COIL[3]));

  // Dash 7 → réservoirs : T (10) vers la sonde d'huile de boucle, Y (7) vers le bypass du filtre de gavage (P137) et le
  // transducteur de température du réservoir hydraulique droit (P079, face extérieure de P155).
  const t7 = [-1.3, yN, ZN[7]], y7 = [-0.405, 1.05, -0.362];
  R(12, ...cab(7, -0.13), [-2.22, 1.01, -0.138], [-2.14, yH, ZH[7]], [-1.85, yH, ZH[7]], [-1.62, yN, ZN[7]], t7);
  const temp = [-1.31, 1.12, -0.24];
  R(12, t7, [-1.31, 1.02, -0.3], temp);
  // (vers le Y 7 par le couloir puis une montée à l'extérieur du vérin de direction, lumière de la tôle de dessus)
  R(12, t7, ...couloir(7, -1.2, yT).slice(1, 6), [-0.425, yL, ZL[7]], [-0.41, 0.71, -0.3], [-0.405, 0.725, -0.365], [-0.405, 0.85, -0.368], [-0.405, 0.99, -0.365], y7);
  // (le long du pan coupé de la cuve, puis en boucle vers la fiche, dans l'axe du capteur)
  const filtre = [-0.99, 1.6, -0.62], [xs, ys, zs] = sonde3848();
  R(10, y7, [-0.4, 1.2, -0.37], [-0.405, 1.4, -0.4], [-0.42, 1.47, -0.45], [-0.5, 1.47, -0.49], [-0.88, 1.47, -0.54], [-0.93, 1.56, -0.6], [-0.965, 1.6, -0.62], filtre);
  R(10, y7, [-0.38, 1.075, -0.34], [-0.375, 1.09, -0.26], [-0.37, 1.09, 0.25], [-0.365, 1.07, 0.36], [-0.36, 0.98, 0.45], [-0.39, 0.85, 0.5], [-0.484, 0.79, 0.585], [-0.568, 0.782, 0.692], [-0.652, 0.78, 0.803],
    [-0.735, 0.779, 0.905], [xs + 0.085, ys + 0.007, zs + 0.068], [xs + 0.03, ys + 0.003, zs + 0.078], [xs + 0.004, ys, zs + 0.052], [xs, ys, zs + 0.026]);

  // Dash 6 → pédales électroniques (nez de la console) : 12 puis Y (7) et 10.
  const y6 = [-3.1, 0.76, -0.1];
  R(12, ...DG(6), [-3.145, 1.3, -0.2075], [-3.12, 0.95, -0.16], y6);
  const pedT = [-3.13, 0.72, 0.1], pedB = [-3.13, 0.72, -0.06];
  R(10, y6, [-3.06, 0.73, -0.02], [-3.07, 0.72, 0.08], [-3.1, 0.72, 0.1], pedT);
  R(10, y6, [-3.05, 0.72, -0.1], [-3.08, 0.72, -0.06], pedB);

  // Dash 4 → feux arrière, klaxon et feux de position (caisson de la paroi arrière de la cabine), gyrophare, extinction.
  // (T 11 dans la cabine, contre la cloison avant : gyrophare par le passe-câbles de la cloison à 1,035 m, extinction
  //  par la traversée basse de la cloison, de la platine et de la tôle arrière du cadre, z = 0,45, y = 0,80)
  const y4 = [-3.0, 0.75, -0.12], t4 = [-4.02, 0.9, 0.0], t11 = [-2.83, 0.76, 0.05];
  R(17, ...DG(4), [-2.966, 1.3, -0.2075], [-2.97, 0.95, -0.16], y4);
  R(12, y4, [-3.05, 0.7, -0.24], [-3.2, 0.69, -0.3], [-3.6, 0.69, -0.3], [-3.92, 0.7, -0.1], t4);
  const feuG = [-4.12, 1.14, -0.35], feuD = [-4.12, 1.14, 0.35];
  R(12, t4, [-4.05, 1.05, -0.2], [-4.11, 1.1, -0.33], feuG);
  R(12, t4, [-4.05, 1.05, 0.2], [-4.11, 1.1, 0.33], feuD);
  R(12, y4, [-2.95, 0.74, -0.06], [-2.92, 0.75, 0.02], t11);
  const gyro = [-2.62, 1.925, 0.85], feu = [-2.7, 0.8, 0.55];
  R(10, t11, [-2.83, 0.9, 0.055], [-2.84, 1.0, 0.06], [-2.8, 1.035, 0.06], [-2.745, 1.06, 0.04], [-2.73, 1.15, 0.015], [-2.73, 1.44, 0.015], [-2.73, 1.47, 0.3], [-2.73, 1.5, 0.5], [-2.73, 1.82, 0.6], [-2.7, 1.89, 0.78], [-2.66, 1.9, 0.83], gyro);
  R(10, t11, [-2.83, 0.77, 0.25], [-2.82, 0.8, 0.43], [-2.79, 0.8, 0.45], [-2.72, 0.8, 0.45], [-2.7, 0.8, 0.5], feu);

  // ---------------------------------------------------------------- boîtier arrière
  // Le boîtier (P065 : face avant du caisson avant gauche) a ses presse-étoupes sous le fond (y ≈ 0,73) : les gaines
  // passent sous lui vers l'intérieur, à des hauteurs étagées, puis montent dans la fente entre le caisson et le cadre
  // (z ≈ -0,42) jusqu'aux allées du dessus du cadre ; celles du côté droit traversent au-dessus du bossage haut
  // d'articulation (y = 1,01) ; celles de l'avant longent le flanc gauche du cadre avant.
  // 1 → coupe-batterie (face avant du capot moteur, au-dessus du caisson gauche, photo ph26), démarreur, bougies de
  // préchauffage, alternateur (taille 23, deux T-23, Y 23-17-17).
  // (T-23 et descente le long de la face intérieure du flanc gauche, z ≈ −0,395 : hors du vérin de direction gauche)
  const tb2 = [-1.45, yN, ZN[1]], y5 = [-1.95, yH, ZH[1]];
  const c1 = couloir(1, -1.3, 0.5), tb1 = [-0.43, yL, ZL[1]];
  {
    const [p, q] = SG(1);
    R(23, p, q, [-0.36, 0.6, -0.95], [-0.33, 0.505, -0.85], ...c1.slice(5).reverse().slice(0, -1), tb1, ...c1.slice(0, 5).reverse(), tb2, [-1.5, yN, ZN[1]], [-1.62, yN, ZN[1]], [-1.85, yH, ZH[1]], y5);
  }
  const coupe = [-1.14, 1.29, -0.68];
  // (montée vers le coupe-batterie par la lumière de la tôle de dessus de l'avant du caisson, x réel −0,205 à −0,14, puis
  //  par-dessus la tôle de rive de la cuve gauche, derrière le pied du reniflard, sous les allées des boyaux du coffre ; encoche du coin de la tôle avant du capot de transmission, P047)
  R(23, tb1, [-0.445, 0.69, -0.3], [-0.445, 0.705, -0.385], [-0.445, 0.99, -0.388], [-0.445, 1.08, -0.4], [-0.445, 1.2, -0.412], [-0.45, 1.262, -0.415], [-0.5, 1.28, -0.455], [-0.56, 1.278, -0.51], [-0.63, 1.268, -0.58], [-1.0, 1.265, -0.6], [-1.12, 1.265, -0.68], coupe);
  const dem = [-1.6, 1.31, -0.25];
  R(10, tb2, [-1.52, 1.02, -0.34], [-1.57, 1.2, -0.28], dem);
  const bougie = [-1.8, 1.7, -0.22], alter = [-1.99, 1.6, 0.34];
  const redB = [-1.9, 1.3, -0.37];
  R(17, y5, [-1.98, 1.02, -0.37], redB);
  R(12, redB, [-1.86, 1.55, -0.34], bougie);
  R(17, y5, [-1.93, 1.005, -0.25], [-1.9, 1.012, 0.1], [-1.9, 1.012, 0.42], [-1.93, 1.1, 0.49], [-1.96, 1.5, 0.495], [-1.98, 1.6, 0.4], alter); // (contre le flanc du capot, à l'extérieur du boyau à gazole P033)
  // 4 → masse du cadre (taille 12, 56 po) : allée haute gauche, cosse sur le flanc du cadre.
  {
    const [p, q] = SG(4);
    R(12, p, q, [-0.34, 0.66, -0.93], [-0.325, 0.595, -0.8], ...couloir(4, -1.24, 0.595).reverse(), [-1.27, 0.92, -0.36], [-1.27, 0.9, -0.47], [-1.36, 0.88, -0.45], [-1.4, 0.86, -0.445]);
  }
  // 5 → pompe de remplissage d'huile (taille 10, 72 po) : moteur du groupe de filtration (P139) sur la tablette du garde-boue
  // gauche ; montée entre le cadre et le garde-boue, par-dessus le bord de la tablette, bout de gaine près des deux bornes du
  // moteur (photo ph26), protège-bornes 34 / 35.
  const { xm: [xmo], y: ymo, z: zmo } = FILTRATION, remp = [xmo + 0.134, ymo + 0.091, zmo + 0.067];
  const BORNES = [[xmo + 0.06, ymo + 0.062, zmo + 0.006], [xmo + 0.085, ymo + 0.062, zmo - 0.008]];
  {
    const [p, q] = SG(5);
    R(10, p, q, [-0.34, 0.68, -0.87], [-0.325, 0.63, -0.75], ...couloir(5, -1.22, 0.63).reverse(), [-1.314, 1.03, -0.402], [-1.335, 1.24, -0.465], [-1.355, 1.449, -0.531],
      [-1.379, 1.539, -0.661], [-1.401, 1.625, -0.785], remp); // (sous le tube d'admission d'air P225)
  }
  // Montée commune du côté droit : contre la paroi intérieure du boîtier (x = -0,34, z = -0,40), traversée au-dessus
  // du bossage haut d'articulation (y = 1,012), descente vers les allées droites.
  // (traversée à 1,085 : au-dessus de l'oreille haute de l'embase du cadre avant P003, dessus à 1,068)
  const traverse = (y0, zf, xl) => [[-0.335, y0, -0.44], [-0.34, y0 + 0.04, -0.401], [-0.34, 0.98, -0.4], [-0.34, 1.075, -0.345], [-0.34, 1.09, -0.28],
    [-0.34, 1.09, 0.28], [-0.34, 1.075, 0.345], [-0.38, 0.995, zf - 0.02], [xl, yA, zf]];
  // 6 → pompe de graissage du porteur (taille 10, 60 po) : allée droite, traversée sous le ventilateur.
  // (du côté gauche, par-dessus le bord du pont et sous lui par l'échancrure du flanc ; les fils du cordon de la pompe, P169,
  //  entrent dans le bout de la gaine)
  const graiss = [-2.704, 0.403, -0.293];
  {
    const [p, q] = SG(6);
    R(10, p, q, [-0.33, 0.72, -0.49], ...traverse(0.715, 0.33, -0.46), [-1.0, yA, 0.33], [-1.6, yA, 0.33], [-2.13, yA, 0.33], [-2.2, 0.972, 0.3], [-2.54, 0.972, -0.206], [-2.57, 0.97, -0.42], [-2.574, 0.966, -0.6], [-2.576, 0.93, -0.645], [-2.6, 0.84, -0.575],
      [-2.67, 0.636, -0.39], [-2.695, 0.53, -0.37], [-2.704, 0.4, -0.366], [-2.704, 0.352, -0.344], [-2.704, 0.352, -0.312], graiss);
  }
  // 7 → capteurs de vitesse des roues arrière (17 → 12 → Y → 10, cordons M12).
  const y7r = [-1.27, 0.875, 0.445], red7 = [-0.319, 0.7, -0.582];
  {
    const [p, q] = SG(7);
    R(17, p, q, red7);
    R(12, red7, [-0.325, 0.69, -0.55], [-0.33, 0.69, -0.48], ...traverse(0.69, 0.33, -0.45), [-1.2, yA, 0.33], [-1.25, 0.92, 0.38], y7r);
    // (Y dans la lumière du flanc droit, branches sous le rebord du pont, à l'extérieur des flancs)
    R(10, y7r, [-1.4, 0.865, 0.47], [-1.75, 0.865, 0.475], [-1.85, 0.83, 0.48], [-1.85, 0.79, 0.47]);
    // (passage sous le cadre motorisé, bas des flancs à 0,40)
    R(10, y7r, [-1.3, 0.8, 0.465], [-1.3, 0.6, 0.465], [-1.3, 0.42, 0.45], [-1.3, 0.37, 0.3], [-1.3, 0.37, -0.3], [-1.3, 0.42, -0.45], [-1.3, 0.6, -0.465], [-1.32, 0.8, -0.47], [-1.45, 0.865, -0.475],
      [-1.75, 0.865, -0.475], [-1.85, 0.83, -0.475], [-1.85, 0.79, -0.47]);
  }
  // 9 → valve de contrôle de traction 1012950 (P117, ligne 5 : deux bobines sur le flanc intérieur du bloc avant,
  // sous le capot de transmission) : 17 → 12 → Y → 10 ; trousses de connecteurs 29 non dessinées.
  // (dans le capot de transmission, la gaine passe au-dessus de la nappe des boyaux des moteurs avant de P117 et du boyau
  //  de drain 78, qui se croisent à y ≈ 1,10 ; Y au-dessus du bloc avant, branches descendant sur les bobines)
  const y9 = [-0.84, 1.205, -0.06], red9 = [-0.319, 0.705, -0.461];
  {
    const [p, q] = SG(9);
    R(17, p, q, red9);
    R(12, red9, [-0.327, 0.7, -0.445], [-0.335, 0.7, -0.44], [-0.34, 0.74, -0.401], [-0.34, 0.98, -0.4], [-0.34, 1.06, -0.36], [-0.35, 1.085, -0.28], [-0.39, 1.09, -0.12],
      [-0.45, 1.1, -0.085], [-0.5, 1.15, -0.085], [-0.54, 1.195, -0.083], [-0.62, 1.215, -0.075], [-0.74, 1.215, -0.065], y9);
    R(10, y9, [-0.89, 1.18, -0.075], [-0.91, 1.13, -0.095], [-0.9135, 1.1, -0.108]);
    R(10, y9, [-0.85, 1.17, -0.075], [-0.856, 1.13, -0.095], [-0.8575, 1.1, -0.108]);
  }
  // 8 → feux et phares de l'avant (taille 17, 21 pi) : vers l'intérieur sous le boîtier, le long du cadre avant à
  // l'extérieur du flanc en V, par-dessus le flanc, puis dans le cadre par les trous des tôles ; Y (6) vers les phares.
  // (dans les trous des tôles de 40 et 62 po, la gaine passe à côté des boyaux des moteurs avant de P117 : côté
  //  extérieur dans le trou de 40 po, sous eux dans celui de 62 po)
  const avD = [[0.43, 0.875, -0.43], [0.575, 0.88, -0.37], [0.572, 0.8, -0.3], [0.62, 0.72, -0.27], [1.016, 0.627, -0.255],
    [1.3, 0.625, -0.255], [1.575, 0.662, -0.254], [2.0, 0.69, -0.25], [2.6, 0.71, -0.22], [3.07, 0.697, -0.203]];
  const y8 = [3.45, 0.72, -0.08];
  {
    const [p, q] = SG(8);
    R(17, p, q, [-0.319, 0.705, -0.5], [-0.3, 0.72, -0.43], [-0.26, 0.78, -0.405], [-0.1, 0.88, -0.405], [0.2, 0.89, -0.425], ...avD, y8);
    for (const s of [-1, 1]) R(12, y8, [3.7, 0.74, s * 0.14], [3.98, 0.8, s * 0.178], [4.03, 0.93, s * 0.178], [4.08, 0.955, s * 0.178], [4.11, 0.955, s * I(7)]);
  }
  // 2 → capteurs de vitesse des roues avant et capteur de direction (17 → 12, T, Y, 10, cordons M12).
  const red2 = [-0.319, 0.69, -0.918], t2r = [-0.24, 0.64, -0.43], y2r = [1.64, 0.665, 0.2]; // (Y à côté du trou de 4 po de la cloison de 62 po, où passe le boyau de frein de P117)
  const dirc = [-0.13, 0.7, -0.07];
  {
    const [p, q] = SG(2);
    R(17, p, q, red2);
    R(12, red2, [-0.3, 0.645, -0.88], [-0.29, 0.64, -0.6], t2r, [-0.18, 0.7, -0.41], [0.0, 0.76, -0.43], [0.2, 0.85, -0.38], [0.35, 0.895, -0.385],
      [0.435, 0.89, -0.36], [0.437, 0.8, -0.3], [0.47, 0.68, -0.29], [0.52, 0.635, -0.24], [0.65, 0.6, -0.05], [0.85, 0.6, 0.15], [1.016, 0.627, 0.255], [1.3, 0.625, 0.255], [1.575, 0.662, 0.254], y2r);
    R(10, t2r, [-0.2, 0.635, -0.33], [-0.17, 0.655, -0.2], [-0.15, 0.67, -0.12], dirc);
    for (const s of [-1, 1]) {
      // (dans les trous de flanc de 70 po, à 35 mm en avant des deux boyaux du moteur de roue de P117)
      R(10, y2r, [1.68, 0.68, s * 0.3], [1.8, 0.672, s * 0.44], [1.813, 0.672, s * 0.478], [1.86, 0.66, s * 0.52], [1.92, 0.65, s * 0.535], [2.3, 0.65, s * 0.545], [2.42, 0.62, s * 0.545]);
    }
  }

  // ------------------------------------------------------------ gaines (une ligne par taille)
  const L = {};
  const noir = S.box(0.01, 0.01, 0.01, 'black').material;
  for (const [ref, taille] of [['1', 23], ['2', 17], ['3', 12], ['4', 10]]) {
    const geos = [];
    L[taille] = 0;
    for (const r of routes.filter((q) => q.taille === taille)) { const { geo, L: l } = annele(r.pts, RG[taille]); geos.push(geo); L[taille] += l; }
    const m = new THREE.Mesh(mergeAll(geos), noir);
    api.part(ref, group(m), [0, 0.15, 0]);
  }

  // ------------------------------------------------------------ raccords de gaine (nylon noir)
  const nylon = 'black';
  /** Écrou de raccord tourné vers d, au bord du corps (rayon de gaine rc). */
  const port = (p, d, rc, len = 0.03) => vers(lathe([[0, 0], [rc * 1.45, 0], [rc * 1.5, len * 0.55], [rc * 1.3, len * 0.8], [rc * 1.12, len], [0, len]], nylon, { seg: 16 }), p, d);
  /** Sorties d'un raccord posé au point p : chaque tracé qui passe par p (vers ses voisins) ou en part. */
  const egal = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 1e-6;
  const sorties = (p) => {
    const out = [];
    for (const r of routes) r.pts.forEach((q, i) => {
      if (!egal(q, p)) return;
      if (i > 0) out.push([r.pts[i - 1], r.taille]);
      if (i < r.pts.length - 1) out.push([r.pts[i + 1], r.taille]);
    });
    return out;
  };
  /** Raccord Y / T : corps au point p, un écrou par sortie (taille de la gaine). */
  const RJ = (ref, p, ex = [0, 0.12, 0]) => {
    const so = sorties(p);
    const rmax = Math.max(...so.map(([, t]) => RG[t]));
    const g = group(at(S.ball(rmax * 1.55, nylon), p));
    for (const [q, t] of so) g.add(port(p, dir(p, q), RG[t], 0.035 + RG[t]));
    api.part(ref, g, ex);
  };
  // 5 — Y 23-17-17 ; 6 — Y 17-12-12 (×4) ; 7 — Y 12-10-10 (×9) ; 8 — T-23 (×2) ; 10 — T 12 (×5) ; 11 — T 10.
  RJ('5', y5);
  for (const p of [y3, y2, y4, y8]) RJ('6', p);
  for (const p of [y3b, y3c, y2a, y2b, y7, y6, y7r, y9, y2r]) RJ('7', p);
  for (const p of [tb1, tb2]) RJ('8', p);
  for (const p of [t3, t2, t7, t4, t2r]) RJ('10', p);
  RJ('11', t11);
  // Réductions : manchon à deux écrous de tailles différentes, posé sur le tracé à k du point p vers q.
  const reduc = (ref, p, q, tg, tp, k = 0.05) => {
    const d = dir(p, q), c = add(p, d, k);
    api.part(ref, group(at(S.ball(RG[tg] * 1.5, nylon), c), port(c, d.map((v) => -v), RG[tg], 0.03), port(c, d, RG[tp], 0.03)), [0, 0.1, 0]);
  };
  // 14 — réduction 17-12 (×4) ; 15 — réduction 12-10 (×8) ; 12 — réduction 23/10 (×2).
  reduc('14', red7, [-0.325, 0.69, -0.55], 17, 12, 0);
  reduc('14', red9, [-0.327, 0.7, -0.445], 17, 12, 0);
  reduc('14', red2, [-0.3, 0.645, -0.88], 17, 12, 0);
  reduc('14', redB, bougie, 17, 12, 0);
  reduc('15', t3, [-1.13, 1.3, 0.23], 12, 10);
  reduc('15', [-2.92, 0.75, 0.02], t11, 12, 10, 0.02);
  reduc('15', t2r, [-0.2, 0.635, -0.33], 12, 10);
  for (const n of [5, 6]) { const [p, q] = SG(n); reduc('15', p, q, 12, 10, 0); }
  reduc('15', y7, [-0.39, 1.15, -0.36], 12, 10);
  reduc('15', t7, [-1.31, 1.02, -0.3], 12, 10, 0.06);
  reduc('15', t2, [-0.72, 1.45, -0.88], 12, 10, 0.05);
  reduc('12', tb2, [-1.52, 1.02, -0.34], 23, 10);
  reduc('12', [-2.72, 0.8, 0.5], feu, 10, 23, 0.05);

  // ------------------------------------------------------------ bouts de branche
  // 20 — raccord gaine 10 / PG9 (×7) ; 22 — fiche DIN 43650 (×6) sur les bobines d'électrovanne.
  // La fiche DIN enveloppe le connecteur de bobine dessiné par P117 (même place), raccord PG9 dessus, gaine par le haut.
  const din = (c) => group(box(0.0245, 0.031, 0.0225, 'black', { r: 0.002, pos: c }),
    at(cyl(0.0035, 0.004, 'steel', { seg: 10 }), [c[0], c[1], c[2] + 0.012], [Math.PI / 2, 0, 0]));
  const pg9 = (p, d) => vers(lathe([[0, 0], [0.0095, 0], [0.0095, 0.008], [0.0075, 0.01], [0.0075, 0.016], [0, 0.016]], nylon, { seg: 14 }), p, d);
  const bobines = [[-1.23, 1.402, -0.17], [-1.17, 1.402, -0.17], ...COIL];
  for (const c of bobines) {
    api.part('22', din(c), [0, 0.14, 0]);
    api.part('20', pg9([c[0], c[1] + 0.0155, c[2]], [0, 1, 0]), [0, 0.2, 0]);
  }
  api.part('20', pg9(add(filtre, [0.016, 0, 0]), [-1, 0, 0]), [0.08, 0, 0]);
  // 27 — fiches Deutsch DT 4 voies (×5) ; 31 — fiche Deutsch DT 3 voies A (pédale de frein / approche lente).
  const deutsch = (p, d, l = 0.045, w = 0.022) => vers(group(box(w, l, w, 'grey', { r: 0.003, pos: [0, l / 2, 0] }),
    box(w * 0.5, 0.008, w * 1.1, 'orange', { pos: [0, l * 0.75, 0] }), box(w * 0.9, 0.006, w * 0.9, 'rubber', { pos: [0, 0.003, 0] })), p, d);
  for (const c of [CAPT[1], CAPT[0]]) api.part('27', deutsch(c.p, c.d), [0, 0.08, c.s * 0.06]);
  api.part('27', deutsch(temp, [0.3, 1, 0.2]), [0, 0.08, 0]);
  api.part('27', deutsch([-0.67, 1.31, -0.94], [0, 1, 0]), [0, 0.08, 0]);
  api.part('27', deutsch([-0.63, 1.31, -0.94], [0, 1, 0]), [0, 0.08, 0]);
  api.part('31', deutsch(pedB, [0, 0, 1], 0.04, 0.019), [0, 0.06, 0.06]);
  // 19 — raccord 12 × 1/2 NPT sur la sonde du réservoir ; 26 — joint 3/4 ; 16 — raccord 23 × 3/4 NPT (extinction).
  api.part('19', vers(lathe([[0, 0], [I(0.42), 0], [I(0.42), I(0.3)], [I(0.55), I(0.3)], [I(0.55), I(0.62)], [RG[12] * 1.4, I(0.8)], [RG[12] * 1.1, I(1.1)], [0, I(1.1)]], nylon, { seg: 16 }),
    [xs, ys, zs], [0, 0, 1]), [0, 0, 0.1]);
  {
    const p = add(feu, [0, 0, 0.0]);
    api.part('16', vers(lathe([[0, 0], [I(0.5), 0], [I(0.5), I(0.35)], [I(0.7), I(0.35)], [I(0.7), I(0.7)], [RG[23] * 1.4, I(0.9)], [RG[23] * 1.1, I(1.2)], [0, I(1.2)]], nylon, { seg: 16 }), p, [0, 0, 1]), [0, 0.1, 0]);
    api.part('26', at(S.ring(I(0.75), I(0.52), I(0.1), 'rubber', { axis: 'z', seg: 20 }), add(p, [0, 0, 0.003])), [0, 0.05, 0]);
  }
  // 28 — cordons M12 coudés (×5) : du bout de gaine à la fiche du capteur (roues arrière, roues avant, direction).
  const cordon = (pts, axe) => {
    const g = group(S.cable(pts, 0.0028, { material: 'black' }));
    const e = pts[pts.length - 1];
    g.add(vers(group(box(0.016, 0.024, 0.016, 'black', { r: 0.003, pos: [0, -0.01, 0] }), at(cyl(0.009, 0.014, 'steel', { seg: 16 }), [0, 0.008, 0])), e, axe));
    return g;
  };
  for (const s of [-1, 1]) api.part('28', cordon([[-1.85, 0.81, s * 0.47], [-1.87, 0.79, s * 0.5], [-1.88, 0.766, s * 0.52]], [0, -1, 0]), [0, 0.08, s * 0.05]);
  for (const s of [-1, 1]) api.part('28', cordon([[2.32, 0.62, s * 0.545], [2.39, 0.6, s * 0.55], [2.425, 0.58, s * 0.56]], [1, 0, 0]), [0.08, 0, 0]);
  api.part('28', cordon([dirc, [-0.11, 0.69, -0.04], [-0.09, 0.69, -0.01], [-0.084, 0.705, -0.005]], [0, 1, 0]), [0, -0.06, 0]);
  // 32 — câble de communication blindé (paire torsadée) : sortie de gaine au calculateur moteur ; 33 — résistance
  // 120 Ω de fin de ligne ; connecteur J1 (du moteur, non listé) simplifié en fiche noire.
  {
    const j1 = [-1.89, 1.43, 0.31];
    api.part('32', S.cable([ecm, [-1.895, 1.4, 0.33], j1], 0.0035, { material: 'blackCast' }), [0, 0.05, 0.05]);
    api.part('33', vers(group(cyl(0.004, 0.03, 'blue', { seg: 12, pos: [0, 0.015, 0] }), cyl(0.0045, 0.008, 'black', { seg: 12, pos: [0, 0.033, 0] })), [-1.9, 1.38, 0.36], [0.2, 1, 0.3]), [0, 0.06, 0.06]);
  }
  // 34 / 35 — protège-bornes (rouge / noir) sur les bornes du moteur de la pompe de remplissage, fils sortis de la gaine.
  for (const [i, ref] of ['34', '35'].entries()) {
    const c = i ? 'black' : 'red', [x, y, z] = BORNES[i], e = i ? 0.003 : -0.003;
    api.part(ref, group(at(lathe([[0, 0], [0.011, 0], [0.012, 0.02], [0.006, 0.035], [0, 0.035]], c, { seg: 14 }), [x, y, z]),
      S.tube([[x, y + 0.033, z], [x + 0.004, y + 0.05, z + 0.003], [x + 0.022, y + 0.056, z + 0.017 + i * 0.006], [remp[0] - 0.012, remp[1] + 0.012, remp[2] - 0.02 + e], [remp[0] + 0.004, remp[1] - 0.004, remp[2] + 0.007 + e]], 0.0027, c, { seg: 24, radial: 8 })), [0, 0.05 + i * 0.02, -0.05]);
  }

  return { view: { dir: [0.7, 0.9, 1.1] } };
}

/** Fusion de géométries de tubes (positions, normales). */
function mergeAll(geos) {
  let n = 0;
  for (const g of geos) n += g.index ? g.index.count : g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  let o = 0;
  for (const g0 of geos) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    pos.set(g.attributes.position.array, o * 3);
    nor.set(g.attributes.normal.array, o * 3);
    o += g.attributes.position.count;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.userData.edgeAngle = 80;
  return geo;
}
