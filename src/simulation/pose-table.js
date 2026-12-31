// Pose du tube à la table à carottes, par bascule (7e vague, ergonomie), commune à la STM-1500, à la DR1500-U et à la fin
// du vidage (vidage-carotte.js). Le creux du Y est à 1,81 m du plancher : un bout du tube reste donc toujours appuyé.
// Tube plein (plein, u : temps depuis l'arrivée devant le coffre), un bout toujours appuyé :
//   approche : un dernier pas, tube à la hanche ; il cherche le point d'équilibre (le tube bascule un peu d'un côté, puis de
//   l'autre) ; touche : pieds fixes, écartés, genoux qui plient, tronc à l'opposé, la lance descend au plancher, le tube
//   pivote sur sa hanche (il ne le tient jamais à bout de bras) ; tourne : lance au plancher, il se tourne à petits pas, la main
//   droite repasse le tube et le reprend par-dessous ; → f1 : il se relève avec les jambes, le haut vient devant l'encoche
//   du Y ; → f2 : il l'enfile (le tube repose sur deux appuis) et regarde le creux avant de bouger les mains ;
//   va, baisse : un pas vers la lance, il s'accroupit (ACCROUPI), mains dessous, écartées de 47 cm ; charge : il prend le
//   poids (les hanches montent un peu, le tube pas encore) ; leve : il pousse avec les jambes, un peu avant les bras (le tube
//   glisse dans le Y) ; cale : lance à la ceinture, un pas de côté vers elle, les mains glissent l'une après l'autre, les genoux
//   replient ; monte : pieds fixes, les jambes la montent à la hauteur de la caisse ; pivote : il tourne avec elle à petits pas et
//   la pose sur le bord avant de la caisse (bord : monte et pivote) ; glisse : devant la table, il la pousse des jambes, un peu
//   au-dessus de sa place ; depose : les genoux plient, il la pose, puis les jambes se redressent (la charge est passée à la
//   bracket) ; verifie : les deux mains encore dessous, il regarde le creux du Y et appuie sur le tube, qui ne bouge pas ;
//   lache : la gauche s'ouvre, puis la droite ; il se redresse et elles descendent. Il va au tube vide, le prend
//   par-dessus, le soulève avec les jambes, regarde derrière lui, recule de deux petits pas et se tourne vers la porte pendant
//   le second ; il repart aussitôt.
// Fin du vidage (fin, u : temps depuis V.retour0) : le même chemin à rebours, tube vide, tiré seulement quand les deux mains le
// tiennent ; sorti du Y (couche), il pivote la lance au plancher, se remet à plat devant lui et va sur la caisse d'un trait, sans
// passer par la hanche ni faire demi-tour. Bouts du tube : 1 m/s au plus partout (chemins à vitesse réglée : regler).
// Durées, places, angles et prises : valeurs d'aspect réglées à l'œil et contre le décor, non validées.
import * as THREE from 'three';
import { PORT, autourDuTube, DOS, TORSION, contrepoids, PLIE_PORTE, BAS_PLEIN, ECART_PLEIN } from './portage-hanche.js';
import { prendrePar } from './personnage.js';

const borne = (k) => Math.max(0, Math.min(1, k)), lisse = (k) => { k = borne(k); return k * k * (3 - 2 * k); };
const mix = (a, b, k) => a + (b - a) * k, V3 = (x, y, z) => new THREE.Vector3(x, y, z);
/** Départ franc, arrivée très douce (bout du tube qui touche son appui sans choc). */
const depose = (x) => { x = borne(x); return x < 0.35 ? x * x / 0.35 : 1 - (1 - x) ** 2 / 0.65; };
/** Levée d'une charge : la vitesse culmine au tiers. Sur 8 levées captées sur 10 (69_70 à 69_75 et 115_06 à 115_09, université
 *  Carnegie Mellon), la pointe est entre 22 et 51 % de la levée et le bassin part avec les mains, à 0,05 s près. */
const cloche = (x) => { x = borne(x); return x * x * (6 - 8 * x + 3 * x * x); };
/** Vitesse en trapèze arrondi : elle monte pendant la part a, reste constante, puis redescend pendant la part b. */
const trapeze = (x, a, b) => { x = borne(x); const v = 1 / (1 - (a + b) / 2), P = (q) => q * q * q - q * q * q * q / 2; return x < a ? v * a * P(x / a) : x > 1 - b ? 1 - v * b * P((1 - x) / b) : v * (x - a / 2); };
/** (virage à vitesse presque constante) */
const regulier = (x) => trapeze(x, 0.25, 0.25);
const angle = (a, b, k) => { const d = ((b - a) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI; return a + d * k; };
const H = V3(0, 1, 0), RAD = Math.PI / 180;

// instants (s) ; P : aussi les instants du cycle (RC : stm-1500.js, recup-dr.js)
// (touche, haut, recule, couche : durées telles qu'aucun bout du tube ne dépasse 1 m/s)
// (capte4 : + 3,2 s en tout, de touche à lache : la lance descend et le tube pivote plus lentement ; la montée sur la caisse se fait
// en trois temps, cale, monte, pivote ; il garde une main sur le tube posé avant de le lâcher)
const LACHE = 20.3; // (instant où ses mains s'ouvrent : la suite en part)
const P = { approche: [0, 1.3], touche: [1.3, 4.1], tourne: [4.2, 6.1], haut: [4.5, 6.7], f1: 6.7, f2: 7.45, va: [7.5, 8.3], baisse: [7.75, 9.3], charge: [9.35, 9.7], leve: [9.6, 11.6],
  cale: [11.6, 12.35], monte: [12.3, 13.6], pivote: [13.35, 16.15], bord: [12.3, 16.15], glisse: [16.35, 18.55], depose: [18.65, 19.1], verifie: [18.7, LACHE + 0.1], lache: LACHE, vers: [LACHE + 0.3, LACHE + 1.4], prend: [LACHE + 1.2, LACHE + 1.8],
  recule: [LACHE + 1.75, LACHE + 4.5], pas: [LACHE + 2, LACHE + 4.3], porte: [LACHE + 2.9, LACHE + 4.5], fin: LACHE + 4.5 };
export const TEMPS_TABLE = P;
// (gauche : la main gauche va au tube, un peu après la droite ; couche : du creux du Y à sa place d'attente, d'un trait)
const F = { prend: [-0.7, 0], gauche: [-0.3, 0.45], glisse: [0.45, 2.15], bord: [2.15, 4.45], baisse: [4.45, 5.8], va: [5.85, 6.65], couche: [6.65, 11.65], lache: [11.7, 12.35] };
export const TEMPS_FIN = F;
// prises (m du bout de la lance ; m : du milieu du tube) et bassin → axe du tube (m)
const PR = { hanche: { av: [PORT.devant.av, PORT.cote.av] }, tou: [-0.13, 0.33], sol: [1.13, 1.6], monte: [0.82, 1.3], solF: [1.22, 1.74], bord: [0.5, 0.98], caisse: [0.24, 0.7], bordF: [0.52, 1.06], caisseF: [0.26, 0.76], videM: [-0.2, 0.33], finM: [-0.2, 0.34] };
const AV_TOU = -0.3, AV_TOU_D = 0.15, TOURNE_TOU = 0.3, TORSION_TOU = 0.2, TOURNE_FIN = 0.3; // (voir tourneTou)
const ACCROUPI = 0.235, APPUI_B = 0.17, POUSSE = 0.09, DEPOSE = 0.055; // (m de bassin plus bas : voir plein)
const R_HANCHE = 0.225 + ECART_PLEIN, R_TOU = 0.275, R_DEVANT = 0.3, D_DEVANT = 0.13, R_SOL = 0.34;
const Z_TABLE = -1.4; // bassin au plus près de la paroi : cuisses contre le bord avant de la table (z −1,51)
const Z_POSE = -1.31; // quand il pousse et pose le tube plein. Le tube vide qui attend passe devant son ventre : 25 cm au moins entre son axe et celui du tronc (20 cm avant), le tronc restant penché jusqu'à ce que les mains s'ouvrent (pousse) ; valeur non validée
const Z_BORD = -1.27; // quand il pose la lance sur le bord de la caisse : un peu en retrait, coudes au flanc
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
  // lance au plancher, tube encore devant lui : le centre à la ceinture, un peu fléchi (pente pTou, direction yTou). Tube plein : il
  // arrive BAS_PLEIN m plus bas (portage-hanche.js) ; la lance descend moins en biais, pour que son autre bout passe devant le
  // coffre, et d'autant plus de genoux
  const dirDe = (pente, yaw, out) => out.set(Math.cos(pente) * Math.cos(yaw), Math.sin(pente), -Math.cos(pente) * Math.sin(yaw));
  const aTou = (h, pTou, yTou) => {
    const C_TOU = h.clone().lerp(F1.clone().addScaledVector(U1, M), 0.25); C_TOU.y = Y_SOL + Math.sin(pTou) * M; // (la hanche descend d'autant : genoux pliés)
    return { h, pTou, yTou, C_TOU, C_APP: C_TOU.clone().setY(h.y), plie: h.y - C_TOU.y, L_TOU: C_TOU.clone().addScaledVector(dirDe(pTou, yTou, V3()), -M) };
  };
  const PLEIN = aTou(hanche.clone().add(V3(0, -BAS_PLEIN, -ECART_PLEIN)), 24 * RAD, 0.27 * YAW), VIDE = aTou(hanche, 27.5 * RAD, 0.4 * YAW), PLIE_TOU = PLEIN.plie;
  // lance levée, pieds fixes : même direction vue de dessus, le tube glisse dans le Y jusqu'à zHaut
  const YAW_L = 37 * RAD;
  const lanceLevee = (y) => { // (D : lance → creux, tel que le bout haut soit à zHaut)
    let lo = 1, hi = longueur; const dy = creux.y - y;
    for (let i = 0; i < 40; i++) { const D = (lo + hi) / 2, h = Math.sqrt(D * D - dy * dy); if (creux.z - (longueur - D) * (h / D) * Math.sin(YAW_L) < zHaut) lo = D; else hi = D; }
    const h = Math.sqrt(hi * hi - dy * dy); return V3(creux.x - h * Math.cos(YAW_L), y, creux.z + h * Math.sin(YAW_L));
  };
  // (tube plein : la lance monte d'abord presque droit, des jambes, à la hauteur de la caisse, L_MONTE ; puis elle pivote vers le bord)
  const L_HAUT = lanceLevee(Y_TIENT), L_MONTE = lanceLevee(chemin.bord[0][1] - 0.02);
  const v = (a) => V3(...a), courbe = (pts) => new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const versBord = courbe([L_HAUT, ...chemin.bord.map(v)]), L_BORD = v(chemin.bord[chemin.bord.length - 1]), SUR = lance.clone().setY(lance.y + 0.045), surCaisse = courbe([L_BORD, ...chemin.glisse.map(v), SUR, lance]);
  const monteBord = courbe([L_HAUT, L_MONTE, ...chemin.bord.map(v)]), K_MONTE = (() => { let lo = 0, hi = 1; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (monteBord.getPointAt(m).y < L_MONTE.y && m < 0.6) lo = m; else hi = m; } return hi; })(); // (part de la longueur faite en montant)
  const S_DEPOSE = 4 - 0.045 / surCaisse.getLength(); // (lance au-dessus de sa place : les 4,5 derniers cm, il la dépose)
  const C_PLACE = LA.clone().addScaledVector(UA, M), Y_PASSE = 1.31; // (tube vide soulevé au-dessus du marteau)
  const _c = V3(), _u = V3(), _l = V3();
  /** Tube vide de sa place (k = 0) à la hanche (k = 1) : levé d'abord, puis tiré vers lui. */
  function prendre(k, L, u) {
    const h = lisse((k - 0.16) / 0.84);
    _c.lerpVectors(C_PLACE, hanche, h); _c.y = mix(C_PLACE.y, hanche.y, k);
    _c.y = Math.max(_c.y, mix(C_PLACE.y, Y_PASSE, Math.min(lisse(k / 0.32), 1 - lisse((k - 0.42) / 0.35))));
    u.copy(UA).lerp(UX, h).normalize();
    L.copy(_c).addScaledVector(u, -M); return k - 1;
  }
  /** Tube vide du creux du Y (k = 0) à sa place (k = 1) : sorti de l'encoche, tourné la lance au plancher, remis à plat devant lui,
   *  puis couché sur la caisse, sans repasser par la hanche. Renvoie l'avancement comme dans tube (de 2 à −1). */
  function coucher(k, L, u) {
    const q = 4 * k;
    if (q < 3) { const s = q < 1 ? 2 - q : q < 2 ? mix(1, S_TOU, q - 1) : mix(S_TOU, S_APP, q - 2); tube(s, L, u, VIDE); return s; }
    const j = q - 3, h = lisse(j / 0.86);
    _c.lerpVectors(VIDE.C_APP, C_PLACE, h); _c.y = Math.max(mix(VIDE.C_APP.y, C_PLACE.y, j), mix(C_PLACE.y, Y_PASSE, Math.min(lisse(0.62 + j / 0.7), 1 - lisse((j - 0.62) / 0.38))));
    dirDe(0, VIDE.yTou, u).lerp(UA, h).normalize(); L.copy(_c).addScaledVector(u, -M); return mix(S_APP, -1, j);
  }
  /** Chemin refait pour que le bout du tube le plus rapide avance régulièrement avec k (0 → 1), coins arrondis sur w m : moyenne
   *  du chemin sur ± w (rien aux deux bouts). Renvoie la fonction (k, L, u) → avancement, et sa longueur (m, bout le plus rapide). */
  function regler(brut, w, n = 240) {
    const lig = [], a = [0], l = V3(), d = V3();
    for (let i = 0; i <= n; i++) {
      const s = brut(i / n, l, d); lig.push([l.x, l.y, l.z, l.x + longueur * d.x, l.y + longueur * d.y, l.z + longueur * d.z, s]);
      if (i) { const p = lig[i - 1], c = lig[i], e = (j) => Math.hypot(c[j] - p[j], c[j + 1] - p[j + 1], c[j + 2] - p[j + 2]); a.push(a[i - 1] + Math.max(e(0), e(3))); }
    }
    const A = a[n], lire = (x, out) => { let i = 0, j = n; while (j - i > 1) { const m = (i + j) >> 1; if (a[m] <= x) i = m; else j = m; } const k = borne((x - a[i]) / Math.max(1e-9, a[j] - a[i])); for (let c = 0; c < 7; c++) out[c] = mix(lig[i][c], lig[j][c], k); return out; };
    const T = [], t = [];
    for (let i = 0; i <= n; i++) {
      const x = A * i / n, h = Math.min(w, x, A - x), m = new Array(7).fill(0);
      for (let j = -8; j <= 8; j++) { lire(borne((x + h * j / 8) / A) * A, t); for (let c = 0; c < 7; c++) m[c] += t[c] / 17; }
      T.push(m);
    }
    const f = (k, L, u) => {
      const x = borne(k) * n, i = Math.min(n - 1, Math.floor(x)), p = T[i], q = T[i + 1], g = (c) => mix(p[c], q[c], x - i);
      L.set(g(0), g(1), g(2)); u.set(g(3), g(4), g(5)).sub(L).normalize();
      _c.set((g(0) + g(3)) / 2, (g(1) + g(4)) / 2, (g(2) + g(5)) / 2); L.copy(_c).addScaledVector(u, -M); return g(6);
    };
    f.longueur = A; return f;
  }
  /** Tube : s = 0 à la hanche, 0,2 dernier pas fait (tube encore à plat), 0,45 lance au plancher, 1 haut devant l'encoche, 2 enfilé, 2,5 lance levée, 3 au bord de la
   *  caisse, 4 posé ; −1 : couché à sa place d'attente ; S_MONTE + k : lance montée puis pivotée jusqu'au bord de la caisse (tube
   *  plein) ; S_COUCHE + k : du creux du Y à sa place (coucher). B : points du tube plein ou de la fin du vidage. Lance dans L, direction dans u. */
  const S_APP = 0.2, S_TOU = 0.45, S_MONTE = 5, S_COUCHE = 10;
  const EQUILIBRE = 2.4 * RAD; // (dernier pas : il cherche le point d'équilibre, le tube bascule un peu d'un côté puis de l'autre)
  function tube(s, L, u, B = PLEIN) {
    if (s < 0) { cPrendre(s + 1, L, u); return L; }
    if (s >= S_COUCHE) { cCoucher(s - S_COUCHE, L, u); return L; }
    if (s < S_TOU) {
      if (s < S_APP) { const k = s / S_APP; _c.lerpVectors(B.h, B.C_APP, k); dirDe(EQUILIBRE * Math.sin(2 * Math.PI * k) * Math.sin(Math.PI * k), B.yTou * k, u); }
      else { const k = (s - S_APP) / (S_TOU - S_APP); _c.lerpVectors(B.C_APP, B.C_TOU, k); dirDe(B.pTou * k, B.yTou, u); }
      return L.copy(_c).addScaledVector(u, -M);
    }
    if (s < 1) { const k = (s - S_TOU) / (1 - S_TOU); dirDe(mix(B.pTou, P1, k * (2 - k)), mix(B.yTou, YAW, k), u); return L.lerpVectors(B.L_TOU, F1, k); }
    if (s >= S_MONTE) { monteBord.getPointAt(borne(s - S_MONTE), L); vers(L, creux, u); return L; }
    if (s < 2) L.lerpVectors(F1, F2, s - 1);
    else if (s < 2.5) { const k = (s - 2) / 0.5; L.lerpVectors(F2, L_HAUT, k); }
    else if (s < 3) versBord.getPointAt((s - 2.5) / 0.5, L);
    else surCaisse.getPointAt(Math.min(1, s - 3), L);
    vers(L, creux, u); return L;
  }
  const cPrendre = regler(prendre, 0.06), cCoucher = regler(coucher, 0.12);
  const point = (s, d, out) => { tube(s, _l, _u); return out.copy(_l).addScaledVector(_u, d); };
  /** Du tube vers lui (horizontal, perpendiculaire au tube) à l'avancement s. */
  const normale = (s, out) => { tube(s, _l, _u); return out.set(-_u.z, 0, _u.x).normalize(); };
  const cadre = (s, d, r, out) => { const n = normale(s, V3()); point(s, d, out).addScaledVector(n, r).setY(0); return out; };
  const capFace = (s) => { const n = normale(s, V3()); return Math.atan2(-n.x, -n.z); };
  const D_SOL = 1.27, D_MONTE = 1.05, D_BORD = 0.8, Q_SOL = cadre(2, D_SOL, R_SOL, V3()), Q_SOLF = cadre(2, 1.46, R_SOL + 0.07, V3()), CAP_SOL = capFace(2); // (Q_SOLF : fin du vidage, visage loin du tube)
  const Q_BORD = V3(point(3, D_BORD, V3()).x, 0, Z_BORD), CAP_BORD = angle(Math.PI, capFace(3), 0.7);
  const Q_FIN = V3(point(4, 0.47, V3()).x, 0, Z_TABLE), CAP_FIN = Math.PI, Q_POSE = Q_FIN.clone().setZ(Z_POSE); // (Q_FIN : fin du vidage)
  const CAP_PLACE = capFace(-1), Q_PLACE = V3(C_PLACE.x, 0, C_PLACE.z + 0.3);
  const seg = (u, [a, b], f = lisse) => f((u - a) / (b - a));

  const entre = (u, a, b, c, d) => Math.min(lisse((u - a) / (b - a)), 1 - lisse((u - c) / (d - c)));
  // ---- avancement du tube
  const kPivote = (u) => seg(u, P.pivote, (x) => trapeze(x, 0.3, 0.35));
  function sPlein(u) {
    if (u < P.touche[0]) return S_APP * seg(u, P.approche);
    if (u < P.touche[1]) return mix(S_APP, S_TOU, seg(u, P.touche, (x) => trapeze(x, 0.35, 0.5)));
    if (u < P.f1) return mix(S_TOU, 1, seg(u, P.haut, (x) => trapeze(x, 0.35, 0.35)));
    if (u < P.f2) return 1 + lisse((u - P.f1) / (P.f2 - P.f1));
    if (u < P.leve[1]) return 2 + 0.5 * seg(u, P.leve, cloche);
    if (u < P.monte[0]) return 2.5;
    if (u < P.bord[1]) return S_MONTE + K_MONTE * seg(u, P.monte, cloche) + (1 - K_MONTE) * kPivote(u);
    return u < P.depose[0] ? 3 + (S_DEPOSE - 3) * seg(u, P.glisse) : mix(S_DEPOSE, 4, seg(u, P.depose));
  }
  const sVide = (u) => Math.min(-1e-9, -1 + seg(u, P.recule, (x) => trapeze(x, 0.5, 0.35))); // (jamais 0 : là, c'est le tube plein qui arrive, plus bas)
  const kCouche = (u) => seg(u, F.couche, (x) => trapeze(x, 0.18, 0.24)), avanceFin = (k) => cCoucher(k, _l, _u);
  function sFin(u) {
    if (u < F.glisse[1]) return 4 - seg(u, F.glisse);
    if (u < F.bord[1]) return 3 - 0.5 * seg(u, F.bord);
    if (u < F.baisse[1]) return 2.5 - 0.5 * seg(u, F.baisse, depose);
    return u < F.couche[0] ? 2 : u < F.couche[1] ? S_COUCHE + kCouche(u) : -1;
  }

  // ---- place de l'aide-foreur
  const _q = V3(), _q2 = V3(), AVANT = 0.2, D_SORT = F1.distanceTo(F2);
  /** Il suit la lance entre le plancher (k = 0, Q_SOL) et le bord de la caisse (k = 1, Q_BORD), toujours devant ses mains. */
  function suitLance(s, k, p, Q0 = Q_SOL) {
    const d = (a) => mix(D_SOL, D_BORD, a);
    cadre(s, d(k), mix(R_SOL, 0.3, k), p);
    p.addScaledVector(_q.subVectors(Q0, cadre(2.5, d(0), R_SOL, _q2)).setY(0), 1 - lisse(k / 0.6)).addScaledVector(_q.subVectors(Q_BORD, cadre(3, d(1), 0.3, _q2)).setY(0), k);
    p.z = Math.max(p.z, Z_TABLE);
  }
  // lance levée : un pas de côté vers elle (cale), pieds fixes pendant qu'il la monte, puis de petits pas : il suit le tube qui pivote
  const Q_CALE = Q_SOL.clone().add(cadre(2.5, D_MONTE, R_SOL, V3())).sub(cadre(2.5, D_SOL, R_SOL, V3()));
  const E_CALE = Q_CALE.clone().sub(cadre(S_MONTE + K_MONTE, D_MONTE, R_SOL, V3())), E_BORD = Q_BORD.clone().sub(cadre(3, D_BORD, 0.3, V3()));
  function pivoter(k, p) {
    cadre(S_MONTE + K_MONTE + (1 - K_MONTE) * k, mix(D_MONTE, D_BORD, k), mix(R_SOL, 0.3, k), p).addScaledVector(E_CALE, 1 - lisse(k / 0.6)).addScaledVector(E_BORD, k);
    p.z = Math.max(p.z, Z_TABLE);
  }
  function placePlein(u, qa, out) {
    const p = out.p;
    if (u < P.va[0]) { // le tube par le milieu : à sa hanche, puis devant lui ; il l'enfile dans le Y sans bouger les pieds
      const s = sPlein(u), kt = seg(u, P.tourne, regulier), ka = seg(u, P.approche);
      cadre(Math.min(s, 1), mix(M, M + D_DEVANT, kt), mix(mix(R_HANCHE, R_TOU, borne((s - S_APP) / (S_TOU - S_APP))), R_DEVANT, kt), p); // (genoux pliés : la cuisse avance vers le tube)
      if (ka < 1) p.addScaledVector(_q.subVectors(qa, cadre(0, M, R_HANCHE, _q2)).setY(0), 1 - ka);
      tube(Math.min(s, S_TOU), _l, _u); // (face à la lance, le tube à sa droite, puis face au tube)
      out.cap = angle(Math.atan2(-_u.x, -_u.z), CAP_SOL, kt);
    } else if (u < P.cale[0]) { p.lerpVectors(cadre(1, M + D_DEVANT, R_DEVANT, _q), Q_SOL, seg(u, P.va)); out.cap = CAP_SOL; }
    else if (u < P.pivote[0]) { p.lerpVectors(Q_SOL, Q_CALE, seg(u, P.cale)); out.cap = CAP_SOL; }
    else if (u < P.glisse[0]) { const k = kPivote(u); pivoter(k, p); out.cap = angle(CAP_SOL, CAP_BORD, k); }
    else if (u < P.vers[0]) { const k = seg(u, P.glisse); p.lerpVectors(Q_BORD, Q_POSE, k); out.cap = angle(CAP_BORD, CAP_FIN, k); }
    else if (u < P.recule[0]) { const k = seg(u, P.vers); p.lerpVectors(Q_POSE, Q_PLACE, k); out.cap = angle(CAP_FIN, CAP_PLACE, k); }
    else { // tube vide devant lui, à la ceinture : il recule de deux petits pas, le bassin un peu avant le tube, et se tourne vers la porte pendant le second, le tube à sa gauche
      p.lerpVectors(Q_PLACE, qa, seg(u, P.pas, regulier)); out.cap = angle(CAP_PLACE, Math.PI / 2, seg(u, P.porte, (x) => trapeze(x, 0.3, 0.2))); // (il repart dès qu'il fait face à la porte)
    }
    return out;
  }
  function placeFin(u, out) {
    const p = out.p;
    if (u < F.glisse[1]) { const k = seg(u, F.glisse); p.lerpVectors(Q_FIN, Q_BORD, k); out.cap = angle(CAP_FIN, CAP_BORD, k); }
    else if (u < F.bord[1]) { const k = 1 - seg(u, F.bord); suitLance(sFin(u), k, p, Q_SOLF); out.cap = angle(CAP_SOL, CAP_BORD, k); }
    else if (u < F.baisse[1]) { p.copy(Q_SOLF); out.cap = CAP_SOL; }
    else {
      // le bassin part avant le tube (AVANT, s) ; il ne bouge pas pendant qu'il le sort de l'encoche, puis le suit, face à lui
      const k = kCouche(u + AVANT * lisse((u - F.couche[0]) / 0.5)), g = avanceFin(k);
      cadre(S_COUCHE + k, M + D_DEVANT * lisse(g / S_TOU) - D_SORT * borne(g - 1), R_DEVANT + 0.14 * entre(-g, -0.1, 0.35, 0.7, 1.0), p); // (tube plus haut au-dessus du marteau : un peu plus loin de lui, coudes ouverts)
      p.lerp(Q_PLACE, lisse((-0.6 - g) / 0.4)); out.cap = capFace(S_COUCHE + k);
      if (u < F.couche[0]) { p.lerp(Q_SOLF, 1 - seg(u, F.va)); out.cap = CAP_SOL; }
      else out.cap += TOURNE_FIN * entre(u, F.couche[0] + 0.2, F.couche[0] + 1.6, F.couche[1] - 1.3, F.couche[1]); // (tourné vers la lance qu'il suit des yeux, le tube le long de sa hanche droite)
    }
    return out;
  }
  // pas faits (avec les tours sur place, 0,7 m par radian) : table cumulée, ramenée à un total donné
  // (COTE : pas de côté, vers la lance et devant la table ; pas comptés PETITS_PAS fois le chemin : il les fait jusqu'au
  // bout, et ses pieds sont à leur place avant qu'il plie les genoux ; valeur non validée)
  const N = 700, tables = {}, PETITS_PAS = 3, COTE = { plein: [P.tourne, P.va, P.cale, P.glisse], fin: [F.glisse] };
  function pas(nom, u, total) {
    const T1 = nom === 'fin' ? F.lache[1] : P.fin, pl = { p: V3(), cap: 0 };
    let T = tables[nom];
    if (!T) {
      T = tables[nom] = new Float64Array(N + 1); let x, z, c;
      for (let i = 0; i <= N; i++) {
        if (nom === 'fin') placeFin(T1 * i / N, pl); else placePlein(T1 * i / N, tables.qa, pl);
        const ui = T1 * i / N, k = COTE[nom].some(([a, b]) => ui > a && ui < b) ? PETITS_PAS : 1;
        if (i) T[i] = T[i - 1] + k * Math.hypot(pl.p.x - x, pl.p.z - z) + 0.7 * Math.abs(angle(c, pl.cap, 1) - c);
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
  const out = { mains, regard: V3(), plie: 0, penche: 0, dos: 0, hanche: 0, incline: 0, plein: false };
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
      poids *= 1 - (r > 1 ? 0.7 : 0.2) * Math.sin(Math.PI * t); // (main qui se retourne : la droite dans le prolongement de l'avant-bras en passant)
    }
    m.poids = poids; m.serre = serre; return m;
  }
  /** Point du plancher derrière lui, à sa droite, à l'instant u (à la limite de ce qu'il voit sans tourner le tronc). */
  const _pl = { p: V3(), cap: 0 };
  function derriere(u, o) { placePlein(u, tables.qa, _pl); const c = _pl.cap - 1.62; return o.set(_pl.p.x + 1.5 * Math.sin(c), 0.5, _pl.p.z + 1.5 * Math.cos(c)); }
  const REPREND = [P.tourne[0] + 0.95, P.tourne[0] + 1.75]; // (une fois le ventre loin du tube : sinon l'avant-bras passe dans le corps)
  // reprises, tube levé : [gauche, droite][vers la lance avant de monter, en pivotant, sur la caisse] (instants, s)
  const REPRISES = [0, 1].map((i) => [[P.cale[0] - 0.1 + 0.45 * i, P.cale[0] + 0.38 + 0.45 * i], [P.pivote[0] + 0.3 + 0.75 * i, P.pivote[0] + 1 + 0.75 * i], [P.glisse[0] + 0.15 + 0.3 * i, P.glisse[0] + 0.85 + 0.3 * i]]);
  const vise = (u, a, b, cible) => out.regard.lerp(cible, lisse((u - a) / (b - a)));
  const hPlein = (u) => 1 - seg(u, P.tourne);
  /** Part de la tenue du portage : 1 → 0 (tube plein, à l'arrivée), 0 → −1 (tube vide, au départ). */
  // lance qui descend, tube contre la hanche droite : la main gauche, tenue plus loin devant (AV_TOU, m), et le tronc tourné vers
  // le tube (bassin de BIAIS × TOURNE_TOU de plus, épaules de TORSION_TOU rad de plus) : l'avant-bras passe devant le ventre, pas
  // dedans (5 cm avant) ; valeurs non validées
  const tourneTou = (u) => entre(u, P.approche[0], P.touche[0] + 0.8, P.tourne[0] + 0.3, P.tourne[1]);
  const partHanche = (u) => (u < P.lache ? hPlein(u) + TOURNE_TOU * tourneTou(u) : -seg(u, P.porte));
  /** Tube plein, puis tube vide (u : s depuis l'arrivée devant le coffre). porte : là où il regarde en partant. */
  function plein(u, porte) {
    const s = sPlein(Math.min(u, P.lache));
    const kH = hPlein(u), kV = seg(u, P.porte, lisse); // part du portage : tube plein à droite, tube vide à gauche
    out.hanche = Math.min(1, partHanche(u)); out.tou = tourneTou(u);
    if (u < P.lache + 0.9) {
      // (la gauche part la première, avec le corps qui va vers la lance, puis finit de descendre avec les genoux)
      const k1 = [0.6 * seg(u, [P.f2, P.va[0] + 0.8]) + 0.4 * seg(u, [P.baisse[0] + 0.2, P.baisse[1]]), seg(u, [P.va[0] + 0.1, P.va[1] + 0.3])];
      // (ensuite une main serrée à la fois : la gauche glisse d'abord, la droite quand la gauche a repris ; [début, fin] de chacune)
      const glisse = ([a, b]) => 1 - 0.45 * entre(u, a, a + 0.15, b - 0.15, b);
      for (let i = 0; i < 2; i++) {
        // (il lâche : la gauche s'ouvre, la droite reste sur le tube, puis s'ouvre ; elles restent un instant ouvertes tout près du tube, qui ne bouge
        // pas : il tient seul dans le Y et sur la caisse ; puis les bras retombent sans hâte)
        const G = REPRISES[i], tl = P.lache - (i ? 0 : 0.4), ouvre = lisse((u - tl) / 0.3), w = 1 - lisse((u - P.lache - (i ? 0.4 : 0.15)) / 0.62);
        const d = mix(mix(mix(mix(M + (i ? mix(mix(mix(-PR.hanche.av[1], AV_TOU_D, seg(u, P.touche)), 0.15, seg(u, REPREND)), PR.tou[1], seg(u, [P.tourne[0] + 0.3, P.tourne[1] - 0.2])) : mix(mix(-PR.hanche.av[0], AV_TOU, seg(u, [P.approche[0] + 0.4, P.touche[1] - 0.2])), PR.tou[0], seg(u, P.tourne))), PR.sol[i], k1[i]), PR.monte[i], seg(u, G[0])), PR.bord[i], seg(u, G[1])), PR.caisse[i], seg(u, G[2]));
        // la droite repasse le tube et le prend par-dessous dès que la lance est au plancher (tube sur la hanche), et y
        // reste ; la gauche passe dessous quand le tube est enfilé dans le Y (deux appuis), et repasse dessus, doigts hors
        // de l'appui, la lance posée sur le bord de la caisse
        const t = i ? seg(u, REPREND) : Math.min(lisse((u - P.va[0] - 0.7) / 0.8), 1 - lisse((u - P.bord[1] + 0.35) / 0.55));
        const b = i ? mix(-PORT.cote.biais, 0.15, seg(u, REPREND)) : mix(mix(-PORT.devant.biais, -0.3, seg(u, [P.approche[0] + 0.4, P.touche[1] - 0.2])), -0.1, seg(u, P.tourne));
        main(i, s, d, t, i ? R_COTE : 0.15 * seg(u, P.tourne), b, w, Math.min(glisse([P.va[0], P.va[0] + 0.8]), glisse(G[0]), glisse(G[1]), glisse(G[2]), 1 - ouvre), 0.075 + 0.055 * ouvre);
      }
    } else { // les mains quittent la lance et vont au tube vide
      for (let i = 0; i < 2; i++) {
        const w = lisse((u - P.prend[0] - (i ? 0.08 : 0)) / (P.prend[1] - P.prend[0] - 0.08));
        const sv = sVide(u), d = M + mix(PR.videM[i], i ? PORT.devant.av : PORT.cote.av, kV);
        main(i, sv, d, 0, mix(mix(0.35, 0, lisse((u - P.recule[0]) / 0.5)), i ? 0 : R_COTE, kV), i ? mix(0, PORT.devant.biais, kV) : mix(0, PORT.cote.biais, kV), w, w, 0.075 + 0.05 * (1 - w));
        mains[i].poignet.y += 0.06 * (1 - w); mains[i].prise.point.y += 0.06 * (1 - w);
      }
    }
    // Corps : le bassin et le tronc suivent les mains d'eux-mêmes (corps appris, personnage.js). Il reste à écrire ce que les
    // captations ne disent pas : les genoux qui plient au lieu du dos (plie, m ; dos : plafond du penché, rad), et le poids mis
    // derrière la lance qu'il pousse (penche)
    const tou = entre(u, P.touche[0], P.touche[1], P.haut[0], P.f1), bas = seg(u, P.baisse), haut = seg(u + 0.12, P.leve, cloche); // (les jambes 0,12 s avant le tube)
    const pousse = entre(u, P.bord[1] - 0.2, P.glisse[1] - 0.6, P.lache - 0.1, P.lache + 0.8), prend = entre(u, P.prend[0] - 0.35, P.prend[1] - 0.05, P.recule[0] - 0.05, P.pas[0] + 0.2);
    // lance à la ceinture → bord de la caisse : court arrêt, il se rapproche d'elle, mains plus bas sur le tube, les genoux
    // plient (APPUI_B), puis ce sont les jambes qui la montent ; il pivote ensuite avec elle à petits pas ; sur la caisse, il pousse des jambes (POUSSE) ; il la dépose en pliant (DEPOSE), puis se
    // redresse, les deux mains encore dessous : la charge est passée à la bracket (m de bassin ; valeurs non validées)
    const appuiB = Math.min(lisse((u - P.leve[1] + 0.3) / (P.cale[1] - P.leve[1] + 0.25)), 1 - seg(u + 0.12, P.monte, cloche)); // (les jambes 0,12 s avant le tube)
    const d1 = P.depose[1], cale = entre(u, P.bord[1] - 0.5, P.glisse[0], P.glisse[0] + 0.35, P.glisse[1]), dep = entre(u, P.depose[0] - 0.3, d1, d1 + 0.1, d1 + 0.6);
    const essai = entre(u, d1 + 0.45, d1 + 0.67, d1 + 0.7, d1 + 0.95); // (il appuie sur le tube posé : rien ne bouge)
    out.plein = true;
    out.plie = PLIE_PORTE + PLIE_TOU * tou + (ACCROUPI - 0.03 * seg(u, P.charge)) * bas * (1 - haut) + APPUI_B * appuiB + POUSSE * cale + DEPOSE * dep + 0.03 * essai + 0.1 * prend;
    out.penche = 0.01 + 0.24 * pousse + 0.07 * essai; // (0,01 : jamais penché en arrière)
    out.dos = DOS + 0.07 * (1 - Math.max(kH, kV)) + 0.2 * Math.max(bas * (1 - haut), pousse, prend, 0.6 * appuiB);
    // contrepoids : à l'opposé du tube jusqu'à ce que la lance soit au plancher, puis moins, tant qu'il tourne avec lui
    out.incline = u < P.lache ? 1.05 - 0.45 * seg(u, P.touche) - 0.05 * (1 - seg(u, P.approche)) - 0.6 * seg(u, [P.tourne[0] + 0.5, P.f2]) : -0.5 * kV;
    // regard : la lance jusqu'au plancher, le Y, la lance, le bord de la caisse, sa place ; le tube vide ; la porte
    out.regard.copy(creux); vise(u, -0.3, 0.6, point(s, 0.15, _r)); vise(u, P.tourne[0], P.tourne[0] + 0.7, creux);
    vise(u, P.f2 + 0.1, P.f2 + 0.6, point(s, 0.5, _r)); vise(u, P.pivote[0] - 0.4, P.pivote[0] + 0.1, _r.copy(L_BORD).lerp(lance, 0.5 * seg(u, P.glisse)));
    vise(u, P.depose[1] - 0.05, P.depose[1] + 0.3, creux); vise(u, d1 + 0.85, d1 + 1.15, lance); // (le tube tient dans le Y, puis sur la caisse)
    vise(u, P.lache + 0.5, P.lache + 0.95, point(sVide(u), M - 0.1, _r));
    // (avant de reculer, un coup d'œil derrière lui, par-dessus l'épaule droite, là où il va ; puis la porte)
    vise(u, P.recule[0] + 0.15, P.recule[0] + 0.35, derriere(u, _r)); if (porte) vise(u, P.porte[0] + 0.1, P.porte[0] + 0.8, porte);
    return out;
  }
  /** Fin du vidage (u : s depuis V.retour0) : tube vide, mains par-dessus. */
  function fin(u) {
    const s = sFin(borne(u / F.lache[1]) * F.lache[1]); out.hanche = 0;
    const lache = 1 - seg(u, F.lache), kf = seg(u, F.glisse), kb = [seg(u, [F.bord[0] + 0.15, F.bord[1]]), seg(u, [F.bord[0], F.bord[1] - 0.15])], k1 = seg(u, F.va);
    for (let i = 0; i < 2; i++) { // (la droite d'abord, puis la gauche ; le tube ne part que tenu à deux mains)
      const w = Math.min(seg(u, i ? F.prend : F.gauche), lache), d = mix(mix(mix(PR.caisseF[i], PR.bordF[i], kf), PR.solF[i], kb[i]), M + PR.finM[i], k1);
      const g = 1 - 0.45 * Math.max(entre(u, F.bord[0], F.bord[0] + 0.2, F.bord[1] - 0.2, F.bord[1]), entre(u, F.va[0], F.va[0] + 0.15, F.va[1] - 0.15, F.va[1]));
      // la droite reste dessous d'un bout à l'autre : elle porte le tube et le pose, puis s'ouvre vers le bas (à droite de la
      // table, jamais entre le tube et la caisse) ; la gauche par-dessus
      main(i, s, d, i, 0.15, 0, w, g * w, 0.075 + 0.045 * (1 - w));
      const leve = (i ? -0.08 : 0.08) * (1 - w) * (u > F.lache[0] ? 1 : 0.5); mains[i].poignet.y += leve; mains[i].prise.point.y += leve;
    }
    const wP = Math.min(lisse((u + 0.7) / 0.7), 1 - lisse((u - F.lache[0]) / 0.6));
    const sol = entre(u, F.baisse[0], F.baisse[1] - 0.05, F.va[0] + 0.05, F.va[1]), g = avanceFin(kCouche(u + AVANT)), tou = u < F.couche[0] ? 0 : Math.min(lisse((1 - g) / (1 - S_TOU)), 1 - lisse((S_TOU - g) / (S_TOU - S_APP))); // (g : avancement du tube, un peu d'avance)
    const pousse = Math.min(lisse((u - F.glisse[0] + 0.5) / 0.6), 1 - lisse((u - F.glisse[0] - 0.4) / 1.2)), pose = u < F.couche[0] ? 0 : lisse((-0.45 - g) / 0.45); // (mêmes règles que pour le tube plein)
    out.plein = false;
    out.plie = wP * (PLIE_PORTE + 0.13 * sol + 0.07 * tou + 0.1 * pose);
    out.penche = wP * (0.01 + 0.22 * pousse);
    out.dos = DOS + 0.07 + 0.18 * Math.max(sol, pousse, pose);
    out.incline = 0;
    out.regard.copy(lance); vise(u, F.glisse[0] + 0.15, F.glisse[0] + 0.95, L_BORD); vise(u, F.bord[0] - 0.35, F.bord[0] + 0.15, point(s, 0.1, _r)); vise(u, F.va[0] + 0.1, F.couche[0] - 0.1, creux);
    if (u > F.couche[0]) { out.regard.lerp(point(s, 0.15, _r), 0.9 * lisse((u - F.couche[0] - 0.3) / 0.5)); out.regard.lerp(C_PLACE, lisse((0.4 - g) / 0.4)); } // (la lance qui quitte le plancher, puis sa place)
    return out;
  }
  // pieds écartés de côté pendant les efforts, debout (part ajoutée à l'écart de l'arrêt) ; pied qui part le premier (0 :
  // gauche) du côté où il va, pour ne pas croiser les pieds
  const DEPARTS = { plein: [[P.tourne[0], 1], [P.va[0], 0], [P.cale[0], 0], [P.pivote[0], 0], [P.glisse[0] + 0.12, 1], [P.vers[0], 1]], fin: [[F.glisse[0] + 0.2, 0], [F.bord[0], 1], [F.va[0], 1]] };
  const premier = (nom, u) => { for (const [t, i] of DEPARTS[nom]) if (u >= t - 0.12 && u < t) return i; return -1; };
  const ecart = (nom, u) => (nom === 'fin' ? 0.7 * Math.max(1.4 * entre(u, F.glisse[0] - 0.05, F.glisse[0] + 0.3, F.bord[0] + 0.1, F.bord[0] + 0.3), entre(u, F.bord[0], F.bord[0] + 0.5, F.va[0], F.va[0] + 0.3), 0.7 * entre(u, F.va[0], F.va[0] + 0.4, F.couche[1], F.lache[1]))
    : 0.7 * Math.max(1.3 * entre(u, 0.1, 0.6, P.touche[1], P.tourne[0] + 0.2), entre(u, P.tourne[0] + 0.1, P.tourne[0] + 0.7, P.leve[1], P.leve[1] + 0.3), entre(u, P.cale[0], P.cale[0] + 0.3, P.pivote[0], P.pivote[0] + 0.4), 0.8 * entre(u, P.pivote[0], P.pivote[0] + 0.3, P.bord[1], P.glisse[0]), 1.4 * entre(u, P.glisse[0] - 0.4, P.glisse[0], P.lache, P.lache + 0.4), entre(u, P.vers[0], P.vers[0] + 0.4, P.pas[0], P.pas[0] + 0.4)));
  /** Tenue à la table portée dans pose (personnage.js) : elle remplace celle du portage et la rejoint aux deux bouts ; w : sa
   *  part. (fin du vidage : genoux et penché passent par vidage-carotte.js, poser) */
  function tenue(pose, w) {
    if (out.plein) { pose.plie = out.plie; pose.penchePlus = out.penche; }
    pose.pencheMax = mix(0.6, out.dos, w); pose.tourneMax = mix(0.45, mix(0.2, TORSION, Math.abs(out.hanche)), w);
    pose.inclineLat = contrepoids(out.incline); pose.tournePlus = out.plein ? -TORSION_TOU * out.tou : 0;
    // (en marchant à petits pas sous la charge, les genoux restent pliés : personnage.js y efface plie, rendu ici par bob)
    if (pose.balance) pose.balance.bob = -out.plie * lisse(1.4 * (pose.balance.marche || 0));
  }
  const pose = (s, c, q) => { tube(s, _l, _u); c.copy(_l).addScaledVector(_u, M); q.setFromUnitVectors(UX, _u); return c; };
  return { P, F, tube, pose, sPlein, sVide, sFin, placePlein, placeFin, pas, depart: (q) => { tables.qa = q; }, plein, fin, tenue, partHanche, premier, ecart, Q_FIN, CAP_FIN, Q_PLACE, CAP_PLACE, C_PLACE };
}
