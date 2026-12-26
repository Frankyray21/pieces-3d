// Groupe « porteur » : le porteur LP12 complet (P028), la machine en transport (P001) et en position de forage (F001).
import { S, G, T, C, THREE, sous, chaine, deplacer, POSE_MAT, BRAS, ROUE, ESSIEU_AV, ESSIEU_AR, PIONS, PI, imprime } from '../commun.js';
import { cadreMoteur, poseFlanc } from '../chassis/arriere.js';
import { POSE_RESERVOIR } from '../moteur/carburant.js';
import { allegerObjet } from '../chassis/alleger.js';
import * as K from '../cassette/index.js';
import { pine } from '../bras/index.js';
import { boyauxBrasTete } from './boyaux.js';
import { tige, salir } from './forage.js';

const DX = [0.26, 0, 0];   // sous-ensembles du corps arrière cotés 0,26 m en arrière de leur vraie place

export function P028(api, { machine = true, seul = true } = {}) {
  // Machine entière : arrondis allégés (seuls, les sous-ensembles gardent toute leur finesse).
  const q = (f) => (machine ? { quality: f } : {});
  const fin = (o) => (machine ? allegerObjet(o) : o);
  const p = (ref, id, pos, rot, opts, ecl) => api.part(ref, fin(sous(api, id, pos, rot, opts)), ecl);
  const avant = S.setQuality(machine ? 0.6 : 1); const cadre = api.part('1', fin(cadreMoteur()), [-0.5, -0.4, 0]); S.setQuality(avant);
  p('16', 'P003', [0, BRAS[1], 0], null, {}, [0.9, 0, 0]);
  for (const x of [ESSIEU_AV, ESSIEU_AR]) for (const s of [-1, 1]) p('12', 'P179', [x, ROUE.r, s * ROUE.z], s < 0 ? [PI, 0, PI] : null, { ecrous: false, ...q(0.75) }, [x > 0 ? 0.9 : -0.5, -0.1, s * 0.9]);
  p('14', 'P183', undefined, null, { ref: false, leger: true, ...q(0.45) }, [0.9, -0.3, 0]);
  p('13', 'P181', undefined, null, { ref: false, leger: true, ...q(0.45) }, [-0.5, -0.9, 0]);
  p('2', 'P029', DX, null, { machine, ...q(0.5) }, [-0.5, 0.9, 0]);
  p('3', 'P053', DX, null, q(0.5), [-1.4, 0.4, 0]);
  p('4', 'P059', DX, null, q(0.5), [-1.4, 1.1, 0.4]);
  p('5', 'P063', DX, null, q(0.5), [-1.4, 1.1, -0.4]);
  p('6', 'P065', undefined, null, { machine: true, ...q(0.5) }, [-0.2, 1.3, 0]);
  p('7', 'P081', undefined, null, { machine }, [0.1, 0.8, 0]);
  p('8', 'P147', DX, null, q(0.5), [-0.5, 1.6, 0.3]);
  api.part('9', deplacer(G(fin(sous(api, 'P155', undefined, null, { machine }))), poseFlanc(1)), [0, 0.1, 1]);
  p('10', 'P161', undefined, null, q(0.5), [-0.4, 0.5, -0.7]);
  p('11', 'P175', DX, null, q(0.5), [-0.3, 0.6, 0.9]);
  p('15', 'P185', undefined, null, { machine }, [0, 0.5, 0]);
  p('17', 'P187', undefined, null, { ref: false }, [0.2, -0.3, 0]);
  p('18', 'P197', undefined, null, q(0.7), [0.35, 0, 0]);
  p('19', 'P199', DX, null, q(0.7), [0.2, 0.3, 0.6]);
  p('20', 'P201', undefined, null, {}, [0.2, 0.4, 0]);
  p('21', 'P035', POSE_RESERVOIR.map((v, i) => v + DX[i]), null, q(0.7), [-0.5, 0.2, 0.7]);
  for (const x of [1.327, 3.613]) for (const s of [-1, 1]) p('22', 'P203', [x, 0.767, s * 0.5], s < 0 ? [PI, 0, PI] : null, q(0.5), [0.9, 0.2, s * 0.4]);
  p('23', 'P205', DX, null, q(0.5), [-0.5, 1.2, -0.8]);
  p('24', 'P209', DX, null, q(0.5), [-0.5, 1.5, -0.6]);
  api.part('25', deplacer(G(fin(sous(api, 'P213', undefined, null, q(0.5)))), poseFlanc(-1)), [0, 0.3, -1]);
  p('26', 'P217', DX, null, q(0.5), [-1.7, -0.2, 0]);
  p('27', 'P221', DX, null, q(0.5), [-1.7, 0.2, -0.3]);
  // Autocollant de ventilation 11 800 pi³/min (ligne 28) : sur la retombée de l'aile gauche, à côté du capot.
  api.part('28', ventilation(), [0, 0.2, -0.9]);
  p('29', 'P223', undefined, null, q(0.7), [0.3, 0.7, 0]);
  p('30', 'P225', DX, null, q(0.75), [-0.4, 1.2, -0.9]);
  p('31', 'P227', undefined, null, q(0.7), [0.4, 0.5, 0]);
  if (seul) salir(cadre);
  return { view: { dir: [-0.9, 0.5, -1.0] } };
}
function ventilation() {
  const o = imprime('ventilation4845', 0.1, 0.1, (g, W, H) => {
    g.fillStyle = '#16171a'; g.textAlign = 'center'; g.lineWidth = W * 0.02; g.strokeRect(W * 0.04, H * 0.04, W * 0.92, H * 0.92);
    g.font = `700 ${H * 0.12}px Arial`; g.fillText('VENTILATION', W / 2, H * 0.24); g.fillText('RATE', W / 2, H * 0.38);
    g.font = `800 ${H * 0.2}px Arial`; g.fillText('11800', W / 2, H * 0.63); g.font = `700 ${H * 0.13}px Arial`; g.fillText('CFM', W / 2, H * 0.82);
  });
  return T(G(o), [-2.2, 1.115, -0.9678], [0, PI, 0]);
}

/** Machine entière ; ch : résultat de chaine() pour la position de forage. */
function machine(api, ch) {
  const porteur = api.part('1', sous(api, 'P028', undefined, null, { machine: true, seul: false }), [-1.2, 0, 0]);
  api.part('2', allegerObjet(sous(api, 'P004', BRAS, null, { chaine: ch }), 0.002), [0.6, 0.6, 0]);
  const M = ch ? ch.mat.clone().multiply(POSE_MAT) : POSE_MAT.clone();
  const mat = G(allegerObjet(sous(api, 'P014', undefined, null, { mandrinRouge: true, plaque: ch ? 'plaqueBrute' : 'plaqueUsee', terni: true, branche: true }), 0.002));
  api.part('3', deplacer(mat, M), [1.2, 0.3, ch ? -0.6 : 0.6]);
  api.part('5', K.chassisCassette(), [0, 0.35, 0]);
  api.part('6', K.moteurPompes(), [0, 0.9, 0]);
  api.part('8', K.refroidisseur(), [0, 1.1, 0.5]);
  api.part('7', K.triplex(), [0, 0.8, 0.5]);
  api.part('10', K.reservoir(), [0.2, 0.8, 0.5]);
  api.part('9', K.panneau(), [0, 0.9, -0.6]);
  api.part('11', G(K.distributeurs(), K.boyauxCassette(), boyauxBrasTete(ch)), [0.2, 1.3, 0]);
  K.stabilisateursArriere().forEach((o, i) => api.part('12', o, [-0.4, 0, i ? 0.7 : -0.7]));
  K.numeros().forEach((o, i) => api.part('13', o, [0, 0, i ? 0.4 : -0.4]));
  return porteur;
}
export function P001(api) {
  const tout = machine(api, null);
  salir(tout, false);
  return { view: { dir: [0.75, 0.4, -1.0] } };
}
export function F001(api) {
  machine(api, chaine());
  api.part('14', tige(), [0.6, 0, -0.3]);
  const { M, options } = pine();
  const barre = api.part('15', deplacer(G(sous(api, 'P011', undefined, null, options)), M), [0.6, -0.3, -0.3]);
  salir(barre, true);
  return { view: { dir: [0.75, 0.4, -1.0] } };
}
export default { P001, F001, P028 };
