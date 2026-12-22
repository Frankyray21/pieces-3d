// Galerie : sol de roche concassée et de boue, parois et front de taille sautés, treillis boulonné, peinture de marquage.
// Photos de la procédure p. 2 à 11 : roc gris bleuté en facettes, treillis soudé et plaques de boulon plus haut que
// 1 m environ, sol sombre semé de roches anguleuses pâles, ligne et cibles rouges à la bombe.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { withFinish } from '../../viewer/materials.js';
import { L, W, SEC, Z0, Z1, IN, MUR, FRONT, ENTREE, HAUT_MUR, sol, lisse } from './plan.js';
import { NAVIGATEUR, bruit, nuage, pente, hasard, cartes, dessin } from './textures.js';

const TR = 2.6, TS = 2.2;
const M = {};
const neuf = (nom, p, fin, r) => (M[nom] ??= Object.assign(withFinish(new THREE.MeshStandardMaterial({ metalness: 0, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...p }), fin, r), { name: nom }));
function matRoc() {
  return M['roc-saute'] ?? neuf('roc-saute', { vertexColors: true, color: 0xffffff, roughness: 0.92, ...(NAVIGATEUR ? cartes(1024, 1024, TR, TR, (u, v, s) => {
    // Grain cristallin, bancs obliques, cassures droites plus ou moins ouvertes, poussière pâle, un peu de rouille.
    const w = 0.05 * (nuage(u, v, 5, 5, 1, 3) - 0.5), grain = bruit(u, v, 200, 200, 2), fin = nuage(u, v, 40, 40, 3, 3), large = nuage(u, v, 4, 4, 9, 4);
    const f = (a, b, p, g) => { const t = u * a + v * b + w * p, q = Math.abs(t - Math.round(t)); return (1 - pente(0.004, 0.028, q)) * pente(0.42, 0.7, bruit(u, v, 7, 7, g)); };
    const c1 = f(5, 3, 5, 21) * 0.42, c2 = f(-3, 7, 7, 23) * 0.36, c3 = f(11, -4, 9, 25) * 0.26, fente = Math.min(1, c1 + c2 + c3);
    const poudre = pente(0.5, 0.72, nuage(u, v, 9, 6, 31, 4)) * 0.45, rouille = pente(0.64, 0.8, nuage(u, v, 6, 9, 37, 4)) * 0.3;
    let l = 206 + 60 * (large - 0.5) + 66 * (fin - 0.5) + 34 * (grain - 0.5); l = (l + (236 - l) * poudre) * (1 - 0.5 * fente);
    s[0] = Math.min(255, l * (1 + 0.1 * rouille)); s[1] = Math.min(255, l * (1 - 0.06 * rouille)); s[2] = Math.min(255, l * (1 - 0.26 * rouille));
    s[3] = 0.012 * fin + 0.0022 * grain - 0.012 * fente + 0.01 * large;
  }) : {}) }, 'rock', { fine: 0.1, wave: 0.03, tint: 0.12 });
}
function matSol() {
  return M['sol-galerie'] ?? neuf('sol-galerie', { vertexColors: true, color: 0xffffff, roughness: 0.94, ...(NAVIGATEUR ? cartes(1024, 1024, TS, TS, (u, v, s) => {
    // Gravier anguleux de 5 à 25 mm, pris dans la boue sombre.
    const g = bruit(u, v, 220, 220, 1), fin = nuage(u, v, 32, 32, 3, 3), boue = pente(0.38, 0.62, nuage(u, v, 5, 5, 11, 4));
    const a = bruit(u + v * 0.3, v, 74, 74, 5), b = bruit(u, v + u * 0.4 - u * 0.4, 128, 128, 7), gros = pente(0.66, 0.74, a) * (1 - boue * 0.85), petit = pente(0.66, 0.76, b) * (1 - boue * 0.6) * (1 - gros);
    const l = 168 + 46 * (fin - 0.5) + 40 * (g - 0.5) + gros * (34 + 60 * (a - 0.7)) + petit * 24 - boue * 16;
    s[0] = Math.min(255, l * 1.02); s[1] = l; s[2] = l * 0.965; s[3] = 0.008 * gros * a + 0.0035 * petit + 0.004 * fin + 0.0012 * g;
  }) : {}) }, 'rock', { fine: 0.08, wave: 0.02, tint: 0.12 });
}
const matPierre = () => neuf('roche-cassee', { color: 0xffffff, roughness: 0.93 }, 'rock', { fine: 0.12, wave: 0.03, tint: 0.2 });

// ---------------------------------------------------------------- relief des parois
// Le tir laisse des ressauts selon trois familles de joints : dents de scie obliques, d'amplitude inégale.
const b2 = (x, y, g) => bruit(x / 64, y / 64, 64, 64, g);
const f2 = (x, y, g) => 0.55 * b2(x, y, g) + 0.3 * b2(x * 2.1, y * 2.1, g + 3) + 0.15 * b2(x * 4.3, y * 4.3, g + 6);
/** Facettes : chaque éclat est un plan incliné au hasard, prolongé jusqu'au plan voisin (surface continue, arêtes vives). */
function facettes(x, y, lx, ly, incl, saut, g) {
  const u = x / lx, v = y / ly, i = Math.floor(u), j = Math.floor(v); let m = 9;
  for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) {
    const a = i + p, b = j + q, c = a + 0.15 + 0.7 * hasard(a, b, g), d = b + 0.15 + 0.7 * hasard(a, b, g + 1);
    m = Math.min(m, saut * hasard(a, b, g + 2) + (u - c) * lx * incl * (hasard(a, b, g + 3) * 2 - 1) + (v - d) * ly * incl * (hasard(a, b, g + 4) * 2 - 1.15) + 0.5 * ((u - c) ** 2 + (v - d) ** 2) * saut);
  }
  return m;
}
/** Retrait de la paroi (m, toujours positif : le roc ne mord jamais sur l'écart de 12 po) au point (a le long, y). */
export function retrait(a, y, k = 0) {
  const x = a + 20, q = y + 6, w = 0.12 * (f2(x * 2.2, q * 2.2, k + 1) - 0.5), xx = 0.94 * x + 0.34 * q + w, qq = 0.94 * q - 0.34 * x + w;
  const r = facettes(xx, qq, 0.95, 0.6, 0.5, 0.2, 10 * k + 1) + 0.85 * facettes(xx + 5, qq, 0.34, 0.24, 0.6, 0.07, 10 * k + 101) + 0.7 * facettes(xx, qq + 5, 0.13, 0.1, 0.6, 0.022, 10 * k + 201);
  return 0.012 + Math.max(0, 0.13 + r + 0.09 * f2(x * 0.5, q * 0.6, 9) + 0.02 * f2(x * 5, q * 5, 17));
}
const haut = (a, k) => HAUT_MUR - 0.16 + 0.34 * f2((a + 30) * 1.3, 3, 23 + k) - 0.1 * hasard(Math.floor(a * 5.5), k + 4);
export const zMur = (s, x, y) => s * (MUR + retrait(x, y, s > 0 ? 1 : 2));
export const xFront = (z, y) => FRONT - retrait(z, y, 3);

/** Nappe nu × nv : f(i, j) → [x, y, z, u, v], c(i, j, n) → teinte 0 à 1 ou couleur ; sens : +1 ou -1 (face visible). */
function nappe(nu, nv, f, teinte, sens, mat) {
  const p = [], uv = [], id = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [x, y, z, u, v] = f(i, j); p.push(x, y, z); uv.push(u, v); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
    const t = (i + j) % 2 ? [a, b, d, a, d, c] : [a, b, c, b, d, c];
    if (sens < 0) for (let k = 0; k < 6; k += 3) [t[k + 1], t[k + 2]] = [t[k + 2], t[k + 1]];
    id.push(...t);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id); g.computeVertexNormals();
  const n = g.attributes.normal, c = new Float32Array(p.length), k = new THREE.Color();
  for (let i = 0; i < n.count; i++) { teinte(k, p[i * 3], p[i * 3 + 1], p[i * 3 + 2], n.getX(i), n.getY(i), n.getZ(i)); c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return new THREE.Mesh(g, mat);
}
/** Vue en écorché : une paroi disparaît, avec ce qu'elle porte, quand la caméra passe derrière elle. dehors(p) : repère du modèle. */
const OEIL = new THREE.Vector3();
function ecorche(o, dehors) {
  o.onBeforeRender = (r, sc, cam) => {
    let q = o; while (q.parent && !q.userData.isAssembly) q = q.parent;
    const cache = dehors(q.worldToLocal(cam.getWorldPosition(OEIL))), g = o.geometry;
    if (o.isInstancedMesh) { o.userData.nombre ??= o.count; o.count = cache ? 0 : o.userData.nombre; } else g.setDrawRange(0, cache ? 0 : Infinity);
  };
  return o;
}
const derriere = (s) => (p) => s * p.z > MUR + 0.15, derriereFront = (p) => p.x < FRONT - 0.15;
const GRIS = new THREE.Color(0x7d838a), CLAIR = new THREE.Color(0xa3a7a9), SOMBRE = new THREE.Color(0x50555b), OCRE = new THREE.Color(0x85786a);
/** Roc : dessus poudreux, surplombs et creux sombres, bas éclaboussé de boue. e : retrait local. */
const teinteRoc = (e) => (k, x, y, z, nx, ny) => {
  const a = x + z, r = e(x, y, z), g = f2(a * 0.7 + 40, y * 0.9 + 9, 41);
  k.copy(GRIS).lerp(CLAIR, Math.max(0, ny) * 0.9 + pente(0.5, 0.75, g) * 0.35).lerp(SOMBRE, Math.max(0, -ny) * 0.75 + pente(0.2, 0.4, r) * 0.25).lerp(OCRE, pente(0.58, 0.75, f2(a * 0.45 + 9, y * 0.5 + 3, 47)) * 0.4);
  k.multiplyScalar(1 - 0.28 * (1 - pente(-0.35, 0.35, y)));
};
function parois() {
  const g = [], x0 = FRONT - 0.33, nu = 440, nv = 72, pas = (ENTREE - x0) / nu;
  for (const s of [-1, 1]) {
    const cote = s > 0 ? 1 : 2;
    g.push(ecorche(nappe(nu, nv, (i, j) => {
      let x = x0 + i * pas; const pied = sol(x, s * MUR) - 0.12;
      if (i === nu) x -= 0.03 + 0.22 * hasard(j >> 1, cote); // bout de l'écorché : cassé, pas scié
      const y = pied + (haut(x, cote) - pied) * (j / nv);
      return [x, y, zMur(s, x, y), x / TR, y / TR];
    }, teinteRoc((x, y) => retrait(x, y, cote)), -s, matRoc()), derriere(s)));
  }
  const n = 146;
  g.push(ecorche(nappe(n, nv, (i, j) => {
    const z = -MUR - 0.33 + (i * (2 * MUR + 0.66)) / n, pied = sol(0, z) - 0.12, y = pied + (haut(z, 3) - pied) * (j / nv);
    return [xFront(z, y), y, z, z / TR + 0.4, y / TR];
  }, teinteRoc((x, y, z) => retrait(z, y, 3)), -1, matRoc()), derriereFront));
  return g;
}

// ---------------------------------------------------------------- sol et roches
const BOUE = new THREE.Color(0x6b6a67), SEC2 = new THREE.Color(0x8b8a86), MOUILLE = new THREE.Color(0x4b4a48);
const relief = (x, z) => 0.012 * (f2(x * 3 + 9, z * 3 + 40, 51) - 0.5);
/** Sol dessiné : le sol du plan et son grain, jamais plus haut que le plan sous le plancher. */
export const solVu = (x, z) => sol(x, z) + Math.min(relief(x, z), Math.abs(z) < Z1 + 0.1 && x < L + 1.2 ? 0 : 0.02);
function nappeSol(x0, x1, z0, z1, pas = 0.055, casse = false) {
  const nu = Math.ceil((x1 - x0) / pas), nv = Math.ceil((z1 - z0) / pas);
  return nappe(nu, nv, (i, j) => {
    let x = x0 + ((x1 - x0) * i) / nu, z = z0 + ((z1 - z0) * j) / nv;
    if (casse && i === 0) x += 0.09 * hasard(j, 1); if (i === nu) x -= 0.13 * hasard(j, 2) * (casse ? 1 : 1.5);
    if (casse && j === 0) z += 0.09 * hasard(i, 3); if (casse && j === nv) z -= 0.09 * hasard(i, 4);
    return [x, solVu(x, z), z, x / TS, z / TS];
  }, (k, x, y, z) => { k.copy(BOUE).lerp(SEC2, pente(0.45, 0.7, f2(x * 0.8 + 3, z * 0.8 + 21, 61)) * 0.8).lerp(MOUILLE, pente(0.5, 0.72, f2(x * 0.5 + 33, z * 0.6 + 7, 67)) * 0.75); }, -1, matSol());
}
let PIERRES = null;
function pierres() {
  return (PIERRES ??= Array.from({ length: 6 }, (_, q) => {
    const g = new THREE.IcosahedronGeometry(1, q < 4 ? 0 : 1), p = g.attributes.position, vus = new Map();
    for (let i = 0; i < p.count; i++) {
      const c = `${p.getX(i).toFixed(2)},${p.getY(i).toFixed(2)},${p.getZ(i).toFixed(2)}`;
      let k = vus.get(c); if (k === undefined) vus.set(c, (k = 0.6 + 0.62 * hasard(vus.size, q, 5)));
      p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.62, p.getZ(i) * k * (0.7 + 0.25 * hasard(q, 9)));
    }
    g.computeVertexNormals(); g.deleteAttribute('uv');
    return g;
  }));
}
/** Semis de roches : liste de [x, z, rayon] ; posées dans la boue, au quart enfoncées. */
function semis(liste) {
  const par = Array.from({ length: 6 }, () => []), g = [], o = new THREE.Object3D(), c = new THREE.Color();
  liste.forEach((r, i) => par[Math.floor(hasard(i, 1) * 6)].push(r));
  par.forEach((l, q) => {
    if (!l.length) return;
    const m = new THREE.InstancedMesh(pierres()[q], matPierre(), l.length);
    l.forEach(([x, z, r], i) => {
      o.position.set(x, solVu(x, z) + r * 0.18, z); o.rotation.set((hasard(i, 2, q) - 0.5) * 0.7, hasard(i, 3, q) * 6.28, (hasard(i, 4, q) - 0.5) * 0.7);
      o.scale.set(r, r * (0.7 + 0.5 * hasard(i, 6, q)), r); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
      const v = hasard(i, 5, q); c.setHex(v < 0.6 ? 0x7b8087 : v < 0.85 ? 0x979b9e : 0x6b655f).multiplyScalar(0.82 + 0.3 * hasard(i, 7, q)); m.setColorAt(i, c);
    });
    m.computeBoundingSphere(); g.push(m);
  });
  return g;
}
/** Petites roches de x0 à x1 ; sous le plancher elles restent plus basses que les madriers et les soutiens. */
function cailloux(x0, x1, z0, z1, nombre) {
  const l = [];
  for (let i = 0; i < nombre; i++) {
    const x = x0 + (x1 - x0) * hasard(i, 11), z = z0 + (z1 - z0) * hasard(i, 13), d = f2(x * 1.1 + 5, z * 1.3 + 13, 71);
    if (hasard(i, 17) > pente(0.36, 0.64, d) + 0.1) continue; // par plages, comme sur les photos
    const mur = pente(2.1, 2.7, Math.abs(z)); let r = 0.007 + 0.03 * hasard(i, 19) ** 3 + mur * 0.03 * hasard(i, 23) ** 2;
    if (x > -0.1 && x < L + 0.95 && Math.abs(z) < Z1 + 0.04) { const libre = -sol(x, z) - (x > SEC - 0.1 ? 6 * IN : 0); if (libre < 0.012) continue; r = Math.min(r, libre * 0.75, 0.032); }
    l.push([x, z, r]);
  }
  return l;
}
function blocs() { // plus grosses roches au pied des parois, hors de l'emprise du plancher et des marches
  const l = [];
  for (let i = 0; i < 260; i++) {
    const x = FRONT + 0.1 + (ENTREE - 0.5 - FRONT) * hasard(i, 31), s = hasard(i, 37) < 0.5 ? -1 : 1, apres = x > L + 0.9;
    const r = apres ? 0.05 + 0.15 * hasard(i, 41) ** 2 : 0.03 + 0.045 * hasard(i, 41);
    l.push([x, s * (apres ? MUR + 0.08 - 0.45 * hasard(i, 43) ** 2 : Z1 + 0.16 + 0.12 * hasard(i, 43)), r]);
  }
  return l;
}

// ---------------------------------------------------------------- treillis et boulons
// Rubans tournés vers la galerie : la paroi vue de dos disparaît, le treillis aussi (vue en écorché).
function treillis(point, a0, a1, y0, y1, vers) {
  const m = 0.1016, p = [], id = [], fil = 0.0034, na = Math.floor((a1 - a0) / m), ny = Math.floor((y1 - y0) / m);
  const ruban = (n, f, larg) => {
    const o = p.length / 3;
    for (let i = 0; i <= n; i++) { const [a, y] = f(i); for (const s of [-1, 1]) p.push(...point(a + (larg === 'a' ? s * fil : 0), y + (larg === 'y' ? s * fil : 0), a, y)); }
    for (let i = 0; i < n; i++) { const q = o + i * 2, t = [q, q + 1, q + 2, q + 1, q + 3, q + 2]; if ((larg === 'a') !== (vers > 0)) for (let k = 0; k < 6; k += 3) [t[k + 1], t[k + 2]] = [t[k + 2], t[k + 1]]; id.push(...t); }
  };
  for (let i = 0; i <= na; i++) ruban(ny * 1, (j) => [a0 + i * m, y0 + j * m], 'a');
  for (let j = 0; j <= ny; j++) ruban(na, (i) => [a0 + i * m, y0 + j * m], 'y');
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id); g.computeVertexNormals();
  return new THREE.Mesh(g, neuf('treillis-galva', { color: 0x9aa0a4, metalness: 0.5, roughness: 0.6 }, 'cast', {}));
}
function soutenement() {
  const g = [], plaques = { '-1': [], 1: [] }, tendu = (a, y, k) => Math.min(retrait(a, y, k), retrait(a + 0.12, y, k), retrait(a - 0.12, y, k), retrait(a, y + 0.12, k), retrait(a, y - 0.12, k)) - 0.008;
  const bas = 1.05;
  for (const s of [-1, 1]) {
    const k = s > 0 ? 1 : 2, pt = (a, y, a0, y0) => [a, y, s * (MUR + tendu(a0, y0, k))];
    g.push(ecorche(treillis(pt, 0.02, ENTREE - 0.45, bas, 2.42, -s), derriere(s)));
    for (let i = 0; i < 14; i++) for (const r of [0, 1]) { const a = 0.6 + i * 1.25 + r * 0.6, y = 1.4 + r * 0.72; if (a < ENTREE - 0.6) plaques[s].push([[a, y, s * (MUR + tendu(a, y, k))], [0, 0, -s]]); }
  }
  g.push(ecorche(treillis((a, y, a0, y0) => [FRONT - tendu(a0, y0, 3), y, a], -MUR + 0.05, MUR - 0.05, 1.95, 2.42, -1), derriereFront));
  // Plaque de boulon : carré de 6 po embouti, écrou.
  const plaque = new THREE.CylinderGeometry(0.03, 0.105, 0.022, 4, 1, true).rotateY(Math.PI / 4).toNonIndexed(), bord = new THREE.RingGeometry(0.03, 0.105, 4, 1, Math.PI / 4).rotateX(-Math.PI / 2).toNonIndexed(), ecrou = new THREE.CylinderGeometry(0.017, 0.019, 0.05, 6).translate(0, 0.025, 0).toNonIndexed();
  bord.translate(0, 0.002, 0);
  const geo = mergeGeometries([plaque, bord, ecrou]); geo.computeVertexNormals(); geo.deleteAttribute('uv');
  const o = new THREE.Object3D(), h = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(), mat = neuf('plaque-boulon', { color: 0x6d6f70, metalness: 0.55, roughness: 0.62 }, 'cast', {});
  for (const s of [-1, 1]) {
    const m = new THREE.InstancedMesh(geo, mat, plaques[s].length);
    plaques[s].forEach(([p, n], i) => { o.position.set(...p); o.quaternion.setFromUnitVectors(h, d.set(...n)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.computeBoundingSphere(); g.push(ecorche(m, derriere(s)));
  }
  return g;
}

// ---------------------------------------------------------------- peinture
let BOMBE = null;
const matPeinture = () => (BOMBE ??= Object.assign(new THREE.MeshStandardMaterial({ color: 0xd3271b, roughness: 0.75, metalness: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
  ...(NAVIGATEUR ? { map: dessin(1024, 128, (x, l, h) => { // trait à la bombe : cœur couvert, bord poudreux, manques sur les cailloux
    const d = x.createImageData(l, h);
    for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < l; i++, k += 4) {
      const u = i / l, v = j / h, b = Math.abs(v - 0.5 - 0.09 * (bruit(u, 0, 9, 1, 3) - 0.5)) * 2, a = (1 - pente(0.38, 0.92, b + 0.5 * (bruit(u, v, 256, 32, 5) - 0.5))) * (0.45 + 0.55 * pente(0.3, 0.5, nuage(u, v, 70, 9, 7, 3)));
      d.data[k] = d.data[k + 1] = d.data[k + 2] = 255; d.data[k + 3] = 255 * a * 0.92;
    } x.putImageData(d, 0, 0); }) } : { opacity: 0.8 }) }), { name: 'peinture-fluo' }));
/** Trait suivant une suite de points déjà posés sur la surface ; n(p) : normale. */
function trait(pts, large, normale, cotes) {
  const p = [], uv = [], id = []; let s = 0;
  pts.forEach((q, i) => {
    if (i) s += Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1], q[2] - pts[i - 1][2]);
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], t = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize().cross(normale);
    for (const k of [-1, -0.33, 0.33, 1]) { p.push(...cotes(q[0] + t.x * k * large / 2, q[1] + t.y * k * large / 2, q[2] + t.z * k * large / 2)); uv.push(s / 1.2, (k + 1) / 2); }
    if (i) for (let k = 0; k < 3; k++) { const o = (i - 1) * 4 + k; id.push(o, o + 4, o + 1, o + 1, o + 4, o + 5); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id);
  g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => normale.getComponent(i % 3)), 3));
  return new THREE.Mesh(g, matPeinture());
}
const SOLN = new THREE.Vector3(0, 1, 0), FRN = new THREE.Vector3(1, 0, 0);
const auSol = (x, y, z) => [x, solVu(x, z) + 0.007, z];
const ligneSol = (a, b, large = 0.085) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.05); return trait(Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [a[0] + (b[0] - a[0]) * t + 0.012 * (f2(i * 0.2, 2, 5) - 0.5), 0, a[1] + (b[1] - a[1]) * t + 0.03 * (f2(i * 0.13, 7, 3) - 0.5)]; }), large, SOLN, auSol); };
/** Étape 1 : ligne du premier madrier, rive du plancher, repères en croix à 16 et 32 pi. */
export function peinture(S) {
  const g = S.group(ligneSol([-0.05, Z0 - 0.06], [L + 0.15, Z0 - 0.06]), ligneSol([0.02, Z0 - 0.2], [0.02, Z1 + 0.2]));
  for (const x of [SEC, L]) for (const z of [Z0, Z1]) g.add(ligneSol([x - 0.28, z], [x + 0.28, z], 0.06), ligneSol([x, z - 0.28], [x, z + 0.28], 0.06));
  return g;
}
/** Cible d'un fond de trou, à la bombe sur le front : cœur plein, deux anneaux irréguliers (photos p. 2, 4, 5 et 7). */
function cible(z, y, r) {
  const g = [], bosse = (x, yy, zz) => [xFront(zz, yy) + 0.012, yy, zz];
  for (const [k, l, tours] of [[0.12, 0.13, 1.1], [0.52, 0.045, 1.04], [1, 0.05, 1.02]]) {
    const n = 40; g.push(ecorche(trait(Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI * 2 * tours + k * 5, q = r * k * (1 + 0.16 * (f2(i * 0.22, k * 9, 13) - 0.5)); return [FRONT, y + Math.sin(a) * q * 1.08, z + Math.cos(a) * q]; }), l * (r / 0.17), FRN, bosse), derriereFront));
  }
  return g;
}

/** Décor de la vue d'ensemble : toujours affiché (étape -1). */
export function galerie(S) {
  const g = S.group(nappeSol(FRONT - 0.3, ENTREE, -MUR - 0.32, MUR + 0.32), ...parois(), ...soutenement(), ...semis([...cailloux(FRONT, ENTREE - 0.2, -MUR, MUR, 9000), ...blocs()]), ...cible(-0.95, 1.5, 0.17), ...cible(0.42, 1.62, 0.17), ...cible(1.75, 1.42, 0.15));
  g.traverse((o) => { if (o.isMesh) o.userData.noEdges = true; });
  return g;
}
/** Morceau de sol sous un sous-assemblage montré seul. */
export function morceauSol(S, x0, x1, z0, z1) {
  const n = Math.round((x1 - x0) * (z1 - z0) * 75), g = S.group(nappeSol(x0, x1, z0, z1, 0.055, true), ...semis(cailloux(x0 + 0.12, x1 - 0.16, z0 + 0.12, z1 - 0.12, n)));
  g.traverse((o) => { if (o.isMesh) o.userData.noEdges = true; });
  return g;
}
/** Pan de roc et sol plats, pour la clôture de P18 : place(a, y) donne la paroi à z = zp. */
export function niche(S, large, hauteur, prof) {
  const zp = -prof / 2 + 0.36, solN = (x, z) => 0.03 * (f2(x * 1.4 + 9, z * 1.4 + 9, 81) - 0.9), mur = (x, y) => zp - 0.35 * retrait(x, y, 5) + 0.03;
  const nu = Math.round(large / 0.045), nv = Math.round(hauteur / 0.045);
  const m = nappe(nu, nv, (i, j) => { let x = -large / 2 + (large * i) / nu; if (i === 0) x += 0.08 * hasard(j, 1); if (i === nu) x -= 0.08 * hasard(j, 2); const y = -0.05 + ((hauteur - 0.1 * hasard(i >> 1, 3)) * j) / nv; return [x, y, mur(x, y), x / TR + 0.2, y / TR]; }, teinteRoc((x, y) => 0.6 * retrait(x, y, 5)), 1, matRoc());
  const f = nappe(nu, Math.round(prof / 0.045), (i, j) => { let x = -large / 2 + (large * i) / nu, z = zp - 0.12 + ((prof / 2 - zp + 0.12) * j) / Math.round(prof / 0.045); if (i === 0) x += 0.08 * hasard(j, 5); if (i === nu) x -= 0.08 * hasard(j, 6); if (j === Math.round(prof / 0.045)) z -= 0.08 * hasard(i, 7); return [x, solN(x, z), z, x / TS, z / TS]; }, (k, x, y, z) => k.copy(BOUE).lerp(SEC2, pente(0.4, 0.7, f2(x + 3, z + 21, 61)) * 0.8), -1, matSol());
  const l = [], q = [];
  for (let i = 0; i < 420; i++) { const x = (hasard(i, 1) - 0.5) * (large - 0.3), z = zp + 0.02 + (prof / 2 - zp - 0.14) * hasard(i, 2), pied = 1 - pente(0, 0.5, z - zp); q.push([x, z, 0.008 + 0.03 * hasard(i, 3) ** 3 + 0.05 * pied * hasard(i, 4)]); }
  const g = semis(q); void l;
  // Le semis suit le sol de la galerie : remis à plat ici.
  const o = new THREE.Matrix4(), p = new THREE.Vector3(), r = new THREE.Quaternion(), e = new THREE.Vector3();
  for (const i of g) { for (let k = 0; k < i.count; k++) { i.getMatrixAt(k, o); o.decompose(p, r, e); p.y = solN(p.x, p.z) + e.x * 0.18; o.compose(p, r, e); i.setMatrixAt(k, o); } i.computeBoundingSphere(); }
  const tout = S.group(m, f, ...g); tout.traverse((c) => { if (c.isMesh) c.userData.noEdges = true; });
  return { objet: tout, mur, solN };
}
export { matRoc, lisse, W };
