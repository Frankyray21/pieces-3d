// P079 — Installation des composants électriques 628-3101 (manuel 2011076, pages 54 et 55 ; feuilles P079, P080).
// Montage posé sur le porteur : REPÈRE DU PORTEUR (dim.js : origine au sol sous l'axe d'articulation, x vers
// l'avant, y vers le haut, z vers la droite), posé à l'identité par P065 (ligne 7).
// La page 54 ne porte aucun dessin (« No drawing. ») : chaque composant est placé d'après les photos de la
// MRI 4845, la légende des presse-étoupes du tableau de bord (page 44 : feux, avertisseur et gyrophare côté
// moteur ; température du réservoir hydraulique ; capteurs du collecteur de frein et de la pompe d'avancement) et
// les assemblages voisins déjà modélisés :
//  - phares à DEL (13) : deux à l'avant dans le support double 626-9423 du cadre avant (P003, trous à ±7 po,
//    4,2 po au-dessus des longerons, place du bloc 6 de P028), deux dans la paroi arrière de la cabine
//    (ouvertures extérieures du caisson 626-5186 de P055, photo ph27) ; feux de position rouges (18) : deux à
//    l'arrière (ouvertures intérieures de P055), deux à l'avant sur les ailes du support de phares : aucune photo
//    ne les montre (bras en place sur ph17, ph19, ph20), mais le faisceau 628-3100 (feuille P027) a deux branches
//    « implement end headlights & marker lights » (phare et feu de gabarit ensemble, une par côté) ;
//  - gyrophare ambre (19) sur son support (20) au coin avant droit de la cabine, à la place du bloc 6 de P028 ;
//  - batteries (3, mêmes pièces que la ligne 1 de P213) à la place de P213 (BATT), protège-bornes (16, 17),
//    capot isolant des bornes (4), coupe-batterie (6) sur la joue avant du garde-boue gauche, juste derrière le
//    caisson avant gauche qui porte les batteries (étiquette « BATTERY
//    DISCONNECT » de la photo ph26), câble de démarreur (5) de la batterie au coupe-batterie puis au démarreur
//    (côté gauche du moteur, P031) et câble de masse, sous gaine haute température 1 po (9) et colliers (10, 11) ;
//  - avertisseur (7) contre la face intérieure du flanc gauche du cadre avant, en arrière des pions avant ; alarme de recul (8) sous
//    l'arrière de la plate-forme de la cabine ;
//  - capteurs de pression (1) sur la pompe d'avancement (derrière la cloche de P051), sous gaine 1/2 po (14) ;
//    sonde de température (2) sur le boîtier de thermostat du moteur (MOT.thermo de P031), sous gaine 1/4 po (15) ;
//    doigt de gant (21), raccord 2216-8-12 (22) et transducteur (23) dans la face extérieure du réservoir
//    hydraulique 628-3848 (P155) ;
//  - colliers 12 (×30) le long de la face intérieure du flanc droit du cadre avant, de x = 1,1 à 3,5 m (trajet du
//    faisceau du bloc 6 de P028, en évitant la console du pion arrière).
// Cotes : batteries groupe 31 (330 × 173 × 240 mm, comme P213), câble de démarreur 3/0 (Ø ≈ 17 mm, cosses 3/8 po,
// désignation des protège-bornes 3/0-4/0 3/8), gaines 1 po, 1/2 po, 1/4 po (désignations), longueurs de 150, 12 et
// 12 po respectées à ±10 % ; phares Ø 4-1/2 po (trous Ø 4,6 po du support de P003). Tout le reste (places des
// capteurs, de l'avertisseur, de l'alarme, du coupe-batterie, tailles des boîtiers) est estimé.
// Hors tout ≈ 8,7 (x, de -4,27 à 4,27) × 1,6 (y, de 0,4 à 2,25) × 1,9 m (z).
import * as THREE from 'three';
import { mat as matiere } from '../../../viewer/materials.js';
import { inch, RAIL } from '../dim.js';
import { AR, CADRE } from './P028.js';
import { CAPOT } from './P047.js';
import { BATT, SORTIES } from './P213.js';
import { MOT, e2m } from './P031.js';
import { POSE3848 } from './P155.js';
import { RES3848 } from './P157.js';

/** Dos de la fiche du transducteur de température du réservoir hydraulique (cotes du corps ; axe +z) : bout de la branche de P077. */
export const sonde3848 = () => POSE3848.pos.map((v, i) => v + RES3848.sonde[i] + (i === 2 ? 0.113 - RES3848.zMil : 0));

const V = (p) => new THREE.Vector3(...p);
/** Oriente un objet construit selon +y vers la direction d (vecteur). */
function versY(o, d) {
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), V(d).normalize());
  return o;
}

export default function P079(api) {
  const { S } = api;
  const { at, group, box, cyl, lathe, merged } = S;
  const I = inch;
  const { x0: XC0 } = AR.cab;

  // Gaine annelée (fendue) le long d'une courbe : tube à rayon ondulé (pas de 5 mm).
  function gaine(pts, r, mat = 'plastic') {
    const c = new THREE.CatmullRomCurve3(pts.map(V), false, 'centripetal');
    const L = c.getLength(), n = Math.max(8, Math.round(L / 0.005)), rad = 10;
    const geo = new THREE.TubeGeometry(c, n, r, rad, false);
    const p = geo.attributes.position, ctr = new THREE.Vector3(), v = new THREE.Vector3();
    for (let i = 0; i <= n; i++) {
      c.getPointAt(i / n, ctr);
      const k = i % 2 ? 0.86 : 1;
      for (let j = 0; j <= rad; j++) { const id = i * (rad + 1) + j; v.fromBufferAttribute(p, id).sub(ctr).multiplyScalar(k).add(ctr); p.setXYZ(id, v.x, v.y, v.z); }
    }
    geo.computeVertexNormals();
    geo.userData.edgeAngle = 80;
    return { mesh: new THREE.Mesh(geo, matiere(mat)), courbe: c };
  }
  // Câble souple (courbe centripète, sans boucle).
  function cableC(pts, r, mat = 'black') {
    const c = new THREE.CatmullRomCurve3(pts.map(V), false, 'centripetal');
    return new THREE.Mesh(new THREE.TubeGeometry(c, Math.max(12, Math.round(c.getLength() / 0.02)), r, 12, false), matiere(mat));
  }
  // Collier à coussinet (« P-clamp ») autour d'un tube de rayon r, au point t de la courbe, patte vers dir.
  function collier(courbe, t, r, patte = [0, -1, 0]) {
    const p = courbe.getPointAt(t), tg = courbe.getTangentAt(t);
    const g = group(S.ring(r + 0.0035, r + 0.0005, 0.013, 'zinc', { seg: 20 }), S.ring(r + 0.0006, r - 0.0004, 0.0135, 'rubber', { seg: 20 }));
    const d = V(patte).projectOnPlane(tg).normalize();
    const loc = group(g);
    loc.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tg);
    const out = group(loc);
    // Patte doublée et vis vers la structure.
    const tab = group(box(0.004, 0.022, 0.013, 'zinc'), S.bolt(I(0.25), I(0.5), 'zinc', { axis: 'x', pos: [0.006, 0, 0] }));
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
    tab.quaternion.copy(q);
    tab.position.copy(d.clone().multiplyScalar(r + 0.015));
    out.add(tab);
    out.position.copy(p);
    return out;
  }

  // ------------------------------------------------------------ 13 — phares à DEL 24 V 1600 lm (×4)
  const phare = () => group(
    lathe([[0, -0.055], [0.04, -0.055], [0.05, -0.045], [0.052, -0.008], [0.064, -0.006], [0.064, 0], [0, 0]], 'blackCast', { seg: 32 }),
    at(S.ring(0.062, 0.044, 0.006, 'blackCast', { seg: 32 }), [0, 0.003, 0]),
    lathe([[0, 0], [0.044, 0], [0.043, 0.004], [0.03, 0.008], [0, 0.009]], 'lamp', { seg: 32 }),
    at(cyl(0.008, 0.03, 'black', { seg: 12 }), [0, -0.07, 0]),
  );
  const XAV = I(165.2) + I(0.375) / 2; // face avant de la bavette du support de phares (P003)
  for (const s of [-1, 1]) api.part('13', at(versY(phare(), [1, 0, 0]), [XAV + 0.006, RAIL + I(4.2), s * I(7)]), [0.35, 0, s * 0.1]);
  for (const s of [-1, 1]) api.part('13', at(versY(phare(), [-1, 0, 0]), [XC0 + 0.0064 + 0.0005, 1.29, s * 0.42]), [-0.35, 0, s * 0.1]);

  // 18 — feux de position rouges à DEL (×4) : oblongs, boîtier noir, lentille rouge.
  const marque = () => group(box(0.11, 0.075, 0.02, 'blackCast', { r: 0.012, pos: [0, 0, -0.01] }),
    box(0.095, 0.06, 0.008, 'lampRed', { r: 0.012, pos: [0, 0, 0.004] }),
    at(cyl(0.006, 0.025, 'black', { axis: 'z', seg: 10 }), [0, 0, -0.03]));
  for (const s of [-1, 1]) api.part('18', at(marque(), [XC0 - 0.002, 1.29, s * 0.24], [0, -Math.PI / 2, 0]), [-0.3, 0, 0]);
  for (const s of [-1, 1]) api.part('18', at(marque(), [XAV + 0.02, RAIL + I(3.2), s * I(10.9)], [0, Math.PI / 2, Math.PI / 2]), [0.3, 0, 0]);

  // ------------------------------------------------------------ 20 — support de gyrophare 626-7996 et 19 — gyrophare ambre
  {
    const xp = AR.cab.x1, zP = AR.cab.z - 0.038, yS = AR.capot.haut + 0.1;
    const g = group(
      box(0.008, 0.16, 0.09, 'red', { pos: [xp + 0.004, yS - 0.07, zP] }),
      box(0.17, 0.008, 0.14, 'red', { pos: [xp + 0.085, yS + 0.004, zP - 0.045] }),
      S.at(S.extrude([[0, 0], [0.08, 0], [0, -0.1]], 0.006, 'red'), [xp + 0.008, yS, zP - 0.03]),
    );
    for (const dy of [-0.03, -0.12]) g.add(S.bolt(I(0.375), I(1), 'zinc', { axis: 'x', pos: [xp + 0.008 + 0.006, yS + dy, zP] }));
    api.part('20', g, [0.15, 0.1, 0]);
    const xs = xp + 0.105, zs = zP - 0.05; // au milieu de la tablette du support (x de xp à xp + 0,17)
    api.part('19', group(
      lathe([[0, 0], [0.058, 0], [0.058, 0.012], [0.05, 0.03], [0, 0.03]], 'blackCast', { seg: 32 }),
      lathe([[0, 0.03], [0.048, 0.03], [0.046, 0.1], [0.04, 0.12], [0.022, 0.13], [0, 0.132]], 'lampAmber', { seg: 32 }),
      // (câble : par-dessus le bout de la tablette, puis jusqu'au bout de la gaine du faisceau de P077, point « gyro »)
      S.cable([[0.045, 0.008, 0], [0.066, 0.006, 0], [0.077, -0.01, 0], [0.077, -0.06, -0.002], [0.07, -0.12, -0.01], [0.064, -0.166, -0.013], [0.045, -0.178, -0.02]], 0.004),
    ).translateX(xs).translateY(yS + 0.008).translateZ(zs), [0, 0.25, 0]);
  }

  // ------------------------------------------------------------ 3 — batteries (×2) à la place de P213, 16 / 17 protège-bornes
  const { x: XB, z: ZB, fond: YT } = BATT;
  const Wb = 0.173, Lb = 0.33, Hb = 0.225, y0 = YT + 0.01, jeu = I(1.45);
  const xb = [XB - (Wb + jeu) / 2, XB + (Wb + jeu) / 2];
  const yBorne = y0 + Hb + 0.016;
  const SZ = ZB < 0 ? -1 : 1; // côté extérieur de la machine (comme P213) : sorties des câbles vers l'intérieur (−SZ)
  const bornes = {};
  xb.forEach((xc, i) => {
    const g = group();
    g.add(box(Wb, Hb - 0.02, Lb, 'plastic', { r: 0.006, pos: [0, (Hb - 0.02) / 2, 0] }));
    g.add(box(Wb + 0.002, 0.02, Lb + 0.002, 'blackCast', { r: 0.004, pos: [0, Hb - 0.01, 0] }));
    g.add(merged([-0.035, 0.035].flatMap((dx) => [-0.04, 0, 0.04].map((dz) => at(cyl(0.012, 0.009, 'grey', { seg: 14 }), [dx, Hb + 0.0045, dz]))), 'grey'));
    const sx = i === 0 ? -1 : 1;
    for (const [sz, pol] of (i === 0 ? [[1, '+'], [-1, '-']] : [[1, '-'], [-1, '+']])) {
      g.add(at(lathe([[0, 0], [0.016, 0], [0.014, 0.012], [0.011, 0.016], [0, 0.016]], 'castIron', { seg: 18 }), [sx * 0.05, Hb, sz * SZ * 0.13]));
      bornes[`${i}${pol}`] = [xc + sx * 0.05, yBorne, ZB + sz * SZ * 0.13];
    }
    // Câble de sortie de la batterie (− de l'arrière, + de l'avant) jusqu'au-dessus du bord du puits (tracé SORTIES
    // de P213) : il suit la batterie (le porteur retire ces batteries, doublons de P213, avec leurs câbles de sortie).
    const sortie = SORTIES[i === 0 ? '-' : '+'];
    api.part('3', group(at(g, [xc, y0, ZB]), cableC(sortie, 0.0085, i === 0 ? 'black' : 'lampRed')), [(i ? 1 : -1) * 0.25, 0.3, 0]);
  });
  // Protège-bornes : capuchon souple à manchon tourné vers la sortie du câble.
  const capuchon = (mat, dir) => {
    const c = group(lathe([[0, -0.004], [0.022, -0.004], [0.022, 0.012], [0.018, 0.028], [0.01, 0.036], [0, 0.037]], mat, { seg: 20 }));
    const m = cyl(0.013, 0.04, mat, { seg: 16 });
    versY(m, dir);
    m.position.copy(V(dir).normalize().multiplyScalar(0.028)).add(V([0, 0.012, 0]));
    c.add(m);
    return c;
  };
  api.part('17', at(capuchon('red', [0, 0, -SZ]), bornes['1+']), [0, 0.35, 0]);
  api.part('17', at(capuchon('red', [1, 0, 0]), bornes['0+']), [0, 0.35, 0]);
  api.part('16', at(capuchon('rubber', [0, 0, -SZ]), bornes['0-']), [0, 0.35, 0]);
  api.part('16', at(capuchon('rubber', [-1, 0, 0]), bornes['1-']), [0, 0.35, 0]);
  // 4 — protection des batteries : capot isolant en polyéthylène noir sur la rangée des bornes de sortie (côté
  //     intérieur), à rabat vertical, au-dessus des goujons et sous le couvercle du caisson.
  {
    const zr = ZB - SZ * 0.13, yc = yBorne + 0.037;
    const g = group(box(0.44, 0.004, 0.1, 'plastic', { r: 0.0015, pos: [XB, yc, zr] }));
    // Rabat vertical encoché au droit des deux câbles de sortie (x = XB ∓ 0,155).
    for (const [a, b] of [[-0.22, -0.18], [-0.13, 0.13], [0.18, 0.22]]) g.add(box(b - a, 0.07, 0.004, 'plastic', { pos: [XB + (a + b) / 2, yc - 0.035, zr - SZ * 0.05] }));
    for (const s of [-1, 1]) g.add(box(0.004, 0.035, 0.1, 'plastic', { pos: [XB + s * 0.218, yc - 0.0175, zr] }));
    api.part('4', g, [0, 0.5, -SZ * 0.15]);
  }

  // ------------------------------------------------------------ 6 — coupe-batterie (côté gauche, derrière le caisson avant)
  // Construit face vers +z puis tourné vers l'arrière (−x) : platine sur la paroi arrière du coffre du capot de
  // transmission gauche (P047, x = −0,985), près de l'étiquette « BATTERY DISCONNECT » de ph26, entre le filtre de
  // gavage (P137) et le bord extérieur ; corps et bornes dans le haut du coffre, au-dessus des blocs, des boyaux
  // (P117) et du faisceau (P077) posés sur le caisson.
  const SW = { x: -0.985, y: 1.46, z: -0.78 };
  {
    const g = group(
      box(0.11, 0.13, 0.006, 'red', { pos: [0, 0, 0.003] }),
      S.boltSet([[-0.045, 0.055, 0.006], [0.045, 0.055, 0.006], [-0.045, -0.055, 0.006], [0.045, -0.055, 0.006]], I(0.25), I(0.75), 'zinc', { axis: 'z' }),
      at(lathe([[0, 0], [0.034, 0], [0.034, 0.008], [0.03, 0.012], [0, 0.012]], 'black', { axis: 'z', seg: 28 }), [0, 0, 0.006]),
      at(cyl(0.032, 0.06, 'black', { axis: 'z', seg: 24 }), [0, 0, -0.03]),
      at(box(0.018, 0.07, 0.022, 'red', { r: 0.006 }), [0, 0, 0.03]),
      ...[-1, 1].map((s) => at(cyl(I(0.19), 0.03, 'copper', { axis: 'z', seg: 10 }), [s * 0.017, -0.01, -0.072])),
    );
    api.part('6', at(g, [SW.x, SW.y, SW.z], [0, -Math.PI / 2, 0]), [-0.3, 0, 0]);
  }

  // ------------------------------------------------------------ 5 — câble de démarreur 3/0 (150 po) et 9 — gaine 1 po (150 po)
  const dem = e2m([0.15, -0.035, 0.25]); // borne + (batterie) du solénoïde du démarreur (P031) ; l'autre borne porte le câble rouge de P031
  // Tracés (cotes du corps, voir P028) : départs au bout des câbles de sortie des batteries (SORTIES de P213, au-dessus
  // du bord intérieur du puits, sous le coffre du capot de transmission P047), passage du coffre au capot étroit en
  // avant de sa paroi arrière (x > −0,985), le long de sa face intérieure gauche (z ≈ −0,39), par l'ouverture basse
  // du capot moteur, à l'extérieur du support avant gauche du moteur (P031, ligne 5 : z > −0,405).
  // Raccord dans l'axe du bout du câble de sortie (jonction sans pli) : bout, et point 3 cm plus loin.
  const prolonge = (L) => {
    const a = L[L.length - 2], b = L[L.length - 1], n = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const d = [0, 1, 2].map((i) => (b[i] - a[i]) / n);
    return [b.map((v, i) => v + d[i] * 0.001), b.map((v, i) => v + d[i] * 0.03)];
  };
  const [eP, eP2] = prolonge(SORTIES['+']), [eM, eM2] = prolonge(SORTIES['-']);
  // Bornes du coupe-batterie (repère tourné : bornes à x = SW.x + 0,072, z = SW.z ± 0,017), câbles par le haut du coffre.
  const plus1 = [eP, eP2, [-0.7, 1.33, -0.452], [-0.7, 1.45, -0.462], [-0.72, 1.51, -0.5], [-0.85, 1.515, -0.7], [-0.88, 1.5, -0.763],
    [SW.x + 0.1, SW.y - 0.01, SW.z + 0.017], [SW.x + 0.087, SW.y - 0.01, SW.z + 0.017]];
  const plus2 = [[SW.x + 0.087, SW.y - 0.01, SW.z - 0.017], [SW.x + 0.1, SW.y - 0.01, SW.z - 0.017], [-0.87, 1.48, -0.8], [-0.84, 1.52, -0.72], [-0.8, 1.515, -0.55],
    [-0.87, 1.5, -0.44], [-0.96, 1.48, -0.38], [-1.02, 1.44, -0.35], [-1.25, 1.42, -0.35], [-1.45, 1.4, -0.35], [-1.575, 1.39, -0.34], [dem[0], 1.36, -0.32],
    [dem[0], dem[1] + 0.002, dem[2] - 0.047], [dem[0], dem[1], dem[2] - 0.035]];
  const lug = [-1.505, 1.183, -0.42]; // masse : semelle du support avant gauche du moteur (P028, dessus à 1,18)
  const masse = [eM, eM2, [-0.94, 1.31, -0.44], [-0.955, 1.34, -0.4], [-1.1, 1.33, -0.35], [-1.25, 1.32, -0.35], [-1.35, 1.3, -0.39],
    [-1.45, 1.26, -0.425], [lug[0], lug[1] + 0.045, lug[2]], [lug[0], lug[1] + 0.035, lug[2]]];
  const Rc = 0.0085;
  const cosse = (p, d) => group(at(S.washer(0.014, I(0.2), 0.003, 'copper'), p), S.rod(p, [p[0] + d[0] * 0.035, p[1] + d[1] * 0.035, p[2] + d[2] * 0.035], 0.009, 'copper'));
  api.part('5', group(
    cableC(plus1, Rc), cableC(plus2, Rc), cableC(masse, Rc),
    cosse(dem, [0, 0, -1]), cosse(lug, [0, 1, 0]),
    at(S.boltSet([[0, 0, 0]], I(0.375), I(1), 'zinc'), lug),
  ), [0, -0.25, 0]);
  // Capuchon de la borne du solénoïde : posé sur la face du solénoïde (z = −0,228), dôme vers l'extérieur (−z),
  // manchon dans l'axe (arrivée du câble par l'extérieur).
  api.part('17', at(capuchon('red', [0, 1, 0]), [dem[0], dem[1], -0.232], [-Math.PI / 2, 0, 0]), [0, 0, -0.2]);
  // Gaine haute température : sur les trois parcours, hors des cosses.
  const g9 = [plus1.slice(1, 7), plus2.slice(2, 11), masse.slice(1, 9)].map((p) => gaine(p, 0.0155));
  api.part('9', group(...g9.map((x) => x.mesh)), [0, -0.35, 0]);
  // 10 (×3) et 11 (×5) — colliers à coussinet sur la gaine 1 po.
  for (const [k, t] of [[0, 0.3], [0, 0.75], [1, 0.55]]) api.part('10', collier(g9[k].courbe, t, 0.0165), [0, -0.45, 0]);
  for (const [k, t] of [[0, 0.1], [0, 0.5], [1, 0.25], [2, 0.3], [2, 0.75]]) api.part('11', collier(g9[k].courbe, t, 0.0165, [1, 0, 0]), [0, -0.45, 0]);

  // ------------------------------------------------------------ 7 — avertisseur 24 V (flanc gauche du cadre avant, derrière le pare-chocs)
  {
    const zF = -(I(19.19) - I(0.75)) + 0.004, x = 3.4, y = RAIL - 0.13;
    api.part('7', group(
      box(0.006, 0.06, 0.04, 'black', { pos: [x, y + 0.03, zF + 0.003] }),
      at(lathe([[0, -0.028], [0.05, -0.028], [0.052, -0.02], [0.052, 0.012], [0.046, 0.02], [0.03, 0.022], [0, 0.024]], 'black', { axis: 'x', seg: 32 }), [x + 0.005, y, zF + 0.065]),
      at(lathe([[0, 0], [0.032, 0], [0.032, 0.002], [0, 0.002]], 'steel', { axis: 'x', seg: 24 }), [x + 0.029, y, zF + 0.065]),
      S.bolt(I(0.3125), I(0.75), 'zinc', { axis: '-z', pos: [x, y + 0.045, zF + 0.012] }),
    ), [0.15, 0, 0.2]);
  }

  // ------------------------------------------------------------ 8 — alarme de recul (sous l'arrière de la plate-forme de la cabine)
  {
    const x = CADRE.pf.xb + 0.1, y = CADRE.pf.y0 - 0.063, z = 0.42; // semelle sous la plate-forme (CADRE de P028)
    const grille = [];
    for (let k = 0; k < 6; k++) grille.push(box(0.003, 0.05, 0.004, 'black', { pos: [x - 0.04, y, z - 0.05 + k * 0.02] }));
    api.part('8', group(
      box(0.075, 0.085, 0.13, 'blackCast', { r: 0.01, pos: [x, y, z] }),
      merged(grille, 'black'),
      box(0.09, 0.006, 0.16, 'blackCast', { pos: [x + 0.01, y + 0.06, z] }),
      ...[-1, 1].map((s) => S.bolt(I(0.375), I(1.25), 'zinc', { axis: '-y', pos: [x + 0.01, y + 0.07, z + s * 0.065] })),
      S.cable([[x + 0.035, y, z + 0.03], [x + 0.08, y + 0.02, z + 0.05], [x + 0.12, y + 0.06, z + 0.1]], 0.004),
    ), [-0.25, -0.1, 0]);
  }

  // ------------------------------------------------------------ 1 — capteurs de pression (×2) sur la pompe d'avancement, 14 — gaine 1/2 po
  const capteur = () => group(
    at(S.nut(0.022, 0.012, 'steel'), [0, 0.006, 0]),
    lathe([[0, -0.012], [0.007, -0.012], [0.007, 0], [0, 0]], 'steel', { seg: 12 }),
    lathe([[0, 0.012], [0.011, 0.012], [0.011, 0.045], [0.009, 0.05], [0, 0.05]], 'steel', { seg: 18 }),
    box(0.018, 0.026, 0.016, 'black', { r: 0.003, pos: [0, 0.064, 0] }),
  );
  // Capteurs vissés dans le haut des flancs du carter de la pompe (P117, carter Ø 0,196 de x = −1,278 à −1,118),
  // inclinés vers le haut et l'extérieur, hors des brides A / B et des raccords de gavage ; gaine par-dessus le carter.
  const ptsC = [];
  for (const sg of [-1, 1]) {
    const d = [0, 0.55, sg * 0.835];
    const p = [sg < 0 ? -1.14 : -1.2, MOT.YC + 0.094 * d[1], sg * 0.094 * Math.abs(d[2])];
    api.part('1', at(versY(capteur(), d), p), [0, 0.1, sg * 0.2]);
    ptsC.push(p.map((v, i) => v + d[i] * 0.077));
  }
  {
    const [a, b] = ptsC;
    const ym = MOT.YC + 0.098 + 0.03;
    const g = gaine([[a[0], a[1] + 0.008, a[2] + 0.004], [a[0], ym, a[2] + 0.05], [(a[0] + b[0]) / 2, ym + 0.006, 0], [b[0], ym, b[2] - 0.05], [b[0], b[1] + 0.008, b[2] - 0.004]], 0.0075);
    api.part('14', g.mesh, [0, 0.25, 0]);
  }

  // ------------------------------------------------------------ 2 — sonde de température (boîtier de thermostat du moteur), 15 — gaine 1/4 po
  {
    const p = e2m([0.74, 0.5, 0.06]);
    api.part('2', at(group(
      at(S.nut(0.019, 0.01, 'brass'), [0, 0.005, 0]),
      lathe([[0, 0.01], [0.008, 0.01], [0.008, 0.03], [0.005, 0.035], [0, 0.035]], 'brass', { seg: 16 }),
      at(cyl(0.003, 0.008, 'brass', { seg: 8 }), [0, 0.039, 0]),
    ), p), [0, 0.2, 0]);
    // (gaine descendante le long du côté gauche de la culasse, sous le boyau de la buse d'extinction P149)
    api.part('15', gaine([[p[0], p[1] + 0.045, p[2]], [p[0] + 0.02, p[1] + 0.055, p[2] - 0.05], [p[0] + 0.08, p[1] - 0.02, p[2] - 0.12], [p[0] + 0.17, p[1] - 0.1, p[2] - 0.17]], 0.0045).mesh, [0, 0.22, 0]);
  }

  // ------------------------------------------------------------ 22 / 21 / 23 — raccord, doigt de gant et transducteur au réservoir hydraulique
  {
    // (dans un bossage de la face extérieure de la cuve, P157 posé par P155 ; la face avant de la cuve est à pan coupé)
    const [x, y, zF] = sonde3848().map((v, i) => v - (i === 2 ? 0.113 : 0));
    api.part('22', at(group(
      at(S.nut(I(1.25), 0.012, 'steel', { axis: 'z' }), [0, 0, 0.006]),
      at(cyl(I(0.5), 0.012, 'steel', { axis: 'z', seg: 16 }), [0, 0, -0.006]),
      at(cyl(I(0.45), 0.01, 'steel', { axis: 'z', seg: 16 }), [0, 0, 0.017]),
    ), [x, y, zF]), [0, 0, 0.12]);
    api.part('21', at(group(
      at(S.nut(I(0.875), 0.011, 'brass', { axis: 'z' }), [0, 0, 0.027]),
      at(cyl(0.006, 0.1, 'brass', { axis: 'z', seg: 14 }), [0, 0, -0.03]),
    ), [x, y, zF]), [0, 0, 0.22]);
    api.part('23', at(group(
      at(S.nut(0.022, 0.01, 'steel', { axis: 'z' }), [0, 0, 0.039]),
      at(lathe([[0, 0], [0.011, 0], [0.011, 0.04], [0.009, 0.045], [0, 0.045]], 'steel', { axis: 'z', seg: 18 }), [0, 0, 0.044]),
      box(0.018, 0.016, 0.026, 'black', { r: 0.003, pos: [0, 0, 0.1] }), // (fiche : le raccord de gaine 19 de P077 s'y visse)
    ), [x, y, zF]), [0, 0, 0.32]);
  }

  // ------------------------------------------------------------ 12 — colliers (×30) le long du flanc intérieur droit du cadre avant
  {
    const zF = I(19.19) - I(0.75) - 0.002, y = RAIL - 0.08;
    const xs = [];
    for (let x = 1.1; xs.length < 30; x += 0.078) if (Math.abs(x - 1.327) > 0.07) xs.push(x);
    for (const x of xs) {
      api.part('12', group(
        at(S.ring(0.013, 0.0095, 0.012, 'zinc', { axis: 'x', seg: 16 }), [x, y, zF - 0.024]),
        box(0.012, 0.014, 0.003, 'zinc', { pos: [x, y + 0.016, zF - 0.002] }),
        at(S.nut(I(0.4375), I(0.19), 'zinc', { axis: 'z' }), [x, y + 0.017, zF - 0.006]),
      ), [0, 0.12, -0.12]);
    }
  }
  return { view: { dir: [0.6, 0.7, 1] } };
}
