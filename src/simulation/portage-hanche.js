// Portage du tube « sous le bras, sur la hanche » (7e vague, ergonomie), commun à la STM-1500, à la DR1500-U et à la fin
// du vidage (vidage-carotte.js). Le tube est contre le flanc, à la hauteur de la hanche ; le bras de ce côté passe
// par-dessus, coude au flanc, la main refermée dessous (paume vers le haut et vers le corps) ; l'autre main est devant, sur
// le tube, paume vers le bas, l'avant-bras devant le ventre sans le toucher. Bassin un peu tourné vers le tube (BIAIS),
// épaules encore un peu (TORSION). Valeurs réglées à l'œil sur l'avatar (bras de 0,53 m), non validées.
import * as THREE from 'three';
import { prendrePar } from './personnage.js';

/** Hauteur (y de la scène, plancher à 0,227) du centre du tube porté : ≈ 1,0 m au-dessus des semelles. */
export const Y_HANCHE = 1.245;
// av : m devant le bassin, le long du tube ; biais : doigts inclinés vers l'avant du tube (rad) ; tourne : main côté tube,
// paume tournée du haut vers le corps (rad)
export const PORT = { cote: { av: 0.02, biais: 1.1, tourne: 1.3 }, devant: { av: 0.42, biais: 0.55 } };
export const BIAIS = 0.38; // rad, bassin tourné vers le tube (les pieds suivent le chemin)
export const TORSION = 0; // rad, épaules tournées vers le tube par rapport au bassin, au plus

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
