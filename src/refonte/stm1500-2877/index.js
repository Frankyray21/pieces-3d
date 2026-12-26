// STM-1500, unité MRI 2877 : machine réelle refaite à neuf par Opus 5.6 d'après ses photos (RELEVE.md).
// P010 : foreuse posée comme sur les photos ; P002 : la même sur son plancher, avec sa tige, ses boyaux, sa console et son groupe.
import * as THREE from 'three';
import { base, foreusePosee, outilsPose } from '../_machines/stm.js';
import { attelage } from '../stm-1500/foreuse/traineau.js';
import { bx, souder, tXY, arc, vis } from '../stm-1500/foreuse/outils.js';
import { plancherStm } from '../_machines/stm-plancher.js';
import { avecPatine } from '../_machines/patine.js';
import { avecFini } from '../_machines/stm-fini.js';
import { gainesTextiles } from '../_machines/stm-boyaux.js';
import { placeStm, capuchon } from '../_machines/stm-place.js';
import { cableTreuil, glissieresPolies, sansBoutDeCable, mecaniqueInversee } from '../_machines/stm-mat.js';
import { repeindre, user } from '../_machines/peinture.js';
import { ajouterTraces } from '../stm-1500/pose-boyau.js';
import { RAYON } from '../stm-1500/foreuse/boyaux.js';
import TRACES from './traces.js';
import { matieres, salir, PATINE, PATINE_PLACE, BOIS } from './teintes.js';
import { tigeEnPlace, tolePerforee, panDuCapot, sansPans, platsDeLaPoutre, boiteArret } from './ajouts.js';
import { faisceau, cableInterrupteur } from './faisceau.js';

// Calage sur trois photos à la fois (19 repères, écart moyen de 0,6 % de la hauteur d'image ; photo-3 entière) : voir RELEVE.md.
ajouterTraces(TRACES);
const ZJ = 190, HAUT = [2110, 640];
export const POSE = { incl: 36, relevage: 660, avance: 40, treuil: 674, rallonge: true, jambes: { bas: [1866, 196, ZJ], haut: [...HAUT, ZJ] } };

/** Boyaux noirs et gras (photos 3 et 4), moins poussiéreux que le plancher. */
const sale = (o) => user(repeindre(o, { zinc: matieres().raccord, brass: matieres().laiton }), { graisse: 0.9, haut: 0.7 });
const JAMBES = [-1, 1].map((s) => [1.72, 1.92, 0.15, 0.62, s * ZJ - 0.035, s * ZJ + 0.035]);
const P010 = (api) => {
  const M = matieres(), O = outilsPose(POSE);
  const vue = foreusePosee(api, POSE, {
    sans: ['20'], peintures: M.peintures, usure: M.usure,
    // Moteur du treuil du côté −Z (mécanique inversée) : les boyaux traversent devant le treuil, entre les jambes.
    boyaux: { cle: 'stm1500-2877', inverse: true, finir: sale, plus: JAMBES,
      viaA: { versB: [-1, 0, 0.6], via: [[-0.2, 0.27, 0.32], [0.05, 0.22, 0.3], [0.3, 0.2, 0.28], [0.55, 0.14, 0.26], [1.0, 0.1, 0.2], [1.45, 0.1, 0.06], [1.72, 0.28, -0.02], [1.86, 0.38, -0.07]] },
      viaB: { versB: [-0.7, 0, 0.7], via: [[-0.1, 0.16, 0.31], [0.15, 0.19, 0.27], [0.32, 0.19, 0.24], [0.6, 0.12, 0.2], [1.0, 0.06, 0.12], [1.45, 0.12, 0.1], [1.7, 0.28, 0.08], [1.84, 0.4, 0.04]] } },
    retouche: (r, o) => {
      if (r === '4') {
        // Photos 2 et 4 : volant du côté −Z, donc la version à mécanique inversée de la page 8.0.
        mecaniqueInversee(sansPans(sansBoutDeCable(o))); o.add(panDuCapot(POSE, M.peintures[4].black)); return salir(r, o);
      }
      if (r === '1') {
        // Chapes des jambes sur la traverse arrière (photo-3) : deux flasques boulonnés par jambe.
        const g = new THREE.Group(); g.add(o);
        const c = souder([-1, 1].flatMap((s) => [-18, 18].map((d) => tXY([[1812, 140], [1905, 140], ...arc(1866, 196, 30, 10, 170, 10)], s * ZJ + d - 5, s * ZJ + d + 5, 'black', [[1866, 196, 10]]))), [-1, 1].map((s) => vis(0.75, 2.25, s > 0 ? 'z' : '-z', [1866, 196, s * (ZJ + 23)])));
        g.add(repeindre(c, M.peintures[1])); return salir(r, g);
      }
      // Boîte de jonction de l'arrêt d'urgence (page 1.13.1), avec l'interrupteur du modèle de type.
      if (r === '19') { const g = new THREE.Group(); g.add(o, boiteArret()); return g; }
      return salir(r, o);
    },
  });
  // Attelage des jambes serré sous la poutre (page 1.10).
  const at = new THREE.Group();
  attelage({ ...api, S: api.S, part: (_, o) => { at.add(o); return o; }, add: (o) => { at.add(o); return o; } }, (o) => { const g = new THREE.Group(); g.add(o); return g; }, { ze: ZJ });
  const p = new THREE.Group(); p.add(repeindre(at, M.peintures[2])); at.rotation.z = O.a; at.position.set(...O.m(O.mat(HAUT)));
  api.add(p);
  api.add(cableTreuil(POSE, { fin: [2512, 1235] }));
  api.add(glissieresPolies(POSE, { claire: M.rail, grasse: M.gras, x0: POSE.avance + 500 }));
  api.add(platsDeLaPoutre(POSE, M));
  return vue;
};

const P002 = (api) => {
  const M = matieres(), F = api.sub('P010', { quality: 0.6 });
  api.part('1', F, [0, 0, 0.6]);
  const place = placeStm(api, POSE, F, { cle: 'stm1500-2877', branches: ['SETUP_1', 'SETUP_2'], treuil: { inverse: true }, boites: JAMBES });
  place.boyaux.add(capuchon(place.console.an('EAU'), RAYON[16]));   // aucun boyau d'eau : émerillon non monté
  api.part('2', place.groupe.o, [0.9, 0, -0.6]);
  api.part('3', place.console.o, [0, 0, -0.5]);
  api.part('4', plancherStm({ x0: -2.6, x1: 5.6, z0: -6.1, z1: 2.1, graine: 7, larg: 0.24, bois: BOIS }), [0, -0.3, 0]);
  api.part('5', tigeEnPlace(POSE, M), [0, 0.5, 0]);
  api.part('6', tolePerforee(POSE, M.tole), [0, 0.4, 0]);
  const f = faisceau(POSE, place);
  api.add(place.boyaux); api.add(f.rotation); const fil = cableInterrupteur(POSE, place); api.add(fil);
  f.petits.forEach((o, i) => api.part('7', o, [0, 0.2, -0.3], { noLabel: i > 0 }));
  // Grosseurs très différentes, certains sous gaine textile (photos 3 et 4).
  gainesTextiles(place.boyaux, { ep: (r, i) => (r > 0.024 ? 0.08 : [0.36, 0.06, 0.24][i % 3]) * r });
  for (const o of [place.boyaux, f.rotation, fil, ...f.petits]) sale(o);
  return { view: { dir: [-0.3, 0.42, 1] } };
};
/** Poussière ocre sur tous les dessus (photos 1 à 5) ; les rails polis gardent leur éclat. */
const FINI = { cle: '2877', poussiere: 0.34, teinte: 0x6a5d4a, face: 1.1, metal: 2.2, vis: 0.6, sauf: /^glissiere/, pieces: { 4: { poussiere: 0.5 } } };
export default { ...base, P002: avecFini(avecPatine(P002, PATINE_PLACE, ['2', '3']), { ...FINI, cle: '2877-place', poussiere: 0.48 }), P010: avecFini(avecPatine(P010, PATINE(POSE)), FINI) };
export const refonte = { date: '2026-12-22', sources: 'Photos de la machine et manuel de la STM-1500' };
