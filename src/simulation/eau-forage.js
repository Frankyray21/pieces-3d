// Eau de forage (drilling fluid) dessinée dans le plan de coupe : coupe du trou (coupe.js) et vue « Tête »
// (tete-carottier.js). Demande de François (2026-12-17) : « améliore le visuel de l'eau, on doit bien voir par où il
// coule » et « retire les couleurs non réalistes comme le bleu ».
//
// Chaque passage (alésage des tiges, tête, espace entre les tubes, couronne, remontée le long de la paroi) reçoit une
// nappe translucide continue : on voit tout de suite par où l'eau passe. Dans la nappe, des traînées avancent dans le
// sens de l'écoulement : tête claire, traîne qui s'efface derrière elle ; le sens se lit même sur une image fixe. Elles
// vont plus vite là où le passage est étroit (même débit, moins de place). Eau propre : translucide, gris neutre (l'eau
// dans l'ombre du passage), reflets et traînées blancs (un liseré sombre autour les détache de l'acier clair) ; boue
// de forage (sludge) : gris roc, chargée de poudre de roc. Pompe arrêtée : les traînées ralentissent, s'arrêtent, puis
// l'eau vive s'efface et laisse voir l'eau qui dort (eau-dort.js).
//
// Un seul maillage par chemin (bande de chaque côté de l'axe), tout le dessin dans le programme de la carte graphique :
// rien à recalculer à chaque image (téléphone compris), seulement quelques valeurs (temps, débit, collet).
import * as THREE from 'three';

// Vraies couleurs (linéaires, avant le rendu) : eau claire (gris neutre translucide, reflets blancs) ; boue grise comme
// la poudre du roc.
export const COULEURS_EAU = {
  // nappe d'eau propre : gris neutre translucide, l'eau claire vue en coupe dans l'ombre d'un passage d'acier ; elle
  // assombrit le passage, ses traînées blanches s'y détachent (valeur non validée, réglée à l'œil)
  eau: new THREE.Color(0x4a4f53),
  eauVive: new THREE.Color(1.6, 1.6, 1.6), // tête des traînées, reflets : plus clair que l'acier éclairé (avant le rendu)
  boue: new THREE.Color(0x8d8984), // boue de forage (sludge) : gris roc (valeur non validée, réglée à l'œil)
  boueVive: new THREE.Color(0xc9c6c1).multiplyScalar(1.25),
  bord: new THREE.Color(0x2e3134), // liseré des passages minces et ombre autour des traînées (bord de l'eau)
  // Vue « Tête », et chapitres de la séquence qui expliquent l'eau dans la coupe du trou (l'écart du tube intérieur, le
  // tube vide pompé) (demande de François, 2026-12-20 : « reproduis le visuel de la vidéo Fordia, adapté au jeu ») :
  // eau en bleu, flèches en chevrons, comme les filets bleus de la vidéo. Partout ailleurs, la coupe du trou garde
  // l'eau grise (2026-12-17).
  // Couleurs réglées à l'œil sur l'acier sombre de la vue (valeurs non validées).
  bleu: new THREE.Color(0x1d6fd6), // nappe d'eau qui coule
  bleuVif: new THREE.Color(0x9fe0ff).multiplyScalar(1.5), // chevrons (plus clairs que l'acier éclairé)
  bleuDense: new THREE.Color(0x2448e8), // eau arrêtée et tassée contre un passage fermé (soupape, bille) : plus soutenu et
  // plus opaque (un bleu plus foncé disparaîtrait sur l'acier noir)
  bleuBord: new THREE.Color(0x061a3d), // liseré sombre autour des chevrons
  // eau vue dans son épaisseur (demande de François, 2026-12-21 : « améliore animation de l'eau ») : claire où elle est
  // mince, profonde où elle est épaisse (valeurs non validées, à l'œil)
  bleuClair: new THREE.Color(0x2f9be8),
  bleuProfond: new THREE.Color(0x0b46a8),
};

/** Front lumineux : il fait tout le trajet en BOUCLE_EAU périodes (20 × 0,3 s = 6 s), puis recommence. */
export const BOUCLE_EAU = 20;
/** Bruit doux partagé par les programmes de l'eau (traînées qui ne se répètent pas à vue d'œil) : périodique le long de y
 *  (py cases), parce que uT revient à 0 tous les 2000 uPeriode. */
export const GLSL_EAU = `
float hacheE(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float bruitE(vec2 p, float py) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float y0 = mod(i.y, py), y1 = mod(i.y + 1.0, py);
  return mix(mix(hacheE(vec2(i.x, y0)), hacheE(vec2(i.x + 1.0, y0)), f.x), mix(hacheE(vec2(i.x, y1)), hacheE(vec2(i.x + 1.0, y1)), f.x), f.y);
}
`;

/**
 * Matière de l'eau. Réglages (valeurs non validées, réglées à l'œil) : periode (s entre deux traînées d'une même file),
 * longueur (part de la période occupée par une traînée), largeur (facteur sur la largeur des traînées), nappe (opacité
 * de la nappe).
 * Rend la matière ; ses réglages vivent dans material.uniforms (uT : temps de l'écoulement, ramené dans [0, 2000 uPeriode[,
 * uTrainees : 0 → 1,
 * uOpacite, uCollet : x sous lequel rien n'est montré, uLoin : x du bout « loin » du chemin, uCoupure / uCoupureA :
 * au-delà de ce temps de parcours, opacité multipliée par uCoupureA ; uEcran : taille du dessin en pixels, uMinPx :
 * largeur minimale d'un passage à l'écran, en pixels, 0 : sa vraie largeur).
 * fleches : eau bleue et flèches douces (chapitres de l'eau de la coupe du trou, à la manière de la vidéo Fordia ; la boue
 * qui remonte : bleu gris terne) au lieu des traînées grises ; le sens se lit sur une image figée. La vue « Tête » a sa
 * propre eau (eau-tete.js), du même aspect. Avec elles : uTasse (0 → 1) : eau arrêtée contre la coupure (soupape
 * fermée, bille posée sur la bague indicatrice) : bleu plus foncé et plus dense, flèches serrées contre la coupure ;
 * uTasseL : temps de parcours (s) en amont de la coupure sur lequel l'eau se tasse ; uVient (x, y) : la pompe part, l'eau vive
 * qui descend est à gauche de x, celle qui remonte à droite de y (eau-front.js) ; uPlein (0 → 1) : l'alésage des tiges est déjà
 * rempli par une nappe derrière les pièces (eau-dort.js), ici rien que les flèches et les traînées (2 : le tour de la tête aussi,
 * la nappe seulement dans ses passages) ; uPx : pixels de l'écran par
 * pixel CSS (taille des flèches) ; uFront (0 → 1, option front) : front lumineux qui parcourt le chemin toutes les
 * BOUCLE_EAU périodes.
 */
export function matiereEau({ periode = 0.32, longueur = 0.4, largeur = 1, nappe = 0.45, pale = 0.45, fleches = false, front = 1 } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uT: { value: 0 }, uPeriode: { value: periode }, uLong: { value: longueur }, uLarge: { value: largeur }, uNappe: { value: nappe },
      uTrainees: { value: 1 }, uOpacite: { value: 1 }, uPale: { value: pale },
      uCollet: { value: -1e9 }, uLoin: { value: 0 }, uCoupure: { value: 1e9 }, uCoupureA: { value: 1 },
      uEcran: { value: new THREE.Vector2(1, 1) }, uMinPx: { value: 0 },
      uEau: { value: COULEURS_EAU.eau }, uEauVive: { value: COULEURS_EAU.eauVive },
      uBoue: { value: COULEURS_EAU.boue }, uBoueVive: { value: COULEURS_EAU.boueVive }, uBord: { value: COULEURS_EAU.bord },
      uTasse: { value: 0 }, uTasseL: { value: 0.6 }, uPx: { value: 1 },
      uBleu: { value: COULEURS_EAU.bleu }, uBleuVif: { value: COULEURS_EAU.bleuVif },
      uBleuDense: { value: COULEURS_EAU.bleuDense }, uBleuBord: { value: COULEURS_EAU.bleuBord },
      uBleuClair: { value: COULEURS_EAU.bleuClair }, uBleuProfond: { value: COULEURS_EAU.bleuProfond }, uFront: { value: front },
      uVient: { value: new THREE.Vector2(1e6, -1e6) }, uPlein: { value: 0 },
      uSans: { value: new THREE.Vector2(1e4, 1e4 + 1) }, // (de, à : temps de parcours où il n'y a pas de flèche, elle s'y casserait)
    },
    defines: fleches ? { FLECHES: '' } : {},
    vertexShader: `attribute float aV;
attribute float aTau;
attribute float aBoue;
attribute float aDans;
attribute float aLoin;
attribute float aPente;
attribute vec3 aAutre;
attribute float aAxe;
uniform float uLoin;
uniform vec2 uEcran;
uniform float uMinPx;
varying vec2 vLV; // place en travers du passage × sa largeur, et cette largeur (projective : une traînée ne se casse pas entre deux triangles)
varying float vTau;
varying float vBoue;
varying float vDans;
varying float vX;
varying float vAxe;
varying float vHaut;
void main() {
  vAxe = aAxe; vHaut = 0.0;
  vec3 p = position, o = aAutre;
  // bout « loin » du chemin (collet, bout des tiges) : posé à chaque image ; temps de parcours prolongé en ligne droite
  float x = mix(p.x, uLoin, aLoin);
  vTau = aTau + aLoin * (x - p.x) * aPente;
  p.x = x;
  o.x = mix(o.x, uLoin, aLoin);
  vX = x; vLV = vec2(aV, 1.0) * max(length(p.xy - o.xy), 1e-6); vBoue = aBoue; vDans = aDans;
  vec4 cp = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  // passage plus mince que uMinPx à l'écran (vue de loin : quelques pixels) : la bande s'élargit jusqu'à uMinPx, de
  // part et d'autre de son milieu, pour qu'on la voie (o : l'autre bord de la même section)
  vec4 co = projectionMatrix * modelViewMatrix * vec4(o, 1.0);
  if (cp.w > 0.0 && co.w > 0.0) {
    vec2 sp = cp.xy / cp.w * 0.5 * uEcran, so = co.xy / co.w * 0.5 * uEcran;
    vec2 d = sp - so;
    float l = length(d);
    if (l > 1e-4) vHaut = (aV - 0.5) * 2.0 * d.y / l; // (sens du passage à l'écran, d'un bord à l'autre : le relief)
    if (l < uMinPx && l > 1e-4) cp.xy += d / l * (uMinPx - l) * 0.5 / (0.5 * uEcran) * cp.w;
  }
  gl_Position = cp;
}`,
    fragmentShader: `uniform float uT;
uniform float uPeriode;
uniform float uLong;
uniform float uLarge;
uniform float uNappe;
uniform float uTrainees;
uniform float uOpacite;
uniform float uPale;
uniform float uCollet;
uniform float uCoupure;
uniform float uCoupureA;
uniform vec3 uEau;
uniform vec3 uEauVive;
uniform vec3 uBoue;
uniform vec3 uBoueVive;
uniform vec3 uBord;
uniform float uTasse;
uniform float uTasseL;
uniform float uPx;
uniform vec3 uBleu;
uniform vec3 uBleuVif;
uniform vec3 uBleuDense;
uniform vec3 uBleuBord;
varying vec2 vLV;
varying float vTau;
varying float vBoue;
varying float vDans;
varying float vX;
varying float vAxe;
varying float vHaut;
uniform vec2 uEcran;
uniform vec2 uVient;
uniform float uPlein;
uniform float uFront;
uniform vec2 uSans;
uniform vec3 uBleuClair;
uniform vec3 uBleuProfond;
${GLSL_EAU}
float hache(float n) { return fract(sin(n * 91.3458) * 47453.5453); }
void main() {
  float vV = vLV.x / vLV.y; // 0 à 1, d'un bord du passage à l'autre
  if (vX < uCollet && vBoue > 0.5) discard; // au-dessus du collet : plus de retour, il déborde là (dans les tiges, l'eau vient de la foreuse)
  if (vBoue < 0.5 ? vX > uVient.x : vX < uVient.y) discard; // l'eau vive n'est pas encore là
#ifdef FLECHES
  {
    // ---- eau bleue (chapitres de l'eau de la coupe du trou), même aspect que la vue « Tête » (eau-tete.js) : claire contre
    // les parois, profonde au milieu ; fines traînées ; une flèche douce par période, pointe vers l'aval ; front lumineux
    float dv = max(fwidth(vV), 1e-5); // largeur d'un pixel, en part du passage
    float bord = max(smoothstep(0.0, dv, vV), step(0.5, vAxe)) * (1.0 - smoothstep(1.0 - dv, 1.0, vV)); // (sur l'axe : pas de bord)
    // tassement : en amont de la coupure, sur uTasseL secondes de parcours, les flèches se serrent (jusqu'à 5 fois)
    float s = clamp((vTau - (uCoupure - uTasseL)) / uTasseL, 0.0, 1.0);
    float tauE = vTau + uTasse * uTasseL * 2.0 * s * s;
    float dq = max(fwidth(tauE) / uPeriode, 1e-5); // part de période par pixel, le long du passage
    float phase = (uT - tauE) / uPeriode, large = 1.0 / dv; // largeur du passage, en pixels
    float net = 1.0 - smoothstep(0.07, 0.15, dq); // flèches à moins de 8 pixels l'une de l'autre : seule l'eau reste
    net *= 1.0 - smoothstep(uSans.x - 0.04, uSans.x, vTau) * (1.0 - smoothstep(uSans.y, uSans.y + 0.04, vTau));
    // traînées portées par le courant, de deux finesses (bruit : rien ne se répète à vue d'œil)
    float f1 = bruitE(vec2(vV * 6.0 + 3.0, phase * 0.8), 1600.0), f2 = bruitE(vec2(vV * 15.0 + 41.0, phase * 2.0), 4000.0);
    float fil = smoothstep(0.52, 0.98, 0.62 * f1 + 0.48 * f2) * (1.0 - smoothstep(0.25, 0.6, 15.0 * dv)) * (1.0 - smoothstep(0.1, 0.3, 2.0 * dq));
    // flèche : pointe pleine et arrondie (en pixels : demi-largeur demi), traîne qui s'efface vers l'amont
    // (passage qui part de l'axe, vAxe 1 : une seule flèche, au milieu des tiges, chaque côté en dessine la moitié)
    float grand = clamp(uEcran.x / uPx / 1200.0, 0.85, 1.9); // grand écran : flèches plus grandes
    float demi = clamp(0.36 * large * (1.0 + vAxe), 3.0 * uPx, 17.0 * grand * uPx), g = fract(phase); // g : 0 à la pointe, croît vers l'amont
    float pas = 1.0 / dq; // pixels entre deux flèches
    demi = min(demi, 0.30 * pas);
    vec2 q = vec2(1.40 - g * pas / demi, abs(vV - 0.5 * (1.0 - vAxe)) / dv / demi);
    vec2 A = vec2(1.30, 0.0), B = vec2(0.12, 0.74), C = vec2(0.46, 0.0);
    vec2 e1 = B - A, w1 = q - A, e2 = C - B, w2 = q - B;
    float sd = min(length(w1 - e1 * clamp(dot(w1, e1) / dot(e1, e1), 0.0, 1.0)), length(w2 - e2 * clamp(dot(w2, e2) / dot(e2, e2), 0.0, 1.0)));
    if (e1.x * w1.y - e1.y * w1.x > 0.0 && e2.x * w2.y - e2.y * w2.x > 0.0) sd = -sd;
    sd -= 0.10;
    float px = 1.0 / demi;
    float tete = (1.0 - smoothstep(-px, px, sd)) * net * uTrainees;
    float halo = (1.0 - smoothstep(0.0, max(0.30, 2.0 * px), sd)) * net * uTrainees * (1.0 - tete);
    float bout = max(-2.4, 1.40 - 0.8 * pas / demi); // (la traîne s'arrête avant la flèche suivante)
    float traine = smoothstep(bout, 0.35, q.x) * (1.0 - smoothstep(0.35, 0.5, q.x)) * (1.0 - smoothstep(0.12, 0.45, q.y)) * 0.5 * net * uTrainees * (1.0 - tete);
    // front lumineux : une fois toutes les BOUCLE_EAU périodes
    float gF = fract(phase / ${BOUCLE_EAU}.0);
    float front = uFront * exp(-10.0 * gF) * smoothstep(0.0, 0.022, gF) * uTrainees * (1.0 - vBoue) * net;
    float coupe = vTau > uCoupure ? uCoupureA : 1.0;
    float vide = 1.0 - step(0.01, uNappe * (1.0 - min(1.0, uPlein * max(vAxe, step(1.5, uPlein) * (1.0 - vDans))))); // (pas de nappe ici : flèches et traînées seulement)
    float vient = vBoue < 0.5 ? exp(min(0.0, 7.0 * (vX - uVient.x))) : exp(min(0.0, 7.0 * (uVient.y - vX))); // tête du front, claire
    float dense = uTasse * (0.55 + 0.45 * s);
    float t = mix(2.0 * vV - 1.0, vV, vAxe), prof = 0.75 * (1.0 - t * t); // épaisseur : au milieu du passage
    vec3 base = mix(uBleuClair, uBleuProfond, prof);
    // relief doux : clair du côté de la lampe (haut de l'écran), sombre en dessous
    float haut = vHaut; // sens de vV à l'écran
    float bombe = (1.0 - smoothstep(0.0, 0.34, vV)) * -haut * (1.0 - vAxe) + (1.0 - smoothstep(0.0, 0.34, 1.0 - vV)) * haut;
    base *= 1.0 + 0.22 * bombe;
    base = mix(base, uBleuDense, 0.85 * dense);
    // boue de forage (coupe du trou : l'eau qui remonte le long de la paroi, chargée de poudre de roc) : bleu gris terne
    base = mix(base, mix(uBleu, uBoue, 0.7), vBoue);
    vec3 vif = mix(uBleuVif, uBoueVive, 0.6 * vBoue);
    vec3 col = mix(base, vif, clamp((0.34 + 0.6 * vide) * fil * uTrainees + 0.22 * max(bombe, 0.0) + 0.5 * front + 0.8 * vient, 0.0, 0.95));
    col = mix(col, uBleuBord, 0.45 * halo);
    col = mix(col, vif, clamp(tete + traine, 0.0, 1.0));
    // liseré sombre d'un pixel au bord du passage (le détache de l'acier clair)
    float liser = (1.0 - smoothstep(0.6 * dv, 1.3 * dv, min(max(vV, step(0.5, vAxe)), 1.0 - vV))) * bord * (1.0 - vide);
    col = mix(col, uBleuBord, 0.55 * liser * (1.0 - tete));
    // front de l'eau arrêtée : un trait clair contre la coupure (l'eau bute ici)
    float dt = fwidth(vTau);
    float bute = uTasse * (1.0 - smoothstep(2.0 * uPx * dt, 4.0 * uPx * dt, uCoupure - vTau)) * step(vTau, uCoupure);
    col = mix(col, uBleuVif, bute);
    float nappe = mix(uNappe, min(1.0, uNappe * 1.6), dense) * mix(0.82, 1.18, prof) * (1.0 - vide);
    float tr = max(max(tete, 0.8 * traine), max(bute, max(max(0.35 * front, 0.5 * vient * (1.0 - vide)), max(0.3 * halo, 0.55 * vide * fil * uTrainees))));
    float a = max(nappe + (1.0 - nappe) * tr, 0.7 * liser) * bord * (1.0 - uPale * vDans) * coupe * uOpacite;
    if (a < 0.004) discard;
    gl_FragColor = vec4(col, min(a, 1.0));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    return;
  }
#endif
  float dv = fwidth(vV); // largeur d'un pixel, en part du passage
  float bord = smoothstep(0.0, dv, vV) * (1.0 - smoothstep(1.0 - dv, 1.0, vV));
  // passage étroit à l'écran (quelques pixels) : les files se rejoignent au milieu (une seule traînée, au centre)
  float etroit = smoothstep(0.03, 0.15, dv);
  float dq = fwidth(vTau) / uPeriode;
  float net = 1.0 - smoothstep(0.12, 0.45, dq); // traînées trop serrées à l'écran (vue de loin) : seule la nappe reste
  float tr = 0.0, to = 0.0; // traînées, et leur ombre (un liseré sombre autour : lisibles sur l'acier clair comme sombre)
  for (int j = 0; j < 4; j++) {
    float fj = float(j);
    float poids = (j == 0 || j == 2) ? 1.0 : 1.0 - etroit;
    // période propre à chaque file (pas de quadrillage ; rapports simples : uT revient à 0 tous les 2000 uPeriode sans
    // saut) ; q : numéro de la traînée (partie entière) et place dans la traînée (g : 0 à la tête, croît vers la traîne)
    float pj = uPeriode * (j == 0 ? 1.0 : j == 1 ? 1.25 : j == 2 ? 0.8 : 1.6);
    float q = (uT - vTau) / pj + hache(fj + 0.37);
    float n = floor(q), g = q - n;
    float nm = mod(n, 50.0); // (uT revient à 0 tous les 2000 uPeriode : chaque file saute d'un multiple de 50)
    float h1 = hache(nm * 1.731 + fj * 17.17), h2 = hache(nm * 3.119 + fj * 7.41 + 0.5);
    float c = mix((fj + 0.5) / 4.0 + (h2 - 0.5) * 0.22, 0.5, etroit); // file : place en travers du passage
    float L = uLong * (0.7 + 0.6 * h2);
    float k = 1.0 - g / L; // 1 à la tête, 0 au bout de la traîne
    float le = g < L && h1 < 0.85 ? pow(k, 1.2) : 0.0; // traîne qui s'efface (une traînée sur 7 manque : pas de grille)
    le *= smoothstep(0.0, 1.5 * dq + 0.01, g); // tête adoucie (un pixel)
    // (au moins 1,5 pixel de part et d'autre de la file : sinon un fil trop fin pour être vu)
    float w = max(mix(uLarge * (0.055 + 0.035 * h2) * (0.3 + 0.7 * k), 0.28 * (0.5 + 0.5 * k), etroit), 1.5 * dv * (0.5 + 0.5 * k)) + 0.5 * dv; // traîne plus mince que la tête
    float dd = abs(vV - c);
    float travers = 1.0 - smoothstep(w * 0.45, w, dd);
    tr = max(tr, le * travers * poids);
    to = max(to, le * (1.0 - smoothstep(w + 1.2 * dv, w + 2.6 * dv, dd)) * poids); // ombre : 2 pixels autour
  }
  tr *= net * uTrainees;
  float ombre = max(to * net * uTrainees - tr, 0.0);
  // reflet : une ligne claire le long du passage, comme sur un filet d'eau
  float reflet = exp(-pow((vV - 0.3) / 0.08, 2.0)) * (1.0 - etroit);
  // nappe : plus marquée dans un passage étroit à l'écran (il ne fait que quelques pixels)
  float nappe = uNappe * (0.75 + 0.25 * sin(3.14159 * vV) + 0.35 * reflet) * (1.0 + 0.6 * etroit);
  float a = (nappe + (1.0 - nappe) * tr) * bord * (1.0 - uPale * vDans) * (vTau > uCoupure ? uCoupureA : 1.0) * uOpacite;
  vec3 base = mix(uEau, uBoue, vBoue), vive = mix(uEauVive, uBoueVive, vBoue);
  vec3 col = mix(base, vive, clamp(tr + 0.5 * reflet, 0.0, 1.0));
  // passage mince à l'écran : un liseré sombre d'un pixel de chaque côté le détache de l'acier clair qui le borde
  float liser = (1.0 - smoothstep(0.6 * dv, 1.3 * dv, min(vV, 1.0 - vV))) * smoothstep(0.01, 0.06, dv) * bord;
  col = mix(col, uBord, max(0.75 * liser, ombre));
  a = max(a, max(0.6 * liser, 0.7 * ombre) * (1.0 - uPale * vDans) * (vTau > uCoupure ? uCoupureA : 1.0) * uOpacite);
  if (a < 0.004) discard;
  gl_FragColor = vec4(col, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, // (côté miroir : sens inverse des triangles)
  });
}

/**
 * Maillage d'une bande d'eau le long d'un chemin, de chaque côté de l'axe (plan de coupe z).
 * sections : dans le sens de l'écoulement, [{ a: [x, r], b: [x, r], v?, boue?, dans?, loin? }] : a et b, bords du passage
 * (x le long de l'axe, r : distance à l'axe, avec son signe si cotes = [1]) ; v : vitesse imposée (m/s, débit plein),
 * sinon tirée de la place (même débit partout : plus vite dans un passage étroit) ; boue (0 → 1) ; dans (0 → 1) : passage
 * dans l'acier (dessiné plus pâle) ; loin : bout du chemin posé à chaque image (uniforme uLoin, une seule section, au début
 * ou à la fin).
 * vRef, aRef : vitesse (m/s) dans un passage de place aRef ; la vitesse suit la racine du rapport des places (adoucie :
 * l'écart réel, 7 fois, ferait des traînées trop rapides) entre 0,25 et 1,6 fois vRef (valeurs non validées).
 * origine : section où le temps de parcours vaut 0. Rend { geometrie, tau (temps de parcours de chaque section) }.
 */
export function bandeEau(sections, { cotes = [1, -1], z = 0, vRef = 1, aRef = 1, origine = 0 } = {}) {
  const n = sections.length;
  const ctr = sections.map((s) => [(s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2]);
  const vit = sections.map((s) => {
    if (s.v) return s.v;
    const place = Math.abs(s.a[1] + s.b[1]) * Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]); // 2 r × largeur (∝ section)
    return vRef * Math.min(1.6, Math.max(0.25, Math.sqrt(aRef / Math.max(place, 1e-12))));
  });
  const tau = [0];
  for (let i = 1; i < n; i++) {
    const d = Math.hypot(ctr[i][0] - ctr[i - 1][0], ctr[i][1] - ctr[i - 1][1]);
    tau.push(tau[i - 1] + d / ((vit[i] + vit[i - 1]) / 2));
  }
  const t0 = tau[origine];
  for (let i = 0; i < n; i++) tau[i] -= t0;
  // bout loin : temps de parcours par mètre le long de l'axe, pris sur la section voisine
  const pente = sections.map((s, i) => {
    if (!s.loin) return 0;
    const j = i === 0 ? 1 : i - 1;
    const dx = ctr[j][0] - ctr[i][0];
    return Math.abs(dx) > 1e-9 ? (tau[j] - tau[i]) / dx : 0;
  });
  const P = [], A = [], V = [], T = [], B = [], Dn = [], L = [], Pe = [], Ax = [], idx = [];
  for (const cote of cotes) {
    const base = P.length / 3;
    sections.forEach((s, i) => {
      for (const [bout, autre, v] of [[s.a, s.b, 0], [s.b, s.a, 1]]) {
        P.push(bout[0], cote * bout[1], z);
        A.push(autre[0], cote * autre[1], z);
        V.push(v); T.push(tau[i]); B.push(s.boue || 0); Dn.push(s.dans || 0); L.push(s.loin ? 1 : 0); Pe.push(pente[i]);
        Ax.push(Math.max(0, 1 - Math.abs(s.a[1]) / Math.max(1e-9, 0.15 * Math.abs(s.b[1])))); // passage qui part de l'axe (alésage des tiges) : 1
      }
    });
    for (let i = 0; i < n - 1; i++) {
      const a = base + 2 * i, b = a + 2;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('aAutre', new THREE.Float32BufferAttribute(A, 3));
  g.setAttribute('aV', new THREE.Float32BufferAttribute(V, 1));
  g.setAttribute('aTau', new THREE.Float32BufferAttribute(T, 1));
  g.setAttribute('aBoue', new THREE.Float32BufferAttribute(B, 1));
  g.setAttribute('aDans', new THREE.Float32BufferAttribute(Dn, 1));
  g.setAttribute('aLoin', new THREE.Float32BufferAttribute(L, 1));
  g.setAttribute('aAxe', new THREE.Float32BufferAttribute(Ax, 1));
  g.setAttribute('aPente', new THREE.Float32BufferAttribute(Pe, 1));
  g.setIndex(idx);
  return { geometrie: g, tau };
}

/**
 * Sections d'un chemin défini par sa ligne milieu : [[x, r, demi-largeur], …] ; chaque section est perpendiculaire à la
 * ligne (virages : bas du carottier, couronne). extra (objet) : copié dans chaque section (boue, dans…), ou fonction (i).
 */
export function sectionsMilieu(points, extra = {}) {
  return points.map(([x, r, h], i) => {
    const p = points[Math.max(0, i - 1)], s = points[Math.min(points.length - 1, i + 1)];
    let dx = s[0] - p[0], dr = s[1] - p[1];
    const l = Math.hypot(dx, dr) || 1;
    dx /= l; dr /= l;
    // normale vers l'extérieur du virage pour un écoulement le long de +x : (−dr, dx)
    const nx = -dr, nr = dx;
    return { a: [x - nx * h, r - nr * h], b: [x + nx * h, r + nr * h], ...(typeof extra === 'function' ? extra(i) : extra) };
  });
}

/**
 * Débit vu : suit le débit de la pompe avec un peu d'inertie (l'eau ralentit puis s'arrête quand la pompe s'arrête), et
 * l'opacité qui en découle (l'eau s'efface une fois arrêtée). Temps de réponse : 0,5 s (valeur non validée).
 */
export function debitVu() {
  let vu = NaN;
  return {
    /** dt : temps de l'image (0 en pause : rien ne bouge) ; saut : on arrive d'un coup (chapitre, étape). */
    maj(debit, dt, saut = false) {
      if (saut || Number.isNaN(vu)) vu = debit;
      else vu += (debit - vu) * (1 - Math.exp(-dt / 0.5));
      if (vu < 1e-4 && debit === 0) vu = 0;
      return vu;
    },
    get valeur() { return vu; },
    /** opacité : pleine tant que l'eau coule encore un peu, nulle une fois arrêtée */
    get opacite() { const k = Math.min(1, Math.max(0, (vu - 0.01) / 0.24)); return k * k * (3 - 2 * k); },
  };
}
