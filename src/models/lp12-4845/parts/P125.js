// P125 — Bloc-cylindres 1012934-A « Block Cylinder » du moteur de roue 1012934 (manuel 2011076, pages 100 et 101).
// Repère du moteur (voir P127) : origine sur l'axe à la face de montage de la bride, axe = z, +z vers la roue.
// Bloc-cylindres (3005) tournant, cannelé sur l'arbre-moyeu, à dix cylindres radiaux ; dix pistons à galet
// (3010) qui roulent sur la came multilobe (3505), anneau extérieur du carter serré entre le support de roulement
// et le couvercle de distribution, avec ses deux joints toriques (dessin : 3505 et ses joints).
// Cotes hors tout : Ø 0,272 m × 0,065 m (came).
// Coté : nombre de pistons (liste, 10). Estimé (coupe de la page 154 : partie arrière Ø 272 mm ; moteur Poclain
// MS de cette taille) : came à 8 lobes, rayon de roulement 98 à 114 mm ; bloc Ø 184 × 55 mm ; pistons Ø 30 mm,
// galets Ø 24 × 30 mm.
import { MOT } from './P127.js';

/**
 * Bloc-cylindres d'un moteur de roue (commun à P125 et P135) : ajoute les pièces 3005, 3010 (×10) et 3505.
 * mse : variante MSE du 1012933 (bloc à bossages de cylindres plus marqués, d'après la liste « Block Cylinder MSE »).
 */
export function blocCylindres(api, { mse = false } = {}) {
  const { S } = api;
  const { at, group, lathe } = S;
  const { came, bloc } = MOT;
  const zc = (bloc.z0 + bloc.z1) / 2;
  const NP = 10, NL = 8;
  const rCame = (a) => 0.106 + 0.008 * Math.cos(NL * a);
  const rg = 0.012; // rayon des galets

  // 3505 — came : anneau à profil intérieur multilobe, trous des vis du couvercle, joints toriques des deux faces.
  {
    const g = group();
    const ext = [], int = [];
    for (let i = 0; i < 96; i++) { const a = (i / 96) * Math.PI * 2; ext.push([Math.cos(a) * came.r, Math.sin(a) * came.r]); }
    for (let i = 0; i < 160; i++) { const a = -(i / 160) * Math.PI * 2; const r = rCame(a); int.push([Math.cos(a) * r, Math.sin(a) * r]); }
    const holes = [int];
    for (let i = 0; i < MOT.couvercle.nv; i++) {
      const a = ((i + 0.5) / MOT.couvercle.nv) * Math.PI * 2;
      holes.push([Math.cos(a) * MOT.couvercle.rv, Math.sin(a) * MOT.couvercle.rv, 0.0058]);
    }
    g.add(at(S.extrude(ext, came.z1 - came.z0, 'blackCast', { holes }), [0, 0, (came.z0 + came.z1) / 2]));
    for (const z of [came.z0, came.z1]) g.add(at(S.torus(0.131, 0.0018, 'rubber', { axis: 'z' }), [0, 0, z]));
    api.part('3505', g, [0, 0.42, 0], { labelAt: [0, came.r, (came.z0 + came.z1) / 2] });
  }

  // 3005 — bloc-cylindres : moyeu cannelé, dix bossages de cylindres alésés, faces de distribution.
  {
    const g = group();
    g.add(lathe([[bloc.rc, bloc.z0], [0.068, bloc.z0], [0.07, bloc.z0 + 0.004], [0.07, bloc.z1 - 0.004], [0.068, bloc.z1], [bloc.rc, bloc.z1], [bloc.rc, bloc.z0]], 'steel', { axis: 'z', seg: 60 }));
    g.add(at(S.gear(bloc.rc - 0.004, bloc.rc + 0.001, 26, bloc.z1 - bloc.z0, 'steel', { axis: 'z' }), [0, 0, zc]));
    // Bossages des cylindres : fourreaux radiaux percés (alésage Ø 42) entre le moyeu et la came.
    const fr = [];
    for (let i = 0; i < NP; i++) {
      const a = (i / NP) * Math.PI * 2;
      const f = S.shell(mse ? 0.022 : 0.0205, 0.0155, 0.03, 'steel', { axis: 'y', seg: 20 });
      f.position.set(Math.cos(a) * 0.08, Math.sin(a) * 0.08, zc);
      f.rotation.z = a - Math.PI / 2;
      fr.push(f);
      // Voile entre deux fourreaux.
      const b = (i + 0.5) / NP * Math.PI * 2;
      const v = S.box(0.016, 0.014, bloc.z1 - bloc.z0 - 0.012, 'steel');
      v.position.set(Math.cos(b) * 0.076, Math.sin(b) * 0.076, zc);
      v.rotation.z = b - Math.PI / 2;
      fr.push(v);
    }
    g.add(S.merged(fr, 'steel'));
    // Lumières d'alimentation des cylindres sur la face côté distribution (-z).
    const lum = [];
    for (let i = 0; i < NP; i++) {
      const a = (i / NP) * Math.PI * 2;
      lum.push(at(S.cyl(0.006, 0.003, 'darkSteel', { axis: 'z', seg: 12 }), [Math.cos(a) * 0.055, Math.sin(a) * 0.055, bloc.z0 - 0.0005]));
    }
    g.add(S.merged(lum, 'darkSteel'));
    api.part('3005', g, [0, 0, -0.32], { labelAt: [0, 0.055, bloc.z0] });
  }

  // 3010 — pistons à galet (×10) : piston creux à segment, galet roulant sur la came.
  for (let i = 0; i < NP; i++) {
    const a = (i / NP) * Math.PI * 2;
    const rgc = rCame(a) - rg; // centre du galet
    const g = group();
    // Piston le long de +y local (axe radial), du fond du cylindre au galet.
    const L = rgc - 0.06;
    g.add(lathe([[0.009, 0], [0.015, 0], [0.015, L - 0.009], [0.0125, L - 0.003], [0.009, L - 0.003], [0.009, 0]], 'chrome', { seg: 24 }));
    g.add(at(S.torus(0.015, 0.0011, 'darkSteel'), [0, L * 0.35, 0]));
    // Galet sur son axe (parallèle à l'axe du moteur).
    g.add(at(S.cyl(rg, 0.03, 'steel', { axis: 'z', seg: 24 }), [0, L, 0]));
    g.add(at(S.cyl(0.0045, 0.034, 'darkSteel', { axis: 'z', seg: 10 }), [0, L, 0]));
    g.position.set(Math.cos(a) * 0.06, Math.sin(a) * 0.06, zc);
    g.rotation.z = a - Math.PI / 2;
    api.part('3010', g, [Math.cos(a) * 0.12, Math.sin(a) * 0.12, -0.32]);
  }
}

export default function P125(api) {
  blocCylindres(api);
  return { view: { dir: [0.6, 0.5, -1] } };
}
