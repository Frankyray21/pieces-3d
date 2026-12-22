// Moteur de tracé des boyaux (outil de calcul, jamais chargé par le site) : chaque boyau est une corde lourde, un peu raide,
// encastrée dans ses deux douilles et laissée tomber sur les pièces du modèle, le sol, les raccords des autres et les boyaux déjà
// posés ; le rayon de courbure de chaque triplet de points est borné. Même méthode que scripts/cordes-cubex6200.mjs ; en plus : coudes, colliers,
// rayon plancher et choix de la longueur. Utilisé par boyaux.calcul.mjs (cubex5200-2500 et cubex-5200-cao).
//   boyau : { nom, r, a, b, via: [point | { p, d } collier], mou, rayon, droit, poids, raide, tours, sol, lache }
//     (lache 0 : bien tendu entre deux colliers, hors de la portée la plus longue)
//   options : bout(h, 'a' | 'b') → { p, d } de la douille ; appui(q, r, h) : appui propre au modèle (tôle mince)
import * as THREE from 'three';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

// ------------------------------------------------ nuage de points des surfaces (un point par case de 8 mm)
const CASE = 0.05, PAS = 0.012, cases = new Map();
const cle = (x, y, z) => Math.floor(x / CASE) * 1e6 + Math.floor(y / CASE) * 1e3 + Math.floor(z / CASE);
export const ajoute = (x, y, z, r = 0) => { const k = cle(x + 10, y + 1, z + 5); let l = cases.get(k); if (!l) cases.set(k, (l = [])); l.push(x, y, z, r); };
/** Échantillonne les surfaces visibles de root (un point par case de 8 mm) : f(x, y, z). */
function semer(root, f) {
  root.updateMatrixWorld(true);
  const vus = new Set(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), im = new THREE.Matrix4(), mw = new THREE.Matrix4();
  root.traverse((o) => {
    if (!o.isMesh) return;
    for (let q = o; q; q = q.parent) if (!q.visible) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, p = g.attributes.position;
    for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) {
      mw.copy(o.matrixWorld);
      if (o.isInstancedMesh) { o.getMatrixAt(k, im); mw.multiply(im); }
      for (let i = 0; i < p.count; i += 3) {
        a.fromBufferAttribute(p, i).applyMatrix4(mw); b.fromBufferAttribute(p, i + 1).applyMatrix4(mw); c.fromBufferAttribute(p, i + 2).applyMatrix4(mw);
        const n = Math.max(1, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / PAS));
        for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) {
          const s = u / n, t = v / n, w = 1 - s - t;
          const x = a.x * w + b.x * s + c.x * t, y = a.y * w + b.y * s + c.y * t, z = a.z * w + b.z * s + c.z * t;
          const q = Math.round((x + 5) * 125) * 4194304 + Math.round((y + 1) * 125) * 2048 + Math.round((z + 3) * 125);
          if (!vus.has(q)) { vus.add(q); f(x, y, z); }
        }
      }
    }
  });
}
/** Nuage des surfaces d'un modèle construit (root), gardé dans le fichier `cache` s'il est donné. */
export function nuage(construire, cache = process.env.NUAGE) {
  if (cache && existsSync(cache)) {
    const b = readFileSync(cache), f = new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4);
    for (let i = 0; i < f.length; i += 3) ajoute(f[i], f[i + 1], f[i + 2]);
    return;
  }
  const garde = [];
  semer(construire(), (x, y, z) => { ajoute(x, y, z); garde.push(x, y, z); });
  if (cache) writeFileSync(cache, Buffer.from(new Float32Array(garde).buffer));
}
/** Raccords de toute la liste : obstacles pour tous les boyaux, sauf celui qui les porte (h.rang). */
const embouts = new Map();
function semerEmbouts(liste, bout) {
  liste.forEach((h, n) => {
    h.rang = n;
    for (const c of ['a', 'b']) semer(bout(h, c).objet, (x, y, z) => { const k = cle(x + 10, y + 1, z + 5); let l = embouts.get(k); if (!l) embouts.set(k, (l = [])); l.push(x, y, z, n); });
  });
}

/** Repousse le point q (rayon r) du boyau `rang` hors du point de surface le plus enfoncé ; rend l'enfoncement. */
function pousser(q, r, rang) {
  let bx = 0, by = 0, bz = 0, max = 0;
  const X = q.x + 10, Y = q.y + 1, Z = q.z + 5;
  const essai = (x, y, z, R) => {
    const dx = q.x - x, dy = q.y - y, dz = q.z - z, d2 = dx * dx + dy * dy + dz * dz;
    if (d2 >= R * R) return;
    const d = Math.sqrt(d2);
    if (d > 1e-6 && R - d > max) { max = R - d; bx = dx / d; by = dy / d; bz = dz / d; }
  };
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
    const c = cle(X + i * CASE, Y + j * CASE, Z + k * CASE), l = cases.get(c), e = embouts.get(c);
    if (l) for (let s = 0; s < l.length; s += 4) essai(l[s], l[s + 1], l[s + 2], r + l[s + 3] + 0.002);
    if (e) for (let s = 0; s < e.length; s += 4) if (e[s + 3] !== rang) essai(e[s], e[s + 1], e[s + 2], r + 0.002);
  }
  if (max) { const m = Math.min(max, 0.02); q.x += bx * m; q.y += by * m; q.z += bz * m; }
  return max;
}

const V = (p) => (p.isVector3 ? p.clone() : new THREE.Vector3(...p));
/** Corde d'un boyau h, de longueur `mou` fois celle du tracé de départ : points de la douille a à la douille b. */
function corde(h, mou, { bout, appui = () => {} }) {
  const { r, via = [], sol = 0, raide = 0.5 } = h;
  const A = bout(h, 'a'), Z = bout(h, 'b');
  const at = (P, s) => P.p.clone().addScaledVector(P.d, s), droit = (h.droit ?? 5) * r; // la douille, puis un peu de raideur
  // Tracé de départ : bouts, points de passage et colliers dans l'ordre de `via` ({ p, d } = collier).
  const pts = via.map((p) => (p.p ? V(p.p) : V(p)));
  const guide = new THREE.CatmullRomCurve3([at(A, droit), ...pts, at(Z, droit)], false, 'centripetal');
  const Lg = guide.getLength(), l0 = Math.min(0.036, Math.max(0.018, r * 2.2)), N = Math.max(6, Math.ceil(Lg / l0)), l = Lg / N;
  const q = guide.getSpacedPoints(N), v = q.map(() => new THREE.Vector3()), fixes = new Uint8Array(N + 1); fixes[0] = fixes[N] = 1;
  for (const c of via.filter((p) => p.p)) {
    let k = 1, m = 1e9; q.forEach((p, i) => { const e = p.distanceTo(V(c.p)); if (!fixes[i] && e < m) { m = e; k = i; } });
    const d = V(c.d).normalize(); for (const s of [-1, 0, 1]) if (k + s > 0 && k + s < N) { q[k + s].copy(V(c.p)).addScaledVector(d, s * l); fixes[k + s] = 1; }
  }
  // Le mou va à la plus longue portée libre. Ailleurs, entre deux colliers voisins, la longueur du tracé de départ n'est
  // qu'un maximum : le boyau y prend la longueur qu'il faut, sans faire de vagues.
  const long = new Float64Array(N).fill(l), noeuds = [...fixes.keys()].filter((i) => fixes[i]); let pd = 0, pf = N;
  for (let i = 1, m = 0; i < noeuds.length; i++) if (noeuds[i] - noeuds[i - 1] > m) { m = noeuds[i] - noeuds[i - 1]; [pd, pf] = [noeuds[i - 1], noeuds[i]]; }
  for (let i = pd; i < pf; i++) long[i] = l * mou;
    const f0 = at(A, droit - l), f1 = at(Z, droit - l), pt = (i) => (i < 0 ? f0 : i > N ? f1 : q[i]);
  const d = new THREE.Vector3(), e = new THREE.Vector3(), Rm = h.rayon || r * 9;
  const fleche = (l * l) / (2 * Rm);
  const T = h.tours || 420;
  for (let t = 0; t < T; t++) {
    const av = q.map((x) => x.clone());
    // Les derniers tours se font sans élan ni poids : la corde finit de respecter son rayon et ses appuis.
    if (t < T - 90) for (let i = 1; i < N; i++) if (!fixes[i]) { v[i].y -= 0.0006 * (h.poids ?? 1); v[i].multiplyScalar(0.93); q[i].add(v[i]); }
    for (let it = 0; it < 16; it++) {
      for (let i = 0; i <= N; i++) { // raideur : vers le milieu des voisins
        d.addVectors(pt(i - 1), pt(i + 1)).multiplyScalar(0.5).sub(q[i]);
        const k = raide * (i < 5 || i > N - 5 ? 0.45 : 0.12);
        if (!fixes[i]) q[i].addScaledVector(d, k);
        if (i > 0 && !fixes[i - 1]) q[i - 1].addScaledVector(d, -k / 2);
        if (i < N && !fixes[i + 1]) q[i + 1].addScaledVector(d, -k / 2);
      }
      for (let i = 0; i < N; i++) { // chaînons de longueur fixe
        e.subVectors(q[i + 1], q[i]); const len = e.length() || 1e-6, m = ((len - long[i]) / len) * (len < long[i] && (i < pd || i >= pf) ? h.lache ?? 0.04 : 1), wa = fixes[i] ? 0 : 1, wb = fixes[i + 1] ? 0 : 1;
        if (!(wa + wb)) continue;
        q[i].addScaledVector(e, (m * wa) / (wa + wb)); q[i + 1].addScaledVector(e, (-m * wb) / (wa + wb));
      }
      for (const ordre of [0, 1]) for (let j = 0; j <= N; j++) { // rayon de courbure plancher : flèche de chaque triplet bornée
        const i = ordre ? N - j : j, u = pt(i - 1), w = pt(i + 1);
        d.addVectors(u, w).multiplyScalar(0.5).sub(q[i]); const f = d.length(); if (f <= fleche) continue;
        const m0 = fixes[i] ? 0 : 1, m1 = i < 1 || fixes[i - 1] ? 0 : 1, m2 = i > N - 1 || fixes[i + 1] ? 0 : 1, som = m0 + (m1 + m2) / 4; if (!som) continue;
        const c = (f - fleche) / f / som;
        if (m0) q[i].addScaledVector(d, c); if (m1) u.addScaledVector(d, -c / 2); if (m2) w.addScaledVector(d, -c / 2);
      }
      if (it % 4 === 3) for (let i = 1; i < N; i++) if (!fixes[i]) { pousser(q[i], r, h.rang); appui(q[i], r, h); if (q[i].y < sol + r) q[i].y = sol + r; }
    }
    for (let i = 1; i < N; i++) { v[i].subVectors(q[i], av[i]); const s = v[i].length(); if (s > 0.02) v[i].multiplyScalar(0.02 / s); }
  }
  // Finition : points réespacés régulièrement, puis lissage léger sous les mêmes contraintes de rayon et d'appui.
  let p = new THREE.CatmullRomCurve3(q, false, 'centripetal'); const Lp = p.getLength(), n = Math.max(6, Math.ceil(Lp / l0)), lp = Lp / n, fl = (lp * lp) / (2 * Rm);
  p = p.getSpacedPoints(n); p = [at(A, droit - lp), ...p, at(Z, droit - lp)]; // p[1] et p[n + 1] : sorties des douilles, fixes
  const libre = (i) => i > 1 && i < n + 1;
  for (let it = 0; it < 220; it++) {
    for (let i = 1; i <= n + 1; i++) {
      d.addVectors(p[i - 1], p[i + 1]).multiplyScalar(0.5).sub(p[i]); const f = d.length(), k = 0.05 + (f > fl ? 0.6 * (1 - fl / f) : 0);
      if (libre(i)) p[i].addScaledVector(d, k); if (libre(i - 1)) p[i - 1].addScaledVector(d, -k / 2); if (libre(i + 1)) p[i + 1].addScaledVector(d, -k / 2);
    }
    if (it % 2) for (let i = 2; i <= n; i++) { pousser(p[i], r, h.rang); appui(p[i], r, h); if (p[i].y < sol + r) p[i].y = sol + r; }
  }
  // Rayon mini, enfoncement restant.
  let courb = 1e9, touche = 0, ouC = p[1], ouT = p[1], L = 2 * droit;
  const f = new THREE.Vector3();
  for (let i = 1; i <= n + 1; i++) { d.subVectors(p[i], p[i - 1]); e.subVectors(p[i + 1], p[i]); const an = d.angleTo(e), R = (d.length() + e.length()) / 2 / Math.max(an, 1e-4); if (i <= n) L += e.length(); if (R < courb) { courb = R; ouC = p[i]; } }
  for (let i = 3; i < n; i++) { const t = pousser(f.copy(p[i]), r, h.rang); if (t > touche) { touche = t; ouT = p[i]; } }
  const s = [at(A, 0), at(A, droit * 0.55), ...p.slice(1, -1), at(Z, droit * 0.55), at(Z, 0)].map((o) => o.toArray().map((x) => +x.toFixed(4)));
  return { s, L, rayon: courb / r, touche: touche * 1000, note: Math.min(courb / r, 9) - Math.max(0, touche * 1000 - 2) * 0.7, mou, ouC, ouT };
}
/** Longueur choisie : la première qui respecte le rayon de courbure sans rien traverser, sinon la meilleure. */
export function poser(h, o) {
  let m = null;
  for (const mou of h.mou ? [].concat(h.mou) : [1.0, 1.02, 0.98, 1.05, 0.96, 1.09, 0.93, 1.14]) { const c = corde(h, mou, o); if (!m || c.note > m.note + 0.05) m = c; if (m.note >= 8) break; }
  const y = m.s.map((o) => o[1]), en = (o) => ` à ${o.toArray().map((x) => x.toFixed(2)).join(' ')}`;
  console.log(`${h.nom.padEnd(22)} L ${m.L.toFixed(2)} m (× ${m.mou}), y ${Math.min(...y).toFixed(2)} à ${Math.max(...y).toFixed(2)}, rayon mini ${m.rayon.toFixed(1)} r${m.rayon < 5 ? ` <<${en(m.ouC)}` : ''}, enfoncé ${m.touche.toFixed(0)} mm${m.touche > 5 ? ` **${en(m.ouT)}` : ''}`);
  return m.s;
}

/** Pose les boyaux de `liste` dans l'ordre (chacun évite les précédents) ; `refaire(nom)` : sinon, tracé repris de `anciens`. */
export function poserTout(liste, { anciens = {}, refaire = () => true, ...o }) {
  const cordes = {};
  semerEmbouts(liste, o.bout);
  for (const h of liste) {
    const p = !refaire(h.nom) && anciens[h.nom] ? anciens[h.nom] : poser(h, o);
    cordes[h.nom] = p;
    for (let i = 2; i < p.length - 2; i++) { ajoute(...p[i], h.r); if (i + 1 < p.length - 2) ajoute(...p[i].map((x, k) => (x + p[i + 1][k]) / 2), h.r); }
  }
  return cordes;
}

/** Texte du module généré. */
export const module = (cordes, repere) => `// Généré par boyaux.calcul.mjs — ne pas modifier à la main. Points de l'âme de chaque boyau (m, repère ${repere}).\nexport const CORDES = {\n${Object.entries(cordes).map(([n, p]) => `  ${JSON.stringify(n)}: ${JSON.stringify(p)},`).join('\n')}\n};\n`;
