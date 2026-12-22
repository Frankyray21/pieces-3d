// Patine de l'unité 2912 : une peau très mince posée sur les tôles, où un programme dessine l'usure lue sur les photos.
// vue-ensemble : rouge rayé le long du mât, arêtes mises à nu, coulures de graisse sous les rails. dessous-glissiere : acier
// gris-brun gras, vérin rouge écaillé jusqu'au métal, boue claire en bas. La pièce dessous garde sa peinture et sa géométrie.
import * as THREE from 'three';
import { cuireUsure } from '../../viewer/usure.js';

const COMMUN = /* glsl */`
varying vec3 vPl; varying vec3 vPm; varying vec3 vNm; varying vec4 vBo;
float hP(vec3 p) { p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float bP(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hP(i), hP(i + vec3(1, 0, 0)), f.x), mix(hP(i + vec3(0, 1, 0)), hP(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hP(i + vec3(0, 0, 1)), hP(i + vec3(1, 0, 1)), f.x), mix(hP(i + vec3(0, 1, 1)), hP(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float fP(vec3 p) { return bP(p) * 0.5 + bP(p * 2.17 + 3.1) * 0.28 + bP(p * 4.7 + 7.7) * 0.15 + bP(p * 10.3 + 1.9) * 0.07; }
void couche(inout vec4 o, vec3 c, float a) { a = clamp(a, 0.0, 1.0); float t = a + o.a * (1.0 - a); o = vec4(mix(o.rgb, c, a / max(1e-4, t)), t); }
// Traits longs dans le sens l : chaque rangée de largeur w porte des segments de longueur et de force inégales.
float traits(float l, float h, float w, float lon, float part, float g) {
  float r = floor(h / w), a = hP(vec3(r, g, 1.7)), u = l / (lon * (0.5 + a)) + a * 19.0, s = floor(u), k = hP(vec3(r, s, g + 4.0));
  float f = fract(u), e = fract(h / w) - 0.5 + 0.25 * sin(l * 9.0 + a * 6.3), demi = 0.10 + 0.30 * hP(vec3(s, r, g + 8.0));
  float px = fwidth(h) / w;
  return step(1.0 - part, k) * smoothstep(0.0, 0.25, f) * (1.0 - smoothstep(0.55, 1.0, f)) * (1.0 - smoothstep(demi, demi + max(0.08, px), abs(e))) * mix(1.0, 0.6, smoothstep(0.5, 2.0, px));
}`;

// o : couleur et opacité ; vPl : repère de la pièce (x le long du mât) ; vPm : repère de la foreuse (y vertical).
const DEBUT = /* glsl */`
vec4 o = vec4(0.0);
vec3 nm = normalize(vNm), p = vPl, q = vPm;
float bord = min(min(vBo.x, vBo.y), vBo.z) * 2.0, haut = q.y;
float dess = clamp(nm.y, 0.0, 1.0), droit = 1.0 - smoothstep(0.35, 0.8, abs(nm.y));
float t = abs(nm.x) > 0.7 ? q.z : q.x;                    // travers d'une face debout, pour ce qui coule
float grand = fP(p * vec3(1.6, 3.0, 3.0) + 11.0), moyen = fP(p * vec3(7.0, 10.0, 10.0) + 5.0), fin = bP(p * 95.0);
float gFin = mix(fin, 0.5, smoothstep(0.004, 0.012, length(fwidth(p))));`;
const ACIER = (gras, boue) => /* glsl */`
couche(o, vec3(0.062, 0.050, 0.040), ${gras.toFixed(2)} * smoothstep(0.34, 0.66, grand * 0.55 + moyen * 0.45));
couche(o, vec3(0.13, 0.095, 0.066), 0.45 * smoothstep(0.48, 0.72, fP(p * vec3(5.0, 6.0, 6.0) + 23.0)));
float le = 0.001 + 0.016 * smoothstep(0.45, 0.74, fP(p * vec3(8.0, 9.0, 9.0) + 47.0)) + 0.004 * (gFin - 0.5);
couche(o, mix(vec3(0.21, 0.20, 0.185), vec3(0.115, 0.055, 0.030), smoothstep(0.46, 0.62, moyen)), 0.80 * (1.0 - smoothstep(le, le + 0.006, bord)));
float ec = fP(p * vec3(15.0, 18.0, 18.0) + 83.0) + 0.12 * (gFin - 0.5);
couche(o, vec3(0.105, 0.055, 0.035), 0.55 * smoothstep(0.66, 0.76, ec));
couche(o, vec3(0.24, 0.23, 0.215), 0.35 * traits(abs(nm.x) > 0.75 ? p.y : p.x, abs(nm.z) > 0.6 ? p.y : p.z, 0.0045, 0.12, 0.035, 3.0));
float cz = smoothstep(0.46, 0.64, bP(vec3(t * 5.0, q.y * 4.0, 9.0) + p.z)), co = bP(vec3(t * 80.0 + 0.5 * sin(q.y * 25.0), q.y * 4.0, 4.0)) * 0.7 + 0.3 * bP(vec3(t * 180.0, q.y * 7.0, 2.0));
couche(o, vec3(0.020, 0.015, 0.012), 0.75 * droit * cz * smoothstep(0.48, 0.70, co));
// Boue claire : épaisse au ras du plancher et sur les dessus, éclaboussures plus haut ; bords fondus, grain dedans.
float bas = 1.0 - smoothstep(0.03, 0.45, haut), bo = fP(q * vec3(7.0, 7.0, 7.0) + 53.0) * 0.8 + 0.2 * bP(q * 70.0), ecl = fP(q * 55.0 + 19.0);
couche(o, vec3(0.215, 0.200, 0.178) * (0.75 + 0.5 * gFin), ${boue.toFixed(2)} * smoothstep(0.42, 0.78, bo + 0.32 * bas + 0.10 * dess - 0.10));
couche(o, vec3(0.27, 0.255, 0.228), 0.55 * smoothstep(0.64, 0.76, ecl + 0.09 * bas));`;
const FIN = {
  // Rouge de la glissière, de la table, de la tête et du kit.
  rouge: /* glsl */`
bool bout = abs(nm.x) > 0.75;                             // face en travers du mât : raclée de haut en bas
float l = bout ? p.y : p.x, h = bout ? p.z : (abs(nm.z) > 0.6 ? p.y : p.z + p.y * 0.2);
couche(o, vec3(0.125, 0.022, 0.018), 0.55 * smoothstep(0.46, 0.68, grand * 0.6 + moyen * 0.4));                // rouge bruni, gras
couche(o, vec3(0.36, 0.17, 0.15), 0.20 * smoothstep(0.52, 0.72, fP(p * vec3(2.6, 7.0, 7.0) + 31.0)));          // rouge farineux
float zr = smoothstep(0.48, 0.66, fP(p * vec3(2.2, 5.0, 5.0) + 71.0));                                          // zones raclées
float frot = smoothstep(0.64, 0.84, fP(vec3(l * 3.0, h * 150.0, bout ? 1.0 : p.z * 3.0) + 3.0) + 0.14 * (zr - 0.6));
couche(o, vec3(0.30, 0.20, 0.185), 0.60 * frot * zr);
couche(o, vec3(0.34, 0.29, 0.27), 0.70 * traits(l, h, 0.0045, 0.26, 0.05 + 0.26 * zr, 1.0));
couche(o, vec3(0.13, 0.10, 0.09), 0.80 * traits(l + h * 0.3, h, 0.009, 0.15, 0.02 + 0.16 * zr, 2.0));
float le = 0.0008 + 0.015 * smoothstep(0.46, 0.74, fP(p * vec3(6.0, 9.0, 9.0) + 47.0)) + 0.004 * (gFin - 0.5);
couche(o, mix(vec3(0.17, 0.15, 0.135), vec3(0.085, 0.042, 0.026), smoothstep(0.45, 0.6, grand)), 0.88 * (1.0 - smoothstep(le, le + 0.0025, bord)));
float ec = fP(p * vec3(14.0, 20.0, 20.0) + 83.0) + 0.12 * (gFin - 0.5) + 0.05 * zr - 0.05 * smoothstep(0.004, 0.05, bord);
couche(o, vec3(0.075, 0.030, 0.022), 0.5 * smoothstep(0.655, 0.685, ec)); couche(o, vec3(0.16, 0.14, 0.125), 0.85 * smoothstep(0.69, 0.705, ec));
// Coulures de graisse : filets étroits, regroupés, qui s'amincissent en descendant.
float cz = smoothstep(0.50, 0.68, bP(vec3(t * 4.3, q.y * 5.0, 9.0) + p.z)), co = bP(vec3(t * 85.0 + 0.5 * sin(q.y * 23.0), q.y * 4.0, 4.0 + sign(p.z))) * 0.7 + 0.3 * bP(vec3(t * 190.0, q.y * 7.0, 2.0));
couche(o, vec3(0.030, 0.017, 0.013), 0.62 * droit * cz * smoothstep(0.56, 0.78, co));
couche(o, vec3(0.026, 0.018, 0.014), 0.62 * smoothstep(0.55, 0.74, fP(vec3(p.x * 3.0, h * 17.0, p.z * 8.0) + 17.0)));     // graisse étalée le long du mât
couche(o, vec3(0.19, 0.165, 0.15), 0.40 * dess * smoothstep(0.44, 0.70, fP(p * vec3(5.0, 12.0, 12.0) + 61.0)));      // poussière de roc`,
  // Assise grise et frame : acier gras gris-brun, boue claire au bas. gras : force du voile (l'assise reste gris-bleu par places).
  acier: ACIER(0.80, 0.86), gris: ACIER(0.62, 0.55),
  // Tubes rouges des pattes : peinture partie par plaques, jusqu'au métal gris-brun.
  ecaille: /* glsl */`
float e = fP(vec3(p.x * 8.0, p.y * 6.0, p.z * 15.0) + 13.0) + 0.10 * (gFin - 0.5) + 0.05 * (fP(p * 60.0) - 0.5);
couche(o, vec3(0.13, 0.030, 0.022), 0.6 * smoothstep(0.45, 0.62, fP(p * 8.0 + 90.0)));
couche(o, vec3(0.40, 0.25, 0.22), 0.8 * smoothstep(0.560, 0.572, e));
couche(o, mix(vec3(0.155, 0.135, 0.118), vec3(0.085, 0.050, 0.034), smoothstep(0.42, 0.6, moyen)), smoothstep(0.578, 0.590, e));
couche(o, vec3(0.022, 0.017, 0.013), 0.6 * smoothstep(0.58, 0.70, fP(vec3(q.x * 26.0, q.y * 5.0, q.z * 26.0))));
couche(o, vec3(0.25, 0.235, 0.21), 0.7 * smoothstep(0.56, 0.72, fP(q * 14.0 + 53.0) + 0.20 * (1.0 - smoothstep(0.05, 0.45, haut))));`,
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
