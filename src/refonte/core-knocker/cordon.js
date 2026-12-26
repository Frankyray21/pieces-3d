// Cordon d'angle déposé à la main : des vaguelettes aplaties, en croissant, dont chacune recouvre un peu la précédente ; pas
// et largeur inégaux ; pieds noyés dans les deux pièces. Le pied du cordon et le pli entre deux vaguelettes gardent la
// crasse (attribut aEtat, voir atelier.js).
import * as THREE from 'three';
import { creaseNormals } from '../../viewer/shapes.js';

const PHI = [0, 0.14, 0.38, 0.68, 0.9], COLS = [0, 0.07, 0.19, 0.34, 0.5, 0.66, 0.81, 0.93, 1];
const bosse = [0, 0.62, 1, 0.8, 0.36]; // dos de la vaguelette : front raide, dos en pente
// Départ et arrêt d'un cordon ouvert : rangs plus serrés, pour un bout rond et non en pointe.
const PHI3 = [0, 0.2, 0.55, 0.88], bosse3 = [0, 0.78, 0.95, 0.38];
const PHI2 = [0, 0.03, 0.08, 0.14, 0.22, 0.38, 0.55, 0.68, 0.8, 0.9, 0.95, 0.985], bosse2 = [0, 0.2, 0.42, 0.62, 0.82, 1, 0.92, 0.8, 0.58, 0.36, 0.22, 0.12];

/**
 * coin(t, k) : au point t (0 à 1) du tracé, { c, a, b } : le coin et les deux pieds du cordon pour une jambe multipliée par k.
 * long, jambe : longueur du tracé et jambe du cordon, dans l'unité de l'appelant (ech : vers le mètre).
 * pas : longueur d'une vaguelette (en jambes) ; creux : pli entre deux vaguelettes ; bombe : flèche du cordon ;
 * fuite : longueur du départ et de l'arrêt (en jambes) ; dos : usure du dos des vaguelettes ;
 * leger : moins de facettes, pour un long cordon vu de loin.
 */
export function cordonAngle(coin, { long, jambe, ferme = true, pas = 0.62, creux = 0.075, bombe = 0.13, graine = 1, ech = 0.0254, sale = 0.5, pied = 0.85, fuite = 0.7, dos = 0.12, leger = false }) {
  const h = (k) => { const x = Math.sin(k * 127.1 + graine * 311.7) * 43758.5453; return x - Math.floor(x); };
  const n = Math.max(4, Math.round(long / (jambe * pas))), B = [0], A = new THREE.Vector3(), D = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3();
  for (let i = 0; i < n; i++) B.push(B[i] + 0.72 + 0.56 * h(i * 1.9 + 3));
  const tot = B[n], lent = (t, m, g) => { const x = t * m, i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return h((i % m) + g) * (1 - u) + h((((i + 1) % m)) + g) * u; };
  const COL = leger ? [0, 0.14, 0.38, 0.62, 0.86, 1] : COLS, suite = [];
  for (let e = 0; e < n; e++) { const fin = !ferme && (e === 0 || e === n - 1); (fin ? PHI2 : leger ? PHI3 : PHI).forEach((phi, q) => suite.push([e, phi, (fin ? bosse2 : leger ? bosse3 : bosse)[q]])); }
  suite.push([n, 0, 0]);
  const rangs = [], et = [], N0 = suite.length - 1;
  for (let i = 0; i <= N0; i++) {
    const [e, phi, bo] = suite[i], ei = e % n, t0 = i === N0 ? 1 : (B[e] + phi * (B[e + 1] - B[e])) / tot, large = 0.92 + 0.1 * h(ei * 3.7 + 11) + 0.12 * (lent(t0 % 1, 9, 40) - 0.5);
    const l = [], s = [];
    for (const v of COL) {
      const cr = (0.62 * (4 * v * (1 - v)) - 0.3) * ((B[ei + 1] - B[ei]) / tot);
      let t = t0 + cr, k = large * (1 + 0.045 * (bo - 0.5));
      if (ferme) t = ((t % 1) + 1) % 1;
      else { // départ et arrêt : le cordon s'arrondit et meurt sur la tôle
        const d = Math.min(1, (Math.min(t0, 1 - t0) * long) / (fuite * jambe)); t = Math.min(1, Math.max(0, t0 + cr * d * d)); k *= 0.06 + 0.94 * Math.sqrt(Math.max(0, 1 - (1 - d) ** 2));
      }
      const { c, a, b } = coin(t, k);
      C.fromArray(c); A.fromArray(a); D.fromArray(b); N.copy(A).add(D).addScaledVector(C, -2).normalize();
      const bd = Math.min(1, Math.min(v, 1 - v) / 0.3), f = 4 * v * (1 - v), p = A.lerp(D, v);
      p.addScaledVector(N, jambe * k * (bombe * f + creux * (bo * (0.85 + 0.3 * h(ei * 5.3)) - 0.7) * (0.35 + 0.65 * bd) - (v === 0 || v === 1 ? 0.05 : 0)));
      l.push(p.clone());
      const pli = Math.max(0, 1 - bo * 1.13);
      s.push([dos * bo * f, Math.max(pied * Math.max(0, 1 - Math.min(v, 1 - v) / 0.13), sale * pli * (0.6 + 0.6 * h(ei * 7.7 + 5)) * (0.5 + 0.5 * bd)), 0, 0]);
    }
    rangs.push(l); et.push(s);
  }
  // Sens des faces : dehors = du coin vers le dos du cordon.
  const m = COL.length, i0 = suite.findIndex(([e]) => e === 2), { c } = coin((B[2] / tot) % 1, 1);
  const mi = m >> 1, nn = rangs[i0 + 1][mi].clone().sub(rangs[i0][mi]).cross(rangs[i0][mi + 1].clone().sub(rangs[i0][mi])), inv = nn.dot(rangs[i0][mi].clone().sub(C.fromArray(c))) < 0;
  const pos = [], ett = [];
  const met = (i, j) => { const p = rangs[i][j]; pos.push(p.x * ech, p.y * ech, p.z * ech); ett.push(...et[i][j]); };
  for (let i = 0; i < N0; i++) for (let j = 0; j < m - 1; j++) for (const [x, y] of inv ? [[0, 0], [1, 1], [1, 0], [0, 0], [0, 1], [1, 1]] : [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) met(i + x, j + y);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setAttribute('aEtat', new THREE.Float32BufferAttribute(ett, 4));
  const r = creaseNormals(g, 0.8);
  r.userData.edgeAngle = 180;
  return r;
}
/** Maillage de cordon : hors des cotes et des masses, sans trait de contour. */
export function enCordon(g, m) {
  const o = new THREE.Mesh(g, m);
  o.name = 'cordon'; o.userData.soudure = true; o.userData.kVolume = 0; o.userData.noEdges = true;
  return o;
}
