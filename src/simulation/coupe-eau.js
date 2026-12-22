// Coupe du trou (coupe.js) : le circuit de l'eau au bas du carottier, en volume (François, 2026-12-21 : « améliore
// animation de l'eau qui circule a aussi aspect éducatif »). La nappe du plan de coupe (eau-forage.js) reste ; ce module
// ajoute ce qu'on voit quand la caméra tourne : l'eau est ronde, elle entoure les tubes.
//
// Le circuit (vidéo Fordia 0:35) : l'eau propre (bleue) descend entre le tube intérieur et le tube extérieur, passe
// l'écart du tube intérieur (inner tube gap), longe la carotte, sort à la face de la couronne par ses 8 passages d'eau
// (waterways), la refroidit et ramasse les débris, puis remonte entre les tiges et la paroi, chargée de boue de roc
// (cuttings, sludge), gris-brun, moins vite.
//
// creerEauFond({ R, ALLONGE, L_TUBE, basse }) rend :
//  - objet : à poser dans le carottier (deux enveloppes de révolution translucides et les débris de roc ; trois appels de
//    dessin) ;
//  - bas({ xB, ecart }) : place du bas du boîtier d'arrache-carotte et écart sous lui (m, à l'écran) ;
//  - etapes : le circuit en cinq étapes (noms, vue « pédago ») ;
//  - maj(etat) : à chaque image ; liberer().
// Tout le mouvement est calculé par la carte graphique : seulement quelques valeurs à chaque image.
import * as THREE from 'three';
import { COULEURS_EAU } from './eau-forage.js';

const TOUR = 2 * Math.PI;
// Couronne du catalogue (barrels.js) : 8 passages d'eau de 0,18 rad, 9 mm de haut depuis la face
const N_PASSAGES = 8, DEMI_PASSAGE = 0.09, H_PASSAGE = 0.009;

// Couleurs (valeurs non validées, à l'œil) : eau propre bleue ; en direct, grise claire (François, 2026-12-17) ; chargée de
// boue de roc : gris-brun.
export const EAU_PROPRE = COULEURS_EAU.bleu, EAU_CLAIRE = new THREE.Color(0x9fb0ba);
export const EAU_SALE = new THREE.Color(0x8c7458), EAU_SALE_VIVE = new THREE.Color(0xbba27f);
// entre les deux : gris-vert (le mélange direct du bleu et du brun tirait sur le mauve)
export const EAU_TROUBLE = new THREE.Color(0x6f8a88);
const VIF_PROPRE = new THREE.Color(0x63bcff), VIF_CLAIR = new THREE.Color(0xf2f7fa);

// Vitesses à l'écran (unités de scène par seconde, débit plein ; valeurs non validées, à l'œil) : même temps entre deux
// traînées partout, donc plus serrées là où l'eau va moins vite ; les débris montent moins vite que l'eau.
const V_DESCEND = 0.9, V_REMONTE = 0.45, V_DEBRIS = 0.27, PERIODE = 0.85;
const BOUCLE = 64 * 17; // s : l'horloge de l'eau revient à zéro sans saut (bruits de 64 cases, 1280 périodes)
const TORSION_MAX = 1.4; // rad/s : au-delà, l'eau suit la couronne sans tourner plus vite à l'écran (lisible)
const PRES = 1.3; // unités de scène : sur cette longueur, l'eau garde la trace des passages de la couronne (panaches)

/** Étapes du circuit (repère du carottier : x le long du trou, face de la couronne à 0 ; r : rayon à l'écran). */
export function etapesEau({ R, ALLONGE, xB = -0.041 * ALLONGE, ecart = 0.003 * ALLONGE }) {
  const rEntre = (R.intD + R.extI) / 2, rRetour = (R.extD + R.trou) / 2;
  return [
    { id: 'descente', x: -1.5, r: rEntre, sens: 1, nom: 'Clean water (eau propre)', verbe: 'descend entre les deux tubes', fr: 'L\'eau propre descend entre les deux tubes', en: 'Clean water goes down between the tubes' },
    { id: 'ecart', x: xB + ecart / 2, r: 0.98 * R.intD, sens: 1, nom: 'Inner tube gap (écart du tube intérieur)', verbe: 'l\'eau y passe', fr: 'Elle passe l\'écart du tube intérieur', en: 'It passes the inner tube gap' },
    { id: 'carotte', x: -0.017 * ALLONGE, r: 1.01 * R.carotte, sens: 1, nom: 'Core (carotte)', verbe: 'l\'eau la longe', fr: 'Elle longe la carotte', en: 'It runs along the core' },
    { id: 'couronne', x: -0.0045 * ALLONGE, r: (R.carotte + R.trou) / 2, sens: 0, nom: 'Waterways (passages d\'eau)', verbe: 'l\'eau refroidit la couronne', fr: 'Elle sort par les passages d\'eau : elle refroidit la couronne et ramasse les débris', en: 'It leaves through the waterways: it cools the bit and picks up the cuttings' },
    { id: 'remontee', x: -0.9, r: rRetour, sens: -1, nom: 'Cuttings, sludge (boue de roc)', verbe: 'remonte le long de la paroi', fr: 'Elle remonte le long de la paroi, chargée de boue de roc', en: 'It goes back up along the hole wall, loaded with cuttings' },
  ];
}

/** Coudes doux : la ligne milieu [[x, r, demi-largeur], …] passe par les mêmes points, en courbe (n points par
 *  intervalle ; tangentes bornées : pas de boucle dans un coude serré). dist(p, q) : distance entre deux points. */
export function adoucirMilieu(P, n = 5, dist = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1])) {
  const d = (i) => dist(P[i], P[i + 1]) || 1e-6;
  const T = P.map((p, i) => {
    if (i === 0 || i === P.length - 1) { const j = i ? i - 1 : 0; return p.map((_, c) => (P[j + 1][c] - P[j][c]) / d(j)); }
    const a = d(i - 1), b = d(i);
    return p.map((_, c) => ((P[i][c] - P[i - 1][c]) / a) * (b / (a + b)) + ((P[i + 1][c] - P[i][c]) / b) * (a / (a + b)));
  });
  const out = [];
  for (let i = 0; i < P.length - 1; i++) {
    const L = d(i);
    for (let k = 0; k < n; k++) {
      const u = k / n, u2 = u * u, u3 = u2 * u;
      out.push(P[i].map((v, c) => (2 * u3 - 3 * u2 + 1) * v + (u3 - 2 * u2 + u) * L * T[i][c] + (3 * u2 - 2 * u3) * P[i + 1][c] + (u3 - u2) * L * T[i + 1][c]));
    }
  }
  out.push([...P[P.length - 1]]);
  return out;
}

/** Sections de la nappe (eau-forage.js bandeEau : bords a et b) adoucies de même : les flèches tournent sans se casser. */
export const adoucirSections = (S, n = 4) => adoucirMilieu(S.map((q) => [...q.a, ...q.b]), n, (p, q) => Math.hypot((q[0] + q[2] - p[0] - p[2]) / 2, (q[1] + q[3] - p[1] - p[3]) / 2))
  .map(([a0, a1, b0, b1]) => ({ a: [a0, a1], b: [b0, b1] }));

/** Matière de la nappe (eau-forage.js) : l'eau qui remonte y prend la vraie teinte de la boue (gris-brun), pas un bleu terni. */
export function salir(m) {
  m.uniforms.uBoue = { value: EAU_SALE }; m.uniforms.uBoueVive = { value: EAU_SALE_VIVE };
  m.onBeforeCompile = (sh) => {
    const t = EAU_TROUBLE, trouble = `vec3(${t.r.toFixed(4)}, ${t.g.toFixed(4)}, ${t.b.toFixed(4)})`;
    sh.fragmentShader = sh.fragmentShader
      .replace('base = mix(base, mix(uBleu, uBoue, 0.7), vBoue);', `base = mix(mix(base, ${trouble}, vBoue), mix(${trouble}, uBoue, vBoue), vBoue);`)
      .replace('0.6 * vBoue', '0.9 * vBoue');
  };
}

/** Écart du tube intérieur dans le plan de coupe (repère du carottier, à l'écran) : bords a (boîtier d'arrache-carotte, puis
 *  carotte) et b (tube extérieur, puis épaulement intérieur de la couronne, un cône). Chaque section coupe l'eau bien en
 *  travers : les flèches passent l'écart sans se casser. xB : bas du boîtier. */
export function sectionsEcart({ R, ALLONGE, xB }) {
  const bI = R.carotte * 1.02, r0 = R.intD * 0.98, rC = R.carotte + 0.002, A = ALLONGE;
  const cone = (x) => bI + (R.extI - bI) * Math.min(1, Math.max(0, (-x / A - 0.03) / 0.015));
  const xG = Math.min(xB, -(0.03 + (0.015 * (r0 - bI)) / (R.extI - bI)) * A - 0.0028); // (écart jamais nul)
  const s = (dxa, ra, dxb) => ({ a: [xG + dxa, ra], b: [xG + dxb, Math.max(cone(xG + dxb), ra + 0.0008)] });
  const baisse = (k) => r0 + (rC - r0) * k;
  return adoucirSections([
    { a: [-0.075 * A, R.intD], b: [-0.075 * A, R.extI] }, { a: [xG - 0.12, r0], b: [xG - 0.12, R.extI] }, s(-0.05, r0, -0.047), s(-0.018, r0, -0.013),
    s(-0.0008, r0, 0.006), s(0.0012, baisse(0.3), 0.014), s(0.005, baisse(0.68), 0.022), s(0.014, baisse(0.94), 0.031), s(0.03, rC, 0.045),
    { a: [-0.031 * A, rC], b: [-0.0305 * A, bI + 0.0035] }, { a: [-0.026 * A, rC], b: [-0.026 * A, rC + 0.006] },
  ]);
}

/** Bas du circuit dans le plan de coupe, de la carotte à la paroi (ligne milieu, repère du carottier, à l'écran) : le long de
 *  la carotte, coude dans le passage d'eau, coude contre la paroi, remontée. sale : part de boue à chaque point. */
export function milieuCouronne({ R, ALLONGE }) {
  const c = R.carotte, e = R.trou - c, xP = -0.5 * H_PASSAGE * ALLONGE, rr = (R.extD + R.trou) / 2, hr = (R.trou - R.extD) / 2;
  const P = [
    [-0.15, c + 0.0045, 0.0035, 0], [-0.095, c + 0.005, 0.004, 0], [1.55 * xP, c + 0.1 * e, 0.0075, 0.03], [1.08 * xP, c + 0.27 * e, 0.014, 0.12],
    [0.98 * xP, c + 0.5 * e, 0.0165, 0.3], [1.1 * xP, c + 0.74 * e, 0.0135, 0.55], [1.75 * xP, c + 0.9 * e, 0.0085, 0.8],
    [-0.105, R.trou - 0.0072, 0.0066, 0.95], [-0.2, R.trou - 0.0072, 0.0066, 1], [-0.36, rr, hr, 1], [-0.84, rr, hr, 1],
  ];
  return adoucirMilieu(P);
}

export function creerEauFond({ R, ALLONGE, L_TUBE, basse = false }) {
  const objet = new THREE.Group();
  objet.userData.entier = true; // ronde : elle ne se retourne pas avec la coupe ; le côté ouvert est lu sur le témoin
  const temoin = new THREE.Object3D(); // demi-forme vide : poserMiroirs la retourne, elle dit où est la moitié fermée
  temoin.userData.demi = true;

  const rAlesage = R.carotte * 1.02, rFace = R.trou * 0.9985, xPassage = -0.5 * H_PASSAGE * ALLONGE;
  let xB = -0.041 * ALLONGE, ecart = 0.003 * ALLONGE;

  const communs = {
    uT: { value: 0 }, uOpacite: { value: 0 }, uPhi: { value: 0 }, uTors: { value: 0 }, uFerme: { value: new THREE.Vector2(0, -1) },
    uCollet: { value: -1e9 }, uLoin: { value: -8 }, uCharge: { value: 1 }, uPx: { value: 1 }, uFlou: { value: 0 },
    uPropre: { value: EAU_PROPRE.clone() }, uVif: { value: VIF_PROPRE.clone() }, uSale: { value: EAU_SALE }, uSaleVif: { value: EAU_SALE_VIVE }, uTrouble: { value: EAU_TROUBLE },
  };
  // une seule source de programme pour les deux enveloppes (uRetour : 0 descente, 1 sortie et remontée)
  const matiere = (retour) => new THREE.ShaderMaterial({
    uniforms: { ...communs, uDevant: { value: 0 }, uDevantLoin: { value: 0 }, uDerriere: { value: 1 }, uRetour: { value: retour ? 1 : 0 } },
    vertexShader: `attribute float aTau;
attribute float aS;
attribute float aAngle;
attribute float aLoin;
attribute float aFilm;
uniform float uLoin;
varying float vTau;
varying float vS;
varying float vAngle;
varying float vX;
varying float vFilm;
varying vec2 vRond;
varying vec3 vN;
varying vec3 vVue;
void main() {
  vec3 p = position;
  p.x = mix(p.x, uLoin, aLoin);
  float d = aLoin * (position.x - p.x); // bout loin : la remontée se prolonge au même pas
  vS = aS + d; vTau = aTau + d / ${V_REMONTE.toFixed(3)};
  vAngle = aAngle; vX = p.x; vFilm = aFilm; vRond = p.yz;
  vN = normalMatrix * normal;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vVue = -mv.xyz;
  gl_Position = projectionMatrix * mv;
}`,
    fragmentShader: `uniform float uT;
uniform float uOpacite;
uniform float uPhi;
uniform float uTors;
uniform vec2 uFerme;
uniform float uCollet;
uniform float uCharge;
uniform float uFlou;
uniform float uPx;
uniform float uDevant;
uniform float uDevantLoin;
uniform float uDerriere;
uniform float uRetour;
uniform vec3 uPropre;
uniform vec3 uVif;
uniform vec3 uSale;
uniform vec3 uSaleVif;
uniform vec3 uTrouble;
varying float vTau;
varying float vS;
varying float vAngle;
varying float vX;
varying float vFilm;
varying vec2 vRond;
varying vec3 vN;
varying vec3 vVue;
float h2(vec2 p) { p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
// bruit doux ; x fait le tour (nx cases), y : temps de parcours (avance avec l'eau, 64 cases)
float bruit(vec2 p, float nx) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float x0 = mod(i.x, nx), x1 = mod(i.x + 1.0, nx), y0 = mod(i.y, 64.0), y1 = mod(i.y + 1.0, 64.0);
  return mix(mix(h2(vec2(x0, y0)), h2(vec2(x1, y0)), f.x), mix(h2(vec2(x0, y1)), h2(vec2(x1, y1)), f.x), f.y);
}
void main() {
  if (vX < uCollet) discard;
  // couche mince d'eau : on la traverse plus longtemps là où elle fuit le regard, elle y est plus dense (comme dans un tube
  // de verre) ; de face, presque rien : les pièces du dedans restent nettes
  float nv = abs(dot(normalize(vN), normalize(vVue)));
  float epais = 1.0 / (0.13 + nv);
  float devant = 1.0 - smoothstep(-0.03, 0.03, dot(normalize(vRond), uFerme)); // moitié ouverte de la coupe
  float cote = mix(uDerriere, mix(uDevant, uDevantLoin, smoothstep(0.7, 1.7, vS)), devant);
  if (cote * uOpacite < 0.004) discard;
  float t = vTau - uT; // place dans l'eau (elle avance avec elle)
  vec3 col; float a;
  if (uRetour < 0.5) {
    // ---- descente : filets d'eau propre, lisses et continus, un peu plus clairs là où passe une traînée
    const float NF = 16.0;
    float q = vAngle * NF, n = floor(q), d = abs(fract(q) - 0.5) * 2.0;
    float w = max(fwidth(q) * 2.0, 0.0);
    float filet = (1.0 - smoothstep(0.1, 0.42 + w, d)) * mix(1.0, 1.0 - smoothstep(0.2, 0.55, nv), devant); // (vue de face, l'eau devant la carotte ne la raie pas)
    float g = fract((uT - vTau) / ${PERIODE.toFixed(3)} + h2(vec2(n, 3.0))); // 0 : tête de la traînée, 1 : bout de sa traîne
    float dg = fwidth(vTau) / ${PERIODE.toFixed(3)};
    float traine = pow(1.0 - g, 2.2) * smoothstep(0.0, 0.02 + 1.5 * dg, g) * (1.0 - smoothstep(0.2, 0.5, dg));
    float nappe = 1.0 - exp(-0.085 * epais);
    float fil = filet * (0.2 + 0.55 * traine) * (1.0 - smoothstep(0.25, 0.7, w));
    a = 1.0 - (1.0 - nappe) * (1.0 - fil);
    col = mix(uPropre, uVif, clamp(0.25 + 0.7 * traine * filet, 0.0, 1.0));
  } else {
    // ---- sortie par les passages de la couronne, face, remontée
    float s = max(vS, 0.0);
    float prox = 1.0 - smoothstep(${(0.45 * PRES).toFixed(3)}, ${PRES.toFixed(3)}, s); // panaches des passages, puis eau mêlée
    // angle vu de la couronne, là où elle était quand cette eau est sortie (l'eau tourne moins vite qu'elle : traînée en hélice)
    float ang = (vAngle * ${TOUR.toFixed(6)} - uPhi - uTors * max(s - 0.05, 0.0)) * ${(N_PASSAGES / TOUR).toFixed(6)};
    float dA = abs(fract(ang + 0.5) - 0.5) * ${(TOUR / N_PASSAGES).toFixed(6)}; // rad du milieu du passage le plus proche
    float large = ${DEMI_PASSAGE.toFixed(4)} * 1.05 + 0.36 * smoothstep(0.06, 0.62, s); // le panache s'étale en montant
    float flou = 0.018 + 0.2 * smoothstep(0.05, 0.5, s);
    float pan = mix(1.0 - smoothstep(large - flou, large + flou, dA), 0.7, uFlou); // (rotation rapide : les panaches se fondent)
    float n1 = bruit(vec2(vAngle * 28.0 - uTors * 0.35 * min(s, 2.0) * 28.0 / ${TOUR.toFixed(4)}, t * 5.0), 28.0);
    float n2 = ${basse ? '0.5' : `bruit(vec2(vAngle * 72.0 - uTors * 0.35 * min(s, 2.0) * 72.0 / ${TOUR.toFixed(4)}, t * 11.0 + 7.0), 72.0)`};
    float nuage = 0.65 * n1 + 0.35 * n2; // volutes de boue, étirées dans le sens de l'eau
    // l'eau se charge : bleue au fond du passage, brune une fois sortie
    float sale = smoothstep(0.07, 0.46, s + 0.14 * (nuage - 0.5)) * uCharge;
    // filets clairs, longs et fins, dans le sens de l'eau
    float traine = smoothstep(0.56, 0.86, bruit(vec2(vAngle * 64.0 - uTors * 0.35 * min(s, 2.0) * 64.0 / ${TOUR.toFixed(4)}, t * 2.0 + 3.0), 64.0) * 0.8 + 0.2 * nuage)
      * (1.0 - smoothstep(0.35, 0.9, fwidth(vAngle) * 64.0)) * (1.0 - smoothstep(0.35, 0.9, fwidth(vTau) * 2.0));
    float plein = mix(1.0, pan, prox);
    float force = mix(0.3, 1.7, prox * (1.0 - 0.6 * smoothstep(0.08, 0.75, s)));
    float nappe = 1.0 - exp(-force * (0.55 + 0.9 * nuage) * min(epais, 3.5) * 0.9);
    a = 1.0 - (1.0 - nappe * plein) * (1.0 - 0.22 * traine * plein);
    if (vFilm > 0.5) {
      // film sur la face de coupe : très mince entre la couronne et le roc, l'eau y file des passages vers la paroi
      float spir = 0.5 + 0.5 * sin(ang * 6.2832 * 3.0 + vTau * 9.0 - uT * 5.0);
      a = mix(0.12 + 0.34 * spir * spir * (0.4 + 0.6 * nuage), 0.5, pan);
      sale = clamp(mix(0.75, 0.12, pan) + 0.25 * smoothstep(0.02, 0.08, s), 0.0, 1.0) * uCharge;
    }
    vec3 propre = mix(uPropre, uVif, 0.18 + 0.5 * traine), brun = mix(uSale * (0.62 + 0.55 * nuage), uSaleVif, 0.7 * traine), trouble = uTrouble * (0.8 + 0.4 * nuage);
    col = mix(mix(propre, trouble, sale), mix(trouble, brun, sale), sale);
  }
  a *= cote * uOpacite;
  if (a < 0.004) discard;
  gl_FragColor = vec4(col, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
  const matD = matiere(false), matR = matiere(true);
  const descente = new THREE.Mesh(new THREE.BufferGeometry(), matD), retour = new THREE.Mesh(new THREE.BufferGeometry(), matR);
  // entre le verre du tube intérieur (4,1) et celui du tube extérieur (4,2) ; après lui (coupe-verre.js)
  descente.renderOrder = 4.15; retour.renderOrder = 4.25;

  /** Surface de révolution d'une ligne [[x, r], …], dans le sens de l'eau ; v : vitesse ; s0 : place au départ. */
  function revolution(lignes, seg) {
    const P = [], N = [], T = [], S = [], A = [], L = [], F = [], idx = [];
    let tau = 0;
    for (const { pts, v, s0 = 0, tau0 = null, loin = false, film = 0 } of lignes) {
      let s = s0; if (tau0 != null) tau = tau0;
      const base = P.length / 3, n = pts.length;
      for (let i = 0; i < n; i++) {
        if (i) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); s += d; tau += d / v; }
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const tx = (b[0] - a[0]) / l, tr = (b[1] - a[1]) / l;
        for (let k = 0; k <= seg; k++) {
          const an = (k / seg) * TOUR, c = Math.cos(an), z = Math.sin(an);
          P.push(pts[i][0], pts[i][1] * c, pts[i][1] * z); N.push(-tr, tx * c, tx * z);
          T.push(tau); S.push(s); A.push(k / seg); L.push(loin && i === n - 1 ? 1 : 0); F.push(film);
        }
      }
      for (let i = 0; i < n - 1; i++) for (let k = 0; k < seg; k++) { const q = base + i * (seg + 1) + k, u = q + seg + 1; idx.push(q, u, q + 1, q + 1, u, u + 1); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    for (const [nom, l] of [['aTau', T], ['aS', S], ['aAngle', A], ['aLoin', L], ['aFilm', F]]) g.setAttribute(nom, new THREE.Float32BufferAttribute(l, 1));
    g.setIndex(idx);
    return g;
  }
  function construire() {
    const seg = basse ? 40 : 72, rm = (R.intD + R.extI) / 2, r0 = 0.98 * R.intD, rA = R.carotte * 1.008;
    const coude = (l, n = 4) => adoucirMilieu(l, n);
    // descente : du haut du tube intérieur jusqu'à la face, par l'écart du tube intérieur et le long de la carotte
    const D = [[-L_TUBE + 0.02, rm], ...coude([
      [xB - 0.3, rm], [xB - 0.08, rm], [xB - 0.02, rm - 0.0015], [xB + 0.45 * ecart, r0 + 0.001], [xB + ecart + 0.03, (r0 + rAlesage) / 2],
      [-0.03 * ALLONGE + 0.02, rA + 0.001], [-0.1, rA], [1.6 * xPassage, rA + 0.002], [1.02 * xPassage, rAlesage + 0.006],
    ])];
    // sortie : au travers du passage d'eau, coude contre la paroi, le long de la couronne, puis entre le tube et la paroi
    const rr = (R.extD + R.trou) / 2 + 0.002;
    const U = [...coude([
      [xPassage, rAlesage], [xPassage, rAlesage + 0.3 * (rFace - rAlesage)], [xPassage, rAlesage + 0.72 * (rFace - rAlesage)], [1.25 * xPassage, rFace - 0.004], [1.8 * xPassage, rFace],
      [-0.12, rFace], [-0.3, rFace], [-0.066 * ALLONGE, rFace], [-0.09 * ALLONGE, rr], [-1.2, rr],
    ]), [-2.4, rr]];
    const F = [[0.0035, rAlesage], [0.0035, rAlesage + 0.35 * (rFace - rAlesage)], [0.0035, rAlesage + 0.7 * (rFace - rAlesage)], [0.0035, rFace]];
    const avD = descente.geometry, avR = retour.geometry;
    descente.geometry = revolution([{ pts: D, v: V_DESCEND }], seg);
    retour.geometry = revolution([{ pts: U, v: V_REMONTE, tau0: 0, loin: true }, { pts: F, v: V_REMONTE, tau0: 0, film: 1 }], seg);
    avD.dispose(); avR.dispose();
  }
  construire();

  // ---------------------------------------------------------------- débris de roc (cuttings) : grains coupés à la face,
  // chassés par l'eau dans les passages, qui remontent moins vite qu'elle entre le tube et la paroi. Une seule géométrie ;
  // deux groupes : près de la couronne (ils sortent des passages) et plus haut, dans une fenêtre qui suit la caméra
  // (densité constante par unité de longueur, quel que soit le tube).
  const FENETRE = 5; // unités de scène couvertes par les grains loin de la couronne
  const nPres = basse ? 240 : 800, nLoin = Math.round(FENETRE * (basse ? 50 : 170));
  const gD = new THREE.BufferGeometry();
  {
    let graine = 7;
    const h = () => { graine = (graine * 16807) % 2147483647; return graine / 2147483647; };
    const G = [], H = [];
    for (let i = 0; i < nPres + nLoin; i++) { G.push(h(), h(), h(), h()); H.push(h(), i < nPres ? 0 : 1, h(), h()); }
    gD.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((nPres + nLoin) * 3), 3));
    gD.setAttribute('aG', new THREE.Float32BufferAttribute(G, 4));
    gD.setAttribute('aH', new THREE.Float32BufferAttribute(H, 4));
  }
  const matGrains = new THREE.ShaderMaterial({
    uniforms: { ...communs, uTD: { value: 0 }, uFen: { value: 0.6 }, uEch: { value: 500 }, uDevant: { value: 1 }, uDebris: { value: 0 } },
    vertexShader: `attribute vec4 aG;
attribute vec4 aH;
uniform float uTD;
uniform float uFen;
uniform float uPhi;
uniform float uTors;
uniform float uLoin;
uniform float uCollet;
uniform float uEch;
uniform float uPx;
uniform float uDevant;
uniform float uDebris;
uniform float uOpacite;
uniform vec2 uFerme;
varying float vA;
varying vec4 vG;
void main() {
  float v = mix(0.8, 1.15, aH.z), s, x, r, an, a;
  const float rC = ${(R.carotte * 1.03).toFixed(5)}, rT = ${(R.trou * 0.996).toFixed(5)};
  if (aH.y < 0.5) { // coupé à la face, chassé vers le passage voisin, puis le long de la couronne
    s = mod(aG.x * ${PRES.toFixed(3)} + uTD * v, ${PRES.toFixed(3)});
    float r0 = mix(rC, rT - 0.012, aH.w), sF = rT - r0, k = clamp(s / sF, 0.0, 1.0), m = max(s - sF, 0.0);
    float q = aG.y * ${N_PASSAGES.toFixed(1)}, p = floor(q), e = fract(q) - 0.5;
    r = min(r0 + s, rT);
    x = mix(0.004, ${xPassage.toFixed(5)}, smoothstep(0.35, 1.0, k)) - m;
    an = p + e * mix(0.95, 0.2, smoothstep(0.0, 0.9, k)) + (fract(e * 7.7) - 0.5) * min(0.1 + 1.1 * m, 0.95);
    an = an * ${(TOUR / N_PASSAGES).toFixed(6)} + uPhi + uTors * m;
    a = smoothstep(0.0, 0.012, s) * (1.0 - smoothstep(${(0.72 * PRES).toFixed(3)}, ${PRES.toFixed(3)}, s));
  } else {
    s = uFen + mod(aG.x * ${FENETRE.toFixed(2)} + uTD * v - uFen, ${FENETRE.toFixed(2)});
    x = -s; r = rT; an = aG.y * ${TOUR.toFixed(6)} + uTors * 0.35 * min(s, 2.0);
    a = smoothstep(0.0, 0.5, s - uFen) * (1.0 - smoothstep(${(FENETRE - 0.9).toFixed(2)}, ${FENETRE.toFixed(2)}, s - uFen));
  }
  // entre le corps (couronne, puis alésoir et tube) et la paroi
  float corps = mix(${(R.trou * 0.985).toFixed(5)}, ${((R.extD + 0.003)).toFixed(5)}, smoothstep(${(0.066 * ALLONGE).toFixed(3)}, ${(0.09 * ALLONGE).toFixed(3)}, -x));
  if (x < ${(-0.03 * ALLONGE).toFixed(3)}) r = mix(corps, ${(R.trou * 0.995).toFixed(5)}, aH.x);
  vec3 p3 = vec3(x, r * cos(an), r * sin(an));
  float devant = 1.0 - smoothstep(-0.05, 0.05, dot(normalize(p3.yz), uFerme));
  vG = aG;
  vA = a * uDebris * uOpacite * mix(1.0, uDevant, devant) * step(uCollet, x) * step(uLoin, x);
  vec4 mv = modelViewMatrix * vec4(p3, 1.0);
  gl_Position = vA > 0.01 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0);
  // 5 à 14 mm à l'écran : poudre et petits éclats, au plus 2 mm de roc agrandis 7 fois (une couronne imprégnée fait une
  // poudre fine ; valeur non validée), jamais sous 1,9 pixel
  gl_PointSize = clamp((0.0045 + 0.0095 * aG.z * aG.z * aG.z) * uEch / max(-mv.z, 0.01), 1.9 * uPx, 22.0 * uPx);
}`,
    fragmentShader: `varying float vA;
varying vec4 vG;
void main() {
  // éclat de roc : polygone irrégulier, une facette éclairée
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float d = 0.0, l = 0.0;
  for (int i = 0; i < 5; i++) {
    float f = float(i), an = (f + vG.x * 9.0) * 1.2566 + 0.5 * sin(vG.y * 40.0 + f * 2.3);
    vec2 u = vec2(cos(an), sin(an));
    float q = dot(p, u) / (0.62 + 0.34 * fract(vG.w * 13.0 + f * 0.37));
    if (q > d) { d = q; l = 0.5 + 0.5 * dot(u, vec2(-0.4, -0.9)); }
  }
  float a = vA * (1.0 - smoothstep(0.82, 1.0, d));
  if (a < 0.02) discard;
  vec3 c = vG.w < 0.4 ? vec3(0.40, 0.35, 0.29) : vG.w < 0.66 ? vec3(0.78, 0.70, 0.58) : vG.w < 0.8 ? vec3(0.42, 0.27, 0.21) : vec3(0.10, 0.09, 0.08);
  gl_FragColor = vec4(c * mix(0.55, 1.15, l), a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
    transparent: true, depthWrite: false,
  });
  const grains = new THREE.Points(gD, matGrains);
  grains.renderOrder = 5.2; // par-dessus la nappe du plan de coupe (5) : on les voit dans la bande brune

  // ---------------------------------------------------------------- flèches : peu, mais franches ; une pointe tous les PAS_FLECHE
  // sur chaque bord de la coupe, qui avance avec l'eau : bleu clair vers la couronne, sable vers le collet. Même taille à
  // l'écran de loin comme de près (entre deux bornes), plus large que le passage : on lit le sens d'un coup d'œil. Vue de
  // loin (tout le carottier) : une sur deux s'efface, puis une sur quatre… : jamais plus de MAX_FLECHES par bord à l'écran.
  const PAS_FLECHE = 0.9, N_FLECHES = 12, MAX_FLECHES = 7; // (par bord et par sens ; fenêtre qui suit la caméra)
  const gF = new THREE.BufferGeometry();
  {
    const C = [], Q = [], idx = [];
    for (const sens of [1, -1]) for (const bord of [1, -1]) for (let i = 0; i < N_FLECHES; i++) {
      const b = C.length / 4;
      for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { C.push(x, y, sens, bord); Q.push(i); }
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    gF.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((C.length / 4) * 3), 3));
    gF.setAttribute('aC', new THREE.Float32BufferAttribute(C, 4));
    gF.setAttribute('aI', new THREE.Float32BufferAttribute(Q, 1));
    gF.setIndex(idx);
  }
  const matFleches = new THREE.ShaderMaterial({
    uniforms: { ...communs, uVue: { value: 0 }, uEcran: { value: new THREE.Vector2(1, 1) }, uHaut: { value: 0 }, uBas: { value: 0 }, uFond: { value: 0 }, uForce: { value: 1 }, uTF: { value: 0 }, uPas: { value: PAS_FLECHE }, uImpair: { value: 1 }, uGrand: { value: 1 } },
    vertexShader: `attribute vec4 aC;
attribute float aI;
uniform float uTF;
uniform float uPas;
uniform float uImpair;
uniform float uGrand;
uniform float uVue;
uniform vec2 uEcran;
uniform float uPx;
uniform float uHaut;
uniform float uBas;
uniform float uFond;
uniform float uCollet;
uniform float uLoin;
uniform float uForce;
uniform float uOpacite;
varying vec2 vQ;
varying float vSens;
varying float vA;
void main() {
  float L = uPas * ${N_FLECHES.toFixed(1)};
  float sens = aC.z, r = sens > 0.0 ? ${((R.intD + R.extI) / 2).toFixed(5)} : ${((R.extD + R.trou) / 2).toFixed(5)};
  // place le long du trou : la file avance avec l'eau, dans une fenêtre centrée sur la vue (rien ne saute quand elle glisse)
  float fil = sens * uTF * (sens > 0.0 ? 1.0 : ${(V_REMONTE / V_DESCEND).toFixed(4)});
  float d = uVue - 0.5 * L, x = d + mod(aI * uPas + fil - d, L);
  float impair = mod(floor((x - fil) / uPas + 0.5), 2.0); // (une sur deux : elle s'efface quand on recule)
  // seulement là où le passage est droit : entre les tubes (du haut du tube intérieur à l'écart), et le long du tube extérieur
  float x0 = sens > 0.0 ? uHaut : max(uCollet, uLoin), x1 = sens > 0.0 ? uBas : uFond;
  vA = uForce * uOpacite * mix(1.0, uImpair, impair) * smoothstep(x0, x0 + 0.12, x) * (1.0 - smoothstep(x1 - 0.12, x1, x)) * smoothstep(0.5 * L, 0.42 * L, abs(x - uVue));
  vec4 c = projectionMatrix * modelViewMatrix * vec4(x, aC.w * r, 0.013, 1.0);
  vec4 e = projectionMatrix * modelViewMatrix * vec4(x + 0.05 * sens, aC.w * r, 0.013, 1.0);
  vec2 pc = c.xy / c.w * 0.5 * uEcran, dir = e.xy / e.w * 0.5 * uEcran - pc;
  float l = length(dir);
  dir = l > 1e-4 ? dir / l : vec2(1.0, 0.0);
  float T = clamp(l / 0.05 * 0.034, 8.0 * uGrand * uPx, 17.0 * uGrand * uPx); // demi-longueur (pixels)
  vQ = aC.xy; vSens = sens;
  vec2 o = (dir * aC.x + vec2(-dir.y, dir.x) * aC.y * 0.86) * T * 1.25;
  gl_Position = vA > 0.01 ? vec4((pc + o) / (0.5 * uEcran) * c.w, c.zw) : vec4(2.0, 2.0, 2.0, 1.0);
}`,
    fragmentShader: `uniform vec3 uPropre;
uniform vec3 uVif;
varying vec2 vQ;
varying float vSens;
varying float vA;
void main() {
  // pointe : triangle échancré, liseré sombre autour (lisible sur l'acier clair comme sur le roc)
  vec2 p = vec2(vQ.x * 1.25, abs(vQ.y) * 1.25);
  float bord = (0.95 - p.x) * 0.5 - p.y;           // côtés
  float creux = p.x + 0.85 - 0.42 * (1.0 - p.y);   // dos échancré
  float d = min(bord * 0.9, creux);
  float px = fwidth(vQ.x) * 1.25;
  float a = smoothstep(-0.16 - px, -0.16, d), plein = smoothstep(-0.02 - px, 0.02, d);
  if (a * vA < 0.01) discard;
  vec3 clair = vSens > 0.0 ? mix(uVif, vec3(1.0), 0.55) : vec3(1.0, 0.80, 0.52);
  vec3 sombre = vSens > 0.0 ? uPropre * 0.18 : vec3(0.045, 0.026, 0.012);
  gl_FragColor = vec4(mix(sombre, clair, plein), a * vA * mix(0.8, 1.0, plein));
  #include <colorspace_fragment>
}`,
    transparent: true, depthWrite: false, depthTest: false, toneMapped: false, side: THREE.DoubleSide,
  });
  const fleches = new THREE.Mesh(gF, matFleches);
  fleches.renderOrder = 5.5; // par-dessus la nappe du plan de coupe (5), sous les contours (6)
  temoin.add(fleches); // (dans le plan de coupe : elles se retournent avec lui)

  fleches.frustumCulled = false; fleches.raycast = () => {}; fleches.visible = false;
  for (const o of [descente, retour, grains]) { o.frustumCulled = false; o.raycast = () => {}; o.visible = false; objet.add(o); }

  // ---------------------------------------------------------------- à chaque image
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _t = new THREE.Vector2();
  let op = 0, charge = 1, debris = 0, bleu = 1, premier = true, phi = 0, angle0 = 0, minPx = 4.5;
  const vers = (v, but, dt, tau) => (premier ? but : v + (but - v) * (1 - Math.exp(-dt / tau)));
  /**
   * visible : opacité de l'eau (0 à 1) ; debit : débit vu (0 à 1) ; dt, dtReel ; saut : on arrive d'un coup ;
   * angle (tours de la couronne), tours (par seconde) ; fore ; bleue : eau propre en bleu (sinon grise claire) ;
   * verre : tubes en verre ; entiere : couronne entière (0 à 1) ; loin : 0 à 1, circuit montré en grand (vue de très près :
   * les enveloppes s'effacent) ; xVue : milieu de la vue (repère du carottier) ; collet, bout : cotes du haut.
   * Rend vrai si la coupe est vue de face (la nappe du plan de coupe peut alors passer par-dessus tout).
   */
  function maj(e) {
    premier = premier || !!e.saut;
    const dr = e.dtReel;
    op = vers(op, e.visible, dr, 0.18);
    charge = vers(charge, e.fore ? 1 : 0.4, dr, 0.8);
    debris = vers(debris, e.fore ? 1 : 0, dr, 0.8);
    bleu = vers(bleu, e.bleue ? 1 : 0, dr, 0.3);
    premier = false;
    const vu = op > 0.004;
    objet.updateWorldMatrix(true, false); temoin.updateWorldMatrix(true, false);
    const deFace = -e.camera.getWorldDirection(_a).dot(_b.set(0, 0, 1).transformDirection(temoin.matrixWorld)) > 0.72 && e.entiere < 0.5;
    descente.visible = retour.visible = vu;
    grains.visible = vu && debris > 0.01;
    const forceF = 1 - Math.min(1, 2 * e.entiere); // (couronne entière : la coupe est fermée, pas de flèches)
    fleches.visible = vu && forceF > 0.01;
    if (!vu) return deFace;
    // moitié fermée de la coupe, lue sur le témoin (miroir ou rotation : coupe.js en décide)
    objet.worldToLocal(_a.setFromMatrixPosition(temoin.matrixWorld)); objet.worldToLocal(temoin.localToWorld(_b.set(0, 0, -1))).sub(_a);
    communs.uFerme.value.set(_b.y, _b.z).normalize();
    const dt = Math.min(e.dt, 1.5 * Math.max(dr, 1 / 120)) * e.debit, omega = Math.min(TOUR * (e.tours || 0), TORSION_MAX);
    communs.uT.value = (communs.uT.value + dt) % BOUCLE;
    matGrains.uniforms.uTD.value += dt * V_DEBRIS;
    const uF = matFleches.uniforms;
    uF.uTF.value = (uF.uTF.value + dt * V_DESCEND) % (PAS_FLECHE * N_FLECHES * 1024); // (multiple de tous les pas : aucun saut)
    uF.uVue.value = Math.min(e.xVue ?? 0, 0); uF.uForce.value = forceF;
    uF.uHaut.value = -L_TUBE + 0.1; uF.uBas.value = xB - 0.06; uF.uFond.value = -0.1 * ALLONGE;
    e.renderer.getDrawingBufferSize(uF.uEcran.value);
    { // pas des flèches selon le recul de la caméra (largeur vue) ; largeur minimale des nappes minces du plan de coupe
      const D = objet.localToWorld(_a.set(uF.uVue.value, 0, 0)).distanceTo(e.camera.position);
      const pxU = (0.5 * (uF.uEcran.value.y / e.renderer.getPixelRatio()) * e.camera.projectionMatrix.elements[5]) / D; // pixels CSS par unité
      minPx = THREE.MathUtils.clamp(0.45 * pxU * (R.extD + R.trou - R.intD - R.extI), 1.6, 4.5);
      const large = (2 * D) / e.camera.projectionMatrix.elements[0], lv = Math.max(0, Math.log2(large / MAX_FLECHES / PAS_FLECHE)), n = Math.floor(lv);
      uF.uPas.value = PAS_FLECHE * 2 ** n;
      uF.uImpair.value = 1 - THREE.MathUtils.smoothstep(lv - n, 0.4, 0.7);
      uF.uGrand.value = THREE.MathUtils.clamp(uF.uEcran.value.x / e.renderer.getPixelRatio() / 1200, 0.8, 1.9);
    }
    communs.uOpacite.value = op;
    // angle des panaches : celui de la couronne ; quand elle tourne trop vite pour l'œil, ils tournent plus lentement et se fondent
    const vite = TOUR * (e.tours || 0) > TORSION_MAX * 1.2;
    communs.uFlou.value = vers(communs.uFlou.value, vite ? 1 : 0, dr, 0.25);
    phi = vite ? phi - TOUR * (e.angle - angle0) * (omega / (TOUR * e.tours)) : -e.angle * TOUR;
    angle0 = e.angle;
    communs.uPhi.value = phi % TOUR;
    communs.uTors.value = vers(communs.uTors.value, (0.62 * omega) / V_REMONTE, dr, 0.6);
    communs.uCharge.value = charge;
    communs.uCollet.value = e.collet; communs.uLoin.value = e.bout;
    communs.uPropre.value.copy(EAU_CLAIRE).lerp(EAU_PROPRE, bleu); communs.uVif.value.copy(VIF_CLAIR).lerp(VIF_PROPRE, bleu);
    // moitié avant : seulement avec les tubes en verre (coupe hachurée : rien devant) ; couronne entière : panaches bien vus
    const v = e.verre ? 1 : 0, loin = e.loin ?? 1;
    matD.uniforms.uDevant.value = matD.uniforms.uDevantLoin.value = 0.8 * v * loin * (0.55 + 0.45 * bleu);
    matD.uniforms.uDerriere.value = loin;
    matR.uniforms.uDevant.value = v * (0.2 + 0.8 * e.entiere) * loin;
    matR.uniforms.uDevantLoin.value = v * 0.1 * loin;
    matR.uniforms.uDerriere.value = 1;
    matGrains.uniforms.uDevant.value = v * (0.45 + 0.55 * e.entiere);
    matGrains.uniforms.uDebris.value = debris;
    matGrains.uniforms.uFen.value = Math.max(0.55 * PRES, -(e.xVue ?? 0) - FENETRE / 2);
    e.renderer.getDrawingBufferSize(_t);
    communs.uPx.value = e.renderer.getPixelRatio();
    matGrains.uniforms.uEch.value = 0.5 * _t.y * e.camera.projectionMatrix.elements[5];
    return deFace;
  }
  return {
    objet, temoin, maj,
    /** Bas du boîtier d'arrache-carotte (x, à l'écran) et écart sous lui : le chemin de l'eau y passe. */
    bas(o) { if (Math.abs(o.xB - xB) < 1e-5 && Math.abs(o.ecart - ecart) < 1e-5) return; xB = o.xB; ecart = o.ecart; construire(); },
    /** Largeur minimale à l'écran (pixels CSS) d'une nappe du plan de coupe : assez pour la voir, sans toucher sa voisine. */
    get minPx() { return minPx; },
    get etapes() { return etapesEau({ R, ALLONGE, xB, ecart }); },
    liberer() { for (const o of [descente, retour, grains, fleches]) { o.geometry.dispose(); o.material.dispose(); } },
  };
}
