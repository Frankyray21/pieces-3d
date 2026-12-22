// Place de chaque ligne de P186 dans le repère de la machine (sol y = 0, x = 0 au milieu des chenilles, X avant, Z droite),
// et prises de tous les orifices dans ce repère. Base commune de P186 et du calcul des boyaux (calculer.mjs).
import { G, V, poser, prisesDe } from '../outils.js';
import { TRACE } from '../moteur-tvk/circuits.js';
import { DATA } from './boyaux.data.js';
import { seul, tube } from './reseau.js';

export const P208 = [-2.07, 1.16, 0.77], P322 = [1.28, 0.88, 0.42];
/** [repère, feuille, position, rotation, options, éclatement] */
export const PLACES = [
  ['30', 'P328', [0, 0, 0], null, {}, [0, 0, 0]],
  ['1', 'P190', [0.83, 0.95, 0.865], null, {}, [0.3, 0.5, 1.2]],
  ['2', 'P192', [-0.05, 1.09, -0.865], null, { sansLeviers: true }, [0, 0.5, -1.4]],
  ['3', 'P194', [0.16, 1.055, 0.767], null, {}, [0, 0.5, 1.4]],
  ['4', 'P196', [0.54, 0.96, -0.865], null, {}, [0.3, 0.5, -1.2]],
  ['6', 'P198', [-1.755, 1.61, -0.935], null, {}, [-0.2, 0.4, -1.6]],
  ['7', 'P204', [-0.64, 1.68, -0.42], null, {}, [0, 1.3, -0.3]],
  ['9', 'P208', P208, null, {}, [-0.3, 0.6, 1.4]],
  ['10', 'P212', [P208[0], P208[1] - 0.46, P208[2]], null, { coude2: [0, -0.1, -0.995] }, [-0.3, -0.1, 1.9]],
  ['11', 'P214', [-2.64, 1.741, 0], null, {}, [-0.8, 0.9, 0]],
  ['12', 'P218', [-3.05, 1.155, 0.75], null, {}, [-0.8, 0.2, 0.8]],
  ['13', 'P220', [-1.33, 1.44, -0.85], null, {}, [0, 0.2, -1.2]],
  ['15', 'P222', [0.09, 0.985, 0.10], null, { te: 0.9 }, [0.4, 1.1, 0]],
  ['16', 'P224', [-0.5565, 0.976, 0.818], null, { versCentre: true }, [0, 0.2, 1.3]],
  ['17', 'P226', [-0.15, 1.56, -0.23], null, {}, [0.2, 1.2, 0]],
  ['18', 'P232', [0, 0, 0], null, {}, [0, 0.6, -0.9]],
  ['19', 'P236', [0.79, 1.10, 0.70], null, {}, [0.4, 0.9, 0.7]],
  ['21', 'P238', [-0.20, 1.565, 0.50], null, { pendu: true }, [0.2, 1.3, 0.8]],
  ['22', 'P242', [-1.40, 1.04, -0.30], null, {}, [-0.1, 1.5, 0]],
  ['23', 'P270', [0.05, 1.58, -0.60], null, {}, [0.3, 1.2, -0.5]],
  ['24', 'P272', [P208[0], P208[1] - 0.20, P208[2]], null, {}, [-0.3, 0.1, 2.2]],
  ['25', 'P274', [0, 0, 0], null, {}, [0, 1.6, 0.4]],
  ['26', 'P318', [-3.43, 0.42, -0.57], null, {}, [-1.1, 0, -0.4]],
  ['27', 'P322', P322, null, {}, [1.2, 0.4, 0]],
  ['28', 'P324', [0.90, 0.824, -0.565], null, {}, [0.6, 0.7, -0.5]],
  ['29', 'P326', [0.235, 0.834, -0.585], null, {}, [0.3, 0.8, -0.7]],
  ['31', 'P390', [-0.891, 1.1975, -0.33], null, {}, [0.6, 1.3, -0.3]],
  ['32', 'P392', [P322[0] - 0.463, P322[1] - 0.4, P322[2] - 0.355], null, {}, [1.0, 0.9, 0]],
  ['33', 'P394', [-0.78, 1.47, -0.53], null, {}, [0, 1.3, -0.2]],
];
/** Brides d'aspiration de P212, sur les vrais orifices du réservoir (P378) et de la pompe du moteur (P242), repère de P212. */
const O212 = [P208[0], P208[1] - 0.46, P208[2]], vers212 = (p, d) => [p.map((v, i) => v - O212[i]), d];
const BRIDES = { reservoirD: vers212([-2.39, 1.08, 0.55], [0, 0, -1]), reservoirAv: vers212([-1.88, 1.10, -0.41], [-1, 0, 0]), reservoirG: vers212([-2.39, 1.08, -0.55], [0, 0, 1]), pompeDiesel: vers212([-1.50, 1.04, -0.52], [1, 0, 0]) };
/** Boyaux qui font partie d'une feuille (P222 rép. 6, P392 rép. 3) : ceux de la feuille, dessinés débranchés, font place aux tracés calculés. */
const propres = (f, p, sans) => { const ids = Object.keys(DATA.boyaux).filter((k) => DATA.boyaux[k].ou === f); if (sans || !ids.length) return { sansAir: true }; const o = ids.map((k) => seul(k, p)); return f === 'P222' ? { boyaux6: o } : { boyau3: o[0] }; };
/** Boyaux des filtres du moteur (P262, P264), retracés avec les autres : leurs cordes pendaient dans le bras du dévidoir. Prises : MOTEUR. */
const O242 = [-1.40, 1.04, -0.30], idMoteur = (n) => `moteur.${n}a>moteur.${n}b`;
export const prisesMoteur = () => Object.fromEntries(Object.entries(TRACE.prises).map(([k, q]) => [`moteur.${k}`, { ...q, p: V(q.p).add(V(O242)), d: V(q.d) }]));
const posesMoteur = (sans, f) => { if (!sans && !DATA.boyaux[idMoteur('carb0')]) return f(); TRACE.boyau = (n) => (sans ? G() : seul(idMoteur(n), O242)); try { return f(); } finally { TRACE.boyau = null; } };
/** Pose tout ; rend { feuille: objet }. rendre(repère, objet, éclatement). */
export function monter(api, rendre = () => {}, { levee = 0, sansBoyaux = false } = {}) {
  const o = {};
  for (const [ref, f, p, r, opt, ecl] of PLACES) { const pose = () => poser(api, f, p, r, { ...opt, ensemble: true, ...(f === 'P328' ? { levee } : f === 'P212' ? { brides: BRIDES, sansBoyaux, tubes: sansBoyaux ? null : [1, 2, 3].map((i) => tube(`P212.asp${i}a>P212.asp${i}b`, p)) } : f === 'P222' || f === 'P392' ? propres(f, p, sansBoyaux) : {}) }); o[f] = f === 'P242' ? posesMoteur(sansBoyaux, pose) : pose(); rendre(ref, o[f], ecl); }
  const v30 = prisesDe(o.P322).orificeV30;
  o.P396 = poser(api, 'P396', v30 ? v30.p.toArray() : [1.28, 0.8, 0.2], null, { ensemble: true }); rendre('34', o.P396, [1.2, 0.1, 0]);
  return o;
}
/** Prises de tout ce qui est posé, sous-ensembles compris : { 'P194.A1': {p, d, male}, 'P332AVD.E': … }. */
export function toutesPrises(racine) {
  racine.updateMatrixWorld(true);
  const q = {}, vu = {};
  racine.traverse((o) => {
    const id = o.userData.assemblyId, pr = o.userData.view?.prises;
    if (!o.userData.isAssembly || !pr) return;
    let nom = id; const c = o.matrixWorld.elements;
    if (id === 'P332') nom += (c[12] > 0 ? 'AV' : 'AR') + (c[14] > 0 ? 'D' : 'G');
    else if (['P338', 'P176', 'P178', 'P028'].includes(id)) nom += c[14] > 0 ? 'D' : 'G';
    if (id === 'P178') nom = c[13] > 1.8 ? 'P178H' : 'P178B';
    if (vu[nom]) return; vu[nom] = 1;
    for (const [n, v] of Object.entries(pr)) if (v?.p && v.d) q[`${nom}.${n}`] = { ...v, p: V(v.p).applyMatrix4(o.matrixWorld), d: V(v.d).transformDirection(o.matrixWorld) };
  });
  return q;
}
