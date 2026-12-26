// P077 : faisceau 628-3100, d'après le dessin en deux feuilles (pages P026 et P027 : départs, dérivations, longueurs).
// Repère de la machine (x vers la foreuse, origine sous l'articulation). Gaine annelée tailles 23, 17, 12 et 10 ; tracé tenu
// contre les tôles : passage sous le plancher de cabine, dessus de la tablette du moteur, face intérieure du longeron.
import { S, G, T, fondre, tuyau, PI, E, V, THREE, bloc, chemin, tubeGeo, tubeE, longueur, poser, te, ygrec, reducteur, presse, joint, SORTIE, ficheDIN, presseDIN, deutsch, m12, collier, passe, modele, matE, manchonFil, cosse, axe } from './rep.js';
import { PRESSES, ZP } from './tableau.js';
import { sortieBoitier } from './boitier.js';

export const R = { 23: 0.0142, 17: 0.0106, 12: 0.0079, 10: 0.0064 };
const REF = { 23: '1', 17: '2', 12: '3', 10: '4' };
/** Phares et feux du bout foreuse (x, y ; et z du feu) ; passage du fil de klaxon dans le plancher de cabine. */
export const PHARE_AV = [4.1915, 0.6125], FEU_AV = [4.2165, 0.755, 0.2946], KLAXON = [-3.74, 0.658, 0.38];
export const POSE_TABLEAU = [-2.89, 1.592, -0.123];
const dash = (n) => { const [, x, r] = PRESSES[7 - n]; return [POSE_TABLEAU[0] + x, POSE_TABLEAU[1] - 0.001 - SORTIE(r), POSE_TABLEAU[2] + ZP]; };

/** Étages des gaines sur la face du ponton et du longeron gauche, par numéro de presse-gaine du boîtier arrière. */
const NIV = { 9: 0.71, 6: 0.6935, 8: 0.674, 7: 0.6535, 3: 0.629, 5: 0.6065, 2: 0.59, 4: 0.5735, 1: 0.549 };

export function tracer() {
  const G1 = { 23: [], 17: [], 12: [], 10: [] }, pieces = [], attaches = [], passes = [], fils = [];
  const run = (t, pts, o = {}) => { const c = chemin(pts, o.rc ?? R[t] * 5.5); G1[t].push(c); return pts[pts.length - 1]; };
  const p = (ref, o, e) => pieces.push([ref, o, e]);
  const att = (q, d, n, t) => attaches.push([q, d, n, R[t]]);
  const Yg = (ref, q, d, e, t, ts) => { const y = ygrec(q, d, e, R[t], R[ts]); p(ref, y.objet); return y; };
  // Fil sorti d'une gaine : manchon thermorétractable à la sortie de la gaine et à l'entrée de l'appareil.
  const bouts = [], fil = (pts, r = 0.0026, m = 'cableN', [a, b] = [1, 1]) => { fils.push([pts, r, m]); const n = pts.length, d = (i, j) => V(pts[i]).sub(V(pts[j])); if (a) bouts.push(manchonFil(pts[0], d(0, 1), r)); if (b) bouts.push(manchonFil(pts[n - 1], d(n - 1, n - 2), r)); };
  /** Gaine posée sur un axe calculé dans la machine complète (roulage/calcul-traces.mjs). */
  const route = (t, A, B, ref, passe) => { const c = axe(A, B, typeof t === 'number' ? R[t] : t.r, { groupe: 'electrique', ref: `P077/${ref}`, sol: false, mou: 1.02, passe }); if (typeof t === 'number') G1[t].push(new THREE.CatmullRomCurve3(c, false, 'centripetal').getPoints(c.length * 3)); return c; };

  // ================= du tableau de bord (P026) =================
  // Traversée console, arrière de cabine : fente y 1,02 à 1,25 ; puis tablette du moteur (dessus y = 0,95), contre l'aile gauche.
  const cab = (n, y, z, lane, t) => { const d = dash(n), r = lane; return [d, [d[0], y, d[2]], [-2.56, y, z], [-2.45, y, z], [-2.33, r[0], r[1]]]; };
  const voie = { 1: [0.9655, -0.395], 7: [0.9592, -0.3725], 2: [0.9905, -0.398], 3: [0.987, -0.3768], b: [1.0045, -0.3872] };
  // n° 1 -> boîtier arrière n° 3
  const r3 = sortieBoitier(3), F = -0.1005, face = (n) => { const s = sortieBoitier(n), l = NIV[n], x = F - (s.r < 0.01 ? 0.0065 : s.r < 0.012 ? 0.004 : 0); return { s, l, x }; };
  // arrivée au boîtier depuis l'intérieur du châssis : fenêtre de la cloison avant, puis face du ponton, puis montée
  const vers = (n, recule = 0.05) => { const { s, l, x } = face(n), b = s.p, h = [b[0] + s.d[0] * 0.012, b[1] + s.d[1] * 0.012, b[2]]; return [[-0.34, l, -0.41 + s.r + 0.002], [-0.21, l, -0.335], [x, l, -0.335], [x, l, b[2]], [x, Math.min(h[1] - 0.02, l + 0.2), b[2]], h, b]; };
  run(23, [...cab(1, 1.07, -0.165, voie[1]), [-1.1, ...voie[1]], [-0.98, 0.93, -0.394], [-0.86, NIV[3], -0.394], ...vers(3)], { rc: 0.075 });
  // n° 2 : frein de stationnement et rapports, sur le collecteur du ponton gauche
  run(17, [...cab(2, 1.07, -0.136, voie[2]), [-1.1, ...voie[2]], [-0.9, 1.02, -0.4], [-0.7, 1.06, -0.4], [-0.69, 1.3, -0.4], [-0.69, 1.31, -0.455]]);
  const y2 = Yg('6', [-0.69, 1.31, -0.5], [0, 0, -1], [1, 0, 0], 17, 12);
  p('10', te([-0.617, 1.32, -0.62], [0, 0, 1], [1, 0, 0], R[12]));
  run(12, [y2.a, [-0.64, 1.312, -0.56], [-0.617, 1.32, -0.6], [-0.617, 1.32, -0.62]], { rc: 0.05 });
  for (const [x0, xs, src] of [[-0.617, [-0.6, -0.633], [[-0.617, 1.32, -0.62]]], [-0.683, [-0.667, -0.7], [y2.b, [-0.69, 1.313, -0.6]]]]) {
    const y = Yg('7', [x0, 1.32, -0.745], [0, 0, -1], [1, 0, 0], 12, 10); run(12, [...src, y.entree]);
    xs.forEach((x, i) => { const q = i ? y.b : y.a; run(10, [q, [q[0], 1.322, -0.815], [x, 1.336, -0.868], [x, 1.45, -0.868], [x, 1.45, -0.908], [x, 1.387, -0.908]], { rc: 0.019 }); p('22', T(ficheDIN(), [x, 1.369, -0.908])); p('20', T(presseDIN(), [x, 1.369, -0.908])); });
  }
  run(12, [[-0.617, 1.32, -0.62], [-0.5, 1.322, -0.63], [-0.39, 1.34, -0.74], [-0.39, 1.43, -0.83], [-0.39, 1.43, -0.9], [-0.39, 1.402, -0.92]]);
  for (const x of [-0.41, -0.37]) { p('27', T(deutsch(4), [x, 1.334, -0.94])); for (const k of [-1, 0, 1]) fil([[-0.39 + k * 0.003, 1.41, -0.915], [x + k * 0.002, 1.38, -0.938], [x + k * 0.003, 1.358, -0.94]], 0.0016, k ? 'cableN' : 'cableR'); }
  // n° 3 : pompe de translation (cylindrée S1, S2, capteur de déplacement, pressions M1, M2)
  run(17, [...cab(3, 1.07, -0.109, voie[3]), [-1.1, ...voie[3]], [-1.0, 0.99, -0.34], [-0.985, 1.05, -0.305], [-0.985, 1.1, -0.3]]);
  const y3 = Yg('6', [-0.985, 1.13, -0.3], [0, 1, 0], [0, 0, 1], 17, 12), t3 = [-0.985, 1.25, -0.315];
  p('10', te(t3, [0, 1, 0], [1, 0, 0], R[12], R[12])); p('15', reducteur([-0.95, 1.25, -0.315], [1, 0, 0], R[12], R[10]));
  const y3b = Yg('7', [-0.955, 1.375, -0.29], [0, 1, 0], [1, 0, 0], 12, 10); run(12, [y3.b, [-0.985, 1.2, -0.315], [-0.985, 1.28, -0.315], y3b.entree], { rc: 0.05 });
  for (const [x, q] of [[-0.91, y3b.a], [-0.97, y3b.b]]) { run(10, [q, [x, 1.53, -0.285], [x, 1.53, -0.168], [x, 1.452, -0.168]], { rc: 0.03 }); p('22', T(ficheDIN(), [x, 1.434, -0.168])); p('20', T(presseDIN(), [x, 1.434, -0.168])); }
  run(10, [[-0.94, 1.25, -0.315], [-0.83, 1.25, -0.315], [-0.81, 1.33, -0.28], [-0.81, 1.4, -0.235], [-0.81, 1.4, -0.19]], { rc: 0.035 });
  p('30', poser(fondre(S.lathe([[0, -0.03], [0.012, -0.03], [0.0128, -0.028], [0.0128, -0.012], [0.0105, -0.01], [0.0105, 0.004], [0.0075, 0.01], [0.0066, 0.012]], E.noir, { seg: 18 }), T(S.nut(0.021, 0.006, 'zinc'), [0, -0.026, 0])), [-0.81, 1.4, -0.175], [0, 0, -1]));
  const y3c = Yg('7', [-0.955, 1.235, -0.255], [0.3, 1, 0], [1, 0, 0], 12, 10); run(12, [y3.a, y3c.entree], { rc: 0.03 });
  const M2 = [-0.88, 1.487, -0.164], M1 = [-0.94, 1.487, 0.164], dm = (s) => [0, 0.55, s * 0.835];
  for (const [q, s, src, via] of [[M2, -1, y3c.a, [[-0.88, 1.36, -0.25], [-0.855, 1.5, -0.27], [-0.88, 1.56, -0.255]]], [M1, 1, y3c.b, [[-0.95, 1.34, -0.235], [-1.0, 1.48, -0.225], [-1.0, 1.59, -0.15], [-0.99, 1.59, 0.16], [-0.94, 1.585, 0.25]]]]) {
    p('27', poser(deutsch(4), q, dm(s))); const b = V(q).addScaledVector(V(dm(s)), 0.026), b2 = V(q).addScaledVector(V(dm(s)), 0.055); run(10, [src, ...via, b2.toArray(), b.toArray()], { rc: 0.035 });
  }
  // n° 4 : bout cabine (phares, feux, klaxon), gyrophare, extinction
  const d4 = dash(4), y4 = Yg('6', [d4[0], 0.93, d4[2]], [0, -1, 0], [1, 0, 0], 17, 12); run(17, [d4, y4.entree]);
  p('15', reducteur(V(y4.a).add(V([0, -0.012, 0])), [0, -1, 0], R[12], R[10]));
  const t4 = [-3.745, 1.23, -0.08];
  run(12, [y4.b, [y4.b[0], 0.6702, -0.2075], [-3.4, 0.6702, -0.205], [-3.745, 0.6702, -0.08], [-3.745, 0.95, -0.08], t4], { rc: 0.05 });
  p('10', te(t4, [0, 0, 1], [0, -1, 0], R[12])); passes.push([[-3.31, 0.6702, -0.206], [1, 0, 0], R[12]], [[-3.745, 1.168, -0.08], [0, 1, 0], R[12]], [[-2.4975, 1.33, 0.4495], [1, 0, 0.12], R[10]]);
  for (const s of [-1, 1]) { run(12, [t4, [-3.745, 1.23, s * 0.34 - 0.0], [-3.715, 1.262, s * 0.42], [-3.7, 1.29, s * 0.42], [-3.727, 1.29, s * 0.42]], { rc: 0.03 }); fil([[-3.745, 1.236, s * 0.2], [-3.742, 1.285, s * 0.225], [-3.755, 1.29, s * 0.24], [-3.786, 1.29, s * 0.24]], 0.0026); }
  // Klaxon : par le fond du coffret des phares, le long de la façade, puis le plancher, chaque fois dans un passe-fil.
  fil([[-3.735, 1.224, 0.3], [-3.735, 1.1, 0.3], [-3.79, 1.0, 0.33], [-3.77, 0.85, 0.37], [KLAXON[0], 0.72, KLAXON[2]], KLAXON, [KLAXON[0], 0.6, KLAXON[2]], [-3.735, 0.51, 0.435], [-3.752, 0.468, 0.451], [-3.7865, 0.468, 0.451]], 0.0035);
  passes.push([[-3.735, 1.187, 0.3], [0, 1, 0], 0.0035], [KLAXON, [0, 1, 0], 0.0035]);
  const t11 = [-2.588, 0.76, 0]; p('11', te(t11, [0, 1, 0], [-1, 0, 0], R[10]));
  run(10, [[y4.a[0], y4.a[1] - 0.02, y4.a[2]], [y4.a[0], 0.78, -0.2], [-2.7, 0.76, -0.005], t11], { rc: 0.04 });
  run(10, [t11, [-2.588, 0.82, 0], [-2.56, 0.84, 0.08], [-2.557, 0.84, 0.78], [-2.557, 1.1, 0.842], [-2.557, 1.8, 0.842], [-2.557, 1.952, 0.842], [-2.5, 1.952, 0.842], [-2.45, 1.948, 0.858]], { rc: 0.035 });
  const fin = [-2.362, 1.615, 0.521];                    // prise du pressostat d'extinction (P151), derrière sa plaque
  run(10, [t11, [-2.588, 0.7, 0], [-2.565, 0.69, 0.1], [-2.56, 1.0, 0.16], [-2.555, 1.33, 0.44], [-2.44, 1.33, 0.46], [-2.37, 1.38, 0.5], [-2.362, 1.5, 0.521], fin], { rc: 0.035 });
  p('12', reducteur([fin[0], fin[1] - 0.002, fin[2]], [0, -1, 0], R[23], R[10])); p('16', T(presse(R[23]), [fin[0], fin[1] + SORTIE(R[23]), fin[2]], [PI, 0, 0])); p('26', T(joint(R[23]), [fin[0], fin[1] + SORTIE(R[23]) + 0.001, fin[2]]));
  // n° 5 : calculateur CAT (connecteur J1), câble de communication blindé et résistance
  const d5 = dash(5); run(17, [d5, [d5[0], 1.07, d5[2]], [-2.6, 1.07, -0.08], [-2.45, 1.07, -0.06], [-2.35, 0.9616, 0.385], [-1.66, 0.9616, 0.385], [-1.632, 1.1, 0.36], [-1.632, 1.34, 0.33]], { rc: 0.06 });
  // n° 6 : pédales électroniques
  const d6 = dash(6), y6 = Yg('7', [d6[0], 0.93, d6[2]], [0, -1, 0], [1, 0, 0], 12, 10); run(12, [d6, y6.entree]);
  // Le long de la façade, jusqu'au connecteur de l'accélérateur et à celui du frein (P049, repère de la machine).
  run(10, [y6.b, [y6.b[0], 0.7, -0.19], [-3.45, 0.688, -0.13], [-3.735, 0.688, 0.0], [-3.752, 0.69, 0.092], [-3.6848, 0.692, 0.129]], { rc: 0.035 }); run(10, [y6.a, [y6.a[0], 0.71, -0.215], [-3.45, 0.7, -0.155], [-3.775, 0.7, -0.01], [-3.79, 0.7, 0.3], [-3.74, 0.715, 0.51], [-3.625, 0.723, 0.537], [-3.594, 0.723, 0.482]], { rc: 0.035 });
  p('31', poser(deutsch(3, 0.018), [-3.581, 0.723, 0.46], [-0.485, 0, 0.875]));
  // n° 7 : températures d'huile, dérivation du filtre de charge
  const d7 = dash(7), t7 = [d7[0], 1.42, d7[2]]; p('10', te(t7, [0, -1, 0], [1, 0, 0], R[12])); p('15', reducteur([t7[0] + 0.035, t7[1], t7[2]], [1, 0, 0], R[12], R[10]));
  const y7 = Yg('7', [-1.03, 0.9592, -0.34], [1, 0, 0], [0, 0, 1], 12, 10);
  run(12, [d7, [d7[0], 1.099, d7[2]], [-2.6, 1.099, -0.12], [-2.45, 1.099, -0.12], [-2.33, ...voie[7]], [-1.13, ...voie[7]], y7.entree]);
  run(10, [[t7[0] + 0.04, t7[1], t7[2]], [t7[0] + 0.075, t7[1], t7[2]], [t7[0] + 0.095, 1.12, -0.17], [-2.6, 1.099, -0.098], [-2.45, 1.099, -0.098], [-2.33, ...voie.b], [-1.14, ...voie.b], [-1.06, 1.01, -0.3], [-1.04, 1.03, -0.235], [-1.04, 1.112, -0.235]], { rc: 0.045 });
  p('27', poser(deutsch(4), [-1.04, 1.139, -0.235], [0, -1, 0]));
  run(10, [y7.b, [-0.9, 0.97, -0.352], [-0.8, 1.05, -0.4], [-0.8, 1.32, -0.47], [-0.8, 1.6, -0.5], [-0.668, 1.6, -0.5], [-0.668, 1.6, -0.62], [-0.696, 1.6, -0.62]], { rc: 0.035 }); p('20', poser(presseDIN(), [-0.714, 1.6, -0.62], [1, 0, 0]));
  run(10, [y7.a, [-0.96, 0.9592, -0.3], [-0.96, 0.963, 0.35], [-0.945, 1.012, 0.42], [-0.93, 0.958, 0.52], [-0.858, 0.955, 0.56], [-0.856, 0.72, 0.62], [-0.852, 0.706, 0.8], [-0.852, 0.706, 0.8965], [-0.8, 0.706, 0.8965], [-0.53, 0.706, 0.8965], [-0.48, 0.705, 0.955], [-0.425, 0.705, 0.955]], { rc: 0.03 });   // contourne le réservoir par l'arrière et longe sa face
  att([-0.74, 0.706, 0.8965], [1, 0, 0], [0, 0, -1], 10); att([-0.58, 0.706, 0.8965], [1, 0, 0], [0, 0, -1], 10);
  p('19', poser(presse(R[12]), [-0.392, 0.705, 0.955], [-1, 0, 0])); p('15', reducteur([-0.422, 0.705, 0.955], [-1, 0, 0], R[12], R[10]));

  // ================= du boîtier arrière (P027) =================
  // n° 1 : coupe-batterie, démarreur, préchauffage, alternateur
  const l1 = NIV[1], z1 = -0.41 + R[23] + 0.002;
  run(23, [...vers(1).reverse(), [-0.575, l1, z1], [-0.9, l1, z1], [-1.0, l1 + 0.01, -0.375], [-1.06, 0.68, -0.335], [-1.06, 0.76, -0.33]], { rc: 0.06 });
  p('8', te([-0.575, l1, z1], [1, 0, 0], [0, 0, 1], R[23])); p('8', te([-0.9, l1, z1], [1, 0, 0], [0, 0, 1], R[23])); p('12', reducteur([-0.9, l1, z1 + 0.064], [0, 0, 1], R[23], R[10]));
  run(23, [[-0.575, l1, z1], [-0.575, l1, -0.335], [-0.575, 0.7, -0.33], [-0.555, 1.2, -0.37], [-0.6, 1.44, -0.42], [-0.702, 1.46, -0.52], [-0.702, 1.46, -0.7]], { rc: 0.07 });
  { const st = cosse([-1.507, 1.516, 0.262], [-1, 0, 0], [0, 0.6, 0.8], 0.0032, 0.0046), d = st.bout.d, fin = st.bout.p.clone().addScaledVector(d, 0.045); route(10, { p: V([-0.9, l1, z1 + 0.072]), d: V([0, 0, 1]) }, { p: fin, d }, 'solénoïde du démarreur'); fil([st.bout.p.toArray(), st.bout.p.clone().addScaledVector(d, 0.03).toArray(), fin.clone().addScaledVector(d, 0.004).toArray()], 0.0032, 'cableR', [0, 1]); pieces.masses = st.objet; }
  const y1 = Yg('5', [-1.06, 0.8, -0.33], [0, 1, 0], [0, 0, 1], 23, 17); p('14', reducteur(V(y1.b).add(V([0, 0.008, 0])), [0, 1, 0], R[17], R[12]));
  run(12, [V(y1.b).add(V([0, 0.02, 0])).toArray(), [-1.06, 1.06, -0.352], [-1.11, 1.21, -0.345], [-1.48, 1.24, -0.34], [-1.6, 1.5, -0.32], [-1.6, 1.7, -0.29], [-1.6, 1.7, -0.236]], { rc: 0.05 });
  run(17, [y1.a, [-1.06, 0.9, -0.31], [-1.06, 0.9, 0.3], [-1.08, 0.9616, 0.39], [-1.5, 0.9616, 0.39], [-1.56, 1.1, 0.41], [-1.56, 1.5, 0.4], [-1.64, 1.646, 0.33], [-1.715, 1.646, 0.268]], { rc: 0.06 });
  // n° 2 : direction, vitesses des roues avant ; n° 8 : phares, feux et alarme du bout foreuse. Boucle libre à l'articulation.
  const f2 = face(2), f8 = face(8), mont = (f) => { const h = [f.s.p[0], f.s.p[1] - 0.012, f.s.p[2]]; return [f.s.p, h, [f.x, Math.min(h[1] - 0.03, f.l + 0.2), f.s.p[2]], [f.x, f.l, f.s.p[2]]]; };
  p('14', reducteur(V(f2.s.p).add(V([0, -0.004, 0])), [0, -1, 0], R[17], R[12]));
  const tD = [f2.x, f2.l, -0.55]; p('10', te(tD, [0, 0, 1], [1, 0, 0], R[12])); p('15', reducteur([tD[0] + 0.034, tD[1], tD[2]], [1, 0, 0], R[12], R[10]));
  const lon = (x) => -(0.337 + Math.max(0, Math.min(1.02, x) - 0.14) * 0.171);   // face extérieure du longeron avant gauche
  const arti = (l, yf, t) => [[-0.02, l - 0.01, -0.47], [0.08, l - 0.05, -0.47], [0.22, yf - 0.02, lon(0.22) - R[t] - 0.004], [0.36, yf, lon(0.36) - R[t] - 0.002], [1.04, yf, -0.489 - R[t]], [1.21, yf, -0.489 - R[t]], [1.29, yf, -0.45], [1.42, yf, -0.36], [1.54, yf, -0.255]];
  const y2r = Yg('7', [1.7, 0.665, -0.255], [1, 0, 0], [0, 0, 1], 12, 10);
  run(12, [...mont(f2), [f2.x, f2.l, -0.46], ...arti(f2.l, 0.665, 12), y2r.entree]);
  run(10, [[tD[0] + 0.04, tD[1], tD[2]], [0.0, 0.575, -0.52], [0.0, 0.57, -0.3], [-0.02, 0.6, -0.12], [-0.02, 0.721, -0.02], [-0.03, 0.722, 0], [-0.0475, 0.722, 0]], { rc: 0.03 });
  p('28', T(m12(), [-0.0865, 0.722, 0], [PI, 0, 0]));
  for (const [s, q] of [[-1, y2r.b], [1, y2r.a]]) { run(10, [q, [1.95, 0.665, q[2]], [2.12, 0.62, s * 0.36], [2.2, 0.598, s * 0.52], [2.24, 0.598, s * 0.554], [2.322, 0.598, s * 0.554]], { rc: 0.05 }); const g = G(modele('m12d', () => fondre(S.lathe([[0, -0.026], [0.0072, -0.026], [0.0074, -0.024], [0.0074, -0.013], [0.006, -0.012], [0.006, 0.03], [0.0045, 0.034], [0.0045, 0.044]], E.noir, { seg: 14 })))); p('28', poser(g, [2.364, 0.598, s * 0.554], [-1, 0, 0])); }
  const y8 = Yg('6', [3.32, 0.735, -0.205], [1, 0, 0], [0, 0, 1], 17, 12);
  run(17, [...mont(f8), [f8.x, f8.l, -0.46], ...arti(f8.l, 0.7, 17), [1.68, 0.72, -0.235], [2.2, 0.7665, -0.205], [2.96, 0.7665, -0.205], [3.02, 0.74, -0.205], y8.entree]);
  p('15', reducteur(V(y8.b).add(V([0.012, 0, 0])), [1, 0, 0], R[12], R[10]));
  run(10, [V(y8.b).add(V([0.02, 0, 0])).toArray(), [3.6, 0.735, -0.24], [3.95, 0.725, -0.17], [4.05, 0.6125, -0.11], [PHARE_AV[0] - 0.056, 0.6125, -0.11]], { rc: 0.03 });
  run(12, [y8.a, [3.7, 0.735, -0.1], [3.95, 0.725, 0.1], [4.05, 0.6125, 0.11], [PHARE_AV[0] - 0.056, 0.6125, 0.11]], { rc: 0.034 });
  for (const s of [-1, 1]) fil([[3.95, 0.725, s < 0 ? -0.17 : 0.1], [4.0, 0.742, s * 0.2], [4.12, 0.755, s * 0.285], [FEU_AV[0] - 0.026, FEU_AV[1], s * FEU_AV[2]]], 0.0026);
  fil([[3.42, 0.735, -0.215], [3.435, 0.712, -0.28], [3.44, 0.7, -0.34], [3.44, 0.7, -0.3935]], 0.0032);
  for (const [q, d, t] of [[[1.575, 0.665, -0.255], [1, 0, 0], 12], [[1.575, 0.703, -0.251], [1, 0, 0], 17], [[3.08, 0.737, -0.205], [1, 0, 0], 17]]) passes.push([q, d, R[t]]);
  // n° 4 masse au longeron, n° 5 pompe de remplissage d'huile, n° 6 pompe à graisse, n° 7 roues arrière, n° 9 valves de traction
  const dedans = (n) => vers(n).reverse();
  run(12, [...dedans(4), [-0.62, NIV[4], -0.4]]); const cm = cosse([-0.705, 0.628, -0.4], [0, -1, 0], [1, -0.25, 0], 0.0042, 0.0034); fil([[-0.618, NIV[4], -0.4], [-0.638, NIV[4] + 0.004, -0.4], [-0.655, 0.6, -0.4], cm.bout.p.clone().addScaledVector(cm.bout.d, 0.012).toArray(), cm.bout.p.toArray()], 0.0042, 'cableN', [1, 0]);
  const masse = fondre(cm.objet, pieces.masses, T(S.cyl(0.0034, 0.02, 'zinc', { seg: 10 }), [-0.705, 0.628, -0.4]), T(S.nut(0.011, 0.005, 'zinc'), [-0.705, 0.624, -0.4]));
  run(10, [...dedans(5), [-0.8, NIV[5], -0.401], [-0.92, 0.885, -0.398], [-0.92, 0.885, -0.49], [-0.92, 0.79, -0.49]], { rc: 0.035 });
  for (const [x, ref, m] of [[-0.942, '34', 'cableR'], [-0.898, '35', 'cableN']]) { fil([[-0.92, 0.8, -0.49], [(x - 0.92) / 2, 0.768, -0.49], [x, 0.745, -0.49], [x, 0.728, -0.49]], 0.0036, m); p(ref, T(S.lathe([[0.0125, -0.018], [0.0125, 0.0], [0.0105, 0.006], [0.0065, 0.012], [0.0058, 0.018], [0.0037, 0.018]], E[m], { seg: 16 }), [x, 0.713, -0.49])); }
  p('15', reducteur(V(sortieBoitier(5).p).add(V([-0.004, 0, 0])), [-1, 0, 0], R[12], R[10])); p('15', reducteur(V(sortieBoitier(6).p).add(V([-0.004, 0, 0])), [-1, 0, 0], R[12], R[10]));
  passes.push([[-0.92, 0.885, -0.42], [0, 0, 1], R[10]], [[-0.955, 0.905, -0.42], [0, 0, 1], R[12]]);
  const y7r = Yg('7', [-1.42, 0.9285, -0.5], [-1, 0, 0], [0, 0, 1], 12, 10);
  p('14', reducteur(V(sortieBoitier(7).p).add(V([0, -0.004, 0])), [0, -1, 0], R[17], R[12])); p('14', reducteur(V(sortieBoitier(9).p).add(V([0, -0.004, 0])), [0, -1, 0], R[17], R[12]));
  run(12, [...dedans(7), [-0.84, NIV[7], -0.4], [-0.955, 0.905, -0.396], [-0.955, 0.905, -0.47], [-1.04, 0.9285, -0.5], y7r.entree]);
  run(10, [y7r.a, [-1.5, 0.93, -0.485], [-1.52, 0.93, 0.42], [-1.52, 0.9, 0.498], [-1.52, 0.78, 0.498], [-1.566, 0.78, 0.498]], { rc: 0.035 }); run(10, [y7r.b, [-1.52, 0.925, -0.505], [-1.52, 0.78, -0.498], [-1.566, 0.78, -0.498]], { rc: 0.03 });
  for (const s of [-1, 1]) p('28', T(m12(), [-1.607, 0.782, s * 0.498]));
  run(10, [...dedans(6), [-0.8, NIV[6], -0.401], [-0.94, 0.91, -0.36], [-1.02, 0.93, -0.44], [-1.08, 0.9305, -0.545], [-2.14, 0.9305, -0.545], [-2.18, 0.9305, -0.5], [-2.2, 0.87, -0.245], [-2.3, 0.8, -0.235], [-2.43, 0.7, -0.25], [-2.45, 0.45, -0.32], [-2.436, 0.4, -0.4305], [-2.406, 0.4, -0.4305], [-2.406, 0.435, -0.4305]], { rc: 0.04 });
  const y9 = Yg('7', [-0.51, 1.12, -0.365], [0, 1, 0], [1, 0, 0], 12, 10);
  run(12, [...dedans(9), [-0.44, NIV[9], -0.401], [-0.51, 0.76, -0.38], [-0.51, 0.95, -0.37], y9.entree]);
  run(10, [y9.a, [-0.5, 1.2, -0.35], [-0.53, 1.215, -0.17], [-0.6, 1.205, -0.105], [-0.618, 1.185, -0.105]], { rc: 0.03 }); run(10, [y9.b, [-0.525, 1.19, -0.34], [-0.6, 1.225, -0.2], [-0.655, 1.205, -0.15], [-0.67, 1.185, -0.15]], { rc: 0.03 });
  for (const [x, z, qx, qz] of [[-0.612, -0.105, -0.618, -0.105], [-0.612, -0.15, -0.67, -0.15], [-0.672, -0.105, -0.618, -0.105], [-0.672, -0.15, -0.67, -0.15]]) { p('29', T(modele('traction', () => fondre(bloc(-0.0085, 0.0085, -0.02, 0.004, -0.0085, 0.0085, E.noir, 0.002), S.lathe([[0.0068, 0.003], [0.0068, 0.009], [0.0045, 0.014], [0.0036, 0.016]], E.noir, { seg: 12 }))), [x, 1.108, z])); fil([[qx, 1.188, qz], [x, 1.165, z], [x, 1.122, z]], 0.0032); }
  // Résistance de bout de ligne et paire blindée, au calculateur
  p('33', poser(fondre(S.lathe([[0, -0.012], [0.003, -0.012], [0.0036, -0.009], [0.003, -0.006], [0.003, 0.006], [0.0036, 0.009], [0.003, 0.012], [0, 0.012]], E.bleu, { seg: 12 }), T(S.cyl(0.0004, 0.034, 'steel', { seg: 5 }), [0, 0, 0])), [-1.632, 1.392, 0.348], [0, 1, 0.2]));

  // Colliers : [point, direction de la gaine, vers la tôle, rayon]
  for (const x of [-2.2, -1.87, -1.54, -1.2]) att([x, ...voie[1]], [1, 0, 0], [0, -1, 0], 23);
  for (const x of [-2.1, -1.73, -1.35]) att([x, ...voie[7]], [1, 0, 0], [0, -1, 0], 12);
  for (const x of [-2.2, -1.95, -1.75]) att([x, 0.9616, 0.385], [1, 0, 0], [0, -1, 0], 17);
  for (const x of [-1.2, -1.4]) att([x, 0.9616, 0.39], [1, 0, 0], [0, -1, 0], 17);
  for (const x of [-0.42, -0.72]) att([x, l1, z1], [1, 0, 0], [0, 0, -1], 23);
  att([-0.55, NIV[3], z1], [1, 0, 0], [0, 0, -1], 23); att([F, NIV[1], -0.62], [0, 0, 1], [-1, 0, 0], 23); att([F, NIV[3], -0.62], [0, 0, 1], [-1, 0, 0], 23); att([F, NIV[1], -0.5], [0, 0, 1], [-1, 0, 0], 23); att([F, NIV[3], -0.5], [0, 0, 1], [-1, 0, 0], 23);
  for (const x of [-1.25, -1.6, -1.95]) att([x, 0.9305, -0.545], [1, 0, 0], [0, 1, 0], 10);
  for (const x of [0.5, 0.8, 1.12]) att([x, 0.7, lon(x) - R[17] - 0.002], [1, 0, -0.17 * (x < 1)], [0, 0, 1], 17);
  for (const x of [2.35, 2.6, 2.85]) att([x, 0.7665, -0.205], [1, 0, 0], [0, 1, 0], 17);
  return { G1, pieces, attaches, passes, fils, bouts, masse };
}
let memo = null; const T0 = () => (memo ??= tracer());
/** Colliers de fixation posés par P079 (ligne 12). */
export const ATTACHES = () => T0().attaches;
export const LONGUEURS = () => Object.fromEntries(Object.entries(T0().G1).map(([t, l]) => [t, l.reduce((s, c) => s + longueur(c), 0)]));

const unir = (gs) => { const P = [], N = [], U = [], I = []; let b = 0; for (const g of gs) { P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); U.push(...g.attributes.uv.array); for (const i of g.index.array) I.push(i + b); b += g.attributes.position.count; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.userData.edgeAngle = 70; return g; };
let geos = null;
export function P077(api) {
  const t = T0(), { part } = api; geos ??= Object.fromEntries(Object.entries(t.G1).map(([k, l]) => [k, unir(l.map((c) => tubeGeo(c, R[k], k > 12 ? 10 : 8, k > 12 ? 0.0042 : 0.0034)))]));
  for (const k of [23, 17, 12, 10]) { const m = new THREE.Mesh(geos[k], E.anneaux); m.userData.noEdges = true; const g = G(m); if (k === 10) g.add(fondre(...t.fils.map(([p, r, c]) => tubeE(p, r, E[c], { rc: Math.max(0.012, 5.5 * r), radial: 6 })), ...t.bouts)); if (k === 12) g.add(fondre(t.masse), fondre(...t.passes.map((q) => passe(...q)))); part(REF[k], g, [0, 0, 0]); }
  // Des copies : posée telle quelle, une pièce du tracé (gardé d'une ouverture à l'autre) retenait en mémoire la machine entière, une fois quittée.
  const vu = {}; for (const [ref, o, e] of t.pieces) { part(ref, G(o.clone()), e ?? [0, 0.1, 0], { noLabel: !!vu[ref] }); vu[ref] = 1; }
  // Câble de communication (paire blindée) : visible à la sortie des gaines, au calculateur et au tableau
  const d5 = dash(5); part('32', fondre(tubeE([[-1.632, 1.33, 0.33], [-1.632, 1.36, 0.33], [-1.632, 1.385, 0.338], [-1.632, 1.43, 0.345]], 0.0037, E.cableN, { radial: 8 }), tubeE([[-1.64, 1.33, 0.33], [-1.645, 1.36, 0.333], [-1.638, 1.43, 0.34]], 0.003, E.cableN, { radial: 7 })), [0, 0.15, 0.1]);
  return { view: { dir: [0.7, 0.75, 1] } };
}
