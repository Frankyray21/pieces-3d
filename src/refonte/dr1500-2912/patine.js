// Patine de l'unité 2912 : une peau très mince posée sur les tôles, où un programme dessine l'usure lue sur les photos.
// vue-ensemble : rouge couvrant, terni de poussière beige, plaque de poulie pâlie, arêtes et trous usés, gras près de la tête. dessous-glissiere : acier
// foncé et gras, vérin rouge écaillé jusqu'au métal, poussière sur les dessus. La pièce dessous garde sa peinture et sa géométrie.
import * as THREE from 'three';
import { cuireUsure } from '../../viewer/usure.js';

const COMMUN = /* glsl */`
varying vec3 vPl; varying vec3 vPm; varying vec3 vNm; varying vec4 vBo;
float hP(vec3 p) { p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float bP(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hP(i), hP(i + vec3(1, 0, 0)), f.x), mix(hP(i + vec3(0, 1, 0)), hP(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hP(i + vec3(0, 0, 1)), hP(i + vec3(1, 0, 1)), f.x), mix(hP(i + vec3(0, 1, 1)), hP(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float fP(vec3 p) { return bP(p) * 0.5 + bP(p * 2.17 + 3.1) * 0.28 + bP(p * 4.7 + 7.7) * 0.15 + bP(p * 10.3 + 1.9) * 0.07; }
float griffe(vec2 x, float c, float part, float g) {   // un trait bref par case, sens et longueur au hasard
  vec2 i = floor(x / c), f = x / c - i - 0.5; float a = 6.283 * hP(vec3(i, g)), u = dot(f, vec2(cos(a), sin(a))), v = dot(f, vec2(-sin(a), cos(a))) + 0.05 * sin(u * 7.0 + a), L = 0.08 + 0.26 * hP(vec3(i, g + 3.0));
  return step(hP(vec3(i, g + 7.0)), part) * (1.0 - smoothstep(L * 0.6, L, abs(u))) * (1.0 - smoothstep(0.008, 0.026, abs(v))); }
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
// Rouge couvrant, un peu terni (vue-ensemble) : poudré de beige sur les dessus, usé aux arêtes, au tour des trous et des axes (les
// arêtes percées comptent comme bords), éclats courts jusqu'à l'acier, griffes brèves de tous sens. passe : peinture pâlie, 0 à 1.
// Aucune strie étirée le long de la pièce : l'usure suit la forme, pas un sens de brosse.
const ROUGE = (passe) => /* glsl */`
couche(o, vec3(0.200, 0.018, 0.017), 0.30 * smoothstep(0.42, 0.70, grand * 0.6 + moyen * 0.4));                 // rouge bruni, gras
float pale = fP(p * vec3(2.3, 2.9, 2.6) + 71.0) * 0.6 + moyen * 0.4;
couche(o, vec3(0.330, 0.120, 0.105), ${(0.08 + 0.34 * passe).toFixed(2)} * smoothstep(0.40, 0.68, pale));       // peinture passée, par larges plages fondues
// Usure aux arêtes : peinture amincie sur un à trois centimètres, puis acier brun par bouts ; rien ailleurs.
float ua = smoothstep(0.46, 0.70, fP(p * vec3(5.0, 7.0, 7.0) + 47.0)), le = -0.0008 + 0.012 * ua * ua + 0.004 * (gFin - 0.5) * ua;
couche(o, vec3(0.34, 0.135, 0.115), ${(0.34 + 0.2 * passe).toFixed(2)} * ua * (1.0 - smoothstep(0.002, 0.030, bord)));
couche(o, mix(vec3(0.165, 0.145, 0.130), vec3(0.085, 0.042, 0.027), smoothstep(0.45, 0.6, grand)), 0.82 * (1.0 - smoothstep(le, le + 0.003, bord)));
float ec = fP(p * vec3(31.0, 34.0, 32.0) + 83.0) + ${(0.02 + 0.03 * passe).toFixed(3)} - 0.24 * smoothstep(0.004, 0.045, bord);
couche(o, vec3(0.40, 0.20, 0.175), 0.55 * smoothstep(0.565, 0.60, ec));                                        // lèvre pâle de l'éclat
couche(o, mix(vec3(0.150, 0.130, 0.115), vec3(0.075, 0.040, 0.028), gFin), 0.85 * smoothstep(0.60, 0.625, ec));
// Griffes : une case de 7 cm sur quatre, un trait d'un à quatre centimètres, orienté au hasard ; fondues de loin.
vec2 gq = abs(nm.x) > 0.75 ? p.zy : abs(nm.z) > 0.6 ? p.xy : p.xz;
float gv = (griffe(gq, 0.07, 0.24, 1.0) + griffe(gq.yx + 0.031, 0.045, 0.16, 5.0)) * (1.0 - smoothstep(0.0015, 0.006, length(fwidth(p))));
couche(o, vec3(0.36, 0.20, 0.18), 0.55 * gv);
// Gras : près de la tête et de la table (repère de la foreuse), et tassé dans le bas des faces du mât.
float tete = smoothstep(-2.15, -1.75, q.x) * (1.0 - smoothstep(-0.95, -0.45, q.x)), zg = 0.30 + 0.70 * tete;
float cz = smoothstep(0.52, 0.72, bP(vec3(t * 5.0, q.y * 3.0, 9.0) + p.z)), co = bP(vec3(t * 47.0 + 1.3 * sin(q.y * 11.0 + t * 3.0), q.y * 5.0, 4.0 + sign(p.z))) * 0.55 + 0.45 * fP(q * vec3(21.0, 9.0, 21.0));
couche(o, vec3(0.036, 0.014, 0.012), 0.34 * zg * droit * cz * smoothstep(0.50, 0.80, co));
couche(o, vec3(0.034, 0.018, 0.014), 0.58 * zg * smoothstep(0.52, 0.74, fP(p * vec3(6.3, 7.1, 6.7) + 17.0)));
// Poussière beige : voile continu sur les dessus, plus dense par plages et le long des arêtes montantes ; soupçon sur les flancs.
float po = fP(p * vec3(3.1, 4.3, 4.0) + 61.0) * 0.7 + 0.3 * bP(p * 41.0);
couche(o, vec3(0.205, 0.172, 0.138) * (0.86 + 0.28 * gFin), smoothstep(0.55, 0.97, nm.y) * (0.20 + 0.36 * smoothstep(0.36, 0.68, po)) + 0.07 * droit * smoothstep(0.42, 0.66, po));`;
// Coffres posés au plancher (groupe, waterpack) : même rouge, moins usé ; éclaboussures et boue sèche au ras des planches.
const COFFRE = /* glsl */`${ROUGE(0.1)}
float sale = fP(q * vec3(5.0, 6.0, 5.0) + 53.0) * 0.8 + 0.2 * bP(q * 60.0), basC = 1.0 - smoothstep(0.03, 0.26 + 0.40 * bP(q * vec3(1.7, 0.0, 1.7) + 3.0), haut);
couche(o, vec3(0.150, 0.131, 0.108) * (0.85 + 0.3 * gFin), 0.74 * basC * smoothstep(0.34, 0.58, sale));
couche(o, vec3(0.140, 0.120, 0.098), 0.60 * smoothstep(0.665, 0.69, fP(q * vec3(27.0, 21.0, 27.0) + 9.0) + 0.10 * basC));   // gouttes de boue
float fc = bP(vec3(t * 33.0 + 0.8 * sin(q.y * 9.0), q.y * 1.7, 2.0)) * smoothstep(0.5, 0.7, bP(vec3(t * 3.7, 1.0, 7.0)));
couche(o, vec3(0.120, 0.075, 0.062), 0.26 * droit * smoothstep(0.38, 0.70, fc));`;
const FIN = {
  // Rouge de la glissière, de la table et de la tête ; rouge passé du kit de poulie et de l'ancrage ; coffres du groupe et du waterpack.
  rouge: ROUGE(0.12), rougePasse: ROUGE(0.62), coffre: COFFRE,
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
