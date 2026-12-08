// P123 — Moteur de roue hydraulique 1012934 « Hydraulic Wheel Motor » (manuel 2011076, pages 98 et 99) :
// moteurs de l'essieu oscillant arrière (P181, ligne 13).
// Composant. Repère du moteur (voir P127) : origine sur l'axe du moteur, à la face de montage de la bride
// (face intérieure) ; axe = z, +z vers la roue ; y vers le haut. Le parent pose le moteur droit avec +z vers
// la droite (z du porteur) et le moteur gauche tourné d'un demi-tour autour de y.
// Moteur à pistons radiaux Poclain MS (vue isométrique de la page 98) : moyeu à dix goujons, support de
// roulement à bride, came, couvercle de distribution à orifices et frein à l'arrière.
// Cotes hors tout : Ø 0,41 m (bride) × 0,61 m (du carter de frein au bout des goujons).
// Face d'appui de la roue à z = 0,28 m (MOT.moyeu.z) ; voile de la roue P179 contre cette face.
// Lignes 5 à 8 (trousses, REF) : écrous de roue M22 (5) posés comme roue montée (voile de 20 mm), capteur de
// vitesse (6) et sa bride (7) sur le dessus du couvercle de distribution (page 154) ; trousse de joints (8) sans 3D.
import { MOT } from './P127.js';
import { JANTE } from './P179.js';
import { sousOu } from '../outils.js';

/** Moteur de roue complet (P123 : bloc P125 ; P133 : bloc P135). */
export function moteurRoue(api, idBloc) {
  const { S } = api;
  const { at, group, lathe } = S;
  const c = MOT.couvercle, f = MOT.frein;

  api.part('1', sousOu(api, idBloc, () => group(
    lathe([[0.15, MOT.came.z0], [MOT.came.r, MOT.came.z0], [MOT.came.r, MOT.came.z1], [0.15, MOT.came.z1], [0.15, MOT.came.z0]], 'blackCast', { axis: 'z', seg: 48 }),
    lathe([[0.05, MOT.bloc.z0], [MOT.bloc.r, MOT.bloc.z0], [MOT.bloc.r, MOT.bloc.z1], [0.05, MOT.bloc.z1], [0.05, MOT.bloc.z0]], 'steel', { axis: 'z', seg: 40 }),
  )), [0, 0.35, 0], { labelAt: [0, MOT.came.r, -0.03] });
  api.part('2', sousOu(api, 'P127', () => group(
    lathe([[0.1, 0], [MOT.bride.r, 0], [MOT.bride.r, 0.03], [0.18, 0.03], [0.17, 0.12], [0.13, 0.19], [0.1, 0.19], [0.1, 0]], 'blackCast', { axis: 'z', seg: 48 }),
    lathe([[0, 0.19], [0.11, 0.19], [0.11, 0.25], [MOT.moyeu.r, 0.25], [MOT.moyeu.r, MOT.moyeu.z], [0, MOT.moyeu.z]], 'blackCast', { axis: 'z', seg: 48 }),
  )), [0, 0, 0.3]);
  api.part('3', sousOu(api, 'P129', () => lathe([[0, f.z0], [f.r, f.z0], [f.r, f.z1], [0, f.z1]], 'blackCast', { axis: 'z', seg: 48 })), [0, 0, -0.45]);
  api.part('4', sousOu(api, 'P131', () => lathe([[0, c.z0], [c.r, c.z0], [c.r, c.z1 - 0.025], [c.rf, c.z1 - 0.025], [c.rf, c.z1], [0, c.z1]], 'blackCast', { axis: 'z', seg: 48 })), [0, 0, -0.25]);

  // 5 — trousse d'écrous de roue : dix écrous M22 × 1,5 à embase.
  {
    const ec = [];
    const z = MOT.moyeu.z + JANTE.ep;
    for (let i = 0; i < JANTE.n; i++) {
      const a = Math.PI / 2 + (i / JANTE.n) * Math.PI * 2;
      const x = Math.cos(a) * JANTE.pcd / 2, y = Math.sin(a) * JANTE.pcd / 2;
      ec.push(at(S.nut(0.032, 0.02, 'zinc', { axis: 'z' }), [x, y, z + 0.006 + 0.01]));
      ec.push(at(S.cyl(0.021, 0.006, 'zinc', { axis: 'z', seg: 20 }), [x, y, z + 0.003]));
    }
    api.part('5', S.merged(ec, 'zinc'), [0, 0, 0.55], { labelAt: [0, JANTE.pcd / 2, z + 0.02] });
  }
  // 6 — capteur de vitesse : corps fileté M18, contre-écrou, connecteur coudé et départ de câble (vers l'arrière).
  const yb = c.r + 0.019, zs = c.z0 + 0.03;
  {
    const g = group();
    g.add(lathe([[0, 0], [0.009, 0], [0.009, 0.026], [0.011, 0.028], [0.011, 0.036], [0, 0.036]], 'zinc', { seg: 20 }));
    g.add(at(S.nut(0.027, 0.007, 'zinc'), [0, 0.0225, 0]));
    g.add(at(S.cyl(0.011, 0.01, 'black', { seg: 16 }), [0, 0.041, 0]));
    g.add(S.cable([[0, 0.046, 0], [0, 0.05, -0.012], [0, 0.05, -0.07]], 0.004));
    api.part('6', at(g, [0, yb - 0.025, zs]), [0, 0.25, 0]);
  }
  // 7 — bride de fixation du capteur (plaquette et deux vis).
  {
    const g = group();
    g.add(S.extrude([[-0.03, -0.012], [0.03, -0.012], [0.03, 0.012], [-0.03, 0.012]], 0.004, 'zinc', { holes: [[0, 0, 0.0095], [-0.022, 0, 0.003], [0.022, 0, 0.003]] }));
    for (const x of [-0.022, 0.022]) g.add(at(S.bolt(0.006, 0.015, 'zinc', { axis: 'z' }), [x, 0, 0.002]));
    api.part('7', at(g, [0, yb + 0.002, zs], [-Math.PI / 2, 0, 0]), [0, 0.18, 0]);
  }
}

export default function P123(api) {
  moteurRoue(api, 'P125');
  return { view: { dir: [1, 0.55, 0.9] } };
}
