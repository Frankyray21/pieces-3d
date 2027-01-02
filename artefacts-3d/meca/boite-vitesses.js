// Boîtes de vitesses des têtes à chaîne (Funk HMD-2355 à quatre vitesses, Torque-Hub à deux vitesses), et les outils de dessin en millimètres qu'elles partagent avec les têtes (tetes.js).
import * as THREE from 'three';
import { M, RAD, TAU, arrondir, bague, cercle, courbe, couronne, denture, doux, en, engrene, estFerme, exemplaires, groupe, maille, plaque, polaire, revol, teinter, volume } from './outils.js';
import { cannelures, couronneVis, ressortVif, semis, souder } from './quincaillerie.js';
import { bloc } from './solide.js';
import { contreHachure } from './appoints.js';
import { satellites } from './planetaire.js';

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
/** Peinture dehors, fonte brute dedans : les facettes peintes dont le milieu est à moins de r de l'axe X changent de matière. */
export function brutDedans(o, r, m = null, brut = M.fonte) {
  const ajouts = []; o.traverse((q) => {
    if (!q.isMesh || q.material === M.coupe || q.material === brut || (m && q.material !== m)) return; const g = q.geometry, P = g.attributes.position, I = g.index, n = I ? I.count : P.count, A = [], B = [], v = (i) => (I ? I.getX(i) : i);
    for (let i = 0; i < n; i += 3) { const t = [v(i), v(i + 1), v(i + 2)], y = t.reduce((s, j) => s + P.getY(j), 0) / 3, z = t.reduce((s, j) => s + P.getZ(j), 0) / 3; (Math.hypot(y, z) < r ? B : A).push(...t); }
    if (!B.length) return; const h = g.clone(); h.setIndex(B); g.setIndex(A); ajouts.push([q.parent || o, maille(h, brut)]);
  });
  if (o.isMesh) return groupe(o, ...ajouts.map(([, q]) => q)); for (const [g, q] of ajouts) g.add(q); return o;
}
/** Soude des pièces en un seul lot par matière ; les tranches hachurées à l'envers (contreHachure) restent à part, sinon elles se remettraient à l'endroit. */
export const reunir = (...q) => { const g = groupe(...q), a = []; g.traverse((e) => { if (e.isMesh && e.material === M.coupe && e.scale.x < 0) a.push(e); }); for (const e of a) e.removeFromParent(); return groupe(souder(g), ...a); };
/** Repère peint : il garde sa couleur pleine en vue translucide. */
export const net = (o) => { o.traverse((q) => { q.userData.net = true; }); return o; };
/** Une seule dent peinte en jaune, à peine plus grosse que la vraie : on la suit des yeux. Posée sur l'angle 0, comme la première dent d'engrenage(). Cotes du mécanisme. */
export function dentPeinte(z, mo, x0, x1, m = M.jaune) { const n = denture(z, mo).length / z, c = denture(z, mo, { epais: 0.5, tete: 0.98 }).slice(0, n), e = mo * 0.07; return net(plaque(c, x0 - e, x1 + e, m)); }

/** Roulements d'un même arbre : liste [[genre, x0, x1, r0, r1, sens], ...] en mm ; genres 'billes', 'deux' (deux rangées de billes), 'cones' (gros bout vers sens), 'rotule' (deux rangées de tonneaux). o : ouverture du carter, la bague du dehors est coupée avec lui.
 *  leger : moins de facettes, pour une tête posée sur sa foreuse. tout : les bagues du dedans sont coupées aussi et il ne reste que les corps roulants du fond (arbre arrêté et coupé).
 *  Rend { bagues : mailles fixes à souder, roulants : groupe qui tourne, tourner(angle de l'arbre) } ; un seul lot par nombre de corps roulants. */
export function portees(k, liste, o = {}, { tout = false, cage = true, leger = false } = {}) {
  const A = atelier(k), bagues = [], lots = new Map(), roulants = groupe(), seg = Math.min(o.n || 42, leger ? 22 : 99), N = tout ? { ...o, n: seg } : { n: seg }, F = { ...o, n: seg }, mettre = (n, q) => { if (!lots.has(n)) lots.set(n, []); lots.get(n).push(q); };
  const unRang = (x0, x1, r0, r1, sg = 1, sd = 1) => { // sg, sd : épaulement de chaque côté (0 entre deux rangées)
    const L = x1 - x0, h = r1 - r0, xm = (x0 + x1) / 2, rm = (r0 + r1) / 2, rb = Math.min(h * 0.3, L * 0.36), n = Math.floor((TAU * rm) / (rb * 2.3)), gorge = (s) => Array.from({ length: 4 }, (_, i) => { const a = -0.95 + (1.9 * i) / 3; return [xm + rb * 1.03 * Math.sin(a), rm + s * rb * 1.03 * Math.cos(a)]; });
    bagues.push(A.tour([[x0, r0], [x0, rm - rb * 0.55], ...gorge(-1), [x1, rm - rb * 0.55], [x1, r0]], M.rectifie, N, 0), A.tour([[x0, r1], [x0, rm + rb * 0.55], ...gorge(1), [x1, rm + rb * 0.55], [x1, r1]], M.rectifie, F, 0), ...(cage ? [A.anneau(xm - rb * 0.55, xm + rb * 0.55, rm - rb * 0.16, rm + rb * 0.16, M.laiton, { ...N, n: 40, coupe: M.laiton })] : []));
    mettre(n, maille(new THREE.SphereGeometry(rb * k, ...(leger ? [7, 4] : rb * k > 0.011 ? [9, 6] : [8, 5])).translate(xm * k, rm * k, 0), M.chrome));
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
      bagues.push(A.tour([[x0, r1], ...arc, [x1, r1]], M.rectifie, F, 0), A.tour([[x0, r0], [x0, R - 2.05 * rr], [xm - 0.06 * L, R - 2.02 * rr], [xm - 0.05 * L, R - 1.5 * rr], [xm + 0.05 * L, R - 1.5 * rr], [xm + 0.06 * L, R - 2.02 * rr], [x1, R - 2.05 * rr], [x1, r0]], M.rectifie, N, 0), ...(cage ? [A.anneau(xm - 0.045 * L, xm + 0.045 * L, R - 1.5 * rr, R - 0.3 * rr, M.laiton, { n: 44 })] : []));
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

/* ====================================================================================================================
   BOÎTE FUNK HMD-2355 À QUATRE VITESSES (feuilles P054 à P062 de la STM-1500), cotes en millimètres relevées sur la coupe P061.
   x = 0 : face de sortie, contre la boîte à chaîne ; l'entrée, côté moteur, est à x = 216. Arbre principal sur l'axe, arbre intermédiaire 114,3 mm dessous.
   Dents écrites au catalogue : 21 à l'entrée, 14 au bout de l'arbre intermédiaire. Les autres sont calculées sur l'entraxe et sur les diamètres du dessin : 51, 31 et 23, 22 et 32, 40.
   Coupe : le plan vertical des deux arbres ; il reste la moitié du fond. Les arbres, les engrenages, les fourchettes et le levier sont entiers.
   ==================================================================================================================== */
const MOITIE = { get a0() { return estFerme() ? 0 : -Math.PI; }, get da() { return estFerme() ? TAU : Math.PI; } };
const CF = 114.3, module = (a, b) => (2 * CF) / (a + b); // entraxe des deux arbres ; module d'une paire de roues qui le remplit
/** Dents de la paire d'entrée, puis des trois paires [arbre intermédiaire, arbre principal]. 21 et 14 sont écrites au manuel ; les autres sont celles qui donnent à la fois cet entraxe
 *  et les rapports publiés par Funk pour sa boîte à quatre vitesses de la série 23000 : 6,63, 3,17, 1,72 et 1. */
const ENTREE = [21, 50], PAIRES = [[14, 39], [27, 36], [36, 26]], [ME, M1, M2, M3] = [ENTREE, ...PAIRES].map((p) => module(...p));
/** Dents qui doivent tomber en face pour entrer dans chaque vitesse. */
export const DENTS_FUNK = [39, 36, 26, 21];
/** Course des deux baladeurs [celui de la 3e et de la 4e, celui de la 1re et de la 2e] pour chaque vitesse, en mm ; 0 : point mort. */
const COURSES = [[0, 0], [0, -11], [0, 22.9], [-22.7, 0], [11, 0]];
const roueDroite = (k, z, mo, x0, x1, ra, m, flancs = 2) => plaque(denture(z, mo * k, { flancs }), x0 * k, x1 * k, m, ra ? [cercle(ra * k, 16 * flancs)] : []);

export function funk(k, { m = M.rouge, dedans = M.fonte, leger = false } = {}) {
  const fl = leger ? 1 : 2, A = atelier(k), { tour, anneau, demi, rentrer, corps, miroir } = A, ferme = estFerme(), O = MOITIE, v = (l) => l.map((p) => p.map((q) => q * k));
  const U = Array.from({ length: 15 }, (_, i) => { const t = (i * Math.PI) / 28; return [-CF - 101.7 * Math.sin(t), i === 14 ? 0 : -101.7 * Math.cos(t)]; });
  const COTE = [[101.6, -106], [93.6, -114], [-58, -114], [-80, -103], ...U], EXT = [[101.6, 0], ...COTE], INT = rentrer(EXT, 10), flanc = (es = []) => (y, z) => (Math.abs(z) < 1e-6 ? M.coupe : es.some(([a, r]) => Math.hypot(y - a, z) < r + 1.5) ? M.usine : m);
  const cuve = (y, z, ny, nz) => (Math.abs(z) < 1e-6 ? M.coupe : ny * (y + 60) + nz * z > 0 ? m : dedans), haut = [[101.6, -104], ...COTE, ...[...INT.slice(2)].reverse(), [101.6, INT[2][1]]]; // en U : le dessus est ouvert sous le couvercle
  const paroi = (x0, x1, r, m0, m1) => corps(demi(EXT, [[0, r], [-CF, 36]]), null, x0, x1, flanc([[0, r], [-CF, 36]]), m0, m1);
  // Couvercle à pente : un profil vu de côté, étiré en profondeur (l'axe de l'outil devient la profondeur)
  const couv = (...q) => { const g = groupe(...q); g.rotation.y = Math.PI / 2; return groupe(g); }, TOIT = [[101.6, 8], [128, 8], [193, 96], [193, 134], [128, 208], [101.6, 208]], CREUX = [[101.6, 199], [124.5, 199], [184, 130], [184, 100], [124.5, 17], [101.6, 17]];
  const demiCarter = [paroi(0, 16, 45, m, dedans), paroi(201.5, 216, 42, dedans, m), corps(haut, null, 16, 201.5, cuve, null, null), couv(corps([...TOIT, ...CREUX], null, 0, 60, (y, x) => (CREUX.some(([a, b]) => Math.hypot(a - y, b - x) < 46 && y < 190 && x > 17 && x < 199 && y > 101.6) ? dedans : m), M.coupe, null), corps(TOIT, null, 60, 68, () => m, dedans, m)),
    A.corps([[107.5, -70], [107.5, -120], [97.5, -120], [97.5, -104], [101.6, -104], [101.6, -70]], null, 3, 213, () => m, m, m)];
  const visC = [[16, 107.5, -112], [72, 107.5, -112], [144, 107.5, -112], [200, 107.5, -112]], carter = groupe(souder(groupe(...demiCarter.map((o) => o.clone(true)), ...(ferme ? demiCarter.map(miroir) : []), semis(v(visC), [0, 1, 0], { d: 9 * k, rondelle: false }), ...(ferme ? [semis(v(visC.map(([a, b, c]) => [a, b, -c])), [0, 1, 0], { d: 9 * k, rondelle: false })] : []),
    en(tourneY(tour([[0, 0], [0, 12], [7, 12], [7, 8], [12, 8], [12, 13], [24, 13], [24, 0]], M.zingue, { n: 18 }, 1.5)), 115 * k, 193 * k, 0), semis(v([[100, -216, 0]]), [0, -1, 0], { d: 12.7 * k, rondelle: false }), tour([[6, 0], [6, 9], [210, 9], [210, 0]], M.usine, { n: 16 }, 1).translateY(105.6 * k))));
  // Arbre principal (la sortie), roue de première folle sur ses rouleaux, arbre intermédiaire, arbre d'entrée
  const principal = groupe(souder(tour([[-52, 0], [-52, 17], [-2, 17], [-2, 25], [27, 25], [27, 31], [57, 31], [57, 22], [172, 22], [172, 15], [190, 15], [190, 0]], M.acier, { n: 30 }), cannelures(-51 * k, -4 * k, 16.5 * k, 14, 4 * k, M.acier), cannelures(58 * k, 171 * k, 21.6 * k, 16, 2.8 * k, M.acier)));
  const libre = groupe(souder(roueDroite(k, 39, M1, 28, 55, 31.5, M.acier, fl), anneau(55, 66, 31.5, 36, M.acier, { n: 32 }), cannelures(55 * k, 66 * k, 35.6 * k, 20, 3.4 * k, M.acier)));
  const inter = groupe(souder(tour([[2, 0], [2, 20], [26, 20], [26, 27], [196, 27], [196, 20], [214, 20], [214, 0]], M.acier, { n: 28 }), roueDroite(k, 14, M1, 28, 55, 0, M.acier, fl), roueDroite(k, 27, M2, 89.4, 111, 20, M.acier, fl), roueDroite(k, 36, M3, 116, 138.6, 20, M.acier, fl), roueDroite(k, 50, ME, 178.4, 201.5, 20, M.acier, fl)));
  const entree = groupe(souder(roueDroite(k, 21, ME, 178.4, 201.5, 0, M.sombre, fl), anneau(167, 178.4, 15.2, 26, M.sombre, { n: 30 }), cannelures(167 * k, 178.4 * k, 25.6 * k, 18, 3.4 * k, M.sombre), tour([[201.5, 0], [201.5, 26], [205, 21], [236, 21], [240, 17], [268, 17], [268, 0]], M.sombre, { n: 26 })), leger ? groupe() : dentPeinte(21, ME * k, 178.4 * k, 201.5 * k));
  // Baladeurs : ils glissent sur les cannelures et tournent toujours avec la sortie
  const collet = (a, b, s) => { const x = (q) => a + s * q; return tour([[x(0), 24.5], [x(0), 36], [x(4.3), 36], [x(4.3), 29], [x(10.3), 29], [x(10.3), 36], [x(13.7), 36], [x(13.7), 24.5]], M.bronze, { n: 30 }, 0.8); };
  const balA = groupe(souder(roueDroite(k, 26, M3, 139.3, 161, 24.5, M.bronze, fl), collet(139.3, 0, -1), anneau(161, 165, 30, 37, M.bronze, { n: 30 }))), balB = groupe(souder(roueDroite(k, 36, M2, 69.5, 86.5, 24.5, M.bronze, fl), collet(86.5, 0, 1), anneau(67, 69.5, 40, 47, M.bronze, { n: 30 })));
  // Fourchettes : un demi-anneau dans la gorge du baladeur, un bras, une douille sur le rail, une crosse où vient pousser le doigt du levier
  const fourche = (xg, d0, d1, xc, z) => { const r = revol([[xg - 2.7, 30], [xg - 2.7, 45], [xg + 2.7, 45], [xg + 2.7, 30]].map((p) => p.map((q) => q * k)), M.laiton, { a0: -100 * RAD, da: 200 * RAD, n: 30, coupe: M.laiton }), b = (x0, x1, y0, y1, z0, z1) => bloc(x0 * k, x1 * k, y0 * k, y1 * k, z0 * k, z1 * k, 1.5 * k, M.laiton, 1 * k); return groupe(souder(r, b(xg - 2.7, xg + 2.7, 42, 96, -13, 13), b(Math.min(xg - 2.7, d0), Math.max(xg + 2.7, d1), 91, 97, -9, 9), tour([[d0, 9.2], [d0, 17], [d1, 17], [d1, 9.2]], M.laiton, { n: 24 }, 1.5).translateY(105.6 * k), b(Math.min(d0, xc - 13), Math.max(d1, xc + 13), 119, 125, z - 5, z + 5), b(xc - 13, xc - 6.4, 121, 137, z - 5, z + 5), b(xc + 6.4, xc + 13, 121, 137, z - 5, z + 5))); };
  const fA = fourche(132.2, 134, 158, 113, -9), fB = fourche(93.8, 68, 92, 113, 9);
  // Levier : son arbre traverse le couvercle ; le doigt est dedans, le levier à boule dehors, du côté de la broche
  const levier = groupe(souder(tourneZ(tour([[-60, 0], [-60, 10], [126, 10], [126, 0]], M.acier, { n: 20 })), tourneZ(tour([[-11, 10], [-11, 20], [11, 20], [11, 10]], M.acier, { n: 24 }, 1.5)), tourneY(tour([[-49, 0], [-49, 5.4], [-42, 6], [-12, 11], [-12, 0]], M.acier, { n: 16 }, 1.5)), tourneZ(tour([[104, 10], [104, 23], [136, 23], [136, 0], [130, 0], [130, 10]], m, { n: 28 }, 2)), en(tourneY(tour([[16, 0], [16, 13], [236, 11], [236, 0]], m, { n: 20 })), 0, 0, 120 * k), en(maille(new THREE.SphereGeometry(30 * k, 24, 16), m), 0, 258 * k, 120 * k))); levier.position.set(113 * k, 169 * k, 0);
  const rl = portees(k, [['billes', 3, 24, 25, 45], ['billes', 203, 224, 21, 42]], { a0: O.a0, da: O.da, n: 26 }, { cage: false, leger }), ri = portees(k, [['billes', 3, 22, 20, 36], ['billes', 197.5, 214, 20, 36]], { a0: O.a0, da: O.da, n: 26 }, { cage: false, leger }), bi = groupe(...ri.bagues); bi.position.y = -CF * k;
  const axeBas = (q) => en(groupe(q), 0, -CF * k);
  return { carter, principal, libre, inter: axeBas(inter), entree, balA, balB, fA, fB, levier, bagues: souder(...rl.bagues, bi), roulants: groupe(rl.roulants, axeBas(ri.roulants)),
    /** Angles des arbres et place des baladeurs (mm) : e, entrée ; s, sortie ; a et b, courses ; sel : -1 ou 1, la fourchette choisie. */
    regler(e, s, a, b, sel) {
      const i = engrene(e, ...ENTREE, Math.PI); entree.rotation.x = e; inter.rotation.x = i; libre.rotation.x = engrene(i, ...PAIRES[0], 0); principal.rotation.x = s; balA.rotation.x = balB.rotation.x = s; balA.position.x = a * k; balB.position.x = b * k; fA.position.x = a * k; fB.position.x = b * k; rl.tourner(s); ri.tourner(i);
      const d = Math.asin(THREE.MathUtils.clamp((sel < 0 ? a : b) / 46, -0.6, 0.6)); levier.rotation.z = d; levier.position.z = sel * 9 * k;
    },
    /** Angle de la sortie pour l'angle e de l'entrée, en vitesse n (1 à 4). */
    sortie(e, n) { return n === 4 ? e : engrene(engrene(e, ...ENTREE, Math.PI), ...PAIRES[n - 1], 0); },
    /** L'inverse : angle de l'entrée pour l'angle s de la sortie. */
    entrer(s, n) { if (n === 4) return s; const [a, b] = PAIRES[n - 1]; return engrene(engrene(s, b, a, Math.PI), ENTREE[1], ENTREE[0], 0); } };
}
const tourneY = (o) => { const g = groupe(o); g.rotation.z = Math.PI / 2; return g; }, tourneZ = (o) => { const g = groupe(o); g.rotation.y = -Math.PI / 2; return g; };
/** Programme des vitesses : chaque vitesse est tenue « marche » secondes, puis la tête s'arrête et le levier passe la suivante en « passage » secondes.
 *  sortie(e, n) : angle de la sortie ; dents[n] : dents du baladeur en prise, pour que la sortie finisse de tourner d'une fraction de dent et que les dents tombent en face.
 *  Rend (t) => { e, s, n, suite, u } : angles, vitesse en prise, celle qui vient, avancement du passage de 0 à 1. */
export function programme(sortie, dents, { marche = 5, passage = 2.4, tours = 3 } = {}) {
  const N = dents.length, D = marche + passage, E = TAU * tours, cale = [0]; // cale[n] : tour de dents ajouté à la sortie pour la vitesse n + 1
  for (let n = 1; n < N; n++) { const fin = sortie(n * E, n) + cale[n - 1], ici = sortie(n * E, n + 1), p = TAU / dents[n]; cale[n] = Math.ceil((fin - ici) / p - 1e-6) * p; }
  const etat = { e: 0, s: 0, n: 1, suite: 1, u: 0 };
  return (t) => {
    const n = Math.min(N, Math.floor(Math.max(0, t) / D) + 1), w = Math.min(Math.max(0, t) - (n - 1) * D, D), x = Math.min(1, w / marche), r = 0.14, v = 1 / (1 - r), p = x < r ? (v * x * x) / (2 * r) : x > 1 - r ? 1 - (v * (1 - x) ** 2) / (2 * r) : v * (x - r / 2);
    etat.e = (n - 1 + p) * E; etat.n = n; etat.suite = Math.min(N, n + 1); etat.u = n < N ? Math.min(1, Math.max(0, (w - marche) / passage)) : 0; etat.s = sortie(etat.e, n) + cale[n - 1];
    if (etat.u > 0) { const cible = sortie(etat.e, n + 1) + cale[n], f = doux((etat.u - 0.38) / 0.24); etat.s += (cible - etat.s) * f; }
    return etat;
  };
}
/** Courses des deux baladeurs pendant un passage : l'ancien revient au point mort, le nouveau entre en prise. Écrit [a, b, sel] dans out. */
export function baladeurs(n, suite, u, out) {
  const [a0, b0] = COURSES[n], [a1, b1] = COURSES[suite], x = doux(u / 0.38), y = doux((u - 0.62) / 0.38), sel = (q) => (COURSES[q][0] ? -1 : 1), p = doux((u - 0.4) / 0.2);
  out[0] = a0 * (1 - x) + a1 * y; out[1] = b0 * (1 - x) + b1 * y; out[2] = sel(n) * (1 - p) + sel(suite) * p; if (u <= 0) { out[0] = a0; out[1] = b0; out[2] = sel(n); } return out;
}

/* ====================================================================================================================
   TRANSMISSION FAIRFIELD TORQUE-HUB T2A5C43S À DEUX VITESSES (DR600, feuilles P021 à P023 ; la même sur la LP12), cotes en millimètres relevées sur la coupe P022.
   x = 0 : face de la bride, côté sortie ; l'entrée est à x = 205,5. Un seul train : solaire à l'entrée, trois satellites, couronne fixe taillée dans le carter.
   Le rapport de 3,46 est écrit ; les dents, 26, 19 et 64, sont calculées dessus et sur les diamètres du dessin. Le porte-satellites a un morceau scié, pour voir le manchon.
   ==================================================================================================================== */
const HUB = { zs: 26, zp: 19, zc: 64, mo: 2.19, course: 19 };
export const RAPPORT_HUB = 1 + HUB.zc / HUB.zs;
export function torqueHub(k, { m = M.gris, place = false, plus = [] } = {}) { // plus : pièces peintes soudées au carter (bride, entretoise du moteur)
  const A = atelier(k), { tour, anneau } = A, O = MOITIE, ferme = estFerme(), inverse = place ? (o) => o : contreHachure, { zs, zp, zc, mo, course } = HUB, c0 = ((zs + zp) * mo) / 2, v = (l) => l.map((p) => p.map((q) => q * k)), cran = (x0, x1, r, h, mat) => cannelures(x0 * k, x1 * k, r * k, 24, h * k, mat);
  const carter = reunir(inverse(brutDedans(souder(groupe(
    tour([[-12, 42], [-12, 76], [0, 76], [0, 133], [17.5, 133], [17.5, 102], [112, 102], [112, 83], [58, 83], [52, 72.5], [24, 72.5], [19, 60], [19, 42]], m, O, 1.5), anneau(112, 170, 82, 102, m, O), // moitié de la sortie, puis couronne
    couronneVis({ n: 4, r: 114.3 * k, x: 17.5 * k, sens: 1, d: 14 * k, a0: 45 * RAD, rondelle: false, o: ferme ? null : O }))), 92 * k, m)), brutDedans(souder(tour([[170, 68], [170, 102], [188, 102], [205.5, 80], [205.5, 62], [188, 62], [188, 36], [180, 36], [180, 68]], m, O, 1.5)), 74 * k, m), ...plus);
  const cour = couronne(zc, mo * k, 135 * k, 165 * k, 82 * k, M.sombre, ferme ? null : O), sat = satellites({ zs, zp, mo: mo * k, n: 3, x0: 136 * k, x1: 164 * k, ra: 9 * k, b0: 0 }), s0 = (sat.calage * zc) / zs;
  const scie = ferme ? {} : { a0: 110 * RAD, da: 260 * RAD }, porte = groupe(souder(groupe(tour([[96, 33.6], [96, 46], [109, 46], [121, 60], [133, 64], [133, 38.5], [116, 38.5], [110, 33.6]], M.usine, { ...scie, n: 44 }, 1), anneau(167, 177, 31, 64, M.usine, { n: 44 }), ...[0, 1, 2].map((i) => en(tour([[126, 0], [126, 9], [178, 9], [178, 0]], M.chrome, { n: 16 }, 0.5), 0, ...polaire(c0 * k, (i * TAU) / 3))))));
  const sortie = groupe(souder(tour([[-68, 0], [-68, 18], [-18, 18], [-18, 28], [20, 28], [20, 19.5], [112, 19.5], [112, 0]], M.acier, { n: 30 }), cannelures(-67 * k, -30 * k, 17.6 * k, 13, 4.2 * k, M.acier), cannelures(24 * k, 111 * k, 19 * k, 18, 2 * k, M.acier)));
  const soleil = groupe(souder(engrenageDroit(k, zs, mo, 134, 168, 16, M.sombre), anneau(117, 130, 33.6, 38, M.sombre, { n: 36 }), anneau(126, 134, 16, 38, M.sombre, { n: 36 }), tour([[168, 16], [168, 26], [182, 26], [182, 16]], M.sombre, { n: 30 })), place ? groupe() : dentPeinte(zs, mo * k, 134 * k, 168 * k));
  // Manchon : il coulisse sur les cannelures de la sortie ; sa denture prend le porte-satellites (petite vitesse) ou le solaire (directe)
  const ressorts = [[47, 60], [87, 95]].map(([a, b]) => { const r = ressortVif(30 * k, 2.1 * k, 3, { seg: 8 }); r.regler(a * k, b * k); return r; }), manchon = groupe(souder(groupe(tour([[44, 21.4], [44, 34], [47, 34], [47, 25], [95, 25], [95, 29.5], [111, 29.5], [111, 21.4]], M.bronze, { n: 36 }, 0.8), cran(97, 110, 29, 3.6, M.bronze))), place ? groupe() : dentManchon(k));
  const rl = portees(k, [['billes', 1, 17, 28, 42]], { a0: O.a0, da: O.da, n: 30 }, { cage: !place, leger: place }), rb = portees(k, [['billes', 61, 86, 25.4, 61.6]], { a0: O.a0, da: O.da, n: 34 }, { cage: !place, leger: place });
  const piston = groupe(reunir(inverse(souder(tour([[52, 61.8], [52, 72], [64, 72], [64, 82.6], [74, 82.6], [74, 72], [92, 72], [92, 64], [87, 61.8]], M.laiton, O, 1))), ...rb.bagues), rb.roulants), brut = { a0: O.a0, da: O.da, brut: true }, gauche = volume(72.4 * k, 82.6 * k, M.pression, brut), droite = volume(72.4 * k, 82.6 * k, M.pression, brut); gauche.userData.dense = droite.userData.dense = true;
  const ports = [[61, 'bas'], [103, 'haut']].map(([x]) => souder(groupe(debut(tour([[100, 4.5], [100, 11], [112, 11], [112, 4.5]], M.zingue, { n: 6 }, 1), x * k), debut(tour([[84, 3.4], [84, 6], [101, 6], [101, 3.4]], M.sombre, { n: 14 }, 0), x * k)))), vif = ports.map((_, i) => filet(v([[[61, 103][i], place ? 112 : 176, 0], [[61, 103][i], 130, 0], [[61, 103][i], 86, 0]]), M.pression, 3.4 * k, 0.02)), tubes = place ? [] : [61, 103].map((x) => maille(new THREE.CylinderGeometry(6.4 * k, 6.4 * k, 66 * k, 14, 1, true).translate(x * k, 145 * k, 0), M.verre));
  return { carter, couronne: cour, satellites: sat, porte, sortie, soleil, manchon, ressorts: groupe(...ressorts), piston, huile: groupe(gauche, droite), ports: souder(groupe(...ports, ...tubes)), vif: groupe(...vif), bagues: souder(...rl.bagues), roulants: rl.roulants,
    /** e, entrée ; s, sortie ; u : 0, petite vitesse, à 1, directe. q : avance de l'huile. */
    regler(e, s, u) {
      const c = (e * zs) / (zs + zc), x = u * course * k; soleil.rotation.x = e + s0; porte.rotation.x = c; sat.tourner(e + s0, c); sortie.rotation.x = s; manchon.rotation.x = s; manchon.position.x = x; for (const r of ressorts) { r.position.x = x; r.rotation.x = s; } piston.position.x = x; rb.tourner(s); rl.tourner(s);
      gauche.regler(58.5 * k, 64 * k + x, u > 0.5 ? M.pression : M.retour); droite.regler(74 * k + x, 111 * k, u > 0.5 ? M.retour : M.pression); vif[0].avancer(u * 3); vif[1].avancer(-u * 3); teinter(vif[0], u > 0.5 ? M.pression : M.retour); teinter(vif[1], u > 0.5 ? M.retour : M.pression);
    },
    sortieDe(e, n) { return n === 1 ? (e * zs) / (zs + zc) : e; } };
}
const engrenageDroit = (k, z, mo, x0, x1, ra, m) => plaque(denture(z, mo * k, { flancs: 4 }), x0 * k, x1 * k, m, [cercle(ra * k, 30)]);
const dentManchon = (k) => { const a = TAU / 24, r = (q, f) => polaire(q * k, f); return net(plaque([r(28, -a * 0.27), r(32.8, -a * 0.27), r(32.8, a * 0.27), r(28, a * 0.27)], 96.6 * k, 110.5 * k, M.jaune)); };
const debut = (o, x) => { const g = groupe(o); g.rotation.z = Math.PI / 2; g.position.x = x; return g; };
