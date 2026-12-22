// Étui en cuir pour clé à molette, porté à la ceinture, refait à neuf par Opus 5.6 d'après la photo (page P002) et le relevé
// des cotes (page P001). La clé rangée est celle de src/refonte/cle-a-molette/. Relevé et hypothèses : RELEVE.md.
//
// Repère de l'étui, en millimètres : X largeur, Y vers le haut depuis le bord du bas, Z vers l'extérieur ; z = 0 est la face
// avant du dos. Chaque bande de cuir est une nappe (ligne moyenne du cuir) épaissie, à tranche arrondie et brunie.
import * as THREE from 'three';
import { mat, withFinish } from '../../viewer/materials.js';
import { lisse } from '../_molette/solide.js';
import { cuir as cartes } from '../_molette/matiere.js';
import { CORPS, EPAIS } from '../cle-a-molette/forme.js';
import { COTES, pieces } from '../cle-a-molette/index.js';

export const refonte = {
  date: '2026-12-22',
  sources: "Photo de l'étui porté à la ceinture (page P002) et relevé des cotes (page P001) ; dos, passant, profondeur, épaisseur et couleur du cuir supposés",
};

const { abs, cos, exp, hypot, max, min, sin, sqrt, PI } = Math;
const IN = 25.4, H = 5 * IN, CUIR = 3.5, PASSANT = 6, AILE = 9.5;
const AVANT = 1.5 * IN - (2 * CUIR + PASSANT);                       // avancée du fourreau devant le dos
const large = (y) => 2.5 * IN + (0.5 * IN * y) / H;                   // 3 po en haut, 2 1/2 po en bas
const interieur = (y) => large(y) - 2 * (AILE + CUIR);
const RIVET = { r: 4.5, bas: 11, haut: H - 13 };
const CEINTURE = { large: 2.5 * IN, epais: 5, long: 330 };
const rivets = [[1, RIVET.bas], [-1, RIVET.bas], [1, RIVET.haut], [-1, RIVET.haut]].map(([s, y]) => ({ s, y, x: s * (large(y) / 2 - AILE / 2 - 0.1), bas: y < H / 2 }));

// ------------------------------------------------------------------ matières
const cache = new Map(), CARREAU = 78; // côté du carreau de matière, en mm
/** Cuir pleine fleur : pores et cellules du grain, éraflures, poussière dans les sillons. Reflet mat et large, sans vernis. */
function cuir(nom, color, roughness, dessin, fini) {
  if (!cache.has(nom)) {
    const m = new THREE.MeshPhysicalMaterial({ color, roughness, metalness: 0, specularIntensity: 0.4, vertexColors: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...cartes(dessin) });
    m.name = nom;
    cache.set(nom, withFinish(m, 'cast', { fine: 0, wave: 0.03, rough: 0.1, tint: 0.1, fs: 42, cs: 16, env: 1, tache: 0.8, ...fini }));
  }
  return cache.get(nom);
}
const brun = () => cuir('cuir_etui', 0x765339, 0.86, { graine: 5, cellule: 10, eraflures: 520 });
const noir = () => cuir('cuir_ceinture', 0x3a3633, 0.8, { graine: 23, cellule: 8, eraflures: 320 }, { env: 1.3 });

// ------------------------------------------------------------------ nappe de cuir
/** Suite de stations de 0 à l (mm) : serrées près des deux bords, où la tranche s'arrondit. */
function stations(l, pas, e) {
  const bord = [0, 0.07, 0.25, 0.6, 1.1].map((k) => k * e), n = max(2, Math.round((l - 2.2 * e) / pas)), out = [...bord];
  for (let i = 1; i < n; i++) out.push(1.1 * e + ((l - 2.2 * e) * i) / n);
  return [...out, ...bord.map((b) => l - b).reverse()];
}
/** Petites irrégularités d'un cuir qui a servi (−1 à 1), sur quelques centimètres. */
const onde = (a, b) => (sin(a * 0.071 + 1.3 * sin(b * 0.043 + 0.6)) + sin(b * 0.093 + 1.1 * sin(a * 0.057 + 2.1)) + 0.5 * sin((a + b) * 0.19 + 0.8)) / 2.5;

/**
 * Bande de cuir : m(a, b) = point de la ligne moyenne (mm) à a (0 à A) et b (0 à B) ; e : épaisseur ; creux(a, b, face) :
 * enfoncement local ; ton(a, b) : teinte. Tranche arrondie sur les quatre bords.
 */
function bande(m, A, B, e, { pa = 1.6, pb = 2.2, creux = null, ton = null, fibre = 0.6, uv0 = [0, 0] } = {}) {
  const sa = stations(A, pa, e / 2), sb = stations(B, pb, e / 2), na = sa.length, nb = sb.length, pos = [], col = [], uv = [], I = [], idx = [new Int32Array(na * nb), new Int32Array(na * nb)];
  const demi = (d) => { const t = min(1, d / (0.9 * e / 2)); return (1 - (1 - t) ** 2.6) ** (1 / 2.6); };
  const u = new THREE.Vector3(), v = new THREE.Vector3(), n = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Vector3(), h = 0.4;
  for (let j = 0; j < nb; j++) for (let i = 0; i < na; i++) {
    const a = sa[i], b = sb[j], da = min(a, A - a), db = min(b, B - b), k = min(demi(da), demi(db)), a0 = max(0, a - h), a1 = min(A, a + h), b0 = max(0, b - h), b1 = min(B, b + h);
    p.set(...m(a, b)); u.set(...m(a1, b)).sub(q.set(...m(a0, b))); v.set(...m(a, b1)).sub(q.set(...m(a, b0)));
    n.crossVectors(u, v).normalize();
    // Tranche coupée : fibres plus claires ; à côté, un liseré bruni par la main et la crasse.
    const bd = min(da, db), bord = exp(-((bd / 0.75) ** 2)), t = (1 + fibre * bord - 0.2 * exp(-((bd - 2) ** 2) / 1.6)) * (1 + 0.1 * onde(a * 1.7, b * 1.3)) * (ton ? ton(a, b) : 1);
    for (const f of [0, 1]) {
      if (f && k === 0) { idx[1][j * na + i] = idx[0][j * na + i]; continue; }
      const c = creux ? creux(a, b, f) : 0, l = (f ? -1 : 1) * max(0, (e / 2) * k - c);
      idx[f][j * na + i] = pos.length / 3;
      pos.push((p.x + n.x * l) / 1000, (p.y + n.y * l) / 1000, (p.z + n.z * l) / 1000);
      const g = t * (1 - 0.45 * min(1, c)); col.push(g, g * (1 + 0.05 * bord), g * (1 + 0.1 * bord)); uv.push(a / CARREAU + uv0[0] + 0.4 * f, b / CARREAU + uv0[1]);
    }
  }
  for (let j = 0; j < nb - 1; j++) for (let i = 0; i < na - 1; i++) for (const f of [0, 1]) {
    const o = j * na + i, w = [idx[f][o], idx[f][o + 1], idx[f][o + na + 1], idx[f][o + na]]; if (f) w.reverse();
    I.push(w[0], w[1], w[2], w[0], w[2], w[3]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(I); geo.computeVertexNormals(); geo.userData.edgeAngle = 179;
  return geo;
}

/** Ligne [[x, y, rayon], …] à coins arrondis → fonction s (mm) → [x, y], et sa longueur. */
function ligne(pts) {
  const p = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y, r] = pts[i], a = pts[i - 1], b = pts[i + 1], la = hypot(a[0] - x, a[1] - y), lb = hypot(b[0] - x, b[1] - y), A = [(a[0] - x) / la, (a[1] - y) / la], B = [(b[0] - x) / lb, (b[1] - y) / lb];
    const d = Math.acos(max(-1, min(1, A[0] * B[0] + A[1] * B[1]))) / 2, t = min(r / Math.tan(d), la * 0.5, lb * 0.5), R = t * Math.tan(d), k = R / sin(d) / hypot(A[0] + B[0], A[1] + B[1]), c = [x + (A[0] + B[0]) * k, y + (A[1] + B[1]) * k];
    const a0 = Math.atan2(y + A[1] * t - c[1], x + A[0] * t - c[0]); let da = Math.atan2(y + B[1] * t - c[1], x + B[0] * t - c[0]) - a0; da -= Math.round(da / (2 * PI)) * 2 * PI;
    for (let q = 0; q <= 14; q++) p.push([c[0] + R * cos(a0 + (da * q) / 14), c[1] + R * sin(a0 + (da * q) / 14)]);
  }
  p.push(pts[pts.length - 1]);
  const s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const f = (v) => { let i = 1; while (i < p.length - 1 && s[i] < v) i++; const t = (v - s[i - 1]) / (s[i] - s[i - 1] || 1); return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t]; };
  return { f, l: s[s.length - 1] };
}
/** Coins coupés en rond au bout d'une bande : demi-largeur restante à la distance d du bout. */
const coin = (w, d, r) => (d >= r ? w : w - r + sqrt(max(0, r * r - (r - d) ** 2)));

// ------------------------------------------------------------------ pièces
/** Repère 1 : dos, une seule bande qui monte contre la clé, passe par-dessus la ceinture et redescend derrière. */
function dos() {
  const zA = -CUIR / 2, zR = -CUIR - PASSANT - CUIR / 2, zJ = -1.5 * CUIR, yT = H - CUIR / 2;
  const L = ligne([[zA, 0], [zA, yT, 4.7], [zR, yT, 4.7], [zR, 40, 14], [zJ, 18, 14], [zJ, 1.5]]), W = large(H), avant = H - 4.7;
  return bande((a, b) => {
    const [z, y] = L.f(b), w = coin(large(y) / 2, min(b, L.l - b), 5), x = ((a / W) * 2 - 1) * w;
    // Derrière, le cuir s'arrondit un peu sur la ceinture ; devant, il reste plaqué sur le fourreau.
    const libre = lisse(avant + 12, avant + 40, b) * lisse(L.l - 24, L.l - 52, b);
    return [x, y, z - libre * (0.9 * (1 - (x / w) ** 2) + 0.5 * onde(x * 1.4, b))];
  }, W, L.l, CUIR, { pa: 2.9, pb: 2.9, creux: (a, b, f) => {
    // Marque des rivets : devant ils sont sous l'aile ; derrière, la contre-rivure serre le cuir.
    const [, y] = L.f(b), x = ((a / W) * 2 - 1) * (large(y) / 2); let c = 0;
    for (const r of rivets) if (f === 0 ? b > avant && r.bas : b < avant && !r.bas) c = max(c, 0.5 * lisse(7.5, 4, hypot(x - r.x, y - r.y)));
    return f === 0 ? c : 0;
  } });
}

const ROND = 13;                                                    // arrondi du cuir entre le devant et les côtés
/** Affaissement du devant (mm, vers la clé) : ventre mou, plis debout qui se creusent vers le bas (photo), plis de travers. */
function affaisse(x, y) {
  const bas = lisse(62, 4, y), pli = (x0, l, f) => f * exp(-(((x - x0 - 1.6 * sin(y * 0.06 + x0)) / l) ** 2));
  let d = bas * (pli(-11.5, 3.2, 2.9) + pli(1.5, 3.6, 2.9) + pli(13, 3, 2.7) - pli(-5, 3, 0.9) - pli(7.5, 2.6, 0.8)) + 1.2 * lisse(40, 0, y);
  for (const [y0, p, l, f, c] of [[84, 0.34, 1.7, 0.75, -13], [70, -0.42, 1.6, 0.8, 14], [52, 0.5, 1.8, 0.8, -15], [97, -0.2, 1.5, 0.5, 9]]) d += f * exp(-(((y - y0 - p * x - 1.2 * sin(x * 0.21)) / l) ** 2) - ((x - c) / 12) ** 2);
  return d - 1.1 * exp(-(((y - 78) / 26) ** 2)) * (1 - (x / 27) ** 2);
}

/** Repère 2 : fourreau, bande cintrée en U dont les deux ailes sont rivetées à plat sur le dos. */
function fourreau() {
  const t = CUIR, zF = AVANT - t / 2 - 0.3, W = large(H) / 2, xP = W - AILE - t / 2;
  const L = ligne([[-W, t / 2], [-xP, t / 2, 3.4], [-xP, zF, ROND], [xP, zF, ROND], [xP, t / 2, 3.4], [W, t / 2]]);
  return bande((a, b) => {
    const y = b, [x0, z0] = L.f(a), d = (large(H) - large(y)) / 2, c = xP - ROND, x = abs(x0) > c ? x0 - Math.sign(x0) * d : (x0 * (c - d)) / c;
    const face = lisse(zF * 0.55, zF, z0), libre = lisse(t, zF * 0.6, z0);
    // Gueule un peu évasée, devant légèrement creusé entre les deux arêtes, bas détendu.
    const z = z0 - face * (0.9 * (1 - (x / (xP - d)) ** 2) * lisse(0, 30, H - y) + 0.35 + 0.5 * onde(x * 2, y) + affaisse(x, y));
    return [x + libre * (1 - face) * (0.9 * onde(y * 1.5, z0 * 3) + Math.sign(x0) * (0.9 * lisse(18, 0, H - y) - 1.5 * lisse(45, 0, y) + 0.8 * exp(-(((y - 72) / 24) ** 2)))), y, z];
  }, L.l, H, t, { pa: 1.8, pb: 2.15, creux: (a, b, f) => {
    if (f === 1) return 0;
    const x = L.f(a)[0], d = (large(H) - large(b)) / 2, z = L.f(a)[1]; if (z > t) return 0; let c = 0;
    for (const r of rivets) c = max(c, 0.75 * lisse(7.2, 4.4, hypot(x - Math.sign(x) * d - r.x, b - r.y)));
    return c;
  }, uv0: [0.13, 0.41], ton: (a, b) => { const [x, z] = L.f(a); return (1 - 0.32 * exp(-(((abs(x) - xP) / 3) ** 2) - (z / 5) ** 2)) * (z > zF * 0.7 ? 1 - 0.07 * max(0, min(3.5, affaisse(x, b))) + 0.1 * exp(-(((abs(x) - xP + ROND * 0.35) / 4) ** 2)) : 1); } });
}

/** Repère 3 : rivet à tête bombée, avec sa contre-rivure ; ceux du bas traversent aussi l'arrière du dos. */
function rivet(S, r) {
  const tete = [[0, 2.35], [1.5, 2.22], [2.7, 1.85], [3.7, 1.2], [4.3, 0.55], [4.5, 0.12], [4.42, -0.15], [4, -0.3]].map(([a, b]) => new THREE.Vector2(a / 1000, b / 1000)).reverse();
  const contre = [[3.7, 0.4], [3.75, -0.25], [3.4, -0.6], [1.9, -0.72], [1.55, -0.45], [0, -0.35]].map(([a, b]) => new THREE.Vector2(a / 1000, b / 1000)).reverse();
  const g = S.group(), z = r.bas ? -2 * CUIR : -CUIR;
  for (const [prof, z0] of [[tete, CUIR - 0.6], [contre, z + 0.45]]) {
    const geo = new THREE.LatheGeometry(prof, 32); geo.userData.edgeAngle = 179;
    const o = new THREE.Mesh(geo, mat('zinc')); o.rotation.x = PI / 2; o.position.z = z0 / 1000; g.add(o);
  }
  g.position.set(r.x / 1000, r.y / 1000, 0);
  return g;
}

/** Tronçon de ceinture : droit dans le passant, cintré autour de la taille au-delà. */
function ceinture() {
  const l = CEINTURE.long, droit = 46, R = 150, z0 = -CUIR - PASSANT / 2, y0 = H - CUIR - 0.6 - CEINTURE.large;
  return bande((a, b) => {
    const s = a - l / 2, k = max(0, abs(s) - droit) / R, sg = Math.sign(s) || 1;
    const x = k ? sg * (droit + R * sin(k)) : s, z = z0 - R * (1 - cos(k)), hors = lisse(48, 90, abs(s));
    return [x + 0, y0 + b - hors * 5 * (max(0, abs(s) - 60) / 105) ** 2 + hors * 0.8 * sin(s * 0.03), z + hors * (0.9 * onde(a, b) + 1.3 * (b / CEINTURE.large - 0.5) ** 2 * 4)];
  }, l, CEINTURE.large, CEINTURE.epais, { pa: 4.2, pb: 4.2, fibre: 0.9, uv0: [0.3, 0.2] });
}

// ------------------------------------------------------------------ clé rangée
/** Étendue en travers du corps de la clé à la cote u (mm depuis le bout du manche). */
function section(u) {
  let a = Infinity, b = -Infinity;
  CORPS.forEach((p, i) => { const q = CORPS[(i + 1) % CORPS.length]; if ((p[0] - u) * (q[0] - u) > 0 || p[0] === q[0]) return; const v = p[1] + ((q[1] - p[1]) * (u - p[0])) / (q[0] - p[0]); a = min(a, v); b = max(b, v); });
  return [a, b];
}
/** La clé descend, manche le premier, jusqu'à ce que les épaules de sa tête touchent la gueule du fourreau (mm). */
export function pose() {
  let u = 180; while (section(u)[1] - section(u)[0] < interieur(H) - 1) u += 0.25;
  const [a, b] = section(u);
  return { u, x: (a + b) / 2, dessus: COTES.L - u, dessous: u - H };
}

/** Mâchoires entrouvertes, comme sur la photo : jour lu entre 12 et 25 mm, à 8 mm près. La tige passe devant l'aile. */
const OUVERTURE = 16;
function cleRangee(S) {
  const p = pieces(OUVERTURE / 1000), q = pose(), g = S.group(p.corps, p.machoire, p.molette);
  g.rotation.x = PI / 2;                                              // tête vers le haut, à plat contre le dos
  g.position.set(q.x / 1000, (H + COTES.L / 2 - q.u) / 1000, (EPAIS / 2 + 1.2) / 1000);
  return g;
}

let GEO = null;
const geometries = () => (GEO ??= { dos: dos(), fourreau: fourreau(), ceinture: ceinture() });
const nappe = (S, geo, m) => S.group(new THREE.Mesh(geo, m));

// ------------------------------------------------------------------ pages
/** L'étui seul : dos replié en passant, fourreau, quatre rivets. */
export function P001(api) {
  const S = api.S, G = geometries();
  api.part('1', nappe(S, G.dos, brun()), [0, 0, -0.05]);
  api.part('2', nappe(S, G.fourreau, brun()), [0, 0, 0.05]);
  rivets.forEach((r, i) => api.part('3', rivet(S, r), [0, 0, 0.1], { noLabel: i > 0 }));
  return { view: { dir: [0.55, 0.35, 1], section: { axis: 'x', pos: 0.5 } } };
}

/** L'étui porté à la ceinture, clé de 12 po rangée. */
export function P002(api) {
  const S = api.S;
  api.part('1', api.sub('P001'), [0, 0, 0]);
  api.part('2', cleRangee(S), [0, 0.2, 0]);
  api.part('3', nappe(S, geometries().ceinture, noir()), [0, 0, -0.08]);
  return { view: { dir: [0.6, 0.3, 1] } };
}

export default { P001, P002 };
