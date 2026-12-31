// Pose du tube à la table à carottes, par bascule (7e vague, ergonomie), commune à la STM-1500, à la DR1500-U et à la fin
// du vidage (vidage-carotte.js). Le creux du Y est à 1,81 m du plancher : un bout du tube reste donc toujours appuyé.
// Tube plein (plein, u : temps depuis l'arrivée devant le coffre), un bout toujours appuyé :
//   approche : un dernier pas, tube à la hanche ; il cherche le point d'équilibre (le tube bascule un peu d'un côté, puis de
//   l'autre) ; touche : pieds écartés, il se tourne vers le tube et s'accroupit avec lui (PLIE_POSE), la lance descend au plancher,
//   freinée ; un arrêt ; tourne, haut : lance au plancher, il se relève en avançant sous le haut du tube (D_LEVE), qu'il amène au Y en
//   deux temps, le tube à bout d'avant-bras (R_LEVE : plus de 20 cm du visage), les yeux sur le bout du haut ; entre les deux (repos),
//   au point d'équilibre, la main droite repasse le tube pour le reprendre par-dessous ; → f2 : il l'enfile, le corps entier va avec
//   (POUSSE_Y), et regarde le creux avant de bouger les mains (le tube repose sur deux appuis) ; va, baisse : quatre pas vers la
//   lance, les mains suivent, puis il s'accroupit (ACCROUPI) face au tube, les pieds sous lui, genoux derrière le tube ; charge : il
//   prend le poids (les hanches montent un peu, le tube pas encore) ; leve : première poussée des jambes, la lance monte du plancher à
//   la cuisse (Y_TIENT), le tube glisse dans le Y ; cale : debout, il replace ses pieds près de la lance (REPLACE), puis les mains
//   glissent l'une après l'autre plus bas pendant qu'il s'accroupit ; bord : seconde poussée, le bassin monte avec la lance, pieds au
//   sol (→ debout, Y_DEBOUT), puis il avance et la pose sur le bord avant de la caisse ; glisse : devant la table, il la
//   pousse des jambes, un peu au-dessus de sa place ; depose : les genoux plient, il la pose, puis les jambes se redressent (la charge est passée à la bracket) ; verifie : les
//   deux mains encore dessous, il regarde le creux du Y et appuie sur le tube, qui ne bouge pas ; lache : la gauche s'ouvre, puis la
//   droite ; il se redresse et elles descendent. Il va au tube vide, le prend par-dessus, le soulève avec les jambes, regarde derrière
//   lui, recule de deux petits pas et se tourne vers la porte pendant le second ; il repart aussitôt.
// Fin du vidage (fin, u : temps depuis V.retour0) : le même chemin à rebours, tube vide, tiré seulement quand les deux mains le
// tiennent ; baisse : un pas en arrière, il plie les genoux et descend la lance lentement, loin de ses pieds, les yeux sur l'endroit où
// elle se pose ; couche : il tire le haut du tube hors du Y et recule en marchant autour de la lance posée (pivot), le bassin et les
// pieds face au tube, les mains à 68 cm l'une de l'autre, de part et d'autre du centre ; leve, plat : il plie, puis lève la lance des
// jambes ; porte, sur : il se tourne vers la caisse avec ses pieds et s'arrête ; lance, droite : il pose la lance, puis l'autre bout.
// Bouts du tube : 1 m/s au plus partout (chemins à vitesse réglée : regler).
// Durées, places, angles et prises : valeurs d'aspect réglées à l'œil et contre le décor, non validées.
import * as THREE from 'three';
import { PORT, autourDuTube, DOS, TORSION, contrepoids, PLIE_PORTE, BAS_PLEIN, ECART_PLEIN } from './portage-hanche.js';
import { prendrePar, allure, CHEVILLE } from './personnage.js';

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
// (capte6 : + 2 s : le haut du tube va au Y en deux temps, avec de vrais pas, puis il se redresse ; la lance monte en deux poussées
// des jambes, plancher → cuisse, arrêt, cuisse → caisse en avançant d'un grand pas)
// (capte7 : + 3,7 s : il s'accroupit pour poser la lance, souffle, puis avance sous le haut du tube en se relevant ; il replace ses pieds
// avant la seconde poussée, qui se fait en deux temps : les jambes lèvent la lance, pieds au sol, puis il la porte sur la caisse)
const LACHE = 26; // (instant où ses mains s'ouvrent : la suite en part)
const P = { approche: [0, 1.3], touche: [1.3, 4.9], tourne: [5.3, 9.2], haut: [5.5, 9.4], repos: [7.25, 7.75], f1: 9.4, f2: 10.2, va: [10.4, 13.1], baisse: [12, 13.5], charge: [13.6, 13.95], leve: [13.9, 15.8],
  cale: [15.8, 17.75], bord: [17.8, 22.1], debout: 19.3, glisse: [22.2, 24.2], depose: [24.3, 24.75], verifie: [24.35, LACHE + 0.1], lache: LACHE, vers: [LACHE + 0.3, LACHE + 1.4], prend: [LACHE + 1.2, LACHE + 1.8],
  recule: [LACHE + 1.75, LACHE + 4.5], pas: [LACHE + 2, LACHE + 4.3], porte: [LACHE + 2.9, LACHE + 4.5], fin: LACHE + 4.5 };
export const TEMPS_TABLE = P;
// (gauche : la main gauche va au tube, un peu après la droite ; couche : du creux du Y à sa place d'attente, d'un trait)
// (capte7 : + 4 s : la lance descend lentement, loin de ses pieds ; il recule en marchant autour de la lance posée au plancher (couche →
// pivot) ; pieds écartés, il met le tube à plat des jambes (leve → plat), se tourne vers la caisse en quatre pas (porte → sur), s'arrête,
// puis pose la lance (lance) et ensuite l'autre bout (droite) ; valeurs non validées)
const F = { prend: [-0.7, 0], gauche: [-0.3, 0.45], glisse: [0.45, 2.15], bord: [2.15, 4.95], baisse: [4.95, 6.7], couche: [7.0, 18.0], pivot: 10.25, leve: 10.45, plat: 12.4, porte: 12.5, sur: 15.85, lance: [16.2, 16.95], droite: [17.1, 18.0], lache: [18.05, 18.95] };
export const TEMPS_FIN = F;
// prises (m du bout de la lance ; m : du milieu du tube) et bassin → axe du tube (m)
// (sol : accroupi, pour la première poussée ; bord : mains reprises plus bas pour la seconde ; capte7 : sol 17 cm plus haut : à 0,95 m, les bras n'y
// arrivaient qu'en tirant le bassin 20 cm plus loin que les pieds)
const PR = { hanche: { av: [PORT.devant.av, PORT.cote.av] }, tou: [0.2, 0.62], sol: [1.12, 1.55], bord: [0.6, 1.05], solF: [1.25, 1.85], caisse: [0.24, 0.7], bordF: [0.52, 1.06], caisseF: [0.26, 0.76], videM: [-0.2, 0.33], finM: [-0.28, 0.4] };
const AV_TOU = -0.24, AV_TOU_D = 0.15, TOURNE_TOU = 0.3, TORSION_TOU = 0.2; // (voir tourneTou)
const ACCROUPI = 0.22, APPUI_B = 0.23, POUSSE = 0.07, DEPOSE = 0.07; // (m de bassin plus bas : voir plein ; capte6 : genoux à 80-97° pour la première poussée, 75-90° pour la seconde ; valeurs non validées)
const R_HANCHE = 0.225 + ECART_PLEIN, R_DEVANT = 0.3, D_DEVANT = 0.13, R_SOL = 0.39; // (R_SOL : accroupi, les genoux passent sous le tube sans le toucher)
const Z_TABLE = -1.4; // bassin au plus près de la paroi : cuisses contre le bord avant de la table (z −1,51)
const Z_POSE = -1.31; // quand il pousse et pose le tube plein. Le tube vide qui attend passe devant son ventre : 25 cm au moins entre son axe et celui du tronc (20 cm avant), le tronc restant penché jusqu'à ce que les mains s'ouvrent (pousse) ; valeur non validée
const Z_BORD = -1.27; // quand il pose la lance sur le bord de la caisse : un peu en retrait, coudes au flanc
const Y_TIENT = 0.7, Y_DEBOUT = 1.1; // lance (y) après la première poussée : debout, le tube contre le haut de la cuisse ; à la fin du premier temps de la seconde : jambes tendues, prête à passer sur la caisse
// (capte7) sous le haut du tube : il se tient D_LEVE m plus près du haut que le milieu, le bassin à R_LEVE m du tube, qui passe à plus de 20 cm
// de son visage ; AV_POSE : il s'avance d'autant vers la lance qu'il descend au plancher, PLIE_POSE m plus bas (valeurs non validées)
const D_LEVE = 0.38, R_LEVE = 0.39, R_POSE = 0.39, AV_POSE = 0.08, PLIE_POSE = 0.19, TOURNE_POSE = 0.6;
// chemin de la lance (tube BQ de la STM-1500) : du plancher levé au bord avant de la caisse (premier point remplacé, tube plein levé sur place : versBord), puis en appui jusqu'à sa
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
  const PENTE_TOU = 22 * RAD; // (capte7 : 28,5° avant ; il s'accroupit avec le tube, puis se relève dès le premier pas : pas de demi-chaise ; valeur non validée)
  const PLEIN = aTou(hanche.clone().add(V3(0, -BAS_PLEIN, -ECART_PLEIN)), PENTE_TOU, 0.27 * YAW), VIDE = aTou(hanche, 27.5 * RAD, 0.4 * YAW);
  // lance levée, pieds fixes : même direction vue de dessus, le tube glisse dans le Y jusqu'à zHaut
  const YAW_L = 37 * RAD;
  const lanceLevee = (y) => { // (D : lance → creux, tel que le bout haut soit à zHaut)
    let lo = 1, hi = longueur; const dy = creux.y - y;
    for (let i = 0; i < 40; i++) { const D = (lo + hi) / 2, h = Math.sqrt(D * D - dy * dy); if (creux.z - (longueur - D) * (h / D) * Math.sin(YAW_L) < zHaut) lo = D; else hi = D; }
    const h = Math.sqrt(hi * hi - dy * dy); return V3(creux.x - h * Math.cos(YAW_L), y, creux.z + h * Math.sin(YAW_L));
  };
  const L_HAUT = lanceLevee(Y_TIENT);
  const v = (a) => V3(...a), courbe = (pts) => new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const versBord = courbe([L_HAUT, lanceLevee((Y_TIENT + Y_DEBOUT) / 2), lanceLevee(Y_DEBOUT), ...chemin.bord.slice(1).map(v)]), // (levée sur place, jambes, puis portée sur la caisse)
    K_DEBOUT = versBord.getLengths(200)[100] / versBord.getLength(), L_BORD = v(chemin.bord[chemin.bord.length - 1]), SUR = lance.clone().setY(lance.y + 0.045), surCaisse = courbe([L_BORD, ...chemin.glisse.map(v), SUR, lance]);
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
  // (capte7) fin du vidage : la lance reste où elle est posée (F1) pendant qu'il recule avec l'autre bout (de YAW à Y_PIVOT), puis il la lève à
  // hauteur de hanche ; au-dessus de la caisse (Y_SUR), il baisse la lance d'abord (tube penché de P_LANCE), l'autre bout ensuite. Valeurs non validées.
  const Y_PIVOT = 16 * RAD, P_PIVOT = 28 * RAD, Y_SUR = 1.33, P_LANCE = 5 * RAD, G_SUR = -0.5, G_LANCE = -0.75;
  const C_PIVOT = F1.clone().addScaledVector(dirDe(P_PIVOT, Y_PIVOT, V3()), M), C_PLAT = C_PIVOT.clone().setY(hanche.y), U_LANCE = UA.clone().multiplyScalar(Math.cos(P_LANCE)).setY(Math.sin(P_LANCE));
  /** Tube vide du creux du Y (k = 0) à sa place (k = 1) : sorti de l'encoche, tourné autour de la lance posée au plancher, mis à plat
   *  devant lui, porté au-dessus de sa place, posé la lance d'abord. Renvoie l'avancement : 2 enfilé, 1 sorti, S_TOU tourné, S_APP à plat,
   *  G_SUR au-dessus de sa place, G_LANCE la lance posée, −1 couché. */
  function coucher(k, L, u) {
    const q = 6 * k, j = q - Math.min(5, Math.floor(q));
    if (q < 1) { tube(2 - q, L, u); return 2 - q; }
    if (q < 2) { dirDe(mix(P1, P_PIVOT, j * j), mix(YAW, Y_PIVOT, j), u); L.copy(F1); return mix(1, S_TOU, j); }
    if (q < 3) { _c.lerpVectors(C_PIVOT, C_PLAT, j); dirDe(P_PIVOT * (1 - j), Y_PIVOT, u); L.copy(_c).addScaledVector(u, -M); return mix(S_TOU, S_APP, j); }
    if (q < 4) { _c.lerpVectors(C_PLAT, C_PLACE, j); _c.y = mix(C_PLAT.y, Y_SUR, lisse(1.7 * j)); dirDe(0, Y_PIVOT, u).lerp(UA, j).normalize(); L.copy(_c).addScaledVector(u, -M); return mix(S_APP, G_SUR, j); }
    if (q < 5) { u.copy(UA).lerp(U_LANCE, j).normalize(); L.copy(C_PLACE).setY(Y_SUR).addScaledVector(UA, -M).lerp(LA, j); return mix(G_SUR, G_LANCE, j); }
    u.copy(U_LANCE).lerp(UA, j).normalize(); L.copy(LA); return mix(G_LANCE, -1, j);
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
   *  caisse, 4 posé ; −1 : couché à sa place d'attente ; S_COUCHE + k : du creux du Y à sa place (coucher). B : points du tube plein ou de la fin du vidage. Lance dans L, direction dans u. */
  const S_APP = 0.2, S_TOU = 0.45, S_COUCHE = 10;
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
    if (s < 2) L.lerpVectors(F1, F2, s - 1);
    else if (s < 2.5) { const k = (s - 2) / 0.5; L.lerpVectors(F2, L_HAUT, k); }
    else if (s < 3) versBord.getPointAt((s - 2.5) / 0.5, L);
    else surCaisse.getPointAt(Math.min(1, s - 3), L);
    vers(L, creux, u); return L;
  }
  const cPrendre = regler(prendre, 0.06), cCoucher = regler(coucher, 0.05, 480);
  const point = (s, d, out) => { tube(s, _l, _u); return out.copy(_l).addScaledVector(_u, d); };
  /** Du tube vers lui (horizontal, perpendiculaire au tube) à l'avancement s. */
  const normale = (s, out) => { tube(s, _l, _u); return out.set(-_u.z, 0, _u.x).normalize(); };
  const cadre = (s, d, r, out) => { const n = normale(s, V3()); point(s, d, out).addScaledVector(n, r).setY(0); return out; };
  const capFace = (s) => { const n = normale(s, V3()); return Math.atan2(-n.x, -n.z); };
  const D_SOL = 1.31, D_HAUT = 1.18, D_BORD = 0.8, R_BORD = 0.35, Q_SOL = cadre(2, D_SOL, R_SOL, V3()), Q_HAUT = cadre(2.5, D_HAUT, 0.36, V3()), Q_LEVE = cadre(2.5, D_BORD, R_BORD, V3()), CAP_SOL = capFace(2);
  // (fin du vidage : un pas en arrière pendant que la lance descend ; D_MIL : son corps au milieu de ses mains, R_FIN : tube tenu près de lui ; valeurs non validées)
  const D_SOLF = 1.58, D_MIL = M + 0.05, R_FIN = 0.32, Q_TIENTF = cadre(2.5, D_SOLF, 0.3, V3()), Q_SOLF = cadre(2, D_MIL, 0.36, V3());
  const Q_BORD = V3(point(3, 0.8, V3()).x, 0, Z_BORD), CAP_BORD = angle(Math.PI, capFace(3), 0.7);
  const Q_FIN = V3(point(4, 0.47, V3()).x, 0, Z_TABLE), CAP_FIN = Math.PI, Q_POSE = Q_FIN.clone().setZ(Z_POSE); // (Q_FIN : fin du vidage)
  const CAP_PLACE = capFace(-1), Q_PLACE = V3(C_PLACE.x, 0, C_PLACE.z + 0.3);
  const seg = (u, [a, b], f = lisse) => f((u - a) / (b - a));

  const entre = (u, a, b, c, d) => Math.min(lisse((u - a) / (b - a)), 1 - lisse((u - c) / (d - c)));
  // ---- avancement du tube
  /** Deux temps (0 → 1) : la part m de a à m0, un arrêt, puis le reste de m1 à b. */
  const deuxTemps = (u, [a, b], [m0, m1], m) => m * trapeze((u - a) / (m0 - a), 0.4, 0.45) + (1 - m) * trapeze((u - m1) / (b - m1), 0.4, 0.45);
  const kHaut = (u) => deuxTemps(u, P.haut, P.repos, 0.5), kTourne = (u) => deuxTemps(u, P.tourne, P.repos, 0.55); // (le corps un peu avant le tube)
  /** Seconde poussée : il lève la lance des jambes, pieds au sol (→ debout), puis la porte sur la caisse en avançant (d : avance du corps, s). */
  const kPorte = (u) => seg(u, [P.debout - 0.15, P.bord[1]], (x) => trapeze(x, 0.35, 0.4)), kLeve = (u) => seg(u, [P.bord[0], P.debout], (x) => trapeze(x, 0.4, 0.5));
  const kBord = (u, d = 0) => K_DEBOUT * kLeve(u) + (1 - K_DEBOUT) * kPorte(u + d);
  function sPlein(u) {
    if (u < P.touche[0]) return S_APP * seg(u, P.approche);
    if (u < P.touche[1]) return mix(S_APP, S_TOU, seg(u, P.touche, (x) => trapeze(x, 0.35, 0.5)));
    if (u < P.f1) return mix(S_TOU, 1, kHaut(u));
    if (u < P.f2) return 1 + lisse((u - P.f1) / (P.f2 - P.f1));
    if (u < P.leve[1]) return 2 + 0.5 * seg(u, P.leve, cloche);
    if (u < P.bord[1]) return 2.5 + 0.5 * kBord(u);
    return u < P.depose[0] ? 3 + (S_DEPOSE - 3) * seg(u, P.glisse) : mix(S_DEPOSE, 4, seg(u, P.depose));
  }
  const sVide = (u) => Math.min(-1e-9, -1 + seg(u, P.recule, (x) => trapeze(x, 0.5, 0.35))); // (jamais 0 : là, c'est le tube plein qui arrive, plus bas)
  // (couche : les parts du chemin, une par temps du geste, chacune avec son départ et son arrêt)
  const partDe = (g) => { let lo = 0, hi = 1; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (cCoucher(m, _l, _u) > g) lo = m; else hi = m; } return hi; };
  const TEMPS_C = [[F.couche[0], F.pivot, S_TOU, 0.3, 0.35], [F.leve, F.plat, S_APP, 0.35, 0.35], [F.porte, F.sur, G_SUR, 0.25, 0.3], [...F.lance, G_LANCE, 0.35, 0.45], [...F.droite, -1, 0.35, 0.45]]
    .map(([a, b, g, d, f], i, T) => ({ a, b, d, f, k0: i ? partDe(T[i - 1][2]) : 0, k1: g > -1 ? partDe(g) : 1 }));
  const kCouche = (u) => TEMPS_C.reduce((k, T) => k + (T.k1 - T.k0) * trapeze((u - T.a) / (T.b - T.a), T.d, T.f), 0);
  function sFin(u) {
    if (u < F.glisse[1]) return 4 - seg(u, F.glisse);
    if (u < F.bord[1]) return 3 - 0.5 * seg(u, F.bord, regulier);
    if (u < F.baisse[1]) return 2.5 - 0.5 * seg(u, F.baisse, depose);
    return u < F.couche[0] ? 2 : u < F.couche[1] ? S_COUCHE + kCouche(u) : -1;
  }

  // ---- place de l'aide-foreur
  const _q = V3(), _q2 = V3(), AVANT = 0.2;
  /** Il suit la lance, tenue à la ceinture (k = 0, Q0) → bord de la caisse (k = 1, Q_BORD), toujours devant ses mains ; d0 : sa place le
   *  long du tube à k = 0 (m de la lance). */
  function suitLance(k, p, Q0, d0) {
    cadre(2.5 + 0.5 * k, mix(d0, 0.8, k), mix(R_BORD, 0.3, k) + 0.07 * lisse(k / 0.3) * lisse((1 - k) / 0.35), p); // (un peu à l'écart en chemin : le tube passe loin de son visage)
    p.addScaledVector(_q.subVectors(Q0, cadre(2.5, d0, R_BORD, _q2)).setY(0), 1 - lisse(k / 0.6)).addScaledVector(_q.subVectors(Q_BORD, cadre(3, 0.8, 0.3, _q2)).setY(0), k);
    p.z = Math.max(p.z, Z_TABLE);
  }
  const REPLACE = [P.cale[0] + 0.05, P.cale[0] + 1.35];
  const POUSSE_Y = 0.16; // (m : il enfile le haut dans le Y avec tout le corps, le bassin va avec le tube ; valeur non validée)
  function placePlein(u, qa, out) {
    const p = out.p;
    if (u < P.va[0]) { // le tube par le milieu : à sa hanche, puis devant lui ; il l'enfile dans le Y sans bouger les pieds
      const s = sPlein(u), kt = kTourne(u), ka = seg(u, P.approche);
      cadre(Math.min(s, 1), mix(M - AV_POSE * seg(u, P.touche), M + D_LEVE, lisse(1.4 * kt)), mix(mix(R_HANCHE, R_POSE, borne((s - S_APP) / (S_TOU - S_APP))), R_LEVE, lisse(1.4 * kt)) + 0.05 * entre(u, REPREND[0] - 0.4, REPREND[0], REPREND[1], REPREND[1] + 0.5), p); // (genoux pliés : la cuisse avance vers le tube)
      if (ka < 1) p.addScaledVector(_q.subVectors(qa, cadre(0, M, R_HANCHE, _q2)).setY(0), 1 - ka);
      tube(Math.min(s, S_TOU), _l, _u); // (face à la lance, le tube à sa droite, puis face au tube)
      out.cap = angle(Math.atan2(-_u.x, -_u.z), CAP_SOL, mix(TOURNE_POSE * seg(u, P.touche), 1, kt)); // (il se tourne déjà vers le tube en s'accroupissant)
      if (u > P.f1 - 0.3) p.addScaledVector(U1, POUSSE_Y * seg(u, [P.f1 - 0.3, P.f2 - 0.1])).setY(0);
    } else if (u < P.leve[0]) { p.lerpVectors(cadre(1, M + D_LEVE, R_LEVE, _q).addScaledVector(U1, POUSSE_Y).setY(0), Q_SOL, seg(u, P.va, (x) => trapeze(x, 0.3, 0.35))).addScaledVector(normale(2, _q), 0.06 * entre(u, P.va[0], P.va[0] + 0.7, P.va[1] - 0.7, P.va[1] + 0.1)); out.cap = CAP_SOL; } // (un peu à l'écart en chemin : l'avant-bras gauche passe devant le ventre)
    else if (u < P.cale[0]) { p.lerpVectors(Q_SOL, Q_HAUT, seg(u + 0.06, P.leve, cloche)); out.cap = CAP_SOL; } // (première poussée : les hanches viennent vers le tube)
    else if (u < P.bord[0]) { p.lerpVectors(Q_HAUT, Q_LEVE, seg(u, REPLACE)); out.cap = CAP_SOL; } // (debout, il replace ses pieds : le bassin vient vers la lance, sous la charge)
    else if (u < P.glisse[0]) { const k = kBord(u, 0.25); suitLance(k, p, Q_LEVE, D_BORD); out.cap = angle(CAP_SOL, CAP_BORD, kPorte(u + 0.25)); } // (il monte avec la lance, puis part 0,25 s avant elle)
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
    else if (u < F.bord[1]) { const k = 1 - seg(u, F.bord, regulier); suitLance(k, p, Q_TIENTF, D_SOLF); out.cap = angle(CAP_SOL, CAP_BORD, k); }
    else if (u < F.baisse[1]) { p.lerpVectors(Q_TIENTF, Q_SOLF, seg(u, [F.baisse[0], F.baisse[1] - 0.3])); out.cap = CAP_SOL; }
    else {
      // il fait face au tube d'un bout à l'autre, son corps entre ses mains, et part un peu avant lui (AVANT, s)
      const k = kCouche(u + AVANT * lisse((u - F.couche[0]) / 0.5) * (1 - 0.6 * seg(u, [F.leve, F.plat]))); cadre(S_COUCHE + k, D_MIL, R_FIN, p); out.cap = capFace(S_COUCHE + k);
      p.lerp(Q_PLACE, lisse((u - F.sur + 1.2) / 1.2)); if (u < F.couche[0]) { p.lerpVectors(Q_SOLF, p, seg(u, [F.baisse[1], F.couche[0]])); out.cap = CAP_SOL; }
    }
    return out;
  }
  // pas faits (avec les tours sur place, 0,7 m par radian) : table cumulée, ramenée à un total donné
  // (COTE : pas de côté, vers la lance et devant la table ; pas comptés PETITS_PAS fois le chemin : il les fait jusqu'au
  // bout, et ses pieds sont à leur place avant qu'il plie les genoux ; valeur non validée)
  const N = 700, tables = {}, PETITS_PAS = 3, COTE = { plein: [P.tourne, P.va, P.bord, P.glisse], fin: [F.glisse] };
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
  const out = { mains, regard: V3(), appris: 1, plie: 0, penche: 0, dos: 0, hanche: 0, incline: 0, plein: false };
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
  const REPREND = [P.repos[0] - 0.35, P.repos[1] + 0.05]; // (pendant l'arrêt, une fois le ventre loin du tube : sinon l'avant-bras passe dans le corps)
  // reprises, tube levé : [gauche, droite][vers la lance, tube contre la cuisse, avant la seconde poussée ; sur la caisse] (instants, s)
  const REPRISES = [0, 1].map((i) => [[P.cale[0] + 0.45 + 0.6 * i, P.cale[0] + 1.15 + 0.6 * i], [P.glisse[0] + 0.1 + 0.35 * i, P.glisse[0] + 0.8 + 0.35 * i]]);
  const vise = (u, a, b, cible) => out.regard.lerp(cible, lisse((u - a) / (b - a)));
  const hPlein = (u) => 1 - kTourne(u);
  /** Part de la tenue du portage : 1 → 0 (tube plein, à l'arrivée), 0 → −1 (tube vide, au départ). */
  // lance qui descend, tube contre la hanche droite : la main gauche, tenue plus loin devant (AV_TOU, m), et le tronc tourné vers
  // le tube (bassin de BIAIS × TOURNE_TOU de plus, épaules de TORSION_TOU rad de plus) : l'avant-bras passe devant le ventre, pas
  // dedans (5 cm avant) ; valeurs non validées
  const APPRIS_T = 0.4; // (part du corps appris à la table : les pieds et le bassin y sont réglés d'avance ; valeur non validée)
  const tourneTou = (u) => entre(u, P.approche[0], P.touche[0] + 0.8, P.tourne[0] + 0.3, P.tourne[1]);
  const partHanche = (u) => (u < P.lache ? hPlein(u) + TOURNE_TOU * tourneTou(u) : -seg(u, P.porte));
  /** Tube plein, puis tube vide (u : s depuis l'arrivée devant le coffre). porte : là où il regarde en partant. */
  function plein(u, porte) {
    const s = sPlein(Math.min(u, P.lache));
    const kH = hPlein(u), kV = seg(u, P.porte, lisse); // part du portage : tube plein à droite, tube vide à gauche
    out.hanche = Math.min(1, partHanche(u)); out.tou = tourneTou(u);
    if (u < P.lache + 0.9) {
      // (la gauche part la première, avec le corps qui va vers la lance, puis finit de descendre avec les genoux)
      const k1 = [0.5 * seg(u, [P.va[0] - 0.1, P.va[0] + 0.85]) + 0.5 * seg(u, [P.va[0] + 1.45, P.va[1] + 0.05]), 0.6 * seg(u, [P.va[0] + 0.7, P.va[0] + 1.5]) + 0.4 * seg(u, [P.va[1] - 0.5, P.va[1] + 0.3])];
      // (ensuite une main serrée à la fois : la gauche glisse d'abord, la droite quand la gauche a repris ; [début, fin] de chacune)
      const glisse = ([a, b]) => 1 - 0.45 * entre(u, a, a + 0.15, b - 0.15, b);
      for (let i = 0; i < 2; i++) {
        // (il lâche : la gauche s'ouvre, la droite reste sur le tube, puis s'ouvre ; elles restent un instant ouvertes tout près du tube, qui ne bouge
        // pas : il tient seul dans le Y et sur la caisse ; puis les bras retombent sans hâte)
        const G = REPRISES[i], tl = P.lache - (i ? 0 : 0.4), ouvre = lisse((u - tl) / 0.3), w = 1 - lisse((u - P.lache - (i ? 0.4 : 0.15)) / 0.62);
        const d = mix(mix(mix(M + (i ? mix(mix(mix(mix(-PR.hanche.av[1], AV_TOU_D, seg(u, P.touche)), 0.31, seg(u, [P.tourne[0] + 0.1, P.repos[0] - 0.5])), 0.5, seg(u, REPREND)), PR.tou[1], seg(u, [P.repos[0], P.tourne[1] - 0.2])) : mix(mix(-PR.hanche.av[0], AV_TOU, seg(u, [P.approche[0] + 0.4, P.touche[1] - 0.2])), PR.tou[0], seg(u, [P.tourne[0] - 0.1, P.repos[0] - 0.55]))), PR.sol[i], k1[i]), PR.bord[i], seg(u, G[0])), PR.caisse[i], seg(u, G[1]));
        // la droite repasse le tube et le prend par-dessous dès que la lance est au plancher (tube sur la hanche), et y
        // reste ; la gauche passe dessous quand le tube est enfilé dans le Y (deux appuis), et repasse dessus, doigts hors
        // de l'appui, la lance posée sur le bord de la caisse
        const t = i ? seg(u, REPREND) : Math.min(lisse((u - P.va[0] - 0.6) / 0.8), 1 - lisse((u - P.bord[1] + 0.35) / 0.55));
        const b = i ? mix(-PORT.cote.biais, 0.15, seg(u, REPREND)) : mix(mix(-PORT.devant.biais, -0.3, seg(u, [P.approche[0] + 0.4, P.touche[1] - 0.2])), -0.1, kTourne(u));
        main(i, s, d, t, i ? R_COTE : 0.15 * kTourne(u), b, w, Math.min(glisse([P.va[0] - 0.2, P.baisse[1]]), glisse(G[0]), glisse(G[1]), 1 - ouvre), 0.075 + 0.055 * ouvre);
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
    const tou = entre(u, P.touche[0] + 0.1, P.touche[1] - 0.1, P.haut[0] - 0.05, P.haut[0] + 1.35), // (il se relève en avançant sous le haut du tube)
      bas = seg(u, P.baisse), haut = seg(u + 0.06, P.leve, cloche); // (les jambes un peu avant le tube)
    const pousse = entre(u, P.bord[1] - 0.2, P.glisse[1] - 0.6, P.lache - 0.1, P.lache + 0.8), prend = entre(u, P.prend[0] - 0.35, P.prend[1] - 0.05, P.recule[0] - 0.05, P.pas[0] + 0.2);
    // (capte6) le haut vers le Y en deux temps : à chacun, les genoux plient puis poussent (elan) ; il se redresse entre les deux et une fois
    // le tube enfilé (droit : genoux presque tendus). Lance : accroupi, il pousse des jambes ; debout, tube contre la cuisse, il reprend
    // ses mains, plie encore (APPUI_B) et la pousse jusqu'à la caisse en avançant d'un grand pas ; sur la caisse, il pousse des jambes
    // (POUSSE) ; il la dépose en pliant (DEPOSE), puis se redresse, les deux mains encore dessous (m de bassin ; valeurs non validées)
    const elan = entre(u, P.repos[1] - 0.15, P.repos[1] + 0.35, P.haut[1] - 1.0, P.haut[1] - 0.1), enfile = entre(u, P.f1 - 0.25, P.f1 + 0.2, P.f2 - 0.35, P.f2 + 0.15);
    const droit = Math.max(entre(u, P.repos[0] - 0.4, P.repos[0], P.repos[1] - 0.15, P.repos[1] + 0.2), entre(u, P.f2 - 0.1, P.f2 + 0.3, P.baisse[0] - 0.2, P.baisse[0] + 0.2), entre(u, P.leve[1] - 0.3, P.leve[1], P.cale[1] - 1.5, P.cale[1] - 1));
    const appuiB = Math.min(lisse((u - P.cale[1] + 1.45) / 1.25), 1 - kLeve(u + 0.08)); // (il plie avant de repartir ; le bassin monte avec la lance, 0,08 s avant elle)
    const d1 = P.depose[1], cale = entre(u, P.bord[1] - 0.35, P.glisse[0] + 0.1, P.glisse[0] + 0.7, P.glisse[1]), dep = entre(u, P.depose[0] - 0.3, d1, d1 + 0.1, d1 + 0.6);
    const essai = entre(u, d1 + 0.45, d1 + 0.67, d1 + 0.7, d1 + 0.95); // (il appuie sur le tube posé : rien ne bouge)
    const accroupi = bas * (1 - haut);
    out.plein = true;
    out.plie = PLIE_PORTE * (1 - droit) + PLIE_POSE * tou + 0.07 * elan + 0.05 * enfile + (ACCROUPI - 0.015 * seg(u, P.charge)) * accroupi + APPUI_B * appuiB + POUSSE * cale + DEPOSE * dep + 0.03 * essai + 0.1 * prend;
    out.penche = 0.01 + 0.24 * pousse + 0.07 * essai + 0.17 * lisse(1.7 * bas) * (1 - haut) + 0.15 * tou + 0.16 * appuiB + 0.1 * entre(u, P.debout - 0.2, P.debout + 0.6, P.bord[1] - 1.1, P.bord[1] - 0.3); // (0,01 : jamais penché en arrière)
    out.dos = DOS + 0.07 * (1 - Math.max(kH, kV)) + 0.2 * Math.max(accroupi, pousse, prend, 0.8 * appuiB, 0.7 * tou);
    out.appris = APPRIS_T;
    // contrepoids : à l'opposé du tube jusqu'à ce que la lance soit au plancher, puis moins, tant qu'il tourne avec lui
    out.incline = u < P.lache ? 1.05 - 0.45 * seg(u, P.touche) - 0.05 * (1 - seg(u, P.approche)) - 0.6 * seg(u, [P.tourne[0] + 0.5, P.f2]) + 0.35 * accroupi - 0.8 * enfile : -0.5 * kV; // (accroupi : l'épaule gauche descend vers la main près de la tête)
    // regard : la lance jusqu'au plancher, le Y, la lance, le bord de la caisse, sa place ; le tube vide ; la porte
    out.regard.copy(creux); vise(u, -0.3, 0.6, point(s, 0.15, _r)); vise(u, P.tourne[0], P.tourne[0] + 0.7, point(s, longueur - 0.05, _r)); vise(u, P.f1 - 0.5, P.f1, creux);
    vise(u, P.f2 + 0.25, P.f2 + 0.75, point(s, 0.35, _r)); vise(u, P.bord[0] - 0.5, P.bord[0], _r.copy(L_BORD).lerp(lance, 0.5 * seg(u, P.glisse)));
    vise(u, P.depose[1] - 0.05, P.depose[1] + 0.3, creux); vise(u, d1 + 0.85, d1 + 1.15, lance); // (le tube tient dans le Y, puis sur la caisse)
    vise(u, P.lache + 0.5, P.lache + 0.95, point(sVide(u), M - 0.1, _r));
    // (avant de reculer, un coup d'œil derrière lui, par-dessus l'épaule droite, là où il va ; puis la porte)
    vise(u, P.recule[0] + 0.15, P.recule[0] + 0.35, derriere(u, _r)); if (porte) vise(u, P.porte[0] + 0.1, P.porte[0] + 0.8, porte);
    return out;
  }
  const K1F = [[F.baisse[0] + 0.55, F.baisse[0] + 1.25], [F.baisse[0] - 0.05, F.baisse[0] + 0.6]]; // (mains, la droite d'abord, puis la gauche : le tube file dedans pendant que la lance descend, jusqu'à ce qu'elles soient de part et d'autre du point d'équilibre)
  const _dl = V3();
  /** Fin du vidage (u : s depuis V.retour0) : tube vide, mains par-dessus. */
  function fin(u) {
    const s = sFin(borne(u / F.lache[1]) * F.lache[1]); out.hanche = 0;
    const hors = seg(u, [F.lache[0], F.lache[0] + 0.5]), lache = 1 - seg(u, [F.lache[0] + 0.42, F.lache[1]]), kf = seg(u, F.glisse), kb = [seg(u, [F.bord[0] + 0.15, F.bord[1]]), seg(u, [F.bord[0], F.bord[1] - 0.15])], k1 = [seg(u, K1F[0]), seg(u, K1F[1])]; // (k1 : l'une après l'autre, les mains glissent jusqu'au centre pendant qu'il se redresse)
    for (let i = 0; i < 2; i++) { // (la droite d'abord, puis la gauche ; le tube ne part que tenu à deux mains)
      const w = Math.min(seg(u, i ? F.prend : F.gauche), lache), d = mix(mix(mix(PR.caisseF[i], PR.bordF[i], kf), PR.solF[i], kb[i]), M + PR.finM[i], k1[i]);
      const g = 1 - 0.45 * Math.max(entre(u, F.bord[0], F.bord[0] + 0.2, F.bord[1] - 0.2, F.bord[1]), entre(u, K1F[i][0], K1F[i][0] + 0.15, K1F[i][1] - 0.15, K1F[i][1]));
      // la droite reste dessous d'un bout à l'autre : elle porte le tube et le pose, puis s'ouvre vers le bas (à droite de la
      // table, jamais entre le tube et la caisse) ; la gauche par-dessus
      main(i, s, d, i, 0.15, 0, w, g * w * (1 - hors), 0.075 + 0.045 * (1 - w));
      if (hors > 0) { // tube posé : la main s'ouvre, quitte le tube une seule fois et descend le long de la cuisse (avant : le bras relâché montait dans le vide, puis revenait près du tube ; places : valeurs non validées)
        placeFin(u, _pp); const c = _pp.cap, cote = i ? -0.27 : 0.27, m = mains[i];
        _dl.set(_pp.p.x + Math.cos(c) * cote + Math.sin(c) * 0.08, hanche.y - 0.2, _pp.p.z - Math.sin(c) * cote + Math.cos(c) * 0.08).sub(m.poignet).multiplyScalar(hors);
        _dl.y += (i ? -0.05 : 0.06) * Math.sin(Math.PI * hors); m.poignet.add(_dl); m.prise.point.add(_dl);
      } else { const leve = (i ? -0.04 : 0.04) * (1 - w); mains[i].poignet.y += leve; mains[i].prise.point.y += leve; }
    }
    const wP = Math.min(lisse((u + 0.7) / 0.7), 1 - lisse((u - F.lache[0]) / 0.6));
    // (capte6 : tube vide, une trentaine de livres : jambes peu pliées. capte7 : la lance descend, genoux qui plient et tronc penché ;
    // il se redresse, recule avec l'autre bout ; il plie avant de lever la lance, puis les jambes poussent ; il plie encore pour poser
    // la lance, puis l'autre bout ; valeurs non validées)
    const sol = entre(u, F.baisse[0], F.baisse[1] - 0.1, F.baisse[1], F.couche[0] + 0.25), tire = entre(u, F.couche[0] - 0.1, F.couche[0] + 0.4, F.couche[0] + 0.7, F.couche[0] + 1.3), elan = entre(u, F.leve - 0.55, F.leve + 0.1, F.leve + 0.35, F.plat - 0.35), recul = entre(u, F.couche[0] + 0.05, F.couche[0] + 0.75, F.leve - 0.4, F.leve + 0.1);
    const pousse = Math.min(lisse((u - F.glisse[0] + 0.5) / 0.6), 1 - lisse((u - F.glisse[0] - 0.4) / 1.2)), pose = 0.55 * seg(u, [F.lance[0] - 0.15, F.lance[1]]) + 0.45 * seg(u, F.droite);
    out.plein = false;
    out.plie = wP * (PLIE_PORTE + 0.075 * sol + 0.045 * recul + 0.1 * elan + 0.075 * pose);
    out.penche = wP * (0.01 + 0.22 * pousse + 0.17 * sol - 0.05 * tire + 0.13 * elan + 0.12 * pose);
    out.dos = DOS + 0.07 + 0.18 * Math.max(sol, pousse, pose, elan);
    out.appris = mix(APPRIS_T, 0.15, entre(u, F.bord[0], F.bord[1], F.sur - 0.6, F.lance[0]));
    out.incline = 0.35 * Math.max(sol, recul, elan);
    // (regard : le bord de la caisse, le plancher où il va poser la lance, le Y d'où il sort le tube, puis l'autre bout qu'il promène, la
    // lance qu'il lève, sa place sur la caisse, à gauche puis à droite)
    out.regard.copy(lance); vise(u, F.glisse[0] + 0.15, F.glisse[0] + 0.95, L_BORD); vise(u, F.bord[0] - 0.35, F.bord[0] + 0.15, point(s, 0.1, _r)); vise(u, F.bord[0] + 1.3, F.bord[0] + 1.8, F2); vise(u, F.baisse[1] + 0.05, F.couche[0] + 0.1, creux);
    vise(u, F.couche[0] + 0.7, F.couche[0] + 1.3, point(s, longueur - 0.6, _r)); vise(u, F.leve - 0.75, F.leve - 0.3, point(s, 0.15, _r)); vise(u, F.porte - 0.2, F.porte + 0.4, _r.copy(LA).addScaledVector(UA, 0.4)); vise(u, F.droite[0] - 0.25, F.droite[0] + 0.2, _r.copy(LA).addScaledVector(UA, M + 0.35));
    return out;
  }
  // Pieds écartés de côté, debout (part ajoutée à l'écart de l'arrêt : allure), et pied qui part le premier (0 : gauche) du côté où il va,
  // hors des pas réglés d'avance (pieds, plus bas)
  const DEPARTS = { plein: [[P.vers[0], 1]], fin: [[F.lache[1] - 0.3, 1]] };
  const premier = (nom, u) => { for (const [t, i] of DEPARTS[nom]) if (u >= t - 0.12 && u < t) return i; return -1; };
  const ecart = (nom, u) => (nom === 'fin' ? 0.35 : 0.7 * Math.max(1.3 * entre(u, 0.1, 0.6, P.lache, P.lache + 0.4), entre(u, P.vers[0], P.vers[0] + 0.4, P.pas[0], P.pas[0] + 0.4)));
  // Pas réglés d'avance (capte6) : de vrais pas, un à la fois, chacun fait en entier, pour que le corps aille avec le tube (avant : pieds
  // plantés, puis un pied resté loin derrière). [départ, durée (s), pied (0 : gauche), instant dont la place et le cap font la
  // pose, écart de côté, avance (m), pointe ouverte (rad)]. Valeurs réglées à l'œil, non validées.
  const PAS = {
    plein: [[1.0, 0.5, 0, P.touche[1], 0.1, 0.14, 0.15], [1.6, 0.5, 1, P.touche[1], 0.33, 0.14, 0.25], // pieds écartés, le gauche devant : la lance descend devant lui
      [P.tourne[0] + 0.02, 0.55, 1, P.tourne[0] + 0.85, 0.2, 0.0, 0.2], [P.tourne[0] + 0.65, 0.6, 0, P.tourne[0] + 1.15, 0.22, 0.0, 0.15], [P.tourne[0] + 1.35, 0.5, 1, P.repos[0], 0.2, 0.0, 0.2], // il avance sous le haut du tube, un pas de chaque pied
      [P.repos[1] + 0.05, 0.55, 1, P.f1 - 0.2, 0.2, 0.02, 0.2], [P.repos[1] + 0.8, 0.55, 0, P.f1, 0.2, 0.0, 0.15], [P.f1 - 0.1, 0.45, 1, P.f2, 0.22, 0.02, 0.2], // … et encore un, puis il s'avance en enfilant le haut
      [P.va[0] + 0.02, 0.55, 0, P.va[0] + 1.05, 0.2, 0.03, 0.2], [P.va[0] + 0.68, 0.55, 1, P.va[0] + 1.75, 0.2, 0.03, 0.2], [P.va[0] + 1.34, 0.55, 0, P.va[1], 0.2, 0.03, 0.4], [P.va[0] + 2.0, 0.52, 1, P.va[1], 0.2, 0.03, 0.4], // vers la lance, pieds sous lui, pointes ouvertes
      [REPLACE[0], 0.5, 0, REPLACE[0] + 0.72, 0.21, 0.03, 0.3], [REPLACE[0] + 0.52, 0.5, 1, P.bord[0], 0.21, 0.03, 0.35], [REPLACE[0] + 1.04, 0.42, 0, P.bord[0], 0.21, 0.03, 0.35], // debout, il replace ses pieds près de la lance, un à la fois
      [P.debout - 0.1, 0.58, 1, P.debout + 0.85, 0.2, 0.03, 0.1], [P.debout + 0.55, 0.55, 0, P.debout + 1.5, 0.21, 0.03, 0.1], [P.debout + 1.2, 0.55, 1, P.debout + 2.2, 0.19, 0, 0.1], [P.debout + 1.85, 0.55, 0, P.bord[1], 0.21, 0.02, 0.1], // il porte la lance sur la caisse
      [P.glisse[0] + 0.02, 0.48, 1, P.glisse[0] + 0.85, 0.22, 0, 0.1], [P.glisse[0] + 0.52, 0.45, 0, P.glisse[0] + 1.2, 0.2, 0, 0.1], [P.glisse[0] + 0.98, 0.45, 1, P.glisse[1] - 0.2, 0.22, 0, 0.1], [P.glisse[0] + 1.46, 0.45, 0, P.glisse[1], 0.22, 0, 0.1]],
    fin: [[F.glisse[0] + 0.02, 0.45, 0, F.glisse[0] + 0.75, 0.21, 0, 0.1], [F.glisse[0] + 0.48, 0.42, 1, F.glisse[0] + 1.1, 0.19, 0, 0.1], [F.glisse[0] + 0.92, 0.42, 0, F.glisse[1], 0.21, 0, 0.1],
      [F.glisse[1] - 0.2, 0.5, 1, F.bord[0] + 0.85, 0.2, 0, 0.1], [F.bord[0] + 0.62, 0.5, 0, F.bord[0] + 1.4, 0.2, 0, 0.1], [F.bord[0] + 1.2, 0.5, 1, F.bord[0] + 2.0, 0.2, 0, 0.1], [F.bord[0] + 1.8, 0.5, 0, F.bord[1], 0.2, 0, 0.1],
      [F.baisse[0] - 0.05, 0.55, 1, F.baisse[1], 0.22, -0.03, 0.15], [F.baisse[0] + 0.65, 0.55, 0, F.baisse[1], 0.22, 0.05, 0.1], // un pas en arrière, la lance descend
      [F.couche[0] + 0.1, 0.55, 0, F.couche[0] + 0.95, 0.22, 0.08, 0.1], [F.couche[0] + 0.75, 0.55, 1, F.couche[0] + 1.6, 0.2, 0.06, 0.1], [F.couche[0] + 1.4, 0.55, 0, F.couche[0] + 2.3, 0.2, 0.06, 0.1], [F.couche[0] + 2.05, 0.55, 1, F.pivot, 0.22, 0.05, 0.1], [F.couche[0] + 2.7, 0.5, 0, F.pivot, 0.25, 0.09, 0.15], // il tire le tube hors du Y, puis recule en tournant autour de la lance, face au tube
      [F.porte + 0.05, 0.52, 1, F.porte + 1.05, 0.2, 0, 0.1], [F.porte + 0.67, 0.52, 0, F.porte + 1.7, 0.2, 0, 0.1], [F.porte + 1.29, 0.52, 1, F.porte + 2.35, 0.2, 0, 0.1], [F.porte + 1.91, 0.52, 0, F.sur, 0.22, 0, 0.1], [F.porte + 2.53, 0.5, 1, F.sur, 0.22, 0, 0.1]], // il va à la caisse et se tourne avec ses pieds
  };
  const TENU = { plein: [0.95, P.vers[0] - 0.05], fin: [F.glisse[0], F.lache[1] - 0.2] }; // (de… à… : le reste du temps, allure)
  const LEVE_P = 0.07, POIDS_P = 0.3, POIDS_MAX = 0.045; // (m, pied levé ; part du chemin vers le pied posé que fait le bassin pendant un pas, et m au plus)
  const depP = [0, 1].map(() => ({ x: 0, z: 0, yaw: 0, h: null, r: 0 })), _pp = { p: V3(), cap: 0 }, _o = { x: 0, z: 0, yaw: 0, q: -1 };
  let precP = null, precT = null; // (geste tenu, et son dernier instant)
  const placeA = (nom, u, o) => (nom === 'fin' ? placeFin(u, o) : placePlein(u, tables.qa, o));
  const poseDe = (nom, i, tr, cote, av, ouvre, o) => {
    placeA(nom, tr, _pp); const c = _pp.cap, s = i ? -1 : 1, fx = Math.sin(c), fz = Math.cos(c);
    o.x = _pp.p.x + fz * s * cote + fx * av; o.z = _pp.p.z - fx * s * cote + fz * av; o.yaw = c + s * ouvre; return o;
  };
  const posesP = {};
  /** Place du pied i à u : { x, z, yaw, q (avancement du pas, −1 : posé) }. */
  function piedA(nom, i, u, o) {
    if (!posesP[nom]) posesP[nom] = PAS[nom].map((S) => poseDe(nom, S[2], S[3], S[4], S[5], S[6], {}));
    let x = depP[i].x, z = depP[i].z, yaw = depP[i].yaw; o.q = -1;
    for (let n = 0; n < PAS[nom].length; n++) {
      const S = PAS[nom][n], A = posesP[nom][n]; if (S[2] !== i || u < S[0]) continue;
      if (u >= S[0] + S[1]) { x = A.x; z = A.z; yaw = A.yaw; continue; }
      const q = (u - S[0]) / S[1], w = lisse(q); o.x = mix(x, A.x, w); o.z = mix(z, A.z, w); o.yaw = angle(yaw, A.yaw, w); o.q = q; return o;
    }
    o.x = x; o.z = z; o.yaw = yaw; return o;
  }
  /** Pieds et bassin aux pas réglés, au lieu d'allure (al : son état, tenu à jour : la marche repart de là ; p, cap, d : place, cap et pas
   *  faits de l'aide-foreur ; sol(x, z)). Renvoie faux hors de ces pas : l'appelant fait allure. */
  function pieds(nom, u, al, p, cap, d, sol) {
    if (!nom || u < TENU[nom][0] || u >= TENU[nom][1]) { precP = null; return false; }
    if (!al._pas) allure(p, cap, d, 0, sol, al, null, 0);
    const S = al._pas, suite = S.t !== null && al.t >= S.t && al.t - S.t < 0.25;
    if (precP !== nom || !suite || al.t < precT) for (let i = 0; i < 2; i++) {
      const D = depP[i], Q = S.pieds[i];
      if (suite && u - TENU[nom][0] < 0.25) { D.x = Q.x; D.z = Q.z; D.yaw = Q.yaw; D.h = al.pieds[i].y; D.r = al.roule ? al.roule[i] : 0; }
      else { poseDe(nom, i, TENU[nom][0] + 0.3, 0.2, 0, 0.1, D); D.h = null; D.r = 0; }
    }
    precP = nom; precT = al.t;
    if (!al.roule) { al.roule = [0, 0]; al.orteils = [0, 0]; }
    const kr = lisse((u - TENU[nom][0]) / 0.15), dt = al.t - S.t, cont = S.t !== null && dt > 0 && dt < 0.25;
    al.centre.set(p.x, 0, p.z);
    for (let i = 0; i < 2; i++) {
      const o = piedA(nom, i, u, _o), Q = S.pieds[i], h = sol(o.x, o.z);
      let y = h + CHEVILLE + (o.q > 0 ? LEVE_P * Math.sin(Math.PI * o.q) : 0);
      if (kr < 1 && depP[i].h !== null) y = mix(depP[i].h, y, kr); // (pied encore levé ou incliné à l'arrivée : il se pose)
      al.pieds[i].set(o.x, y, o.z); al.roule[i] = depP[i].r * (1 - kr); al.orteils[i] = 0; al.capPieds[i] = o.yaw;
      if (al.atterrit) { al.atterrit[i].q = -1; al.atterrit[i].s = -1; al.atterrit[i].qa = 0; }
      Object.assign(Q, { x: o.x, z: o.z, yaw: o.yaw, mode: 0, fini: false, desc: false, plan: null, ox: 0, oz: 0, oyaw: 0, cx: 0, cz: 0, hs: h, hy: y, by0: y, bx: undefined, jx: undefined, pA: undefined, niv: undefined, gele: false, th: 0 });
      if (dt !== 0) for (const [r, X, Y, Z] of [[Q.s, o.x, 0, o.z], [Q.h, 0, y, 0], [Q.r, al.roule[i], 0, 0]]) {
        r.v.set(0, 0, 0); if (cont && r.ok) r.v.set(X, Y, Z).sub(r.x).divideScalar(dt); r.x.set(X, Y, Z); r.c.copy(r.x); r.ok = true;
      }
    }
    // (le poids passe franchement sur le pied posé, un peu avant que l'autre ne se lève, et revient quand il est posé)
    for (const G of PAS[nom]) {
      const w = entre(u, G[0] - 0.3, G[0] + 0.14, G[0] + G[1] - 0.3, G[0] + G[1] + 0.16); if (w <= 0) continue;
      const a = al.pieds[1 - G[2]], x = (a.x - p.x) * POIDS_P, z = (a.z - p.z) * POIDS_P, l = Math.hypot(x, z), k = w * Math.min(1, POIDS_MAX / Math.max(l, 1e-6));
      al.centre.x += x * k; al.centre.z += z * k;
    }
    Object.assign(S, { px: p.x, pz: p.z, t: al.t, d, cap, dd: 0, dcap: 0, virage: 0, arret: 0, rejoint: -1, rapport: 1, cont: true });
    Object.assign(al, { bob: 0, kgenou: 0, bascule: 0, marche: 0, lateral: 0, lacet: 0, ampleur: 0, virage: 0, penteVirage: 0, avance: 0, elan: 0 });
    return true;
  }
  /** Tenue à la table portée dans pose (personnage.js) : elle remplace celle du portage et la rejoint aux deux bouts ; w : sa
   *  part. (fin du vidage : genoux et penché passent par vidage-carotte.js, poser) */
  function tenue(pose, w) {
    if (out.plein) { pose.plie = out.plie; pose.penchePlus = out.penche; }
    pose.pencheMax = mix(0.6, out.dos, w); pose.tourneMax = mix(0.45, mix(0.2, TORSION, Math.abs(out.hanche)), w);
    pose.appris = (pose.appris ?? 1) * mix(1, out.appris, w);
    pose.inclineLat = contrepoids(out.incline); pose.tournePlus = out.plein ? -TORSION_TOU * out.tou : 0;
    // (en marchant à petits pas sous la charge, les genoux restent pliés : personnage.js y efface plie, rendu ici par bob)
    if (pose.balance) pose.balance.bob = -out.plie * lisse(1.4 * (pose.balance.marche || 0));
  }
  const pose = (s, c, q) => { tube(s, _l, _u); c.copy(_l).addScaledVector(_u, M); q.setFromUnitVectors(UX, _u); return c; };
  return { P, F, tube, pose, sPlein, sVide, sFin, placePlein, placeFin, pas, depart: (q) => { tables.qa = q; }, plein, fin, tenue, partHanche, premier, ecart, pieds, Q_FIN, CAP_FIN, Q_PLACE, CAP_PLACE, C_PLACE };
}
