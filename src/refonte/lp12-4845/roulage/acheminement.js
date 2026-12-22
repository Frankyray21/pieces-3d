// Pose des boyaux du porteur (P083, P117, P187) : raccords aux deux bouts et axe pris dans traces.js quand calcul-traces.mjs
// l'a calculé dans la machine complète, sinon corde pesante. Les tracés sont repérés par le rayon et la place des deux bouts
// (mm) : un orifice déplacé redemande un calcul, il ne laisse jamais un boyau en l'air.
import * as THREE from 'three';
import { G } from '../commun.js';
import { raccord, corde, gaine } from '../../_commun/raccords.js';
import { TRACES } from './traces.js';
import { TRACES as TRACES_EL } from '../electrique/traces.js';

const mm = (v) => v.toArray().map((x) => Math.round(x * 1000)).join(',');
export const cleDe = (a, b, r) => `${Math.round(r * 1e4)} ${mm(a.p)} ${mm(b.p)}`;
/** Rempli par calcul-traces.mjs : demandes = [] pour relever les boyaux du groupe au lieu de les simuler ; seul : ceux-là, les autres gardent leur tracé. */
export const releve = { demandes: null, groupe: 'hydraulique', seul: null };
/**
 * Axe du boyau entre deux raccords posés ; opts.passe : points de passage obligés du calcul ; opts.groupe : « electrique » pour
 * l'extinction, le graissage et les câbles ; opts.dec : décalage en x du repère de l'assemblage vers celui de la machine.
 */
export function axe(a0, b0, r, o = {}) {
  const x = o.dec || 0, D = new THREE.Vector3(x, 0, 0), dec = (q) => (x ? { p: q.p.clone().add(D), d: q.d } : q), a = dec(a0), b = dec(b0);
  const cle = cleDe(a, b, r), groupe = o.groupe || 'hydraulique';
  if (releve.demandes && releve.groupe === groupe && !(releve.seul && !releve.seul.test(o.ref) && (groupe === 'electrique' ? TRACES_EL : TRACES)[cle])) { releve.demandes.push({ cle, a, b, r, passe: o.passe || [], ref: o.ref, mini: o.mini }); return [a0.p, a0.p.clone().lerp(b0.p, 0.5), b0.p]; }
  const t = (groupe === 'electrique' ? TRACES_EL : TRACES)[cle];
  return t ? t.map((p) => new THREE.Vector3(p[0] / 1e4 - x, p[1] / 1e4, p[2] / 1e4)) : corde(a0, b0, r, o);
}
/** Comme brancher() des raccords communs, avec l'axe précalculé. */
export function relier(A, B, r, { versA = null, versB = null, raccordA = {}, raccordB = {}, circuit = null, radial, ...o } = {}) {
  const a = raccord(A, r, { vers: versA, ...raccordA }), b = raccord(B, r, { vers: versB, ...raccordB });
  return poserGaine(a, b, r, o, circuit, radial ? { radial } : {});
}
export function poserGaine(a, b, r, o, circuit, forme) {
  const m = gaine(axe(a, b, r, o), r, 'hose', forme);
  if (circuit) { const [id, nom, de, a2] = circuit; Object.assign(m.userData, { circuit: id, circuitLabel: nom, circuitFrom: de, circuitTo: a2 }); }
  const D = new THREE.Vector3(o.dec || 0, 0, 0), dec = (q) => ({ p: q.p.clone().add(D), d: q.d });
  m.userData.trace = a.objet.userData.de = b.objet.userData.de = cleDe(dec(a), dec(b), r);
  return G(m, a.objet, b.objet);
}
