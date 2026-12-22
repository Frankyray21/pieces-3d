// Eau, air, réservoirs d'air, transducteurs (DU311 refaites à neuf). Origines, prises et cotes : RELEVE.md.
// Builders de la version à chenilles (tvk) et de la version à roues (std).
import * as THREE from 'three';
import { S, etat } from './pieces.js';
import { P322, P392, P190, P192, P188 } from './air.js';
import { P324, P366, P474, P346 } from './eau.js';
import { P326, P338, P340 } from './pompe.js';
import { P384, P386, P388, P394, P382, P236, P396 } from './blocs.js';

/** Vue de la machine entière : mêmes formes, moins de facettes ; l'état d'avant est rétabli. */
const leger = (b) => (api, o = {}) => {
  const l = etat.l; etat.l = !!o.ensemble;
  const q = o.ensemble ? S.setQuality(0.36) : null;
  try { return b(api, o); } finally { etat.l = l; if (q) S.setQuality(q); }
};
/** Même assemblage posé autrement sur l'autre machine : tourné autour de Y (pièces, éclatement et prises ensemble). */
export const tourne = (b, a) => (api, o) => {
  const Q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a), tr = (x) => { x.position.applyQuaternion(Q); x.quaternion.premultiply(Q); return x; }, v = (e) => new THREE.Vector3(...e).applyQuaternion(Q).toArray();
  const r = b({ ...api, part: (ref, x, e, k) => api.part(ref, tr(x), e && v(e), k), add: (x) => api.add(tr(x)) }, o);
  for (const p of Object.values(r?.view?.prises || {})) { p.p.applyQuaternion(Q); p.d.applyQuaternion(Q); }
  return r;
};
const tous = (l) => Object.fromEntries(Object.entries(l).map(([k, b]) => [k, leger(b)]));

export const tvk = tous({ P236, P322, P324, P326, P366, P392, P394, P396 });
export const std = tous({ P188, P190, P192, P338: tourne(P338, Math.PI), P340: tourne(P340, Math.PI), P346, P382: tourne(P382, -Math.PI / 2), P384, P386, P388, P474 });
