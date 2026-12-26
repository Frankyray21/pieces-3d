// Étui en cuir pour clé à molette, porté à la ceinture, refait à neuf par Opus 5.6 d'après la photo (page P002) et le relevé
// des cotes (page P001). La clé rangée est celle de src/refonte/cle-a-molette/. Relevé et hypothèses : RELEVE.md.
//
// Repère de l'étui, en millimètres : X largeur, Y vers le haut depuis le bord du bas, Z vers l'extérieur ; z = 0 est la face
// avant du dos. Chaque bande de cuir est une nappe (ligne moyenne du cuir) épaissie, à tranche coupée, mate et plus claire.
import * as THREE from 'three';
import { withFinish } from '../../viewer/materials.js';
import { lisse } from '../_molette/solide.js';
import { acier, atelier, cuir as cartes, projeter } from '../_molette/matiere.js';
import { CORPS, EPAIS } from '../cle-a-molette/forme.js';
import { COTES, chrome, pieces } from '../cle-a-molette/index.js';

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
let dessin = null;
const cache = new Map(), CARREAU = 78; // côté du carreau de matière, en mm
/**
 * Patine du cuir, attribut aPatine par sommet : de 0 à 1, lustré et foncé par la main et le frottement ; de 0 à −1,
 * poussière restée dans un creux. Le grain de la matière en découpe le bord.
 */
function patiner(m) {
  let f = m.onBeforeCompile, cle = m.customProgramCacheKey; const copie = m.clone;
  const poser = (s, r) => {
    f.call(m, s, r);
    s.vertexShader = s.vertexShader.replace('void main() {', 'attribute float aPatine;\nvarying float vPatine;\nvoid main() {\n  vPatine = aPatine;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying float vPatine;\nvoid main() {').replace('#include <lights_physical_fragment>', `#ifdef USE_ROUGHNESSMAP
{
  float g = texelRoughness.g, l = clamp( vPatine * ( 1.75 - g ), 0.0, 1.0 ), p = clamp( -vPatine * ( 0.25 + g ), 0.0, 1.0 );
  roughnessFactor = mix( roughnessFactor * ( 1.0 - 0.45 * l ), 1.0, p );
  diffuseColor.rgb = mix( diffuseColor.rgb * ( 1.0 - 0.2 * l ), vec3( 0.2, 0.165, 0.125 ), 0.34 * p );
}
#endif
#include <lights_physical_fragment>`);
  };
  Object.defineProperty(m, 'onBeforeCompile', { get: () => poser, set: (v) => { f = v; }, configurable: true });
  Object.defineProperty(m, 'customProgramCacheKey', { get: () => () => `patine-${cle.call(m)}`, set: (v) => { cle = v; }, configurable: true });
  m.clone = () => patiner(copie.call(m));                                       // la visionneuse copie la matière (survol, coupe)
  return m;
}
/** Cuir pleine fleur, reflet mat et large, sans vernis ; relief : force du grain. */
function cuir(nom, color, roughness, fini, relief = 1) {
  if (!cache.has(nom)) {
    dessin ??= cartes({ graine: 5 });
    const m = new THREE.MeshPhysicalMaterial({ color, roughness, metalness: 0, specularIntensity: 0.4, vertexColors: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...dessin });
    m.name = nom; m.normalScale.setScalar(relief);
    cache.set(nom, patiner(withFinish(m, 'cast', { fine: 0, wave: 0.012, rough: 0.08, tint: 0.09, fs: 42, cs: 11, env: 1, tache: 0.8, ...fini })));
  }
  return cache.get(nom);
}
const brun = () => cuir('cuir_etui', 0x795c47, 0.84, {}, 0.72);
const noir = () => cuir('cuir_ceinture', 0x4a433d, 0.78, { env: 1.3 }, 0.8);
/** Tranche coupée : cœur du cuir, mat et plus clair, sans fleur ; celle de la ceinture est teinte. */
const coupe = () => cuir('tranche_etui', 0xb39a78, 1, { tint: 0.16, env: 0.7 }, 0.8);
const coupeNoire = () => cuir('tranche_ceinture', 0x4d443c, 0.95, { env: 1 }, 0.6);

let carteAcier = null;
/** Chrome de la clé rangée et des rivets : clair comme sur la photo, micro-rayé par les passages dans l'étui, marqué par les doigts. */
function acierUse(nom = 'chrome_outil', params = {}) {
  carteAcier ??= { envMap: atelier(true), ...acier({ graine: 17, rayures: 900, piqures: 160, voile: 0.4, relief: 0.55, doigts: 6 }) };
  return chrome(`etui_${nom}`, { ...carteAcier, ...params });
}

// ------------------------------------------------------------------ nappe de cuir
/** Suite de stations de 0 à l (mm) : serrées près des deux bords, où la tranche s'arrondit, et autour des points « serre ». */
function stations(l, pas, e, serre = []) {
  const bord = [0, 0.2, 0.55, 1.1].map((k) => k * e), n = max(2, Math.round((l - 2.2 * e) / pas)), out = [];
  for (let i = 1; i < n; i++) { const v = 1.1 * e + ((l - 2.2 * e) * i) / n; if (!serre.some((c) => abs(v - c) < 8)) out.push(v); }
  for (const c of serre) for (let v = -7.5; v <= 7.6; v += 1.5) out.push(c + v);
  return [...bord, ...out.sort((x, y) => x - y), ...bord.map((b) => l - b).reverse()];
}
/** Petites irrégularités d'un cuir qui a servi (−1 à 1), sur quelques centimètres. */
const onde = (a, b) => (sin(a * 0.071 + 1.3 * sin(b * 0.043 + 0.6)) + sin(b * 0.093 + 1.1 * sin(a * 0.057 + 2.1)) + 0.5 * sin((a + b) * 0.19 + 0.8)) / 2.5;

/**
 * Bande de cuir : m(a, b) = point de la ligne moyenne (mm) à a (0 à A) et b (0 à B) ; e : épaisseur ; creux(a, b, face) :
 * enfoncement local ; ton(a, b) : teinte ; patine(a, b) : lustré (+) ou poussière (−). Retourne la peau et sa tranche, à part : coupée, à peine bombée, bords rabattus.
 */
function bande(m, A, B, e, { pa = 1.6, pb = 2.2, creux = null, ton = null, patine = null, uv0 = [0, 0], serre = [] } = {}) {
  const sa = stations(A, pa, e / 2), sb = stations(B, pb, e / 2, serre), na = sa.length, nb = sb.length, pos = [], col = [], uv = [], pat = [], I = [], idx = [new Int32Array(na * nb), new Int32Array(na * nb)], bords = new Map();
  const demi = (d) => { const t = min(1, d / 0.9); return 0.76 + 0.24 * sqrt(1 - (1 - t) ** 2); };
  const u = new THREE.Vector3(), v = new THREE.Vector3(), n = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Vector3(), h = 0.4;
  for (let j = 0; j < nb; j++) for (let i = 0; i < na; i++) {
    const a = sa[i], b = sb[j], da = min(a, A - a), db = min(b, B - b), k = min(demi(da), demi(db)), a0 = max(0, a - h), a1 = min(A, a + h), b0 = max(0, b - h), b1 = min(B, b + h);
    p.set(...m(a, b)); u.set(...m(a1, b)).sub(q.set(...m(a0, b))); v.set(...m(a, b1)).sub(q.set(...m(a, b0)));
    n.crossVectors(u, v).normalize();
    // Près du bord, un liseré bruni par la main et la crasse, plus ou moins large.
    const bd = min(da, db), t = (1 - 0.16 * exp(-((bd / (1.5 + 0.5 * onde(a * 2, b * 2))) ** 2))) * (1 + 0.07 * onde(a * 1.7, b * 1.3)) * (ton ? ton(a, b) : 1);
    if (bd === 0) bords.set(j * na + i, [u.clone().normalize(), v.clone().normalize()]);
    const pt = max(-1, min(1, (patine ? patine(a, b) : 0) + 0.3 * exp(-((bd / 2.5) ** 2))));
    for (const f of [0, 1]) {
      pat.push(f ? 0 : pt);
      const c = creux ? creux(a, b, f) : 0, l = (f ? -1 : 1) * max(0, (e / 2) * k - c);
      idx[f][j * na + i] = pos.length / 3;
      pos.push((p.x + n.x * l) / 1000, (p.y + n.y * l) / 1000, (p.z + n.z * l) / 1000);
      const g = t * (1 - 0.4 * min(1, c) * min(1, c)); col.push(g, g, g); uv.push(a / CARREAU + uv0[0] + 0.4 * f, b / CARREAU + uv0[1]);
    }
  }
  for (let j = 0; j < nb - 1; j++) for (let i = 0; i < na - 1; i++) for (const f of [0, 1]) {
    const o = j * na + i, w = [idx[f][o], idx[f][o + 1], idx[f][o + na + 1], idx[f][o + na]]; if (f) w.reverse();
    I.push(w[0], w[1], w[2], w[0], w[2], w[3]);
  }
  // Tranche : quatre côtés, du dessus au dessous, couches de fibres couchées le long du bord.
  const tp = [], tc = [], tu = [], ti = [], R = [1, 0.5, 0, -0.5, -1], TON = [0.62, 0.98, 1.06, 0.96, 0.6];
  for (const [parA, fixe, sens] of [[true, 0, -1], [true, nb - 1, 1], [false, 0, -1], [false, na - 1, 1]]) {
    // Sens des faces : il dépend du côté ; la normale du cuir (u × v) sort toujours sur la face 0.
    const S1 = parA ? sa : sb, n1 = S1.length, fin = S1[n1 - 1], o = tp.length / 3;
    for (let i = 0; i < n1; i++) {
      const c = parA ? fixe * na + i : i * na + fixe, [U, V2] = bords.get(c), s = S1[i], g = 0.3 * min(1, s / 0.9, (fin - s) / 0.9), D = parA ? V2 : U;
      const h0 = idx[0][c] * 3, h1 = idx[1][c] * 3;
      R.forEach((q, r) => {
        const w = (1 + q) / 2, x = g * (1 - q * q) * sens;
        for (let d = 0; d < 3; d++) tp.push(pos[h0 + d] * w + pos[h1 + d] * (1 - w) + (D.getComponent(d) * x) / 1000);
        const t = TON[r] * (1 + 0.14 * onde(s * 5 + 40 * fixe, r * 23)); tc.push(t, t * (0.985 + 0.015 * w), t * 0.98);
        tu.push(s / CARREAU / 4 + 0.37 * fixe, (q * e) / 2 / CARREAU + 0.21);
      });
      if (i < n1 - 1) for (let r = 0; r < 4; r++) { const v0 = o + i * 5 + r, w = [v0, v0 + 1, v0 + 6, v0 + 5]; if ((sens > 0) === parA) w.reverse(); ti.push(w[0], w[1], w[2], w[0], w[2], w[3]); }
    }
  }
  const faire = (P, C, T, J, K = new Array(P.length / 3).fill(0)) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); geo.setAttribute('aPatine', new THREE.Float32BufferAttribute(K, 1)); geo.setIndex(J); geo.computeVertexNormals(); geo.userData.edgeAngle = 179;
    return geo;
  };
  return [faire(pos, col, uv, I, pat), faire(tp, tc, tu, ti)];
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
  const L = ligne([[zA, 0], [zA, yT, 4.7], [zR, yT, 4.7], [zR, 42, 62], [zJ, 18, 62], [zJ, 1.5]]), W = large(H), avant = H - 4.7;
  return bande((a, b) => {
    const [z, y] = L.f(b), w = coin(large(y) / 2, min(b, L.l - b), 5), x = ((a / W) * 2 - 1) * w;
    // Derrière, le cuir s'arrondit un peu sur la ceinture ; devant, il reste plaqué sur le fourreau.
    const libre = lisse(avant + 12, avant + 40, b) * lisse(L.l - 24, L.l - 52, b);
    return [x, y, z - libre * (0.9 * (1 - (x / w) ** 2) + 0.5 * onde(x * 1.4, b))];
  }, W, L.l, CUIR, { pa: 2.7, pb: 3.2, serre: [L.l - 9.5, H - RIVET.haut + 9], patine: (a, b) => {
    // Lustré au pli du haut et là où le passant bombe sur la ceinture ; poussière sous le coude et autour des contre-rivures.
    const [z, y] = L.f(b); if (b < avant - 6) return 0;
    const x = ((a / W) * 2 - 1) * (large(y) / 2); let p = 0.55 * lisse(H - 14, H - 1, y) + 0.5 * exp(-(((y - 78 - 5 * onde(x * 2, 7)) / 22) ** 2)) * (1 - (x / 40) ** 2) * (0.8 + 0.5 * onde(x * 2.2, y)) - 0.6 * exp(-(((y - 24) / 9) ** 2)) * (0.7 + 0.5 * onde(x * 2, y * 2));
    if (z < zJ + 1) for (const r of rivets) if (r.bas) p -= 0.7 * exp(-(((hypot(x - r.x, y - r.y) - 5) / 2.2) ** 2));
    return p;
  }, creux: (a, b, f) => {
    // Marque des rivets : devant ils sont sous l'aile ; derrière, la contre-rivure serre le cuir.
    const [, y] = L.f(b), x = ((a / W) * 2 - 1) * (large(y) / 2); let c = 0;
    for (const r of rivets) if (f === 0 ? b > avant && r.bas : b < avant && !r.bas) c = max(c, 1.05 * lisse(9.5, 4, hypot(x - r.x, y - r.y)));
    return f === 0 ? c : 0;
  } });
}

const ROND = 13;                                                    // arrondi du cuir entre le devant et les côtés
/**
 * Affaissement du devant (mm, vers la clé) : trois plis debout, inégaux, qui naissent à des hauteurs différentes, se creusent
 * et se rapprochent vers le bas (photo) ; ventre mou plus haut. Aucun pli de travers.
 */
function affaisse(x, y) {
  // Le devant s'est creusé sur toute sa hauteur entre lui et l'aile droite (photo) ; la gueule, tenue par la clé, reste ronde.
  let d = 1.3 * lisse(45, 0, y) + 3.6 * exp(-(((x - 20.5 + 0.02 * y) / 4.6) ** 2)) * lisse(H - 4, H - 42, y) - 1.7 * exp(-(((y - 84) / 24) ** 2)) * (1 - (x / 27) ** 2);
  // Place au bord du bas, pente, largeur en bas, creux, hauteur où il naît, bord raide (−1 gauche, 1 droite).
  for (const [x0, p, l, f, h, r] of [[-8.5, -0.055, 3.6, 4.6, 104, 1], [3.6, 0.03, 2.6, 2.9, 58, -1], [11.5, 0.05, 4.4, 4.2, 118, 1]]) {
    const u = (x - x0 - p * y - 0.9 * sin(y * 0.047 + x0)) / (l * (1 + y / 70)), a = u * r > 0 ? 2.2 : 0.8;
    d += f * lisse(h, 0, y) ** 1.25 * (exp(-a * u * u) - 0.42 * exp(-0.9 * (u + 1.9 * r) ** 2));
  }
  return d;
}

/** Repère 2 : fourreau, bande cintrée en U dont les deux ailes sont rivetées à plat sur le dos. */
function fourreau() {
  const t = CUIR, zF = AVANT - t / 2 - 0.3, W = large(H) / 2, xP = W - AILE - t / 2;
  const L = ligne([[-W, t / 2], [-xP, t / 2, 3.4], [-xP, zF, ROND], [xP, zF, ROND], [xP, t / 2, 3.4], [W, t / 2]]);
  return bande((a, b) => {
    const y = b, [x0, z0] = L.f(a), d = (large(H) - large(y)) / 2, c = xP - ROND; let x = abs(x0) > c ? x0 - Math.sign(x0) * d : (x0 * (c - d)) / c;
    // Coins de l'aile coupés en rond comme ceux du dos : les épaisseurs tombent ensemble.
    const aile = xP - d + 3, bout = large(y) / 2; if (abs(x) > aile && z0 < t) x = Math.sign(x) * (aile + ((abs(x) - aile) * (coin(bout, min(y, H - y), 5) - aile)) / (bout - aile));
    const face = lisse(zF * 0.55, zF, z0), libre = lisse(t, zF * 0.6, z0);
    // Gueule un peu évasée, devant légèrement creusé entre les deux arêtes, bas détendu.
    const z = z0 - face * (0.9 * (1 - (x / (xP - d)) ** 2) * lisse(0, 30, H - y) + 0.35 + 0.5 * onde(x * 2, y) + affaisse(x, y));
    return [x + libre * (1 - face) * (0.9 * onde(y * 1.5, z0 * 3) + Math.sign(x0) * (0.9 * lisse(18, 0, H - y) - 1.5 * lisse(45, 0, y) + 0.8 * exp(-(((y - 72) / 24) ** 2)) - 1.1 * exp(-(((y - RIVET.bas) / 17) ** 2)) - 1.1 * exp(-(((y - RIVET.haut) / 6.5) ** 2)))), y, z];
  }, L.l, H, t, { pa: 1.75, pb: 3.1, serre: [RIVET.bas, RIVET.haut], creux: (a, b, f) => {
    if (f === 1) return 0;
    const x = L.f(a)[0], d = (large(H) - large(b)) / 2, z = L.f(a)[1]; if (z > t) return 0; let c = 0;
    for (const r of rivets) c = max(c, 1.3 * lisse(9.8, 4, hypot(x - Math.sign(x) * d - r.x, b - r.y)));
    return c;
  }, patine: (a, b) => {
    // Lustré sur les bourrelets et la gueule, où passent la main et la clé ; poussière au fond des plis et contre l'aile.
    const [x, z] = L.f(a), dessus = lisse(zF * 0.5, zF * 0.85, z), d = affaisse(x, b), o = onde(x * 2.3, b * 1.2);
    let p = dessus * (0.75 * lisse(1.2, -1.8, d) * (0.75 + 0.5 * o) + 0.55 * lisse(H - 16, H - 2, b) - 0.65 * lisse(2.4, 5.6, d)) - 0.75 * exp(-(((abs(x) - xP) / 2.8) ** 2) - (z / 5) ** 2) * (0.75 + 0.5 * o);
    const e = (large(H) - large(b)) / 2; if (z < t) for (const r of rivets) p -= 0.7 * exp(-(((hypot(x - Math.sign(x) * e - r.x, b - r.y) - 5.2) / 2) ** 2));
    return p;
  }, uv0: [0.13, 0.41], ton: (a, b) => { const [x, z] = L.f(a); return (1 - 0.42 * exp(-(((abs(x) - xP) / 2.6) ** 2) - (z / 5) ** 2)) * (z > zF * 0.7 ? 1 - 0.075 * max(0, min(5, affaisse(x, b))) + 0.1 * exp(-(((abs(x) - xP + ROND * 0.35) / 4) ** 2)) : 1); } });
}

/** Repère 3 : rivet à tête bombée, un peu aplatie au marteau, enfoncée dans le cuir ; contre-rivure derrière le dos. */
function rivet(S, r, i) {
  const tete = [[0, 2.02], [1.3, 1.98], [2.4, 1.76], [3.4, 1.22], [4.15, 0.58], [4.5, 0.12], [4.42, -0.15], [4, -0.3]].map(([a, b]) => new THREE.Vector2(a / 1000, b / 1000)).reverse();
  const contre = [[3.7, 0.4], [3.75, -0.25], [3.4, -0.6], [1.9, -0.72], [1.55, -0.45], [0, -0.35]].map(([a, b]) => new THREE.Vector2(a / 1000, b / 1000)).reverse();
  const g = S.group(), z = r.bas ? -2 * CUIR : -CUIR;
  for (const [prof, z0, k] of [[tete, CUIR - 1.05, 0], [contre, z + 0.7, 1]]) {
    const geo = new THREE.LatheGeometry(prof, 28), P = geo.attributes.position, n = P.count, col = [], creux = [];
    // Coups de marteau : la tête n'est pas ronde au micron. Crasse et piqûres au ras du cuir.
    for (let q = 0; q < n; q++) {
      const x = P.getX(q) * 1000, y = P.getY(q) * 1000, w = P.getZ(q) * 1000, ro = hypot(x, w), a = Math.atan2(w, x);
      if (!k) P.setY(q, (y - 0.16 * exp(-((x - 1.1 * cos(i * 2.1)) ** 2 + (w - 1.1 * sin(i * 2.1)) ** 2) / 1.1) + 0.05 * sin(2 * a + i) * (ro / 4.5)) / 1000);
      const t = 1 - 0.55 * lisse(3.4, 4.4, ro); col.push(t, t * 0.985, t * 0.96); creux.push(0.55 * lisse(3.7, 4.5, ro));
    }
    geo.computeVertexNormals(); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('aCreux', new THREE.Float32BufferAttribute(creux, 1)); geo.userData.edgeAngle = 179;
    const o = new THREE.Mesh(projeter(geo, 60, [i * 0.23, i * 0.41]), acierUse('metal_rivet', { roughness: 0.42 })); o.rotation.x = PI / 2; o.position.z = z0 / 1000; g.add(o);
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
  }, l, CEINTURE.large, CEINTURE.epais, { pa: 5, pb: 4.4, uv0: [0.3, 0.2], patine: (a, b) => { const s = abs(a - l / 2); return 0.6 * lisse(0.2, 0.8, onde(a * 0.8, b * 1.6) + 0.35) + 0.4 * exp(-(((s - 52) / 9) ** 2)) - 0.55 * exp(-(((s - 39) / 3) ** 2)); } });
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
  const p = pieces(OUVERTURE / 1000, acierUse), q = pose(), g = S.group(p.corps, p.machoire, p.molette);
  g.rotation.x = PI / 2;                                              // tête vers le haut, à plat contre le dos
  g.position.set(q.x / 1000, (H + COTES.L / 2 - q.u) / 1000, (EPAIS / 2 + 1.2) / 1000);
  return g;
}

let GEO = null;
const geometries = () => (GEO ??= { dos: dos(), fourreau: fourreau(), ceinture: ceinture() });
const nappe = (S, [peau, tranche], m, bord) => S.group(new THREE.Mesh(peau, m), new THREE.Mesh(tranche, bord));

// ------------------------------------------------------------------ pages
/** L'étui seul : dos replié en passant, fourreau, quatre rivets. */
export function P001(api) {
  const S = api.S, G = geometries();
  api.part('1', nappe(S, G.dos, brun(), coupe()), [0, 0, -0.05]);
  api.part('2', nappe(S, G.fourreau, brun(), coupe()), [0, 0, 0.05]);
  rivets.forEach((r, i) => api.part('3', rivet(S, r, i), [0, 0, 0.1], { noLabel: i > 0 }));
  return { view: { dir: [0.55, 0.35, 1], section: { axis: 'x', pos: 0.5 } } };
}

/** L'étui porté à la ceinture, clé de 12 po rangée. */
export function P002(api) {
  const S = api.S;
  api.part('1', api.sub('P001'), [0, 0, 0]);
  api.part('2', cleRangee(S), [0, 0.2, 0]);
  api.part('3', nappe(S, geometries().ceinture, noir(), coupeNoire()), [0, 0, -0.08]);
  return { view: { dir: [0.6, 0.3, 1] } };
}

export default { P001, P002 };
