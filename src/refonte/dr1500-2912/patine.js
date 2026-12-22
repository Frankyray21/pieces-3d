// Patine de l'unité 2912 : une peau très mince posée sur les tôles, où un programme dessine l'usure lue sur les photos.
// vue-ensemble : rouge franc, plaque de poulie éraflée et pâlie, arêtes usées, gras près de la tête. dessous-glissiere : acier
// foncé et gras, vérin rouge écaillé jusqu'au métal, poussière sur les dessus. La pièce dessous garde sa peinture et sa géométrie.
import * as THREE from 'three';
import { cuireUsure } from '../../viewer/usure.js';

const COMMUN = /* glsl */`
varying vec3 vPl; varying vec3 vPm; varying vec3 vNm; varying vec4 vBo;
float hP(vec3 p) { p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float bP(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hP(i), hP(i + vec3(1, 0, 0)), f.x), mix(hP(i + vec3(0, 1, 0)), hP(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hP(i + vec3(0, 0, 1)), hP(i + vec3(1, 0, 1)), f.x), mix(hP(i + vec3(0, 1, 1)), hP(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float fP(vec3 p) { return bP(p) * 0.5 + bP(p * 2.17 + 3.1) * 0.28 + bP(p * 4.7 + 7.7) * 0.15 + bP(p * 10.3 + 1.9) * 0.07; }
void couche(inout vec4 o, vec3 c, float a) { a = clamp(a, 0.0, 1.0); float t = a + o.a * (1.0 - a); o = vec4(mix(o.rgb, c, a / max(1e-4, t)), t); }
`;

// o : couleur et opacité ; vPl : repère de la pièce (x le long du mât) ; vPm : repère de la foreuse (y vertical).
const DEBUT = /* glsl */`
vec4 o = vec4(0.0);
vec3 nm = normalize(vNm), p = vPl, q = vPm;
float bord = min(min(vBo.x, vBo.y), vBo.z) * 2.0, haut = q.y;
float dess = clamp(nm.y, 0.0, 1.0), droit = 1.0 - smoothstep(0.35, 0.8, abs(nm.y));
float t = abs(nm.x) > 0.7 ? q.z : q.x;                    // travers d'une face debout, pour ce qui coule
float grand = fP(p * vec3(1.6, 3.0, 3.0) + 11.0), moyen = fP(p * vec3(7.0, 10.0, 10.0) + 5.0), fin = bP(p * 95.0);
float gFin = mix(fin, 0.5, smoothstep(0.004, 0.012, length(fwidth(p))));`;
// Acier foncé et massif : gras, brun par grandes plages ; la poussière ne tient que sur les dessus et au ras du plancher.
const ACIER = (gras, dessus) => /* glsl */`
couche(o, vec3(0.034, 0.030, 0.027), ${gras.toFixed(2)} * smoothstep(0.32, 0.66, grand * 0.6 + moyen * 0.4));
couche(o, vec3(0.085, 0.058, 0.040), 0.32 * smoothstep(0.52, 0.76, fP(p * vec3(3.0, 4.0, 4.0) + 23.0)));
float le = 0.0006 + 0.007 * smoothstep(0.48, 0.76, fP(p * vec3(8.0, 9.0, 9.0) + 47.0)) + 0.002 * (gFin - 0.5);
couche(o, mix(vec3(0.17, 0.165, 0.155), vec3(0.090, 0.045, 0.027), smoothstep(0.46, 0.62, moyen)), 0.62 * (1.0 - smoothstep(le, le + 0.004, bord)));
// Coulures de graisse, larges et fondues, sous les rives du haut.
float cz = smoothstep(0.48, 0.66, bP(vec3(t * 4.0, q.y * 3.0, 9.0) + p.z)), co = bP(vec3(t * 38.0 + 0.5 * sin(q.y * 14.0), q.y * 2.6, 4.0));
couche(o, vec3(0.016, 0.013, 0.011), 0.60 * droit * cz * smoothstep(0.45, 0.75, co));
float bas = 1.0 - smoothstep(0.015, 0.16, haut), bo = fP(q * vec3(5.0, 6.0, 5.0) + 53.0) * 0.85 + 0.15 * bP(q * 60.0);
couche(o, vec3(0.120, 0.108, 0.092) * (0.85 + 0.3 * gFin), ${dessus.toFixed(2)} * smoothstep(0.70, 0.95, nm.y) * smoothstep(0.34, 0.62, bo));
couche(o, vec3(0.095, 0.083, 0.069), 0.50 * droit * bas * smoothstep(0.36, 0.60, bo));`;
// Rouge franc, presque uni. raye : force des éraflures larges et pâles (surtout la plaque de poulie, vue-ensemble).
const ROUGE = (raye) => /* glsl */`
bool bout = abs(nm.x) > 0.75;
float l = bout ? p.z : p.x, h = bout ? p.y : (abs(nm.z) > 0.6 ? p.y : p.z);
couche(o, vec3(0.200, 0.018, 0.017), 0.34 * smoothstep(0.42, 0.70, grand * 0.6 + moyen * 0.4));                 // rouge bruni, gras
// Éraflures : larges, pâles, au bord fondu, la plupart couchées ; quelques passes de frottement seulement.
float zr = smoothstep(0.50, 0.72, fP(p * vec3(2.4, 3.6, 3.6) + 71.0)), er = fP(vec3(l * 3.6 + h * 1.5, h * 30.0 - l * 5.0, bout ? 1.0 : 5.0) + 3.0);
couche(o, vec3(0.50, 0.185, 0.165), ${raye.toFixed(2)} * smoothstep(0.49, 0.60, er) * (0.30 + 0.70 * zr));
couche(o, vec3(0.42, 0.24, 0.215), ${(raye * 0.7).toFixed(2)} * smoothstep(0.59, 0.65, er + 0.06 * (gFin - 0.5)));
couche(o, vec3(0.115, 0.035, 0.030), ${(raye * 0.75).toFixed(2)} * smoothstep(0.60, 0.72, fP(vec3(l * 5.0 - h * 3.0, h * 24.0 + l * 3.0, 9.0) + 40.0)));
// Usure aux arêtes : peinture amincie, puis acier brun par bouts ; petits éclats au ras du bord seulement.
float ua = smoothstep(0.44, 0.72, fP(p * vec3(5.0, 7.0, 7.0) + 47.0)), le = 0.0008 + 0.011 * ua + 0.003 * (gFin - 0.5);
couche(o, vec3(0.30, 0.10, 0.085), 0.40 * ua * (1.0 - smoothstep(0.002, 0.022, bord)));
couche(o, mix(vec3(0.15, 0.125, 0.110), vec3(0.080, 0.038, 0.024), smoothstep(0.45, 0.6, grand)), 0.80 * (1.0 - smoothstep(le, le + 0.003, bord)));
float ec = fP(p * vec3(26.0, 32.0, 32.0) + 83.0) - 0.30 * smoothstep(0.004, 0.030, bord);
couche(o, vec3(0.090, 0.050, 0.038), 0.65 * smoothstep(0.62, 0.68, ec));
// Gras : près de la tête et de la table (repère de la foreuse), et tassé dans le bas des faces du mât.
float tete = smoothstep(-2.15, -1.75, q.x) * (1.0 - smoothstep(-0.95, -0.45, q.x)), zg = 0.36 + 0.64 * tete;
float cz = smoothstep(0.50, 0.70, bP(vec3(t * 5.0, q.y * 3.0, 9.0) + p.z)), co = bP(vec3(t * 62.0 + 0.7 * sin(q.y * 17.0 + t * 3.0), q.y * 6.0, 4.0 + sign(p.z))) * 0.65 + 0.35 * fP(q * vec3(24.0, 9.0, 24.0));
couche(o, vec3(0.036, 0.014, 0.012), 0.50 * zg * droit * cz * smoothstep(0.46, 0.78, co));
couche(o, vec3(0.030, 0.016, 0.013), 0.72 * zg * smoothstep(0.50, 0.72, fP(vec3(p.x * 3.0, h * 9.0, p.z * 6.0) + 17.0)));
couche(o, vec3(0.17, 0.125, 0.11), 0.26 * smoothstep(0.7, 0.95, nm.y) * smoothstep(0.44, 0.70, fP(p * vec3(4.0, 8.0, 8.0) + 61.0)));`;
const FIN = {
  // Rouge de la glissière, de la table et de la tête ; rouge passé et éraflé du kit de poulie et de l'ancrage.
  rouge: ROUGE(0.20), rougePasse: ROUGE(0.50),
  // Frame et treuil : acier gras presque noir ; l'assise reste gris-bleu par places.
  acier: ACIER(0.72, 0.50), gris: ACIER(0.45, 0.38),
  // Tubes rouges des pattes : peinture partie par plaques, jusqu'au métal gris-brun.
  ecaille: /* glsl */`
float e = fP(vec3(p.x * 8.0, p.y * 6.0, p.z * 15.0) + 13.0) + 0.10 * (gFin - 0.5) + 0.05 * (fP(p * 60.0) - 0.5);
couche(o, vec3(0.13, 0.030, 0.022), 0.6 * smoothstep(0.45, 0.62, fP(p * 8.0 + 90.0)));
couche(o, vec3(0.40, 0.25, 0.22), 0.8 * smoothstep(0.560, 0.572, e));
couche(o, mix(vec3(0.155, 0.135, 0.118), vec3(0.085, 0.050, 0.034), smoothstep(0.42, 0.6, moyen)), smoothstep(0.578, 0.590, e));
couche(o, vec3(0.022, 0.017, 0.013), 0.6 * smoothstep(0.58, 0.70, fP(vec3(q.x * 26.0, q.y * 5.0, q.z * 26.0))));
couche(o, vec3(0.13, 0.115, 0.098), 0.5 * smoothstep(0.56, 0.74, fP(q * 9.0 + 53.0) + 0.16 * (1.0 - smoothstep(0.05, 0.30, haut))));`,
};
const MATS = {};
function matiere(genre) {
  if (MATS[genre]) return MATS[genre];
  // Opacité nulle au repos : une variante de surbrillance sans ce programme ne montre rien.
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, opacity: 0, transparent: true, depthWrite: false, roughness: 0.86, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  m.name = `patine-2912-${genre}`;
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aPm; attribute vec3 aNm; attribute vec4 aUsure;\nvarying vec3 vPl; varying vec3 vPm; varying vec3 vNm; varying vec4 vBo;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPl = position; vPm = aPm; vNm = aNm; vBo = aUsure;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>${COMMUN}`).replace('#include <color_fragment>', `${DEBUT}${FIN[genre]}\ndiffuseColor = o;`);
  };
  m.customProgramCacheKey = () => `patine-2912-${genre}`;
  return (MATS[genre] = m);
}

/**
 * Pose la patine sur les maillages d'un groupe déjà mis à sa place dans la foreuse. genres : { rouge: /nom de matière/, … }.
 * mini : aire (m²) sous laquelle un petit maillage reste nu.
 */
export function patiner(groupe, genres, { mini = 0.006 } = {}) {
  groupe.updateWorldMatrix(true, true);
  const inv = new THREE.Matrix4().copy(groupe.matrixWorld).invert(), R = new THREE.Matrix3().getNormalMatrix(groupe.matrixWorld);
  const l = Object.fromEntries(Object.keys(genres).map((k) => [k, []])), M = new THREE.Matrix4(), N3 = new THREE.Matrix3(), v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  groupe.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.userData.isEdges || Array.isArray(o.material)) return;
    const k = Object.keys(genres).find((g) => genres[g].test(o.material.name || '')); if (!k) return;
    const P = o.geometry.attributes.position, Q = o.geometry.attributes.normal, I = o.geometry.index, n = I ? I.count : P.count, p = new Float32Array(n * 3), nn = new Float32Array(n * 3), envers = M.multiplyMatrices(inv, o.matrixWorld).determinant() < 0;
    N3.getNormalMatrix(M);
    for (let i = 0; i < n; i++) { const c = envers && i % 3 ? i + (i % 3 === 1 ? 1 : -1) : i, j = I ? I.getX(c) : c; v.fromBufferAttribute(P, j).applyMatrix4(M); p[i * 3] = v.x; p[i * 3 + 1] = v.y; p[i * 3 + 2] = v.z; v.fromBufferAttribute(Q, j).applyMatrix3(N3).normalize(); nn[i * 3] = v.x; nn[i * 3 + 1] = v.y; nn[i * 3 + 2] = v.z; }
    let aire = 0;
    for (let i = 0; i < p.length; i += 9) aire += a.set(p[i + 3] - p[i], p[i + 4] - p[i + 1], p[i + 5] - p[i + 2]).cross(b.set(p[i + 6] - p[i], p[i + 7] - p[i + 1], p[i + 8] - p[i + 2])).length() / 2;
    if (aire < mini || p.length / 9 / aire > 90000) return;      // petites pièces et pièces très fines : usure du site seulement
    l[k].push([p, nn]);
  });
  for (const [k, lots] of Object.entries(l)) {
    if (!lots.length) continue;
    const N = lots.reduce((m, [x]) => m + x.length, 0), p = new Float32Array(N), n = new Float32Array(N); let d = 0;
    for (const [x, y] of lots) { p.set(x, d); n.set(y, d); d += x.length; }
    const g = new THREE.BufferGeometry(), pm = new Float32Array(p.length), nm = new Float32Array(p.length);
    for (let i = 0; i < p.length; i += 3) { v.set(p[i], p[i + 1], p[i + 2]).applyMatrix4(groupe.matrixWorld).toArray(pm, i); v.set(n[i], n[i + 1], n[i + 2]).applyMatrix3(R).normalize().toArray(nm, i); }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
    g.setAttribute('aPm', new THREE.BufferAttribute(pm, 3)); g.setAttribute('aNm', new THREE.BufferAttribute(nm, 3));
    cuireUsure(g, groupe.matrixWorld, 0);
    for (let i = 0; i < N; i++) p[i] += n[i] * 3e-4;     // décollée de 0,3 mm
    const m = new THREE.Mesh(g, matiere(k)); m.name = 'Patine'; m.renderOrder = 1; m.userData.noEdges = true; groupe.add(m);
  }
  return groupe;
}
