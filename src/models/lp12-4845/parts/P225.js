// P225 — Admission d'air 628-3569 (manuel 2011076, pages 200 et 201 ; feuilles P225, P226) : repère 30 de P028.
// Repère : REPÈRE DU PORTEUR (dim.js), posé à l'identité par P028 à la place de son bloc « 30 ».
// Filtre à air Donaldson (1) couché selon x sur la tablette du garde-boue gauche (AR.aile.haut = 1,49 m), contre le
// capot, sortie vers l'avant ; tube d'entrée vertical près de la sortie coiffé du préfiltre Turbo II (2) qui dépasse
// du capot (photos ph26, ph28, ph33) ; colliers de fixation (7) à pattes boulonnées sur la tablette (vis 9, écrous 10,
// rondelles 11) ; sortie : manchon à bosse 4 po (4, « non montré » au dessin) et colliers à tourillon (6) → tube soudé
// (3) en S tenu par la patte (12) et la bride en U 2,5 po (13) → coude caoutchouc (16, colliers 5) sur l'entrée du
// compresseur du turbo (P031, MOT.compIn) ; indicateur de colmatage (8) sur la sortie par les raccords 14 et 15.
// Éléments primaire (18) et de sécurité (17) et écrou à oreilles (19), « non montrés » : dans le corps, visibles en
// vue éclatée. Cotes : corps Ø 10,5 po × 19 po (Donaldson, ordre de grandeur pour un C4.4), sortie 4 po (manchon de la
// liste), préfiltre Ø 9 po ; vis 3/8 × 1-1/4 (liste) ; places relevées sur les photos (corps de x = −2,30 à −1,82,
// axe à y = 1,65 m) — un peu plus bas, plus en arrière et plus près du capot que le bloc 30 de P028 (y = 1,73,
// z = −0,84), d'après les photos ; cheminement du tube 3 estimé. Encombrement ≈ 0,75 × 0,64 × 0,62 m.
import * as THREE from 'three';
import { AR } from './P028.js';
import { MOT } from './P031.js';
import { decal } from '../outils.js';
import { tBoltClamp, wormClamp } from '../../du311-std/parts/_engine.js';

const IN = 0.0254;
const I = (v) => v * IN;
const V = (p) => new THREE.Vector3(...p);
function oriente(obj, pos, dir) {
  const g = new THREE.Group();
  g.add(obj);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), V(dir).normalize());
  g.position.set(...pos);
  return g;
}

export const AIR = { x0: -2.3, x1: -1.86, y: 1.65, z: -0.78, r: 0.133, xe: -1.95, ye: 1.86 };

export default function P225(api) {
  const { S } = api;
  const { at, group, box, cyl, lathe, merged, tube, extrude } = S;
  const { x0, x1, y, z, r, xe, ye } = AIR;
  const ys = AR.aile.haut; // dessus de la tablette
  const L = x1 - x0;
  const xo = x1 + 0.1; // bout de la sortie

  // 1 — filtre à air Donaldson (1005667) : corps noir creux, tête de sortie bombée, tube d'entrée, couvercle de
  // service à trois agrafes, valve d'évacuation des poussières (Vacuator), plaque signalétique.
  {
    const g = group(
      S.shell(r, r - 0.004, L, 'plastic', { axis: 'x', seg: 48, pos: [x0 + L / 2, y, z] }),
      lathe([[r - 0.004, 0], [r, 0], [r - 0.012, 0.05], [0.075, 0.075], [0.052, 0.08], [0.052, 0.1], [0.047, 0.1], [0.047, 0.08], [0.071, 0.07], [r - 0.016, 0.046], [r - 0.004, 0]],
        'plastic', { axis: 'x', seg: 48, pos: [x1, y, z] }),
      lathe([[0.0, -0.06], [0.1, -0.06], [r + 0.006, -0.035], [r + 0.006, 0.02], [r - 0.004, 0.02], [r - 0.004, -0.025], [0, -0.04]], 'plastic', { axis: 'x', seg: 48, pos: [x0, y, z] }),
      at(cyl(0.062, ye - y - r + 0.03, 'plastic', { seg: 32 }), [xe, (y + r - 0.03 + ye) / 2, z]),
      at(S.ring(0.066, 0.058, 0.02, 'plastic', { seg: 32 }), [xe, y + r + 0.005, z]),
    );
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + Math.PI / 6;
      const ag = group(box(0.05, 0.012, 0.022, 'steel', { r: 0.003, pos: [0, r + 0.008, 0] }));
      ag.rotation.x = a;
      ag.position.set(x0 + 0.01, y, z);
      g.add(ag);
    }
    g.add(oriente(lathe([[0, 0], [0.022, 0], [0.024, 0.02], [0.015, 0.07], [0.004, 0.08], [0, 0.08]], 'rubber', { seg: 20 }), [x0 - 0.02, y - r + 0.01, z], [0, -1, 0.3]));
    g.add(at(S.nameplate(0.12, 0.07, { material: 'zinc', ink: 'black' }), [x1 - 0.12, y + 0.03, z - r - 0.002], [0, Math.PI, 0]));
    api.part('1', g, [0, 0, -0.25]);
  }

  // 18 — élément primaire (1005668), 17 — élément de sécurité (1004835), 19 — écrou à oreilles (1008110) :
  // dans le corps (non montrés au dessin), sortis vers l'arrière en vue éclatée.
  const plis = (ro, ri, len, n) => {
    const pts = [];
    for (let i = 0; i < 2 * n; i++) { const a = (i / (2 * n)) * Math.PI * 2; const rr = i % 2 ? ri + (ro - ri) * 0.55 : ro; pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
    const sh = extrude(pts, len, 'cream', { holes: [[0, 0, ri]] });
    sh.rotation.y = Math.PI / 2;
    return sh;
  };
  {
    const len = L - 0.05, xc = x0 + 0.02 + len / 2;
    const g = group(at(plis(r - 0.012, 0.075, len - 0.03, 56), [xc, y, z]));
    for (const s of [-1, 1]) g.add(at(S.ring(r - 0.008, 0.07, 0.016, 'orange', { axis: 'x', seg: 40 }), [xc + s * (len / 2 - 0.008), y, z]));
    api.part('18', g, [-0.6, 0, 0]);
  }
  {
    const len = L - 0.08, xc = x0 + 0.06 + len / 2;
    const g = group(at(plis(0.068, 0.052, len - 0.02, 32), [xc, y, z]));
    for (const s of [-1, 1]) g.add(at(S.ring(0.07, 0.03, 0.01, 'orange', { axis: 'x', seg: 32 }), [xc + s * (len / 2 - 0.005), y, z]));
    api.part('17', g, [-0.95, 0, 0]);
  }
  api.part('19', group(
    at(cyl(0.012, 0.02, 'zinc', { axis: 'x', seg: 16 }), [x0 + 0.01, y, z]),
    box(0.012, 0.05, 0.01, 'zinc', { r: 0.003, pos: [x0 + 0.004, y, z] }),
  ), [-1.15, 0, 0]);

  // 2 — préfiltre Turbo II (1008040) : collier sur le tube d'entrée, bol noir à « turbo II », grille perforée, chapeau.
  {
    const g = group(
      lathe([[0.058, 0], [0.068, 0], [0.068, 0.04], [0.11, 0.06], [0.115, 0.075], [0.115, 0.15], [0.105, 0.16], [0.058, 0.16]], 'plastic', { seg: 40 }),
      at(S.shell(0.1, 0.095, 0.075, 'darkSteel', { seg: 40 }), [0, 0.2, 0]),
      lathe([[0, 0.235], [0.125, 0.235], [0.128, 0.245], [0.11, 0.262], [0.03, 0.27], [0.03, 0.285], [0, 0.285]], 'plastic', { seg: 40 }),
      at(tBoltClamp(S, 0.14, { w: 0.02 }), [0, 0.02, 0]),
    );
    // Perforations suggérées : rangées de petits disques sombres sur la grille.
    const trous = [];
    for (let j = 0; j < 4; j++) for (let i = 0; i < 36; i++) {
      const a = ((i + (j % 2) * 0.5) / 36) * Math.PI * 2;
      trous.push(at(cyl(0.004, 0.002, 'black', { axis: 'z', seg: 6 }), [Math.sin(a) * 0.1005, 0.172 + j * 0.016, Math.cos(a) * 0.1005], [0, a, 0]));
    }
    g.add(merged(trous, 'black'));
    g.add(at(decal(api, 'turbo', 0.16), [0, 0.115, -0.1155], [0, Math.PI, 0]));
    g.position.set(xe, ye - 0.04, z);
    api.part('2', g, [0, 0.4, 0]);
  }

  // 7 — colliers de fixation (×2) : bande autour du corps, deux pattes descendant sur la tablette.
  const pieds = [];
  for (const xb of [x0 + 0.1, x1 - 0.12]) {
    const g = group(at(S.ring(r + 0.004, r, 0.032, 'black', { axis: 'x', seg: 48 }), [xb, y, z]));
    const h = y - ys;
    for (const s of [-1, 1]) {
      const zp = z + s * 0.085;
      g.add(box(0.032, h - 0.03, 0.004, 'black', { pos: [xb, ys + (h - 0.03) / 2 + 0.006, zp] }));
      g.add(box(0.032, 0.006, 0.05, 'black', { pos: [xb, ys + 0.003, zp + s * 0.023] }));
      pieds.push([xb, zp + s * 0.03]);
    }
    api.part('7', g, [0, 0.12, -0.2]);
  }
  // 9 — vis 3/8 × 1-1/4 (×4), 11 — rondelles (×8), 10 — écrous (×4) sous la tablette (tôle 1/4 po).
  const tt = I(0.25);
  for (const [xb, zb] of pieds) {
    const yt = ys + 0.006;
    api.part('11', at(S.washer(I(0.4), I(0.2), I(0.065), 'zinc'), [xb, yt + I(0.0325), zb]), [0, 0.15, 0]);
    api.part('9', S.bolt(I(0.375), I(1.25), 'zinc', { pos: [xb, yt + I(0.065), zb] }), [0, 0.25, 0]);
    api.part('11', at(S.washer(I(0.4), I(0.2), I(0.065), 'zinc'), [xb, ys - tt - I(0.0325), zb]), [0, -0.15, 0]);
    api.part('10', S.nut(I(0.5625), I(0.33), 'zinc', { pos: [xb, ys - tt - I(0.065) - I(0.165), zb] }), [0, -0.22, 0]);
  }

  // 8 — indicateur de colmatage (1003197) sur la sortie ; 15 — adaptateur 2087-2-2 ; 14 — coude 2089-2-2.
  const xi = x1 + 0.09, yi = y + 0.052;
  api.part('15', group(S.nut(0.014, 0.008, 'brass', { pos: [xi, yi + 0.004, z] }), at(cyl(0.005, 0.012, 'brass', { seg: 10 }), [xi, yi + 0.012, z])), [0, 0.15, 0]);
  api.part('14', group(
    at(box(0.014, 0.014, 0.014, 'brass', { r: 0.002 }), [xi, yi + 0.025, z]),
    at(cyl(0.005, 0.016, 'brass', { axis: 'z', seg: 10 }), [xi, yi + 0.025, z + 0.014]),
  ), [0, 0.22, 0.05]);
  api.part('8', group(
    at(cyl(0.017, 0.012, 'plastic', { axis: 'z', seg: 20 }), [xi, yi + 0.025, z + 0.028]),
    at(cyl(0.015, 0.05, 'glass', { axis: 'z', seg: 20 }), [xi, yi + 0.025, z + 0.059]),
    at(cyl(0.008, 0.035, 'green', { axis: 'z', seg: 12 }), [xi, yi + 0.025, z + 0.055]),
    at(cyl(0.017, 0.012, 'plastic', { axis: 'z', seg: 20 }), [xi, yi + 0.025, z + 0.09]),
  ), [0, 0.3, 0.12]);

  // 4 — manchon à bosse 4 po (1003741) sur la sortie ; 6 — colliers à tourillon (×2).
  const rs = 0.052; // rayon extérieur de la sortie (4 po)
  const xh0 = x1 + 0.075, xh1 = xh0 + 0.11;
  api.part('4', lathe([[rs, 0], [rs + 0.006, 0], [rs + 0.006, 0.035], [rs + 0.02, 0.05], [rs + 0.022, 0.055], [rs + 0.02, 0.06], [rs + 0.006, 0.075], [rs + 0.006, 0.11], [rs, 0.11]],
    'rubber', { axis: 'x', seg: 40, pos: [xh0, y, z] }), [0.15, 0, 0]);
  api.part('6', oriente(tBoltClamp(S, 2 * (rs + 0.006)), [xh0 + 0.017, y, z], [1, 0, 0]), [0.12, 0.08, 0]);
  api.part('6', oriente(tBoltClamp(S, 2 * (rs + 0.006)), [xh1 - 0.017, y, z], [1, 0, 0]), [0.22, 0.08, 0]);

  // 3 — tube soudé (628-3570) : de la bosse, en S vers l'intérieur et l'avant, jusqu'au coude caoutchouc.
  const C = MOT.compIn; // entrée du compresseur, vers +x
  const xE = C[0] + 0.12; // bout du tube 3
  const pts3 = [[xh1 - 0.075, y, z], [xh1 + 0.05, y, z], [xE + 0.06, y - 0.01, z + 0.1], [xE + 0.08, C[1] - 0.005, -0.5], [xE + 0.06, C[1], C[2] - 0.11], [xE + 0.02, C[1], C[2] - 0.065]];
  api.part('3', group(tube(pts3, rs, 'black', { seg: 64, radial: 24, ends: 'none' }),
    S.weld([[xh1 + 0.01, y + rs, z], [xh1 + 0.01, y - rs, z]], 0.004, 'black')), [0.2, 0.12, 0]);
  // 16 — coude caoutchouc (1010865) du tube 3 à l'entrée du compresseur ; 5 — colliers (×2).
  const pts16 = [[xE + 0.02, C[1], C[2] - 0.065], [xE - 0.005, C[1], C[2] - 0.035], [xE - 0.04, C[1], C[2] - 0.006], [C[0] - 0.01, C[1], C[2]]];
  api.part('16', tube(pts16, rs + 0.006, 'rubber', { seg: 24, radial: 24, ends: 'none' }), [0.15, 0.2, 0.1]);
  {
    const c0 = new THREE.CatmullRomCurve3(pts16.map(V), false, 'centripetal');
    for (const s of [0.12, 0.92]) api.part('5', oriente(wormClamp(S, 2 * (rs + 0.007), { w: 0.014 }), c0.getPointAt(s).toArray(), c0.getTangentAt(s).toArray()), [0.15, 0.28, 0.1]);
  }

  // 12 — patte de suspension (1005918) : feuillard perforé du tube 3 au flanc du capot ; 13 — bride en U 2,5 po
  // (1002641) autour du tube, sur la patte.
  const c3 = new THREE.CatmullRomCurve3(pts3.map(V), false, 'centripetal');
  const pu = c3.getPointAt(0.55), tu = c3.getTangentAt(0.55);
  const zc = -0.53; // flanc du capot (coupe B-B de P047 : ±0,54 m au niveau des tablettes)
  const lp = Math.abs(zc - (pu.z + rs + 0.008));
  const patte = extrude([[0, -0.018], [lp, -0.018], [lp, 0.018], [0, 0.018]], 0.004, 'zinc',
    { holes: [0.03, 0.06, 0.09].filter((h) => h < lp - 0.01).map((h) => [h, 0, 0.0055]) });
  api.part('12', group(at(patte, [pu.x, pu.y + rs + 0.03, pu.z], [0, -Math.PI / 2, 0]),
    box(0.04, 0.05, 0.004, 'zinc', { pos: [pu.x, pu.y + rs + 0.03, zc] })), [0, 0.2, 0.1]);
  {
    const R = rs + 0.005, pts = [];
    for (let k = 0; k <= 14; k++) { const a = Math.PI + (k / 14) * Math.PI; pts.push([Math.cos(a) * R, Math.sin(a) * R, 0]); }
    const u = group(tube(pts, 0.004, 'zinc', { seg: 20, radial: 8 }));
    for (const s of [-1, 1]) {
      u.add(at(cyl(0.004, 0.08, 'zinc', { seg: 8 }), [s * R, 0.025, 0]));
      u.add(S.nut(0.011, 0.007, 'zinc', { pos: [s * R, R + 0.02, 0] }));
    }
    // Plan de la bride perpendiculaire au tube (axe local z → tangente du tube).
    const q = group(u);
    q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(tu.x, 0, tu.z).normalize());
    q.position.copy(pu);
    api.part('13', q, [0, -0.15, 0]);
  }

  return { view: { dir: [0.4, 0.6, -1.0] } };
}
