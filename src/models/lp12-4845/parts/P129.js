// P129 — Frein 1012933-C « Brake Assembly » du moteur de roue (manuel 2011076, pages 104 et 105), commun aux
// moteurs 1012934 (P123) et 1012933 (P133).
// Repère du moteur (voir P127) : origine sur l'axe à la face de montage de la bride, axe = z, +z vers la roue ;
// le frein est au bout arrière du moteur, derrière le couvercle de distribution (z < 0).
// Frein multidisque à manque de pression : carter (2005) vissé sur le couvercle par dix vis (2010) logées dans
// des nervures, arbre de frein (2205) cannelé dans le bloc-cylindres et dans les disques, paquet de disques
// (trousse 9210), cale (2425), piston (2305) poussé par la rondelle-ressort (2040) retenue par un circlip (2080),
// deux vis de desserrage mécanique (2950) sur la face arrière.
// Cotes hors tout : Ø 0,234 m × 0,085 m (carter), arbre de 0,15 m.
// Estimé (vues des pages 98, 104 et 108, coupe de la page 154) : carter Ø 234 mm à dix nervures, alésage du
// piston Ø 170 mm, disques Ø 167 / Ø 64 mm, arbre Ø 50 mm, vis M10.
import { MOT } from './P127.js';

export default function P129(api) {
  const { S } = api;
  const { at, group, lathe, merged } = S;
  const f = MOT.frein;
  const NV = 10, RV = 0.108;

  // 2005 — carter de frein : corps creux à dix nervures percées, flasque avant, lèvre arrière, purgeur.
  {
    const g = group();
    g.add(lathe([[0.03, f.z1], [0.112, f.z1], [f.r, f.z1 - 0.004], [f.r, f.z1 - 0.016], [0.104, f.z1 - 0.02], [0.104, f.z0 + 0.006], [0.098, f.z0],
      [0.075, f.z0], [0.075, f.z0 + 0.007], [0.085, f.z0 + 0.009], [0.085, f.z1 - 0.012], [0.03, f.z1 - 0.012], [0.03, f.z1]], 'blackCast', { axis: 'z', seg: 72 }));
    const nerv = [];
    for (let i = 0; i < NV; i++) {
      const a = ((i + 0.5) / NV) * Math.PI * 2;
      nerv.push(at(S.cyl(0.0105, f.z1 - 0.018 - f.z0 - 0.004, 'blackCast', { axis: 'z', seg: 16 }), [Math.cos(a) * RV, Math.sin(a) * RV, (f.z1 - 0.018 + f.z0 + 0.004) / 2]));
    }
    g.add(merged(nerv, 'blackCast'));
    // Orifice de desserrage hydraulique (bossage et bouchon) en haut.
    g.add(at(S.cyl(0.015, 0.02, 'blackCast', { axis: 'y' }), [0, 0.105, (f.z0 + f.z1) / 2 - 0.01]));
    g.add(at(S.nut(0.019, 0.008, 'zinc', { axis: 'y' }), [0, 0.119, (f.z0 + f.z1) / 2 - 0.01]));
    api.part('2005', g, [0, 0, -0.42]);
  }

  // 2010 — vis du carter de frein (×10), têtes sur l'arrière des nervures.
  for (let i = 0; i < NV; i++) {
    const a = ((i + 0.5) / NV) * Math.PI * 2;
    api.part('2010', at(S.bolt(0.01, 0.11, 'blackOxide', { axis: '-z', head: 'socket', washer: false }), [Math.cos(a) * RV, Math.sin(a) * RV, f.z0 + 0.004]),
      [Math.cos(a) * 0.06, Math.sin(a) * 0.06, -0.62]);
  }

  // 2205 — arbre de frein : cannelure avant (bloc-cylindres), fût, cannelure arrière (disques).
  {
    const g = group();
    g.add(lathe([[0, -0.212], [0.025, -0.212], [0.025, -0.064], [0, -0.064]], 'steel', { axis: 'z', seg: 32 }));
    g.add(at(S.gear(0.034, 0.0392, 22, 0.026, 'steel', { axis: 'z' }), [0, 0, -0.051]));
    g.add(at(S.gear(0.027, 0.0318, 20, 0.034, 'steel', { axis: 'z' }), [0, 0, -0.19]));
    api.part('2205', g, [0, 0, -0.85], { labelAt: [0, 0.025, -0.11] });
  }

  // 9210 — disques de frein : disques garnis et contre-disques alternés entre l'arbre et le carter.
  {
    const g = group();
    for (let k = 0; k < 7; k++) {
      const z = f.z1 - 0.016 - k * 0.0042;
      if (k % 2 === 0) g.add(at(S.gear(0.079, 0.0835, 36, 0.003, 'brass', { axis: 'z', hole: 0.042 }), [0, 0, z]));
      else g.add(at(S.ring(0.08, 0.033, 0.0025, 'darkSteel', { axis: 'z', seg: 48 }), [0, 0, z]));
    }
    api.part('9210', g, [0, 0, -0.7]);
  }
  const zp = f.z1 - 0.016 - 6 * 0.0042 - 0.004; // dos du paquet de disques
  // 2425 — cale de réglage.
  api.part('2425', at(S.ring(0.083, 0.05, 0.0015, 'steel', { axis: 'z', seg: 48 }), [0, 0, zp + 0.0008]), [0, 0, -0.76]);
  // 2305 — piston de frein à deux joints.
  {
    const g = group();
    g.add(lathe([[0.035, zp - 0.026], [0.0845, zp - 0.026], [0.0845, zp], [0.05, zp], [0.05, zp - 0.008], [0.035, zp - 0.008], [0.035, zp - 0.026]], 'steel', { axis: 'z', seg: 60 }));
    for (const z of [zp - 0.007, zp - 0.019]) g.add(at(S.torus(0.0845, 0.0014, 'rubber', { axis: 'z' }), [0, 0, z]));
    api.part('2305', g, [0, 0, -0.84]);
  }
  // 2040 — rondelle-ressort (Belleville) ; 2080 — circlip d'alésage qui la retient.
  api.part('2040', lathe([[0.04, zp - 0.04], [0.044, zp - 0.042], [0.083, zp - 0.029], [0.083, zp - 0.026], [0.079, zp - 0.026], [0.04, zp - 0.037], [0.04, zp - 0.04]], 'darkSteel', { axis: 'z', seg: 60 }), [0, 0, -0.95]);
  {
    const ext = [], int = [];
    for (let i = 0; i <= 40; i++) { const a = 0.15 + (i / 40) * (2 * Math.PI - 0.3); ext.push([Math.cos(a) * 0.0865, Math.sin(a) * 0.0865]); }
    for (let i = 40; i >= 0; i--) { const a = 0.15 + (i / 40) * (2 * Math.PI - 0.3); const w = 0.005 + 0.003 * Math.sin((i / 40) * Math.PI); int.push([Math.cos(a) * (0.0865 - w), Math.sin(a) * (0.0865 - w)]); }
    const cr = S.extrude([...ext, ...int], 0.0025, 'blackOxide');
    api.part('2080', at(cr, [0, 0, f.z0 + 0.0105]), [0, 0, -1.05]);
  }
  // 2950 — vis de desserrage mécanique (×2) sur la face arrière.
  for (const s of [-1, 1]) api.part('2950', at(S.bolt(0.01, 0.03, 'zinc', { axis: '-z', washer: true }), [s * 0.09, 0, f.z0]), [s * 0.08, 0, -0.5]);
  return { view: { dir: [0.7, 0.5, -1] } };
}
