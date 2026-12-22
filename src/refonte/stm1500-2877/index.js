// STM-1500, unité MRI 2877 : machine réelle refaite à neuf par Opus 5.6 d'après ses photos (RELEVE.md).
// P010 : foreuse posée comme sur les photos ; P002 : la même sur son plancher, avec sa tige, ses boyaux, sa console et son groupe.
import * as THREE from 'three';
import { base, foreusePosee, outilsPose, k } from '../_machines/stm.js';
import { attelage } from '../stm-1500/foreuse/traineau.js';
import { bx, souder, tXY, arc, vis } from '../stm-1500/foreuse/outils.js';
import { plancher } from '../_machines/plancher.js';
import { placeStm } from '../_machines/stm-place.js';
import { cableTreuil, glissieresPolies, sansBoutDeCable, mecaniqueInversee } from '../_machines/stm-mat.js';
import { repeindre, user } from '../_machines/peinture.js';
import { matieres } from './teintes.js';
import { tigeEnPlace, tolePerforee, panDuCapot, boisMouille } from './ajouts.js';
import { faisceau, cableInterrupteur } from './faisceau.js';

// Calage sur trois photos à la fois (19 repères, écart moyen de 0,6 % de la hauteur d'image ; photo-3 entière) : voir RELEVE.md.
const ZJ = 190, HAUT = [2110, 640];
export const POSE = { incl: 36, relevage: 660, avance: 40, treuil: 674, rallonge: true, jambes: { bas: [1866, 196, ZJ], haut: [...HAUT, ZJ] } };

const P010 = (api) => {
  const M = matieres(), O = outilsPose(POSE);
  const vue = foreusePosee(api, POSE, {
    sans: ['20'], peintures: M.peintures, usure: M.usure,
    retouche: (r, o) => {
      if (r === '4') {
        // Photos 2 et 4 : volant du côté −Z, donc la version à mécanique inversée de la page 8.0.
        mecaniqueInversee(sansBoutDeCable(o)); o.add(panDuCapot(POSE, M.peintures[4].black)); return o;
      }
      if (r === '1') {
        // Chapes des jambes sur la traverse arrière (photo-3) : deux flasques boulonnés par jambe.
        const g = new THREE.Group(); g.add(o);
        const c = souder([-1, 1].flatMap((s) => [-18, 18].map((d) => tXY([[1812, 140], [1905, 140], ...arc(1866, 196, 30, 10, 170, 10)], s * ZJ + d - 5, s * ZJ + d + 5, 'black', [[1866, 196, 10]]))), [-1, 1].map((s) => vis(0.75, 2.25, s > 0 ? 'z' : '-z', [1866, 196, s * (ZJ + 23)])));
        g.add(repeindre(c, M.peintures[1])); return g;
      }
      // Arrêt d'urgence à câble : sur le flanc +Z de cette machine, interrupteur à 1,31 m (photos 1 à 3).
      if (r === '19') { const g = new THREE.Group(); g.add(o); o.scale.z = -1; o.position.x += DX19 * k; return g; }
      return o;
    },
  });
  // Attelage des jambes serré sous la poutre (page 1.10).
  const at = new THREE.Group();
  attelage({ ...api, S: api.S, part: (_, o) => { at.add(o); return o; }, add: (o) => { at.add(o); return o; } }, (o) => { const g = new THREE.Group(); g.add(o); return g; }, { ze: ZJ });
  const p = new THREE.Group(); p.add(repeindre(at, M.peintures[2])); at.rotation.z = O.a; at.position.set(...O.m(O.mat(HAUT)));
  api.add(p);
  api.add(cableTreuil(POSE, { fin: [2512, 1235] }));
  api.add(glissieresPolies(POSE, { claire: M.rail, grasse: M.gras, x0: POSE.avance + 500 }));
  return vue;
};
const DX19 = -230;

const P002 = (api) => {
  const M = matieres(), F = api.sub('P010', { quality: 0.7 });
  api.part('1', F, [0, 0, 0.6]);
  const place = placeStm(api, POSE, F, { groupe: { p: [3.75, 0, -3.35], ry: Math.PI / 2 }, faisceau: null, sans: ['ROT_A', 'ROT_B', 'T_MANDRIN'], via: { T_TREUIL: [[1.0, 0.37, -0.45], [1.18, 0.33, -0.46], [1.36, 0.22, -0.41], [1.55, 0.2, -0.385], [1.76, 0.32, -0.33], [1.95, 0.52, -0.27]] }, mou: { T_TREUIL: 1.0 }, boites: [[1.5, 1.87, 0.1, 0.9, -0.24, -0.14], [-1, 1.95, 0, 0.03, -0.535, -0.43]] });
  api.part('2', place.groupe.o, [0.9, 0, -0.6]);
  api.part('3', place.console.o, [0, 0, -0.5]);
  api.part('4', boisMouille(plancher({ x0: -1.34, x1: 4.9, z0: -5.2, z1: 2.1, eau: 1, graine: 7 })), [0, -0.3, 0]);
  api.part('5', tigeEnPlace(POSE, M), [0, 0.5, 0]);
  api.part('6', tolePerforee(POSE, M.tole), [0, 0.4, 0]);
  const f = faisceau(POSE, place);
  api.add(place.boyaux); api.add(f.rotation); api.add(cableInterrupteur(POSE, DX19, [[-0.72, 1.98, 0, 0.165, -0.54, -0.318], ...place.boites.slice(0, 8)]));
  f.petits.forEach((o, i) => api.part('7', o, [0, 0.2, -0.3], { noLabel: i > 0 }));
  // Boyaux noirs et gras (photos 3 et 4), moins poussiéreux que le plancher.
  for (const o of [place.boyaux, f.rotation, ...f.petits]) user(o, { graisse: 0.9, haut: 0.7 });
  return { view: { dir: [-0.3, 0.42, 1] } };
};
export default { ...base, P002, P010 };
export const refonte = { date: '2026-12-22', sources: 'Photos de la machine et manuel de la STM-1500' };
