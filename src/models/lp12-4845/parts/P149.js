// P149 — Installation de l'extinction d'incendie 6 buses LP12 626-4704 (manuel 2011076, pages 124 et 125).
// Le manuel ne donne pas de dessin pour cet ensemble (« voir le schéma de tuyauterie à la fin du manuel », qui
// manque au PDF) ; la liste ne comprend que la tuyauterie, les supports et le pressostat — la bouteille d'agent,
// la cartouche, les déclencheurs et les six buses (repères 1, 2, 4 à 14, 16, 33, 40 et 47 absents de la liste)
// sont du matériel du fournisseur de l'extinction : ils sont dessinés ici comme contexte (non numérotés), pour que
// chaque boyau parte et arrive sur quelque chose.
// Montage d'après la photo de la cabine de la MRI 4845 et l'illustration FS-005-001 (page 122) : bouteille debout
// au coin avant droit de la cabine, sangle rouge sur une plaque support, té laiton à l'orifice haut (déclenchement)
// relié au pressostat « PRESSURE SWITCH FIRE SYSTEM » sur la paroi droite et au déclencheur à cartouche couché au
// plancher ; coude à l'orifice bas et boyau de décharge 3/4 vers un bloc de distribution à 4 voies, puis trois
// branches 1/2 terminées chacune par un té et deux buses (6 buses).
// Repère du porteur (dim.js) : origine au sol sous l'axe d'articulation, x vers l'avant, z vers la droite ;
// bouteille à la place où P028 dessine le repère 8 (AR.cab.x1 − 0,2 m, z = 0,72 m).
// Cotes : diamètres des boyaux d'après les codes (E = -4, H = -8, K = -12), longueurs des codes en pouces
// (EEE-030 = 30 po…) respectées à l'ordre de grandeur seulement ; places des six buses (moteur : turbo et
// échappement, culasse arrière, côté démarreur, pompe ; réservoirs hydrauliques avant), du bloc de distribution
// et du déclencheur extérieur ESTIMÉES (pas de dessin) ; bouteille Ø 170 × 500 mm (photo, P028).
import * as THREE from 'three';
import { inch } from '../dim.js';
import { AR } from './P028.js';
import { sousOu } from '../outils.js';
import { flexible } from '../cassette/souple.js';
import { PRESSOSTAT } from './P151.js';
import { pressostat } from './P153.js';

export default function P149(api) {
  const { S } = api;
  const { at, group, box, cyl, ring, lathe, hose } = S;
  const I = inch;
  const V = (p) => new THREE.Vector3(...p);
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const unit = (d) => { const v = V(d).normalize(); return [v.x, v.y, v.z]; };
  /** Oriente un objet construit le long de +y selon la direction d, au point p. */
  const selon = (obj, p, d) => {
    const g = group(obj);
    g.position.set(...p);
    g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), V(d).normalize());
    return g;
  };
  const courbe = (pts) => new THREE.CatmullRomCurve3(pts.map(V), false, 'centripetal');
  const rH = { E: 0.0065, H: 0.0115, K: 0.0155 }; // rayons extérieurs des boyaux -4, -8, -12

  const cab = AR.cab;
  // (bouteille décalée vers le flanc droit, zb = 0,82 au lieu de 0,72, et suspendue 6 cm plus haut sur sa plaque, au-dessus
  //  de la lisse basse du flanc : elle dégage le siège de l'opérateur P059)
  const xb = cab.x1 - 0.2, zb = 0.82, Rb = 0.085, yb0 = cab.sol + 0.07, Hb = 0.5;

  // ================================================================ matériel du fournisseur (contexte, non numéroté)
  // Bouteille d'agent : fût rouge, fond et dôme emboutis, tête de vanne noire, étiquette, orifices haut et bas vers -x.
  const portHaut = [xb - Rb, yb0 + 0.33, zb], portBas = [xb - Rb, yb0 + 0.07, zb];
  {
    const g = group(
      at(lathe([[0, 0], [Rb - 0.012, 0], [Rb, 0.014], [Rb, Hb - 0.07], [Rb - 0.025, Hb - 0.025], [0.04, Hb - 0.008], [0, Hb - 0.008]], 'red', { seg: 40 }), [xb, yb0, zb]),
      at(cyl(0.055, 0.03, 'blackCast'), [xb, yb0 + Hb + 0.005, zb]),
      at(cyl(0.012, 0.01, 'zinc'), [xb + 0.02, yb0 + Hb + 0.024, zb + 0.015]),
      at(cyl(0.012, 0.01, 'zinc'), [xb - 0.02, yb0 + Hb + 0.024, zb - 0.015]),
      at(S.shell(Rb + 0.001, Rb - 0.002, 0.13, 'cream', { seg: 40 }), [xb, yb0 + 0.22, zb]),
    );
    for (const p of [portHaut, portBas]) g.add(at(cyl(0.022, 0.03, 'red', { axis: 'x' }), add(p, [0.005, 0, 0])));
    api.add(g);
  }
  // Déclencheur à cartouche couché au plancher de la cabine (photo) : cartouche dorée, tête laiton, colliers rouges.
  const xa0 = cab.x1 - 0.5, za = 0.36, ya = cab.sol + 0.045;
  const sortieCab = [xa0 - 0.04, ya + 0.045, za];
  {
    const g = group(
      at(lathe([[0, 0], [0.035, 0.0], [0.035, 0.22], [0.022, 0.26], [0.012, 0.27], [0, 0.27]], 'brass', { axis: 'x', seg: 28 }), [xa0, ya, za]),
      at(cyl(0.03, 0.07, 'brass', { axis: 'x' }), [xa0 - 0.03, ya, za]),
      at(S.nut(0.035, 0.02, 'brass', { axis: 'x' }), [xa0 - 0.075, ya, za]),
      at(cyl(0.012, 0.03, 'brass', { axis: 'y' }), [xa0 - 0.04, ya + 0.03, za]),
    );
    for (const dx of [0.06, 0.18]) g.add(at(ring(0.04, 0.035, 0.025, 'red', { axis: 'x' }), [xa0 + dx, ya, za]));
    api.add(g);
  }
  // Déclencheur manuel extérieur (bouton-poussoir à cartouche), à l'avant du garde-boue droit (estimé).
  const decl2 = [AR.aile.x1 + 0.04, 1.3, 0.86];
  {
    const g = group(
      box(0.05, 0.12, 0.07, 'red', { r: 0.01, pos: decl2 }),
      at(cyl(0.022, 0.03, 'red', { axis: 'x' }), add(decl2, [0.04, 0.02, 0])),
      at(cyl(0.012, 0.02, 'zinc', { axis: 'y' }), add(decl2, [0, -0.07, 0])),
    );
    api.add(g);
  }
  // Bloc de distribution à 4 voies (illustration FS-005-001), sur la plaque 628-0898 au flanc droit du cadre.
  const D = [-2.3, 0.978, 0.5]; // bloc de distribution posé sur le rebord droit du pont du cadre (dessus à 0,95)
  api.add(box(0.05, 0.05, 0.05, 'zinc', { r: 0.004, pos: D }));
  // Six buses : corps laiton à six-pans, bouchon de protection caoutchouc ; position et direction du jet.
  const buses = [
    { p: [-1.65, 1.925, -0.36], d: [0, -0.25, 1] }, // turbo et collecteur d'échappement (gauche) : sur le flanc de la gaine de sortie du turbo (P211), jet incliné vers elle, sous le dessus du capot
    { p: [-2.15, 1.72, 0.43], d: [0, -1, -0.2] }, // arrière du moteur, côté droit (devant le radiateur)
    { p: [-1.15, 1.76, 0.38], d: [0, -1, -0.3] }, // avant droit du moteur (démarreur, alternateur)
    { p: [-1.2, 1.62, -0.15], d: [0, -1, 0.1] }, // pompe hydraulique et carter de volant (sous l'échappement)
    { p: [-0.86, 1.3, -0.585], d: [0, -1, 0] }, // réservoir 628-2444 (caisson gauche), devant les boyaux 103 et 105 de P117
    { p: [-0.95, 1.38, 0.55], d: [0, -1, 0.2] }, // réservoir 628-3848 et filtre de retour (caisson droit)
  ].map((b) => ({ ...b, d: unit(b.d) }));
  for (const b of buses) {
    api.add(selon(group(
      at(S.nut(0.022, 0.016, 'brass'), [0, 0.0, 0]),
      at(lathe([[0, 0.008], [0.009, 0.008], [0.009, 0.03], [0.006, 0.036], [0, 0.036]], 'brass', { seg: 16 }), [0, 0, 0]),
      at(cyl(0.011, 0.012, 'rubber'), [0, 0.04, 0]),
    ), b.p, b.d));
  }

  // ================================================================ raccords
  /** Raccord droit à six-pans au point p, axe d (embout vers +d), diamètre nominal dn. */
  const raccord = (p, d, dn, mat = 'zinc') => selon(group(
    at(S.nut(dn * 1.5, dn * 0.6, mat), [0, 0, 0]),
    at(cyl(dn * 0.45, dn * 1.6, mat), [0, dn * 0.6, 0]),
    at(cyl(dn * 0.42, dn * 1.2, mat), [0, -dn * 0.5, 0]),
  ), p, d);
  /** Té ou croix : corps cubique au point c, embouts dans les directions données (renvoie l'objet et les bouts). */
  const corps = (c, dirs, dn, mat = 'zinc') => {
    const g = group(box(dn * 1.6, dn * 1.6, dn * 1.6, mat, { r: dn * 0.15, pos: c }));
    const bouts = dirs.map((d) => {
      g.add(selon(group(at(S.nut(dn * 1.45, dn * 0.5, mat), [0, dn * 1.05, 0]), at(cyl(dn * 0.42, dn * 0.9, mat), [0, dn * 1.6, 0])), c, d));
      return add(c, d, dn * 2.05);
    });
    return { g, bouts };
  };

  // 28 — coude 2240-12-12 à l'orifice bas de la bouteille (vers -x puis vers l'axe de la cabine : le plancher est à 14 cm, un
  // boyau 3/4 ne peut pas descendre puis tourner).
  const coudeFin = add(portBas, [-0.05, 0, -0.035]);
  api.part('28', group(
    at(S.nut(I(1.1), 0.018, 'zinc', { axis: 'x' }), add(portBas, [-0.012, 0, 0])),
    S.tube([add(portBas, [-0.02, 0, 0]), add(portBas, [-0.05, 0, 0]), coudeFin], I(0.42), 'zinc', { sharp: true, ends: 'none' }),
  ), [-0.15, 0, 0]);

  // 23 — raccord 2024-12-12 à l'entrée du bloc (côté -x) ; 22 (×2) et 49 — sorties 1/2 (+x, +y, +z).
  const eD = add(D, [-1, 0, 0], 0.025), sX = add(D, [1, 0, 0], 0.025), sY = add(D, [0, 1, 0], 0.025), sZ = add(D, [0, 0, 1], 0.025);
  api.part('23', raccord(add(eD, [-1, 0, 0], 0.008), [-1, 0, 0], I(0.75)), [-0.12, 0, 0]);
  api.part('22', raccord(add(sX, [1, 0, 0], 0.006), [1, 0, 0], I(0.5)), [0.12, 0, 0]);
  api.part('22', raccord(add(sY, [0, 1, 0], 0.006), [0, 1, 0], I(0.5)), [0, 0.12, 0]);
  api.part('49', raccord(add(sZ, [0, 0, 1], 0.006), [0, 0, 1], I(0.5)), [0, 0, 0.12]);
  const bD = { x: add(sX, [1, 0, 0], 0.0235), y: add(sY, [0, 1, 0], 0.0235), z: add(sZ, [0, 0, 1], 0.0235) }; // (au bout de l'embout du raccord)

  // 38 — tés 203002-8-8 (×3) en bout de branche.
  const T1 = corps([-2.15, 1.9, 0.05], [[0, 0, 1], [0, 0, -1], [-1, 0, 0]], I(0.5));
  const T2 = corps([-1.4, 1.9, 0.05], [[0, 0, 1], [0, 0, -1], [1, 0, 0]], I(0.5));
  const T3 = corps([-0.66, 1.34, 0.0], // devant le nez de la pompe P087 (dans le capot de transmission)
    [[-1, 0, 0], [0, 0, -1], [0, 0, 1]], I(0.5));
  api.part('38', T1.g, [0, 0.25, 0]);
  api.part('38', T2.g, [0, 0.25, 0]);
  api.part('38', T3.g, [0.15, 0.2, 0]);

  // 27 — raccords 2025-8-8 (×6) à l'entrée des buses.
  const entreeBuse = buses.map((b) => add(b.p, b.d, -0.02));
  buses.forEach((b, k) => api.part('27', raccord(entreeBuse[k], b.d, I(0.5)), add([0, 0.15, 0], b.d, -0.1)));
  const arriveeBuse = buses.map((b, k) => add(entreeBuse[k], b.d, -0.0135)); // (au bout de l'embout du raccord 27)

  // ================================================================ boyaux de décharge
  const lignes = {}; // points de chaque boyau (pour colliers et attaches)
  const boyau = (ref, pts, r, ecl, mat = 'hose') => {
    const l = lignes[ref] = lignes[ref] || [], h = flexible(S, pts, r, { material: mat, cle: `P149 ${ref}.${l.length + 1}` });
    l.push(h.userData.trace.pts); api.part(ref, h, ecl);
  };
  // 36 — H506-KKK-062 : bouteille → bloc (plancher, traversée de la cloison avant, sous le réservoir de carburant,
  // à l'intérieur de la joue arrière du garde-boue droit, derrière l'équerre arrière du capot moteur).
  const eD2 = add(eD, [-1, 0, 0], 0.035);
  boyau('36', [coudeFin, add(coudeFin, [0, 0, -0.06]), [xb - 0.05, cab.sol + 0.11, zb - Rb - 0.05], [xb + 0.06, cab.sol + 0.09, zb - Rb - 0.03], [-2.6, 0.78, 0.66], [-2.55, 0.82, 0.624], [-2.5, 0.96, 0.642], [-2.478, 0.99, 0.56], [-2.42, D[1], D[2]], eD2], rH.K, [0, -0.15, 0.2]);
  // 46 — H505-HHH-096 (×2) : bloc → tés du dessus du moteur ; 19 — H505-HHH-096 : bloc → té des caissons avant.
  boyau('46', [bD.y, add(bD.y, [0, 0.08, 0]), [-2.22, 1.42, 0.44], [-2.2, 1.75, 0.42], [-2.19, 1.93, 0.3], [-2.15, 1.9, 0.14], T1.bouts[0]], rH.H, [0, 0.3, 0.15]);
  boyau('46', [bD.z, add(bD.z, [0, 0, 0.06]), [-2.0, 1.0, 0.6], [-1.75, 1.05, 0.56], [-1.6, 1.15, 0.5], [-1.5, 1.3, 0.49], // (sous le pied du flanc du capot moteur)
    [-1.35, 1.75, 0.35], [-1.4, 1.9, 0.14], T2.bouts[0]], rH.H, [0, 0.3, 0.25]);
  boyau('19', [bD.x, add(bD.x, [0.08, 0, 0]), [-1.5, 1.0, 0.47], [-1.15, 1.15, 0.38], [-0.95, 1.2, 0.36], [-0.8, 1.24, 0.22], [-0.71, 1.3, 0.07], T3.bouts[0]], rH.H, [0.2, 0.2, 0.1]);
  // Tés → buses : 18 (70 po) vers le turbo, 39 (24 po, ×2), 48 (24 po), 17 (60 po) et 32 (68 po) vers les caissons.
  const versBuse = (P, dP, k, mil) => [P, add(P, dP, 0.06), ...mil, add(arriveeBuse[k], buses[k].d, -0.07), arriveeBuse[k]];
  boyau('18', versBuse(T1.bouts[1], [0, 0, -1], 0, [[-2.08, 1.94, -0.1], [-1.95, 1.946, -0.2], [-1.8, 1.95, -0.33]]), rH.H, [0, 0.35, -0.1]); // (au-dessus du cache-culbuteurs du moteur)
  boyau('39', versBuse(T1.bouts[2], [-1, 0, 0], 1, [[-2.25, 1.905, 0.1], [-2.255, 1.91, 0.3], [-2.2, 1.895, 0.415]]), rH.H, [-0.1, 0.35, 0.1]); // (derrière la branche 46, par-dessus la durite haute du radiateur, P039)
  boyau('39', versBuse(T2.bouts[2], [1, 0, 0], 2, [[-1.22, 1.9, 0.2]]), rH.H, [0.1, 0.35, 0.1]);
  boyau('48', versBuse(T2.bouts[1], [0, 0, -1], 3, [[-1.3, 1.85, -0.1]]), rH.H, [0.1, 0.35, -0.1]);
  boyau('17', versBuse(T3.bouts[1], [0, 0, -1], 4, [[-0.74, 1.3, -0.2], [-0.8, 1.29, -0.38], [-0.85, 1.39, -0.52]]), rH.H, [0, 0.3, -0.2]);
  boyau('32', versBuse(T3.bouts[2], [0, 0, 1], 5, [[-0.665, 1.39, 0.14], [-0.69, 1.46, 0.21], [-0.76, 1.5, 0.3], [-0.87, 1.52, 0.41], [-0.93, 1.51, 0.48]]), rH.H, [0, 0.3, 0.2]);

  // ================================================================ circuit de déclenchement (-4)
  // 21 — raccords 2021-4-4 (×3) : orifice haut de la bouteille, sortie du déclencheur de cabine, déclencheur extérieur.
  const tA = add(portHaut, [-0.06, 0, 0]);
  api.part('21', raccord(add(portHaut, [-0.014, 0, 0]), [-1, 0, 0], I(0.25), 'brass'), [-0.1, 0, 0]);
  api.part('21', raccord(sortieCab, [0, 1, 0], I(0.25), 'brass'), [0, 0.1, 0]);
  const entDecl2 = add(decl2, [0, -0.09, 0]);
  api.part('21', raccord(entDecl2, [0, -1, 0], I(0.25), 'zinc'), [0, -0.1, 0]);
  // 50 — té laiton 2071-4-4 sur l'orifice haut (photo) ; 24 — raccords 2024-4-4 (×4) sur ses sorties et la traversée.
  const TA = corps(tA, [[0, -1, 0], [0, 0, 1], [0, 1, 0]], I(0.25), 'brass');
  api.part('50', TA.g, [-0.12, 0.05, 0]);
  TA.bouts.forEach((b, k) => api.part('24', raccord(b, [[0, -1, 0], [0, 0, 1], [0, 1, 0]][k], I(0.25)), [-0.12, 0, 0]));
  const bTA = TA.bouts.map((b, k) => add(b, [[0, -1, 0], [0, 0, 1], [0, 1, 0]][k], 0.014));
  // 34 — traversées de cloison 2083-4-4S (×2) : cloison avant de la cabine, tôle avant du garde-boue droit.
  // Traversée de la cloison avant basse (y = 0,86 : la cuve de carburant P035 occupe l'avant de la cabine de 1,0 à
  // 1,52) au travers de la platine de la cabine et de la tôle arrière du cadre, puis sous le rebord du pont.
  const tr1 = [cab.x1 - 0.006, 0.86, 0.55], tr2 = [AR.aile.x1, 1.17, 0.86];
  for (const t of [tr1, tr2]) {
    api.part('34', group(
      at(cyl(0.007, 0.05, 'zinc', { axis: 'x' }), t),
      at(S.nut(I(0.69), 0.008, 'zinc', { axis: 'x' }), add(t, [-0.011, 0, 0])),
      at(S.nut(I(0.69), 0.008, 'zinc', { axis: 'x' }), add(t, [0.011, 0, 0])),
    ), [0, 0.15, 0]);
  }
  api.part('24', raccord(add(tr1, [-0.03, 0, 0]), [-1, 0, 0], I(0.25)), [-0.1, 0.1, 0]);
  // 35 — raccords 2092-4-4 (×2) côté extérieur des traversées.
  api.part('35', raccord(add(tr1, [0.03, 0, 0]), [1, 0, 0], I(0.25)), [0.1, 0.1, 0]);
  api.part('35', raccord(add(tr2, [-0.03, 0, 0]), [-1, 0, 0], I(0.25)), [-0.1, 0.1, 0]);
  // 42 — pressostat 628-5150 (P151) sur la paroi droite de la cabine, bras vers l'intérieur.
  const zParoi = cab.z - 0.012;
  const posP = [xb - 0.17, cab.sol + 0.4, zParoi];
  api.part('42', at(group(sousOu(api, 'P151', () => at(pressostat(api), [0, PRESSOSTAT.ySw, PRESSOSTAT.zTrou]))), posP, [0, Math.PI, 0]), [0, 0.1, -0.2]);
  const entP = [posP[0], posP[1] + PRESSOSTAT.yBras - 0.03, posP[2] - PRESSOSTAT.zTrou];
  // 15 — H505-EEE-030 (×2) : déclencheur de cabine → té ; té → traversée de la cloison avant.
  // (15 : au-dessus du bout de la tôle de pied du siège P059, z ≥ 0,63)
  boyau('15', [add(sortieCab, [0, 0.02, 0]), add(sortieCab, [0, 0.1, 0.05]), [xb - 0.2, cab.sol + 0.2, 0.645], [tA[0], tA[1] - 0.12, tA[2]], bTA[0]], rH.E, [-0.1, 0.1, -0.15], 'red');
  boyau('15', [bTA[2], add(bTA[2], [0, 0.08, 0]), [xb - 0.05, tr1[1], 0.645], [xb + 0.04, tr1[1], 0.64], add(tr1, [-0.12, 0, 0]), add(tr1, [-0.045, 0, 0])], rH.E, [-0.1, 0.2, 0], 'red');
  // 25 — H506-EEE-011 : té → pressostat.
  boyau('25', [bTA[1], add(bTA[1], [0, 0, 0.04]), [entP[0], entP[1] - 0.06, entP[2] - 0.01], entP], rH.E, [-0.1, 0, 0.1], 'red');
  // 26 — H505-EEE-147 : traversée de la cloison avant → traversée du garde-boue droit (le long du cadre).
  boyau('26', [add(tr1, [0.045, 0, 0]), add(tr1, [0.12, 0, 0]), [-2.45, 0.85, 0.55], [-1.8, 0.85, 0.55], [-1.32, 0.86, 0.6], [-1.27, 0.97, 0.66], [-1.24, 1.08, 0.72], [-1.23, 1.17, 0.84], add(tr2, [-0.045, 0, 0])], rH.E, [0, 0.25, 0.25], 'red');
  // 20 — H505-EEE-016 : traversée du garde-boue → déclencheur extérieur.
  // (16 po pour 4 cm : une boucle devant le garde-boue, qui remonte d'aplomb dans le raccord)
  boyau('20', [add(tr2, [0.015, 0, 0]), add(tr2, [0.06, 0, 0]), add(tr2, [0.125, -0.02, 0]), add(tr2, [0.13, -0.09, 0]), add(tr2, [0.08, -0.125, 0]), add(tr2, [0.042, -0.07, 0]), add(entDecl2, [0, -0.06, 0]), add(entDecl2, [0, -0.015, 0])], rH.E, [0.15, 0, 0.15], 'red');

  // ================================================================ supports et fixations
  // 3 — plaque support 626-1839 de la bouteille : platine contre la cloison avant, deux sangles rouges à oreilles.
  {
    const g = group(box(0.01, 0.32, 0.2, 'red', { r: 0.003, pos: [cab.x1 - 0.017, yb0 + 0.25, zb] }));
    for (const y of [0.12, 0.38]) {
      g.add(at(S.shell(Rb + 0.006, Rb + 0.001, 0.035, 'red', { seg: 40 }), [xb, yb0 + y, zb]));
      g.add(box(0.03, 0.035, 0.012, 'red', { pos: [xb - Rb - 0.012, yb0 + y, zb + 0.012] }));
      g.add(box(0.03, 0.035, 0.012, 'red', { pos: [xb - Rb - 0.012, yb0 + y, zb - 0.012] }));
      g.add(box(0.09, 0.035, 0.01, 'red', { pos: [cab.x1 - 0.06, yb0 + y, zb + Rb * 0.7] }));
      g.add(box(0.09, 0.035, 0.01, 'red', { pos: [cab.x1 - 0.06, yb0 + y, zb - Rb * 0.7] }));
      g.add(S.bolt(I(0.25), 0.05, 'zinc', { axis: 'z', pos: [xb - Rb - 0.012, yb0 + y, zb + 0.02] }));
    }
    api.part('3', g, [0.25, 0, 0]);
  }
  // 29 — rondelles plates (2 sur les vis des sangles, 4 sur les goujons de la plaque 628-0898).
  for (const y of [0.12, 0.38]) api.part('29', at(S.washer(I(0.31), I(0.14), I(0.06), 'zinc', { axis: 'z' }), [xb - Rb - 0.012, yb0 + y, zb + 0.0195]), [0, 0, 0.12]);
  // 41 — plaque de montage 628-0898 du bloc, contre le flanc droit du cadre ; 29 / 30 / 31 — rondelle, Grower, écrou 1/4.
  api.part('41', box(0.16, 0.13, 0.01, 'red', { r: 0.003, pos: [D[0], D[1], 0.435] }), [0, 0, 0.2]);
  for (const [dx, dy] of [[-0.06, -0.045], [0.06, -0.045], [-0.06, 0.045], [0.06, 0.045]]) {
    const p = [D[0] + dx, D[1] + dy, 0.44];
    api.part('29', at(S.washer(I(0.31), I(0.14), I(0.06), 'zinc', { axis: 'z' }), add(p, [0, 0, I(0.03)])), [0, 0, 0.25]);
    api.part('30', at(S.washer(I(0.24), I(0.14), I(0.06), 'darkSteel', { axis: 'z' }), add(p, [0, 0, I(0.09)])), [0, 0, 0.3]);
    api.part('31', S.nut(I(0.4375), I(0.22), 'zinc', { axis: 'z', pos: add(p, [0, 0, I(0.12) + I(0.11)]) }), [0, 0, 0.35]);
  }
  // 45 — colliers 1800581 (×6) : un par buse, bride à patte vissée sous le capot ou sur la tôle (trois premières buses : patte
  // jusqu'au dessus du capot, à son flanc droit et à sa cloison ; pattes[k] = vecteur du collier à la tôle).
  const pattes = [[0, 0.056, 0], [0, 0, 0.1], [-0.05, 0, 0]];
  buses.forEach((b, k) => {
    const g = group(at(ring(0.014, 0.0115, 0.012, 'zinc'), [0, 0.022, 0])), o = group(selon(g, b.p, b.d));
    if (!pattes[k]) g.add(box(0.012, 0.012, 0.045, 'zinc', { pos: [0.016, 0.022, 0.0] }));
    else { const L = Math.hypot(...pattes[k]); o.add(selon(group(box(0.014, L - 0.012, 0.003, 'zinc', { pos: [0, 0.012 + (L - 0.012) / 2, 0] }), box(0.032, 0.003, 0.02, 'zinc', { pos: [0, L - 0.0015, 0] }), at(S.nut(0.01, 0.005, 'zinc'), [0.01, L - 0.0055, 0])), add(b.p, b.d, 0.022), unit(pattes[k]))); }
    api.part('45', o, add([0, 0.12, 0], b.d, -0.1));
  });
  // 44 — colliers 900729-11 (×4) à patte sur les boyaux (bouteille, branche avant ×2, ligne extérieure).
  const surLigne = (pts, t) => { const c = courbe(pts); return { p: c.getPointAt(t), d: c.getTangentAt(t) }; };
  const collier = (pts, t, r) => {
    const { p, d } = surLigne(pts, t);
    const g = group(S.torus(r + 0.004, 0.0025, 'zinc'), box(0.02, 0.003, 0.012, 'zinc', { pos: [r + 0.014, 0, 0] }));
    g.position.copy(p);
    g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
    return g;
  };
  api.part('44', collier(lignes['36'][0], 0.45, rH.K), [0, -0.1, 0.1]);
  api.part('44', collier(lignes['19'][0], 0.3, rH.H), [0, 0.1, 0.1]);
  api.part('44', collier(lignes['19'][0], 0.65, rH.H), [0, 0.1, 0.1]);
  api.part('44', collier(lignes['26'][0], 0.5, rH.E), [0, 0.1, 0.1]);
  // 43 — attaches de câble 76-2830 (×25) le long des boyaux.
  const attache = (pts, t, r) => {
    const { p, d } = surLigne(pts, t);
    const g = group(S.torus(r + 0.0015, 0.0013, 'black'), box(0.006, 0.006, 0.005, 'black', { pos: [r + 0.003, 0, 0] }));
    g.position.copy(p);
    g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
    return g;
  };
  const repart = [['36', 0, [0.5, 0.62, 0.75, 0.88], rH.K], ['46', 0, [0.25, 0.5, 0.7, 0.85], rH.H], ['46', 1, [0.25, 0.5, 0.7, 0.85], rH.H],
    ['19', 0, [0.15, 0.35, 0.45, 0.55, 0.75, 0.85], rH.H], ['26', 0, [0.15, 0.3, 0.65, 0.8, 0.9], rH.E], ['15', 0, [0.4, 0.7], rH.E]];
  for (const [ref, k, ts, r] of repart) for (const t of ts) api.part('43', attache(lignes[ref][k], t, r), [0, 0.06, 0]);

  return { view: { dir: [0.6, 0.7, 1] } };
}

