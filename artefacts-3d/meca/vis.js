// Couronne d'orientation à deux vis sans fin : IMO WD-H 0300/3 de la LP12 (feuilles P008 et P009), et double vis HJ-031 de la DR600 (feuille P026), de mêmes proportions sur le dessin.
// Dehors : cotes du catalogue IMO et dessins des feuilles. Denture : module 6, deux filets, rapport 30,5, donc 61 dents (fiche du modèle à deux entraînements). Dedans : brevet US 2013/0239722 et manuel d'IMO ; cotes des roulements supposées.
// L'axe de la couronne est X. Repère d'une vis, dit local : x vers son moteur (−Z de la couronne), y vers le haut, z vers l'œil (+X de la couronne). Toutes les cotes sont en millimètres de la vraie pièce.
import * as THREE from 'three';
import { M, RAD, TAU, arrondir, bague, borne, cercle, estFerme, exemplaires, groupe, horsTaille, maille, nomMatiere, ouvert, part, plaque, polaire, revol, souder, volume } from './outils.js';
import { cannelures, couronneVis, rouleaux } from './quincaillerie.js';
import { cuire, foret, pave, quartier, soustraire, unir } from './solide.js';
import { moteurOrbital } from './moteurs.js';
import { contreHachure } from './appoints.js';
import { COUPE_MOBILE as SCIE } from './frein.js';

const K = 1 / 600; // un millimètre : le module 6 vaut 0,01
const mm = (c) => c.map((p) => p.map((v) => v * K));
const tour = (c, m, o, r = 0.8) => revol(r ? arrondir(mm(c), r * K, 1) : mm(c), m, { n: 64, ...o });
const disque = (x0, x1, r0, r1, m, o) => bague(x0 * K, x1 * K, r0 * K, r1 * K, m, { n: 48, ...o });
const SCIE_VIS = Object.assign(SCIE.clone(), { onBeforeCompile: SCIE.onBeforeCompile, customProgramCacheKey: SCIE.customProgramCacheKey }); SCIE_VIS.color.setHex(0xc3d3df); // tranche de la vis, plus claire que celle de la couronne
const JAUNE = new THREE.MeshStandardMaterial({ color: 0xe3b011, roughness: 0.6 }), REPERE = new THREE.MeshStandardMaterial({ color: 0xe5401f, roughness: 0.45, emissive: 0x3a0a02 }); // traits de peinture et point de contact
const UN = new THREE.Vector3(1, 1, 1), RIEN = new THREE.Vector3(1e-6, 1e-6, 1e-6), AXE = new THREE.Vector3(1, 0, 0), ZED = new THREE.Vector3(0, 0, 1), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), _v = new THREE.Vector3();

/* ---------- Denture ---------- */
const Z = 61, MO = 6, FILETS = 2, RP = (Z * MO) / 2, RV = 27, ENTRAXE = RP + RV, PAS = Math.PI * MO, AVANCE = FILETS * PAS, RAPPORT = Z / FILETS; // rayons primitifs 183 et 27 mm
const TETE = 33, PIED = 19.6, PENTE = Math.tan(20 * RAD), DEMI = 4.84, JEU = 1; // vis : rayons du sommet et du fond, demi-épaisseur du filet sans jeu ; jeu de la denture (neuf degrés de vis ; selon le module, le manuel d'IMO fixe la limite d'usure autour de trente degrés)
/** Nappe lisse de n × c points f(i, j), ajoutée au lot { p, n, q } ; sens : côté de la matière. */
function nappe(lot, n, c, f, sens = 1) {
  const b = lot.p.length / 3, G = Array.from({ length: n }, (_, i) => Array.from({ length: c }, (_, j) => new THREE.Vector3(...f(i, j)))), u = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i < n; i++) for (let j = 0; j < c; j++) {
    u.subVectors(G[Math.min(n - 1, i + 1)][j], G[Math.max(0, i - 1)][j]); v.subVectors(G[i][Math.min(c - 1, j + 1)], G[i][Math.max(0, j - 1)]); u.cross(v).multiplyScalar(sens).normalize();
    const p = G[i][j], s = b + i * c + j; lot.p.push(p.x * K, p.y * K, p.z * K); lot.n.push(u.x, u.y, u.z);
    if (i < n - 1 && j < c - 1) { if (sens > 0) lot.q.push(s, s + c, s + 1, s + 1, s + c, s + c + 1); else lot.q.push(s, s + 1, s + c, s + 1, s + c + 1, s + c); }
  }
}
const surface = (lot, m) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(lot.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(lot.n, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((lot.p.length / 3) * 2), 2)); g.setIndex(lot.q); return maille(g, m); };
/** Filets trapézoïdaux de la vis entre x0 et x1, axe X local ; les deux bouts sont tournés en cône. Un creux est en face de la couronne (x = 0, côté −y) quand la vis est à l'angle 0. */
function filets(x0, x1, m, N = 30) {
  const d = DEMI - JEU / 2, lot = { p: [], n: [], q: [] }, C = [[-PAS / 2, PIED], [-(d + (RV - PIED) * PENTE), PIED], [-(d - (TETE - RV) * PENTE), TETE], [d - (TETE - RV) * PENTE, TETE], [d + (RV - PIED) * PENTE, PIED], [PAS / 2, PIED]];
  for (let k = 0; k < FILETS; k++) {
    const c = PAS / 2 + k * PAS, i0 = Math.ceil(((x0 - PAS - c) / AVANCE) * N), i1 = Math.floor(((x1 + PAS - c) / AVANCE) * N);
    for (let v = 0; v < 5; v++) nappe(lot, i1 - i0 + 1, 2, (i, j) => { const t = (i0 + i) / N, x = c + t * AVANCE + C[v + j][0], r = Math.min(C[v + j][1], PIED + Math.max(0, Math.min(x - x0, x1 - x)) * 1.3); return [x, r * Math.cos(t * TAU), r * Math.sin(t * TAU)]; });
  }
  return surface(lot, m);
}
/** Demi-angle qu'un filet sans jeu laisse à la dent, au rayon r et dans la tranche x, du côté s : l'enveloppe du filet pendant tout l'engrènement, comme à la taille par une fraise-mère. */
function flanc(r, x, s) {
  let b = 9;
  for (let n = -40; n <= 40; n++) {
    const c = n * 0.0125; let q = s * 0.02;
    for (let k = 0; k < 6; k++) { const h = ENTRAXE - r * Math.cos(q + c), ro = Math.hypot(h, x); if (ro > TETE + 0.6 || ro < PIED - 2 || h < 1) { q = NaN; break; } q = Math.asin((RP * c + (AVANCE * Math.atan2(x, h)) / TAU + s * (PAS / 2 - DEMI - (RV - ro) * PENTE)) / r) - c; }
    if (!Number.isNaN(q)) b = Math.min(b, s * q);
  }
  return s * b;
}
/** Les 61 dents de la couronne, larges de 2 l, creusées en gorge autour de la vis ; rb : rayon du corps qui les porte. */
function dents(l, rb, m, demi = false) {
  const C = demi ? 3 : 5, R = demi ? 5 : 4, TOT = demi ? 17 : 30, X = Array.from({ length: C }, (_, j) => -l + ((demi ? l : 2 * l) * j) / (C - 1)), lot = { p: [], n: [], q: [] }, scie = { p: [], n: [], q: [] };
  const T = X.map((x) => { const r0 = ENTRAXE - Math.sqrt((TETE + 1.1) ** 2 - x * x), r1 = ENTRAXE - Math.sqrt((PIED + 1.6) ** 2 - x * x), A = Array.from({ length: R }, (_, k) => { const r = r0 + ((r1 - r0) * k) / (R - 1); return [r, k ? flanc(r, x, -1) : 0, k ? flanc(r, x, 1) : 0]; }); for (const s of [1, 2]) A[0][s] = 1.7 * A[1][s] - 0.7 * A[2][s]; return A; });
  for (let d = -TOT; d <= TOT; d++) {
    const a = (d * TAU) / Z, pt = (j, k, s) => [X[j], ...polaire(T[j][k][0], a + T[j][k][s])], suite = (j) => [X[j], ...polaire(T[j][0][0], a + TAU / Z + T[j][0][1])];
    nappe(lot, R, C, (i, j) => pt(j, i, 1)); nappe(lot, 2, C, (i, j) => pt(j, R - 1, 1 + i)); nappe(lot, R, C, (i, j) => pt(j, R - 1 - i, 2)); nappe(lot, 2, C, (i, j) => (i ? suite(j) : pt(j, 0, 2)));
    for (const [j, s] of [[C - 1, 1], [0, -1]]) { const bord = [...Array.from({ length: R }, (_, k) => pt(j, k, 1)), ...Array.from({ length: R }, (_, k) => pt(j, R - 1 - k, 2)), suite(j)]; nappe(demi && s > 0 ? scie : lot, bord.length, 2, (i, e) => { const [x, y, z] = bord[i], h = Math.hypot(y, z); return e ? [x, (y / h) * rb, (z / h) * rb] : bord[i]; }, s); }
  }
  if (!demi) return surface(lot, m);
  const g = groupe(surface(lot, m), surface(scie, SCIE)), D = T[C - 1], s = new THREE.Shape([...D.map(([r, q]) => polaire(r - 0.4, q * 0.72)), ...D.map(([r, , q]) => polaire(r - 0.4, q * 0.72)).reverse()].map(([y, z]) => new THREE.Vector2(-z * K, y * K)));
  g.userData.marque = maille(new THREE.ShapeGeometry(s).rotateY(Math.PI / 2).translate(0.5 * K, 0, 0), JAUNE); return g;
}
/** Dents sciées dans le plan de la vis, dont une marquée de jaune (userData.marque). */
const dentsSciees = () => dents(17, 172, M.usine, true);

/* ---------- Mouvement ---------- */
/** Part du trajet de a à b (0 à 1), à vitesse constante sauf au départ et à l'arrêt. */
const course = (t, a, b, r = 0.16) => { const p = borne((t - a) / (b - a)), v = 1 / (1 - r); return p < r ? (v * p * p) / (2 * r) : p > 1 - r ? 1 - (v * (1 - p) ** 2) / (2 * r) : v * (p - r / 2); };
const DENT = TAU / Z;
/** État à l'instant t : c, angle de la couronne ; k, flanc en contact (1 : la vis pousse vers +, −1 : vers −) ; f, frein lâché de 0 à 1 ; p, pression de desserrage ; mat, le mât est montré.
 *  De 0 à 1000 s, le cycle normal : aller et retour de quatre dents. Ensuite trois scènes : la vis pousse, sans arrêt (1000) ; la charge entraîne la vis (1100) ; le cycle normal, regardé du côté du frein (1200). */
function regime(t) {
  const z = { c: 0, k: 1, f: 1, p: 1, mat: false };
  if (t >= 1100 && t < 1200) { const u = t - 1100, v = borne((u - 1.6) / 3.4), fin = borne((u - 5) / 0.3); z.mat = true; z.k = -1; z.c = 4 * DENT * (v * v * 0.92 + 0.08 * (2 * fin - fin * fin)) * (1 - course(u, 8, 11.3)); z.p = borne((u - 1.1) / 0.2) - borne((u - 4.7) / 0.2) + borne((u - 7.3) / 0.2) - borne((u - 11.4) / 0.2); z.f = part(u, 1.2, 1.6) - part(u, 4.8, 5.15) + part(u, 7.4, 7.9) - part(u, 11.5, 11.9); return z; }
  if (t >= 1000 && t < 1100) { z.c = 10 * DENT * ((t - 1000) / 9 - 0.5); return z; }
  const u = (t < 1200 ? t : t - 1189.2) % 12; z.c = 4 * DENT * (course(u, 1.4, 5.3) - course(u, 7.5, 11.4)) - 2 * DENT; z.k = -1 + 2 * (part(u, 0.8, 1.4) - part(u, 6.9, 7.5)); z.p = borne((u - 0.3) / 0.2) - borne((u - 5.4) / 0.2) + borne((u - 6.3) / 0.2) - borne((u - 11.5) / 0.2); z.f = part(u, 0.4, 0.8) - part(u, 5.5, 5.9) + part(u, 6.4, 6.8) - part(u, 11.6, 12); return z;
}

/** Points de contact dans le plan de la vis, quand le filet pousse vers + : ils glissent sur la ligne d'action, inclinée de 20 degrés, tant que la dent et le filet s'atteignent. */
function toucher(o, c) {
  const co = Math.cos(20 * RAD), si = Math.sin(20 * RAD); let n = 0;
  for (let i = -3; i <= 3 && n < 3; i++) { const s = (RP * (((c % DENT) + DENT) % DENT) + (i - 0.2435) * PAS) * co; if (s > -15.3 && s < 17.4) o.placer(n++, 0.9 * K, (RP - s * si) * K, s * co * K, 0, UN); }
  for (; n < 3; n++) o.placer(n, 0, RP * K, 0, 0, RIEN); o.fini();
}

/** Recoud un solide taillé. La taille laisse des sommets au milieu du côté d'un triangle voisin : la lumière passe par ces fentes, en points blancs. On ôte les éclats, puis on fend chaque triangle aux sommets posés sur ses bords. */
function recoudre(b) {
  const G = b.geometry, P = G.attributes.position, N = G.attributes.normal, I = G.index, nb = I ? I.count : P.count, tol = 3.5e-5, ids = new Map(), V = [], F = [], vus = new Map();
  const id = (p) => { const k = p.map((x) => Math.round(x * 1e5)).join(); if (!ids.has(k)) { ids.set(k, V.length); V.push(new THREE.Vector3(...p)); } return ids.get(k); }, seg = new THREE.Line3(), q = new THREE.Vector3();
  for (const { start, count, materialIndex } of G.groups.length ? G.groups : [{ start: 0, count: nb, materialIndex: 0 }]) for (let i = start; i < Math.min(nb, start + count); i += 3) {
    const t = [0, 1, 2].map((k) => { const v = I ? I.getX(i + k) : i + k; return { i: id([P.getX(v), P.getY(v), P.getZ(v)]), n: new THREE.Vector3().fromBufferAttribute(N, v) }; }); F.push([materialIndex, t]);
  }
  const eclat = (t) => { const [A, B, C] = t.map((o) => V[o.i]); return q.subVectors(B, A).cross(_v.subVectors(C, A)).length() < tol * Math.max(A.distanceTo(B), B.distanceTo(C), C.distanceTo(A)); }; // moins haut que la tolérance : ses voisins se touchent sans lui
  const rang = V.map((_, i) => i).sort((a, c) => V[a].x - V[c].x), xs = rang.map((i) => V[i].x), depuis = (x) => { let a = 0, c = xs.length; while (a < c) { const k = (a + c) >> 1; if (xs[k] < x) a = k + 1; else c = k; } return a; };
  /** Sommets posés sur le côté a-c, rangés de a vers c : [part du trajet, numéro]. */
  const sur = (a, c) => { const [u, w] = a < c ? [a, c] : [c, a], k = u * V.length + w; if (!vus.has(k)) { const A = V[u], B = V[w], m = tol / A.distanceTo(B), l = []; seg.set(A, B); for (let i = depuis(Math.min(A.x, B.x) - tol); i < xs.length && xs[i] <= Math.max(A.x, B.x) + tol; i++) { const e = seg.closestPointToPointParameter(V[rang[i]], false); if (e > m && e < 1 - m && seg.at(e, q).distanceTo(V[rang[i]]) < tol) l.push([e, rang[i]]); } vus.set(k, l.sort((x, y) => x[0] - y[0])); } const l = vus.get(k); return a < c ? l : l.map(([e, i]) => [1 - e, i]).reverse(); };
  const lots = new Map(), fendre = (m, t, L) => {
    const k = L.findIndex((l) => l.length); if (k < 0) { if (!eclat(t)) { if (!lots.has(m)) lots.set(m, []); lots.get(m).push(...t); } return; }
    const a = t[k], c = t[(k + 1) % 3], d = t[(k + 2) % 3], h = L[k].length >> 1, [u, i] = L[k][h], e = { i, n: a.n.clone().lerp(c.n, u).normalize() };
    fendre(m, [a, e, d], [L[k].slice(0, h).map(([v, j]) => [v / u, j]), [], L[(k + 2) % 3]]); fendre(m, [e, c, d], [L[k].slice(h + 1).map(([v, j]) => [(v - u) / (1 - u), j]), L[(k + 1) % 3], []]);
  };
  for (const [m, t] of F) if (!eclat(t)) fendre(m, t, [0, 1, 2].map((k) => sur(t[k].i, t[(k + 1) % 3].i).filter(([, i]) => i !== t[(k + 2) % 3].i)));
  const g = new THREE.BufferGeometry(), S = [...lots.values()].flat(); g.setAttribute('position', new THREE.Float32BufferAttribute(S.flatMap((o) => V[o.i].toArray()), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(S.flatMap((o) => o.n.toArray()), 3));
  let de = 0; for (const [m, l] of lots) { g.addGroup(de, l.length, m); de += l.length; } b.geometry = g; return b;
}

/* ---------- La couronne et ses deux lignes de vis ---------- */
const NR = 61, RX = 60.2, RR = 183.2, RD = 7.95; // rouleaux : nombre par rang, centre (x, rayon) et rayon, supposés
/** Pose dans le repère d'une vis : s = 1 pour celle du haut, −1 pour celle du bas. */
const ligne = (s, ...o) => { const g = groupe(...o); g.rotation.y = Math.PI / 2; g.position.y = s * ENTRAXE * K; return g; };
const tourner = (o, a) => { o.rotation.x = a * RAD; return o; };
const ensemble = (...o) => souder(groupe(...o)).children[0]; // plusieurs forets en un seul outil

/** Corps de la bague, sans sa face avant (facePercee la remplace). */
function bagueNue(c) { const o = tour(c, M.acier, { n: 72 }, 1e-3), g = o.geometry, P = g.attributes.position, I = g.index.array, x = Math.max(...c.map((p) => p[0])) * K - 1e-6, L = []; for (let i = 0; i < I.length; i += 3) if (!(P.getX(I[i]) > x && P.getX(I[i + 1]) > x && P.getX(I[i + 2]) > x)) L.push(I[i], I[i + 1], I[i + 2]); g.setIndex(L); return o; }
/** Face plate en x, du rayon r0 au rayon r1, percée de n trous borgnes de rayon d sur le rayon r, profonds jusqu'à fond. */
function facePercee(x, r0, r1, r, d, n, fond) {
  const V = ([y, z]) => new THREE.Vector2(-z * K, y * K), s = new THREE.Shape(cercle(r1, 72).map(V)), lot = { p: [], n: [], q: [] }, A = Array.from({ length: n }, (_, i) => polaire(r, ((i + 0.5) * TAU) / n)); s.holes = [cercle(r0, 72), ...A.map(([y, z]) => cercle(d, 12, y, z))].map((c) => new THREE.Path(c.map(V)));
  for (const [y, z] of A) { const b = lot.p.length / 3; for (let k = 0; k <= 12; k++) { const [u, v] = polaire(1, (k * TAU) / 12); for (const e of [x, fond]) { lot.p.push(e * K, (y + d * u) * K, (z + d * v) * K); lot.n.push(0, -u, -v); } if (k < 12) { const i = b + 2 * k; lot.q.push(i, i + 2, i + 1, i + 1, i + 2, i + 3); } } const c = lot.p.length / 3; lot.p.push((fond - 3) * K, y * K, z * K); lot.n.push(1, 0, 0); for (let k = 0; k < 12; k++) lot.q.push(b + 2 * k + 1, b + 2 * k + 3, c); }
  return groupe(maille(new THREE.ShapeGeometry(s).rotateY(Math.PI / 2).translate(x * K, 0, 0), M.acier), surface(lot, M.acier));
}
/** Carter : anneau, deux tubes tangents, brides. Ouvert, la scie enlève la moitié avant de la ligne du haut et une fenêtre sur le côté, qui montre les deux rangs de rouleaux. */
function carter(type, m, ferme) {
  const v = type === 'dr600' ? -1 : 1, avant = (c) => c.map(([x, r]) => [v * x, r]), [n, d] = type === 'dr600' ? [48, 7] : [24, 8.5];
  const tube = (s) => ligne(s, tour([[-202, 0], [-202, 60.5], [-200.5, 62], [-190, 62], [-190, 64], [-186, 68], [206, 68], [206, 66.6], [207.5, 66.6], [207.5, 70], [250.5, 70], [252, 68.5], [252, 0]], m, { n: 44, a0: 0.04 }, 0)), trous = ensemble(...Array.from({ length: n }, (_, i) => tourner(foret('x', ...(v > 0 ? [-90 * K, -50 * K] : [50 * K, 90 * K]), d * K, 213.5 * K, 0, M.usine, 10), (360 * (i + 0.5)) / n)));
  const corps = () => unir(tour(avant([[-82.5, 0], [-82.5, 226], [-80.5, 228], [-67, 228], [-65.5, 225], [60, 225], [64, 220], [80, 220], [82.5, 217.5], [82.5, 0]]), m, { n: 76 }, 0), tube(1), tube(-1));
  const dedans = () => tour([[-100, 0], [-100, 173.5], [-72.5, 173.5], [-72.5, 182.2], [-59.2, 195.5], [-57, 198], [57, 198], [59.2, 195.5], [72.5, 182.2], [72.5, 173.5], [100, 173.5], [100, 0]], M.usine, { n: 76 }, 0);
  const forure = (s) => ligne(s, tour(s > 0 ? [[-184, 0], [-184, 44], [-172, 44], [-172, 27.5], [-118, 27.5], [-118, 38], [109, 38], [109, 50], [222, 50], [222, 41.6], [270, 41.6], [270, 0]] : [[-184, 0], [-184, 38], [235, 38], [235, 0]], M.usine, { n: s > 0 ? 38 : 24, a0: 0.05 }, 0)); // la ligne du bas reste fermée : un alésage simple suffit
  return cuire(`couronne-carter|${type}|${nomMatiere(m)}|${ferme ? 'ferme' : 'ouvert'}`, () => recoudre( (ferme ? soustraire(corps(), foret('x', -100 * K, 100 * K, 173.5 * K, 0, 0, M.usine, 76), trous)
    : soustraire(corps(), dedans(), forure(1), forure(-1), trous, quartier(-51, 51, 0, 100 * K), pave(0, 100 * K, 141 * K, 300 * K, -300 * K, 300 * K, M.coupe), quartier(67, 113, -73 * K, 100 * K)))));
}
/** Bride ovale à deux oreilles : disque de rayon r, oreilles de rayon l à la distance e de l'axe. */
const ovale = (r, l, e, n = 9) => { const g = Math.acos((r - l) / e), arc = (c, q, a, b) => Array.from({ length: n + 1 }, (_, i) => { const t = a + ((b - a) * i) / n; return [(c + q * Math.cos(t)) * K, q * Math.sin(t) * K]; }); return [...arc(e, l, -g, g), ...arc(0, r, g, Math.PI - g), ...arc(-e, l, Math.PI - g, Math.PI + g), ...arc(0, r, Math.PI + g, TAU - g)]; };
/** Gorges d'un roulement à billes entre x0 et x1 : contours de la bague intérieure et de la bague extérieure. */
function gorges(x0, x1, r0, r1, rb) {
  const xm = (x0 + x1) / 2, rm = (r0 + r1) / 2, c = (s) => Array.from({ length: 5 }, (_, i) => { const a = -0.95 + (1.9 * i) / 4; return [xm + rb * 1.03 * Math.sin(a), rm + s * rb * 1.03 * Math.cos(a)]; });
  return [[[x0, r0], [x0, rm - rb * 0.55], ...c(-1), [x1, rm - rb * 0.55], [x1, r0]], [[x0, r1], [x0, rm + rb * 0.55], ...c(1), [x1, rm + rb * 0.55], [x1, r1]]];
}
const B1 = [119, 138], B2 = [138, 157], BR = [22.5, 42.5], RB = 6.2; // double roulement à billes du bout moteur : cotes supposées
const ARBRE = [[-170, 0], [-170, 16.5], [-169, 17.5], [-112, 17.5], [-112, 23], [-94, 23], [-90, 19.5], [90, 19.5], [94, 26], [113, 26], [113, 22.5], [157, 22.5], [157, 21], [188, 21], [188, 16.4], [158, 16.4], [158, 0]];
/** Vis sciée par le milieu : la scie ne bouge pas, et un filet qui tourne avance comme une crémaillère. On fait donc glisser cette demi-vis au lieu de la tourner. */
function demiFilets(L, m) {
  const d = DEMI - JEU / 2, N = 15, lot = { p: [], n: [], q: [] }, C = [[-PAS / 2, PIED], [-(d + (RV - PIED) * PENTE), PIED], [-(d - (TETE - RV) * PENTE), TETE], [d - (TETE - RV) * PENTE, TETE], [d + (RV - PIED) * PENTE, PIED], [PAS / 2, PIED]], n = Math.ceil(L / PAS);
  for (let k = -n; k < n; k++) for (let v = 0; v < 5; v++) nappe(lot, N + 1, 2, (i, j) => { const t = Math.PI + (Math.PI * i) / N, x = (k + 0.5) * PAS + (i / N) * PAS; return [x + C[v + j][0], C[v + j][1] * Math.cos(t), C[v + j][1] * Math.sin(t)]; });
  const bas = []; for (let k = -n; k < n; k++) for (const [x, r] of C.slice(0, 5)) bas.push([(k + 0.5) * PAS + x, r]);
  const s = new THREE.Shape([...bas.map(([x, r]) => new THREE.Vector2(x * K, -r * K)), ...bas.reverse().map(([x, r]) => new THREE.Vector2(x * K, r * K))]);
  return groupe(surface(lot, m), maille(new THREE.ShapeGeometry(s), SCIE_VIS));
}

/** Frein multidisque placé entre un moteur et sa vis (LP12 : White 930 SB, repère 10) : des ressorts le serrent, l'huile le lâche. Dehors : la feuille P008 ; dedans : schéma. x de 252 à 386. */
function freinDeLigne(m, ferme, O) {
  const corps = cuire(`couronne-frein|${nomMatiere(m)}|${ferme ? 'ferme' : 'ouvert'}`, () => recoudre(soustraire(unir(tourner(plaque(ovale(50, 14, 53.2), 252.2 * K, 264 * K, m), -45), tour([[262, 0], [262, 48], [272, 48], [283, 66], [366, 66], [366, 64], [369, 64], [369, 66], [384, 66], [386, 63], [386, 0]], m, { n: 44, a0: 0.05 }, 0), tourner(plaque(ovale(52, 15, 53.2), 385 * K, 398 * K, m), -45), foret('x', 241 * K, 256 * K, 41.2 * K, 0, 0, M.usine, 42)),
    ...(ferme ? [] : [tour([[230, 0], [230, 24], [268, 24], [268, 20], [278, 20], [278, 52.5], [329.5, 52.5], [329.5, 58.5], [374, 58.5], [374, 21], [410, 21], [410, 0]], M.usine, { n: 44, a0: 0.05 }, 0), pave(200 * K, 420 * K, -100 * K, 100 * K, 0, 100 * K, M.coupe)]))));
  if (ferme) return { corps, regler() {} }; contreHachure(corps);
  const N = 9, E = 4.2, acier = exemplaires(bague(0, E * K, 25 * K, 51.5 * K, M.acier, { n: 32 }).geometry, M.acier, 5), bronze = exemplaires(bague(0, E * K, 29 * K, 52.3 * K, M.bronze, { n: 32 }).geometry, M.bronze, 4);
  const piston = souder(groupe(tour([[317, 27], [317, 52.2], [331, 52.2], [331, 58.3], [350, 58.3], [350, 50.2], [343, 50.2], [343, 33.8], [350, 33.8], [350, 27]], M.acier, { ...O, n: 36, coupe: SCIE }), ...[[321, 49.2, 52.5], [338, 55.2, 58.5]].map(([x, r0, r1]) => disque(x, x + 3.4, r0, r1, M.joint, { a0: Math.PI - 0.008, da: Math.PI + 0.016, n: 30, coupe: M.joint })))), ressorts = ressortDroit([0, 180, 225, 270, 315], 42), chambre = volume(52.6 * K, 58.2 * K, M.pression, { ...O, brut: true, n: 44 }); chambre.userData.net = true;
  const arbre = souder(groupe(tour([[228, 0], [228, 12.7], [268, 12.7], [268, 17], [276, 17], [276, 24], [326, 24], [326, 17], [398, 17], [398, 9], [386, 9], [386, 0]], M.acier, { n: 24 }), cannelures(176 * K, 232 * K, 10.6 * K, 6, 2.1 * K)));
  return { corps, acier, bronze, piston, ressorts, chambre, arbre, regler(f, p, a) {
    const s = 6 * f; piston.position.x = s * K; ressorts.regler((343 + s) * K, 374 * K); chambre.regler(329.6 * K, (331 + s) * K, p > 0.3 ? M.pression : M.retour); arbre.rotation.x = a;
    for (let j = 0; j < N; j++) (j % 2 ? bronze : acier).placer(j >> 1, (278.4 + j * (E + 0.06) + (s * (j + 1)) / (N + 1)) * K, 0, 0, 0, UN); acier.fini(); bronze.fini();
  } };
}
/** Ressorts droits aux angles A (degrés) sur le rayon r, tous de même longueur : regler(x0, x1). */
function ressortDroit(A, r) {
  const fil = 1.8, R = 6, S = 5, pts = Array.from({ length: S * 8 + 1 }, (_, i) => new THREE.Vector3(i / (S * 8), R * K * Math.cos((i / 8) * TAU), R * K * Math.sin((i / 8) * TAU))), o = exemplaires(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), S * 8, fil * K, 4), M.ressort, A.length), e = new THREE.Vector3(1, 1, 1);
  o.regler = (x0, x1) => { e.x = x1 - x0; A.forEach((a, i) => o.placer(i, x0, ...polaire(r * K, a * RAD), 0, e)); o.fini(); }; return o;
}
/** Raccord de boyau posé en p, tourné vers d : écrou à six pans et bout fileté. */
const raccord = (p, d) => { const g = tour([[0, 0], [0, 11], [7, 11], [7, 8], [20, 8], [20, 0]], M.zingue, { n: 6 }, 0); g.quaternion.setFromUnitVectors(AXE, new THREE.Vector3(...d)); g.position.set(...p.map((v) => v * K)); return g; };
/** Deux orifices sur le dos d'un moteur fermé, aux mêmes places que sur le moteur ouvert ; bas : 1 pour la ligne du bas, en miroir. */
const orifices = (x, e, bas = 0) => [[28.2, -12], [42.6, -46]].map(([u, a]) => { const [y, z] = polaire(1, (bas ? 180 - a : a) * RAD); return raccord([x + u * e, 53 * e * y, 53 * e * z], [0, y, z]); });
/** Même silhouette que moteurOrbital, en enveloppe fermée. */
function moteurFerme(x, e, m) {
  const g = groupe(revol([[0, 0], [0, 0.06], [0.012, 0.092], [0.0995, 0.092], [0.0995, 0.0885], [0.101, 0.0885], [0.101, 0.092], [0.144, 0.092], [0.144, 0.0885], [0.1455, 0.0885], [0.1455, 0.092], [0.196, 0.0905], [0.2, 0.086], [0.2, 0]], m, { n: 40 }), couronneVis({ n: 7, r: 0.078, x: 0.2, d: 0.0115, rondelle: false })); g.scale.setScalar(e); g.position.x = x * K; return g;
}

/** Couronne à deux vis. type 'lp12' : bride à 24 trous derrière, frein séparé et valves d'équilibrage ; 'dr600' : les deux cercles de trous sur la même face, un moteur à frein. */
export function visCouronne({ P, T }, { type = 'lp12', m = type === 'dr600' ? M.noir : M.rouge, place = false } = {}) {
  const ferme = estFerme(), OH = ouvert(0, 180), dr = type === 'dr600', e = 1.087, cache = (nom, ...q) => { if (!ferme) P(nom, ...q); };

  // Carter et ce qui s'y visse : couvercles, brides des moteurs, bouchons, graisseur
  const vis4 = (o) => couronneVis({ n: 4, r: 49 * K, x: -202 * K, sens: -1, d: 9 * K, genre: 'chc', rondelle: false, m: M.sombre, o });
  const traits = ferme ? [] : [[-190.5, 44.2, 62], [205.8, 50.2, 67]].map(([x, r0, r1]) => disque(x, x + 1, r0, r1, M.sombre, { a0: Math.PI - 0.006, da: Math.PI + 0.012, n: 36, coupe: M.sombre })); // joint du couvercle et cales de réglage : des traits dans la coupe
  const piquer = (a) => groupe(...[-160, 10, 178].map((x, i) => { const [y, z] = polaire(1, a * RAD), g = groupe(i === 1 ? tour([[0, 0], [0, 6], [5, 6], [5, 3.4], [10, 3.4], [12, 2], [12, 0]], M.usine, { n: 6 }, 0) : tour([[-1, 0], [-1, 9], [1.6, 9], [1.6, 4.6], [-0.4, 4.6], [-0.4, 0]], M.sombre, { n: 20 }, 0)); g.quaternion.setFromUnitVectors(AXE, _v.set(0, y, z)); g.position.set(x * K, y * 68 * K, z * 68 * K); return g; }));
  P('Carter de la couronne', souder(groupe(carter(type, m, ferme), ligne(1, vis4(ferme ? null : OH), ...traits, ...(ferme ? [piquer(40)] : [])), ligne(-1, vis4(null), piquer(140)))));
  const levre = (s, o) => revol(mm([[73.5, 169.6], [73.5, 173.4], [81.8, 173.4], [81.8, 171], [77.5, 170.4], [79.6, 167.6]].map(([x, r]) => [s * x, r])), M.joint, { n: 72, ...o, coupe: M.joint });
  P('Joints à lèvre', souder(groupe(levre(-1), ...(ferme ? [levre(1)] : [levre(1, { a0: 113 * RAD, da: 196 * RAD }), levre(1, { a0: 51 * RAD, da: 16 * RAD })]))));

  // Bague intérieure : elle tourne, avec les dents au milieu et un chemin de rouleaux à 45 degrés de chaque côté
  const NT = dr ? 28 : 24, PB = [[-80, 150], [-80, 167.5], [-64.6, 167.5], [-47.9, 184.2], [-40, 184.2], [-34, 174], [34, 174], [40, 184.2], [47.9, 184.2], [64.6, 167.5], [92.5, 167.5, 1.2], [92.5, 125, 1.2], [36, 125], [20, 128], [-70, 146]], corpsB = souder(groupe(bagueNue(PB), facePercee(92.5, 126.2, 166.3, 150, 7.5, NT, 60)));
  const bagueI = groupe(corpsB), entieres = ferme ? null : dents(17, 172, M.usine), demi = !ferme && !place, sciees = demi ? dentsSciees() : null, secteur = { a0: -51 * RAD, da: 102 * RAD, n: 84 }; if (entieres) bagueI.add(entieres); if (sciees) bagueI.add(sciees);
  const bagueS = demi ? souder(groupe(tour(PB, M.acier, { a0: 51 * RAD, da: 258 * RAD, n: 84, coupe: SCIE }, 0), tour([[-80, 150], [-80, 167.5], [-64.6, 167.5], [-47.9, 184.2], [-40, 184.2], [-34, 174], [-0.6, 174], [-0.6, 132], [-70, 146]], M.acier, { ...secteur, coupe: SCIE }, 0), maille(new THREE.RingGeometry(132 * K, 174 * K, 60, 1, 39 * RAD, 102 * RAD).rotateY(Math.PI / 2).translate(0.15 * K, 0, 0), SCIE))) : null; P('Bague intérieure dentée', bagueI, ...(bagueS ? [bagueS] : []));
  const trait = maille(new THREE.BoxGeometry(1 * K, 34 * K, 4 * K).translate(92.6 * K, 147 * K, 0), JAUNE), marque = souder(groupe(trait, ...(sciees ? [sciees.userData.marque] : []))), peinture = marque.children[0].geometry; P('Trait de peinture', marque); // la dent marquée ne se voit que sciée, le trait de la face avant le reste du temps
  const contact = demi ? exemplaires(new THREE.SphereGeometry(2.3 * K, 9, 6), REPERE, 3) : null; if (contact) { contact.castShadow = false; P('Contact', contact); }

  // Deux rangs de rouleaux inclinés à 45 degrés, entre la bague et le carter
  const roule = groupe(); if (!ferme) {
    const o = exemplaires(revol(mm([[-7.7, 0], [-7.7, 7.4], [-7.2, RD], [7.7, RD], [7.7, 0]]), M.chrome, { n: 10 }).geometry, M.chrome, 2 * NR); let k = 0; const cache = 11; // rang de derrière, rang de devant, puis les 23 rouleaux que la scie enlève quand elle passe au milieu
    for (const s of [-1, 1]) for (let i = 0; i < NR; i++) { const a = ((i + (s > 0 ? cache + 1 : 0)) * TAU) / NR; _q.setFromAxisAngle(AXE, a).multiply(_r.setFromAxisAngle(ZED, -s * 45 * RAD)); o.setMatrixAt(k++, _m.compose(_v.set(s * RX * K, ...polaire(RR * K, a)), _q, UN)); } o.fini(); roule.add(o); roule.userData.scie = 2 * NR - 2 * cache - 1; P('Rouleaux', roule);
  }

  // Les deux vis ; celle du haut montre ses roulements, celle du bas est dans son carter
  const [int1, ext1] = gorges(...B1, ...BR, RB), [int2, ext2] = gorges(...B2, ...BR, RB), ecrou = [[157.2, 21], [157.2, 30], [166, 30], [166, 21]];
  const arbreVis = (haut) => souder(groupe(filets(-84, 84, M.rectifie, haut ? 30 : 14), tour(haut ? ARBRE : [[-170, 0], [-170, 17.5], [-112, 17.5], [-112, 19.5], [113, 19.5], [113, 22.5], [188, 22.5], [188, 0]], haut ? M.acier : M.rectifie, { n: haut ? 32 : 16 }, 0), ...(haut ? [int1, int2].map((c) => tour(c, M.rectifie, { n: 30 }, 0)) : []), ...(haut ? [tour(ecrou, M.acier, { n: 20 }, 0.8)] : [])));
  const vh = ferme ? null : groupe(arbreVis(true)), vb = ferme ? null : groupe(arbreVis(false)), sciee = ferme || place ? null : groupe(demiFilets(112, M.rectifie)), moitie = sciee && groupe(sciee, souder(groupe(tour([...ARBRE.slice(0, 7), [-90, 0]], M.acier, { ...OH, n: 32, coupe: SCIE_VIS }, 0), tour([[90, 0], ...ARBRE.slice(7)], M.acier, { ...OH, n: 32, coupe: SCIE_VIS }, 0), ...[int1, int2].map((c) => tour(c, M.acier, { ...OH, n: 30, coupe: SCIE_VIS }, 0)))));
  if (vh) { cache('Vis sans fin du haut', ligne(1, vh, ...(moitie ? [moitie] : []))); cache('Vis sans fin du bas', ligne(-1, vb)); }
  let billes = null, aiguilles = null; if (!ferme) {
    const fourreau = contreHachure(souder(groupe(tour([[113.5, 37], [113.5, 49.8], [207.4, 49.8], [207.4, 43], [157.2, 43], [157.2, 42.6], [118.8, 42.6], [118.8, 37]], M.usine, { ...OH, n: 40 }), tour([[157.4, 33], [157.4, 42.8], [167, 42.8], [167, 33]], M.usine, { ...OH, n: 36 }), ...[ext1, ext2].map((c) => tour(c, M.usine, { ...OH, n: 36 }, 0)), tour([[-168, 21.6], [-168, 27.3], [-122, 27.3], [-122, 21.6]], M.usine, { ...OH, n: 32 }, 0))));
    billes = exemplaires(new THREE.SphereGeometry(RB * K, 9, 7), M.chrome, 26); for (let i = 0; i < 26; i++) billes.placer(i, ((i < 13 ? B1[0] : B2[0]) + 9.5) * K, ...polaire(32.5 * K, ((i % 13) * TAU) / 13)); billes.fini();
    aiguilles = rouleaux(-167 * K, -123 * K, 17.5 * K, 21.6 * K, {}, { aig: true, bagues: false }); P('Roulements de la vis, dans leur fourreau', ligne(1, fourreau, billes, aiguilles));
  }

  // Ligne du haut : manchon cannelé, frein, moteur. Ligne du bas : moteur seul, avec le bloc des valves d'équilibrage (LP12)
  const fr = freinDeLigne(m, ferme, OH), flasque = (x, a) => tourner(plaque(ovale(52, 15, 53.2), x * K, (x + 11.8) * K, m), a), deuxVis = (x, a) => couronneVis({ n: 2, r: 53.2 * K, x: x * K, a0: a * RAD, d: 10 * K, sens: 1, o: null });
  // Le manchon a un second exemplaire, aplati sur l'axe : on ne le voit pas, mais dans la scène du frein il dit au cadrage d'aller jusqu'au moteur
  const manchon = ferme ? null : exemplaires(cannelures(160 * K, 216 * K, 14.4 * K, 14, 1.7 * K, M.sombre).geometry, M.sombre, 2), LONG = new THREE.Vector3(4.357, 0, 0); if (manchon) cache('Manchon cannelé', ligne(1, manchon));
  const nomF = 'Frein à ressorts'; P(`${nomF} : corps`, horsTaille(ligne(1, fr.corps))); if (!ferme) { cache(`${nomF} : disques`, horsTaille(ligne(1, fr.acier, fr.bronze))); cache(`${nomF} : piston et ressorts`, horsTaille(ligne(1, fr.piston, fr.ressorts))); cache(`${nomF} : huile de desserrage`, horsTaille(ligne(1, fr.chambre))); cache(`${nomF} : arbre`, horsTaille(ligne(1, fr.arbre))); }
  let mo = null; if (ferme) P('Moteur hydraulique du haut', horsTaille(ligne(1, souder(groupe(moteurFerme(398, e, m), deuxVis(398, -45), ...orifices(398, e))))));
  else { mo = moteurOrbital(398 * K, { e, m, sortie: 0.03, coupe: [0, 180] }); mo.corps.traverse((o) => { if (!o.userData.flux && !o.isInstancedMesh) o.userData.horsTaille = false; }); P('Moteur hydraulique du haut', horsTaille(ligne(1, souder(groupe(mo.corps, mo.fond)), mo.anneau))); P('Moteur du haut : rotor, arbre et huile', horsTaille(ligne(1, mo.rotor, mo.cases, mo.arbre))); }
  const mb = groupe(moteurFerme(264, e, m), flasque(252.2, 45), deuxVis(264, 45)); if (dr) mb.add(...orifices(264, e, 1)); else mb.add(pave(283 * K, 356 * K, -38 * K, 38 * K, 20 * K, 68 * K, m)); P('Moteur hydraulique du bas', horsTaille(ligne(-1, souder(mb))));
  if (!dr) { const c = (x) => { const g = groupe(tour([[0, 0], [0, 12.8], [9, 12.8], [11, 10.5], [11, 9.8], [30, 9.8], [32, 8.5], [32, 0]], M.zingue, { n: 18 }, 0), tour([[31, 0], [31, 8.5], [37, 8.5], [37, 4], [46, 4], [46, 0]], M.zingue, { n: 6 }, 0)); g.rotation.z = -Math.PI / 2; g.position.set(x * K, -42 * K, 94 * K); return g; }, sortie = (x) => raccord([x, 12, 119], [0, 0, 1]); P("Valves d'équilibrage dans leur bloc", horsTaille(ligne(-1, souder(groupe(pave(282 * K, 357 * K, -42 * K, 42 * K, 68.4 * K, 119 * K, M.alu), c(302), c(337), sortie(302), sortie(337)))))); }

  // Un levier et un poids remplacent le mât : ils ne servent qu'à montrer une charge qui tire sur la couronne
  let levier = null, poids = null; if (!place && !ferme) {
    const g = Math.acos((165 - 40) / 400), bord = [...Array.from({ length: 30 }, (_, i) => { const a = Math.PI / 2 + g + ((TAU - 2 * g) * i) / 29; return polaire(165 * K, a); }), ...Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 - g + (2 * g * i) / 9; return [40 * K * Math.cos(a), (400 + 40 * Math.sin(a)) * K]; })];
    levier = souder(groupe(plaque(bord, 93 * K, 113 * K, M.jaune, [cercle(66 * K, 40), cercle(14 * K, 16, 0, 400 * K)]), couronneVis({ n: NT, r: 150 * K, x: 113 * K, a0: (180 / NT) * RAD, d: 15 * K, rondelle: false })));
    poids = souder(groupe(foret('x', 88 * K, 150 * K, 13 * K, 0, 0, M.fonte, 16), foret('y', -66 * K, -8 * K, 7 * K, 138 * K, 0, M.fonte, 12), ...[0].map(() => { const c = tour([[-196, 0], [-196, 68], [-190, 74], [-72, 74], [-64, 64], [-64, 0]], M.fonte, { n: 28 }, 0); c.rotation.z = Math.PI / 2; c.position.x = 138 * K; return c; })));
    P('Levier et poids, à la place du mât', horsTaille(levier), horsTaille(poids));
  }

  T((t) => {
    const r = regime(t), w = (r.c + (r.k * JEU) / 2 / RP) * RAPPORT, coupe = t >= 1000 && t < 1100; bagueI.rotation.x = marque.rotation.x = r.c; roule.rotation.x = r.c / 2; if (levier) { for (const o of levier.children) o.visible = r.mat; for (const o of poids.children) o.visible = r.mat; levier.rotation.x = r.c; poids.position.set(0, -400 * K * Math.sin(r.c), 400 * K * Math.cos(r.c)); }
    if (ferme) return; manchon.placer(0, 0, 0, 0, w, UN); manchon.placer(1, t >= 1200 ? -521 * K : 188 * K, 0, 0, 0, t >= 1200 ? LONG : RIEN); manchon.fini(); vh.rotation.x = w; vb.rotation.x = -w + Math.PI / 2; billes.rotation.x = 0.42 * w; aiguilles.tourner(w); fr.regler(r.f, r.p, w); mo.tourner(w);
    if (sciees) { entieres.visible = vh.visible = !coupe; corpsB.visible = !coupe; sciees.visible = moitie.visible = bagueS.visible = contact.visible = coupe; peinture.setDrawRange(coupe ? 36 : 0, coupe ? Infinity : 36); roule.children[0].count = coupe ? roule.userData.scie : 2 * NR; toucher(contact, r.c); const q = (-AVANCE * w) / TAU / PAS; sciee.position.x = (q - Math.round(q)) * PAS * K; }
  });
}
visCouronne.vue = [1, 0.5, 0.42]; visCouronne.ecorche = true; visCouronne.hors = /^Levier/;
