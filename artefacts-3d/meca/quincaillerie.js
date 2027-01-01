// Quincaillerie des mécanismes écorchés : visserie, circlips, joints, roulements, arbres, cannelures, clavettes, ressorts, bouchons, brides, manomètre.
// Même repère que outils.js : axe X, carter ouvert vers +Y et +Z (o = ouvert(a, b)). Cotes en mètres, proportions des normes courantes (ISO 4017, 4762, DIN 471, 3760, 5480), jamais une cote de la foreuse.
import * as THREE from 'three';
import { TAU, RAD, M, arrondir, bague, borne, cercle, exemplaires, groupe, maille, plaque, polaire, revol, souder } from './outils.js';
export { souder };

const memo = new Map();
/** Géométrie faite une seule fois pour les mêmes cotes. */
const garde = (cle, f) => { if (!memo.has(cle)) memo.set(cle, f()); return memo.get(cle); };
const plat = (g) => { const q = g.toNonIndexed(); q.computeVertexNormals(); return q; };

/* ---------- Visserie ---------- */
/** Vis, tête vers +X, face d'appui en x = 0. d : diamètre du filet. genre : 'hex' (six pans), 'chc' (six pans creux), 'goujon' (bout fileté et écrou). L : longueur sous tête dessinée (0 si elle est cachée). */
export function vis({ d = 0.01, L = 0, genre = 'hex', rondelle = true, m = M.zingue } = {}) {
  const k = ['vis', d, L, genre, rondelle].join(), e = rondelle ? d * 0.18 : 0;
  const G = garde(k, () => {
    const out = [], six = (x0, x1, R) => plat(revol([[x0, 0], [x0, R * 0.96], [x0 + (x1 - x0) * 0.12, R], [x1 - (x1 - x0) * 0.14, R], [x1, R * 0.86], [x1, 0]], m, { n: 6 }).geometry);
    if (rondelle) out.push(revol([[0, d * 0.4], [0, d], [e, d], [e, d * 0.4]], m, { n: 18 }).geometry);
    if (genre === 'chc') out.push(revol([[e, 0], [e, d * 0.75], [e + d * 0.9, d * 0.75], [e + d, d * 0.66], [e + d, d * 0.44], [e + d * 0.45, d * 0.44], [e + d * 0.45, 0]], m, { n: 16 }).geometry);
    else out.push(six(e, e + d * (genre === 'goujon' ? 0.85 : 0.65), d * 0.87));
    if (genre === 'goujon') out.push(filet(e + d * 0.85, e + d * 1.35, d / 2, m, 14));
    if (L > 0) out.push(filet(-L, 0, d / 2, m, 14));
    return out;
  });
  return groupe(...G.map((g) => maille(g, m)));
}
const filet = (x0, x1, r, m, n) => { const p = Math.max(r * 0.3, (x1 - x0) / 40), c = [[x0, 0]]; let x = x0; for (; x < x1 - p * 0.5; x += p) c.push([x, r * 0.86], [x + p * 0.5, r]); c.push([x1, r * 0.86], [x1, 0]); return revol(c, m, { n }).geometry; };
/** Bout de tige fileté, filets visibles. */
export const filetage = (x0, x1, r, m = M.acier, n = 20) => maille(filet(x0, x1, r, m, n), m);
/** Écrou à six pans chanfreiné, percé, entre x0 et x1 ; r : rayon de la tige. */
export const ecrou = (x0, x1, r, m = M.zingue, R = r * 1.74) => maille(garde(['ecrou', x0, x1, r, R].join(), () => plat(revol([[x0, r], [x0, R * 0.88], [x0 + (x1 - x0) * 0.14, R], [x1 - (x1 - x0) * 0.14, R], [x1, R * 0.88], [x1, r]], m, { n: 6 }).geometry)), m);
/** Couronne de n vis sur le rayon r, appui en x, têtes vers sens (+1 ou -1). o : ouverture du carter, les vis qui tomberaient dans le vide sont omises. Une seule maille. */
export function couronneVis({ n, r, x = 0, sens = 1, a0 = 0, o = null, y = 0, z = 0, ...v }) {
  const G = groupe(), marge = (v.d || 0.01) / r;
  for (let i = 0; i < n; i++) {
    const a = a0 + (i * TAU) / n; if (o && o.da < TAU - 1e-3 && (((a - o.a0) % TAU) + TAU) % TAU > o.da - marge) continue; if (o && o.da < TAU - 1e-3 && (((a - o.a0) % TAU) + TAU) % TAU < marge) continue;
    const q = vis(v), [b, c] = polaire(r, a); q.position.set(x, y + b, z + c); q.rotation.set(a, 0, 0); if (sens < 0) q.scale.x = -1; G.add(q);
  }
  return souder(G);
}
/** Vis posées une à une : [[x, y, z], ...], tête vers la direction dir. Une seule maille. */
export function semis(points, dir = [1, 0, 0], v = {}) {
  const G = groupe(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), new THREE.Vector3(...dir).normalize());
  for (const p of points) { const b = vis(v); b.position.set(...p); b.quaternion.copy(q); G.add(b); }
  return souder(G);
}
/** Bouchon fileté à six pans creux et son joint, posé au point p et tourné vers dir ; d : diamètre du trou. */
export function bouchon(p, dir, d, m = M.sombre) { const b = groupe(vis({ d: d * 1.15, genre: 'chc', rondelle: false, m }), torique(0, d * 0.78, d * 0.12)); b.scale.x = 0.55; b.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), new THREE.Vector3(...dir).normalize()); b.position.set(...p); return souder(groupe(b)); }

/* ---------- Anneaux et joints ---------- */
/** Circlip sur un arbre (ext) ou dans un alésage, fendu, avec ses deux oreilles ; r : rayon de la gorge. */
export function circlip(x, r, { ext = true, e = r * 0.06, a = Math.PI, m = M.sombre } = {}) {
  const h = r * 0.16, f = 0.16, s = ext ? 1 : -1, c = [], N = 30, t = (i) => a + f + ((TAU - 2 * f) * i) / N;
  for (let i = 0; i <= N; i++) c.push(polaire(r + s * h * (0.75 + 0.35 * Math.cos(t(i) - a + Math.PI)), t(i)));
  for (let i = N; i >= 0; i--) c.push(polaire(r, t(i)));
  const oreille = (k) => { const [y, z] = polaire(r + s * h * 0.9, a + k * f * 1.25); return plaque(cercle(h * 0.72, 12, y, z), x - e / 2, x + e / 2, m, [cercle(h * 0.28, 8, y, z)]); };
  return groupe(plaque(c, x - e / 2, x + e / 2, m), oreille(1), oreille(-1));
}
/** Joint torique : x du centre, r rayon du cercle moyen, d diamètre du cordon. o : coupé comme le carter. */
export const torique = (x, r, d, o = {}, m = M.joint) => revol(Array.from({ length: 10 }, (_, i) => [x + (d / 2) * Math.cos((i / 10) * TAU), r + (d / 2) * Math.sin((i / 10) * TAU)]), m, { n: 40, ...o, coupe: m });
/** Bague d'étanchéité à lèvre (carcasse d'acier, lèvre de caoutchouc, ressort annulaire) entre x0 et x1, de l'arbre r0 au logement r1 ; la lèvre regarde vers +X (sens 1) ou -X. */
export function jointLevre(x0, x1, r0, r1, o = {}, sens = 1) {
  const L = x1 - x0, h = r1 - r0, X = (k) => (sens > 0 ? x0 + k * L : x1 - k * L), P = (l) => l.map(([k, j]) => [X(k), r0 + j * h]);
  return groupe(revol(P([[0, 0.34], [0, 1], [0.92, 1], [0.92, 0.88], [0.14, 0.88], [0.14, 0.34]]), M.sombre, { n: 44, ...o }), revol(P([[0.02, 0.3], [0.02, 0.42], [0.2, 0.5], [0.45, 0.42], [0.8, 0.44], [0.86, 0.2], [0.66, 0], [0.5, 0.18], [0.25, 0.24]]), M.joint, { n: 44, ...o, coupe: M.joint }), torique(X(0.68), r0 + 0.5 * h, h * 0.16, { n: 32, ...o }, M.acier));
}
/** Joint en U (ou en V) d'une tige ou d'un piston : lèvres ouvertes vers la pression, côté sens. */
export const jointU = (x0, x1, r0, r1, o = {}, sens = 1, m = M.polyurethane) => { const L = x1 - x0, h = r1 - r0, X = (k) => (sens > 0 ? x0 + k * L : x1 - k * L); return revol([[0, 0], [0, 1], [1, 1.02], [0.9, 0.7], [0.42, 0.5], [0.9, 0.3], [1, -0.02]].map(([k, j]) => [X(k), r0 + j * h]), m, { n: 44, ...o, coupe: m }); };
/** Empilage de chevrons (garniture) entre x0 et x1. */
export const chevrons = (x0, x1, r0, r1, n = 4, o = {}, m = M.joint) => groupe(...Array.from({ length: n }, (_, i) => { const e = (x1 - x0) / n, a = x0 + i * e; return revol([[a, r0], [a + e * 0.45, (r0 + r1) / 2], [a, r1], [a + e * 0.5, r1], [a + e * 0.94, (r0 + r1) / 2], [a + e * 0.5, r0]], i % 2 ? m : M.teflon, { n: 40, ...o, coupe: i % 2 ? m : M.teflon }); }));
/** Segment ou bague de guidage. */
export const guide = (x0, x1, r0, r1, o = {}, m = M.teflon) => bague(x0, x1, r0, r1, m, { ...o, coupe: m });

/* ---------- Roulements : tous rendent un groupe avec tourner(angle de la bague intérieure) ---------- */
const corpsRoulants = (g, geo, m, n, poser, k) => { const b = groupe(), o = exemplaires(geo, m, n); for (let i = 0; i < n; i++) poser(o, i, (i / n) * TAU); o.fini(); o.userData.vif = true; b.add(o); b.userData.vif = true; g.add(b); g.tourner = (t) => { b.rotation.x = t * k; }; g.roulants = b; return b; };
/** Roulement rigide à billes à gorges et cage de tôle, entre x0 et x1, de l'arbre r0 au logement r1. joint : flasque de caoutchouc d'un côté. */
export function billes(x0, x1, r0, r1, o = {}, { joint = 0 } = {}) {
  const L = x1 - x0, h = r1 - r0, xm = (x0 + x1) / 2, rm = (r0 + r1) / 2, rb = Math.min(h * 0.3, L * 0.34), n = Math.max(7, Math.floor((TAU * rm) / (rb * 2.35))), c = Math.min(L, h) * 0.07, g = groupe();
  const gorge = (r, s) => Array.from({ length: 5 }, (_, i) => { const a = -0.95 + (1.9 * i) / 4; return [xm + rb * 1.03 * Math.sin(a), rm + s * rb * 1.03 * Math.cos(a)]; });
  const int = [[x0, r0, c], [x0, rm - rb * 0.55], ...gorge(r0, -1), [x1, rm - rb * 0.55], [x1, r0, c]], ext = [[x0, r1, c], [x0, rm + rb * 0.55], ...gorge(r1, 1), [x1, rm + rb * 0.55], [x1, r1, c]];
  g.add(revol(arrondir(int, 0, 2), M.rectifie, { n: 40 }), revol(arrondir(ext, 0, 2), M.rectifie, { n: 40, ...o }));
  const b = corpsRoulants(g, garde(`bille${rb}`, () => new THREE.SphereGeometry(rb, 12, 8)), M.chrome, n, (q, i, a) => q.placer(i, xm, ...polaire(rm, a)), 0.42);
  for (const s of [-1, 1]) { const q = bague(xm + s * rb * 0.62 - rb * 0.05, xm + s * rb * 0.62 + rb * 0.05, rm - rb * 0.34, rm + rb * 0.34, M.laiton, { n: 40 }); q.userData.vif = true; b.add(q); }
  if (joint) g.add(bague(joint > 0 ? x1 - L * 0.1 : x0 + L * 0.04, joint > 0 ? x1 - L * 0.04 : x0 + L * 0.1, rm - rb * 0.6, rm + rb * 0.62, M.joint, { ...o, coupe: M.joint }));
  return g;
}
/** Roulement à rouleaux cylindriques (aig : aiguilles, minces et nombreuses). */
export function rouleaux(x0, x1, r0, r1, o = {}, { aig = false, bagues = true } = {}) {
  const L = x1 - x0, h = r1 - r0, rr = aig ? h * (bagues ? 0.24 : 0.48) : h * 0.25, rm = (r0 + r1) / 2, n = Math.floor((TAU * rm) / (rr * 2.25)), g = groupe(), e = h / 2 - rr;
  if (bagues) g.add(bague(x0, x1, r0, r0 + e, M.rectifie, { n: 40 }), revol([[x0, r1], [x0, r1 - e * 1.9], [x0 + L * 0.1, r1 - e * 1.9], [x0 + L * 0.1, r1 - e], [x1 - L * 0.1, r1 - e], [x1 - L * 0.1, r1 - e * 1.9], [x1, r1 - e * 1.9], [x1, r1]], M.rectifie, { n: 40, ...o }));
  const geo = garde(['rouleau', rr, L].join(), () => revol([[-L * 0.39, 0], [-L * 0.39, rr * 0.9], [-L * 0.37, rr], [L * 0.37, rr], [L * 0.39, rr * 0.9], [L * 0.39, 0]], M.chrome, { n: 10 }).geometry);
  corpsRoulants(g, geo, M.chrome, n, (q, i, a) => q.placer(i, (x0 + x1) / 2, ...polaire(rm, a)), 0.45); return g;
}
/** Roulement à rouleaux coniques : cône sur l'arbre, cuvette dans le logement, rouleaux inclinés et cage. sens 1 : le gros bout vers +X. */
export function conique(x0, x1, r0, r1, o = {}, sens = 1) {
  const L = x1 - x0, h = r1 - r0, X = (k) => (sens > 0 ? x0 + k * L : x1 - k * L), P = (l, c) => l.map(([k, j]) => [X(k), r0 + j * h]), n = Math.max(12, Math.floor((TAU * (r0 + h * 0.55)) / (h * 0.36))), g = groupe();
  const A = [0.2, 0.36], B = [0.82, 0.5], rA = 0.125 * h, rB = 0.155 * h; // axe du rouleau, du petit au gros bout
  g.add(revol(P([[0.04, 0], [0.04, 0.32], [0.12, 0.32], [0.14, 0.22], [0.86, 0.33], [0.88, 0.46], [1, 0.46], [1, 0]]), M.rectifie, { n: 48 }), revol(P([[0, 1], [0, 0.56], [0.86, 0.72], [0.86, 1]]), M.rectifie, { n: 48, ...o }));
  const a = [X(A[0]), r0 + A[1] * h], b = [X(B[0]), r0 + B[1] * h], l = Math.hypot(b[0] - a[0], b[1] - a[1]), i3 = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const geo = new THREE.CylinderGeometry(rB, rA, l, 12).rotateZ(-Math.PI / 2).rotateZ(i3).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0); // le gros bout est vers b
  const c = corpsRoulants(g, geo, M.chrome, n, (q, i, t) => q.placer(i, 0, 0, 0, t), 0.44);
  for (const [k, j] of [[0.13, 0.42], [0.9, 0.585]]) { const q = bague(Math.min(X(k), X(k + 0.035)), Math.max(X(k), X(k + 0.035)), r0 + (j - 0.07) * h, r0 + (j + 0.09) * h, M.sombre, { n: 40 }); q.userData.vif = true; c.add(q); }
  return g;
}

/* ---------- Arbres ---------- */
/** Arbre à épaulements : [[x0, x1, r], ...] bout à bout, arêtes chanfreinées et congés au pied des épaulements. Options de revol (ouverture) ; creux : rayon du trou central. */
export function arbre(troncons, m = M.acier, { creux = 0, ch = null, ...o } = {}) {
  const c = [[troncons[0][0], creux]];
  for (const [i, [a, b, r]] of troncons.entries()) { const avant = troncons[i - 1]?.[2] ?? 0, apres = troncons[i + 1]?.[2] ?? 0, k = ch ?? Math.min(r * 0.08, (b - a) * 0.2); c.push([a, r, r > avant ? k : k * 0.8], [b, r, r > apres ? k : k * 0.8]); }
  c.push([troncons.at(-1)[1], creux]); return revol(arrondir(c, 0, 2), m, { n: 40, ...o });
}
/** Cannelures d'un arbre (flancs droits) entre x0 et x1 : r rayon de fond, h hauteur des dents. */
export const cannelures = (x0, x1, r, n = 14, h = r * 0.14, m = M.acier) => plaque(dentsDroites(n, r, r + h, 0.5), x0, x1, m);
/** Moyeu cannelé en dedans, du même n et du même r que son arbre. */
export const moyeuCannele = (x0, x1, r, re, n = 14, h = r * 0.14, m = M.sombre) => plaque(cercle(re, 48), x0, x1, m, [dentsDroites(n, r * 1.01, (r + h) * 1.01, 0.54)]);
const dentsDroites = (n, r0, r1, k) => { const c = []; for (let i = 0; i < n; i++) for (const [f, r] of [[-k / 2 - 0.05, r0], [-k / 2 + 0.03, r1], [k / 2 - 0.03, r1], [k / 2 + 0.05, r0]]) c.push(polaire(r, ((i + f) * TAU) / n)); return c; };
/** Clavette à bouts ronds sur un arbre de rayon r, à l'angle a, entre x0 et x1. */
export function clavette(x0, x1, r, a = 0, m = M.laiton) { const l = r * 0.5, s = new THREE.Shape(), k = l / 2, A = x0 + k, B = x1 - k; s.moveTo(A, -k); s.lineTo(B, -k); s.absarc(B, 0, k, -Math.PI / 2, Math.PI / 2); s.lineTo(A, k); s.absarc(A, 0, k, Math.PI / 2, 1.5 * Math.PI); const g = new THREE.ExtrudeGeometry(s, { depth: r * 0.4, bevelEnabled: false, curveSegments: 8 }); g.rotateX(-Math.PI / 2); g.translate(0, r * 0.8, 0); const o = maille(g, m); o.rotation.x = a; return groupe(o); }

/* ---------- Ressort de vraie longueur ---------- */
/** Ressort de compression aux bouts refermés et meulés : regler(x0, x1) change la longueur sans écraser le fil. places : [[y, z], ...] pour plusieurs ressorts identiques qui travaillent ensemble. */
export function ressortVif(r, fil, spires, { m = M.ressort, places = null, seg = 12 } = {}) {
  const N = Math.round(spires * seg), K = 7, mort = 1, g = new THREE.BufferGeometry(), nv = (N + 1) * K, P = new Float32Array(nv * 3), R = new Float32Array(nv * 3), A = new Float32Array(nv), B = new Float32Array(nv), I = [];
  for (let i = 0; i <= N; i++) { // x = A * (longueur utile) + B : seule la partie utile s'étire
    const t = (i / N) * spires, th = t * TAU, bas = Math.min(t, mort), haut = Math.max(0, t - (spires - mort)), u = borne((t - mort) / (spires - 2 * mort));
    for (let k = 0; k < K; k++) { const f = (k / (K - 1)) * TAU, j = i * K + k, rr = r + fil * Math.cos(f), s = fil * Math.sin(f); A[j] = u; B[j] = fil + (bas + haut) * fil * 2.02 + s; P.set([0, rr * Math.cos(th), rr * Math.sin(th)], j * 3); R.set([Math.sin(f), Math.cos(f) * Math.cos(th), Math.cos(f) * Math.sin(th)], j * 3); }
    if (i < N) for (let k = 0; k < K - 1; k++) { const a = i * K + k, b = a + K; I.push(a, a + 1, b, a + 1, b + 1, b); }
  }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(R, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(nv * 2), 2)); g.setIndex(I);
  const L = places || [[0, 0]], o = L.length > 1 ? exemplaires(g, m, L.length) : maille(g, m), plein = spires * 2 * fil * 1.02; let avant = null;
  if (L.length > 1) { L.forEach(([y, z], i) => o.placer(i, 0, y, z)); o.fini(); } else o.position.set(0, ...L[0]);
  o.frustumCulled = false; o.userData.vif = true; o.plein = plein;
  o.regler = (x0, x1) => { const l = Math.max(plein, x1 - x0); if (avant && Math.abs(avant[0] - x0) < 1e-6 && Math.abs(avant[1] - l) < 1e-6) return; avant = [x0, l]; const q = l - 2 * fil - 2 * mort * fil * 2.02; for (let j = 0; j < nv; j++) P[j * 3] = x0 + A[j] * q + B[j]; g.attributes.position.needsUpdate = true; g.boundingSphere = null; g.boundingBox = null; };
  o.regler(0, Math.max(plein * 1.8, r * 3)); return o;
}

/* ---------- Habillage ---------- */
/** Plaque signalétique vierge et ses quatre rivets, au point p, tournée vers dir, le haut vers haut. */
export function plaquette(p, dir, l, h, haut = [0, 1, 0]) {
  const g = souder(maille(new THREE.BoxGeometry(l, h, l * 0.012), M.zingue), maille(new THREE.BoxGeometry(l * 0.8, h * 0.1, l * 0.016).translate(0, h * 0.27, 0), M.peinture), ...[0.08, -0.08, -0.24].map((y) => maille(new THREE.BoxGeometry(l * 0.8, h * 0.035, l * 0.016).translate(0, y * h, 0), M.peinture)), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => maille(new THREE.SphereGeometry(l * 0.022, 8, 5).translate(a * l * 0.455, b * h * 0.42, l * 0.006), M.laiton))));
  const z = new THREE.Vector3(...dir).normalize(), x = new THREE.Vector3(...haut).cross(z).normalize(), y = z.clone().cross(x); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); g.position.set(...p); return g;
}
/** Bride SAE en deux demi-colliers et quatre vis : tenue d'un gros boyau au point p, le tube part vers dir ; r : rayon intérieur du passage. */
export function brideSAE(p, dir, r, m = M.sombre) {
  const e = r * 0.9, demi = (s) => plaque([[s * r * 0.06, -r * 1.55], [s * r * 2.1, -r * 1.55], [s * r * 2.55, -r * 1.1], [s * r * 2.55, r * 1.1], [s * r * 2.1, r * 1.55], [s * r * 0.06, r * 1.55]], r * 0.1, e, m);
  const g = groupe(...[1, -1].map(demi), revol([[0, r], [0, r * 1.75], [r * 0.1, r * 1.75], [r * 0.1, r]], M.usine, { n: 32 }), revol([[e * 0.9, r], [e * 0.9, r * 1.42], [e * 1.5, r * 1.34], [e * 2.1, r * 1.3], [e * 2.1, r]], M.zingue, { n: 28 }), semis([[e, r * 1.78, r * 0.95], [e, r * 1.78, -r * 0.95], [e, -r * 1.78, r * 0.95], [e, -r * 1.78, -r * 0.95]], [1, 0, 0], { d: r * 0.5, genre: 'chc' }));
  const q = souder(g); q.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), new THREE.Vector3(...dir).normalize()); q.position.set(...p); return q;
}
/** Manomètre à bain d'huile, cadran vers +Z, queue vers -Y au point p : regler(pression de 0 à 1). rouge : limite marquée sur le cadran, de 0 à 1. */
export function manometre(p, r = 0.1, { queue = r * 1.2, rouge = null } = {}) {
  const y = queue + r, Z = (o) => { o.rotateY(-Math.PI / 2); return o; }, A = (k) => (225 - 270 * k) * RAD, boitier = revol(arrondir([[-r * 0.34, 0], [-r * 0.34, r * 0.9, r * 0.12], [r * 0.1, r * 0.96], [r * 0.1, r * 1.1, r * 0.03], [r * 0.24, r * 1.1, r * 0.05], [r * 0.24, r * 0.93], [r * 0.12, r * 0.93], [r * 0.12, 0]], 0, 2), M.chrome, { n: 40 });
  const trait = (k, a, b, l, m) => { const q = maille(new THREE.PlaneGeometry(l, (b - a) * r).translate(0, ((a + b) / 2) * r, r * 0.128), m); q.rotation.z = A(k) - Math.PI / 2; return q; }, blanc = maille(new THREE.CircleGeometry(r * 0.93, 40).translate(0, 0, r * 0.124), garde('cadran', () => new THREE.MeshStandardMaterial({ color: 0xf6f4ec, roughness: 0.6 })));
  const fixe = souder(Z(boitier), blanc, ...Array.from({ length: 31 }, (_, i) => trait(i / 30, i % 5 ? 0.76 : 0.66, 0.86, r * (i % 5 ? 0.012 : 0.026), M.noir)), ...(rouge == null ? [] : Array.from({ length: 12 }, (_, i) => trait(rouge + ((1 - rouge) * i) / 11, 0.87, 0.92, r * 0.07, M.pression)))); fixe.position.y = y;
  const aiguille = groupe(maille(new THREE.ShapeGeometry(new THREE.Shape([[-r * 0.03, -r * 0.18], [r * 0.03, -r * 0.18], [r * 0.012, r * 0.76], [-r * 0.012, r * 0.76]].map(([a, b]) => new THREE.Vector2(a, b)))).translate(0, 0, r * 0.15), M.noir), maille(new THREE.CylinderGeometry(r * 0.07, r * 0.07, r * 0.05, 16).rotateX(Math.PI / 2).translate(0, 0, r * 0.15), M.laiton)); aiguille.position.y = y; aiguille.userData.vif = true;
  const col = souder(maille(new THREE.CylinderGeometry(r * 0.16, r * 0.16, queue * 0.7, 20).translate(0, queue * 0.75, 0), M.laiton), maille(plat(new THREE.CylinderGeometry(r * 0.3, r * 0.3, queue * 0.3, 6)).translate(0, queue * 0.45, 0), M.laiton), maille(new THREE.CylinderGeometry(r * 0.2, r * 0.2, queue * 0.34, 20).translate(0, queue * 0.17, 0), M.laiton));
  const g = groupe(fixe, aiguille, col); g.traverse((o) => { o.userData.net = true; }); g.position.set(...p); g.regler = (k) => { aiguille.rotation.z = A(borne(k, 0, 1.03)) - Math.PI / 2; }; g.regler(0); return g;
}
/** Cordon de soudure autour d'un axe X : au pied d'un tube de rayon r, en x ; h : hauteur du cordon, côté sens. */
export const soudure = (x, r, h, sens = 1, o = {}) => revol([[x, r - h * 0.2], [x, r + h], [x + sens * h * 0.45, r + h * 0.62], [x + sens * h, r - h * 0.2]], M.fonte, { n: 48, ...o });
