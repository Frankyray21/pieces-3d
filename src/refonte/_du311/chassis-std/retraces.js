// Boyaux que les feuilles P220, P276 et P326 dessinent elles-mêmes : dans la machine montée, ils sont retracés avec tous les autres
// (calculer.mjs), entre les mêmes raccords. Sans tracé calculé, le dessin de la feuille reste.
import { V, G, T, fondre } from '../outils.js';
import { raccordsSurp } from '../moteur-std/hydro.js';
import { boyau } from './reseau.js';
import { DATA } from './boyaux.data.js';

const m = (q) => ({ p: V(q.p), d: V(q.d).normalize(), male: true });
/** [feuille, repère (null : sans repère), rang, départ, arrivée, grosseur, circuit] */
const L = [
  ['P220', '8', 0, 'P220.B', 'P246.pompe_A', 16, 'trans'], ['P220', '9', 0, 'P220.A', 'P246.pompe_B', 16, 'trans'], ['P220', '10', 0, 'P246.pompe_C', 'P246.filtre_C', 16, 'trans'], ['P220', '11', 0, 'P246.pompe_D', 'P246.filtre_D', 16, 'trans'],
  ['P276', '1', 0, 'P276.A3', 'P276.cA', 8, 'trans'], ['P276', '1', 1, 'P276.B3', 'P276.cB', 8, 'trans'], ['P276', '1', 2, 'P276.cIN', 'P276.mIN', 8, 'trans'], ['P276', '3', 0, 'P276.mR', 'P276.T2', 8, 'trans'], ['P276', '2', 0, 'P276.T1', 'P276.rv', 8, 'trans'],
  ['P276', '4', 0, 'P276.mH', 'P276.cH', 8, 'trans'], ['P276', '5', 0, 'P276.c2A', 'P276.s2A', 8, 'trans'], ['P276', '5', 1, 'P276.c2B', 'P276.s2B', 8, 'trans'],
  ['P326', null, 0, 'P326.desaeration', 'P326.cloison_av_desaeration', 6, 'ret'], ['P326', null, 1, 'P326.reservoirs', 'P326.cloison_av_reservoirs', 16, 'ret'], ['P326', null, 2, 'P326.cloison_ar_desaeration', 'P326.equerre_av_desaeration', 6, 'ret'], ['P326', null, 3, 'P326.cloison_ar_reservoirs', 'P326.equerre_av_reservoirs', 16, 'ret'],
];
export const RETRACES = L.map(([f, , , a, b, t, c]) => ({ id: `${a}>${b}`, a, b, t, c, ou: 'r', ...(f === 'P326' ? { va: 0, vb: 0 } : {}) }));
/** Prises de ces boyaux qui ne sont pas dans view.prises. P : prises de la machine. */
export function prisesRetraces(P) {
  const r = raccordsSurp(), k = { A3: r.A3, cA: r.c.A, B3: r.B3, cB: r.c.B, cIN: r.c.IN, mIN: r.i44.IN, mR: r.i44.R, T2: r.red[1], T1: r.red[0], rv: r.rv, mH: r.i44.H, cH: r.c.H, c2A: r.c.s2A, s2A: r.s2A, c2B: r.c.s2B, s2B: r.s2B };
  for (const [n, x] of Object.entries(k)) P[`P276.${n}`] = m(x.q || x);
  for (const n of ['A', 'B']) { const q = P[`P292.moteur_${n}`]; P[`P220.${n}`] = { p: V(q.p).addScaledVector(V(q.d), 0.0145), d: V(q.d), male: true }; }
  for (const n of ['pompe_A', 'pompe_B', 'pompe_C', 'pompe_D', 'filtre_C', 'filtre_D']) P[`P246.${n}`] = { ...P[`P246.${n}`], male: true };
}
const caout = (o) => { let v = false; o.traverse((x) => { if (x.isMesh && /hose/i.test(x.material.name || '')) v = true; }); return v; };
/** Retire le dessin de la feuille et pose le tracé ; vider : retirer seulement. */
export function retracer(racine, vider = false) {
  const par = {}; racine.traverse((o) => { if (o.userData.isAssembly && !par[o.userData.assemblyId]) par[o.userData.assemblyId] = o; }); racine.updateMatrixWorld(true);
  const I = racine.matrixWorld.clone().invert();
  const lots = L.map(([f, ref, i, a, b]) => { const s = par[f]; if (!s) return null; return { s, id: `${a}>${b}`, x: ref ? s.userData.parts.filter((p) => p.userData.partRef === ref)[i] : s.children.filter((c) => !c.userData.partRef && caout(c))[i] }; });
  for (const l of lots) {
    if (!l?.x || (!vider && !DATA.boyaux[l.id])) continue; const { x } = l; x.clear(); if (x.isMesh) x.visible = false; if (vider) continue;
    const h = boyau(l.id), g = G(h.gaine, fondre(...h.bouts)); g.applyMatrix4(I.clone().multiply(x.matrixWorld).invert()); x.add(G(g));
  }
}
void T;
