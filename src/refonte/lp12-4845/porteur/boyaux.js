// Boyaux entre la cassette, le bras et la tête de rotation, en transport (ch = null) et en position de forage
// (ch = chaine()). Le plan des liaisons est dans boyaux-plan.js ; les tracés, calculés d'avance contre toutes les pièces de la
// machine (boyaux-calcul.mjs), sont dans traces-tete.js et se recalent ici sur les orifices réels.
import { G, S, THREE } from '../commun.js';
import { liaisons, bouts, GAINE } from './boyaux-plan.js';
import { TRACES } from './traces-tete.js';
import { tube, gaineTressee, lien, alleger } from './boyaux-formes.js';

const V3 = THREE.Vector3, q0 = new THREE.Quaternion();
/** Recale un tracé : chaque bout suit son orifice (déplacement et rotation), l'écart s'efface sur 40 cm. */
function recaler({ a, b, p }, R) {
  const P = p.map((x) => new V3(...x)), s = [0]; for (let i = 1; i < P.length; i++) s.push(s[i - 1] + P[i].distanceTo(P[i - 1]));
  const L = s.at(-1), D = Math.min(0.4, L * 0.45), O = P.map((x) => x.clone()), v = new V3();
  for (const [t, r, dist] of [[a, R.a, (i) => s[i]], [b, R.b, (i) => L - s[i]]]) {
    const p0 = new V3(...t.slice(0, 3)), d0 = new V3(...t.slice(3)); if (p0.distanceTo(r.p) < 2e-5 && d0.angleTo(r.d) < 1e-3) continue;
    q0.setFromUnitVectors(d0, r.d);
    O.forEach((x, i) => { const w = Math.max(0, 1 - dist(i) / D), k = w * w * (3 - 2 * w); if (k) P[i].add(v.copy(x).sub(p0).applyQuaternion(q0).add(r.p).sub(x).multiplyScalar(k)); });
  }
  P[0].copy(R.a.p); P[P.length - 1].copy(R.b.p); return P;
}

export function boyauxBrasTete(ch) {
  const T = TRACES[ch ? 'F001' : 'P001'], g = G(), L = liaisons(ch), axes = []; g.userData.brasTete = true;
  for (const [n, l] of Object.entries(L)) {
    const t = T?.boyaux[n]; if (!t) continue;
    const R = bouts(l), P = recaler(t, R), m = tube(P, l.r), [id, nom, de, vers] = l.circuit;
    Object.assign(m.userData, { circuit: id, circuitLabel: nom, circuitFrom: de, circuitTo: vers });
    g.add(G(...[m, alleger(R.a.objet, l.r), alleger(R.b.objet, l.r, l.optB?.adapt !== false), l.plus].filter(Boolean))); axes.push({ n, P, r: l.r, fam: l.fam });
  }
  if (T) {
    const A = T.couette.map((p) => new V3(...p)); g.add(gaineTressee(A, GAINE.r, GAINE.ep));
    for (const l of liensDe(T, A, axes, ch)) g.add(l);
  }
  return g;
}
/** Liens de plastique : avance et eau contre la couette, nappes du bras. */
function liensDe(T, A, axes, ch) {
  const o = [], R = GAINE.r + GAINE.ep, s = [0]; for (let i = 1; i < A.length; i++) s.push(s[i - 1] + A[i].distanceTo(A[i - 1]));
  const ici = (P, u) => { let i = 1, c = 0; while (i < P.length - 1 && c + P[i].distanceTo(P[i - 1]) < u) c += P[i].distanceTo(P[i++ - 1]); const d = P[i].clone().sub(P[i - 1]), l = d.length() || 1; return { p: P[i - 1].clone().addScaledVector(d, (u - c) / l), d: d.normalize() }; };
  for (const f of ch ? [0.12, 0.27, 0.41, 0.52, 0.66, 0.78] : [0.12, 0.26, 0.4, 0.54, 0.68]) { const c = ici(A, f * s.at(-1)); o.push(lien(c.p, c.d, [{ P: A, r: R }, ...axes.filter((x) => ['avance', 'eau'].includes(x.fam))], R + 0.05)); }
  const nappes = {}; for (const x of axes) if (!['tete', 'avance', 'eau', 'frein'].includes(x.fam)) (nappes[x.fam] ||= []).push(x);
  for (const l of Object.values(nappes)) { let n = 0; const a = l[0]; let long = 0; for (let i = 1; i < a.P.length; i++) long += a.P[i].distanceTo(a.P[i - 1]); for (let u = 0.3; u < long - 0.25; u += 0.42) { const c = ici(a.P, u), x = lien(c.p, c.d, l, 0.07); if (x) { o.push(x); n++; } } }
  return o.filter(Boolean);
}
