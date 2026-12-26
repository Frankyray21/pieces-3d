// Pose du tube à la table à carottes, par bascule (7e vague, ergonomie), commune à la STM-1500, à la DR1500-U et à la fin
// du vidage (vidage-carotte.js). Le creux du Y est à 1,81 m du plancher : un bout du tube reste donc toujours appuyé.
// Tube plein (plein, u : temps depuis l'arrivée devant le coffre), un bout toujours appuyé :
//   approche : un dernier pas, le tube toujours à la hanche ; touche : pieds fixes, la lance descend au plancher, le tube
//   pivote sur sa hanche (il ne le tient jamais à bout de bras) ; tourne : lance au plancher, tube contre la hanche, la main
//   droite repasse le tube et le reprend par-dessous, puis il se tourne avec ses pieds ; → f1 : pieds placés, le haut vient
//   devant l'encoche du Y ; → f2 : il l'enfile (le tube repose sur deux appuis) ;
//   va : un pas vers la lance, mains gardées sur le tube ; leve : pieds écartés et fixes, mains dessous, assez haut sur le
//   tube pour ne pas s'accroupir à fond, il se relève avec les jambes (le tube glisse dans le Y) ; bord : il avance jusqu'à
//   la table et pose la lance sur le bord avant de la caisse ; glisse : cuisses contre la table, il la pousse à sa place,
//   appuyée sur la caisse, la main gauche en appui sur le bord de la caisse à la fin (seul : il ne tend pas les deux bras) ;
//   puis il va au tube vide, le prend par-dessus et recule d'un pas avant de se tourner.
// Fin du vidage (fin, u : temps depuis V.retour0) : le même chemin à rebours, tube vide ; il ne le met plus à la hanche :
// il le garde devant lui, à la ceinture, et l'avance sur la caisse, sans demi-tour.
// Durées, places, angles et prises : valeurs d'aspect réglées à l'œil et contre le décor, non validées.
import * as THREE from 'three';
import { PORT, autourDuTube } from './portage-hanche.js';
import { prendrePar } from './personnage.js';

const borne = (k) => Math.max(0, Math.min(1, k)), lisse = (k) => { k = borne(k); return k * k * (3 - 2 * k); };
const mix = (a, b, k) => a + (b - a) * k, V3 = (x, y, z) => new THREE.Vector3(x, y, z);
/** Départ franc, arrivée très douce (bout du tube qui touche son appui sans choc). */
const depose = (x) => { x = borne(x); return x < 0.35 ? x * x / 0.35 : 1 - (1 - x) ** 2 / 0.65; };
/** Vitesse en trapèze arrondi (virage à vitesse presque constante). */
const regulier = (x) => { x = borne(x); const r = 0.25, v = 1 / (1 - r), P = (q) => q * q * q - q * q * q * q / 2; return x < r ? v * r * P(x / r) : x > 1 - r ? 1 - v * r * P((1 - x) / r) : v * (r / 2 + x - r); };
const angle = (a, b, k) => { const d = ((b - a) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI; return a + d * k; };
const H = V3(0, 1, 0), RAD = Math.PI / 180;

// instants (s)
const P = { approche: [0, 0.9], touche: [0.9, 2.4], tourne: [2.55, 3.9], haut: [3.2, 4.4], f1: 4.4, f2: 5.15, va: [5.15, 5.85], leve: [6.65, 9.2], bord: [9.25, 11.3],
  glisse: [11.4, 13.6], lache: 13.6, vers: [13.9, 15.15], prend: [14.95, 15.5], recule: [15.45, 17.1], porte: [16.3, 18.3], fin: 18.6 };
const F = { prend: [-0.7, 0], glisse: [0.05, 1.5], bord: [1.5, 3.7], baisse: [3.7, 5.0], va: [5.05, 5.65], sort: [5.65, 6.35], recule: 6.95, plat: 7.9, pose: [7.9, 9.7], lache: [9.75, 10.4] };
// prises (m du bout de la lance ; m : du milieu du tube) et bassin → axe du tube (m)
const PR = { hanche: { av: [PORT.devant.av, PORT.cote.av] }, tou: [-0.1, 0.32], sol: [1.2, 1.6], bord: [0.33, 0.78], caisse: [0.14, 0.56], videM: [-0.13, 0.31], finM: [-0.08, 0.33] };
const R_HANCHE = 0.225, R_DEVANT = 0.3, D_DEVANT = 0.13, R_SOL = 0.34;
const Z_TABLE = -1.4; // bassin au plus près de la paroi : cuisses contre le bord avant de la table (z −1,51)
const Z_BORD = -1.27; // quand il pose la lance sur le bord de la caisse : un peu en retrait, coudes au flanc
const APPUI = [0.3, 1.122, -1.535]; // main en appui sur le bord avant de la caisse (x : à sa gauche ; y, z)
const Y_TIENT = 0.76; // lance (y) quand il est debout, le tube à la ceinture
// chemin de la lance (tube BQ de la STM-1500) : du plancher levé au bord avant de la caisse, puis en appui jusqu'à sa
// place ; elle monte de 4 cm pour passer au bout du marteau et sur le tube vide qui attend
export const LANCE_BQ = { bord: [[-7.38, 1.06, -0.85], [-7.4, 1.2, -1.25], [-7.15, 1.165, -1.545]], glisse: [[-6.95, 1.225, -1.665], [-6.8, 1.225, -1.77], [-6.58, 1.2, -1.9]] };

/**
 * @param {object} o { longueur, rTube, creux (creux du Y), lance (bout de la lance, tube posé), L et U (tube vide couché à sa
 *   place : lance, direction), hanche (centre du tube porté, devant le coffre), chemin (LANCE_BQ), zHaut (z minimal du bout
 *   haut, devant la paroi) }
 */
export function creerPoseTable({ longueur, rTube, creux, lance, L: LA, U: UA, hanche, chemin = LANCE_BQ, zHaut = -2.41 }) {
  const M = longueur / 2, Y_SOL = 0.227 + rTube, YAW = 40 * RAD, E_AV = 0.06, E_DANS = 0.16;
  const vers = (a, b, out) => out.subVectors(b, a).normalize();
  const surSol = (D) => { const h = Math.sqrt(D * D - (creux.y - Y_SOL) ** 2); return V3(creux.x - h * Math.cos(YAW), Y_SOL, creux.z + h * Math.sin(YAW)); };
  const F1 = surSol(longueur + E_AV), F2 = surSol(longueur - E_DANS), UX = V3(1, 0, 0);
  const U1 = vers(F1, creux, V3()), P1 = Math.asin(U1.y);
  // lance au plancher, tube encore devant lui : le centre à la ceinture, un peu fléchi (pente A_TOU)
  const A_TOU = 31 * RAD, YAW_TOU = 0.4 * YAW, C_TOU = hanche.clone().lerp(F1.clone().addScaledVector(U1, M), 0.25);
  C_TOU.y = Y_SOL + Math.sin(A_TOU) * M; // (la hanche descend d'autant : genoux pliés)
  const C_APP = C_TOU.clone().setY(hanche.y), PLIE_TOU = hanche.y - C_TOU.y;
  const dirDe = (pente, yaw, out) => out.set(Math.cos(pente) * Math.cos(yaw), Math.sin(pente), -Math.cos(pente) * Math.sin(yaw));
  const L_TOU = C_TOU.clone().addScaledVector(dirDe(A_TOU, YAW_TOU, V3()), -M);
  // lance levée, pieds fixes : même direction vue de dessus, le tube glisse dans le Y jusqu'à zHaut
  const YAW_L = 37 * RAD, L_HAUT = V3(0, Y_TIENT, 0);
  { // (D : lance → creux, tel que le bout haut soit à zHaut)
    let lo = 1, hi = longueur; const dy = creux.y - Y_TIENT;
    for (let i = 0; i < 40; i++) { const D = (lo + hi) / 2, h = Math.sqrt(D * D - dy * dy); if (creux.z - (longueur - D) * (h / D) * Math.sin(YAW_L) < zHaut) lo = D; else hi = D; }
    const h = Math.sqrt(hi * hi - dy * dy); L_HAUT.x = creux.x - h * Math.cos(YAW_L); L_HAUT.z = creux.z + h * Math.sin(YAW_L);
  }
  const v = (a) => V3(...a), courbe = (pts) => new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const versBord = courbe([L_HAUT, ...chemin.bord.map(v)]), L_BORD = v(chemin.bord[chemin.bord.length - 1]), surCaisse = courbe([L_BORD, ...chemin.glisse.map(v), lance]);
  const C_PLACE = LA.clone().addScaledVector(UA, M), Y_PASSE = 1.31; // (tube vide soulevé au-dessus du marteau)
  const _c = V3(), _u = V3(), _l = V3();
  /** Tube : s = 0 à la hanche, 0,2 dernier pas fait (tube encore à plat), 0,45 lance au plancher, 1 haut devant l'encoche, 2 enfilé, 2,5 lance levée, 3 au bord de la
   *  caisse, 4 posé ; −1 : couché à sa place d'attente. Lance dans L, direction dans u. */
  const S_APP = 0.2, S_TOU = 0.45;
  function tube(s, L, u) {
    if (s <= 0) {
      const k = borne(s + 1);
      _c.lerpVectors(C_PLACE, hanche, regulier((k - 0.1) / 0.9)); _c.y = mix(C_PLACE.y, hanche.y, k);
      _c.y = Math.max(_c.y, mix(C_PLACE.y, Y_PASSE, Math.min(lisse(k / 0.32), 1 - lisse((k - 0.42) / 0.35))));
      u.copy(UA).lerp(UX, regulier((k - 0.1) / 0.9)).normalize();
      return L.copy(_c).addScaledVector(u, -M);
    }
    if (s < S_TOU) {
      if (s < S_APP) { const k = s / S_APP; _c.lerpVectors(hanche, C_APP, k); dirDe(0, YAW_TOU * k, u); }
      else { const k = (s - S_APP) / (S_TOU - S_APP); _c.lerpVectors(C_APP, C_TOU, k); dirDe(A_TOU * k, YAW_TOU, u); }
      return L.copy(_c).addScaledVector(u, -M);
    }
    if (s < 1) { const k = (s - S_TOU) / (1 - S_TOU); dirDe(mix(A_TOU, P1, k * (2 - k)), mix(YAW_TOU, YAW, k), u); return L.lerpVectors(L_TOU, F1, k); }
    if (s < 2) L.lerpVectors(F1, F2, s - 1);
    else if (s < 2.5) { const k = (s - 2) / 0.5; L.lerpVectors(F2, L_HAUT, k); }
    else if (s < 3) versBord.getPointAt((s - 2.5) / 0.5, L);
    else surCaisse.getPointAt(Math.min(1, s - 3), L);
    vers(L, creux, u); return L;
  }
  const point = (s, d, out) => { tube(s, _l, _u); return out.copy(_l).addScaledVector(_u, d); };
  /** Du tube vers lui (horizontal, perpendiculaire au tube) à l'avancement s. */
  const normale = (s, out) => { tube(s, _l, _u); return out.set(-_u.z, 0, _u.x).normalize(); };
  const cadre = (s, d, r, out) => { const n = normale(s, V3()); point(s, d, out).addScaledVector(n, r).setY(0); return out; };
  const capFace = (s) => { const n = normale(s, V3()); return Math.atan2(-n.x, -n.z); };
  const Q_SOL = cadre(2, 1.3, R_SOL, V3()), CAP_SOL = capFace(2);
  const Q_BORD = V3(point(3, 0.6, V3()).x, 0, Z_BORD), CAP_BORD = angle(Math.PI, capFace(3), 0.7);
  const Q_FIN = V3(point(4, 0.335, V3()).x, 0, Z_TABLE), CAP_FIN = Math.PI;
  const CAP_PLACE = capFace(-1), Q_PLACE = V3(C_PLACE.x, 0, C_PLACE.z + 0.3);
  const seg = (u, [a, b], f = lisse) => f((u - a) / (b - a));

  const entre = (u, a, b, c, d) => Math.min(lisse((u - a) / (b - a)), 1 - lisse((u - c) / (d - c)));
  // ---- avancement du tube
  function sPlein(u) {
    if (u < P.touche[0]) return S_APP * seg(u, P.approche);
    if (u < P.touche[1]) return mix(S_APP, S_TOU, seg(u, P.touche, depose));
    if (u < P.f1) return mix(S_TOU, 1, seg(u, P.haut));
    if (u < P.f2) return 1 + lisse((u - P.f1) / (P.f2 - P.f1));
    if (u < P.leve[1]) return 2 + 0.5 * seg(u, P.leve);
    if (u < P.bord[1]) return 2.5 + 0.5 * seg(u, P.bord);
    return 3 + seg(u, P.glisse);
  }
  const sVide = (u) => -1 + seg(u, P.recule, borne);
  function sFin(u) {
    if (u < F.glisse[1]) return 4 - seg(u, F.glisse);
    if (u < F.bord[1]) return 3 - 0.5 * seg(u, F.bord);
    if (u < F.baisse[1]) return 2.5 - 0.5 * seg(u, F.baisse, depose);
    if (u < F.sort[1]) return 2 - seg(u, F.sort);
    if (u < F.recule) return mix(1, S_TOU, lisse((u - F.sort[1]) / (F.recule - F.sort[1])));
    if (u < F.pose[0]) return S_TOU * (1 - lisse((u - F.recule) / (F.plat - F.recule)));
    return -seg(u, F.pose, borne);
  }

  // ---- place de l'aide-foreur
  const _q = V3(), _q2 = V3();
  /** Il suit la lance entre le plancher (k = 0, Q_SOL) et le bord de la caisse (k = 1, Q_BORD), toujours devant ses mains. */
  function suitLance(s, k, p) {
    const d = (a) => mix(1.3, 0.6, a);
    cadre(s, d(k), mix(R_SOL, 0.3, k), p);
    p.addScaledVector(_q.subVectors(Q_SOL, cadre(2.5, d(0), R_SOL, _q2)).setY(0), 1 - lisse(k / 0.6)).addScaledVector(_q.subVectors(Q_BORD, cadre(3, d(1), 0.3, _q2)).setY(0), k);
    p.z = Math.max(p.z, Z_TABLE);
  }
  function placePlein(u, qa, out) {
    const p = out.p;
    if (u < P.va[0]) { // le tube par le milieu : à sa hanche, puis devant lui ; il l'enfile dans le Y sans bouger les pieds
      const s = sPlein(u), kt = seg(u, P.tourne, regulier), ka = seg(u, P.approche);
      cadre(Math.min(s, 1), mix(M, M + D_DEVANT, kt), mix(R_HANCHE, R_DEVANT, kt), p);
      if (ka < 1) p.addScaledVector(_q.subVectors(qa, cadre(0, M, R_HANCHE, _q2)).setY(0), 1 - ka);
      tube(Math.min(s, S_TOU), _l, _u); // (face à la lance, le tube à sa droite, puis face au tube)
      out.cap = angle(Math.atan2(-_u.x, -_u.z), CAP_SOL, kt);
    } else if (u < P.bord[0]) { p.lerpVectors(cadre(1, M + D_DEVANT, R_DEVANT, _q), Q_SOL, seg(u, P.va)); out.cap = CAP_SOL; }
    else if (u < P.glisse[0]) { const k = seg(u, P.bord); suitLance(sPlein(u), k, p); out.cap = angle(CAP_SOL, CAP_BORD, k); }
    else if (u < P.vers[0]) { const k = seg(u, P.glisse); p.lerpVectors(Q_BORD, Q_FIN, k); out.cap = angle(CAP_BORD, CAP_FIN, k); }
    else if (u < P.recule[0]) { const k = seg(u, P.vers); p.lerpVectors(Q_FIN, Q_PLACE, k); out.cap = angle(CAP_FIN, CAP_PLACE, k); }
    else { // tube vide devant lui, à la ceinture : il recule d'un pas, puis se tourne vers la porte, le tube à sa gauche
      const s = sVide(u), k = seg(u, P.porte, regulier);
      cadre(s, M, mix(0.3, R_HANCHE, k) + 0.1 * entre(u, P.recule[0], P.recule[0] + 0.5, P.recule[1] - 0.5, P.recule[1] + 0.2), p).addScaledVector(_q.subVectors(qa, cadre(0, M, R_HANCHE, _q2)).setY(0), lisse((u - P.recule[0]) / 1.5));
      p.addScaledVector(_q.subVectors(Q_PLACE, cadre(-1, M, 0.3, _q2)).setY(0), 1 - lisse((u - P.recule[0]) / 0.6));
      out.cap = angle(CAP_PLACE, Math.PI / 2, k);
    }
    return out;
  }
  function placeFin(u, out) {
    const p = out.p;
    if (u < F.glisse[1]) { const k = seg(u, F.glisse); p.lerpVectors(Q_FIN, Q_BORD, k); out.cap = angle(CAP_FIN, CAP_BORD, k); }
    else if (u < F.bord[1]) { const k = 1 - seg(u, F.bord); suitLance(sFin(u), k, p); out.cap = angle(CAP_SOL, CAP_BORD, k); }
    else if (u < F.baisse[1]) { p.copy(Q_SOL); out.cap = CAP_SOL; }
    else if (u < F.sort[0]) { p.lerpVectors(Q_SOL, cadre(1, M + D_DEVANT, R_DEVANT, _q), seg(u, F.va)); out.cap = CAP_SOL; }
    else {
      const s = sFin(u); cadre(Math.min(s, 1), M + D_DEVANT * lisse(s / S_TOU), R_DEVANT + 0.14 * entre(-s, 0.15, 0.45, 0.8, 1.05), p); // (tube plus haut au-dessus du marteau : un peu plus loin de lui, coudes ouverts)
      if (s < 0) p.lerp(_q.copy(Q_PLACE), lisse((-0.7 - s) / 0.3));
      out.cap = s > 0 ? angle(CAP_SOL, Math.PI, lisse((u - F.sort[1]) / (F.plat - F.sort[1]))) : angle(Math.PI, CAP_PLACE, -s);
    }
    return out;
  }
  // pas faits (avec les tours sur place, 0,7 m par radian) : table cumulée, ramenée à un total donné
  const N = 700, tables = {};
  function pas(nom, u, total) {
    const T1 = nom === 'fin' ? F.lache[1] : P.fin, pl = { p: V3(), cap: 0 };
    let T = tables[nom];
    if (!T) {
      T = tables[nom] = new Float64Array(N + 1); let x, z, c;
      for (let i = 0; i <= N; i++) {
        if (nom === 'fin') placeFin(T1 * i / N, pl); else placePlein(T1 * i / N, tables.qa, pl);
        if (i) T[i] = T[i - 1] + Math.hypot(pl.p.x - x, pl.p.z - z) + 0.7 * Math.abs(angle(c, pl.cap, 1) - c);
        x = pl.p.x; z = pl.p.z; c = pl.cap;
      }
    }
    const f = borne(u / T1) * N, i = Math.min(N - 1, Math.floor(f));
    return mix(T[i], T[i + 1], f - i) * (total ? total / T[N] : 1);
  }

  // ---- mains, tronc, genoux, regard
  // prise : t = 1 main dessous (paume vers le haut), 0 par-dessus ; r : main par-dessus tournée autour du tube vers l'autre
  // côté (rad ; π − PORT.cote.tourne : main du portage) ; b : doigts inclinés vers le bout haut (rad)
  const R_COTE = Math.PI - PORT.cote.tourne;
  const mains = [0, 1].map(() => ({ prise: { point: V3(), axe: V3(1, 0, 0), doigts: V3(1, 0, 0), biais: 0, part: 1 }, poignet: V3(), poids: 1, serre: 1 }));
  const out = { mains, regard: V3(), plie: 0, penche: 0, tourneMax: 0.12, hanche: 0, incline: 0 };
  const _w0 = V3(), _w1 = V3(), _d = V3(), _pa = V3(), _n = V3(), _r = V3(), _P0 = { point: V3(), axe: V3() };
  // (tube bas : le bras pend, la main descend et les doigts passent sous le tube, poignet droit ; tube haut : main à plat)
  const pend = (y, max) => max * (1 - Math.abs(out.hanche)) * lisse((1.44 - out.plie - y) / 0.4);
  function main(i, s, d, t, r, b, poids = 1, serre = 1, recul = 0.075) {
    const m = mains[i], pr = m.prise;
    tube(s, _l, _u); pr.point.copy(_l).addScaledVector(_u, d); pr.axe.copy(_u);
    _n.set(_u.z, 0, -_u.x).normalize(); // de lui vers le tube
    const sur = (o, q, a) => prendrePar(o, _d.copy(_n).multiplyScalar(Math.cos(a)).addScaledVector(H, -Math.sin(a)), _pa.copy(H).multiplyScalar(-Math.cos(a)).addScaledVector(_n, -Math.sin(a)), b, q, recul);
    const av = pend(pr.point.y, 1.15), as = Math.max(r, pend(pr.point.y, 1.1));
    const sous = (o, q) => prendrePar(o, _d.copy(_n).multiplyScalar(Math.cos(av)).addScaledVector(H, 0.1 - Math.sin(av)), _pa.copy(H).multiplyScalar(Math.cos(av)).addScaledVector(_n, Math.sin(av)), b, q, recul);
    // d'une prise à l'autre : la main s'ouvre et fait le tour du tube par le dessus et de son côté à lui
    if (t <= 0 || t >= 1) { if (t >= 1) sous(pr, m.poignet); else sur(pr, m.poignet, as); pr.part = 1; }
    else {
      _P0.point.copy(pr.point); _P0.axe.copy(pr.axe);
      sur(_P0, _w0, as); sous(_P0, _w1);
      if (t < 0.5) sur(pr, _w1.clone(), as); else sous(pr, _w1.clone());
      m.poignet.copy(autourDuTube(_w0, pr.point, _w1, pr.point, pr.axe, _n, lisse(t)));
      m.poignet.sub(pr.point).multiplyScalar(1 + 0.45 * Math.sin(Math.PI * t)).add(pr.point);
      pr.part = Math.abs(2 * t - 1) ** 0.7; serre *= 1 - 0.8 * Math.sin(Math.PI * t);
      poids *= 1 - (r > 1 ? 0.7 : 0.5) * Math.sin(Math.PI * t); // (main qui se retourne : dans le prolongement de l'avant-bras en passant)
    }
    m.poids = poids; m.serre = serre; return m;
  }
  /** Main gauche qui quitte la lance (k = 0) pour s'appuyer sur le bord avant de la caisse (k = 1), devant x. */
  const _pa2 = { point: V3(), axe: V3(), doigts: V3() }, _wa = V3(), AV = V3(0, 0, -1), BAS = V3(0, -1, 0);
  function enAppui(k, x) {
    if (k <= 0) return;
    const m = mains[0], pr = m.prise;
    _pa2.point.set(x - APPUI[0], APPUI[1], APPUI[2]); _pa2.axe.copy(UX);
    prendrePar(_pa2, AV, BAS, 0.2, _wa);
    m.poignet.lerp(_wa, k); m.poignet.y += 0.07 * Math.sin(Math.PI * k);
    pr.point.lerp(_pa2.point, k); pr.axe.lerp(_pa2.axe, k).normalize();
    if (k > 0.5) { pr.doigts.copy(_pa2.doigts); pr.biais = _pa2.biais; }
    pr.part = Math.abs(2 * k - 1) ** 0.7; m.poids *= 1 - 0.7 * Math.sin(Math.PI * k); m.serre *= 1 - 0.7 * Math.sin(Math.PI * Math.min(k, 0.5)) ;
  }
  const REPREND = [P.tourne[0] + 0.35, P.tourne[0] + 1.15];
  const vise = (u, a, b, cible) => out.regard.lerp(cible, lisse((u - a) / (b - a)));
  const hPlein = (u) => 1 - seg(u, P.tourne);
  /** Part de la tenue du portage : 1 → 0 (tube plein, à l'arrivée), 0 → −1 (tube vide, au départ). */
  const partHanche = (u) => (u < P.lache ? hPlein(u) : -seg(u, P.porte));
  /** Tube plein, puis tube vide (u : s depuis l'arrivée devant le coffre). porte : là où il regarde en partant. */
  function plein(u, porte) {
    const s = sPlein(Math.min(u, P.lache));
    const kH = hPlein(u), kV = seg(u, P.porte, lisse); // part du portage : tube plein à droite, tube vide à gauche
    out.hanche = partHanche(u);
    if (u < P.lache + 0.45) {
      const k1 = [seg(u, [P.va[0] + 0.2, P.leve[0] - 0.3]), seg(u, [P.va[0] - 0.1, P.va[1] + 0.1])], kb = [seg(u, [P.bord[0], P.bord[1] - 0.1]), seg(u, [P.bord[0] + 0.1, P.bord[1]])], kf = seg(u, P.glisse);
      const ouvre = lisse((u - P.lache) / 0.25), w = 1 - lisse((u - P.lache - 0.15) / 0.3), glisse = (a, b) => 1 - 0.45 * entre(u, a, a + 0.2, b - 0.2, b);
      for (let i = 0; i < 2; i++) {
        const d = mix(mix(mix(M + (i ? mix(mix(-PR.hanche.av[1], 0.1, seg(u, REPREND)), PR.tou[1], seg(u, P.tourne)) : mix(mix(-PR.hanche.av[0], -0.2, seg(u, [P.approche[0] + 0.4, P.touche[1] - 0.2])), PR.tou[0], seg(u, P.tourne))), PR.sol[i], k1[i]), PR.bord[i], kb[i]), PR.caisse[i], kf);
        // la droite repasse le tube et le prend par-dessous dès que la lance est au plancher (tube sur la hanche), et y
        // reste ; la gauche passe dessous quand le tube est enfilé dans le Y (deux appuis), et repasse dessus, doigts hors
        // de l'appui, la lance posée sur le bord de la caisse
        const t = i ? seg(u, REPREND) : Math.min(lisse((u - P.va[0] - 0.3) / 0.6), 1 - lisse((u - P.bord[1] + 0.1) / 0.45));
        const b = i ? mix(-PORT.cote.biais, 0.15, seg(u, REPREND)) : mix(mix(-PORT.devant.biais, -0.3, seg(u, [P.approche[0] + 0.4, P.touche[1] - 0.2])), -0.1, seg(u, P.tourne));
        main(i, s, d, t, i ? R_COTE : 0.15 * seg(u, P.tourne), b, w, Math.min(glisse(P.va[0], P.va[0] + 0.8), glisse(P.bord[0], P.bord[1]), 1 - ouvre), 0.075 + 0.04 * ouvre);
      }
      enAppui(seg(u, [P.glisse[0] + 0.9, P.glisse[0] + 1.5]), Q_FIN.x);
    } else { // les mains quittent la lance et vont au tube vide
      const w = lisse((u - P.prend[0]) / (P.prend[1] - P.prend[0]));
      for (let i = 0; i < 2; i++) {
        const sv = sVide(u), d = M + mix(PR.videM[i], i ? PORT.devant.av : PORT.cote.av, kV);
        main(i, sv, d, 0, mix(mix(0.35, 0, lisse((u - P.recule[0]) / 0.5)), i ? 0 : R_COTE, kV), i ? mix(0, PORT.devant.biais, kV) : mix(0, PORT.cote.biais, kV), w, w, 0.075 + 0.05 * (1 - w));
        mains[i].poignet.y += 0.06 * (1 - w); mains[i].prise.point.y += 0.06 * (1 - w);
      }
    }
    // tronc droit : ce sont les genoux qui plient
    const sol = entre(u, P.va[0], P.va[1] + 0.35, P.leve[0] + 0.1, P.leve[1] - 0.2), tou = entre(u, P.touche[0], P.touche[1], P.haut[0], P.f1);
    const pousse = entre(u, P.bord[1] - 0.2, P.glisse[1] - 0.4, P.lache + 0.1, P.lache + 0.8), leve = entre(u, P.prend[0] - 0.15, P.recule[0], P.recule[0] + 0.1, P.recule[0] + 0.95);
    const va = entre(u, P.va[0] + 0.1, P.va[0] + 0.55, P.va[0] + 0.7, P.leve[0] - 0.1); // (il s'avance vers le tube, une main dessus)
    const enf = entre(u, P.tourne[0] + 0.5, P.f1, P.f2, P.va[1]); // (le haut enfilé dans le Y : un peu fléchi, près du tube)
    out.plie = 0.02 + Math.max(PLIE_TOU * tou, 0.05 * enf) + 0.02 * va + 0.2 * sol + 0.03 * pousse + 0.07 * leve;
    out.penche = 0.05 + 0.04 * tou + 0.05 * enf + 0.16 * va + 0.24 * sol + 0.24 * pousse + 0.2 * leve;
    out.tourneMax = mix(0.1, 0, Math.max(kH, kV)); out.incline = u < P.lache ? kH : -0.5 * kV;
    // regard : la lance jusqu'au plancher, le Y, la lance, le bord de la caisse, sa place ; le tube vide ; la porte
    out.regard.copy(creux); vise(u, -0.3, 0.6, point(s, 0.15, _r)); vise(u, P.tourne[0], P.tourne[0] + 0.7, creux);
    vise(u, P.f2 - 0.1, P.f2 + 0.4, point(s, 0.5, _r)); vise(u, P.bord[0], P.bord[0] + 0.5, _r.copy(L_BORD).lerp(lance, 0.5 * seg(u, P.glisse)));
    vise(u, P.lache + 0.2, P.lache + 0.9, point(sVide(u), M - 0.1, _r)); if (porte) vise(u, P.porte[0] - 0.2, P.porte[0] + 0.8, porte);
    return out;
  }
  /** Fin du vidage (u : s depuis V.retour0) : tube vide, mains par-dessus. */
  function fin(u) {
    const s = sFin(borne(u / F.lache[1]) * F.lache[1]); out.hanche = 0;
    const w = Math.min(seg(u, F.prend), 1 - seg(u, F.lache)), kf = seg(u, F.glisse), kb = [seg(u, [F.bord[0] + 0.15, F.bord[1]]), seg(u, [F.bord[0], F.bord[1] - 0.15])], k1 = seg(u, F.va);
    for (let i = 0; i < 2; i++) {
      const d = mix(mix(mix(PR.caisse[i], PR.bord[i], kf), PR.sol[i], kb[i]), M + PR.finM[i], k1);
      const g = 1 - 0.45 * Math.max(entre(u, F.bord[0], F.bord[0] + 0.2, F.bord[1] - 0.2, F.bord[1]), entre(u, F.va[0], F.va[0] + 0.15, F.va[1] - 0.15, F.va[1]));
      // la droite reste dessous d'un bout à l'autre : elle porte le tube et le pose, puis s'ouvre vers le bas (à droite de la
      // table, jamais entre le tube et la caisse) ; la gauche par-dessus
      main(i, s, d, i, 0.15, 0, w, g * w, 0.075 + 0.045 * (1 - w));
      const leve = (i ? -0.08 : 0.08) * (1 - w) * (u > F.lache[0] ? 1 : 0.5); mains[i].poignet.y += leve; mains[i].prise.point.y += leve;
    }
    enAppui(1 - seg(u, [0.35, 0.95]), Q_FIN.x); // (il tire d'abord d'une main, l'autre en appui)
    const wP = Math.min(lisse((u + 0.7) / 0.7), 1 - lisse((u - F.lache[0]) / 0.6));
    const sol = entre(u, F.baisse[0] + 0.1, F.baisse[1] - 0.1, F.baisse[1], F.va[1] + 0.1), tou = entre(u, F.sort[1], F.recule, F.recule + 0.1, F.plat);
    const pousse = 1 - lisse((u - 0.3) / 1.2), pose = lisse((u - F.pose[0] - 0.7) / 0.9);
    out.plie = wP * (0.02 + 0.2 * sol + 0.07 * tou + 0.07 * pose); const va = entre(u, F.va[0] - 0.1, F.va[0] + 0.15, F.va[0] + 0.3, F.va[1] + 0.3); // (une main dessus : il reste près du tube)
    out.penche = wP * (0.05 + 0.2 * sol + 0.16 * va + 0.05 * tou + 0.24 * pousse + 0.2 * pose);
    out.tourneMax = 0.1; out.hanche = 0; out.incline = 0;
    out.regard.copy(lance); vise(u, 0.2, 1, L_BORD); vise(u, F.bord[0], F.bord[0] + 0.5, point(s, 0.1, _r)); vise(u, F.va[0] + 0.1, F.sort[0] + 0.1, creux);
    vise(u, F.recule, F.recule + 0.6, _r.copy(C_PLACE));
    return out;
  }
  // pieds écartés de côté pendant les efforts, debout (part ajoutée à l'écart de l'arrêt) ; pied qui part le premier (0 :
  // gauche) du côté où il va, pour ne pas croiser les pieds
  const DEPARTS = { plein: [[P.tourne[0], 1], [P.va[0], 0], [P.bord[0], 0], [P.glisse[0] + 0.12, 1], [P.vers[0], 1]], fin: [[0.25, 0], [F.bord[0], 1], [F.va[0], 1]] };
  const premier = (nom, u) => { for (const [t, i] of DEPARTS[nom]) if (u >= t - 0.12 && u < t) return i; return -1; };
  const ecart = (nom, u) => (nom === 'fin' ? 0.7 * Math.max(entre(u, 0, 0.35, F.bord[0] + 0.1, F.bord[0] + 0.3), entre(u, F.bord[0], F.bord[0] + 0.5, F.va[0], F.va[0] + 0.3))
    : 0.7 * Math.max(0.6 * entre(u, P.touche[0] - 0.2, P.touche[0] + 0.2, P.touche[1], P.tourne[0] + 0.2), entre(u, P.tourne[0] + 0.1, P.tourne[0] + 0.7, P.leve[1], P.leve[1] + 0.3), entre(u, P.glisse[0] - 0.4, P.glisse[0], P.lache, P.lache + 0.4), entre(u, P.vers[0], P.vers[0] + 0.4, P.prend[1], P.recule[0] + 0.4)));
  /** Posture à la table (étape 5) portée dans pose (personnage.js) : elle remplace celle du portage et la rejoint aux deux
   *  bouts ; tor : torsion et cotes de la tenue du portage (rad). */
  function tenue(pose, tor, cote) {
    pose.plie = out.plie; pose.penchePlus = out.penche; pose.pencheMax = 0;
    pose.tourneMax = out.tourneMax + tor * Math.abs(out.hanche); pose.inclineLat = cote * out.incline; pose.tournePlus = 0;
  }
  const pose = (s, c, q) => { tube(s, _l, _u); c.copy(_l).addScaledVector(_u, M); q.setFromUnitVectors(UX, _u); return c; };
  return { P, F, tube, pose, sPlein, sVide, sFin, placePlein, placeFin, pas, depart: (q) => { tables.qa = q; }, plein, fin, tenue, partHanche, premier, ecart, Q_FIN, CAP_FIN, Q_PLACE, CAP_PLACE, C_PLACE };
}
