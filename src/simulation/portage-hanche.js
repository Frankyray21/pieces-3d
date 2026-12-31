// Portage du tube « sous le bras, sur la hanche » (7e vague, ergonomie), commun à la STM-1500, à la DR1500-U et à la fin
// du vidage (vidage-carotte.js). Le tube est contre le flanc, à la hauteur de la hanche ; le bras de ce côté passe
// par-dessus, coude au flanc, la main refermée dessous (paume vers le haut et vers le corps) ; l'autre main est devant, sur
// le tube, paume vers le bas, l'avant-bras devant le ventre sans le toucher. Bassin un peu tourné vers le tube (BIAIS),
// épaules d'équerre. Valeurs réglées à l'œil sur l'avatar (bras de 0,53 m), non validées.
import * as THREE from 'three';
import { prendrePar } from './personnage.js';

/** Hauteur (y de la scène, plancher à 0,227) du centre du tube porté : ≈ 1,0 m au-dessus des semelles (tube vide ; tube plein :
 *  BAS_PLEIN m plus bas). */
export const Y_HANCHE = 1.245;
// av : m devant le bassin, le long du tube ; biais : doigts inclinés vers l'avant du tube (rad) ; tourne : main côté tube,
// paume tournée du haut vers le corps (rad)
// (vague capte6 : la droite était à 15 cm derrière le bassin, le coude dans le dos ; elle le tient maintenant à côté de la hanche, un peu
// devant le milieu du tube, là où il s'équilibre avec sa tête pleine à l'avant ; mains à 31 cm l'une de l'autre ; non validé)
export const PORT = { cote: { av: 0.08, biais: 0.45, tourne: 1.3 }, devant: { av: 0.39, biais: 0.7 } };
export const BIAIS = 0.38; // rad, bassin tourné vers le tube (les pieds suivent le chemin)
// Marche avec le tube plein (plus de 45 kg, 100 lb) : vitesse (m/s) et durée du départ et de l'arrêt (s), plus lentes qu'à
// vide. De vraies personnes qui portent une valise de 2,5 à 9 kg d'un côté vont à 0,73 à 0,95 m/s (captations 70_01 à
// 70_13, université Carnegie Mellon) ; aucune ne porte 45 kg : plus lent encore, et sous 0,8 m/s ses pas raccourcissent en
// proportion (allure) : 38 cm au lieu de 54 (vague capte6 : 0,55 m/s au lieu de 0,63). Valeurs non validées.
export const MARCHE_PLEIN = { v: 0.55, r: 1.1 };
// Tube vide (≈ 15 kg) : haut de la même fourchette captée, vitesse (m/s) et rampes (s) ; pas plus longs, départ plus vif.
export const MARCHE_VIDE = { v: 0.9, r: 0.8 };
/** Tube plein (vague capte6) : du mât à la table (pose-table.js), porté BAS_PLEIN m plus bas que Y_HANCHE, ≈ 0,88 m des semelles, au
 *  niveau de l'articulation de la hanche : l'épaule droite reste basse, le bras descend le long des côtes au lieu de sortir le
 *  coude vers l'arrière, et il se tient debout (à 1,16 m, il fallait plier les genoux et se pencher de 12° pour que le bras droit,
 *  trop court, trouve sa place). Pas plus bas : la main gauche, qui le tient aussi, passerait à travers le ventre. Réglé à l'œil,
 *  non validé. */
export const BAS_PLEIN = 0.135;
/** … et ECART_PLEIN m plus loin de l'axe du corps : contre la hanche et la cuisse, pas dedans, quand la jambe droite avance (non validé). */
export const ECART_PLEIN = 0.06;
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
// bassin (torsion vers les mains d'au plus TORSION), tronc incliné à l'opposé du tube (contrepoids, en plus de celui de la
// marche chargée : CONTRE tube plein, CONTRE_VIDE tube vide), genoux un peu fléchis à l'arrêt (PLIE). Valeurs d'aspect, non
// validées.
export const DOS = 0.05, TORSION = 0, CONTRE = 0.055, PLIE_PORTE = 0.005;
const CONTRE_VIDE = 0.12;
/** Contrepoids (rad, + vers la gauche) pour une charge c : 1 tube plein à droite, −0,5 tube vide à gauche. */
export const contrepoids = (c) => (c > 0 ? CONTRE : CONTRE_VIDE) * c;
// La main de devant croise le ventre : l'épaule gauche s'avance de PORTEE_PLUS (m) avant que le corps ne se colle au tube (non validé)
const PORTEE_PLUS = 0.04;
// En marchant avec le tube plein : jambes droites entre deux pas (SOUS : m de bassin plus bas ; à 2,6 cm, il marchait accroupi),
// qui cèdent à chaque talon posé (CEDE, m, pendant la part DUREE du cycle : le poids arrive, la jambe amortit, puis elle repousse), et tronc un peu en
// avant (AVANT, rad). Tube vide : presque rien. Valeurs d'aspect, non validées.
const SOUS = 0.0, CEDE = 0.02, DUREE = 0.36, AVANT = 0.03;
// Tronc qui accompagne chaque pas, en plus de la marche captée (rad ; ± 1,4° de roulis, ± 2° de torsion), et un peu tourné vers le
// tube plein (TORD_TUBE : l'avant-bras gauche passe devant le ventre). Valeurs d'aspect, non validées.
const ROULE_PAS = 0.025, TORD_PAS = 0.035, TORD_TUBE = 0.07;
// Regard en portant : jamais plus bas que cette pente sous l'horizontale (tube plein, tube vide), depuis des yeux à Y_YEUX.
const PENTE_REGARD = [0.3, 0.14], Y_YEUX = 1.9;
/** w : part du portage (0 → 1) ; charge : 1 tube plein à droite, −0,5 tube vide à gauche ; porte (0 → 1) : dans la porte de
 *  la clôture (il passe entre le tube et le montant : contrepoids réduit). */
export function corpsPortage(pose, w, charge, porte = 0) {
  const vide = charge < 0, al = pose.balance, m = lisse((al?.marche || 0) / 0.5);
  pose.pencheMax = w > 0 ? mix(0.6, DOS, w) : null; pose.tourneMax = w > 0 ? mix(0.45, vide ? TORSION + 0.08 * m : TORSION, w) : null;
  pose.portee = vide ? 0 : PORTEE_PLUS * w;
  pose.inclineLat = contrepoids(charge) * w * (1 - (vide ? 0.7 : 0.25) * porte); pose.plie += PLIE_PORTE * w;
  if (w <= 0) return;
  if (al && al.cycle && m > 0) { // (bob : descente du bassin ; le tube, contre la hanche, la suit : creerBalancement)
    let cede = 0; for (const c of al.cycle) if (c < DUREE) cede += Math.sin(Math.PI * (c / DUREE) ** 0.8) ** 2;
    al.bob = -w * m * (vide ? 0.25 : 1) * (SOUS + CEDE * Math.min(1, cede));
  }
  if (!vide) pose.penchePlus = (pose.penchePlus || 0) + AVANT * w * m;
  if (al && al.cycle && m > 0) { // (le tronc n'est pas figé : il roule d'un pied à l'autre, et l'épaule gauche va vers le tube à chaque pas)
    const p = 2 * Math.PI * al.cycle[0], a = w * m * (vide ? 0.5 : 1) * (1 - 0.5 * porte);
    pose.inclineLat += ROULE_PAS * a * Math.sin(p); pose.tournePlus = (pose.tournePlus || 0) + a * (TORD_PAS * Math.cos(p) - (vide ? 0 : TORD_TUBE));
  }
  if (pose.regard && pose.centre && m > 0) { // (en passant la porte, il regardait son seuil sous son nez, tête baissée)
    const d = Math.hypot(pose.regard.x - pose.centre.x, pose.regard.z - pose.centre.z), y = Y_YEUX - PENTE_REGARD[vide ? 1 : 0] * d;
    pose.regard.y += w * m * Math.max(0, y - pose.regard.y);
  }
}

const _c = new THREE.Vector3(), _x = new THREE.Vector3(), _n = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _Y = new THREE.Vector3(0, 1, 0);
// Tube qui balance : longue charge un peu souple tenue par deux mains proches, contre la hanche. Ressort amorti (FREQ, Hz ;
// AMORTI) tiré par le bassin, qui descend et se porte de côté à chaque pas : le tube le suit environ
// 0,1 s plus tard, et ses bouts montent, descendent et s'écartent de 1 à 3 cm (BOUT : rad par m de retard). Valeurs
// d'aspect, non validées ; la main qui porte la valise, dans les captations 70_01 à 70_13, balance elle aussi à chaque pas.
const FREQ = 1.9, AMORTI = 0.7, BOUT = [0.4, 0.4];
// Tube vide (son bas part devant, la lance traîne ; plein : l'inverse) : plus léger, il pend au bout de bras plus ouverts,
// BAS_VIDE m plus bas (toujours à la hanche : ≈ 0,95 m des semelles), son bout avant un peu levé (LEVE_VIDE, rad), et il
// balance davantage (BALANCE_VIDE fois).
const BAS_VIDE = 0.065, LEVE_VIDE = 0.03, BALANCE_VIDE = 1.8;
/** longueur : du tube (m). La fonction rendue déplace la matrice du tube (axe x vers son bout avant, origine à ce bout) :
 *  t : temps continu (s) ; w : part (0 → 1) ; baisse : descente du bassin (m) ; cote : son déport vers la gauche (m) ; f :
 *  devant. */
export function creerBalancement(longueur) {
  const x = [0, 0], v = [0, 0], but = [0, 0]; let tp = null, ecart = 0;
  return (tube, t, w, baisse, cote, f) => {
    const dt = tp === null ? -1 : t - tp, om = 2 * Math.PI * FREQ; tp = t;
    but[0] = -0.9 * baisse; but[1] = cote; ecart = dt < 0 || dt > 0.25 ? w : Math.max(ecart, w); // (gardé jusqu'à la table)
    for (let i = 0; i < 2; i++) {
      if (dt < 0 || dt > 0.25) { x[i] = but[i]; v[i] = 0; continue; }
      const n = Math.ceil(dt * 240), h = dt / n;
      for (let k = 0; k < n; k++) { v[i] += (om * om * (but[i] - x[i]) - 2 * AMORTI * om * v[i]) * h; x[i] += v[i] * h; }
    }
    const M = tube.matrix, el = M.elements;
    _x.set(el[0], el[1], el[2]).normalize(); _c.set(el[12], el[13], el[14]).addScaledVector(_x, -longueur / 2); // (milieu du tube)
    _n.set(f.z, 0, -f.x); // sa gauche
    const vide = _x.dot(f) > 0, a = vide ? BALANCE_VIDE : 1;
    // (le bassin descend, le tube le suit en retard : la main de la hanche tire l'arrière vers le bas, l'avant se lève)
    _q.setFromAxisAngle(_n, -w * (a * BOUT[0] * (x[0] - but[0]) + (vide ? LEVE_VIDE : 0))).multiply(_q2.setFromAxisAngle(_Y, w * a * BOUT[1] * (x[1] - but[1])));
    _x.applyQuaternion(_q); _c.y += w * (x[0] - (vide ? BAS_VIDE : 0)); _c.addScaledVector(_n, w * x[1] - (vide ? 0 : ECART_PLEIN * ecart));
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
