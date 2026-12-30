// Corps qui accompagne les mains, appris de vraies personnes. Avant, le bassin et le tronc suivaient une formule écrite à
// la main : pendant un geste, le bassin restait figé (jusqu'à 74 % du temps, contre 0 à 15 % chez une vraie personne) et
// seuls les bras bougeaient. Ici, un petit réseau (12 → 32 → 32 → 11) appris sur 347 mouvements captés (bibliothèque
// publique de l'université Carnegie Mellon : porter, ramasser, pousser, tirer, visser, balayer…) dit, pour des pieds et
// des mains donnés, où une vraie personne met son bassin et comment elle penche et tourne son tronc. Les levées faites le
// dos trop penché ont été écartées de l'apprentissage (dos droit, genoux pliés). La réponse est symétrique (moyenne avec
// son miroir gauche-droite). Les mains restent sur leurs prises : seul le corps derrière elles change.
import { TAILLES, ECHELLE, POIDS } from './corps-appris-poids.js';

const couches = (() => {
  const o = atob(POIDS), n = o.length / 2, v = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = o.charCodeAt(2 * i) | (o.charCodeAt(2 * i + 1) << 8); v[i] = (x > 32767 ? x - 65536 : x) * ECHELLE; }
  const r = []; let k = 0;
  for (let c = 1; c < TAILLES.length; c++) {
    const e = TAILLES[c - 1], s = TAILLES[c];
    r.push({ e, s, w: v.subarray(k, k + e * s), b: v.subarray(k + e * s, k + e * s + s), y: new Float32Array(s) }); k += e * s + s;
  }
  return r;
})();
function reseau(x) {
  let a = x;
  for (let c = 0; c < couches.length; c++) {
    const { e, s, w, b, y } = couches[c];
    for (let i = 0; i < s; i++) { let t = b[i]; for (let j = 0, k = i * e; j < e; j++) t += w[k + j] * a[j]; y[i] = c < couches.length - 1 ? Math.tanh(t) : t; }
    a = y;
  }
  return a;
}
const X = new Float32Array(TAILLES[0]), r1 = new Float32Array(11);
const SIGNE = [-1, 1, 1, -1, 1, -1, 1, -1, -1, 1, -1];
const borne = (x, a, b) => Math.max(a, Math.min(b, x));
function entree(p, m, f, miroir) {
  const s = miroir ? -1 : 1, G = miroir ? 1 : 0, D = 1 - G;
  X[0] = p[0] - 0.3; X[1] = s * p[1]; X[2] = s * p[2]; X[3] = p[3];
  X[4] = (s * m[G][0] - 0.45) * f[G]; X[5] = (m[G][1] - 1.1) * f[G]; X[6] = (m[G][2] - 0.4) * f[G];
  X[7] = (s * m[D][0] + 0.45) * f[D]; X[8] = (m[D][1] - 1.1) * f[D]; X[9] = (m[D][2] - 0.4) * f[D];
  X[10] = f[G]; X[11] = f[D];
}
/**
 * pieds : [écart gauche-droite, avance du pied gauche, hauteur du pied gauche sur le droit (longueurs de jambe), pointes
 *   ouvertes (rad)] ; mains [g, d] : [vers la gauche, hauteur (0 : cheville, 1 : hanche, 2 : épaule), vers l'avant
 *   (longueurs de bras)], depuis le milieu des chevilles ; f [g, d] : part de chaque main qui vise quelque chose.
 * Renvoie (repère des pieds) : hanche [gauche, haut, avant] (longueurs de jambe), bassin [lacet, penché, roulis], tronc
 *   [penché, vers la droite], thorax [lacet, penché, roulis] (rad).
 */
export function corpsAppris(pieds, mains, f, out) {
  for (let i = 0; i < 2; i++) { const m = mains[i]; m[0] = borne(m[0], -1.5, 1.5); m[1] = borne(m[1], 0, 2.6); m[2] = borne(m[2], -0.8, 1.6); }
  pieds[0] = borne(pieds[0], 0.1, 0.9); pieds[1] = borne(pieds[1], -0.8, 0.8); pieds[2] = borne(pieds[2], -0.4, 0.4); pieds[3] = borne(pieds[3], -0.3, 0.6);
  entree(pieds, mains, f, false); r1.set(reseau(X));
  entree(pieds, mains, f, true); const r2 = reseau(X);
  for (let i = 0; i < 11; i++) out[i] = (r1[i] + SIGNE[i] * r2[i]) / 2;
  return out;
}
