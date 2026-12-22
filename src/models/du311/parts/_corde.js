// Tracé d'un boyau par équilibre d'une latte pesante : flexion, poids, longueur imposée, courbure bornée, contacts.
// Un boyau à tresse d'acier se tient tout seul sur 30 à 50 cm (il fait des arceaux, il ne pend pas comme une chaîne) :
// la corde de src/refonte/_commun/raccords.js, plus molle, cassait à la sortie des douilles sur les tracés courts.
// Calcul long (ADMM), fait une fois par src/models/du311/cuire-traces.mjs ; la page n'emploie que _traces.js.
import * as THREE from 'three';

const V = (p) => (p.isVector3 ? p.clone() : new THREE.Vector3(...p));

/** Points de départ : les deux bouts tenus droits dans leur douille, puis les points de passage. */
export function depart(a, b, r, via = []) {
  const t = 3.6 * r;
  return new THREE.CatmullRomCurve3([V(a.p), V(a.p).addScaledVector(a.d, t), ...via.map(V), V(b.p).addScaledVector(b.d, t), V(b.p)], false, 'centripetal');
}

/**
 * a, b : { p, d } (début du boyau dans sa douille, direction) ; r rayon ; via : points de passage (tracé de départ, pas des
 * colliers) ; long : longueur imposée (m), sinon longueur du départ × mou ; raideur : 1 = tresse d'acier, 0,3 = boyau de
 * caoutchouc ; courbe : rayon de courbure minimal, en r ; tenus : [[point, ...]] points tenus (sangles, colliers) ;
 * contact(p, R, i) : plans [{ c, n }] à moins de R du nœud i (n vers le boyau) ; bas : vecteur de la pesanteur.
 */
export function latte(a, b, r, o = {}) {
  const L0 = o.long || depart(a, b, r, o.via).getLength() * (o.mou ?? 1.02), R0 = o.courbe ?? 9;
  // Longueur demandée d'abord ; si la courbure bornée ne tient pas dans cette longueur, un peu plus long, puis plus serré.
  const essais = [1, 1.05, 1.1, 1.16, 1.23, 1.3].map((k) => [k, R0]).concat([1.05, 1.16, 1.3].map((k) => [k, R0 * 0.8]), [1.05, 1.2].map((k) => [k, R0 * 0.62]), [[1.1, R0 * 0.48]]);
  let mieux = null;
  for (const [k, R] of o.unique ? essais.slice(0, 1) : essais) {
    const p = equilibre(a, b, r, { ...o, long: L0 * k, courbe: R });
    let e = 0, cm = 1e9; const h = (L0 * k) / (p.length - 1);
    for (let i = 1; i < p.length; i++) {
      e = Math.max(e, Math.abs(p[i].distanceTo(p[i - 1]) / h - 1));
      if (i < p.length - 1) cm = Math.min(cm, h * h / Math.max(1e-9, p[i - 1].clone().add(p[i + 1]).addScaledVector(p[i], -2).length()));
    }
    const note = Math.max(0, e - 0.02) + Math.max(0, 0.93 - cm / (R * r)) + (p.bouge > 0.002 ? 0.05 : 0);
    if (!mieux || note < mieux.note - 0.02) mieux = Object.assign(p, { note, k, R: cm / r, etire: e });
    if (note === 0) break;
  }
  return mieux;
}

function equilibre(a, b, r, { via = [], long: L, raideur = 1, courbe = 9, tours = 4000, contact = null, bas = [0, -1, 0], pas = Math.max(0.01, 1.15 * r), tenus = [], jeu = 0.0008 } = {}) {
  const c = depart(a, b, r, via);
  const n = Math.max(16, Math.min(200, Math.round(L / pas))), h = L / n;
  const P = c.getSpacedPoints(n), X = [0, 1, 2].map((k) => Float64Array.from(P, (q) => q.getComponent(k)));
  const ka = Math.max(1, Math.ceil((3.6 * r) / h)), fixe = new Uint8Array(n + 1);
  for (let j = 0; j <= ka; j++) {
    const u = V(a.p).addScaledVector(a.d, h * j), w = V(b.p).addScaledVector(b.d, h * j);
    for (let k = 0; k < 3; k++) { X[k][j] = u.getComponent(k); X[k][n - j] = w.getComponent(k); }
    fixe[j] = fixe[n - j] = 1;
  }
  for (const q of tenus.map(V)) {
    let i = 0, m = 1e9;
    for (let j = 0; j <= n; j++) { const e = Math.hypot(X[0][j] - q.x, X[1][j] - q.y, X[2][j] - q.z); if (e < m && !fixe[j]) { m = e; i = j; } }
    for (let k = 0; k < 3; k++) X[k][i] = q.getComponent(k);
    fixe[i] = 1;
  }
  // Longueur caractéristique (raideur / poids)^(1/3) : 0,5 m pour un 3/4 po à deux tresses.
  const lc = 0.5 * Math.sqrt(r / 0.015) * Math.cbrt(raideur), kb = (lc / h) ** 3, g = h;
  const rs = kb * 3 * ((2 * Math.PI * h) / Math.max(0.25, L / 4)) ** 2, rb = kb, rc = kb * 0.3, qmax = (h * h) / (courbe * r);
  const z = (m) => [0, 1, 2].map(() => new Float64Array(m));
  const us = z(n), ub = z(n + 1), uc = z(n + 1), zs = z(n), zb = z(n + 1), zc = z(n + 1), plans = new Array(n + 1).fill(null);
  const A0 = new Float64Array(n + 1), A1 = new Float64Array(n + 1), A2 = new Float64Array(n + 1), l1 = new Float64Array(n + 1), l2 = new Float64Array(n + 1), dd = new Float64Array(n + 1), B = z(n + 1), W = new Float64Array(n + 1);
  const Q = new THREE.Vector3(), pmax = 0.22 * r;
  let avant = null;
  for (let t = 0; t < tours; t++) {
    if (t === tours - 300) avant = X.map((x) => Float64Array.from(x));
    if (contact && t % (t < 900 ? 3 : 12) === 0) for (let i = 0; i <= n; i++) if (!fixe[i]) {
      const l = contact(Q.set(X[0][i], X[1][i], X[2][i]), r * 1.35 + jeu, i);
      if (l && l.length) plans[i] = l; else if (plans[i]) { plans[i] = null; for (let k = 0; k < 3; k++) uc[k][i] = 0; }
    }
    // Variables séparées : segments de longueur h, courbure bornée, contacts.
    for (let i = 0; i < n; i++) {
      let s = 0; for (let k = 0; k < 3; k++) { const v = X[k][i + 1] - X[k][i] + us[k][i]; zs[k][i] = v; s += v * v; }
      s = h / (Math.sqrt(s) || 1); for (let k = 0; k < 3; k++) zs[k][i] *= s;
    }
    for (let i = 1; i < n; i++) {
      let s = 0; for (let k = 0; k < 3; k++) { const v = X[k][i - 1] - 2 * X[k][i] + X[k][i + 1] + ub[k][i]; zb[k][i] = v; s += v * v; }
      s = Math.sqrt(s); if (s > qmax) for (let k = 0; k < 3; k++) zb[k][i] *= qmax / s;
    }
    for (let i = 0; i <= n; i++) if (plans[i]) {
      for (let k = 0; k < 3; k++) zc[k][i] = X[k][i] + uc[k][i];
      for (let e = 0; e < 3; e++) for (const q of plans[i]) {
        const s = (zc[0][i] - q.c.x) * q.n.x + (zc[1][i] - q.c.y) * q.n.y + (zc[2][i] - q.c.z) * q.n.z - (r + jeu);
        if (s < 0) { zc[0][i] -= s * q.n.x; zc[1][i] -= s * q.n.y; zc[2][i] -= s * q.n.z; }
      }
    }
    if (t) {
      for (let k = 0; k < 3; k++) {
        for (let i = 0; i < n; i++) us[k][i] += X[k][i + 1] - X[k][i] - zs[k][i];
        for (let i = 1; i < n; i++) ub[k][i] += X[k][i - 1] - 2 * X[k][i] + X[k][i + 1] - zb[k][i];
        for (let i = 0; i <= n; i++) if (plans[i]) uc[k][i] += X[k][i] - zc[k][i];
      }
    }
    // Système à cinq diagonales : nœuds tenus éliminés.
    A0.fill(0); A1.fill(0); A2.fill(0); for (let k = 0; k < 3; k++) B[k].fill(0);
    const met = (i, j, v) => {
      if (fixe[i]) return;
      if (fixe[j]) { for (let k = 0; k < 3; k++) B[k][i] -= v * X[k][j]; return; }
      if (i === j) A0[i] += v; else if (i === j + 1) A1[i] += v; else if (i === j + 2) A2[i] += v;
    };
    for (let i = 0; i < n; i++) {
      met(i, i, rs); met(i + 1, i + 1, rs); met(i + 1, i, -rs); met(i, i + 1, -rs);
      for (let k = 0; k < 3; k++) { const v = rs * (zs[k][i] - us[k][i]); B[k][i] -= v; B[k][i + 1] += v; }
    }
    const w3 = [1, -2, 1];
    for (let i = 1; i < n; i++) {
      for (let e = 0; e < 3; e++) for (let f = 0; f < 3; f++) met(i - 1 + e, i - 1 + f, (kb + rb) * w3[e] * w3[f]);
      for (let k = 0; k < 3; k++) { const v = rb * (zb[k][i] - ub[k][i]); B[k][i - 1] += v; B[k][i] -= 2 * v; B[k][i + 1] += v; }
    }
    for (let i = 0; i <= n; i++) if (!fixe[i]) {
      for (let k = 0; k < 3; k++) B[k][i] += g * bas[k];
      if (plans[i]) { A0[i] += rc; for (let k = 0; k < 3; k++) B[k][i] += rc * (zc[k][i] - uc[k][i]); }
    }
    for (let i = 0; i <= n; i++) {
      if (fixe[i]) { dd[i] = 1; l1[i] = l2[i] = 0; continue; }
      l2[i] = i > 1 && !fixe[i - 2] ? A2[i] / dd[i - 2] : 0;
      l1[i] = i > 0 && !fixe[i - 1] ? (A1[i] - l2[i] * dd[i - 2] * l1[i - 1]) / dd[i - 1] : 0;
      dd[i] = A0[i] - (i > 0 ? l1[i] * l1[i] * dd[i - 1] : 0) - (i > 1 ? l2[i] * l2[i] * dd[i - 2] : 0);
    }
    const N = [];
    for (let k = 0; k < 3; k++) {
      const y = B[k];
      for (let i = 0; i <= n; i++) if (!fixe[i]) W[i] = y[i] - (i > 0 ? l1[i] * W[i - 1] : 0) - (i > 1 ? l2[i] * W[i - 2] : 0); else W[i] = 0;
      for (let i = n; i >= 0; i--) if (!fixe[i]) W[i] = W[i] / dd[i] - (i < n ? l1[i + 1] * W[i + 1] : 0) - (i < n - 1 ? l2[i + 2] * W[i + 2] : 0); else W[i] = 0;
      N.push(Float64Array.from(W));
    }
    for (let i = 0; i <= n; i++) if (!fixe[i]) {
      const e = Math.hypot(N[0][i] - X[0][i], N[1][i] - X[1][i], N[2][i] - X[2][i]), s = e > pmax ? pmax / e : 1;
      for (let k = 0; k < 3; k++) X[k][i] += (N[k][i] - X[k][i]) * s;
    }
  }
  const s = P.map((q, i) => new THREE.Vector3(X[0][i], X[1][i], X[2][i]));
  s.bouge = avant ? Math.max(...s.map((q, i) => Math.hypot(q.x - avant[0][i], q.y - avant[1][i], q.z - avant[2][i]))) : 0;
  return s;
}
