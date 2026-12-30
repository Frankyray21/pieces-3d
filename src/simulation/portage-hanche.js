// Portage du tube « sous le bras, sur la hanche » (7e vague, ergonomie), commun à la STM-1500, à la DR1500-U et à la fin
// du vidage (vidage-carotte.js). Le tube est contre le flanc, à la hauteur de la hanche ; le bras de ce côté passe
// par-dessus, coude au flanc, la main refermée dessous (paume vers le haut et vers le corps) ; l'autre main est devant, sur
// le tube, paume vers le bas, l'avant-bras devant le ventre sans le toucher. Bassin un peu tourné vers le tube (BIAIS),
// épaules d'équerre. Valeurs réglées à l'œil sur l'avatar (bras de 0,53 m), non validées.
import * as THREE from 'three';
import { prendrePar } from './personnage.js';

/** Hauteur (y de la scène, plancher à 0,227) du centre du tube porté : ≈ 1,0 m au-dessus des semelles. */
export const Y_HANCHE = 1.245;
// av : m devant le bassin, le long du tube ; biais : doigts inclinés vers l'avant du tube (rad) ; tourne : main côté tube,
// paume tournée du haut vers le corps (rad)
export const PORT = { cote: { av: 0.02, biais: 1.1, tourne: 1.3 }, devant: { av: 0.36, biais: 0.55 } };
export const BIAIS = 0.38; // rad, bassin tourné vers le tube (les pieds suivent le chemin)
// Marche avec le tube plein (plus de 45 kg, 100 lb) : vitesse (m/s) et durée du départ et de l'arrêt (s), plus lentes qu'à
// vide. De vraies personnes qui portent une valise de 2,5 à 9 kg d'un côté vont à 0,73 à 0,95 m/s (captations 70_01 à
// 70_13, université Carnegie Mellon) ; aucune ne porte 45 kg : valeurs non validées.
export const MARCHE_PLEIN = { v: 0.8, r: 1.1 };
// Tube vide (≈ 15 kg) : la même fourchette captée, vitesse (m/s) et rampes (s) ; aucun bout du tube au-dessus de 1 m/s.
export const MARCHE_VIDE = { v: 0.85, r: 0.9 };
// Passage entre la table et le mât : là où le milieu du tube croise la porte de la clôture (ouverte de z −0,87 à 0,13) : tube
// et corps (côté +z du tube) à 10 cm au moins des montants. Valeurs réglées contre le décor, non validées.
const PORTE_TUBE = { x: -3.1, z: -0.56 };
/** Chemin du milieu du tube, du mât (c0) à la table (c1), à plat (hauteur y) : deux courbes douces raccordées dans la porte, qui
 *  partent et arrivent dans l'axe x (le tube suit la tangente : il ne fouette plus aux deux bouts). pente : dz/dx dans la
 *  porte ; retour : de la table au mât. */
export function cheminPortage(c0, c1, pente = 0, retour = false) {
  const B = PORTE_TUBE, bout = (P, x) => { const L = B.x - P.x, k = Math.max(0, Math.min(1, (x - P.x) / L)), h = k * k * (3 - 2 * k); return P.z + (B.z - P.z) * h + pente * L * k * k * (k - 1); };
  const C = new THREE.Curve(); C.arcLengthDivisions = 400;
  C.getPoint = (t, out = new THREE.Vector3()) => { const x = c1.x + (c0.x - c1.x) * (retour ? t : 1 - t); return out.set(x, c0.y, bout(x < B.x ? c1 : c0, x)); };
  return C;
}

const mix = (a, b, k) => a + (b - a) * k, lisse = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
/** Charge portée d'un côté à l'instant t de l'étape 5 (personnage.js, allure et poser) : tube plein à la hanche droite (1),
 *  tube vide à la hanche gauche (0,5). Elle monte quand il prend le tube de côté, et redescend quand la lance touche le
 *  plancher ou au mât. RC : instants du cycle. Vrai si un tube est porté. (charges : valeurs non validées) */
export function chargePortage(t, RC, out) {
  const plein = t > RC.bas - 1 && t < RC.bascule, vide = t > RC.prise && t < RC.vide + 1.5;
  out.coteCharge = plein ? -1 : vide ? 1 : 0;
  out.charge = plein ? Math.min(lisse((t - RC.bas + 1) / 1.5), 1 - lisse((t - RC.arr) / (RC.bascule - RC.arr)))
    : vide ? 0.5 * Math.min(lisse((t - RC.prise) / (RC.dep - RC.prise)), 1 - lisse((t - RC.vide) / 1.5)) : 0;
  return plein || vide;
}
// Corps pendant le portage (rad, m) : dos droit (tronc penché vers les mains d'au plus DOS), épaules d'équerre avec le
// bassin (torsion vers les mains d'au plus TORSION), tronc incliné à l'opposé du tube (CONTRE, contrepoids, en plus de
// celui de la marche chargée), genoux un peu fléchis (PLIE). Valeurs d'aspect, non validées.
export const DOS = 0.05, TORSION = 0, CONTRE = 0.12, PLIE_PORTE = 0.02;
/** w : part du portage (0 → 1) ; charge : 1 tube plein à droite, −0,5 tube vide à gauche ; porte (0 → 1) : dans la porte de
 *  la clôture (il passe entre le tube et le montant : contrepoids presque nul). */
export function corpsPortage(pose, w, charge, porte = 0) {
  pose.pencheMax = w > 0 ? mix(0.6, DOS, w) : null; pose.tourneMax = w > 0 ? mix(0.45, TORSION, w) : null;
  pose.inclineLat = CONTRE * charge * w * (1 - 0.8 * porte); pose.plie += PLIE_PORTE * w;
}

const _c = new THREE.Vector3(), _x = new THREE.Vector3(), _n = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _Y = new THREE.Vector3(0, 1, 0);
// Tube qui balance : longue charge un peu souple tenue par deux mains proches, contre la hanche. Ressort amorti (FREQ, Hz ;
// AMORTI) tiré par le bassin, qui descend et se porte de côté à chaque pas : le tube le suit environ
// 0,1 s plus tard, et ses bouts montent, descendent et s'écartent de 1 à 3 cm (BOUT : rad par m de retard). Valeurs
// d'aspect, non validées ; la main qui porte la valise, dans les captations 70_01 à 70_13, balance elle aussi à chaque pas.
const FREQ = 1.9, AMORTI = 0.7, BOUT = [0.4, 0.4];
/** longueur : du tube (m). La fonction rendue déplace la matrice du tube (axe x vers son bout avant, origine à ce bout) :
 *  t : temps continu (s) ; w : part (0 → 1) ; baisse : descente du bassin (m) ; cote : son déport vers la gauche (m) ; f :
 *  devant. */
export function creerBalancement(longueur) {
  const x = [0, 0], v = [0, 0], but = [0, 0]; let tp = null;
  return (tube, t, w, baisse, cote, f) => {
    const dt = tp === null ? -1 : t - tp, om = 2 * Math.PI * FREQ; tp = t;
    but[0] = -0.9 * baisse; but[1] = cote;
    for (let i = 0; i < 2; i++) {
      if (dt < 0 || dt > 0.25) { x[i] = but[i]; v[i] = 0; continue; }
      const n = Math.ceil(dt * 240), h = dt / n;
      for (let k = 0; k < n; k++) { v[i] += (om * om * (but[i] - x[i]) - 2 * AMORTI * om * v[i]) * h; x[i] += v[i] * h; }
    }
    const M = tube.matrix, el = M.elements;
    _x.set(el[0], el[1], el[2]).normalize(); _c.set(el[12], el[13], el[14]).addScaledVector(_x, -longueur / 2); // (milieu du tube)
    _n.set(f.z, 0, -f.x); // sa gauche
    // (le bassin descend, le tube le suit en retard : la main de la hanche tire l'arrière vers le bas, l'avant se lève)
    _q.setFromAxisAngle(_n, -w * BOUT[0] * (x[0] - but[0])).multiply(_q2.setFromAxisAngle(_Y, w * BOUT[1] * (x[1] - but[1])));
    _x.applyQuaternion(_q); _c.y += w * x[0]; _c.addScaledVector(_n, w * x[1]);
    M.setPosition(0, 0, 0).premultiply(_M.makeRotationFromQuaternion(_q)); // (rotation autour du milieu)
    M.setPosition(_c.addScaledVector(_x, longueur / 2)); tube.matrixWorldNeedsUpdate = true;
  };
}
const _M = new THREE.Matrix4();

const _H = new THREE.Vector3(0, 1, 0), _a = new THREE.Vector3(), _p = new THREE.Vector3(), _u = new THREE.Vector3(), _v = new THREE.Vector3(), _w = new THREE.Vector3();
/** Poignet et prise d'une main du portage : cote (vrai : main du côté du tube), prise.point et prise.axe déjà posés, vers
 *  (unitaire, horizontal : du corps vers le tube), f (devant) ; part : voir prendrePar. Renvoie out (poignet). */
export function mainPortage(cote, prise, vers, f, out, recul = 0.075, part = 1) {
  const sg = prise.axe.dot(f) >= 0 ? 1 : -1;
  if (!cote) return prendrePar(prise, vers, _p.copy(_H).negate(), sg * PORT.devant.biais, out, recul, part);
  const c = Math.cos(PORT.cote.tourne), s = Math.sin(PORT.cote.tourne);
  return prendrePar(prise, _a.copy(vers).multiplyScalar(-c).addScaledVector(_H, -s), _p.copy(_H).multiplyScalar(c).addScaledVector(vers, -s), sg * PORT.cote.biais, out, recul, part);
}
/** Poignet qui passe de w0 (point tenu p0) à w1 (point tenu p1), k de 0 à 1, en tournant autour du tube (axe) par
 *  l'extérieur ou le dessus, jamais à travers ni par-dessous ; vers : du corps vers le tube. Écrit w1. */
export function autourDuTube(w0, p0, w1, p1, axe, vers, k) {
  if (k >= 1) return w1;
  _u.copy(vers).addScaledVector(axe, -vers.dot(axe)).normalize(); _v.crossVectors(axe, _u); if (_v.y < 0) _v.negate(); // (_v : dessus)
  const polaire = (w, p) => { _w.subVectors(w, p); const x = _w.dot(_u), y = _w.dot(_v); let a = Math.atan2(x, y); if (a < -2.2) a += 2 * Math.PI; return [a, Math.hypot(x, y), _w.dot(axe)]; };
  const A = polaire(w0, p0), B = polaire(w1, p1), m = (i) => A[i] + (B[i] - A[i]) * k, a = m(0), r = m(1);
  _w.lerpVectors(p0, p1, k);
  return w1.copy(_w).addScaledVector(_u, r * Math.sin(a)).addScaledVector(_v, r * Math.cos(a)).addScaledVector(axe, m(2));
}
