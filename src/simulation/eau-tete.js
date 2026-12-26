// L'eau de forage (drilling fluid) dans la vue « Tête » de la coupe du trou (tete-carottier.js) : elle remplit tout le
// vide entre les pièces, des tiges jusqu'à l'espace entre les deux tubes.
//
// Demandes de François : « améliore le visuel de l'eau, on doit bien voir par où il coule » (2026-12-17) ; « reproduis le
// visuel de la vidéo Fordia, adapté au jeu » (2026-12-20) ; « améliore animation de l'eau qui circule a aussi aspect
// éducatif » (2026-12-21).
//
// Ce qu'on voit :
//   - l'eau, coupée dans le plan de coupe, pleine et bleue, plus foncée là où elle est épaisse derrière le plan (on suit
//     le regard dans l'eau jusqu'à la première paroi : elle garde son volume quand la caméra tourne autour) ;
//   - de fines traînées et des bulles portées par le courant, qui dorment dans les recoins où l'eau ne passe pas ;
//   - quelques flèches douces, qui avancent avec l'eau et se séparent en deux autour de la lance ;
//   - un front lumineux qui fait tout le trajet en 6 s environ, de l'entrée à la sortie, puis recommence ;
//   - un voile d'eau devant les pièces rondes (boîtier, tube intérieur) derrière le verre : l'eau passe tout autour.
// Eau arrêtée (soupapes fermées, bille sur la bague indicatrice) : flèches serrées contre l'obstacle, bleu plus dense, onde
// de pression ; derrière l'obstacle, l'eau dort (eau-dort.js : une nappe bleu gris, derrière les pièces, toujours là ; pompe
// arrêtée, on ne voit plus qu'elle).
// L'écoulement (trajet, vitesses) vient de eau-champ.js, d'après les profils des pièces du catalogue (heads.js). Couleurs,
// vitesses et tailles : valeurs non validées, réglées à l'œil.
import * as THREE from 'three';
import { champEau } from './eau-champ.js';
import { profilLance } from '../models/epiroc-ith/heads.js';
import { COULEURS_EAU, GLSL_EAU, BOUCLE_EAU, debitVu } from './eau-forage.js';
import { creerEauDort } from './eau-dort.js';
import { GOUTTE } from './eau-front.js';

const mix = (a, b, k) => a + (b - a) * k;
const lisse = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const entre = (k, a, b) => lisse((k - a) / (b - a));
const PERIODE = 0.3; // s : période de base (uT revient à 0 tous les 2000 PERIODE : tout ce qui bouge s'y divise)
const DUREE = 5.4; // s : de l'entrée (au-dessus de la lance) à la sortie (haut du tube intérieur), débit plein
const PAS_FLECHES = 2; // périodes entre deux flèches
const SERRE = 5; // tassement devant un obstacle : flèches et traînées serrées, de plus en plus près de lui

/** Étapes du trajet de l'eau, dans l'ordre (« suis la goutte », eau-etapes.js) : id, ce que fait l'eau en anglais, puis en français.
 *  (L'eau entre dans la tête par les ouvertures du corps supérieur, au-dessus de l'épaulement, pas « par les verrous ».) */
export const ETAPES_EAU = [
  ['tiges', 'Down the rods', 'dans les tiges'],
  ['lance', 'Around the spearhead', 'autour de la lance'],
  ['douille', 'Past the latch retracting case', 'le long de la douille de rétraction'],
  ['fenetres', 'Into the upper latch body', 'par les ouvertures du corps supérieur'],
  ['corps', 'Down the upper latch body', 'dans le corps supérieur'],
  ['indicatrice', 'Through the indicator bushing', 'par la bague indicatrice'],
  ['bille', 'Around the ball', 'autour de la bille'],
  ['trous', 'Out of the lower latch body', 'par les 4 trous du corps inférieur'],
  ['soupapes', 'Past the open shut-off valves', 'le long des soupapes ouvertes'],
  ['tubes', 'Between the two tubes', 'entre les deux tubes'],
];

/** Les mêmes étapes, en cinq arrêts (chapitre 4, eau-etapes.js) : étape où l'étiquette se pose, ce que fait l'eau, en anglais puis en
 *  français. */
export const ARRETS_EAU = [
  ['tiges', 'Down the rods', 'dans les tiges'],
  ['douille', 'Around the head', 'autour de la tête'],
  ['fenetres', 'In through the upper latch body', 'par les ouvertures du corps supérieur'],
  ['indicatrice', 'Through the bushing, past the ball', 'par la bague, autour de la bille'],
  ['soupapes', 'Out, then between the two tubes', 'elle ressort, puis descend entre les deux tubes'],
];

/**
 * Pièces pleines dans le demi-plan de coupe (repère de la tête : x = 0 au bas du bouchon, lance vers +x), d'après les
 * profils de heads.js (en D) et le train refait par creerTete. C : cotes (m) mesurées sur les pièces par creerTete.
 */
export function vuidesTete(C) {
  if (C.vuides) return C.vuides(C); // tête aux cotes des planches (tete-vraie.js)
  const { D } = C, d = (pts) => pts.map(([x, r]) => [x * D, r * D]);
  const lb0 = C.corpsBas / D, lb1 = lb0 + 1.7, u0 = lb1 + 0.43, lw0 = u0 + 1.45, lw1 = u0 + 2.95, u1 = u0 + 3.25;
  const rc1 = u1 + 0.75, b0 = rc1 - 0.55, b1 = rc1 + 0.62, t = b1 + 0.95, sh = C.epaule / D;
  /** Contour d'une pièce de la pile ; soupapes (les larges, parmi les premières) : bord rond, comme elles sont dessinées
   *  (un bord carré laissait des carrés noirs dans l'eau autour d'elles). */
  const boite = ([a, b, r], i) => {
    if (!(i < 4) || r < 0.4 * D) return [[a, 0], [a, r], [b, r], [b, 0]];
    const k = (b - a) / 2, m = (a + b) / 2;
    return [[a, 0], ...Array.from({ length: 13 }, (_, j) => { const t = Math.PI * (1 - j / 12); return [m + k * Math.cos(t), r - k + k * Math.sin(t)]; }), [b, 0]];
  };
  const H = 2 * D; // plus haut que la grille
  const al = C.rAlesage / D, tr = C.rTrou / D; // alésage autour de la bille, trou de la bague indicatrice (tete-bille.js)
  const xA = -1, xB = C.lance + 1;
  const bille = Array.from({ length: 33 }, (_, i) => { const a = (Math.PI * i) / 32; return [C.bille + C.rBille * Math.cos(a), C.rBille * Math.sin(a)]; });
  const solides = [
    // tiges, raccord de verrouillage, logement des verrous, raccord adaptateur, bague d'appui, tube extérieur
    [[xA, H], [xA, C.otI], [C.bague0, C.otI], [C.bague0, C.epaule * 0.9], [C.bague1, C.epaule * 0.9], [C.bague1, C.rodI], [C.logement0 - 0.003, C.rodI], [C.logement0, C.rLogement],
      [C.logement1, C.rLogement], [C.logement1, C.rRaccord], [C.raccord1, C.rRaccord], [C.raccord1, C.rodI], [xB, C.rodI], [xB, H]],
    // lance et sa base
    d([[b0, 0], [b0, 0.47], [rc1, 0.47], [rc1 + 0.02, 0.5], [rc1 + 0.14, 0.5], [rc1 + 0.4, 0.32], [b1, 0.3], ...profilLance(D).map(([r, u]) => [b1 + u, r])]),
    d([[lw1, 0.36], [lw1, 0.52], [rc1, 0.52], [rc1, 0.465], [u1, 0.465], [u1, 0.36]]), // douille et haut du corps supérieur, au-dessus des fenêtres
    d([[u0 - 0.03, 0.36], [u0 - 0.03, 0.44], [u0, 0.475], [lw0, 0.475], [lw0, 0.36]]), // corps supérieur, sous les fenêtres
    d([[lw0 - 0.1, 0], [lw0 - 0.1, 0.27], [lw1 - 0.4, 0.27], [lw1 - 0.1, 0.12], [lw1 - 0.1, 0]]), // piston
    d([[u0 + 0.32, 0], [u0 + 0.32, 0.07], [u0 + 0.45, 0.07], [u0 + 0.45, 0.25], [u0 + 0.6, 0.25], [u0 + 0.6, 0.14], [u0 + 1.1, 0.14], [u0 + 1.1, 0]]), // vis et guide du ressort
    d([[lb1 - 0.02, 0.42], [lb1 - 0.02, sh - 0.06], [lb1 + 0.06, sh], [lb1 + 0.4, sh], [lb1 + 0.43, sh - 0.03], [lb1 + 0.43, 0.42]]), // épaulement
    // corps inférieur : au-dessus de ses trous d'eau, avec la bague indicatrice ; puis dessous, avec la broche
    d([[lb0 + 0.625, al], [lb0 + 0.625, 0.46], [lb1 - 0.35, 0.46], [lb1 - 0.3, 0.42], [lb1 + 0.02, 0.43], [lb1 + 0.02, 0.36], [lb1 + 0.42, 0.36], [lb1 + 0.42, al], [lb1 + 0.12, al], [lb1 + 0.12, tr], [lb1 - 0.2, tr], [lb1 - 0.2, al]]),
    d([[lb0, 0], [lb0, 0.4], [lb0 + 0.06, 0.46], [lb0 + 0.475, 0.46], [lb0 + 0.475, 0.1975], [lb0 + 0.445, 0.16], [lb0 + 0.7, 0.16], [lb0 + 0.75, 0.12], [lb0 + 0.75, 0]]),
    bille,
    ...C.pile.map(boite), // contre-écrou, soupapes, rondelles, butée, broche
    // boîtier des roulements, bouchon, tube intérieur
    [[xA, 0], [xA, C.itO], [0, C.itO], [0, C.rBouchon - 0.03 * D], [0.03 * D, C.rBouchon], [C.bouchon - 0.06 * D, C.rBouchon], [C.bouchon, C.rBouchon - 0.03 * D], [C.bouchon + 0.04 * D, 0.5 * D], [C.boitier - 0.05 * D, 0.5 * D], [C.boitier, 0.45 * D], [C.boitier, 0]],
  ];
  return {
    solides,
    barrages: [[C.bague1 - 0.02 * D, C.bague1 + 0.05 * D, 0.42 * D, 0.6 * D]], // épaulement posé sur la bague d'appui : rien ne passe
    freins: [[(u0 + 0.6) * D, (lw0 - 0.1) * D, 0, 0.255 * D, 0.02]], // ressort du piston
    // points des étapes (x, r)
    points: {
      tiges: [(t + 0.45) * D, 0.3 * D], lance: [(b1 + 0.3) * D, 0.36 * D], douille: [(rc1 - 0.45) * D, 0.53 * D], fenetres: [(lw1 - 0.25) * D, 0.44 * D],
      corps: [(lw0 - 0.55) * D, 0.31 * D], indicatrice: [(lb1 - 0.04) * D, 0.07 * D], bille: [C.bille, (C.rBille + C.rAlesage) / 2], trous: [(lb0 + 0.55) * D, 0.4 * D],
      soupapes: [(C.pileBas + C.pileHaut) / 2, 0.51 * D], tubes: [-0.02, (C.itO + C.otI) / 2],
    },
    bute: [(lb1 + 0.47) * D, 0.53 * D], // contre l'épaulement, qui ferme le tour de la tête
  };
}

// ---------------------------------------------------------------- programmes
const GLSL_CHAMP = `
uniform sampler2D uChamp;
uniform vec4 uGrille;
uniform vec3 uDroite;
uniform vec2 uPentes;
// d (m), tau (s), v, vie au point q = (x, r) ; au-delà des bouts de la grille : passage droit, prolongé
vec4 champ(vec2 q) {
  float a = uGrille.x + 4.0 * uGrille.y, b = uGrille.x + (uGrille.z - 4.0) * uGrille.y, x = clamp(q.x, a, b);
  vec4 c = texture2D(uChamp, vec2((x - uGrille.x) / (uGrille.y * uGrille.z), q.y / (uGrille.y * uGrille.w)));
  c.x *= 0.01;
  c.y += uDroite.x - uDroite.y * (x - uDroite.z) - max(q.x - b, 0.0) * uPentes.x + max(a - q.x, 0.0) * uPentes.y;
  return c;
}
float paroi(vec2 q) {
  return texture2D(uChamp, vec2((clamp(q.x, uGrille.x + 4.0 * uGrille.y, uGrille.x + (uGrille.z - 4.0) * uGrille.y) - uGrille.x) / (uGrille.y * uGrille.z), q.y / (uGrille.y * uGrille.w))).x * 0.01;
}
`;
const GLSL_TRAJET = `
uniform highp sampler2D uTrajet;
uniform vec3 uBouts;
// x, r, largeur, vitesse au temps t du trajet ; prolongé en ligne droite
vec4 trajet(float t) {
  float f = clamp((t - uBouts.x) / (uBouts.y - uBouts.x), 0.0, 1.0) * (uBouts.z - 1.0), i = min(floor(f), uBouts.z - 2.0);
  vec4 c = mix(texelFetch(uTrajet, ivec2(int(i), 0), 0), texelFetch(uTrajet, ivec2(int(i) + 1, 0), 0), f - i);
  c.x += max(uBouts.x - t, 0.0) * c.w - max(t - uBouts.y, 0.0) * c.w;
  return c;
}
`;
const UNIFORMES = `uniform float uT;
uniform float uTG; // où en est la goutte (la lueur du front) : l'heure de l'eau, ou l'avance du chapitre 4
uniform float uTemps;
uniform float uPeriode;
uniform float uTrainees;
uniform float uOpacite;
uniform float uNappe;
uniform float uPale;
uniform float uCoupure;
uniform float uCoupureA;
uniform float uDort;
uniform float uTasse;
uniform float uTasseL;
uniform float uPx;
uniform float uMinPx;
uniform float uFront;
uniform float uRayon;
uniform float uRMax;
uniform vec2 uCreux;
uniform vec3 uBleu;
uniform vec3 uBleuVif;
uniform vec3 uBleuDense;
uniform vec3 uBleuClair;
uniform vec3 uBleuProfond;
uniform vec3 uBleuBord;
`;

function programmeNappe(voile, pas) {
  return {
    vertexShader: `varying vec3 vP;
varying vec3 vOeil;
varying vec3 vN;
void main() {
  vP = position;
  vOeil = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
  vN = normal;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
    fragmentShader: `${UNIFORMES}${GLSL_CHAMP}${GLSL_TRAJET}${GLSL_EAU}
varying vec3 vP;
varying vec3 vOeil;
varying vec3 vN;
void main() {
  vec3 p = vP;
  float r = length(p.yz);
  vec4 c = champ(vec2(p.x, r));
  // tube vide : la bille est au-dessus de la bague indicatrice ; sa place habituelle, dessous, est pleine d'eau
  float creux = uCreux.y > 0.0 ? uCreux.y + 2.0 * uGrille.y - length(vec2(p.x - uCreux.x, r)) : -1.0;
  if (creux > 0.0) { c.x = max(c.x, creux); c.y = max(c.y, uCoupure + 0.01); c.w = 0.0; }
  float tau = c.y, vie = c.w;
  vec4 tr = trajet(tau);
  vec3 ddx = dFdx(p), ddy = dFdy(p);
  float parPx = 0.5 * (length(ddx) + length(ddy)); // m par pixel
  float largPx = tr.z / parPx; // largeur du passage, en pixels
  // passage plus mince que uMinPx à l'écran (vue de loin) : élargi un peu sur l'acier, pour qu'on le voie
  float plus = 0.5 * max(uMinPx - largPx, 0.0) * parPx * smoothstep(0.15, 0.5, vie);
  float d = min(c.x, uRMax - r);
  float couv = ${voile ? '1.0' : 'clamp((d + plus) / parPx + 0.5, 0.0, 1.0)'};
  if (couv < 0.004) discard;
  vec3 dir = normalize(p - vOeil);
  // épaisseur d'eau derrière ce point, jusqu'à la première paroi (en rayons du passage)
  float ep = 0.0, vu = 1.0;
${voile ? '  ep = 0.25;' : `  float t = 0.0, dt = 0.035 * uRayon;
  for (int k = 0; k < ${pas}; k++) {
    vec3 q = p + dir * (t + 0.5 * dt);
    float pq = paroi(vec2(q.x, length(q.yz))); if (uCreux.y > 0.0) pq = max(pq, uCreux.y + 2.0 * uGrille.y - length(q - vec3(uCreux.x, 0.0, 0.0))); // (rien autour du creux de la bille)
    vu *= smoothstep(-0.6, 0.4, pq / uGrille.y);
    ep += dt * vu;
    t += dt;
    dt *= ${(pas > 9 ? 1.24 : 1.42).toFixed(2)};
  }
  ep /= uRayon;`}
  float prof = 1.0 - exp(-2.1 * ep);
  // eau arrêtée : plus dense près de l'obstacle, onde de pression qui recule
  float s = clamp((tau - (uCoupure - uTasseL)) / uTasseL, 0.0, 1.0);
  float dense = uTasse * (0.35 + 0.65 * s);
  float phase = uT - tau - uTasse * uTasseL * ${SERRE}.0 * s * s;
  ${voile ? 'float va = atan(p.y, abs(p.z)) * 0.62 + 4.0, vv = va;' : 'float va = sqrt(max(c.z, 0.0)), vv = p.y < 0.0 ? -va : va;'} // place en travers du courant (voile : autour de l'axe) ; va : sans le saut de signe à l'axe
  float parS = max(length(vec2(dFdx(tau), dFdy(tau))), 1e-7), parV = max(length(vec2(dFdx(va), dFdy(va))), 1e-6); // tau et vv par pixel
  float net = 1.0 - smoothstep(0.05, 0.16, parS / uPeriode); // vue de très loin : l'eau seule
  // traînées : deux finesses, portées par le courant ; une troisième, plus profonde (elle glisse derrière quand on tourne)
  float large = smoothstep(6.0, 26.0, largPx / uPx);
  float f1 = bruitE(vec2(vv * 6.0 + 3.0, phase / (1.25 * uPeriode)), 1600.0), f2 = bruitE(vec2(vv * 15.0 + 41.0, phase / (0.5 * uPeriode)), 4000.0);
  float fil = smoothstep(0.52, 0.98, 0.62 * f1 + 0.48 * f2) * (1.0 - smoothstep(0.25, 0.6, 15.0 * parV));
  float ombre = 1.0 - smoothstep(0.05, 0.5, 0.6 * f1 + 0.4 * f2);
${voile || pas <= 9 ? '  float fond = 0.0;' : `  vec3 q1 = p + dir * 0.3 * uRayon;
  vec4 c1 = champ(vec2(q1.x, length(q1.yz)));
  float fond = smoothstep(0.0, 0.0012, c1.x) * smoothstep(0.55, 0.95, bruitE(vec2(c1.z * 9.0 + 71.0, (uT - c1.y - uTasse * uTasseL * ${SERRE}.0 * s * s) / (0.8 * uPeriode)), 2500.0)) * (1.0 - smoothstep(0.25, 0.6, 9.0 * parV));`}
  float dort = step(uCoupure, tau) * (1.0 - uCoupureA);
  float coule = vie * net * uTrainees * (1.0 - 0.75 * uTasse) * (1.0 - dort);
  // bulles : rondes à l'écran, une case sur trois
  vec2 cb = vec2(vv * 5.0, phase / (0.8 * uPeriode)), ib = floor(cb), nb = vec2(ib.x, mod(ib.y, 2500.0));
  vec2 hb = vec2(hacheE(nb + vec2(5.0, 0.0)), hacheE(nb + vec2(19.0, 7.0)));
  vec2 eb = (cb - ib - (0.3 + 0.4 * hb)) * vec2(1.0 / (5.0 * parV), 0.8 * uPeriode / (parS * (1.0 + 10.0 * uTasse * s))); // écart, en pixels (l'eau tassée est comprimée : phase y va plus vite que tau)
  float rb = (1.0 + 1.6 * hb.x * hb.y) * uPx;
  float bulle = step(0.62, hacheE(nb + vec2(3.0, 0.5))) * (1.0 - smoothstep(rb - 0.7 * uPx, rb + 0.7 * uPx, length(eb))) * smoothstep(20.0, 50.0, largPx / uPx);
  // front lumineux : fait le trajet, puis recommence
  // (il traîne un peu contre les parois : sa pointe est ronde)
  float ecart = ${voile ? '0.0' : '1.0 - min(d / (0.62 * tr.z), 1.0)'}, retard = 0.30 * ecart * ecart;
  float g = fract((uTG - tau - retard) / (${BOUCLE_EAU}.0 * uPeriode));
  float front = uFront * vie * exp(-9.0 * g) * smoothstep(0.0, 0.05, g) * (mix(1.15, 0.62, smoothstep(14.0, 70.0, largPx / uPx)) - 0.16 * smoothstep(80.0, 200.0, largPx / uPx)); // (de tout près : moins fort, l'eau reste bleue)
  // relief doux : l'eau bombe un peu contre les parois ; lampe en haut à gauche
  vec2 q0 = vec2(p.x, r), hx = vec2(uGrille.y, 0.0), hr = hx.yx; // pente lue dans la carte (une maille de part et d'autre), pas d'un bloc de 2 × 2 pixels à l'autre
  vec2 gd = vec2(paroi(q0 + hx) - paroi(q0 - hx), sign(p.y) * (paroi(q0 + hr) - paroi(q0 - hr))) / (2.0 * uGrille.y);
  float pn = length(gd);
  gd /= max(length(gd), 1e-9);
  float bombe = (1.0 - smoothstep(0.0, min(0.42 * tr.z, 0.0042), d)) * smoothstep(0.25, 0.9, pn);
  vec3 n = normalize(vec3(-gd * bombe * 0.95, 1.0));
  float lum = dot(n, vec3(-0.22, 0.72, 0.66));
  float eclat = smoothstep(0.86, 1.0, lum) * bombe;
  vec3 col = mix(uBleuClair, uBleuProfond, prof);
  col = mix(col, uBleuDense, 0.9 * dense * (1.0 - dort));
  col = mix(col, vec3(dot(col, vec3(0.3, 0.5, 0.2))) * vec3(0.55, 0.75, 0.9), 0.65 * dort);
  col *= 0.86 + 0.3 * lum - 0.12 * ombre * coule;
  col = mix(col, uBleuVif, clamp((0.34 * fil + 0.2 * fond) * coule + 0.30 * eclat + 0.6 * bulle * net + 0.55 * front, 0.0, 0.95));
  float onde = uTasse * s * (0.5 + 0.5 * sin(6.28318 * ((uCoupure - tau) / (0.22 * uTasseL) + uTemps * 0.9)));
  col = mix(col, uBleuVif, 0.34 * onde * onde * onde);
  // obstacle : trait clair où l'eau bute
  float bute = uTasse * step(tau, uCoupure) * (1.0 - smoothstep(1.5 * uPx * parS, 5.0 * uPx * parS, uCoupure - tau)) * smoothstep(0.1, 0.4, vie);
  col = mix(col, uBleuVif, 0.9 * bute);
  float a = mix(0.62, 0.93, prof) + 0.25 * dense + 0.2 * front + 0.2 * fil * coule;
  ${voile ? `// voile devant une pièce ronde : presque rien de face, plus dense au bord ; ce sont les traînées et le front qu'on voit
  float face = abs(dot(normalize(vN), dir));
  a = mix(0.42, 0.10, smoothstep(0.1, 0.75, face)) + 0.34 * front + (0.16 * fil + 0.22 * bulle) * coule + 0.12 * dense;` : ''}
  a = min(a * (uNappe / 0.5), 0.98) * couv * (1.0 - uPale) * mix(1.0, max(uCoupureA, uDort), step(uCoupure, tau)) * uOpacite;
  if (a < 0.004) discard;
  gl_FragColor = vec4(col, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  };
}

const FLECHE = {
  vertexShader: `${UNIFORMES}${GLSL_TRAJET}
attribute vec2 aFl;
uniform float uButeF; // (les flèches s'arrêtent devant la bille ; l'eau, elle, la touche)
uniform float uDebut;
uniform float uPas;
uniform float uCoule; // (flèche blanche : l'eau coule)
uniform vec2 uEcran;
uniform vec2 uTaille;
uniform vec2 uSepare;
uniform vec2 uCache;
uniform vec2 uLueur;
uniform float uAvant;
uniform vec2 uPlan; // d'un bout à l'autre des verrous : dans le plan de coupe, donc derrière leur face
uniform vec4 uCede; // là où l'eau passe à côté d'eux : pas de flèche
varying float vLueur;
varying vec2 vQ;
varying float vA;
varying float vFront;
vec3 lieu(float t, out float larg) {
  vec4 c = trajet(t);
  float k = 1.0 - smoothstep(uSepare.x, uSepare.y, c.x); // dans les tiges, au-dessus de la lance : au milieu ; puis de chaque côté
  larg = mix(1.5 * uRayon, c.z, k);
  return vec3(c.x, aFl.y * c.y * k, 0.0);
}
vec2 ecran(vec3 p) { vec4 c = projectionMatrix * modelViewMatrix * vec4(p, 1.0); return c.xy / max(c.w, 1e-6) * 0.5 * uEcran; }
void main() {
  vLueur = step(aFl.x, -0.5);
  float e = uDebut + uPas * (aFl.x + fract(uT / uPas)), t = e, a = uButeF - uTasseL, h = ${SERRE}.0 * uTasse / uTasseL;
  if (h > 1e-4 && e > a) t = a + (sqrt(1.0 + 4.0 * h * (e - a)) - 1.0) / (2.0 * h); // flèches serrées contre l'obstacle
  // lueur du front : un tour en BOUCLE_EAU périodes, de l'entrée à la sortie
  if (vLueur > 0.5) t = uLueur.x + mod(uTG - uLueur.x - 0.25, ${BOUCLE_EAU}.0 * uPeriode);
  float w, w1, w2;
  vec3 p = lieu(t, w), p1 = lieu(t - 0.05, w1), p2 = lieu(t + 0.05, w2);
  vec4 c = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  vec2 s0 = ecran(p), dir = ecran(p2) - ecran(p1);
  dir = length(dir) > 1e-3 ? normalize(dir) : vec2(1.0, 0.0);
  float larg = length(ecran(p + vec3(0.0, w, 0.0)) - s0); // largeur du passage, en pixels (à peu près)
  float g = fract((uTG - t) / (${BOUCLE_EAU}.0 * uPeriode));
  vFront = uFront * exp(-7.0 * g);
  float demi = clamp(0.40 * larg, uTaille.x * uPx, uTaille.y * uPx) * (1.0 + 0.18 * vFront);
  if (vLueur > 0.5) demi = clamp(0.8 * larg, 2.0 * uTaille.x * uPx, 1.7 * uTaille.y * uPx);
  vQ = position.xy;
  vec2 o = position.x * dir * demi * 1.7 + position.y * vec2(-dir.y, dir.x) * demi;
  // un peu en avant du plan de coupe : le bord des pièces rondes voisines ne la rogne pas, une pièce fermée la cache
  vec4 v = modelViewMatrix * vec4(p, 1.0);
  v.xyz -= normalize(v.xyz) * (t > uPlan.x && t < uPlan.y ? 0.08 : uAvant) * uRayon;
  vec4 cv = projectionMatrix * v;
  c.z = cv.z / cv.w * c.w;
  c.xy += o / (0.5 * uEcran) * c.w;
  gl_Position = c;
  vA = uOpacite * uCoule * (1.0 - uPale) * (t > uButeF - 0.02 ? uCoupureA : 1.0) * smoothstep(0.0, 1.0, aFl.x + fract(uT / uPas));
  vA *= 1.0 - smoothstep(uCede.x - 0.05, uCede.x, t) * (1.0 - smoothstep(uCede.y, uCede.y + 0.05, t));
  vA *= 1.0 - smoothstep(uCede.z - 0.05, uCede.z, t) * (1.0 - smoothstep(uCede.w, uCede.w + 0.05, t));
  // au-dessus de la lance, deux flèches l'une sur l'autre : elles s'effacent le temps de s'écarter (sinon, un sablier)
  float kS = 1.0 - smoothstep(uSepare.x, uSepare.y, trajet(t).x);
  if (vLueur < 0.5) vA *= 1.0 - smoothstep(0.02, 0.12, kS) * (1.0 - smoothstep(0.6, 0.8, kS));
  if (vLueur > 0.5) vA = uOpacite * uFront * (1.0 - uPale) * (t > uButeF ? uCoupureA : 1.0) * (1.0 - smoothstep(uLueur.y, uLueur.y + 0.3, t)) * smoothstep(uLueur.x, uLueur.x + 0.3, t);
  if (t > uCache.x && t < uCache.y) vA = 0.0; // (rien sur un corps fermé, la lueur non plus)
}`,
  fragmentShader: `${UNIFORMES}
varying vec2 vQ;
varying float vA;
varying float vFront;
varying float vLueur;
float seg(vec2 p, vec2 a, vec2 b) { vec2 e = b - a, w = p - a; return length(w - e * clamp(dot(w, e) / dot(e, e), 0.0, 1.0)); }
void main() {
  if (vA < 0.004) discard;
  if (vLueur > 0.5) {
    float l = dot(vQ, vQ), k = exp(-4.5 * l) * (1.0 - smoothstep(0.7, 1.0, l));
    gl_FragColor = vec4(uBleuVif * (0.9 + 0.5 * k), 0.7 * k * vA);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    return;
  }
  // pointe pleine et arrondie, traîne qui s'efface derrière elle (x : sens de l'eau)
  vec2 q = vec2(vQ.x * 1.7, abs(vQ.y));
  vec2 A = vec2(1.30, 0.0), B = vec2(0.12, 0.74), C = vec2(0.46, 0.0);
  float d = min(seg(q, A, B), seg(q, B, C));
  float dans = step(0.0, (B.x - A.x) * (q.y - A.y) - (B.y - A.y) * (q.x - A.x)) * step(0.0, (C.x - B.x) * (q.y - B.y) - (C.y - B.y) * (q.x - B.x));
  d = mix(d, -d, dans) - 0.10;
  float px = max(fwidth(d), 1e-4);
  float tete = 1.0 - smoothstep(-px, px, d);
  float halo = (1.0 - smoothstep(0.0, 0.30, d)) * (1.0 - tete);
  float traine = smoothstep(-1.55, 0.35, q.x) * (1.0 - smoothstep(0.35, 0.5, q.x)) * (1.0 - smoothstep(0.10, 0.42, q.y)) * 0.42;
  vec3 col = mix(uBleuBord, uBleuVif, clamp(tete + traine, 0.0, 1.0));
  float a = max(max(tete * 0.95, traine), 0.45 * halo) * vA;
  if (a < 0.004) discard;
  gl_FragColor = vec4(col * (1.0 + 0.35 * vFront), a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
};

/**
 * Eau de la vue « Tête ». cotes : voir vuidesTete ; basse : téléphone (grille plus grosse, moins de pas dans l'épaisseur).
 * Rend { groupe (à mettre dans la tête), maj(etat), etapes, front(), champ, liberer() }.
 */
export function* construireEauTete({ cotes, basse = false }) { // (générateur : construction étalée, tete-etale.js)
  const { D } = cotes, V = vuidesTete(cotes);
  const F = yield* champEau({
    ...V, x0: -0.7 * D, x1: cotes.lance + 1.3 * D, rMax: cotes.rLogement + 0.035 * D, pas: D / (basse ? 46 : 62),
    entree: cotes.lance + 0.7 * D, sortie: -0.3 * D, duree: DUREE,
  });
  const uniforms = {
    uT: { value: 0 }, uTG: { value: 0 }, uTemps: { value: 0 }, uPeriode: { value: PERIODE }, uTrainees: { value: 1 }, uOpacite: { value: 1 }, uNappe: { value: 0.5 }, uPale: { value: 0 },
    uCoupure: { value: 1e9 }, uCoupureA: { value: 1 }, uDort: { value: 0 }, uTasse: { value: 0 }, uTasseL: { value: 0.35 }, uPx: { value: 1 }, uMinPx: { value: 5 }, uFront: { value: 1 },
    uRayon: { value: cotes.rodI }, uRMax: { value: 1 }, uCreux: { value: new THREE.Vector2(0, 0) }, uEcran: { value: new THREE.Vector2(1, 1) },
    uChamp: { value: F.champ }, uTrajet: { value: F.trajet }, uGrille: { value: F.grille }, uDroite: { value: F.droite }, uPentes: { value: F.pentes },
    uBouts: { value: new THREE.Vector3(F.tA, F.tB, F.NT) },
    uBleu: { value: COULEURS_EAU.bleu }, uBleuVif: { value: COULEURS_EAU.bleuVif }, uBleuDense: { value: COULEURS_EAU.bleuDense },
    uBleuClair: { value: COULEURS_EAU.bleuClair }, uBleuProfond: { value: COULEURS_EAU.bleuProfond }, uBleuBord: { value: COULEURS_EAU.bleuBord },
  };
  const matiere = (prog, plus = {}) => new THREE.ShaderMaterial({ uniforms: { ...uniforms, ...plus }, ...prog, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const groupe = new THREE.Group();
  groupe.name = 'eau';
  // 1. l'eau, dans le plan de coupe (à peine devant les tranches), d'un bout à l'autre des tubes dessinés
  const xBas = -3.0, xHaut = cotes.raccord1 + 3.0, rM = cotes.rLogement + 0.03 * D;
  const gPlan = new THREE.PlaneGeometry(xHaut - xBas, 2 * rM).translate((xHaut + xBas) / 2, 0, 0.0003);
  const plan = new THREE.Mesh(gPlan, matiere(programmeNappe(false, basse ? 7 : 12)));
  plan.renderOrder = 3; // après les pièces opaques, avant le verre (4) : ses reflets passent devant l'eau
  // 2. le voile : l'eau qui passe devant les pièces rondes, derrière le verre (moitié avant), de la bague d'appui au tube
  const rV = (cotes.itO + cotes.otI) / 2, xV0 = -3.0, xV1 = cotes.corpsBas - 0.02 * D;
  const gVoile = new THREE.CylinderGeometry(rV, rV, xV1 - xV0, 40, 1, true, Math.PI, Math.PI).rotateZ(Math.PI / 2);
  // (demi-cylindre du côté z > 0)
  gVoile.computeBoundingBox();
  if (gVoile.boundingBox.max.z < rV * 0.5) gVoile.rotateX(Math.PI);
  if (Math.abs(gVoile.boundingBox.max.y + gVoile.boundingBox.min.y) > rV * 0.1) { gVoile.rotateX(-Math.PI / 2); gVoile.computeBoundingBox(); if (gVoile.boundingBox.max.z < rV * 0.5) gVoile.rotateX(Math.PI); }
  gVoile.translate((xV0 + xV1) / 2, 0, 0);
  const voile = new THREE.Mesh(gVoile, matiere(programmeNappe(true, 0)));
  voile.renderOrder = 3.2;
  // 3. flèches
  const PF = PAS_FLECHES * PERIODE, tD = F.tauA(cotes.lance + 0.9 * D, 0.01) - 0.42 / F.au(-1e3)[3], tF = F.tauA(-0.5 * D, rV) + 0.6 / F.au(1e3)[3];
  const debut = Math.floor(tD / PF) * PF, nF = Math.min(90, Math.ceil((tF - debut) / PF));
  const gF = new THREE.InstancedBufferGeometry();
  gF.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  gF.setIndex([0, 1, 2, 0, 2, 3]);
  const iF = new Float32Array(nF * 4 + 4);
  for (let i = 0; i < nF; i++) iF.set([i, 1, i, -1], i * 4);
  iF.set([-1, 1, -1, -1], nF * 4);
  gF.setAttribute('aFl', new THREE.InstancedBufferAttribute(iF, 2));
  gF.instanceCount = 2 * nF + 2;
  const fleches = new THREE.Mesh(gF, matiere(FLECHE, {
    uButeF: { value: 1e9 }, uDebut: { value: debut }, uPas: { value: PF }, uCoule: { value: 1 }, uTaille: { value: new THREE.Vector2(7, 19) }, uCache: { value: new THREE.Vector2(1e9, 1e9) }, uAvant: { value: 0.58 }, uPlan: { value: new THREE.Vector2(1e9, 1e9) }, uCede: { value: new THREE.Vector4(1e9, 1e9, 1e9, 1e9) },
    uLueur: { value: new THREE.Vector2(F.tauA(cotes.lance + 0.7 * D, 0.01), F.tauA(-0.4 * D, rV)) },
    uSepare: { value: new THREE.Vector2(cotes.lance - 0.25 * D, cotes.lance + 0.5 * D) },
  }));
  fleches.renderOrder = 5;
  for (const m of [plan, voile, fleches]) { m.frustumCulled = false; m.raycast = () => {}; m.userData.demi = true; m.userData.eau = true; groupe.add(m); }

  // ---------------- étapes du trajet, pour les noms et les explications
  const etapes = ETAPES_EAU.map(([id, en, nom]) => { const [x, r] = V.points[id]; return { id, x, r, nom, en, tau: F.tauA(x, r) }; });
  // verrous : l'eau passe à côté d'eux. Leur contour (m) ; là où le milieu du courant est sur eux, ou trop serré contre eux, pas de
  // flèche ; d'un bout à l'autre, les flèches sont dans le plan de coupe, donc derrière leur face.
  const contourV = V.poreux?.[0][0], bords = contourV && contourV.reduce(([a, b], [x]) => [Math.min(a, x), Math.max(b, x)], [1e9, -1e9]), SERRE_V = 0.0011;
  /** Distance (m) du point (x, r) au contour du verrou, négative dessus. */
  function pres(x, r) {
    if (!contourV || x < bords[0] - 0.02 || x > bords[1] + 0.02) return 1;
    let d = 1, dans = false;
    for (let i = 0, j = contourV.length - 1; i < contourV.length; j = i++) {
      const [a, b] = contourV[j], [c, e] = contourV[i], w = Math.max(0, Math.min(1, ((x - a) * (c - a) + (r - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2 || 1)));
      d = Math.min(d, Math.hypot(x - a - w * (c - a), r - b - w * (e - b)));
      if (e > r !== b > r && x < ((a - c) * (r - e)) / (b - e) + c) dans = !dans;
    }
    return dans ? -d : d;
  }
  if (contourV) {
    const cede = [], q = fleches.material.uniforms;
    let t0 = 1e9, t1 = -1e9, dernier = -1;
    for (let t = F.tA; t < F.tB; t += 0.01) {
      const [x, r] = F.au(t);
      if (x > bords[1] + 0.012 || x < bords[0] - 0.012) continue;
      t0 = Math.min(t0, t); t1 = Math.max(t1, t);
      if (pres(x, r) < SERRE_V) { if (t - dernier > 0.03) cede.push(t, t); else cede[cede.length - 1] = t; dernier = t; }
    }
    q.uPlan.value.set(t0, t1);
    if (cede.length) q.uCede.value.set(cede[0], cede[1], cede[cede.length - 2], cede[cede.length - 1]);
  }
  // chapitre 4 : [part du chapitre, place de la goutte (temps du trajet), détour jusqu'à l'épaulement (0 → 1)] ; elle ralentit où il
  // se passe quelque chose (moments : GOUTTE ; le reste, valeurs non validées, à l'œil). Elle attend devant l'entrée, puis passe.
  const TRAINE = 0.2; // (la lueur suit la pointe du front : la goutte est là où elle est la plus vive)
  const tauDe = (id, d = 0) => etapes.find((q) => q.id === id).tau + d, entree = tauDe('fenetres');
  const TRAJET = [[0, tauDe('tiges', -0.12), 0], [0.17, tauDe('lance', -0.1), 0], [0.25, entree - 0.12, 0], [GOUTTE.bute, entree, 1], [GOUTTE.ferme, entree, 1], [0.42, entree, 0], [0.5, entree, 0],
    [0.6, tauDe('corps', 0.04), 0], [0.67, tauDe('indicatrice'), 0], [0.74, tauDe('bille'), 0], [0.81, tauDe('trous', 0.06), 0], [0.9, tauDe('soupapes'), 0], [1, tauDe('tubes', 0.05), 0]];
  const arrets = ARRETS_EAU.map(([id, en, nom]) => { const q = etapes.find((p) => p.id === id); return { id, en, nom, x: q.x, r: q.r }; });
  const goutte = { tau: 0, detour: 0, arret: -1 }; // (arret −1 : pas de goutte à suivre)
  function suivre(k, g = goutte) { // k : part du chapitre
    let i = 1;
    while (i < TRAJET.length - 1 && k > TRAJET[i][0]) i++;
    const [a, ta, da] = TRAJET[i - 1], [b, tb, db] = TRAJET[i], w = Math.max(0, Math.min(1, (k - a) / (b - a)));
    g.tau = mix(ta, tb, w) + TRAINE; g.detour = mix(da, db, db > da ? w * w : lisse(w)); // (elle arrive de plus en plus vite : elle bute)
    g.arret = Math.min(GOUTTE.arrets - 1, Math.floor(k * GOUTTE.arrets)); g.k = k;
    return g;
  }
  // de l'entrée au corps, son chemin à elle : devant le bec, elle rentre vers l'axe, longe le dessous du verrou, passe entre les deux (la place
  // y est mince) et arrive dans le corps ; toujours dans l'eau, on ne la perd pas des yeux. [longueur parcourue, x, r]
  const T0 = tauDe('fenetres'), T1 = tauDe('corps'), PASSE = [];
  if (contourV) {
    const dessous = (x) => contourV.reduce((m, [c, d], i) => { const [a, b] = contourV.at(i - 1); return a > x !== c > x ? Math.min(m, b + ((d - b) * (x - a)) / (c - a)) : m; }, 1);
    const suite = [F.au(T0)], x0 = bords[1] - 0.0005, x1 = bords[0] + 0.0005;
    for (let i = 0; i <= 12; i++) { const x = x0 + ((x1 - x0) * i) / 12; suite.push([i ? x : suite[0][0] - 0.0005, Math.max(0, dessous(x) - 0.058 * D)]); }
    let s = 0;
    for (const [i, [x, r]] of [...suite, F.au(T1)].entries()) { if (i) s += Math.hypot(x - PASSE[i - 1][1], r - PASSE[i - 1][2]); PASSE.push([s, x, r]); }
  }
  function passer(w) { // w : 0 → 1
    const s = w * PASSE[PASSE.length - 1][0];
    let i = 1;
    while (s > PASSE[i][0]) i++;
    const [a, x, r] = PASSE[i - 1], [b, y, q] = PASSE[i], k = (s - a) / (b - a);
    return [mix(x, y, k), mix(r, q, k)];
  }
  /** Où est la goutte g : [x, r]. */
  const lieuGoutte = (g, tau = g.tau) => { const w = PASSE.length ? (tau - TRAINE - T0) / (T1 - T0) : 0, [x, r] = w > 0 && w < 1 && g.arret >= 0 ? passer(w) : F.au(tau - TRAINE), d = g.arret < 0 ? 0 : g.detour; return [mix(x, V.bute[0], d), x > cotes.lance + 0.3 * D ? 0.004 : mix(r, V.bute[1], d)]; };
  // caméra du chapitre 4 : trois vues de près, tenues pendant que la goutte les traverse (on lit les noms) ; elle glisse de l'une à
  // l'autre avec la goutte. Devant la lance ; de l'entrée à l'épaulement ; de la bague aux soupapes. [part du chapitre, place]
  const xDe = (id) => etapes.find((q) => q.id === id).x, VUE_A = cotes.lance - 0.7 * D, VUE_B = (xDe('fenetres') + V.bute[0]) / 2, VUE_C = (xDe('indicatrice') + xDe('soupapes')) / 2;
  const VUES = [[0, VUE_A], [0.155, VUE_A], [0.25, VUE_B], [0.56, VUE_B], [0.65, VUE_C], [1, VUE_C]];
  const TAU_SOUPAPE = F.tauA(cotes.pileHaut, 0.51 * D), TAU_FIN = F.tauA(-0.5 * D, rV) + 40;
  // front de l'eau : jusqu'où la bille touche la bague indicatrice (cercle de contact), pas plus loin
  const rFront = Math.min(0.2 * D, 0.8 * cotes.rTrou), dContact = Math.sqrt(Math.max(0, cotes.rBille ** 2 - cotes.rTrou ** 2)), tauBille = (x) => F.tauA(x - dContact + 0.02 * D, rFront);
  const CACHE = [F.tauA(cotes.bille + 0.6 * D, 0.2 * D), etapes.find((q) => q.id === 'trous').tau + 0.14, etapes.find((q) => q.id === 'fenetres').tau + 0.05]; // du haut du corps inférieur à la sortie de ses trous
  const pompeVu = debitVu(), coulantVu = debitVu(); // pompe (eau montrée) ; débit après les soupapes (traînées)
  let saut = true;
  // 4. l'eau qui dort, dans le train de tiges (elle ne suit pas la tête), à poser dans le repère du carottier (tete-carottier.js) ;
  // au sec : dedans du tube intérieur et du boîtier des roulements
  const dort = creerEauDort([[-3.05, cotes.otI], ...V.solides[0].slice(2, -2), [cotes.raccord1 + 3.05, cotes.rodI]], { recul: 0.0004 });
  const uD = dort.userData.eauDort;
  let etatDort = false; // l'eau dort-elle (légende)

  return {
    groupe, etapes, arrets, champ: F, uniforms, voile, plan, fleches, dort,
    /** Une part de l'eau montrée est-elle immobile à cette image (légende) ? */
    get dormante() { return etatDort; },
    /** Saut (chapitre, étape) : l'eau prend d'un coup son débit. */
    sauter() { saut = true; },
    /** Où en est le front lumineux : temps du trajet, part du trajet (0 → 1), étape en cours (null : pas encore entré), place (x, r). */
    front() {
      const B = BOUCLE_EAU * PERIODE, t0 = etapes[0].tau, t = t0 + (((uniforms.uTG.value - t0) % B) + B) % B;
      let id = null;
      for (const q of etapes) if (q.tau <= t + 0.05) id = q.id;
      const [x, r] = lieuGoutte(goutte, t), libre = pres(x, r);
      return { tau: t, part: Math.min(1, (t - t0) / (etapes[etapes.length - 1].tau - t0)), id, arret: goutte.arret, x, r, libre, cache: libre < 0.0006 || (goutte.arret >= 0 && goutte.k > GOUTTE.ferme && goutte.k < GOUTTE.entre), fin: goutte.arret < 0 ? 0 : entre(goutte.k, 0.9, 0.93) }; // (libre : m jusqu'au verrou ; cache : elle passe à côté de lui, derrière, ou elle a buté : elle ne recule pas contre le courant ; fin : tout le trajet est dans la vue)
    },
    /** Chapitre 4 : place (x, repère de la tête) que la caméra regarde à l'avance k (0 → 1). */
    regard(k) {
      let i = 1;
      while (i < VUES.length - 1 && k > VUES[i][0]) i++;
      return mix(VUES[i - 1][1], VUES[i][1], entre(k, VUES[i - 1][0], VUES[i][0]));
    },
    /** Point (x, r) du plan de l'eau, dans le repère du monde (v : THREE.Vector3). */
    lieu: (v, x, r) => plan.localToWorld(v.set(x, r, 0)),
    /**
     * e : debit (0 → 1, pompe) ; dt ; dtReel ; visible (tête montrée) ; place (tube en place ou qui arrive) ; soupape (0 → 1 :
     * fermée) ; vide (tube vide, la bille ferme la tête) ; posee (arrivée sur la bague d'appui) ; passe (0 → 1 : la bille
     * traverse la bague indicatrice ; xBille : où elle est, repère de la tête ; elan : 0 → 1, l'eau part d'un coup derrière elle) ; monte (m : tête au-dessus de sa place) ; entiere (rien d'ouvert) ; voile (l'eau devant les pièces
     * rondes, derrière le verre) ; corpsFerme (corps inférieur entier) ; hautFerme (corps supérieur entier aussi) ; rendu (moteur de rendu) ; train (x du train de tiges) ;
     * bas (m : tube intérieur et boîtier au-dessus de leur place dans le train) ; parcours (0 → 1 : chapitre du chemin de l'eau, la
     * goutte fait tout le trajet pendant le chapitre, d'arrêt en arrêt ; null : pas de goutte).
     */
    maj(e) {
      const ouvre = e.vide ? entre(e.passe, 0.55, 1) : 1; // la bille sort de la bague indicatrice : l'eau repart
      // débit dans la tête : arrêté par les soupapes ; tube vide : l'eau suit la tête (0,25 du débit, valeur non validée, à
      // l'œil), s'arrête quand le tube est posé, repart quand la bille passe
      const dTete = e.vide ? (e.posee ? 0 : 0.25) * (1 - ouvre) + ouvre : 1 - e.soupape;
      const pompe = pompeVu.maj(e.debit, e.dt, saut), coulant = coulantVu.maj(e.debit * dTete, e.dt, saut);
      saut = false;
      // l'eau qui dort : toujours là, derrière tout ; au sec, le dedans du tube intérieur et du boîtier (ils suivent la tête)
      etatDort = pompe < 0.08 || !e.place || (e.vide ? ouvre < 0.5 : e.soupape > 0.92);
      dort.position.x = e.train;
      const sec = uD.uSec.value;
      sec[0].set(-9, cotes.bouchon + e.bas, cotes.itO - 0.0012, 0); sec[1].set(cotes.bouchon + e.bas - 0.001, cotes.boitier + e.bas - 0.0025, 0.43 * D, 0);
      if (!e.visible) sec[0].z = sec[1].z = 0; // (tube parti)
      groupe.visible = e.place && e.visible && pompeVu.opacite > 0.004;
      if (!groupe.visible) return;
      const u = uniforms;
      u.uT.value = (u.uT.value + e.dt * coulant * (1 + 1.6 * (e.elan || 0))) % (2000 * PERIODE);
      if (e.parcours != null) suivre(e.parcours); else goutte.arret = -1; // (chapitre 4 : l'eau coule à sa vitesse, la goutte prend son temps)
      u.uTG.value = goutte.arret < 0 ? u.uT.value : goutte.tau;
      u.uTemps.value = (u.uTemps.value + (e.dt > 0 ? e.dtReel : 0)) % 1000;
      u.uOpacite.value = pompeVu.opacite;
      u.uTrainees.value = pompe > 0 ? 1 : 0;
      fleches.material.uniforms.uCoule.value = pompe > 0 ? Math.min(1, (4 * coulant) / pompe) : 0; // (flèche blanche : l'eau coule ; bloquée, elle n'en a plus, et les flèches d'effort montrent où elle pousse)
      u.uFront.value = Math.min(1, coulant * 1.4) * (goutte.arret < 0 ? 1 : 1 - Math.min(1, 6 * goutte.detour)); // (contre l'épaulement : la goutte seule, eau-etapes.js)
      u.uRMax.value = e.monte > 0.004 ? cotes.rodI : 1; // tête dans les tiges : pas de logement des verrous autour d'elle
      u.uCreux.value.set(cotes.bille, e.vide && e.passe < 0.55 ? cotes.rBille * 1.05 : 0);
      voile.visible = e.voile;
      // tête fermée : les flèches passent devant son corps rond (il les coupait en deux), et celles du dedans sont cachées dès les ouvertures
      fleches.material.uniforms.uCache.value.set(e.hautFerme ? CACHE[2] : e.corpsFerme ? CACHE[0] : 1e9, CACHE[1]);
      fleches.material.uniforms.uAvant.value = e.hautFerme ? 1 : 0.58;
      if (e.vide) { // front de l'eau : sur la bille, puis il descend jusqu'au bout quand elle est passée
        u.uCoupure.value = ouvre >= 1 ? TAU_FIN : mix(tauBille(e.xBille ?? cotes.billeHaut), F.tB + 1, ouvre);
        fleches.material.uniforms.uButeF.value = ouvre >= 1 ? TAU_FIN : mix(F.tauA((e.xBille ?? cotes.billeHaut) + 1.1 * cotes.rBille, rFront), F.tB + 1, ouvre);
        u.uCoupureA.value = 0;
        u.uTasse.value = (1 - entre(e.passe, 0.4, 0.8)) * (e.posee ? 1 : 0.6);
        u.uTasseL.value = 0.9;
      } else {
        u.uCoupure.value = fleches.material.uniforms.uButeF.value = TAU_SOUPAPE;
        u.uCoupureA.value = 1 - entre(e.soupape, 0.7, 1); // (l'eau passe tant que les soupapes ne touchent pas la paroi ; derrière elles, ensuite, elle dort)
        u.uTasse.value = entre(e.soupape, 0.2, 0.9);
        u.uTasseL.value = 0.9;
      }
      if (e.rendu) { const pr = e.rendu.getPixelRatio(); e.rendu.getDrawingBufferSize(u.uEcran.value); u.uPx.value = pr; u.uMinPx.value = 5 * pr;
        // grand écran : flèches plus grandes (l'écran est vu de plus loin, et la vue y est plus large)
        const k = Math.max(0.85, Math.min(1.9, u.uEcran.value.x / pr / 1200));
        fleches.material.uniforms.uTaille.value.set(7.5 * k, 20 * k);
      }
    },
    liberer() { F.liberer(); for (const m of [plan, voile, fleches, dort]) { m.geometry.dispose(); m.material.dispose(); } },
  };
}
