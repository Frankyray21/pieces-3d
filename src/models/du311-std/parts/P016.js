// P016 — Trousse d'extinction manuelle « MANUAL FIRE SUPPRESSION KIT, DU311 »
// CX037389 (pages 16 et 18) : système Ansul Checkfire 210 à poudre.
// Le dessin est un schéma de câblage et de tuyauterie, non à l'échelle ; ses
// notes situent chaque organe :
// - module d'affichage (1) sur son support (2) dans la cabine, à côté de
//   l'actionneur manuel ; module de commande ICM (3) et sa pile (4) dans la
//   cabine ; câbles d'affichage, de relais et de détection (5 à 11, 14, 15),
//   dérivation à 3 branches (11) près de l'ICM, dispositif de fin de ligne (16) ;
// - trois actionneurs électriques manuels (12), deux sur support (13) : dans la
//   cabine à côté de l'affichage, au tableau de manomètres arrière, et au
//   distributeur hydraulique avant droit ;
// - cartouche de gaz propulseur (21) et son support (20) à l'avant du pont
//   arrière, coiffée de l'actionneur électropneumatique (19) et du dispositif
//   d'actionnement à poussoir (18), câble de déclenchement (17) ; raccord (22),
//   flexible 1/4 po (23) et coude (24) vers le réservoir ;
// - réservoir de poudre et son support (25) à l'arrière du pont arrière,
//   raccords 3/4 (26), flexible 3/4 po (27), té de distribution (28),
//   mamelons (29), flexibles 1/2 po (30 à 38), tés union (39), coudes (40) ;
// - six buses V-1/2 (43) sur support (42), deux rondelles frein chacune (41) :
//   haut arrière du compartiment moteur (vers le bas, vers le moteur ; en
//   travers), avant du pont arrière (vers le groupe de puissance), sous la
//   cabine (vers l'hydraulique), sous le repos du mât (vers le moteur de pompe,
//   vers le bas et en travers) ;
// - pochette d'étiquettes (44), passe-fils à 3 trous (45) le long des lignes.
// Repère machine (layout.js) ; les organes du châssis avant suivent le corps
// « front » (simulation), le flexible qui passe l'articulation est souple.
import { M, body, flex } from '../layout.js';
import { jicAdapter, jicElbow, splitWasher } from '../../du311/parts/_avance_b.js';
import { EOL } from './P014.js';
import { V3, arrondi, prise, raccord, reprise } from './_boyaux.js';

const FT = M.frameTop;

// Emplacements (repère machine) ; f : sur le châssis avant.
const CAB = { display: [-0.27, 1.86, 0.78], icm: [-0.985, 1.55, -0.22], actuator: [-0.27, 1.86, 0.9] };
const ACT = [
  { p: CAB.actuator, n: [-1, 0, 0], bracket: false }, // cabine, à côté de l'affichage
  { p: [-4.34, 1.24, -0.92], n: [-1, 0, 0], bracket: true }, // tableau de manomètres arrière
  { p: [0.86, 1.33, 0.975], n: [0, 0, 1], bracket: true, f: true }, // distributeur hydraulique avant droit
];
const TANK = [-4.12, FT, 0.6]; // pied du réservoir de poudre
const CART = [-2.92, FT + 0.01, 0.74]; // pied de la cartouche de gaz
const TEE = [-3.36, 1.03, 0.84]; // té de distribution, posé sur l'aile de la rive droite du pont arrière
// Tés union 1/2 po. Schéma de la page 16 : celui du flexible 30 (arrière) nourrit 35 et 36, celui du 32 (moteur) 37 et
// 38, celui du 31 (châssis avant) 33 et 34. y = sens de l'axe de la branche vers le corps, x = axe du passage.
const UT = {
  arriere: { p: [-2.8, 1.75, 0.7], y: [0, 1, 0], x: [1, 0, 0] }, // entre le pont arrière et le capot : 30 monte dans la branche
  moteur: { p: [-2.24, 1.87, 0.66], y: [0, 0, 1], x: [1, 0, 0] }, // au-dessus du radiateur : 32 par l'arrière, 37 par la branche
  avant: { p: [0.55, 1.09, -0.39], y: [0, -1, 0], x: [1, 0, 0] }, // au-dessus du châssis avant : 31 par l'arrière
};
// Buses : position, direction du jet, côté d'où arrive le flexible (sortie du coude 40), point de fixation de la patte,
// châssis avant.
const NOZ = [
  { p: [-2.3, 1.85, 0.1], d: [0, -1, 0], v: [0, 0, 1], s: [-2.324, 1.948, 0.1] }, // 37 — haut arrière du moteur, vers le bas (toit du capot)
  { p: [-2.36, 1.84, 0.5], d: [0, -0.2, -1], v: [-1, 0, 0], s: [-2.36, 1.9495, 0.512] }, // 36 — haut arrière du moteur, en travers
  { p: [-3.06, 1.86, 0.4], d: [-1, -0.3, 0], v: [0, 0, 1], s: [-3.045, 1.951, 0.4] }, // 35 — avant du pont arrière, vers le surpresseur
  { p: [-1.2, 1.0, -0.1], d: [0, -1, 0], v: [0, 0, 1], s: [-1.1025, 1.012, -0.1] }, // 38 — milieu bas, à l'arrière de la cabine (tôle avant du capot)
  { p: [0.82, 1.13, -0.42], d: [0, -1, 0], v: [-1, 0, 0], s: [0.82, 1.21, -0.463], f: true }, // 33 — châssis avant (portique)
  { p: [1.0, 1.13, -0.37], d: [0, -0.5, 1], v: [-1, 0, 0], s: [1.02, 1.21, -0.463], f: true }, // 34 — châssis avant, en travers
];

export default function P016(api) {
  const { THREE, S } = api;
  const { box, cyl, lathe, hose, cable, nameplate, torus, at, group } = S;
  const P = (ref, obj, e) => api.part(ref, obj, e);
  const F = (o, f) => (f ? body('front', o) : o);
  const q = (n) => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...n).normalize());
  const along = (obj, n, p) => { obj.quaternion.copy(q(n)); obj.position.set(...p); return obj; };

  // 1, 2 — module d'affichage Checkfire 210 sur son support (écran vers l'arrière de la cabine)
  const display = group(
    box(0.045, 0.075, 0.1, 'plastic', { r: 0.006 }),
    at(box(0.004, 0.034, 0.06, 'glass'), [-0.0235, 0.012, 0]),
    ...[-0.026, 0, 0.026].map((z) => at(cyl(0.005, 0.004, 'red', { axis: 'x', seg: 12 }), [-0.0235, -0.022, z])),
    at(cyl(0.006, 0.012, 'black', { seg: 10 }), [0.006, -0.043, 0.03]),
  );
  P('1', at(display, CAB.display), [-0.15, 0, 0]);
  P('2', at(group(
    box(0.004, 0.05, 0.08, 'black'),
    at(box(0.04, 0.004, 0.08, 'black'), [-0.018, -0.025, 0]),
    at(S.boltSet([[0, 0.015, -0.03], [0, 0.015, 0.03]], 0.005, 0.012, 'zinc', { axis: 'x' }), [0.002, 0, 0]),
  ), [CAB.display[0] + 0.0245, CAB.display[1], CAB.display[2]]), [-0.08, 0, 0]);

  // 3, 4 — module de commande (ICM) contre la paroi arrière de la cabine, pile au flanc
  const icm = group(
    box(0.07, 0.16, 0.2, 'red', { r: 0.01 }),
    at(box(0.004, 0.13, 0.17, 'red', { r: 0.006 }), [0.037, 0, 0]),
    ...[[-0.06, 0.05], [0.06, 0.05], [-0.06, -0.05], [0.06, -0.05]].map(([y, z]) => at(cyl(0.006, 0.004, 'zinc', { axis: 'x', seg: 10 }), [0.04, y * 1.1, z * 1.4])),
    ...[-0.06, -0.02, 0.02, 0.06].map((z) => at(cyl(0.008, 0.02, 'black', { seg: 12 }), [0, -0.09, z])),
    nameplate(0.08, 0.04).translateX(0.04).rotateY(Math.PI / 2).translateY(0.035),
  );
  P('3', at(icm, CAB.icm), [0.1, 0, 0]);
  P('4', at(group(box(0.05, 0.11, 0.05, 'black', { r: 0.006 }), at(box(0.052, 0.03, 0.052, 'yellow', { r: 0.004 }), [0, 0.02, 0])), [CAB.icm[0], CAB.icm[1] - 0.02, CAB.icm[2] - 0.13]), [0.1, 0, -0.1]);

  // Câbles (presse-étoupe à chaque bout) : affichage, relais, détection, déclenchement.
  const C = (pts, f, r = 0.0035, mat = 'black') => F(cable(pts, r, { material: mat }), f);
  const icmOut = (z) => [CAB.icm[0], CAB.icm[1] - 0.1, CAB.icm[2] + z];
  const branch = [-0.95, 1.18, 0.0]; // dérivation à 3 branches sous l'ICM
  P('5', C([icmOut(-0.06), [-0.96, 1.2, 0.1], [-0.6, 1.2, 0.85], [-0.3, 1.55, 0.86], [CAB.display[0] + 0.01, CAB.display[1] - 0.05, CAB.display[2] + 0.03]]), [0, -0.1, 0.1]);
  P('6', C([icmOut(-0.02), [-0.97, 1.15, -0.1], [-1.06, 1.0, -0.3], [-1.3, 0.96, -0.42]], false), [0, -0.1, -0.1]);
  P('7', C([icmOut(0.02), [-0.98, 1.3, -0.33], [-1.07, 1.3, -0.36]], false), [0, -0.05, -0.1]);
  P('8', C([icmOut(0.06), branch]), [0, -0.1, 0]);
  P('9', C([[-0.98, 1.62, -0.33], [-1.05, 1.62, -0.36], [-1.08, 1.4, -0.38]]), [-0.1, 0.05, -0.1]);
  // 10 — câbles de détection 2 pi (trois) : de la dérivation vers les actionneurs et la fin de ligne
  P('10', C([branch, [-0.8, 1.2, 0.3], [CAB.actuator[0] + 0.03, CAB.actuator[1] - 0.06, CAB.actuator[2]]]), [0, -0.1, 0.1]);
  P('10', C([branch, [-1.0, 1.1, -0.05], [-1.06, 0.98, 0.0]]), [0, -0.1, 0]);
  P('10', C([branch, [-0.9, 1.1, -0.15], [-0.75, 0.98, -0.25]]), [0, -0.1, -0.1]);
  P('11', at(group(box(0.06, 0.03, 0.03, 'black', { r: 0.005 }), ...[-1, 0, 1].map((k) => at(cyl(0.007, 0.018, 'black', { axis: 'x', seg: 10 }), [0.035, 0, k * 0.01]))), branch), [0, -0.15, 0]);
  // 14 — câbles de détection 20 pi (deux) : vers le pont arrière (tableau de manomètres, cartouche)
  P('14', C([[-1.06, 0.98, 0.0], [-1.5, 0.95, -0.5], [-2.8, 0.97, -0.62], [-3.9, 1.02, -0.8], [ACT[1].p[0] + 0.03, ACT[1].p[1] - 0.07, ACT[1].p[2]]]), [0, -0.1, -0.15]);
  P('14', C([[-0.75, 0.98, -0.25], [-1.5, 0.95, 0.45], [-2.6, 0.97, 0.66], [CART[0] + 0.02, CART[1] + 0.42, CART[2]]]), [0, -0.1, 0.15]);
  // 15 — câble de détection 10 pi vers l'actionneur du distributeur avant (passe l'articulation)
  P('15', flex(S, [[-0.85, 0.96, 0.2], [-0.2, 0.92, 0.25], [0.3, 0.92, 0.5], [ACT[2].p[0] - 0.03, ACT[2].p[1] - 0.07, ACT[2].p[2] - 0.01]],
    ['chassis', 'chassis', 'front', 'front'], 0.0035, 'black', { seg: 32 }), [0, -0.1, 0.1]);
  // 16 — dispositif de fin de ligne : au bout du détecteur linéaire 20 pi (P014)
  P('16', at(group(cyl(0.01, 0.04, 'black', { axis: 'x', seg: 12 }), at(cyl(0.012, 0.012, 'red', { axis: 'x', seg: 12 }), [0.026, 0, 0])), [EOL[0] + 0.005, EOL[1], EOL[2]]), [0.1, 0, 0]);

  // 12, 13 — actionneurs électriques manuels (boîtier rouge, bouton sous capot, goupille et
  // scellé) ; deux sur équerre
  ACT.forEach((a) => {
    const act = group(
      box(0.05, 0.1, 0.06, 'red', { r: 0.006 }),
      at(cyl(0.017, 0.012, 'yellow', { seg: 16 }), [0, 0.02, 0]).rotateX(0),
      at(cyl(0.012, 0.01, 'red', { seg: 16 }), [0, 0.03, 0]),
      at(torus(0.012, 0.0015, 'steel'), [0, 0.03, 0.03]),
      at(cyl(0.0015, 0.04, 'steel', { axis: 'z', seg: 6 }), [0, 0.03, 0.015]),
      at(cyl(0.007, 0.016, 'black', { seg: 10 }), [0, -0.058, 0]),
    );
    // bouton vers la face de l'opérateur (normale n)
    act.quaternion.copy(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...a.n)));
    act.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2));
    act.position.set(...a.p);
    P('12', F(group(act), a.f), a.n.map((v) => v * 0.15));
    if (a.bracket) {
      const n = new THREE.Vector3(...a.n);
      const br = group(
        box(0.004, 0.12, 0.08, 'zinc'),
        at(box(0.06, 0.004, 0.08, 'zinc'), [0.028, -0.058, 0]),
        S.boltSet([[0.001, 0.035, -0.025], [0.001, 0.035, 0.025]], 0.006, 0.014, 'zinc', { axis: 'x' }),
      );
      br.quaternion.copy(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(-1, 0, 0), n));
      br.position.set(a.p[0] - n.x * 0.032, a.p[1], a.p[2] - n.z * 0.032);
      P('13', F(br, a.f), a.n.map((v) => v * 0.1));
    }
  });

  // 20, 21 — cartouche de gaz propulseur dans son support (avant du pont arrière)
  const cy = CART[1];
  P('21', at(lathe([[0, 0], [0.03, 0], [0.033, 0.012], [0.033, 0.3], [0.024, 0.34], [0.012, 0.35], [0.012, 0.37], [0, 0.37]], 'red', { seg: 28 }), CART), [0, 0.3, 0]);
  P('20', group(
    at(box(0.12, 0.006, 0.12, 'zinc'), [CART[0], cy + 0.003, CART[2]]),
    at(box(0.006, 0.34, 0.07, 'zinc'), [CART[0] + 0.045, cy + 0.17, CART[2]]),
    ...[0.08, 0.26].map((y) => at(torus(0.036, 0.004, 'zinc'), [CART[0], cy + y, CART[2]])),
    S.boltSet([[CART[0] - 0.045, cy + 0.006, CART[2] - 0.045], [CART[0] + 0.045, cy + 0.006, CART[2] + 0.045]], 0.008, 0.016, 'zinc'),
  ), [0, 0.15, 0]);
  // 19 — actionneur électropneumatique vissé sur la cartouche ; 18 — dispositif à poussoir
  P('19', at(group(
    lathe([[0, 0], [0.026, 0], [0.026, 0.05], [0.02, 0.06], [0.02, 0.075], [0, 0.075]], 'red', { seg: 24 }),
    at(box(0.04, 0.03, 0.03, 'black', { r: 0.004 }), [0.03, 0.035, 0]),
  ), [CART[0], cy + 0.37, CART[2]]), [0, 0.25, 0]);
  P('18', at(group(cyl(0.012, 0.035, 'steel', { seg: 16 }), at(cyl(0.016, 0.008, 'red', { seg: 16 }), [0, 0.02, 0])), [CART[0], cy + 0.465, CART[2]]), [0, 0.3, 0]);
  P('17', C([[CART[0] + 0.05, cy + 0.405, CART[2]], [CART[0] + 0.12, cy + 0.42, CART[2] - 0.05], [-2.75, 1.1, 0.6], [-1.5, 0.97, 0.5], [-1.06, 0.98, 0.0]]), [0, 0.1, 0]);
  // 22, 23, 24 — raccord, flexible 1/4 po et coude : gaz de la cartouche vers le réservoir
  const gIn = [TANK[0] + 0.13, TANK[1] + 0.52, TANK[2]];
  P('22', along(jicAdapter(S, THREE, 4, { npt: true }), [1, 0, 0], [CART[0] - 0.035, cy + 0.395, CART[2]]).rotateZ(Math.PI), [-0.05, 0.1, 0]);
  // Prise sur un bout mâle JIC -n : l'écrou du flexible couvre le filet (n = 4, 8 ou 12).
  const male = (o, y, x, n, bout = [0, 1, 0]) => {
    const rj = { 4: 0.2185, 8: 0.375, 12: 0.531 }[n] * 0.0254, a = rj * 2.5 + 0.0015, B = 2 * rj;
    const Yv = new THREE.Vector3(...y).normalize(), Xv = new THREE.Vector3(...(x || [0, 0, 1])); Xv.addScaledVector(Yv, -Xv.dot(Yv)).normalize();
    const pt = (u, v) => new THREE.Vector3(...o).addScaledVector(Xv, u).addScaledVector(Yv, v);
    if (bout[0]) return prise(pt(bout[0] * (B + 0.8 * rj), 0.62 * B), Xv.clone().multiplyScalar(bout[0])); // passage ou nez du coude
    if (bout[1] > 0) return prise(pt(0, 0.42 * a + 0.8 * rj), Yv); // adaptateur droit
    return prise(pt(0, -0.35 * a - 0.6 * rj), Yv.clone().negate()); // branche du té
  };
  const cadre = (obj, p, y, x) => {
    const Yv = new THREE.Vector3(...y).normalize(), Xv = new THREE.Vector3(...x); Xv.addScaledVector(Yv, -Xv.dot(Yv)).normalize();
    obj.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(Xv, Yv, new THREE.Vector3().crossVectors(Xv, Yv)));
    obj.position.set(...p);
    return obj;
  };
  // Boyau entre deux prises : raccord complet aux deux bouts, sortie droite, angles arrondis à huit rayons.
  const boyau = (A, B, r, via = [], { corps = null, seg = 90, R = 8 * r } = {}) => {
    const e = [A, B].map((k) => raccord(k, r, { adapt: false })), k = e.map((x) => x.p.clone().addScaledVector(x.d, 4.6 * r));
    const pts = arrondi([e[0].p, k[0], ...via, k[1], e[1].p], R, 0.03).map((p) => p.toArray());
    return { e, pts, objet: corps ? null : group(S.tube(pts, r, 'hose', { seg, radial: 9, ends: 'none' }), e[0].objet, e[1].objet) };
  };
  const o22 = [CART[0] - 0.035, cy + 0.395, CART[2]], o24 = [gIn[0] + 0.012, gIn[1], gIn[2]];
  P('23', boyau(male(o22, [-1, 0, 0], null, 4), male(o24, [1, 0, 0], [0, 1, 0], 4, [1, 0, 0]), 0.0062, [[CART[0] - 0.2, cy + 0.42, CART[2] - 0.02], [gIn[0] + 0.03, gIn[1] + 0.16, gIn[2]]]).objet, [0, 0.12, 0]);
  P('24', cadre(jicElbow(S, THREE, 4), o24, [1, 0, 0], [0, 1, 0]), [0.06, 0.06, 0]);

  // 25 — réservoir de poudre (fond bombé, bouchon de remplissage, sortie au pied) et son support
  const tk = lathe([[0, 0.02], [0.08, 0.02], [0.115, 0.05], [0.125, 0.09], [0.125, 0.5], [0.115, 0.55], [0.08, 0.585], [0.045, 0.6], [0.045, 0.63], [0.055, 0.63], [0.055, 0.665], [0, 0.665]], 'red', { seg: 40 });
  P('25', group(
    at(tk, TANK),
    at(box(0.3, 0.008, 0.3, 'zinc'), [TANK[0], TANK[1] + 0.004, TANK[2]]),
    at(box(0.008, 0.6, 0.18, 'zinc'), [TANK[0] - 0.13, TANK[1] + 0.3, TANK[2]]),
    ...[0.16, 0.44].map((y) => at(torus(0.128, 0.006, 'zinc'), [TANK[0], TANK[1] + y, TANK[2]])),
    ...[0.16, 0.44].map((y) => at(S.boltSet([[0, 0, -0.03], [0, 0, 0.03]], 0.008, 0.03, 'zinc', { axis: 'x' }), [TANK[0] - 0.14, TANK[1] + y, TANK[2]])),
    at(cyl(0.02, 0.03, 'zinc', { seg: 16 }), [gIn[0] - 0.01, gIn[1], gIn[2]]).rotateZ(Math.PI / 2),
    along(cyl(0.024, 0.05, 'zinc', { seg: 16 }), [Math.SQRT1_2, 0, Math.SQRT1_2], [TANK[0] + 0.12 * Math.SQRT1_2, TANK[1] + 0.06, TANK[2] + 0.12 * Math.SQRT1_2]),
  ), [0, 0.35, 0]);
  // 44 — pochette d'étiquettes : plaques sur le réservoir et sur l'ICM
  P('44', group(
    at(nameplate(0.12, 0.09, { material: 'white' }), [TANK[0], TANK[1] + 0.33, TANK[2] + 0.1265]),
    at(nameplate(0.07, 0.05, { material: 'white' }), [CART[0], cy + 0.2, CART[2] + 0.0335]),
  ), [0, 0, 0.15]);

  // 26, 27 — raccords 3/4 et flexible 3/4 po : sortie du réservoir vers le té de distribution
  // sortie tournée à 45° vers la rive : le flexible contourne la platine du refroidisseur final
  const tOut = [TANK[0] + 0.15 * Math.SQRT1_2, TANK[1] + 0.06, TANK[2] + 0.15 * Math.SQRT1_2], dOut = [Math.SQRT1_2, 0, Math.SQRT1_2];
  P('26', along(jicAdapter(S, THREE, 12, { npt: true }), dOut, tOut), [0.08, 0, 0]);
  P('26', along(jicAdapter(S, THREE, 12, { npt: true }), [-1, 0, 0], [TEE[0] - 0.045, TEE[1], TEE[2]]), [-0.08, 0, 0]);
  P('27', boyau(male(tOut, dOut, null, 12), male([TEE[0] - 0.045, TEE[1], TEE[2]], [-1, 0, 0], null, 12), 0.015, [[-3.87, 1.055, 0.852]]).objet, [0, 0.1, 0]);
  // 28 — té de distribution ; 29 — mamelons hexagonaux (trois sorties)
  P('28', at(group(box(0.05, 0.05, 0.05, 'brass', { r: 0.004 }), at(cyl(0.018, 0.08, 'brass', { axis: 'x', seg: 16 }), [0, 0, 0])), TEE), [0, 0.15, 0]);
  const teeOuts = [[1, 0, 0], [0, 0, -1], [0, 1, 0]];
  teeOuts.forEach((d) => P('29', along(jicAdapter(S, THREE, 8, { npt: true }), d, [TEE[0] + d[0] * 0.03, TEE[1] + d[1] * 0.03, TEE[2] + d[2] * 0.03]), d.map((v) => v * 0.1)));

  // 39 — tés union JIC (châssis avant, moteur, arrière)
  for (const k of ['avant', 'moteur', 'arriere']) P('39', F(cadre(jicElbow(S, THREE, 8, { tee: true }), UT[k].p, UT[k].y, UT[k].x), k === 'avant'), [0, 0.1, 0]);
  const t8 = (k, bout) => male(UT[k].p, UT[k].y, UT[k].x, 8, bout), AR = [-1, 0, 0], AV = [1, 0, 0], BR = [0, -1, 0];
  const s8 = (i) => male([0, 1, 2].map((j) => TEE[j] + teeOuts[i][j] * 0.025), teeOuts[i], null, 8);
  // 40 — coude de buse : tige dans la buse, nez vers le flexible
  const nez = (n) => { const d = new THREE.Vector3(...n.d).normalize(), o = new THREE.Vector3(...n.p).addScaledVector(d, -0.035).toArray(), y = d.negate().toArray(); return { o, y, prise: male(o, y, n.v, 8, [1, 0, 0]) }; };

  // 30–38 — flexibles 1/2 po : du té de distribution aux tés union (30 à 32), des tés aux buses (33 à 38)
  const R8 = 0.0105, H = (A, B, via, f) => F(boyau(A, B, R8, via).objet, f);
  P('30', H(s8(1), t8('arriere', BR), [[-3.34, 1.07, 0.655], [-2.8, 1.5, 0.7]]), [0, 0.1, 0]);
  // 31 — vers le té avant : sous le châssis arrière, puis passe l'articulation (flexible souple)
  {
    const L = boyau(s8(0), t8('avant', AR), R8, [[-3.17, 1.0, 0.9], [-2.8, 0.605, 0.92], [-2.705, 0.6, 0.915], [-2.655, 0.69, 0.7], [-2.25, 0.65, 0.34], [-1.65, 0.8, 0.2], [-1.17, 0.945, -0.2], [-1.05, 1.03, -0.24], [-0.93, 0.995, -0.28], [-0.75, 0.88, -0.42], [-0.39, 0.775, -0.42], [0.27, 1.085, -0.42]], { corps: true, R: 0.05 });
    const f = [...Array.from({ length: 34 }, (_, i) => (i / 33) * 0.71), 0.74, 0.77, 0.9, 0.93, 0.96, 1], pp = reprise(L.pts.map(V3), f);
    P('31', group(flex(S, pp.map((p) => p.toArray()), f.map((v) => (v > 0.85 ? 'front' : 'chassis')), R8, 'hose', { seg: 200, radial: 9, ends: 'none' }), L.e[0].objet, F(L.e[1].objet, true)), [0, -0.1, 0]);
  }
  P('32', H(s8(2), t8('moteur', AR), [[-3.36, 1.24, 0.84], [-2.72, 1.855, 0.845], [-2.46, 1.84, 0.7]]), [0, 0.1, 0]);
  const buse = (ref, A, i, via) => P(ref, H(A, nez(NOZ[i]).prise, via, NOZ[i].f), [0, 0.08, 0]);
  buse('33', t8('avant', AV), 4, []);
  buse('34', t8('avant', BR), 5, [[0.55, 1.245, -0.385], [0.7, 1.215, -0.34], [0.86, 1.16, -0.345]]);
  buse('35', t8('arriere', AR), 2, [[-3.025, 1.79, 0.7]]);
  buse('36', t8('arriere', AV), 1, [[-2.62, 1.83, 0.66]]);
  buse('37', t8('moteur', BR), 0, []);
  buse('38', t8('moteur', AV), 3, [[-2.08, 1.82, 0.72], [-1.46, 1.225, 0.54], [-1.27, 1.12, 0.28]]);

  // 40 — coudes 90° FNPT-JIC ; 42 — supports de buse ; 41 — rondelles frein ; 43 — buses V-1/2
  NOZ.forEach((n) => {
    const d = new THREE.Vector3(...n.d).normalize();
    const p = new THREE.Vector3(...n.p);
    const e = p.clone().addScaledVector(d, -0.035);
    P('40', F(cadre(jicElbow(S, THREE, 8), nez(n).o, nez(n).y, n.v), n.f), n.d.map((v) => -v * 0.08));
    // support : équerre percée, fixée au châssis ou au capot
    const br = group(box(0.05, 0.004, 0.05, 'zinc'), at(box(0.004, 0.05, 0.05, 'zinc'), [-0.025, -0.025, 0]));
    br.quaternion.copy(q(n.d));
    br.position.copy(p.clone().addScaledVector(d, -0.012));
    // patte plate de l'équerre jusqu'à la tôle ou au cadre qui la porte
    const c = br.position, u = new THREE.Vector3(...n.s).sub(c), w = u.clone().addScaledVector(d, -u.dot(d)).normalize().multiplyScalar(0.022).add(c), l = new THREE.Vector3(...n.s).sub(w);
    const patte = box(0.03, l.length() + 0.002, 0.004, 'zinc');
    patte.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), l.clone().normalize());
    patte.position.copy(w).addScaledVector(l, 0.5);
    P('42', F(group(br, patte), n.f), n.d.map((v) => -v * 0.12));
    for (const s of [-1, 1]) {
      const w = splitWasher(S, THREE, 0.5);
      w.quaternion.copy(q(n.d));
      w.position.copy(p.clone().addScaledVector(d, s * 0.006 - 0.004));
      P('41', F(w, n.f), n.d.map((v) => v * 0.05 * s));
    }
    const nz = lathe([[0, 0], [0.011, 0], [0.011, 0.012], [0.016, 0.012], [0.016, 0.024], [0.012, 0.03], [0.0085, 0.038], [0.0085, 0.044], [0.004, 0.044], [0, 0.044]], 'brass', { seg: 18 });
    nz.quaternion.copy(q(n.d));
    nz.position.copy(p.clone().addScaledVector(d, -0.01));
    // capuchon anti-poussière en caoutchouc rouge
    const cap = lathe([[0, 0], [0.0105, 0], [0.0105, 0.008], [0, 0.009]], 'red', { seg: 14 });
    cap.quaternion.copy(q(n.d));
    cap.position.copy(p.clone().addScaledVector(d, 0.034));
    P('43', F(group(nz, cap), n.f), n.d.map((v) => v * 0.1));
  });

  // 45 — passe-fils à 3 trous (35) : aux traversées de tôle des câbles et flexibles
  const grom = (p, f) => F(at(group(lathe([[0.006, -0.004], [0.016, -0.004], [0.016, 0.004], [0.006, 0.004]], 'rubber', { seg: 16 }),
    ...[0, 1, 2].map((k) => at(cyl(0.003, 0.009, 'black', { seg: 8 }), [Math.cos(k * 2.1) * 0.006, 0, Math.sin(k * 2.1) * 0.006]))), p), f);
  const gp = [];
  const along3 = (a, b, n) => { for (let i = 1; i <= n; i++) gp.push({ p: a.map((v, k) => v + ((b[k] - v) * i) / (n + 1)) }); };
  along3([-3.9, 1.03, 0.58], [-3.35, 1.1, 0.46], 2);
  along3([-3.3, 1.02, 0.2], [-0.9, 0.93, 0.3], 6);
  along3([-3.2, 1.35, 0.45], [-2.62, 1.5, 0.35], 2);
  along3([-1.5, 0.95, -0.5], [-4.2, 1.02, -0.85], 7);
  along3([-1.5, 0.95, 0.45], [-2.95, 1.1, 0.72], 5);
  along3([-0.95, 0.96, 0.2], [-0.25, 0.92, 0.25], 2);
  along3([-0.6, 1.2, 0.85], [-0.3, 1.55, 0.86], 2);
  along3([-2.5, 0.96, 0.1], [-0.9, 0.92, -0.2], 4);
  along3([-3.6, 1.15, -0.9], [-3.0, 1.15, -0.9], 2);
  gp.push({ p: [0.1, 0.9, -0.3], f: true }, { p: [0.25, 0.92, 0.5], f: true }, { p: [0.75, 1.1, 0.8], f: true });
  gp.slice(0, 35).forEach((g) => P('45*', grom(g.p, g.f), [0, -0.05, 0]));
  return { view: { dir: [0.9, 0.7, 1.1] } };
}
