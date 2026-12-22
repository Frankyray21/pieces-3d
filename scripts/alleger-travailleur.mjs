// Version légère du travailleur pour les téléphones et les tablettes : même corps, mêmes vêtements, même squelette et
// mêmes noms (matières, os), dans un fichier environ quatre fois plus petit.
//   - retirés : les animations (jamais jouées : les postures viennent des os, decor/travailleurs.js) et les pièces que le
//     simulateur ne montre pas sur ces appareils (dents, M_Hide, voile et liquide des yeux) ;
//   - facettes : arêtes repliées du moins visible au plus visible (erreur quadrique de Garland et Heckbert), jamais sur
//     une couture de texture ni sur un bord ; écart maximal ERREUR_MAX ;
//   - sommets : positions au 1/8192 m (0,12 mm), normales au 1/128, texture au 1/4096, attaches aux os au 1/256, tous en
//     nombres à virgule comme dans le fichier complet (decor/travailleurs.js réécrit positions et attaches) ;
//   - images : 512 px au plus, en WebP (Pillow) ;
//   - codage : EXT_meshopt_compression, lu par le même décodeur que le fichier complet (three/examples/jsm/libs).
// Codeurs écrits d'après la description publique de EXT_meshopt_compression (Khronos) et de meshoptimizer (licence MIT) ;
// chaque bloc est relu avec le décodeur de la page avant d'être écrit.
//
// Usage : node scripts/alleger-travailleur.mjs [facettes gardées, 0.5 par défaut]
// Lit public/simulateur-du/modeles/T1_Travailleur.glb, écrit T1_Travailleur_leger.glb à côté (python3 et Pillow requis).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const DOSSIER = path.join(import.meta.dirname, '../public/simulateur-du/modeles');
const GARDE = Number(process.argv[2]) || 0.5;
const ERREUR_MAX = 0.0012;     // m : écart le plus grand entre la surface pliée et celle du fichier complet
const COTE_IMAGE = 512;        // px
const RETIRES = /^(MI_Teeth_Baked|M_Hide|MI_Face_EyeShell|MI_Face_LacrimalFluid)$/;
await MeshoptDecoder.ready;

// ------------------------------------------------------------------ lecture du GLB
const src = fs.readFileSync(path.join(DOSSIER, 'T1_Travailleur.glb'));
const nj = src.readUInt32LE(12);
const G = JSON.parse(src.subarray(20, 20 + nj).toString('utf8'));
const bin = src.subarray(20 + nj + 8);
const TYPES = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const NB = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

/** Octets d'une vue du tampon, décodés. */
function octets(i) {
  const v = G.bufferViews[i], c = v.extensions?.EXT_meshopt_compression;
  if (!c) return new Uint8Array(bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength));
  const out = new Uint8Array(c.count * c.byteStride);
  MeshoptDecoder.decodeGltfBuffer(out, c.count, c.byteStride, bin.subarray(c.byteOffset || 0, (c.byteOffset || 0) + c.byteLength), c.mode, c.filter);
  return out;
}
/** Valeurs d'un accesseur, serrées, dans son type. */
function valeurs(i) {
  const a = G.accessors[i], T = TYPES[a.componentType], n = NB[a.type], v = G.bufferViews[a.bufferView], o = octets(a.bufferView);
  const pas = v.byteStride || n * T.BYTES_PER_ELEMENT, out = new T(a.count * n), d = new DataView(o.buffer, o.byteOffset, o.byteLength);
  const lire = { 5120: 'getInt8', 5121: 'getUint8', 5122: 'getInt16', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' }[a.componentType];
  for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) out[k * n + c] = d[lire]((a.byteOffset || 0) + k * pas + c * T.BYTES_PER_ELEMENT, true);
  return out;
}

// ------------------------------------------------------------------ facettes : plis d'arêtes
/** Replie des arêtes jusqu'à la part voulue. A : { POSITION, NORMAL, TEXCOORD_0, JOINTS_0, WEIGHTS_0 }, I : indices. */
function plier(A, I, part) {
  const P = A.POSITION, N = A.NORMAL, U = A.TEXCOORD_0, nv = P.length / 3, but = Math.floor((I.length / 3) * part);
  // sommets au même endroit : couture (texture, arête vive) ; ils ne bougent pas
  const cles = new Map(), lieu = new Int32Array(nv), combien = [];
  for (let i = 0; i < nv; i++) {
    const k = `${P[i * 3]},${P[i * 3 + 1]},${P[i * 3 + 2]}`; let g = cles.get(k);
    if (g === undefined) { g = combien.length; cles.set(k, g); combien.push(0); }
    lieu[i] = g; combien[g]++;
  }
  const tris = []; const autour = Array.from({ length: nv }, () => new Set());
  for (let t = 0; t < I.length; t += 3) { const T = [I[t], I[t + 1], I[t + 2]]; if (T[0] === T[1] || T[1] === T[2] || T[0] === T[2]) continue; T.forEach((v) => autour[v].add(tris.length)); tris.push(T); }
  // sommets fixes : couture, bord ouvert, arête partagée par plus de deux facettes
  const fixe = new Uint8Array(nv), aretes = new Map();
  for (const T of tris) for (let k = 0; k < 3; k++) { const a = lieu[T[k]], b = lieu[T[(k + 1) % 3]], c = a < b ? a * 4e6 + b : b * 4e6 + a; aretes.set(c, (aretes.get(c) || 0) + 1); }
  for (const T of tris) for (let k = 0; k < 3; k++) { const a = lieu[T[k]], b = lieu[T[(k + 1) % 3]], c = a < b ? a * 4e6 + b : b * 4e6 + a; if (aretes.get(c) !== 2) { fixe[T[k]] = 1; fixe[T[(k + 1) % 3]] = 1; } }
  for (let i = 0; i < nv; i++) if (combien[lieu[i]] > 1) fixe[i] = 1;
  const sous = (a, b) => [P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]];
  const vect = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const plan = (T) => { const n = vect(sous(T[1], T[0]), sous(T[2], T[0])), l = Math.hypot(...n) || 1e-20; return [n[0] / l, n[1] / l, n[2] / l, l / 2]; };
  // quadriques (somme des plans, pondérés par l'aire) : 10 nombres et l'aire totale
  const Q = new Float64Array(nv * 11);
  const ajoute = (v, n, d, w) => { const q = v * 11, c = [n[0], n[1], n[2], d]; let k = 0; for (let i = 0; i < 4; i++) for (let j = i; j < 4; j++) Q[q + k++] += w * c[i] * c[j]; Q[q + 10] += w; };
  for (const T of tris) { const [x, y, z, a] = plan(T), d = -(x * P[T[0] * 3] + y * P[T[0] * 3 + 1] + z * P[T[0] * 3 + 2]); for (const v of T) ajoute(v, [x, y, z], d, a); }
  const erreur = (u, v) => {   // écart (m) du point v aux plans réunis de u et v
    const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; let e = 0, a = 0;
    for (const s of [u, v]) { const q = s * 11; e += Q[q] * x * x + 2 * Q[q + 1] * x * y + 2 * Q[q + 2] * x * z + 2 * Q[q + 3] * x + Q[q + 4] * y * y + 2 * Q[q + 5] * y * z + 2 * Q[q + 6] * y + Q[q + 7] * z * z + 2 * Q[q + 8] * z + Q[q + 9]; a += Q[q + 10]; }
    return Math.sqrt(Math.max(0, e) / (a || 1e-20));
  };
  const poids = (u, v) => {    // différence d'attache aux os (0 à 1)
    const m = new Map(); for (let k = 0; k < 4; k++) { const a = A.JOINTS_0[u * 4 + k], b = A.JOINTS_0[v * 4 + k]; m.set(a, (m.get(a) || 0) + A.WEIGHTS_0[u * 4 + k]); m.set(b, (m.get(b) || 0) - A.WEIGHTS_0[v * 4 + k]); }
    let s = 0; for (const x of m.values()) s += Math.abs(x); return s / 2;
  };
  // coût d'un pli u → v : écart de forme, puis un peu de l'ombrage, des attaches et de la longueur (facettes régulières)
  const cout = (u, v) => {
    const e = erreur(u, v); if (e > ERREUR_MAX) return Infinity;
    const l = Math.hypot(...sous(u, v)), n = 1 - (N[u * 3] * N[v * 3] + N[u * 3 + 1] * N[v * 3 + 1] + N[u * 3 + 2] * N[v * 3 + 2]);
    return e + 0.15 * l * Math.max(0, n) + 0.05 * l * poids(u, v) + 0.01 * l;
  };
  /** Le pli retourne ou écrase une facette, ou relie deux morceaux déjà voisins ailleurs. */
  const refuse = (u, v) => {
    const vu = new Set(), vv = new Set(); let communs = 0;
    for (const t of autour[u]) for (const x of tris[t]) vu.add(x);
    for (const t of autour[v]) for (const x of tris[t]) vv.add(x);
    for (const x of vu) if (x !== u && x !== v && vv.has(x)) communs++;
    if (communs !== 2) return true;
    for (const t of autour[u]) {
      const T = tris[t]; if (T.includes(v)) continue;
      const a = plan(T), b = plan(T.map((x) => (x === u ? v : x)));
      if (a[0] * b[0] + a[1] * b[1] + a[2] * b[2] < 0.6 || b[3] < 1e-10) return true;
      // sens de la facette dans la texture gardé (pas de pli de l'image)
      const s = (L) => (U[L[1] * 2] - U[L[0] * 2]) * (U[L[2] * 2 + 1] - U[L[0] * 2 + 1]) - (U[L[2] * 2] - U[L[0] * 2]) * (U[L[1] * 2 + 1] - U[L[0] * 2 + 1]);
      if (s(T) * s(T.map((x) => (x === u ? v : x))) < 0) return true;
    }
    return false;
  };
  // file de priorité (tas), entrées périmées écartées par version
  const tas = [], version = new Int32Array(nv);
  const monte = (i) => { while (i) { const p = (i - 1) >> 1; if (tas[p][0] <= tas[i][0]) break; [tas[p], tas[i]] = [tas[i], tas[p]]; i = p; } };
  const descend = () => { let i = 0; for (;;) { let m = i; for (const f of [2 * i + 1, 2 * i + 2]) if (f < tas.length && tas[f][0] < tas[m][0]) m = f; if (m === i) return; [tas[m], tas[i]] = [tas[i], tas[m]]; i = m; } };
  const pousser = (u) => {
    if (fixe[u] || !autour[u].size) return; let mieux = null;
    const vois = new Set(); for (const t of autour[u]) for (const x of tris[t]) if (x !== u) vois.add(x);
    for (const v of vois) { const c = cout(u, v); if (c < (mieux?.[0] ?? Infinity) && !refuse(u, v)) mieux = [c, u, v, version[u]]; }
    if (mieux) { tas.push(mieux); monte(tas.length - 1); }
  };
  for (let u = 0; u < nv; u++) pousser(u);
  let reste = tris.length; const mort = new Uint8Array(tris.length);
  while (reste > but && tas.length) {
    const [, u, v, ver] = tas[0]; const f = tas.pop(); if (tas.length) { tas[0] = f; descend(); }
    if (ver !== version[u] || !autour[u].size) continue;
    if (refuse(u, v)) { version[u]++; pousser(u); continue; }
    const touches = new Set();
    for (const t of [...autour[u]]) {
      const T = tris[t]; T.forEach((x) => touches.add(x));
      if (T.includes(v)) { T.forEach((x) => autour[x].delete(t)); mort[t] = 1; reste--; } else { T[T.indexOf(u)] = v; autour[v].add(t); }
    }
    autour[u].clear(); for (let k = 0; k < 11; k++) Q[v * 11 + k] += Q[u * 11 + k];
    for (const t of autour[v]) tris[t].forEach((x) => touches.add(x));
    for (const x of touches) if (x !== u) { version[x]++; pousser(x); }
  }
  return tris.filter((_, t) => !mort[t]);
}

/** Facettes rangées de proche en proche (peu de sauts entre sommets : mieux codé, et moins de travail à l'affichage). */
function ranger(tris, nv) {
  const autour = Array.from({ length: nv }, () => []); tris.forEach((T, t) => T.forEach((v) => autour[v].push(t)));
  const fait = new Uint8Array(tris.length), vie = Int32Array.from(autour, (L) => L.length), age = new Int32Array(nv).fill(-1e6), out = [];
  let temps = 0, curseur = 0, fan = tris.length ? tris[0][0] : -1; const pile = [];
  while (fan >= 0) {   // Tipsify (Sander, Nehab et Barczak), mémoire de 16 sommets
    const cand = [];
    for (const t of autour[fan]) {
      if (fait[t]) continue; fait[t] = 1; out.push(tris[t]);
      for (const v of tris[t]) { vie[v]--; cand.push(v); pile.push(v); if (temps - age[v] > 16) age[v] = temps++; }
    }
    let m = -1, p = -1;
    for (const v of cand) if (vie[v] > 0) { const q = temps - age[v] + 2 * vie[v] <= 16 ? temps - age[v] : 0; if (q > p) { p = q; m = v; } }
    while (m < 0 && pile.length) { const v = pile.pop(); if (vie[v] > 0) m = v; }
    while (m < 0 && curseur < nv) { if (vie[curseur] > 0) m = curseur; curseur++; }
    fan = m;
  }
  return out;
}

// ------------------------------------------------------------------ codage meshopt
/** Sommets : par octet, écart au sommet précédent, par groupes de 16 (0, 2, 4 ou 8 bits par valeur). */
function coderSommets(o, n, pas) {
  const out = [0xa0], bloc = Math.min(256, Math.floor(8192 / pas) & ~15), avant = o.slice(0, pas), premier = o.slice(0, pas);
  for (let d = 0; d < n; d += bloc) {
    const m = Math.min(bloc, n - d), groupes = Math.ceil(m / 16);
    for (let k = 0; k < pas; k++) {
      const z = new Uint8Array(groupes * 16); let p = avant[k];
      for (let i = 0; i < m; i++) { const v = o[(d + i) * pas + k], e = (v - p) & 255; z[i] = ((e << 1) ^ (e & 128 ? 255 : 0)) & 255; p = v; }
      const tete = out.length; for (let i = 0; i < Math.ceil(groupes / 4); i++) out.push(0);
      for (let g = 0; g < groupes; g++) {
        const L = z.subarray(g * 16, g * 16 + 16); let mode = 3, taille = 16;
        if (L.every((x) => !x)) { mode = 0; taille = 0; } else for (const [b, fixe, lim] of [[1, 4, 3], [2, 8, 15]]) { const t = fixe + L.reduce((q, x) => q + (x >= lim ? 1 : 0), 0); if (t < taille) { taille = t; mode = b; } }
        out[tete + (g >> 2)] |= mode << ((g & 3) * 2);
        if (mode === 3) out.push(...L);
        else if (mode) {
          const bits = mode === 1 ? 2 : 4, lim = (1 << bits) - 1, par = 8 / bits, suite = [];
          for (let i = 0; i < 16; i += par) { let x = 0; for (let j = 0; j < par; j++) { const v = Math.min(lim, L[i + j]); x = (x << bits) | v; if (v === lim) suite.push(L[i + j]); } out.push(x); }
          out.push(...suite);
        }
      }
      avant[k] = p;
    }
  }
  for (let i = pas; i < 32; i++) out.push(0);
  out.push(...premier);
  return Uint8Array.from(out);
}

/** Triangles (version 1) : arêtes et sommets récents dans deux files de 16. */
function coderTriangles(I) {
  const AUX = [0x00, 0x76, 0x87, 0x56, 0x67, 0x78, 0xa9, 0x86, 0x65, 0x89, 0x68, 0x98, 0x01, 0x69, 0, 0];
  const ORDRE = [[0, 1, 2], [1, 2, 0], [2, 0, 1]], codes = [], data = [];
  let fa = Array.from({ length: 16 }, () => [-1, -1]), fs_ = new Array(16).fill(-1), oa = 0, ov = 0, suivant = 0, dernier = 0;
  const arete = (a, b, c) => { for (let i = 0; i < 16; i++) { const [x, y] = fa[(oa - 1 - i) & 15]; if (x === a && y === b) return i * 4; if (x === b && y === c) return i * 4 + 1; if (x === c && y === a) return i * 4 + 2; } return -1; };
  const sommet = (v) => { for (let i = 0; i < 16; i++) if (fs_[(ov - 1 - i) & 15] === v) return i; return -1; };
  const pa = (a, b) => { fa[oa] = [a, b]; oa = (oa + 1) & 15; }, pv = (v) => { fs_[ov] = v; ov = (ov + 1) & 15; };
  const index = (v) => { const d = v - dernier; let z = ((d << 1) ^ (d >> 31)) >>> 0; do { data.push((z & 127) | (z > 127 ? 128 : 0)); z >>>= 7; } while (z); dernier = v; };
  for (let t = 0; t < I.length; t += 3) {
    const fer = arete(I[t], I[t + 1], I[t + 2]);
    if (fer >= 0 && fer >> 2 < 15) {
      const [a, b, c] = ORDRE[fer & 3].map((k) => I[t + k]), f = sommet(c);
      let e = f >= 1 && f < 13 ? f : c === suivant ? (suivant++, 0) : 15;
      if (e === 15) { if (c + 1 === dernier) { e = 13; dernier = c; } else if (c === dernier + 1) { e = 14; dernier = c; } }
      codes.push(((fer >> 2) << 4) | e);
      if (e === 15) index(c);
      if (e === 0 || e >= 13) pv(c);
      pa(c, b); pa(a, c);
    } else {
      const rot = I[t + 1] === suivant ? 1 : I[t + 2] === suivant ? 2 : 0, [a, b, c] = ORDRE[rot].map((k) => I[t + k]);
      let reprise = false;
      if (a === 0 && b === 1 && c === 2 && suivant > 0) { reprise = true; suivant = 0; fs_ = new Array(16).fill(-1); }
      const fb = sommet(b), fc = sommet(c);
      const ea = a === suivant ? (suivant++, 0) : 15;
      const eb = fb >= 0 && fb < 14 ? fb + 1 : b === suivant ? (suivant++, 0) : 15;
      const ec = fc >= 0 && fc < 14 ? fc + 1 : c === suivant ? (suivant++, 0) : 15;
      const aux = (eb << 4) | ec, k = AUX.indexOf(aux);
      if (ea === 0 && k >= 0 && k < 14 && !reprise) codes.push(0xf0 | k); else { codes.push(0xf0 | 14 | ea); data.push(aux); }
      if (ea === 15) index(a);
      if (eb === 15) index(b);
      if (ec === 15) index(c);
      pv(a); if (eb === 0 || eb === 15) pv(b); if (ec === 0 || ec === 15) pv(c);
      pa(b, a); pa(c, b); pa(a, c);
    }
  }
  return Uint8Array.from([0xe1, ...codes, ...data, ...AUX]);
}

// ------------------------------------------------------------------ écriture
const vues = [], morceaux = []; let taille = 0, tailleDec = 0;
const poser = (o) => { while (taille % 4) { morceaux.push(Uint8Array.of(0)); taille++; } const d = taille; morceaux.push(o); taille += o.length; return d; };
/** Vue compressée, relue avec le décodeur de la page (verif : octets attendus après décodage). */
function vueMeshopt(code, count, pas, mode, filtre, cible, verif) {
  const out = new Uint8Array(count * pas); MeshoptDecoder.decodeGltfBuffer(out, count, pas, code, mode, filtre);
  verif(out);
  const d = poser(code), v = { buffer: 1, byteOffset: tailleDec, byteLength: count * pas, target: cible, extensions: { EXT_meshopt_compression: { buffer: 0, byteOffset: d, byteLength: code.length, byteStride: pas, count, mode, ...(filtre ? { filter: filtre } : {}) } } };
  if (cible === 34962) v.byteStride = pas;
  tailleDec += Math.ceil((count * pas) / 4) * 4; vues.push(v); return vues.length - 1;
}
/** Nombres à virgule rangés au pas de 2^exp (filtre EXPONENTIAL : mantisse 24 bits, exposant 8 bits). */
function vueFlottants(V, n, exp) {
  const m = new Uint32Array(V.length), k = 2 ** -exp; for (let i = 0; i < V.length; i++) m[i] = ((exp & 255) << 24 | (Math.round(V[i] * k) & 0xffffff)) >>> 0;
  const o = new Uint8Array(m.buffer);
  return vueMeshopt(coderSommets(o, V.length / n, n * 4), V.length / n, n * 4, 'ATTRIBUTES', 'EXPONENTIAL', 34962, (d) => { const f = new Float32Array(d.buffer); for (let i = 0; i < V.length; i++) if (Math.abs(f[i] - V[i]) > 0.5001 / k) throw new Error(`sommets : ${f[i]} au lieu de ${V[i]}`); });
}
const vueBrute = (o, n, pas) => vueMeshopt(coderSommets(o, n, pas), n, pas, 'ATTRIBUTES', undefined, 34962, (d) => { if (Buffer.compare(Buffer.from(d), Buffer.from(o))) throw new Error('attaches : octets différents'); });

const accs = [], ajoutAcc = (a) => { accs.push(a); return accs.length - 1; };
let av = 0, ap = 0, sv = 0, sp = 0; const detail = [];
for (const m of G.meshes) {
  m.primitives = m.primitives.filter((p) => !RETIRES.test(G.materials[p.material].name));
  for (const p of m.primitives) {
    const A = {}; for (const [k, i] of Object.entries(p.attributes)) A[k] = valeurs(i);
    const I = valeurs(p.indices), nom = G.materials[p.material].name, nv0 = A.POSITION.length / 3;
    // visage un peu plus fin que les vêtements ; petites pièces gardées telles quelles
    const part = I.length / 3 < 700 ? 1 : /Face_Skin/.test(nom) ? Math.max(GARDE, 0.55) : GARDE;
    const T = ranger(part < 1 ? plier(A, I, part) : [...Array(I.length / 3)].map((_, t) => [I[t * 3], I[t * 3 + 1], I[t * 3 + 2]]), nv0);
    // sommets encore utilisés, dans l'ordre des facettes
    const ordre = new Map(); for (const F of T) for (const v of F) if (!ordre.has(v)) ordre.set(v, ordre.size);
    const nv = ordre.size, prendre = (V, n) => { const o = new V.constructor(nv * n); for (const [v, i] of ordre) for (let c = 0; c < n; c++) o[i * n + c] = V[v * n + c]; return o; };
    const pos = prendre(A.POSITION, 3), idx = new Uint16Array(T.flat().map((v) => ordre.get(v)));
    if (nv > 65535) throw new Error('trop de sommets');
    av += nv0; ap += I.length / 3; sv += nv; sp += T.length; detail.push(`${nom} : ${I.length / 3} → ${T.length} facettes`);
    const min = [0, 1, 2].map((c) => { let x = Infinity; for (let i = c; i < pos.length; i += 3) x = Math.min(x, pos[i]); return x; }), max = [0, 1, 2].map((c) => { let x = -Infinity; for (let i = c; i < pos.length; i += 3) x = Math.max(x, pos[i]); return x; });
    const at = {};
    at.POSITION = ajoutAcc({ bufferView: vueFlottants(pos, 3, -13), componentType: 5126, count: nv, type: 'VEC3', min, max });
    at.NORMAL = ajoutAcc({ bufferView: vueFlottants(prendre(A.NORMAL, 3), 3, -7), componentType: 5126, count: nv, type: 'VEC3' });
    if (A.TEXCOORD_0) at.TEXCOORD_0 = ajoutAcc({ bufferView: vueFlottants(prendre(A.TEXCOORD_0, 2), 2, -12), componentType: 5126, count: nv, type: 'VEC2' });
    at.JOINTS_0 = ajoutAcc({ bufferView: vueBrute(new Uint8Array(prendre(A.JOINTS_0, 4).buffer), nv, 8), componentType: 5123, count: nv, type: 'VEC4' });
    // attaches aux os au 1/256, somme exacte de 1 : l'arrondi va à la plus forte
    const w = prendre(A.WEIGHTS_0, 4);
    for (let i = 0; i < nv; i++) {
      const L = w.subarray(i * 4, i * 4 + 4), g = L.indexOf(Math.max(...L)); let s = 0;
      for (let c = 0; c < 4; c++) { L[c] = Math.round(L[c] * 256); s += L[c]; }
      L[g] += 256 - s; for (let c = 0; c < 4; c++) L[c] /= 256;
    }
    at.WEIGHTS_0 = ajoutAcc({ bufferView: vueFlottants(w, 4, -8), componentType: 5126, count: nv, type: 'VEC4' });
    for (const k of Object.keys(A)) if (!(k in at)) throw new Error(`attribut non prévu : ${k}`);
    const tourne = (L, t) => { const a = [L[t], L[t + 1], L[t + 2]], k = a.indexOf(Math.min(...a)); return [a[k], a[(k + 1) % 3], a[(k + 2) % 3]].join(); };
    p.indices = ajoutAcc({ bufferView: vueMeshopt(coderTriangles(idx), idx.length, 2, 'TRIANGLES', undefined, 34963, (d) => { const x = new Uint16Array(d.buffer); for (let t = 0; t < idx.length; t += 3) if (tourne(x, t) !== tourne(idx, t)) throw new Error('facettes : ordre différent'); }), componentType: 5123, count: idx.length, type: 'SCALAR' });
    p.attributes = at;
  }
}
const geo = taille;
for (const s of G.skins) {
  const V = valeurs(s.inverseBindMatrices), o = new Uint8Array(V.buffer);
  vues.push({ buffer: 0, byteOffset: poser(o), byteLength: o.length });
  s.inverseBindMatrices = ajoutAcc({ bufferView: vues.length - 1, componentType: 5126, count: V.length / 16, type: 'MAT4' });
}
delete G.animations;

// matières et images encore utilisées, dans l'ordre d'origine
const util = (n, L, lien) => { const u = [...new Set(L)].sort((a, b) => a - b), m = new Map(u.map((x, i) => [x, i])); lien(m); return u.map((i) => G[n][i]); };
const prims = G.meshes.flatMap((m) => m.primitives);
G.materials = util('materials', prims.map((p) => p.material), (m) => prims.forEach((p) => { p.material = m.get(p.material); }));
const refs = []; (function cherche(o) { if (!o || typeof o !== 'object') return; for (const [k, v] of Object.entries(o)) { if (/Texture$/.test(k) && v && typeof v.index === 'number') refs.push(v); cherche(v); } })(G.materials);
G.textures = util('textures', refs.map((r) => r.index), (m) => refs.forEach((r) => { r.index = m.get(r.index); }));
G.images = util('images', G.textures.map((t) => t.source), (m) => G.textures.forEach((t) => { t.source = m.get(t.source); }));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'travailleur-'));
G.images.forEach((im, i) => fs.writeFileSync(path.join(tmp, `${i}.src`), octets(im.bufferView)));
const py = spawnSync('python3', ['-c', `
import sys
from PIL import Image
d, n, cote = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
for i in range(n):
    im = Image.open(f'{d}/{i}.src'); im = im.convert('RGBA' if im.mode in ('RGBA', 'LA', 'P') else 'RGB')
    k = min(1, cote / max(im.size))
    if k < 1: im = im.resize([max(1, round(x * k)) for x in im.size], Image.LANCZOS)
    im.save(f'{d}/{i}.webp', quality=80, method=6)
`, tmp, String(G.images.length), String(COTE_IMAGE)], { encoding: 'utf8' });
if (py.status) throw new Error(`images : ${py.stderr}`);
G.images = G.images.map((im, i) => { const o = fs.readFileSync(path.join(tmp, `${i}.webp`)); vues.push({ buffer: 0, byteOffset: poser(new Uint8Array(o)), byteLength: o.length }); return { bufferView: vues.length - 1, mimeType: 'image/webp', name: im.name }; });
fs.rmSync(tmp, { recursive: true });
G.textures = G.textures.map(({ source, ...t }) => ({ ...t, extensions: { ...t.extensions, EXT_texture_webp: { source } } }));

for (const k of ['extensionsUsed', 'extensionsRequired']) G[k] = [...new Set([...(G[k] || []), 'EXT_texture_webp'])];
if (!JSON.stringify(G.materials).includes('KHR_materials_unlit')) G.extensionsUsed = G.extensionsUsed.filter((x) => x !== 'KHR_materials_unlit');
while (taille % 4) { morceaux.push(Uint8Array.of(0)); taille++; }
Object.assign(G, { accessors: accs, bufferViews: vues, buffers: [{ byteLength: taille }, { byteLength: tailleDec, extensions: { EXT_meshopt_compression: { fallback: true } } }] });
let json = Buffer.from(JSON.stringify(G, (_, v) => (typeof v === 'number' ? Number(v.toPrecision(8)) : v)), 'utf8'); json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 32)]);
const tete = Buffer.alloc(20), t2 = Buffer.alloc(8);
tete.write('glTF', 0, 'latin1'); tete.writeUInt32LE(2, 4); tete.writeUInt32LE(28 + json.length + taille, 8); tete.writeUInt32LE(json.length, 12); tete.write('JSON', 16, 'latin1');
t2.writeUInt32LE(taille, 0); t2.write('BIN\0', 4, 'latin1');
const sortie = path.join(DOSSIER, 'T1_Travailleur_leger.glb');
fs.writeFileSync(sortie, Buffer.concat([tete, json, t2, ...morceaux.map((x) => Buffer.from(x))]));
console.log(detail.join('\n'));
console.log(`sommets ${av} → ${sv}, facettes ${ap} → ${sp} ; géométrie ${(geo / 1024).toFixed(0)} Ko, texte ${(json.length / 1024).toFixed(0)} Ko, images ${G.images.length}`);
console.log(`${path.basename(sortie)} : ${(fs.statSync(sortie).size / 1e6).toFixed(2)} Mo au lieu de ${(src.length / 1e6).toFixed(2)} Mo`);
