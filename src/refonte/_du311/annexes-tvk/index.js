// Dévidoir de câble, groupe de pompage 60 HP, injecteur, manomètres, coffrets, lance de lavage (DU311 refaites à neuf).
// Origines, prises et cotes : RELEVE.md. Builders de la version à chenilles (tvk) et de la version à roues (std).
import * as THREE from 'three';
import * as S from '../../../viewer/shapes.js';
import { P198, P200, P202 } from './devidoir.js';
import { P208, P334, P210, P212, P272, P376 } from './pompage.js';
import { P218, P220, P270, P238, P240 } from './organes.js';
import { P232, P382, P384 } from './coffrets.js';


/** Vue de la machine entière : mêmes formes, moins de facettes ; la qualité d'avant est rétablie. */
const leger = (b) => (api, o = {}) => {
  if (!o.ensemble) return b(api, o);
  const q = S.setQuality(0.4);
  try { return b(api, o); } finally { S.setQuality(q); }
};
const tous = (l) => Object.fromEntries(Object.entries(l).map(([k, b]) => [k, leger(b)]));

/** Version à roues : groupe couché, pompes vers l'avant (+X), pattes en bas ; pièces, éclatement et prises tournés ensemble. */
const Q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 1, 0)));
const couche = (b) => (api, o) => {
  const tourner = (x) => { x.position.applyQuaternion(Q); x.quaternion.premultiply(Q); return x; }, v = (a) => new THREE.Vector3(...a).applyQuaternion(Q).toArray();
  const r = b({ ...api, part: (ref, x, e, k) => api.part(ref, tourner(x), e && v(e), k), add: (x) => api.add(tourner(x)) }, o);
  for (const p of Object.values(r.view.prises)) { p.p.applyQuaternion(Q); p.d.applyQuaternion(Q); }
  return r;
};

export const tvk = tous({ P198, P200, P202, P208, P210, P212, P218, P220, P232, P238, P240, P270, P272, P382, P384 });
export const std = tous({ P334: couche(P334), P336: P210, P374: P384, P376: couche(P376) });
