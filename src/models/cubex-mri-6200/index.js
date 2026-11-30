// Cubex / MRI 6200 — sous-assemblages propres à la 6200, d'après les dessins de
// fabrication Machines Roger International (G:\DOCUMENTATION TECHNIQUE\10 FOREUSES
// ITH(CUBEX), 2021) : toit 10071900, plaque principale 10071400, réservoir
// hydraulique 10102600. Il n'y a pas de manuel de pièces de la 6200 : seules les
// pièces dessinées sont modélisées. L'implantation générale de la foreuse (modèle
// SolidWorks CUBEX6200 REF.SLDASM) n'a pas encore été récupérée.
//
// Unités : mètres (1 po = 0,0254 m). Repère : X vers l'avant, Y vers le haut.
import * as THREE from 'three';
import { KIT } from '../cubex-mri-5200/tank.js';
import { prechargerStl, stlGeo } from './stl.js';
import cubex5200 from '../cubex-mri-5200/index.js';
import { stool, consoleIP67 } from '../cubex-mri-5200/general.js';

const { V3, toAxis, xf, aim, box, cyl, ring, revolve, hex, shapeGeo, extY, roundPoly, pipe, weld, bag, bolt, nameplate } = KIT;

const IN = 0.0254;
const po = (v) => v * IN;
const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

/** Tube carré entre deux points (section s), arêtes adoucies. */
function bar(B, a, b, s = po(2), m = 'red') {
  const A = V3(a), Bv = V3(b);
  B.add(m, aim(box(s, A.distanceTo(Bv), s, 0.004), A.clone().add(Bv).multiplyScalar(0.5), Bv.clone().sub(A)));
}

/** Plat percé (contour x, y dans le plan de la plaque), posé par une matrice de base. */
function flat(B, w, h, t, pos, rot, holes = [], m = 'red') {
  B.add(m, xf(shapeGeo(roundPoly(rect(-w / 2, -h / 2, w / 2, h / 2), Math.min(w, h) * 0.08, 2), t, { holes }), pos, rot));
}

// ================================================================== P01

/**
 * P01 — la Cubex 6200 : géométrie du modèle SolidWorks CUBEX6200 REF (STL du client),
 * en cinq groupes. Les groupes dessinés en détail ouvrent leur page (toit, plaque, réservoir).
 */
export function P01(api) {
  // Les groupes du STL sont remontés de LEVE pour que le trou du moteur de chenille
  // (flanc du châssis, x ≈ 0,88 m) tombe sur l'axe du barbotin de la chenille 5200.
  const LEVE = 0.11;
  const mesh = (n) => {
    const m = new THREE.Mesh(stlGeo(n), KIT.M('red'));
    m.name = n;
    const g = new THREE.Group();
    g.add(m);
    g.position.y = LEVE;
    return g;
  };
  api.part('1', mesh('chassis'), [0, -0.35, 0]);
  api.part('2', mesh('plaque'), [0, 0.25, 0]);
  api.part('3', mesh('toit'), [0, 0.9, 0]);
  api.part('4', mesh('reservoir'), [-0.6, 0.3, 0]);
  api.part('5', mesh('cadre_avant'), [0.6, 0.1, 0]);

  // ---- Repris de la 5200 (absents du modèle 6200) ----
  // Chenilles F05 : barbotin (x local −1,05) sur le trou du moteur de chenille.
  const CX = 1.93, CZ = 0.655;
  const rh = api.sub('F05');
  rh.position.set(CX, 0, CZ);
  api.part('F05', rh, [0, 0, 1.0]);
  const lh = api.sub('F05');
  lh.position.set(CX, 0, -CZ);
  lh.scale.z = -1;
  api.part('F05', lh, [0, 0, -1.0]);

  // Mât F14 avec tête de rotation, devant le cadre avant incliné (même orientation que la 5200).
  const mast = api.sub('F14');
  mast.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(
    new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, -1),
  ));
  mast.position.set(3.45, 0.42 + LEVE, 0);
  api.part('F14', mast, [1.4, 0.3, 0]);

  // Moteur principal et pompes F10, sous le toit sur la plaque principale (axe selon Z comme sur la 5200).
  const motor = api.sub('F10');
  motor.rotation.y = -Math.PI / 2;
  motor.position.set(1.55, 0.753 + LEVE, 0.05);
  api.part('F10', motor, [0, 1.3, 0]);

  // Console IP67 sur son support, posée à côté de la foreuse comme sur la 5200.
  const sh = 0.85;
  const st = stool(sh); st.position.set(1.5, 0, 1.95);
  api.part('6', st, [0, 0, 0.9]);
  const co = consoleIP67(sh); co.position.set(1.5, sh, 1.95);
  api.part('7', co, [0, 0.45, 0.9]);

  return { view: { dir: [1, 0.55, 1.15], section: { axis: 'z', pos: 0.29 } } };
}

// ================================================================== P02 — toit 10071900

// Cadre 10071901 : tube carré 2 × 2 × 1/4 po, 87 × 43 po hors-tout, dessus à 27 po.
const RX = po(43.5), RZ = po(21.5), S = po(2), TOP = po(27), YC = TOP - S / 2;
const XCROSS = po(-4.9); // traverse médiane
const PT = po(0.125); // tôles du toit
const SEAM = po(-4.1); // joint des deux tôles (support de boom)

export function P02(api) {
  const P = (ref, g, e) => api.part(ref, g, e);

  // 1 — Cadre de toit (mécano-soudé) : longerons, traverses, pattes, poteaux.
  {
    const B = bag();
    for (const z of [RZ - S / 2, -RZ + S / 2]) bar(B, [-RX, YC, z], [RX, YC, z]);
    for (const x of [-RX + S / 2, RX - S / 2, XCROSS]) bar(B, [x, YC, -RZ + S], [x, YC, RZ - S]);
    // Cordons aux jonctions des traverses.
    for (const x of [-RX + S / 2, RX - S / 2, XCROSS]) for (const s of [-1, 1]) {
      const z = s * (RZ - S);
      for (const d of [-1, 1]) B.soft('red', weld([x + d * (S / 2 + 0.002), YC - S / 2 + 0.006, z], [x + d * (S / 2 + 0.002), YC + S / 2 - 0.006, z], 0.003));
    }
    // Bout arrière : pattes inclinées à 99° (vers l'extérieur) et poteaux droits à plaque de boulonnage.
    const lean = Math.tan((9 * Math.PI) / 180) * TOP;
    for (const s of [-1, 1]) {
      const z = s * (RZ - S / 2);
      const top = [-RX + S / 2, YC - S / 2, z], foot = [-RX + S / 2 - lean, po(1.2), z];
      bar(B, top, foot);
      // Patte de fixation (plat 1) au pied, percée.
      flat(B, po(2.5), po(4), po(0.375), [foot[0] - po(0.6), po(1.0), z + s * po(1.5)], [0, 0, (9 * Math.PI) / 180], [[0, -po(0.9), po(0.4)]]);
      // Poteau droit (tube) jusqu'au plancher, plaque de boulonnage 7 et semelle.
      const xp = -RX + po(2.8);
      bar(B, [xp, YC - S / 2, z - s * po(2.2)], [xp, po(0.375), z - s * po(2.2)]);
      flat(B, po(2.2), po(8.2), po(0.375), [xp, po(7.5 + 4.1), z - s * (po(2.2) + S / 2 + po(0.19))], null, [[0, po(2.4), po(0.28)], [0, -po(2.4), po(0.28)]]);
      B.add('red', xf(extY(roundPoly(rect(-po(2), -po(1.5), po(2), po(1.5)), po(0.2), 2), po(0.375), { holes: [[-po(1.3), 0, po(0.28)], [po(1.3), 0, po(0.28)]] }), [xp, po(0.19), z - s * po(2.2)]));
    }
    // Bout avant : plats 12 et pattes 1 en saillie de 3/4 po, inclinées vers le bas.
    for (const s of [-1, 1]) {
      const z = s * (RZ - S / 2);
      flat(B, po(0.75), S, po(0.375), [RX + po(0.375), YC, z], [0, Math.PI / 2, 0]);
      const a = -(25 * Math.PI) / 180;
      flat(B, po(2), po(8), po(0.375), [RX + po(1.9), YC - po(3.6), z], [0, Math.PI / 2, 0].map((v, i) => (i === 2 ? a : v)), [[0, -po(2.6), po(0.4)]]);
    }
    // Poteau central 6 sous la traverse médiane (descend plus bas que les pattes), semelle de 2 po.
    const zc = po(-3.2);
    bar(B, [XCROSS, YC - S / 2, zc], [XCROSS, po(-4.5), zc]);
    B.add('red', xf(box(po(2), po(0.375), po(4), 0.002), [XCROSS + po(1), po(-4.5) - po(0.19), zc]));
    // Plaque 11 (10071903, 14 5/8 × 7 1/8 po) : embase du support de boom, percée.
    B.add('red', xf(extY(roundPoly([[0, -po(3.56)], [po(10), -po(3.56)], [po(14.6), 0], [po(10), po(3.56)], [0, po(3.56)]], po(0.4), 2), po(0.5),
      { holes: [[po(3), 0, po(0.8)], [po(6.5), po(1.5), po(0.3)], [po(6.5), -po(1.5), po(0.3)], [po(9), 0, po(0.3)], [po(11.5), 0, po(0.35)]] }), [XCROSS + S / 2, YC - S / 2 + po(0.25), -RZ + S + po(4)]));
    P('1', B.group(), [0, -0.25, 0]);
  }

  // 2, 3 — Tôles du toit (10071904, 10071905) : bords tombés à 45°, 44 1/8 po de large.
  const X0 = po(-46.78), X1 = po(46.78), Z0 = po(22.06), YP = TOP + PT / 2;
  const plate = (xa, xb, holes, outerX) => {
    const B = bag();
    B.add('red', xf(extY(rect(xa, -Z0, xb, Z0), PT, { holes }), [0, YP, 0]));
    // Rebords à 45° sur les trois côtés libres.
    const rim = (a, b) => {
      const A = V3(a), Bv = V3(b), d = Bv.clone().sub(A), L = d.length(); d.normalize();
      const out = new THREE.Vector3(-d.z, 0, d.x);
      const g = box(L, po(1.2), PT, 0.0006);
      g.applyMatrix4(new THREE.Matrix4().makeRotationX(Math.PI / 4));
      g.applyMatrix4(new THREE.Matrix4().makeBasis(d, new THREE.Vector3(0, 1, 0), out));
      B.add('red', g.translate(...A.add(Bv).multiplyScalar(0.5).add(out.multiplyScalar(po(0.42))).add(new THREE.Vector3(0, YP - po(0.42), 0)).toArray()));
    };
    rim([outerX, 0, Z0], [outerX, 0, -Z0].map((v, i) => v));
    rim([xa, 0, Z0], [xb, 0, Z0]);
    rim([xb, 0, -Z0], [xa, 0, -Z0]);
    return B;
  };
  {
    const B = plate(X0, SEAM - po(0.03), [], X0);
    P('3', B.group(), [-0.15, 0.45, 0]);
  }
  const HX = po(37), HZ = po(-14), HR = po(4.6); // trappe ronde
  {
    const B = plate(SEAM + po(0.03), X1, [[HX, HZ, HR]], X1);
    P('2', B.group(), [0.15, 0.45, 0]);
  }
  // 4 — Boulons de toit (×10) : 8 aux coins des tôles, 2 sur la trappe.
  const holes = [];
  for (const x of [-41.05, -6.1, -2.0, 41.2]) for (const z of [-18.75, 18.75]) holes.push([po(x), po(z)]);
  holes.push([HX - HR - po(0.6), HZ], [HX + HR + po(0.6), HZ]);
  holes.forEach(([x, z]) => {
    const B = bag();
    B.add('steel', bolt([x, TOP + PT + (Math.abs(z - HZ) < 0.01 ? po(0.25) : 0), z], [0, 1, 0], po(0.5)));
    P('4', B.group(), [0, 0.55, 0]);
  });
  // 5 — Plaque de trappe (24022004) : disque boulonné à oreilles.
  {
    const B = bag();
    B.add('red', xf(revolve([[0, 0], [HR + po(0.9), 0], [HR + po(0.9), po(0.25)], [0, po(0.25)]], 36), [HX, TOP + PT, HZ]));
    B.add('red', xf(box(po(4), po(0.6), po(1), 0.002), [HX, TOP + PT + po(0.55), HZ]));
    P('5', B.group(), [0, 0.7, 0]);
  }
  // 6 — Support de boom (10062119) : profilé de 1 1/16 po sur le joint des tôles.
  const BZ = [po(-17.9), po(17.4)];
  {
    const B = bag();
    const y = TOP + PT;
    B.add('red', xf(box(po(1.0625), po(1.5), BZ[1] - BZ[0], 0.002), [SEAM, y + po(0.75), (BZ[0] + BZ[1]) / 2]));
    for (const z of BZ) B.add('red', xf(box(po(3), po(0.375), po(2.5), 0.002), [SEAM, y + po(0.19), z]));
    P('6', B.group(), [0, 0.8, 0]);
  }
  // 7, 8, 9 — Rondelles frein, écrous et boulons 1/2-13 × 3 1/2 du support de boom.
  BZ.forEach((z) => {
    const y = TOP + PT + po(0.375);
    const W = bag(), N = bag(), Bo = bag();
    W.add('steel', xf(ring(po(0.45), po(0.27), po(0.12), 14), [SEAM + po(1.1), y + po(0.06), z]));
    N.add('steel', xf(hex(po(0.75), po(0.44)), [SEAM + po(1.1), y + po(0.34), z]));
    Bo.add('steel', bolt([SEAM + po(1.1), TOP - S, z], [0, -1, 0], po(0.5), { washer: false }));
    Bo.add('steel', xf(cyl(po(0.25), po(3.5), { seg: 10 }), [SEAM + po(1.1), TOP - S + po(1.75), z]));
    P('7', W.group(), [0.15, 0.9, 0]);
    P('8', N.group(), [0.15, 1.0, 0]);
    P('9', Bo.group(), [0.15, -0.35, 0]);
  });
  return { view: { dir: [0.9, 0.7, 1.1] } };
}

// ================================================================== P03 — plaque principale 10071400

// Plaque 10071401 : 72 3/8 × 66 po, 7/8 po d'épaisseur (1166 lb), coins arrondis.
// Coordonnées relevées au dessin (échelle 1:10) : X le long des 72 3/8 po, Z le long des 66 po.
const PX = (px) => po((px - 205) / 10.98 - 36.19);
const PZ = (py) => po((py - 98) / 10.98 - 33);
const PL = po(0.875);

export function P03(api) {
  const P = (ref, g, e) => api.part(ref, g, e);
  const W = po(72.375) / 2, D = po(33);
  // Découpes (x0, y0, x1, y1 en pixels du dessin).
  const cuts = [[650, 357, 862, 565], [363, 285, 417, 493], [243, 335, 288, 417], [591, 257, 625, 290], [795, 590, 829, 623], [934, 560, 968, 648]];
  const bolts = [[215, 273], [215, 383], [215, 461], [215, 537], [215, 647], [428, 273], [428, 383], [428, 461], [428, 537], [428, 647],
    [637, 273], [637, 383], [637, 537], [637, 647], [989, 273], [989, 383], [989, 461], [989, 537], [989, 647]];
  // Bossages (barres rondes soudées) par repère : [rayon po, hauteur po, positions].
  const boss = {
    2: [0.9, 1.25, [[717, 218], [698, 258], [820, 270], [801, 309], [781, 640], [796, 683], [673, 683], [688, 723]]],
    3: [0.65, 1.0, [[628, 703], [609, 729], [640, 738]]],
    4: [1.0, 1.25, [[606, 433], [606, 488]]],
    6: [2.0, 3.375, [[325, 307], [461, 307], [325, 440], [461, 440]]],
    7: [0.7, 0.75, [[533, 355], [576, 343], [533, 387], [576, 399], [747, 740], [773, 771]]],
    8: [0.8, 1.0, [[283, 117], [283, 155], [562, 117], [562, 155], [858, 117], [858, 155]]],
  };
  // 1 — Plaque.
  {
    const B = bag();
    const polys = cuts.map(([a, b, c, d]) => roundPoly(rect(PX(a), PZ(b), PX(c), PZ(d)), po(0.6), 2).reverse());
    const holes = [...bolts.map(([x, y]) => [PX(x), PZ(y), po(0.45)]),
      ...Object.values(boss).flatMap(([r, , pts]) => pts.map(([x, y]) => [PX(x), PZ(y), po(r + 0.06)]))];
    B.add('red', xf(extY(roundPoly(rect(-W, -D, W, D), po(2.5), 4), PL, { polys, holes }), [0, -PL / 2, 0]));
    P('1', B.group(), [0, -0.25, 0]);
  }
  // 2, 3, 4, 6, 7, 8 — Barres rondes soudées dans la plaque (percées), cordon en surface.
  for (const [ref, [r, h, pts]] of Object.entries(boss)) {
    pts.forEach(([x, y]) => {
      const B = bag(), X = PX(x), Z = PZ(y), R = po(r);
      B.add('steel', xf(revolve([[0, -PL], [R, -PL], [R, h * IN - po(0.06)], [R - po(0.06), h * IN], [0, h * IN]], 28), [X, 0, Z]));
      B.add('black', xf(cyl(R * 0.42, po(0.02), { seg: 20 }), [X, h * IN + po(0.005), Z]));
      B.soft('red', xf(ring(R + po(0.22), R, po(0.22), 28), [X, po(0.06), Z]));
      P(String(ref), B.group(), [0, 0.25 + h * IN, 0]);
    });
  }
  // 5 — Plaque (patte) près du bord, en bas à gauche du dessin : 8 1/4 × 2 po, debout, Ø 1/4 po.
  {
    const B = bag();
    flat(B, po(8.3), po(2), po(0.375), [PX(267), po(1), PZ(786)], null, [[-po(3), 0, po(0.125)], [po(3), 0, po(0.125)]]);
    P('5', B.group(), [0, 0.2, 0.2]);
  }
  return { view: { dir: [0.5, 1.2, 0.8] } };
}

// ================================================================== P04 — réservoir hydraulique 10102600

// Boîte 10102610 : face arrière droite (x = 0), face avant inclinée ; 39 po de large,
// 22 po de profond en haut, 33 1/4 po en bas ; corps de 30 5/8 po sur pattes de 2 3/4 po.
const TW = po(19.5), TD = po(22), BD = po(33.25), TY0 = po(2.75), TY1 = po(33.4);

export function P04(api) {
  const P = (ref, g, e) => api.part(ref, g, e);
  const slopeX = (y) => BD + ((y - TY0) / (TY1 - TY0)) * (TD - BD); // face avant inclinée
  // 3 — Réservoir (boîte soudée, poignées, pattes, cornières, bagues, trappe de visite).
  {
    const B = bag();
    const prof = [[0, TY0], [BD, TY0], [TD, TY1], [0, TY1]]; // contour (x, y)
    B.add('red', xf(shapeGeo(prof, 2 * TW), [0, 0, 0]));
    // Cornières 14 sous la boîte et pattes.
    for (const z of [-TW + po(1), TW - po(1)]) B.add('red', xf(box(BD - po(2), po(2), po(0.25), 0.002), [BD / 2, TY0 - po(1), z]));
    for (const [x, z] of [[po(2), -TW + po(2)], [po(2), TW - po(2)], [BD - po(3), -TW + po(2)], [BD - po(3), TW - po(2)]]) {
      B.add('red', xf(box(po(2), TY0 - po(0.375), po(2), 0.002), [x, (TY0 - po(0.375)) / 2 + po(0.375), z]));
      B.add('red', xf(box(po(3.5), po(0.375), po(3.5), 0.002), [x, po(0.19), z]));
    }
    // Supports tube 2 (pattes de levage percées) aux coins bas.
    for (const z of [-TW - po(1.5), TW + po(1.5)]) {
      B.add('red', xf(box(po(3), po(3), po(3), 0.003), [po(5.5), TY0 + po(2.5), z]));
      B.add('steel', xf(toAxis(ring(po(1.1), po(0.75), po(3.1), 20), 'z'), [po(5.5), TY0 + po(2.5), z]));
    }
    // Poignées 10 (barres pliées) sur la face arrière, en haut et en bas.
    for (const y of [TY1 - po(4.5), TY0 + po(3)]) {
      B.add('red', pipe([[0, y, po(-15)], [po(-2.5), y, po(-15)], [po(-2.5), y, po(4.5)], [0, y, po(4.5)]], po(0.4), po(0.8), 10));
    }
    // Trappe de visite 18 à raidisseurs en X, face arrière.
    const ex = -po(0.25), zc = po(14), yc = TY0 + po(9);
    B.add('red', xf(box(po(0.375), po(13.9), po(7.6), 0.003), [ex, yc, zc]));
    for (const s of [-1, 1]) {
      const g = box(po(0.375), Math.hypot(po(13), po(7)), po(0.5), 0.001);
      g.rotateX(s * Math.atan2(po(7), po(13)));
      B.add('red', g.translate(ex - po(0.3), yc, zc));
    }
    for (const [dy, dz] of [[-6, -3], [-6, 3], [6, -3], [6, 3], [0, -3], [0, 3]]) B.add('steel', bolt([ex - po(0.19), yc + po(dy), zc + po(dz)], [-1, 0, 0], po(0.375)));
    // Bagues NPT (4, 5, 6, 7) sur le flanc +Z, bride 17.
    for (const [x, y, r] of [[17.5, 8, 1.1], [24, 8, 1.3], [17.5, 12.5, 0.5], [24, 12.5, 0.5], [13, 26, 0.9]]) {
      B.add('steel', xf(toAxis(revolve([[0, 0], [po(r) * 1.35, 0], [po(r) * 1.35, po(0.6)], [0, po(0.6)]], 20), 'z'), [po(x), po(y), TW]));
      B.add('black', xf(toAxis(cyl(po(r), po(0.62), { seg: 18 }), 'z'), [po(x), po(y), TW + 0.0005]));
    }
    nameplate(B, [po(-0.2), TY1 - po(9), -po(12)], [-1, 0, 0], [0, 1, 0], po(4), po(2.5));
    P('3', B.group(), [0, 0, 0]);
  }
  // 1, 2 — Couvercles avant et arrière (dessus), boulonnés.
  const split = po(11);
  [['2', 0, split, -1], ['1', split, TD, 1]].forEach(([ref, a, b, s]) => {
    const B = bag();
    B.add('red', xf(box(b - a + (s > 0 ? po(0.5) : po(0.5)), po(0.375), 2 * TW + po(1), 0.002), [(a + b) / 2 + (s > 0 ? po(0.25) : -po(0.25)), TY1 + po(0.19), 0]));
    const n = 7;
    for (let i = 0; i < n; i++) {
      const z = -TW + po(1) + (i * (2 * TW - po(2))) / (n - 1);
      for (const x of [a + po(0.9), b - po(0.9)]) B.add('steel', bolt([x, TY1 + po(0.375), z], [0, 1, 0], po(0.375)));
    }
    P(ref, B.group(), [s * 0.25, 0.4, 0]);
  });
  // 6 — Support du dessus (26042150) : chevalet en tôle pliée, 20 1/4 po de large, 11 3/4 po de haut.
  {
    const B = bag(), zc = po(-3.7), x0 = po(0.6), x1 = po(14.4), h = po(11.7), y0 = TY1 + po(0.375);
    for (const s of [-1, 1]) B.add('red', xf(box(po(5.5), h, po(0.375), 0.002), [x0 + po(2.75), y0 + h / 2, zc + s * po(10)]));
    B.add('red', xf(box(x1 - x0, po(0.375), po(20.3), 0.002), [(x0 + x1) / 2, y0 + h, zc]));
    B.add('red', xf(box(po(5.5), po(0.375), po(20.3), 0.002), [x0 + po(2.75), y0 + po(0.19), zc]));
    for (const s of [-1, 1]) for (const dx of [1, 4.5]) B.add('steel', bolt([x0 + po(dx), y0 + po(0.375), zc + s * po(9)], [0, 1, 0], po(0.375)));
    P('6', B.group(), [0, 0.45, 0]);
  }
  // 5 — Plaque 10280401 : console triangulée sur la face avant, en haut.
  {
    const B = bag(), y = TY1 - po(5), x = slopeX(y);
    B.add('red', xf(box(po(9), po(0.375), po(6), 0.002), [x + po(4.5), y, 0]));
    B.add('red', xf(shapeGeo([[0, 0], [po(8), 0], [0, -po(5)]], po(0.375)), [x, y - po(0.19), 0]));
    flat(B, po(6), po(1.2), po(0.375), [x + po(8.6), y + po(0.6), 0], [0, Math.PI / 2, 0], [[0, 0, po(0.3)]]);
    P('5', B.group(), [0.3, 0, 0]);
  }
  // 7 — Réservoir de lubrification (10062320) sur le flanc +Z, 8 — indicateur de niveau.
  const LZ = TW + po(3.4), LX = po(7.9), LY = TY1 - po(2.5) - po(8.85);
  {
    const B = bag();
    B.add('red', xf(box(po(14.6), po(17.7), po(6.8), 0.004), [LX, LY, LZ]));
    for (const dx of [-5, 5]) B.add('red', xf(revolve([[0, 0], [po(0.9), 0], [po(0.9), po(0.8)], [0, po(0.8)]], 16), [LX + po(dx), LY + po(8.85), LZ]));
    for (const dy of [-6, 6]) B.add('steel', bolt([LX, LY + po(dy), TW + po(0.1)], [0, 0, 1], po(0.375)));
    P('7', B.group(), [0, 0, 0.3]);
  }
  {
    const B = bag(), z = LZ + po(3.4);
    B.add('steel', xf(box(po(1.2), po(9), po(0.4), 0.002), [LX + po(3), LY, z + po(0.2)]));
    B.add('glass', xf(box(po(0.6), po(7.6), po(0.25), 0.001), [LX + po(3), LY, z + po(0.45)]));
    P('8', B.group(), [0, 0, 0.45]);
  }
  // 4 — Indicateur de niveau d'huile (2517018) sur le flanc +Z, près de la face avant.
  {
    const B = bag(), x = po(17.5), y = TY1 - po(7.5);
    B.add('steel', xf(box(po(1.4), po(8), po(0.45), 0.002), [x, y, TW + po(0.22)]));
    B.add('glass', xf(box(po(0.7), po(6.4), po(0.25), 0.001), [x, y, TW + po(0.55)]));
    for (const s of [-1, 1]) B.add('steel', bolt([x, y + s * po(3.4), TW + po(0.45)], [0, 0, 1], po(0.375)));
    P('4', B.group(), [0, 0, 0.35]);
  }
  return { view: { dir: [1.0, 0.6, 1.1] } };
}

// Chargement préalable des fichiers STL (navigateur, contrôles Node, export .glb).
export const preload = prechargerStl;

// Les feuilles de la 5200 sont jointes pour les sous-assemblages repris (chenilles, mât, moteur).
export default { ...cubex5200, P01, P02, P03, P04, preload };
