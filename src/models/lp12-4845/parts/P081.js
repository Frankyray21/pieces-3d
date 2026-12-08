// P081 — Groupe hydraulique 2011076-HYD (manuel 2011076, pages 56 et 57 ; feuilles P081, P082) : ligne 7 de la liste
// principale du porteur (P028). Repère : REPÈRE DU PORTEUR (dim.js : origine au sol sous l'axe d'articulation,
// x vers l'avant, y vers le haut, z vers la droite) ; P028 l'insère à l'identité à la place de son bloc « 7 ».
// Lignes : schémas 628-2440 (circuit ouvert direction / outils) et 628-2441 (circuit fermé d'avancement), imprimés en
// fin de manuel : deux dossiers pliés rangés dans la boîte à documents de la console (à côté du schéma électrique
// de P065) ; tuyauterie 628-2442 (P083 : pompe à cylindrée variable, filtre de pression, distributeur de direction,
// coupleurs), tuyauterie 628-2443 (P117 : pompe d'avancement, moteurs de roue), installation hydraulique 628-2705
// (P143 : réservoir de l'entraînement des roues). Les trois sous-ensembles sont construits dans le repère du porteur
// et insérés sans déplacement ; formes de secours minimales tant qu'ils ne sont pas modélisés.
// Encombrement ≈ celui de ses sous-ensembles (du dessous du cadre motorisé à l'essieu avant).
import { ESSIEU_AV, ROUE, RAIL, inch } from '../dim.js';
import { AR } from './P028.js';
import { sousOu } from '../outils.js';
import { POSE_TABLEAU } from './P065.js';
import { CAB } from './P055.js';
import { CONSOLE } from './P057.js';
import { POSE2444 } from './P143.js';
import { reservoir2444Simple } from './P145.js';

export default function P081(api) {
  const { S } = api;
  const { at, group, box, cyl } = S;
  const I = inch;

  // 1 / 2 — schémas hydrauliques 628-2440 et 628-2441 : dossiers pliés (format B, pliés au format lettre) dans la
  // boîte à documents du pupitre, posés devant le schéma électrique (même pente que dans P065).
  {
    const { yNez, nez, H, zHaut } = CONSOLE;
    const dz = zHaut - nez, dy = H - yNez, Ls = Math.hypot(dz, dy);
    const th = Math.atan2(dz, dy), cs = dy / Ls, sn = -dz / Ls;
    const pente = (o, x, s, n) => at(o, [x, yNez + s * cs + n * sn, nez - s * sn + n * cs], [th, 0, 0]);
    const dossier = (bande) => group(
      box(0.215, 0.205, 0.008, 'white', { r: 0.002, pos: [0, 0, 0.004] }),
      // Pli visible sur la tranche et bande de titre (cartouche) en bas à droite.
      box(0.216, 0.003, 0.0085, 'lightGrey', { pos: [0, 0.05, 0.004] }),
      box(0.07, 0.025, 0.0006, bande, { pos: [0.06, -0.085, 0.0083] }),
    );
    for (const [ref, k, bande] of [['1', 1, 'lightGrey'], ['2', 2, 'grey']]) {
      const g = group(pente(dossier(bande), -0.07 + k * 0.004, 0.15 + k * 0.004, -0.115 + 0.016 + (k - 1) * 0.0085));
      g.position.set(POSE_TABLEAU[0], AR.cab.sol, CAB.consoleZ);
      api.part(ref, group(g), [0, 0.3 + k * 0.08, 0.3 + k * 0.1]);
    }
  }

  // 3 — tuyauterie 628-2442 (P083).
  api.part('3', group(sousOu(api, 'P083', () => group(
    at(cyl(0.08, 0.28, 'blackCast', { axis: 'x' }), [-0.86, 1.38, 0]),
    at(cyl(0.057, 0.44, 'darkSteel'), [-1.05, 1.64, 0.75]),
  ))), [0.25, 0.35, 0.15]);

  // 4 — tuyauterie 628-2443 (P117) : pompe d'avancement sur la cloche du moteur, boyaux vers les moteurs de roue.
  api.part('4', group(sousOu(api, 'P117', () => {
    const g = group(at(cyl(0.1, 0.3, 'blackCast', { axis: 'x' }), [-1.15, 1.38, 0]));
    for (const s of [-1, 1]) {
      g.add(S.hose([[-1.15, 1.26, s * 0.1], [-0.62, RAIL - 0.02, s * 0.15], [0.3, RAIL - I(8), s * I(15)],
        [2.3, RAIL - I(10), s * I(17)], [ESSIEU_AV, ROUE.r + 0.12, s * I(24)]], 0.014));
    }
    return g;
  })), [0, 0.25, 0]);

  // 5 — installation hydraulique 628-2705 (P143) : réservoir de l'entraînement des roues, caisson avant gauche.
  api.part('5', group(sousOu(api, 'P143', () => at(reservoir2444Simple(api), POSE2444.pos))), [0, 0, -0.45]);

  return { view: { dir: [0.9, 0.6, 1.0] } };
}
