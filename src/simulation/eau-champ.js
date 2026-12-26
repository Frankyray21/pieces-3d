// Écoulement de l'eau de forage (drilling fluid) dans un passage de révolution, calculé une seule fois au chargement
// d'après la vraie forme du vide entre les pièces (vue « Tête », eau-tete.js).
//
// Demande de François (2026-12-21) : « améliore animation de l'eau qui circule a aussi aspect éducatif ». L'eau doit
// remplir tout le passage, tourner en douceur dans les coudes et aller plus vite là où c'est étroit. Au lieu de rubans
// tracés à la main, on part des pièces (polygones pleins dans le demi-plan x, r) et on résout l'écoulement d'un fluide
// parfait (potentiel φ, volumes finis de révolution, système bande résolu d'un coup) : les lignes de courant épousent
// les pièces d'elles-mêmes.
//
// On en tire, pour chaque point du demi-plan (texture) : d, distance à la paroi (m, > 0 dans l'eau) ; tau, temps de
// parcours (s) depuis l'entrée, le même sur toute la section du passage (un front y reste droit) ; v, place en travers du
// courant (0 du côté de l'axe, 1 du côté de la paroi du dehors) ; vie, part du courant (0 : eau qui dort dans un recoin,
// 1 : plein courant). Et le trajet, le long du milieu du courant : x, r, largeur du passage, vitesse.
import * as THREE from 'three';

const borne = (v, a, b) => Math.max(a, Math.min(b, v));

/**
 * solides : polygones fermés [[x, r], …] (m) ; barrages : [x0, x1, r0, r1] où il y a de l'eau, mais où elle ne passe pas
 * (pièces qui se touchent) ; freins : [x0, x1, r0, r1, k] passage gêné (k : 0 → 1), par exemple entre les spires d'un ressort ;
 * poreux : [polygone, k] pièce plate que l'eau contourne (un verrou : elle passe sur ses côtés, devant et derrière la coupe).
 * L'eau entre en x1 et sort en x0 (x0 < x1). rMax : haut de la grille ; pas : côté d'une case (m). duree : temps de
 * parcours (s) entre les abscisses entree et sortie (vitesses adoucies : le vrai rapport, jusqu'à 18 fois,
 * ferait des traînées trop rapides ; ici 2,6 fois au plus : valeur non validée, à l'œil).
 */
export function* champEau({ solides, barrages = [], freins = [], poreux = [], x0, x1, rMax, pas, entree, sortie, duree = 6 }) {
  const nx = Math.ceil((x1 - x0) / pas), nr = Math.ceil(rMax / pas), N = nx * nr;
  const X = (i) => x0 + (i + 0.5) * pas, R = (j) => (j + 0.5) * pas;
  const boite = (p) => {
    const xs = p.map((q) => q[0]), rs = p.map((q) => q[1]);
    return { p, a: Math.min(...xs), b: Math.max(...xs), c: Math.min(...rs), d: Math.max(...rs) };
  };
  const polys = solides.map(boite);
  const plein = (x, r, l = polys) => {
    for (const { p, a, b, c, d } of l) {
      if (x < a || x > b || r < c || r > d) continue;
      let dans = false;
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        const [xi, ri] = p[i], [xj, rj] = p[j];
        if ((ri > r) !== (rj > r) && x < ((xj - xi) * (r - ri)) / (rj - ri) + xi) dans = !dans;
      }
      if (dans) return true;
    }
    return false;
  };
  // ---------------- cases mouillées, reliées à l'entrée
  const eau = new Uint8Array(N), k = new Float32Array(N);
  for (let i = 0; i < nx; i++) { if (i % 40 === 0) yield; for (let j = 0; j < nr; j++) if (!plein(X(i), R(j))) eau[i * nr + j] = 1; } // (yield : la main est rendue au navigateur, tete-etale.js)
  const file = [];
  for (let j = 0; j < nr; j++) if (eau[(nx - 1) * nr + j]) { eau[(nx - 1) * nr + j] = 2; file.push((nx - 1) * nr + j); }
  while (file.length) {
    const n = file.pop(), j = n % nr;
    for (const m of [n - nr, n + nr, j > 0 ? n - 1 : -1, j < nr - 1 ? n + 1 : -1]) if (m >= 0 && m < N && eau[m] === 1) { eau[m] = 2; file.push(m); }
  }
  for (let n = 0; n < N; n++) { eau[n] = eau[n] === 2 ? 1 : 0; k[n] = eau[n]; }
  const zone = ([a, b, c, d], f) => {
    for (let i = Math.max(0, Math.ceil((a - x0) / pas - 0.5)); i < nx && X(i) <= b; i++) for (let j = Math.max(0, Math.ceil(c / pas - 0.5)); j < nr && R(j) <= d; j++) f(i * nr + j);
  };
  for (const z of barrages) zone(z, (n) => { k[n] = 0; });
  for (const z of freins) zone(z, (n) => { k[n] *= z[4]; });
  const sous = new Int16Array(nx).fill(-1); // sous une pièce poreuse (du côté de l'axe) : le milieu du courant passe de l'autre côté, le long de son dos
  for (const [p, f] of poreux) {
    const q = boite(p), l = [q];
    zone([q.a, q.b, q.c, q.d], (n) => { const i = (n / nr) | 0, j = n % nr; if (plein(X(i), R(j), l)) { k[n] *= f; if (sous[i] < 0) sous[i] = j; } });
  }

  // ---------------- potentiel : ∇·(r k ∇φ) = 0, φ = 1 à l'entrée, 0 à la sortie, rien à travers les parois
  const g = (a, b) => (a > 0 && b > 0 ? (2 * a * b) / (a + b) : 0);
  const lb = nr + 1, L = new Float64Array(N * lb), phi = new Float64Array(N), deb = new Int32Array(N);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nr; j++) {
    const n = i * nr + j;
    deb[n] = n;
    if (!k[n]) { L[n * lb] = 1; continue; }
    if (i === 0 || i === nx - 1) { L[n * lb] = 1; phi[n] = i ? 1 : 0; continue; }
    let diag = 1e-9;
    const voisin = (m, c) => {
      if (!c) return;
      diag += c;
      const im = (m / nr) | 0;
      if (im === nx - 1) phi[n] += c; // (paroi d'entrée : φ = 1)
      else if (im > 0 && m < n) { L[n * lb + (n - m)] = -c; if (m < deb[n]) deb[n] = m; }
    };
    voisin(n - nr, (j + 0.5) * g(k[n], k[n - nr]));
    voisin(n + nr, (j + 0.5) * g(k[n], k[n + nr]));
    if (j > 0) voisin(n - 1, j * g(k[n], k[n - 1]));
    if (j < nr - 1) voisin(n + 1, (j + 1) * g(k[n], k[n + 1]));
    L[n * lb] = diag;
  }
  // Cholesky dans l'enveloppe de la bande, puis descente et remontée
  for (let i = 0; i < N; i++) {
    if (i % 1500 === 0) yield;
    const di = deb[i], bi = i * lb + i;
    for (let j = di; j <= i; j++) {
      const bj = j * lb + j;
      let s = L[bi - j];
      for (let m = Math.max(di, deb[j]); m < j; m++) s -= L[bi - m] * L[bj - m];
      L[bi - j] = j === i ? Math.sqrt(Math.max(s, 1e-12)) : s / L[bj - j];
    }
  }
  for (let i = 0; i < N; i++) { let s = phi[i]; for (let m = deb[i]; m < i; m++) s -= L[i * lb + i - m] * phi[m]; phi[i] = s / L[i * lb]; }
  for (let i = N - 1; i >= 0; i--) { phi[i] /= L[i * lb]; const p = phi[i]; for (let m = deb[i]; m < i; m++) phi[m] -= L[i * lb + i - m] * p; }

  yield;
  // ---------------- débits : v (fonction de courant), vitesse de chaque case
  const fx = new Float64Array(N), v = new Float32Array(N), ux = new Float32Array(N), ur = new Float32Array(N); // fx : débit entre i et i + 1
  for (let i = 0; i < nx - 1; i++) for (let j = 0; j < nr; j++) { const n = i * nr + j; fx[n] = (j + 0.5) * g(k[n], k[n + nr]) * (phi[n + nr] - phi[n]); }
  let Q = 0;
  for (let j = 0; j < nr; j++) Q += fx[(nx - 2) * nr + j];
  for (let i = 0; i < nx; i++) {
    let a = 0, b = 0;
    for (let j = 0; j < nr; j++) {
      const n = i * nr + j, f0 = i > 0 ? fx[n - nr] : fx[n], f1 = i < nx - 1 ? fx[n] : fx[n - nr];
      v[n] = borne((a + f0 / 2 + b + f1 / 2) / 2 / Q, 0, 1);
      a += f0; b += f1;
      ux[n] = (f0 + f1) / 2 / (j + 0.5);
      if (k[n]) ur[n] = ((j > 0 ? g(k[n], k[n - 1]) * (phi[n] - phi[n - 1]) : 0) + (j < nr - 1 ? g(k[n], k[n + 1]) * (phi[n + 1] - phi[n]) : 0)) / 2;
    }
  }
  // ---------------- temps de parcours : fonction de φ seulement (front perpendiculaire aux parois). Vitesse moyenne du
  // courant à chaque niveau de φ, pesée par le débit : les recoins où l'eau dort ne comptent pas.
  const vifs = [];
  for (let n = 0; n < N; n++) if (k[n] > 0.5 && ux[n] * ux[n] + ur[n] * ur[n] > 0) vifs.push(n);
  vifs.sort((a, b) => phi[b] - phi[a]);
  const etages = [];
  let e = null, phiHaut = phi[vifs[0]];
  for (let q = 0; q < vifs.length; q++) {
    const n = vifs[q], i = (n / nr) | 0, j = n % nr, u2 = ux[n] ** 2 + ur[n] ** 2, m = (j + 0.5) * u2;
    e ||= { m: 0, u: 0, x: 0, r: 0, c: 0, md: 0, xd: 0, rd: 0 };
    e.m += m; e.u += m * Math.sqrt(u2); e.x += m * X(i); e.r += m * R(j); e.c++;
    if (j >= sous[i]) { e.md += m; e.xd += m * X(i); e.rd += m * R(j); }
    const U = e.u / e.m, bas = q + 1 < vifs.length ? phi[vifs[q + 1]] : phi[n], ds = (phiHaut - bas) / U;
    if ((ds >= 2 && e.c >= 2) || q === vifs.length - 1) { const dos = e.md > 0.12 * e.m; etages.push({ phi: bas, U, x: dos ? e.xd / e.md : e.x / e.m, r: dos ? e.rd / e.md : e.r / e.m, ds }); phiHaut = bas; e = null; }
  }
  const lisser = (val, w) => etages.map((_, i) => { let s = 0, p = 0; for (let d = -w; d <= w; d++) { const o = etages[i + d]; if (!o) continue; const q = (w + 1 - Math.abs(d)) * Math.min(o.ds, 6); s += q * val(o); p += q; } return s / p; });
  const lU = lisser((o) => Math.log(o.U), 5), lx = lisser((o) => o.x, 2), lr = lisser((o) => o.r, 2);
  const Uref = Math.exp([...lU].sort((a, b) => a - b)[lU.length >> 1]);
  let t = 0;
  etages.forEach((o, i) => {
    const U = Math.exp(lU[i]);
    o.v = borne(Math.pow(U / Uref, 0.38), 0.6, 1.55);
    o.t0 = t; t += (o.ds * pas) / o.v; o.t = t;
    o.x = lx[i]; o.r = lr[i];
    o.larg = (Q / (U * (o.r / pas))) * pas; // largeur du passage dans le plan (m)
  });
  const tPhi = (p) => { // temps au niveau p (m / vitesse relative)
    let a = 0, b = etages.length - 1;
    while (a < b) { const m = (a + b) >> 1; if (etages[m].phi <= p) b = m; else a = m + 1; }
    const o = etages[a], h = a ? etages[a - 1].phi : phi[vifs[0]];
    return o.t0 + (o.t - o.t0) * borne(h > o.phi ? (h - p) / (h - o.phi) : 1, 0, 1);
  };
  const tX = (x) => { const o = etages.find((q) => q.x <= x) || etages[etages.length - 1]; return (o.t0 + o.t) / 2; };
  const s = duree / (tX(sortie) - tX(entree)), tE = tX(entree); // échelle : duree s de l'entrée à la sortie (tau = 0 à l'entrée)
  for (const o of etages) { o.t0 = (o.t0 - tE) * s; o.t = (o.t - tE) * s; o.v /= s; }

  yield;
  // ---------------- champs, prolongés de quelques cases dans l'acier (interpolation propre au bord)
  const tau = new Float32Array(N), vie = new Float32Array(N), bon = new Uint8Array(N);
  const uPhi = (p) => { let a = 0, b = etages.length - 1; while (a < b) { const m = (a + b) >> 1; if (etages[m].phi <= p) b = m; else a = m + 1; } return Math.exp(lU[a]); };
  for (let n = 0; n < N; n++) if (k[n] > 0) { tau[n] = tPhi(phi[n]); vie[n] = borne((Math.hypot(ux[n], ur[n]) / uPhi(phi[n])) * 1.25, 0, 1); bon[n] = 1; }
  for (let tour = 0; tour < 4; tour++) {
    const neufs = [];
    for (let i = 0; i < nx; i++) for (let j = 0; j < nr; j++) {
      const n = i * nr + j;
      if (bon[n]) continue;
      let a = 0, b = 0, c = 0;
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
        const ii = i + di, jj = j + dj, m = ii * nr + jj;
        if (ii >= 0 && ii < nx && jj >= 0 && jj < nr && bon[m]) { const w = di && dj ? 0.5 : 1; a += w * tau[m]; b += w * vie[m]; c += w; }
      }
      if (c) neufs.push([n, a / c, b / c]);
    }
    for (const [n, a, b] of neufs) { tau[n] = a; vie[n] = b; bon[n] = 1; }
  }
  // ---------------- distance à la paroi : morceaux d'arêtes qui touchent l'eau, sur quelques cases autour d'eux
  const PORTEE = 7, dist = new Float32Array(N).fill(PORTEE * pas);
  const mouille = (x, r) => {
    if (r < 0 || plein(x, r)) return false;
    const i = Math.floor((x - x0) / pas), j = Math.floor(r / pas);
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) { const ii = i + di, jj = j + dj; if (ii >= 0 && ii < nx && jj >= 0 && jj < nr && eau[ii * nr + jj]) return true; }
    return false;
  };
  for (const { p, a, b } of polys) {
    if (b < x0 || a > x1) continue;
    yield;
    for (let q = 0; q < p.length; q++) {
      if (q % 24 === 23) yield;
      let [xa, ra] = p[q], [xb, rb] = p[(q + 1) % p.length];
      const l = Math.hypot(xb - xa, rb - ra);
      if (l < 1e-9) continue;
      const nm = Math.ceil(l / pas), nn = [(-(rb - ra) / l) * 0.12 * pas, ((xb - xa) / l) * 0.12 * pas];
      for (let m = 0; m < nm; m++) {
        const u0 = m / nm, u1 = (m + 1) / nm, ax = xa + (xb - xa) * u0, ar = ra + (rb - ra) * u0, bx = xa + (xb - xa) * u1, br = ra + (rb - ra) * u1, cx = (ax + bx) / 2, cr = (ar + br) / 2;
        if (cr < 0.3 * pas || cx < x0 || cx > x1) continue;
        if (mouille(cx + nn[0], cr + nn[1]) === mouille(cx - nn[0], cr - nn[1])) continue; // (arête cachée dans l'acier)
        const ic = Math.floor((cx - x0) / pas), jc = Math.floor(cr / pas), l2 = (bx - ax) ** 2 + (br - ar) ** 2;
        for (let i = Math.max(0, ic - PORTEE); i <= Math.min(nx - 1, ic + PORTEE); i++) for (let j = Math.max(0, jc - PORTEE); j <= Math.min(nr - 1, jc + PORTEE); j++) {
          const px = X(i), pr = R(j), w = borne(((px - ax) * (bx - ax) + (pr - ar) * (br - ar)) / l2, 0, 1);
          const d = Math.hypot(px - ax - w * (bx - ax), pr - ar - w * (br - ar));
          if (d < dist[i * nr + j]) dist[i * nr + j] = d;
        }
      }
    }
  }
  yield;
  // ---------------- textures. Demi-flottants (filtrés partout) : tau y est mis en écart à une droite, pour garder sa finesse
  const pente = (etages[etages.length - 1].t - etages[0].t0) / (x1 - x0), tMilieu = (etages[etages.length - 1].t + etages[0].t0) / 2, xMilieu = (x0 + x1) / 2;
  const H = THREE.DataUtils.toHalfFloat, d1 = new Uint16Array(N * 4);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nr; j++) {
    const n = i * nr + j, o = (j * nx + i) * 4;
    d1[o] = H((eau[n] ? 1 : -1) * dist[n] * 100); // (cm)
    d1[o + 1] = H(bon[n] ? borne(tau[n] - (tMilieu - pente * (X(i) - xMilieu)), -60, 60) : 0);
    d1[o + 2] = H(v[n]);
    d1[o + 3] = H(vie[n]);
  }
  const champ = new THREE.DataTexture(d1, nx, nr, THREE.RGBAFormat, THREE.HalfFloatType);
  champ.minFilter = champ.magFilter = THREE.LinearFilter;
  champ.needsUpdate = true;
  // trajet : milieu du courant, à pas de temps constant
  const NT = 256, tA = etages[0].t0, tB = etages[etages.length - 1].t, d2 = new Float32Array(NT * 4);
  const au = (tt) => { // point du trajet au temps tt (prolongé en ligne droite aux deux bouts)
    const m = etages.length;
    if (tt <= (etages[0].t0 + etages[0].t) / 2) { const o = etages[1]; return [o.x + ((o.t0 + o.t) / 2 - tt) * o.v, o.r, o.larg, o.v]; }
    if (tt >= (etages[m - 1].t0 + etages[m - 1].t) / 2) { const o = etages[m - 2]; return [o.x - (tt - (o.t0 + o.t) / 2) * o.v, o.r, o.larg, o.v]; }
    let a = 0, b = m - 1;
    while (b - a > 1) { const c = (a + b) >> 1; if ((etages[c].t0 + etages[c].t) / 2 <= tt) a = c; else b = c; }
    const p = etages[a], q = etages[b], w = (tt - (p.t0 + p.t) / 2) / ((q.t0 + q.t - p.t0 - p.t) / 2);
    return [p.x + (q.x - p.x) * w, p.r + (q.r - p.r) * w, p.larg + (q.larg - p.larg) * w, p.v + (q.v - p.v) * w];
  };
  for (let i = 0; i < NT; i++) d2.set(au(tA + ((tB - tA) * i) / (NT - 1)), i * 4);
  const trajet = new THREE.DataTexture(d2, NT, 1, THREE.RGBAFormat, THREE.FloatType);
  trajet.minFilter = trajet.magFilter = THREE.NearestFilter;
  trajet.needsUpdate = true;
  return {
    champ, trajet, nx, nr, pas, x0, x1, tA, tB, NT, au, d2,
    grille: new THREE.Vector4(x0, pas, nx, nr),
    droite: new THREE.Vector3(tMilieu, pente, xMilieu),
    pentes: new THREE.Vector2(1 / etages[1].v, 1 / etages[etages.length - 2].v), // s/m avant l'entrée, après la sortie
    /** temps de parcours au point (x, r), pris dans l'eau la plus proche. */
    tauA(x, r) {
      let mieux = null, dm = Infinity;
      const i0 = Math.floor((x - x0) / pas), j0 = Math.floor(r / pas);
      for (let i = Math.max(0, i0 - 8); i <= Math.min(nx - 1, i0 + 8); i++) for (let j = Math.max(0, j0 - 8); j <= Math.min(nr - 1, j0 + 8); j++) {
        const n = i * nr + j;
        if (k[n] <= 0) continue;
        const d = (X(i) - x) ** 2 + (R(j) - r) ** 2;
        if (d < dm) { dm = d; mieux = tau[n]; }
      }
      return mieux ?? tX(x);
    },
    liberer() { champ.dispose(); trajet.dispose(); },
  };
}
