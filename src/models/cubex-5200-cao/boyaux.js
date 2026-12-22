// Boyaux et raccords de la Cubex 5200 (fiche CAO) : le modèle CAO ForceTech n'a presque pas
// de tuyauterie hydraulique ; les boyaux sont ajoutés d'après le schéma hydraulique F19 et le
// schéma pneumatique F21 du manuel. Orifices sondés sur la géométrie CAO et trajets calculés
// sans interférence par scripts/boyaux-cao.py (boyaux-trajets.js) ; raccords et cordes lourdes :
// boyaux-liste.js et boyaux.calcul.mjs (boyaux-cordes.js).
import * as THREE from 'three';
import { KIT } from '../cubex-mri-5200/tank.js';
import { mat } from '../../viewer/materials.js';
import * as S from '../../viewer/shapes.js';
import { gaine } from '../../refonte/_commun/raccords.js';
import { BOYAUX } from './boyaux-trajets.js';
import { LISTE, bout } from './boyaux-liste.js';
import { CORDES } from './boyaux-cordes.js';

// Gaine par catégorie : caoutchouc lisse (hydraulique), aspiration et air en caoutchouc plus mat (photos de terrain).
const GAINE = { aspiration: 'rubber', air: 'rubber' };

export { BOYAUX };

/** Un boyau : raccords aux deux orifices (boyaux-liste.js) et gaine le long de sa corde (boyaux-cordes.js). */
export function boyau(t) {
  const B = KIT.bag(), h = LISTE.find((x) => x.nom === t.nom), pts = CORDES[t.nom];
  B.add(null, bout(h, 'a').objet, bout(h, 'b').objet);
  // Embase à six pans sous le raccord ; rallonge entre l'orifice a et son coude.
  const pan = (q, s, l, e) => { const o = S.nut(s, l, 'zinc'); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.d); o.position.copy(q.p).addScaledVector(q.d, e); B.add(null, o); };
  if (h.embase) pan(h[h.embase], 3.6 * h.r, 0.012, -0.005);
  if (h.rallonge) pan(h.a, 2.4 * h.r, h.rallonge + 0.002, -h.rallonge / 2);
  if (t.nom === 'air : refroidisseur → vanne principale') { // bouchon de l'orifice du té qui ne sert pas (boyaux-liste.js)
    B.add(null, S.at(S.cyl(0.03, 0.006, 'zinc', { axis: 'x' }), [0.391, 0.89, -0.65]), S.at(S.cyl(0.026, 0.018, 'zinc', { axis: 'x', seg: 6 }), [0.379, 0.89, -0.65]));
  }
  if (pts) B.soft(null, gaine(pts, h.r, mat(GAINE[t.cat] || 'hose'), { radial: h.r > 0.02 ? 16 : h.r > 0.0125 ? 14 : 12 }));
  const g = B.group();
  g.name = t.nom;
  return g;
}

/** Description d'un boyau pour la nomenclature (diamètre nominal, longueur). */
export function descBoyau(t) {
  const po = { 0.008: '1/4', 0.011: '1/2', 0.012: '1/2', 0.013: '3/4', 0.016: '1', 0.024: '1 1/2', 0.025: '1 1/2', 0.03: '2' }[t.r] || '';
  return `${t.nom}${po ? ` (${po} po` : ' ('}${po ? ', ' : ''}${t.L.toFixed(2).replace('.', ',')} m)`;
}
