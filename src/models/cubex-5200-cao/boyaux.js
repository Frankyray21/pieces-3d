// Boyaux et raccords de la Cubex 5200 (fiche CAO) : le modèle CAO ForceTech n'a presque pas
// de tuyauterie hydraulique ; les boyaux sont ajoutés d'après le schéma hydraulique F19 et le
// schéma pneumatique F21 du manuel. Orifices sondés sur la géométrie CAO et trajets calculés
// sans interférence par scripts/boyaux-cao.py (boyaux-trajets.js).
import { flexReel } from '../cubex5200-2500/boyau-reel.js';
import { KIT } from '../cubex-mri-5200/tank.js';
import { BOYAUX } from './boyaux-trajets.js';

// Gaine et embouts par catégorie : caoutchouc lisse (hydraulique), aspiration et air en
// caoutchouc plus mat, embouts sertis zingués (photos de terrain).
const GAINE = { hydraulique: 'hose', mat: 'hose', drain: 'hose', eau: 'hose', aspiration: 'rubber', air: 'rubber' };

export { BOYAUX };

/** Un boyau : gaine le long du trajet et embouts sertis aux deux orifices. */
export function boyau(t) {
  const B = KIT.bag();
  flexReel(B, t.a, t.da, t.b, t.db, t.mid, t.r, { cover: GAINE[t.cat] || 'hose', fit: 'zinc', k: t.k ?? 1.5, facettes: 14, pas: 0.02 });
  const g = B.group();
  g.name = t.nom;
  return g;
}

/** Description d'un boyau pour la nomenclature (diamètre nominal, longueur). */
export function descBoyau(t) {
  const po = { 0.008: '1/4', 0.011: '1/2', 0.012: '1/2', 0.013: '3/4', 0.016: '1', 0.024: '1 1/2', 0.025: '1 1/2', 0.03: '2' }[t.r] || '';
  return `${t.nom}${po ? ` (${po} po` : ' ('}${po ? ', ' : ''}${t.L.toFixed(2).replace('.', ',')} m)`;
}
