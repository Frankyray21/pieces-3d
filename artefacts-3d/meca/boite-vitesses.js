// Boîtes de vitesses des têtes à chaîne (Funk HMD-2355 à quatre vitesses, Torque-Hub à deux vitesses), et les outils de dessin en millimètres qu'elles partagent avec les têtes (tetes.js).
import * as THREE from 'three';
import { M, RAD, TAU, arrondir, bague, courbe, denture, doux, estFerme, exemplaires, groupe, maille, plaque, polaire, revol } from './outils.js';
import { souder } from './quincaillerie.js';

/* ---------- Outils en millimètres ---------- */
const V2 = (l) => l.map(([y, z]) => new THREE.Vector2(y, z));
/** Atelier où un millimètre de la vraie pièce vaut k : mêmes formes que outils.js, cotes en millimètres. */
export function atelier(k) {
  const mm = (c) => c.map((p) => p.map((v) => v * k));
  /** Corps de révolution [[x, r, arrondi?], ...], arêtes cassées de ch mm. */
  const tour = (c, m, o, ch = 1) => revol(arrondir(mm(c), ch * k, 1), m, { n: 60, ...o });
  const anneau = (x0, x1, r0, r1, m, o) => bague(x0 * k, x1 * k, r0 * k, r1 * k, m, { n: 52, ...o });
  /** Arrondit les coins d'un contour [[y, z], ...] sauf ceux du plan z = 0. */
  const adoucir = (c, r, n = 4) => arrondir(c.map(([y, z]) => [y, Math.abs(z)]), r, n).map(([y, z]) => [y, -z]);
  /** Contour de la moitié z <= 0 d'un carter : ext va de +y à -y par derrière ; encoches [[y, r], ...] : alésages dont l'axe est dans le plan de coupe. */
  const demi = (ext, encoches = [], n = 30) => [...ext, ...[...encoches].sort((a, b) => a[0] - b[0]).flatMap(([y, r]) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI + (Math.PI * i) / n; return [y + r * Math.cos(a), i === 0 || i === n ? 0 : r * Math.sin(a)]; }))];
  /** Contour rentré de d mm ; les points du plan z = 0 y restent. */
  const rentrer = (c, d) => {
    const n = c.length, s = Math.sign(THREE.ShapeUtils.area(V2(c))), no = c.map((p, i) => { const q = c[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(s * (q[1] - p[1])) / l, (-s * (q[0] - p[0])) / l]; });
    return c.map((p, i) => { let a = no[(i + n - 1) % n], b = no[i]; if (Math.abs(p[1]) < 1e-6) { const h = Math.abs(a[1]) > 0.999 ? b : a; if (Math.abs(h[1]) > 0.999) return p; return [p[0] - d / (Math.sign(h[0]) * Math.max(0.5, Math.abs(h[0]))), 0]; } const x = a[0] + b[0], y = a[1] + b[1], q = d / Math.max(0.35, (x * x + y * y) / 2); return [p[0] - x * q, p[1] - y * q]; });
  };
  /** Corps extrudé entre x0 et x1 : contours a et b à ses deux bouts (mêmes sommets : dépouille, chanfrein). mat(y, z, ny, nz) : matière d'un flanc ; m0 et m1 : celles des deux faces, null pour une face cachée. Flancs lissés sous 35 degrés. */
  function corps(a, b, x0, x1, mat, m0, m1) {
    const lots = new Map(), lot = (m) => { if (!lots.has(m)) lots.set(m, { P: [], N: [], I: [] }); return lots.get(m); }, n = a.length, s = Math.sign(THREE.ShapeUtils.area(V2(a))), L = x1 - x0; b ||= a;
    const C = a.map((p, i) => { const q = a[(i + 1) % n], dy = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dy, dz); if (l < 1e-6) return null; const ny = (s * dz) / l, nz = (-s * dy) / l, r = b[i], t = b[(i + 1) % n], d = ((r[0] - p[0] + t[0] - q[0]) * ny + (r[1] - p[1] + t[1] - q[1]) * nz) / 2, w = Math.hypot(d, L); return { ny: (ny * L) / w, nz: (nz * L) / w, nx: -d / w, m: mat((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, ny, nz) }; });
    const voisin = (i, pas) => { for (let j = 1; j < n; j++) { const c = C[(i + pas * j + n * j) % n]; if (c) return c; } return null; }, lisse = (c, d) => { if (!d || d.m !== c.m || c.ny * d.ny + c.nz * d.nz < 0.819) return [c.nx, c.ny, c.nz]; const v = [c.nx + d.nx, c.ny + d.ny, c.nz + d.nz], l = Math.hypot(...v); return v.map((e) => e / l); };
    for (let i = 0; i < n; i++) {
      const c = C[i]; if (!c) continue; const j = (i + 1) % n, q = lot(c.m), d = q.P.length / 3, u = lisse(c, voisin(i, -1)), w = lisse(c, voisin(i, 1));
      q.P.push(x0 * k, a[i][0] * k, a[i][1] * k, x0 * k, a[j][0] * k, a[j][1] * k, x1 * k, b[i][0] * k, b[i][1] * k, x1 * k, b[j][0] * k, b[j][1] * k); q.N.push(...u, ...w, ...u, ...w); q.I.push(d, d + 1, d + 2, d + 1, d + 3, d + 2);
    }
    for (const [c, x, sx, m] of [[a, x0, -1, m0], [b, x1, 1, m1]]) { if (!m) continue; const q = lot(m), d = q.P.length / 3; for (const [y, z] of c) { q.P.push(x * k, y * k, z * k); q.N.push(sx, 0, 0); } for (const t of THREE.ShapeUtils.triangulateShape(V2(c), [])) q.I.push(...t.map((i) => d + i)); }
    return groupe(...[...lots].map(([m, { P, N, I }]) => {
      for (let i = 0; i < I.length; i += 3) { const [A, B, D] = [I[i], I[i + 1], I[i + 2]].map((v) => [P[3 * v], P[3 * v + 1], P[3 * v + 2]]), e = B.map((v, j) => v - A[j]), f = D.map((v, j) => v - A[j]), g = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], v = I[i]; if (g[0] * N[3 * v] + g[1] * N[3 * v + 1] + g[2] * N[3 * v + 2] < 0) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2)); g.setIndex(I); return maille(g, m);
    }));
  }
  /** La même pièce vue dans un miroir posé sur le plan z = 0, sans ses tranches : avec la moitié du fond, elle refait le carter entier. */
  const miroir = (o) => { const g = groupe(...o.clone(true).children), T = []; g.traverse((q) => { if (q.isMesh && q.material === M.coupe) T.push(q); }); for (const q of T) q.removeFromParent(); g.scale.z = -1; return g; };
  return { k, mm, tour, anneau, adoucir, demi, rentrer, corps, miroir };
}
/** Une seule dent peinte en jaune, à peine plus grosse que la vraie : on la suit des yeux. Posée sur l'angle 0, comme la première dent d'engrenage(). Cotes du mécanisme. */
export function dentPeinte(z, mo, x0, x1, m = M.jaune) { const n = denture(z, mo).length / z, c = denture(z, mo, { epais: 0.5, tete: 0.98 }).slice(0, n), e = mo * 0.07; return plaque(c, x0 - e, x1 + e, m); }

/** Roulements d'un même arbre : liste [[genre, x0, x1, r0, r1, sens], ...] en mm ; genres 'billes', 'deux' (deux rangées de billes), 'cones' (gros bout vers sens), 'rotule' (deux rangées de tonneaux). o : ouverture du carter, la bague du dehors est coupée avec lui.
 *  tout : les bagues du dedans sont coupées aussi et il ne reste que les corps roulants du fond (arbre arrêté et coupé).
 *  Rend { bagues : mailles fixes à souder, roulants : groupe qui tourne, tourner(angle de l'arbre) } ; un seul lot par nombre de corps roulants. */
export function portees(k, liste, o = {}, { tout = false, cage = true } = {}) {
  const A = atelier(k), bagues = [], lots = new Map(), roulants = groupe(), seg = o.n || 42, N = tout ? { ...o, n: seg } : { n: seg }, F = { ...o, n: seg }, mettre = (n, q) => { if (!lots.has(n)) lots.set(n, []); lots.get(n).push(q); };
  const unRang = (x0, x1, r0, r1, sg = 1, sd = 1) => { // sg, sd : épaulement de chaque côté (0 entre deux rangées)
    const L = x1 - x0, h = r1 - r0, xm = (x0 + x1) / 2, rm = (r0 + r1) / 2, rb = Math.min(h * 0.3, L * 0.36), n = Math.floor((TAU * rm) / (rb * 2.3)), gorge = (s) => Array.from({ length: 4 }, (_, i) => { const a = -0.95 + (1.9 * i) / 3; return [xm + rb * 1.03 * Math.sin(a), rm + s * rb * 1.03 * Math.cos(a)]; });
    bagues.push(A.tour([[x0, r0], [x0, rm - rb * 0.55], ...gorge(-1), [x1, rm - rb * 0.55], [x1, r0]], M.rectifie, N, 0), A.tour([[x0, r1], [x0, rm + rb * 0.55], ...gorge(1), [x1, rm + rb * 0.55], [x1, r1]], M.rectifie, F, 0), ...(cage ? [A.anneau(xm - rb * 0.55, xm + rb * 0.55, rm - rb * 0.16, rm + rb * 0.16, M.laiton, { ...N, n: 40, coupe: M.laiton })] : []));
    mettre(n, maille(new THREE.SphereGeometry(rb * k, 9, 6).translate(xm * k, rm * k, 0), M.chrome));
  };
  for (const [genre, x0, x1, r0, r1, sens = 1] of liste) {
    const L = x1 - x0, h = r1 - r0, X = (v) => (sens > 0 ? x0 + v * L : x1 - v * L), C = (l) => l.map(([v, j]) => [X(v), r0 + j * h]);
    if (genre === 'billes') unRang(x0, x1, r0, r1);
    else if (genre === 'deux') { unRang(x0, (x0 + x1) / 2, r0, r1); unRang((x0 + x1) / 2, x1, r0, r1); }
    else if (genre === 'cones') {
      const a = [X(0.2), r0 + 0.36 * h], b = [X(0.82), r0 + 0.5 * h], n = Math.max(12, Math.floor((TAU * (r0 + h * 0.55)) / (h * 0.36)));
      bagues.push(A.tour(C([[0.04, 0], [0.04, 0.32], [0.12, 0.32], [0.14, 0.22], [0.86, 0.33], [0.88, 0.46], [1, 0.46], [1, 0]]), M.rectifie, N, 0), A.tour(C([[0, 1], [0, 0.56], [0.86, 0.72], [0.86, 1]]), M.rectifie, F, 0), ...(cage ? [A.tour(C([[0.9, 0.5], [0.9, 0.66], [0.95, 0.66], [0.95, 0.5]]), M.laiton, { ...N, coupe: M.laiton }, 0), A.tour(C([[0.07, 0.36], [0.07, 0.5], [0.13, 0.5], [0.13, 0.36]]), M.laiton, { ...N, coupe: M.laiton }, 0)] : []));
      mettre(n, maille(new THREE.CylinderGeometry(0.155 * h * k, 0.125 * h * k, Math.hypot(b[0] - a[0], b[1] - a[1]) * k, 9).rotateZ(-Math.PI / 2).rotateZ(Math.atan2(b[1] - a[1], b[0] - a[0])).translate(((a[0] + b[0]) / 2) * k, ((a[1] + b[1]) / 2) * k, 0), M.chrome));
    } else { // rotule sur rouleaux : deux rangées de tonneaux, chemin du dehors en sphère
      const xm = (x0 + x1) / 2, R = r0 + 0.84 * h, arc = Array.from({ length: 9 }, (_, i) => { const x = x0 + (L * i) / 8; return [x, Math.sqrt(R * R - (x - xm) ** 2)]; }), rr = 0.235 * h, n = Math.floor((TAU * (R - rr)) / (rr * 2.2));
      bagues.push(A.tour([[x0, r1], ...arc, [x1, r1]], M.rectifie, F, 0), A.tour([[x0, r0], [x0, R - 2.05 * rr], [xm - 0.06 * L, R - 2.02 * rr], [xm - 0.05 * L, R - 1.5 * rr], [xm + 0.05 * L, R - 1.5 * rr], [xm + 0.06 * L, R - 2.02 * rr], [x1, R - 2.05 * rr], [x1, r0]], M.rectifie, N, 0), A.anneau(xm - 0.045 * L, xm + 0.045 * L, R - 1.5 * rr, R - 0.3 * rr, M.laiton, { n: 44 }));
      mettre(n, groupe(...[-1, 1].map((s) => { const l = 0.36 * L, x = xm + s * 0.245 * L, r = Math.sqrt(R * R - (x - xm) ** 2) - rr * 1.02; return maille(revol([[-l / 2, 0], [-l / 2, rr * 0.9], [0, rr], [l / 2, rr * 0.9], [l / 2, 0]].map((p) => p.map((v) => v * k)), M.chrome, { n: 12 }).geometry.rotateZ(-Math.asin((x - xm) / R)).translate(x * k, r * k, 0), M.chrome); })));
    }
  }
  for (const [n, l] of lots) { // arbre arrêté (tout) : les corps roulants du fond sont soudés aux bagues
    const geo = souder(...l).children[0].geometry; if (tout) { for (let i = 0; i < n; i++) { const a = (i * TAU) / n; if (Math.sin(a) < 0.02) { const q = maille(geo, M.rectifie); q.rotation.x = a; bagues.push(q); } } continue; }
    const q = exemplaires(geo, M.chrome, n); for (let i = 0; i < n; i++) q.placer(i, 0, 0, 0, (i * TAU) / n); q.fini(); q.userData.vif = true; roulants.add(q);
  }
  roulants.userData.vif = true; return { bagues, roulants, tourner(a) { roulants.rotation.x = a * 0.44; } };
}
let gelule = null; const _v = new THREE.Vector3(), _d = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), AXE = new THREE.Vector3(1, 0, 0);
const grain = () => (gelule ||= new THREE.CapsuleGeometry(1, 1, 1, 7).rotateZ(Math.PI / 2));
/** Les tronçons d'un flux() du kit, avec le même dessin léger. */
export const alleger = (o) => { o.traverse((q) => { if (q.isInstancedMesh && q.userData.flux && q.geometry.type === 'CapsuleGeometry') q.geometry = grain(); }); return o; };
/** Fluide qui suit un trajet (points du mécanisme) : un tronçon léger tous les « pas », le même dessin que flux() d'outils.js en trois fois moins de triangles ; avancer(nombre de pas). */
export function filet(pts, m, r, pas = 0.05) {
  const c = courbe(pts), L = c.getLength(), nb = Math.max(2, Math.round(L / pas)), S = 200, T = Array.from({ length: S + 1 }, (_, i) => c.getPointAt(i / S)), D = T.map((p, i) => T[Math.min(S, i + 1)].clone().sub(T[Math.max(0, i - 1)]).normalize()), o = exemplaires(grain(), m, nb); 
  const e = new THREE.Vector3(((L / nb) * 0.28 + r * 0.35) * (2 / 3), r, r); o.castShadow = false; o.userData.flux = true; o.nb = nb;
  o.avancer = (q) => { for (let i = 0; i < nb; i++) { const f = ((((q + i) / nb) % 1) + 1) % 1 * S, a = Math.floor(f), b = Math.min(S, a + 1); _v.lerpVectors(T[a], T[b], f - a); _d.lerpVectors(D[a], D[b], f - a).normalize(); o.setMatrixAt(i, _m.compose(_v, _q.setFromUnitVectors(AXE, _d), e)); } o.fini(); };
  o.avancer(0); return o;
}
