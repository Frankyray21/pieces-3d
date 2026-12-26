// Coupe du trou (coupe.js) et vue « Tête » (tete-carottier.js) : aides visuelles, pour que l'image s'explique toute seule
// (François, formateur, 2026-12-21 : « visuel éducatif peut être amélioré »).
//  1. Projecteur : la pièce dont on parle garde ses vraies couleurs, le reste recule (plus sombre, moins coloré). Un
//     uniforme par pièce ajouté aux matières (projeter) : rien à recompiler en route, pas de passe de plus.
//  2. Tourne / ne tourne pas : anneau de flèches orange autour de l'axe, à la vitesse de la pièce ; signe blanc et fixe
//     (rotation barrée) sur ce qui ne tourne pas. Dans la vue « Tête », ce qui tourne tourne vraiment (TT.pedago.tourner).
//  3. Flèches : mouvement (orange) ou effort et pression (jaune vers rouge), avec un trait blanc au bout quand la pièce bute.
//     Le coup de l'étape (coupe-coups.js) : l'effort grandit, puis un éclat part du contact et l'image tremble un peu.
//  4. L'idée clé du chapitre, en grand dans la vue, et un « pourquoi » très court (à la place de la ligne du pied) ; une
//     phrase par temps : ce qui se prépare, puis ce que ça donne.
//  5. Légende des couleurs, seulement celles de l'image. 6. Bouton « Aides » pour tout masquer.
// Flèches et anneaux : deux dessins en tout par scène (instances) ; largeur constante à l'écran, longueur dans la scène ;
// une flèche tourne autour de sa ligne pour rester face à la caméra (juste vue de partout).
//
// creerAides({ panneau, vue, camera, tout, R, ALLONGE, rectDans, basse }) rend :
//  - habiller(objets) : matières de la coupe (avant prechauffer) ; objets : [[nom de pièce, objet]…] ;
//  - tete(TT), envelopper() : matières de la vue « Tête » (avant TT.preparer, puis à chaque passe de préparation) ;
//  - maj(o) à chaque image, après la caméra et avant le rendu ; apres() juste après le rendu ;
//  - rects() : places à laisser libres (repère des calques) ; montrer(on) ; liberer().
import * as THREE from 'three';
import { ECART_U, avanceReglage, SERRE } from './coupe-coups.js'; // (écart)
import { T_ENSEMBLES, T_LONG, T_RANGS, T_SORTIE } from './coupe-trajet.js';
import { esc } from './outils.js';
import { POSE } from './pression-eau.js';
import { COUPS, DUREE_ECLAT, avanceEclat, creerEclats, eclatVerrous } from './coupe-coups.js';
import { GOUTTE } from './eau-front.js'; // (chapitre 4)
import { IDEES_VUES } from './coupe-pieces.js';
import './coupe-legende.css';
import { PASSE_OUVERTE, PASSE_POUSSE } from './coupe-bit.js'; // (chapitre 2)

const PROTO = THREE.Material.prototype;
const TAU = 2 * Math.PI;
const lisse = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const entre = (k, a, b) => lisse((k - a) / (b - a));

// Idée clé (3 à 9 mots) et « pourquoi » de chaque chapitre, par id de chapitre (comme COURTS de coupe.js) ; à plusieurs
// temps : [[idée, pourquoi], [moment, idée, pourquoi], …], moment dans l'unité du chapitre (COUPS, coupe-coups.js). Textes
// de l'agent « metier » (faits.md, vérifiés : vidéo Fordia « Core barrel », Epiroc, brevet US5020612).
const IDEES = {
  ensembles: [
    ['Au bout, la bit (couronne) coupe le roc', 'Derrière elle, 3 m de core barrel (carottier).'],
    [T_LONG / T_ENSEMBLES, 'Trois ensembles : outer tube, inner tube, overshot', 'Ils s\'emboîtent.'],
    [(T_RANGS - 0.4) / T_ENSEMBLES, 'L\'inner tube sort, l\'outer tube reste', 'Pas besoin de sortir les rods (tiges).'],
    [(T_RANGS + T_SORTIE) / T_ENSEMBLES, 'L\'inner tube (tube intérieur) reçoit 3 m de core', 'Le core entre par la bit et reste entier.'],
  ],
  forage: [
    ['La bit (couronne) coupe un anneau de roc', 'On pousse, elle tourne ; l\'eau sort la poudre de roc.'],
    [PASSE_OUVERTE, 'La bit (couronne) tourne, le core (carotte) ne tourne pas', 'L\'inner tube descend autour.'],
  ],
  roulements: [
    ['Les rods (tiges) tournent, pas l\'inner tube', 'Sinon, il userait le core (carotte).'],
    [0.47, 'Les thrust bearings (roulements) les séparent', 'Les billes roulent, pas le tube.'],
  ],
  eau: [
    ['L\'eau descend dans les rods (tiges)', 'Suis la goutte.'],
    [0.18, 'Le landing shoulder (épaulement) l\'arrête', 'L\'eau ne passe plus autour.'],
    [GOUTTE.entre, 'Elle traverse la tête, puis descend entre les tubes', 'C\'est son seul chemin vers la bit (couronne).'],
  ],
  ecart: [
    ['Un petit gap (écart) laisse sortir l\'eau au fond', 'Trop petit, la bit chauffe ; trop grand, le core est lavé.'],
    [ECART_U[0], 'À la surface, le spindle (broche) règle le gap (écart)', 'On desserre le lock nut (contre-écrou), on tourne, on resserre.'],
    [ECART_U[1], 'Roc tendre : un gap (écart) plus petit', 'L\'eau lave moins le core (carotte).'],
  ],
  verrous: [
    ['Les latches (verrous) tiennent le tube', 'Un ressort les garde sortis.'],
    [0.15, 'Le tube veut remonter : les latches bloquent', 'Le core (carotte), en entrant, le pousse vers le haut.'],
  ],
  appui: ['La landing ring (bague d\'appui) porte le tube', 'Le landing shoulder (épaulement) repose dessus.'],
  plein: [
    ['Tube plein : le core (carotte) pousse le tube', 'Il écrase les shut-off valves (soupapes).'],
    [COUPS.ferme, 'Valves (soupapes) fermées : la pression monte', 'L\'aiguille monte : on arrête.'],
  ],
  leve: [
    ['Rotation et pompe arrêtées, on lève les rods (tiges)', 'Tout monte, sauf l\'inner tube.'],
    [0.04, 'Le tube reste, le ressort se comprime', 'Le core (carotte), pris dans le roc, retient le tube.'],
  ],
  casse: [
    ['Le core lifter (arrache-carotte) serre, on tire', 'Dans son cône, plus on tire, plus il serre.'],
    [0.036, 'Le tube s\'appuie dans la bit (couronne)', 'La bit tire, pas la tête.'], // (on le voit ici : l'étape 9 montre la tête, 3 m plus haut)
    [COUPS.casse, 'Le core (carotte) casse au fond', 'Le core lifter le garde dans le tube.'],
  ],
  descend: [
    ['L\'overshot va chercher le tube plein', 'Il descend par son poids ; à plat ou en montant, la pompe le pousse.'],
    [COUPS.voit, 'L\'overshot arrive sur la spearhead (lance)', 'Le haut du tube.'],
  ],
  accroche: [
    ['La spearhead (lance) écarte les cliquets', 'Les lifting dogs (cliquets) glissent sur son cône.'],
    [COUPS.accroche, 'Accroché : l\'overshot tient le tube', 'Un ressort referme les lifting dogs.'],
  ],
  replie: [
    ['Le câble tire, les latches (verrous) se replient', 'La latch retracting case (douille) les rentre.'],
    [COUPS.libre, 'Libéré : le tube peut monter', 'Plus rien ne le retient.'],
  ],
  remonte: [
    ['Le wireline (câble) tire plus fort', 'Il porte le tube et ses 3 m de core.'],
    [COUPS.decolle, 'Le wireline (câble) remonte le tube, pas les rods (tiges)', 'On évite de dévisser toutes les tiges à chaque run (passe).'],
  ],
  surface: [
    ['L\'inner tube (tube intérieur) plein sort des rods (tiges)', 'Avec ses 3 m de core (carotte).'],
    [COUPS.trophee, 'Voici le core (carotte), cassé au fond', 'Le core lifter le tient.'],
    [COUPS.vide, 'L\'autre inner tube, vide, repart', 'Avec deux tubes, la foreuse attend moins.'],
  ],
  pompe: [
    ['La pompe démarre, la ball (bille) bouche la tête', 'L\'eau pousse dessus.'],
    [COUPS.pousse, 'La pompe pousse le tube vide vers le fond', 'Son poids aide ; à plat ou en montant, la pompe seule.'],
  ],
  arrive: [
    ['Le tube vide arrive, poussé par l\'eau', 'La landing ring (bague d\'appui) l\'attend.'],
    [COUPS.toc, 'La landing ring (bague) l\'arrête net', 'Le landing shoulder (épaulement) bute.'],
  ],
  pression: [
    ['La pression monte : le tube est posé', 'L\'eau pousse la ball (bille) dans sa bague.'],
    [POSE.cede, 'La ball (bille) passe d\'un coup : l\'eau repasse', 'La pression retombe : le foreur le voit au cadran.'],
  ],
  verrouille: [
    ['Les latches (verrous) sortent sous le raccord', 'Un ressort les pousse dehors.'],
    [COUPS.clac, 'Verrouillé : le tube ne peut plus remonter', 'Sinon, il remonterait pendant le forage.'],
  ],
  reprise: [
    ['L\'eau coule : on peut tourner', 'À sec, la bit (couronne) brûle.'],
    [COUPS.tourne + 2.6 / 18, 'La bit (couronne) descend en tournant', 'Puis elle touche le roc.'],
    [COUPS.avance - 2.2 / 18, 'Enfin, on avance', 'Le core (carotte) entre dans le tube vide.'],
  ],
  // vue « Tête » hors séquence, pendant qu'on fore : ses leçons (coupe-pieces.js, coupe.js)
  'lecon-eau': ['L\'eau traverse la tête, puis descend entre les tubes', 'C\'est son seul chemin vers la bit (couronne).'],
  'lecon-ecart': ['Le spindle (broche) règle le gap (écart)', 'Réglage fait à la surface ; le lock nut (contre-écrou) le garde.'],
  'lecon-verrous': ['Le tube veut remonter : les latches bloquent', 'Le core (carotte), en entrant, le pousse vers le haut.'],
  // vue « Couronne » : une phrase par cadrage ; bit-vide : le tube intérieur est remonté avec son arrache-carotte
  'bit-entiere': ['La bit (couronne) coupe, l\'eau sort la poudre de roc', 'L\'eau passe par les waterways (passages d\'eau) et refroidit la bit.'],
  'bit-ouverte': ['Le core lifter (arrache-carotte) laisse entrer le core', 'Bague fendue dans un cône : quand on lève, elle descend et serre le core (carotte).'],
  'bit-face': ['On coupe l\'anneau, on garde le centre', 'La matrice s\'use et découvre de nouveaux diamants.'],
  'bit-vide': ['L\'inner tube est remonté avec le core (carotte)', 'Le core lifter (arrache-carotte) et son boîtier sont partis avec lui.'],
  ...IDEES_VUES,
};

/** Endroits où une phrase ne se coupe pas : devant « : », « ; », « ! » et « ? » ; dans un terme et son français (« outer tube », « bit (couronne) »,
 *  « arrache-carotte ») ; après un petit mot (« le », « un », « pas »…), qui reste avec le suivant. */
const TERMES = /\b(?:(?:outer|inner|core|lifting|thrust|shut-off|lock|compression|clean|standing|return) [a-z]+|landing [a-z]+|latch(?: retracting)? [a-z]+|tubes? (?:intérieur|extérieur|vide|plein)|locking coupling)/gi;
const PETITS = /(^|[\s'(])(le|la|les|un|une|de|du|des|et|à|au|on|en|sa|son|ses|ne|pas|plus) (?=\S)/gi;
const insecable = (t) => t.replace(/ (?=[:;!?»(])/g, '\u00a0').replace(/\([^()]*\)/g, (m) => m.replace(/ /g, '\u00a0')).replace(TERMES, (m) => m.replace(/ /g, '\u00a0'))
  .replace(/([a-zé])-(?=[a-zé])/g, '$1-\u2060').replace(PETITS, '$1$2\u00a0').replace(PETITS, '$1$2\u00a0'); // (deux fois : « et la tige »)

/** Idée à montrer au moment v : l'entrée elle-même, ou, si elle a plusieurs temps, celle du moment. Séquence : venue(m), la phrase
 *  du moment m est arrivée (coupe-coups.js arriveePhrase : après l'éclat, et une seule fois quand le coup est revu). */
function ideeA(e, v, venue) {
  if (!e || typeof e[0] === 'string') return e || null;
  let r = e[0];
  for (let i = 1; i < e.length; i++) if (venue ? venue(e[i][0]) : v != null && v >= e[i][0]) r = e[i];
  if (!r.dite) r.dite = typeof r[0] === 'number' ? r.slice(1) : r;
  return r.dite;
}

// Pièces mises en lumière : poids de 0 (recule) à 1 (vraies couleurs). Vue « Tête » : par plan (sinon, les pièces dont
// parle l'explication, r.allume) ; coupe : par id de chapitre. Valeurs à l'œil.
const FOYERS_TETE = {
  lecon0: { butees: 1, boitier: 1, bouchon: 0.8, interieur: 0.8, ressort: 0.6, ecrou: 0.6, broche: 0.6 },
  lecon1: { corpsBas: 1, indicatrice: 1, bille: 1, soupapes: 1, epaulement: 0.7, corpsHaut: 0.5, douille: 0.4, boitier: 0.4, bouchon: 0.4 },
  plein: { soupapes: 1, rondelles: 0.8, boitier: 0.7, carotte: 1, bouchon: 0.6, interieur: 0.6, ecrou: 0.6 },
  'plein-verre': { soupapes: 1, rondelles: 0.8, boitier: 0.7, carotte: 1, bouchon: 0.6, interieur: 0.6, ecrou: 0.6 },
  retrait: { exterieur: 1, ressort: 1, ecrouBas: 0.8, soupapes: 0.7, boitier: 0.6, bouchon: 0.5, interieur: 0.5, carotte: 0.6 },
  overshot: { overshot: 1, cliquets: 1, axeCliquets: 1, ressortCliquets: 1, lance: 0.8 },
  cliquets: { overshot: 0.7, cliquets: 1, axeCliquets: 1, ressortCliquets: 1, lance: 1 },
  verrous: { verrous: 1, douille: 1, baseLance: 0.8, lance: 0.8, cliquets: 0.7, overshot: 0.6, piston: 0.8, raccordV: 0.5 },
};
const FOYERS_TROU = {
  forage: { couronne: 1, carotte: 1, alesoir: 0.7, exterieur: 0.4, interieur: 0.5, boitier: 0.5, arrache: 0.6, arretoir: 0.5 },
  ecart: { boitier: 1, couronne: 1, arrache: 0.4, carotte: 0.35, interieur: 0.6 },
  casse: { arrache: 1, carotte: 1, boitier: 0.8, couronne: 0.8, arretoir: 0.5 },
  descend: { overshot: 1 },
  remonte: { overshot: 1, tete: 1, interieur: 1, carotte: 1, boitier: 1, arrache: 1 },
  surface: { overshot: 0.8, tete: 1, interieur: 1, carotte: 1, boitier: 1, arrache: 1, arretoir: 1, 'v:tete': 1, 'v:interieur': 1, 'v:boitier': 1, 'v:arrache': 1, 'v:arretoir': 1 },
  pompe: { 'v:tete': 1, 'v:interieur': 1, 'v:boitier': 1, 'v:arrache': 1, 'v:arretoir': 1 },
  reprise: { couronne: 1, carotte: 1, alesoir: 0.7, exterieur: 0.4, interieur: 0.7, boitier: 0.6, arrache: 0.6, arretoir: 0.5 },
};

// ------------------------------------------------------------------ projecteur
const VOILE = 0.72; // force du recul (0 : rien, 1 : tout ; à l'œil)
const GLSL_PROJ = `
  { // projecteur (coupe-pedago.js) : la pièce dont on parle garde ses couleurs, le reste recule
    float pjP = uProjF * (1.0 - uProjP);
    vec3 pjC = mix(gl_FragColor.rgb, vec3(dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722))), 0.7);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(pjC, vec3(0.262, 0.303, 0.346), 0.38) * 0.72, pjP);
    ALPHA
  }
`;
/** Ajoute le projecteur au programme de la matière m, par-dessus ce qu'elle a déjà. force : uniforme de la vue ; foyer :
 *  uniforme de la pièce (1 : dans la lumière) ; verre : moitié avant en verre (elle s'efface un peu aussi). */
function projeter(m, force, foyer, verre = false) {
  if (m.userData.projete) return m;
  const avant = m.onBeforeCompile, cle = m.customProgramCacheKey, propre = avant !== PROTO.onBeforeCompile;
  m.onBeforeCompile = function (sh, r) {
    if (propre) avant.call(this, sh, r);
    sh.uniforms.uProjF = force;
    sh.uniforms.uProjP = foyer;
    const f = sh.fragmentShader, fin = f.lastIndexOf('}'); // tout à la fin de main (après la tranche des pièces coupées)
    sh.fragmentShader = `uniform float uProjF;\nuniform float uProjP;\n${f.slice(0, fin)}${GLSL_PROJ.replace('ALPHA', verre ? 'gl_FragColor.a *= 1.0 - 0.5 * pjP;' : '')}${f.slice(fin)}`;
  };
  const base = !propre ? '' : cle !== PROTO.customProgramCacheKey ? cle.call(m) : avant.toString();
  m.customProgramCacheKey = () => `${base}|projecteur${verre ? '-verre' : ''}`;
  m.userData.projete = true;
  m.needsUpdate = true;
  return m;
}

// ------------------------------------------------------------------ flèches et anneaux
// Elles se distinguent d'un coup d'œil, par la couleur ET par la forme (élève qui les confondait, 2026-12-22 ; et au projecteur, les couleurs
// pâlissent) : ce qui bouge est orange d'un bout à l'autre, avec une queue en tirets ; un effort est un coin qui grossit, du jaune au rouge.
const BOUGE = [[1, 0.5, 0.04], [1, 0.5, 0.04]], EFFORT = [[1, 0.88, 0.22], [0.92, 0.13, 0.08]]; // [queue, pointe]
const GLSL_FLECHE = `
// distance signée d'une flèche (unité : demi-largeur du fût) : x le long, de la queue (0) à la pointe (L), y en travers ; coin : 1 pour un effort
float sdFleche(vec2 p, float L, float coin) {
  float lt = min(3.5, 0.75 * L), xh = L - lt;
  float fut = max(max(-p.x, p.x - xh - 0.5), abs(p.y) - mix(1.0, mix(0.4, 1.3, clamp(p.x / xh, 0.0, 1.0)), coin)); // (il entre un peu dans la pointe : sinon un trait sombre les sépare)
  float q = min(1.0, xh / 11.0); // queue en tirets : deux coupures, plus serrées sur une flèche courte
  if (coin < 0.5 && q > 0.35) fut = max(fut, q * 0.6 - min(abs(p.x - 1.9 * q), abs(p.x - 5.1 * q)));
  float pte = max(xh - p.x, dot(vec2(p.x - L, abs(p.y)), normalize(vec2(2.6 + 0.3 * coin, lt))));
  return min(fut, pte);
}
// pointillé (place de départ d'une pièce) : x le long, y en travers
float sdPoints(vec2 p) { return max(abs(p.y) - 0.42, (abs(fract(p.x / 3.6) - 0.5) - 0.28) * 3.6); }
`;
/** Flèches droites : un quadrilatère par flèche, tourné vers la caméra autour de sa ligne. */
function creerFleches(max, communs) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const A = {};
  for (const [n, t] of [['iA', 4], ['iB', 4], ['iC', 4], ['iE', 4]]) { A[n] = new THREE.InstancedBufferAttribute(new Float32Array(max * t), t).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, A[n]); }
  g.instanceCount = 0;
  const m = new THREE.ShaderMaterial({
    uniforms: { ...communs },
    // iA : queue (xyz), grosseur ; iB : pointe (xyz), avance vers la caméra (m) ; iC : couleur de la pointe, opacité ;
    // iE : couleur de la queue, genre (0 : bouge, 2 : effort ; + 1 : butée, trait blanc au bout ; 4 : pointillé, sans pointe)
    vertexShader: `attribute vec4 iA; attribute vec4 iB; attribute vec4 iC; attribute vec4 iE;
uniform float uW; uniform vec2 uEcran;
varying vec2 vP; varying float vL; varying vec4 vC; varying vec4 vE;
void main() {
  vec3 a = (modelViewMatrix * vec4(iA.xyz, 1.0)).xyz, b = (modelViewMatrix * vec4(iB.xyz, 1.0)).xyz;
  vec3 d = b - a; float L = max(length(d), 1e-6); d /= L;
  vec3 mi = 0.5 * (a + b);
  vec3 n = cross(d, normalize(-mi)); n /= max(length(n), 1e-4);
  float w0 = uW * iA.w * -mi.z / (projectionMatrix[1][1] * 0.5 * uEcran.y), w = min(w0, L / 7.0); // demi-largeur du fût (m) ; une flèche courte reste une flèche : elle s'affine
  vL = L / w;
  float x = mix(-1.0, vL + 1.0 + 2.0 * mod(iE.w, 2.0), position.x);
  vP = vec2(x, position.y * 3.8);
  vec3 p = a + (d * x + n * vP.y) * w;
  gl_Position = projectionMatrix * vec4(p, 1.0);
  // profondeur prise un peu plus près de la caméra : la flèche passe devant la pièce qu'elle montre
  vec4 q = projectionMatrix * vec4(p * (1.0 - min(iB.w / max(length(p), 1e-4), 0.9)), 1.0);
  gl_Position.z = q.z / q.w * gl_Position.w;
  vC = vec4(iC.rgb, iC.a * (iE.w > 3.5 ? 1.0 : smoothstep(1.8, 3.2, L / w0))); vE = iE;
}`,
    fragmentShader: `uniform float uT;
varying vec2 vP; varying float vL; varying vec4 vC; varying vec4 vE;
${GLSL_FLECHE}
void main() {
  float coin = step(1.5, vE.w) * step(vE.w, 3.5), e = max(fwidth(vP.y), 1e-4);
  float d = vE.w > 3.5 ? max(sdPoints(vP), max(-vP.x, vP.x - vL)) : sdFleche(vP, vL, coin);
  float b = mod(vE.w + 0.25, 2.0) > 1.0 ? max(abs(vP.x - vL - 0.75) - 0.42, abs(vP.y) - 2.6) : 1e3; // butée : trait en travers, au bout
  float plein = 1.0 - smoothstep(-0.5 * e, 0.5 * e, min(d, b));
  float cerne = 1.0 - smoothstep(0.45, 0.45 + 1.2 * e, min(d, b));
  float s = clamp(vP.x / vL, 0.0, 1.0);
  // ce qui bouge : un reflet file de la queue à la pointe ; un effort, lui, ne va nulle part : il bat sur place
  float file = smoothstep(0.75, 1.0, 1.0 - abs(fract(s - uT * 0.55) - 0.5) * 2.0);
  vec3 c = mix(vE.rgb, vC.rgb, smoothstep(0.05, 0.85, s)) + (vE.w > 1.5 ? vec3(0.05, 0.13, 0.04) * s * sin(uT * 11.0) : vec3(0.22 * file));
  if (b < d) c = vec3(0.95);
  float a = vC.a * mix(0.55 * cerne, 1.0, plein) * (b < d || vE.w > 1.5 ? 1.0 : mix(0.55, 1.0, smoothstep(0.0, 0.35, s)));
  if (a < 0.01) discard;
  gl_FragColor = vec4(mix(vec3(0.07, 0.05, 0.04), min(c, vec3(1.0)), plein), a);
}`,
    transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
  });
  const o = new THREE.Mesh(g, m);
  o.frustumCulled = false; o.renderOrder = 8; o.raycast = () => {}; o.visible = false;
  return { objet: o, A, max };
}
/** Anneaux autour de l'axe (x) : flèches qui tournent (genre 0 ; 0,25 : tube ouvert, elles s'effacent devant la carotte), rotation barrée,
 *  fixe (genre 1), ou cercle pointillé (genre 2). */
function creerAnneaux(max, communs) {
  const N = 128, pos = new Float32Array((N + 1) * 6), idx = [];
  for (let i = 0; i <= N; i++) pos.set([i / N, -1, 0, i / N, 1, 0], i * 6);
  for (let i = 0; i < N; i++) idx.push(2 * i, 2 * i + 2, 2 * i + 1, 2 * i + 1, 2 * i + 2, 2 * i + 3);
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(idx);
  const A = {};
  for (const n of ['iA', 'iB']) { A[n] = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, A[n]); }
  g.instanceCount = 0;
  const m = new THREE.ShaderMaterial({
    uniforms: { ...communs },
    // iA : x, rayon, phase (rad), nombre de motifs autour ; iB : genre, sens (±1), opacité, grosseur
    vertexShader: `attribute vec4 iA; attribute vec4 iB;
uniform float uW; uniform vec2 uEcran;
varying float vTh; varying float vY; varying vec4 vA; varying vec4 vB; varying float vF;
void main() {
  vec4 c = modelViewMatrix * vec4(iA.x, 0.0, 0.0, 1.0);
  float w = uW * iB.w * -c.z / (projectionMatrix[1][1] * 0.5 * uEcran.y);
  w = min(w, iA.y * (iB.x > 0.5 ? 0.62 : 0.3)); // jamais plus large que la pièce
  vTh = position.x * 6.2831853; vY = position.y * (iB.x > 0.5 ? 1.25 : 3.3);
  vec3 n = vec3(0.0, cos(vTh), sin(vTh));
  vec4 p = modelViewMatrix * vec4(iA.x + vY * w, iA.y * n.yz, 1.0);
  vF = dot(normalize(normalMatrix * n), normalize(-p.xyz));
  vA = vec4(iA.y / w, iA.z, iA.w, 0.0); vB = iB;
  gl_Position = projectionMatrix * p;
}`,
    fragmentShader: `varying float vTh; varying float vY; varying vec4 vA; varying vec4 vB; varying float vF;
${GLSL_FLECHE}
void main() {
  float P = 6.2831853 / vA.z, R = vA.x;
  float e = max(max(fwidth(vY), fwidth(vTh) * R), 1e-4);
  vec3 c; float a, plein, cerne;
  if (vB.x > 1.5) { // cercle pointillé (place de départ d'une bague)
    float d = sdPoints(vec2(vTh * R, vY));
    plein = 1.0 - smoothstep(-0.5 * e, 0.5 * e, d); cerne = 1.0 - smoothstep(0.4, 0.4 + 1.2 * e, d);
    c = vec3(1.0, 0.72, 0.36); a = 1.0;
  } else if (vB.x < 0.5) { // flèches qui tournent : queue qui s'efface, pointe franche
    float x = mod((vTh - vA.y) * vB.y, P) * R, L = P * R * 0.9;
    float d = sdFleche(vec2(x, vY), L, 0.0);
    plein = 1.0 - smoothstep(-0.5 * e, 0.5 * e, d);
    cerne = 1.0 - smoothstep(0.4, 0.4 + 1.2 * e, d);
    float s = clamp(x / L, 0.0, 1.0);
    c = vec3(1.0, 0.5, 0.04); // (comme les flèches droites : orange d'un bout à l'autre)
    a = smoothstep(0.02, 0.6, s) * (vB.x > 0.1 ? 1.0 - smoothstep(0.7, 0.8, vF) : 1.0); // (tube ouvert : au milieu, c'est la carotte ; elle ne tourne pas)
  } else { // rotation barrée : cercle fléché et trait en travers, blanc
    vec2 q = vec2((mod(vTh - vA.y, P) - 0.5 * P) * R, vY);
    float r = length(q), an = atan(q.y, q.x); // (−π à π)
    float cercle = max(abs(r - 0.68) - 0.115, (0.62 - abs(an - 0.95)) * r);
    vec2 t = q - 0.68 * vec2(cos(0.45), sin(0.45)); // pointe du cercle fléché
    vec2 u = vec2(-sin(0.45), cos(0.45)), v = vec2(cos(0.45), sin(0.45));
    vec2 k = vec2(dot(t, u), dot(t, v));
    float pte = max(-k.x - 0.06, dot(vec2(k.x - 0.36, abs(k.y)), normalize(vec2(0.30, 0.42))));
    float barre = max(abs(dot(q, vec2(0.7071, 0.7071))) - 0.105, r - 1.04);
    float vide = abs(dot(q, vec2(0.7071, 0.7071))) - 0.235; // le cercle s'interrompt de part et d'autre du trait
    float d = min(max(min(cercle, pte), -vide), barre);
    plein = 1.0 - smoothstep(-0.5 * e, 0.5 * e, d);
    cerne = 1.0 - smoothstep(0.07, 0.07 + 1.2 * e, d);
    c = vec3(0.96, 0.97, 0.98); a = 1.0;
  }
  // l'anneau se lit en volume : plus sombre là où il fuit le regard et quand on en voit le dedans
  c *= vF > 0.0 ? mix(0.72, 1.0, smoothstep(0.0, 0.6, vF)) : 0.5;
  // (signe : seul celui qui fait face à la caméra ; vus par la tranche ou de dos, à travers le verre, les autres laissaient des éclats noirs)
  a *= vB.z * mix(0.5 * cerne, 1.0, plein) * (vB.x > 1.5 ? smoothstep(0.0, 0.2, vF) : vB.x > 0.5 ? smoothstep(0.3, 0.55, vF) : smoothstep(0.02, 0.2, abs(vF)));
  if (a < 0.01) discard;
  gl_FragColor = vec4(mix(vec3(0.07, 0.05, 0.04), c, plein), a);
}`,
    transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
  });
  const o = new THREE.Mesh(g, m);
  o.frustumCulled = false; o.renderOrder = 7; o.raycast = () => {}; o.visible = false;
  return { objet: o, A, max };
}

const LEGENDE = [
  ['bouge', 'bouge'], ['fixe', 'fixe'], ['eau', 'clean water (eau propre)'], ['dort', 'standing water (eau déjà là)'], ['boue', 'return water (eau de retour)'], ['effort', 'effort'],
];
const mots = (t) => esc(t).replace(/ water \((l'eau |eau (?:de )?)/, '<i> water</i> (<i>$1</i>'); // (légende : téléphone, sans « water » ni « eau »)
const TOURS_VUS = 0.3; // tours par seconde des anneaux et des pièces de la tête (au ralenti, sinon l'œil ne suit pas)

export function creerAides({ panneau, vue, camera, tout, R, ALLONGE, rectDans, basse = false, cadre = { get l() { return vue.clientWidth; }, get h() { return vue.clientHeight; } } }) {
  // ---------------------------------------------------------------- écran : idée clé, légende, bouton
  const bloc = document.createElement('div');
  bloc.className = 'sm-aides';
  bloc.innerHTML = `<p class="sm-aides-idee" hidden><strong></strong><em></em></p><ul class="sm-aides-legende" aria-label="Couleurs de l'image" hidden>${LEGENDE.map(([c, t]) => `<li class="${c}" hidden>${mots(t)}</li>`).join('')}</ul>`;
  vue.appendChild(bloc);
  const elIdee = panneau.querySelector('.sm-seq-info').appendChild(bloc.firstChild), elPhrase = elIdee.firstChild, elPourquoi = elIdee.lastChild, elLegende = bloc.lastChild;
  // mot de la barre (attente, chargement) : il prend la place de la raison ; le minutage de la vidéo Fordia, lui, reste derrière « Détails »
  const elMot = elIdee.parentNode.querySelector('small');
  new MutationObserver(() => elMot.parentNode.classList.toggle('dit', !!elMot.textContent && !/^Vidéo/.test(elMot.textContent))).observe(elMot, { childList: true });
  const lignes = Object.fromEntries([...elLegende.children].map((li) => [li.className, li]));
  const bouton = document.createElement('button');
  bouton.type = 'button';
  bouton.className = 'sm-btn sm-coupe-btn';
  bouton.dataset.aides = '';
  bouton.textContent = 'Aides';
  bouton.title = 'Noms, flèches et phrases : montrer, ou cacher pour interroger la classe';
  bouton.setAttribute('aria-pressed', 'true');
  panneau.querySelector('.sm-coupe-montrer').appendChild(bouton);
  let actif = true;
  function montrer(on = !actif) {
    actif = !!on;
    bouton.setAttribute('aria-pressed', String(actif));
    panneau.classList.toggle('sans-aides', !actif); // (décoché : dessin nu ; ce qui se cache : coupe-commandes.css)
    return actif;
  }
  bouton.addEventListener('click', () => montrer());

  // ---------------------------------------------------------------- scènes (coupe du trou, vue « Tête »)
  const communs = { uW: { value: 5 }, uT: { value: 0, reel: true }, uEcran: { value: new THREE.Vector2(1, 1) } }; // (reel : avance aussi en pause, coupe-fluide.js)
  const scene = () => ({ force: { value: 0 }, foyers: new Map(), fleches: creerFleches(32, communs), anneaux: creerAnneaux(6, communs), eclats: creerEclats(4, communs), nF: 0, nA: 0, nE: 0 });
  const TROU = scene();
  let TETE = null, TT = null;
  tout.add(TROU.fleches.objet, TROU.anneaux.objet, TROU.eclats.objet);
  const foyer = (S, id) => { if (!S.foyers.has(id)) S.foyers.set(id, { value: 1 }); return S.foyers.get(id); };

  /** Coupe : matières de chaque pièce (son nom : userData.foyer ou userData.piece, du maillage vers la racine). */
  function habiller(objets = []) {
    for (const [id, o] of objets) if (o) o.userData.foyer = id;
    tout.traverse((o) => {
      if (!o.isMesh || !(o.material?.isMeshStandardMaterial || o.userData.verre)) return;
      let id = null, pre = '';
      for (let a = o; a && a !== tout; a = a.parent) { id ||= a.userData.foyer || a.userData.piece || null; pre ||= a.userData.prefixe || ''; }
      if (id) projeter(o.material, TROU.force, foyer(TROU, pre + id), !!o.userData.verre);
    });
  }
  const mailles = new Map(); // vue « Tête » : nom de pièce → ses maillages
  const lot = [], nomDe = new Map(), variantes = new Map();
  /** Vue « Tête » chargée : ses pièces, ses flèches. */
  function tete(t) {
    TT = t; TETE = scene();
    const ajouter = (id, objs) => { for (const o of objs || []) o.traverse((m) => { if (m.isMesh && !nomDe.has(m)) { nomDe.set(m, id); if (!mailles.has(id)) mailles.set(id, []); mailles.get(id).push(m); } }); };
    for (const [id, objs] of Object.entries(TT.pedago.pieces)) ajouter(id, objs);
    for (const [id, objs] of Object.entries(TT.pedago.avec)) ajouter(id, objs); // goupilles, vis : avec leur pièce
    const g7 = []; TT.pedago.avec.douille?.[0]?.traverse((m) => { if (m.isMesh) g7.push(m); });
    if (g7.length) mailles.set('goupille7', g7); // la goupille par où la lance tire la douille (étape 13)
    const parGeo = new Map([...nomDe].map(([m, id]) => [m.geometry, id]));
    TT.groupe.traverse((m) => { if (m.isMesh && m.material?.isMeshStandardMaterial) lot.push(m); });
    for (const { mesh, t: tr } of TT.pedago.tranches) projeter(tr.material, TETE.force, foyer(TETE, nomDe.get(mesh) || 'autre')); // tranches (tete-reel.js) : avec leur pièce
    TT.scene.traverse((m) => { if (m.userData.verre && !m.userData.tranche) projeter(m.material, TETE.force, foyer(TETE, parGeo.get(m.geometry) || 'autre'), true); });
    TT.groupe.add(TETE.fleches.objet, TETE.anneaux.objet, TETE.eclats.objet);
    envelopper();
  }
  /** Vue « Tête » : ses matières viennent du catalogue (partagées, changées en route : coque ouverte, trait orange) ;
   *  chaque pièce en reçoit une copie avec le projecteur, faite une fois. */
  function envelopper() {
    if (!TT) return;
    for (const o of lot) {
      const m = o.material;
      if (m.userData.projete || !m.isMeshStandardMaterial) continue;
      const id = nomDe.get(o) || 'autre', cle = `${m.uuid}:${id}`;
      let v = variantes.get(cle);
      if (!v) {
        v = m.clone();
        v.clippingPlanes = m.clippingPlanes; // (mêmes plans de coupe : le clone en ferait des copies figées)
        v.onBeforeCompile = m.onBeforeCompile;
        v.customProgramCacheKey = m.customProgramCacheKey;
        projeter(v, TETE.force, foyer(TETE, id));
        variantes.set(cle, v);
      }
      o.material = v;
    }
  }

  // ---------------------------------------------------------------- repères : axe (x), rayon, côté de l'écran
  const _cam = new THREE.Vector3(), _u = new THREE.Vector3(), _h = new THREE.Vector3(), _inv = new THREE.Matrix4(), _m = new THREE.Matrix4(), _b = new THREE.Box3();
  let S = TROU; // scène à cette image
  let tour = { a: 0, haut: 1 }; // vue libre (coupe-orientation.js) : tour des pièces dans le repère de la coupe, sens de l'image
  /** Direction du haut de l'écran, en travers de l'axe, dans le repère de la scène (les flèches de part et d'autre de la
   *  pièce suivent la caméra). */
  function orienter(repere) {
    repere.updateWorldMatrix(true, false);
    _inv.copy(repere.matrixWorld).invert();
    _cam.copy(camera.position).applyMatrix4(_inv);
    _u.set(0, _cam.z, -_cam.y).normalize();
    _h.setFromMatrixColumn(camera.matrixWorld, 1).transformDirection(_inv);
    if (_u.dot(_h) < 0) _u.negate();
  }
  const _s = new THREE.Vector3(), _s2 = new THREE.Vector3();
  let repereVu = tout, xMin = -Infinity, xMax = Infinity;
  /** Bouts de l'axe à l'image (repère de la scène) : une flèche le long de l'axe reste entière dans la vue. */
  function borner(x) {
    const nd = (v) => _s.set(v, 0, 0).applyMatrix4(repereVu.matrixWorld).project(camera).x;
    const e = 0.02 * camera.position.distanceTo(_s2.set(x, 0, 0).applyMatrix4(repereVu.matrixWorld));
    const n0 = nd(x), p = (nd(x + e) - n0) / e;
    if (Math.abs(p) < 0.35 / (e / 0.02)) { xMin = -Infinity; xMax = Infinity; return; } // (vue presque dans l'axe)
    const a = x + (-0.95 - n0) / p, b = x + (0.95 - n0) / p;
    xMin = Math.min(a, b); xMax = Math.max(a, b);
  }
  const places = []; // boîtes des flèches et des signes dans l'image (repère des calques), pour les noms
  let nPlaces = 0;
  function placer(...pts) {
    const l = cadre.l, h = cadre.h, ech = echVu;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i < pts.length; i += 3) {
      _s.set(pts[i], pts[i + 1], pts[i + 2]).applyMatrix4(repereVu.matrixWorld).project(camera);
      const x = ((_s.x + 1) / 2) * l, y = ((1 - _s.y) / 2) * h;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    const m = communs.uW.value / prVu * 1.8, b = places[nPlaces] || (places[nPlaces] = { x0: 0, y0: 0, x1: 0, y1: 0 });
    b.x0 = (x0 - m) / ech; b.x1 = (x1 + m) / ech; b.y0 = (y0 - m) / ech; b.y1 = (y1 + m) / ech; b.trait = true;
    nPlaces++;
  }
  /** Place du contact, gardée libre pendant toute l'étape (px : demi-côté) : aucun nom ne cache le coup, un trait peut la croiser. */
  function garder(x, y, z, px) {
    _s.set(x, y, z).applyMatrix4(repereVu.matrixWorld).project(camera);
    if (_s.z > 1 || Math.abs(_s.x) > 1.1 || Math.abs(_s.y) > 1.1) return;
    const cx = ((_s.x + 1) / 2) * cadre.l, cy = ((1 - _s.y) / 2) * cadre.h, b = places[nPlaces] || (places[nPlaces] = {});
    b.x0 = (cx - px) / echVu; b.x1 = (cx + px) / echVu; b.y0 = (cy - px) / echVu; b.y1 = (cy + px) / echVu; b.trait = false;
    nPlaces++;
  }
  let prVu = 1, echVu = 1;
  /** Flèche de (x0, r0) à (x1, r1) : r rayon, cote : 1 au-dessus de l'axe à l'écran, −1 au-dessous (fixe : haut et bas de
   *  la pièce, qui tourne avec la vue ; verrous, cliquets). devant : m, passe devant les pièces. bord : coupée par le bord de
   *  l'image, elle s'y colle (faux : elle disparaît, quand la pièce qu'elle montre n'est plus dans la vue). */
  function fleche(x0, r0, x1, r1, cote, coul, { a = 1, bute = false, devant = 0, gros = 1, fixe = false, libre = true, bord = true } = {}) {
    const { A, max } = S.fleches;
    if (a < 0.02 || S.nF >= max) return;
    if (r0 === r1) { // le long de l'axe : entière dans la vue, la pointe à sa place si possible
      const s = Math.sign(x1 - x0), lg = Math.abs(x1 - x0), aGauche = Math.min(x0, x1) < xMin;
      x1 = Math.max(xMin, Math.min(xMax, x1));
      x0 = Math.max(xMin, Math.min(xMax, x0));
      if ((x1 - x0) * s < 0.6 * lg) { // coupée : elle se colle au bord le plus proche de sa vraie place
        if (!bord) return;
        const a = aGauche ? xMin : xMax - 0.6 * lg, b = a + 0.6 * lg;
        x0 = s > 0 ? a : b; x1 = s > 0 ? b : a;
      }
    }
    // trop petite à l'écran pour être une flèche (vue de loin) : ni dessinée, ni dans la légende
    if (xMax - xMin < 1e6 && (Math.hypot(x1 - x0, r1 - r0) * 0.95 * communs.uEcran.value.x) / (xMax - xMin) < 2.4 * communs.uW.value * gros) return;
    const uy = fixe ? tour.haut * Math.cos(tour.a) : _u.y, uz = fixe ? Math.sin(tour.a) : _u.z, i = S.nF++;
    if (a > 0.5 && libre) placer(x0, cote * r0 * uy, cote * r0 * uz, x1, cote * r1 * uy, cote * r1 * uz);
    A.iA.setXYZW(i, x0, cote * r0 * uy, cote * r0 * uz, gros);
    A.iB.setXYZW(i, x1, cote * r1 * uy, cote * r1 * uz, devant);
    A.iC.setXYZW(i, ...coul[1], a);
    A.iE.setXYZW(i, ...coul[0], (coul === EFFORT ? 2 : 0) + (bute ? 1 : 0));
    if (a > 0.2) { if (coul === EFFORT) vus.effort = true; else vus.bouge = true; } // (à peine visible : pas encore dans la légende)
  }
  const deux = (x0, r0, x1, r1, coul, o) => { fleche(x0, r0, x1, r1, 1, coul, o); fleche(x0, r0, x1, r1, -1, coul, o); };
  /** Bout d'une bague en pointillé, là où elle était : son cercle en x0 (rayon r0), puis ses deux bords jusqu'à x1 (rayon r1). */
  function pointille(x0, r0, x1, r1, a) {
    const F = S.fleches, C = S.anneaux;
    if (a < 0.02) return;
    if (S.nA < C.max) { C.A.iA.setXYZW(S.nA, x0, r0, 0, 1); C.A.iB.setXYZW(S.nA++, 2, 1, a, 1); }
    for (const c of [1, -1]) if (S.nF < F.max && x1 - x0 > 0.01) {
      F.A.iA.setXYZW(S.nF, x0, c * r0 * _u.y, c * r0 * _u.z, 1); F.A.iB.setXYZW(S.nF, x1, c * r1 * _u.y, c * r1 * _u.z, 0.3 * r0);
      F.A.iC.setXYZW(S.nF, 1, 0.72, 0.36, a); F.A.iE.setXYZW(S.nF++, 1, 0.72, 0.36, 4);
    }
  }
  /** Place d'avant d'une pièce coupée qui a bougé : son contour en pointillé, P = [[x, r], …] dans le plan de la coupe. mot : « before
   *  (avant) » au bout de celui du haut de l'image, au-dessus (1) ou au-dessous (−1) ; 0 : sans. */
  function contourAvant(P, a, devant, mot = 0) {
    const F = S.fleches, uy = tour.haut * Math.cos(tour.a), uz = Math.sin(tour.a);
    for (let i = 1; i < P.length && a > 0.02 && S.nF < F.max; i++) {
      const [[x0, r0], [x1, r1]] = [P[i - 1], P[i]];
      F.A.iA.setXYZW(S.nF, x0, r0 * uy, r0 * uz, 0.8); F.A.iB.setXYZW(S.nF, x1, r1 * uy, r1 * uz, devant);
      F.A.iC.setXYZW(S.nF, 1, 0.72, 0.36, a); F.A.iE.setXYZW(S.nF++, 1, 0.72, 0.36, 4);
    }
    if (!mot || a < 0.6 || cadre.l < 520) return;
    const [x, r] = P[P.length - 1], y0 = _s.set(x, 0, 0).applyMatrix4(repereVu.matrixWorld).project(camera).y;
    _s.set(x, r * uy, r * uz).applyMatrix4(repereVu.matrixWorld).project(camera);
    if (_s.z > 1 || _s.y < y0) return;
    const m = mesurer(motAvant);
    poserMot(m, ((_s.x + 1) / 2) * cadre.l, ((1 - _s.y) / 2) * cadre.h - (mot > 0 ? m.h : 0));
  }
  let secousse = 0; // le plus fort des coups de cette image (0 à 1)
  const coup = { e: -1, son: null, chap: null, v: null }; // l'éclat le plus jeune de cette image (−1 : aucun) : coupe-sons.js
  /** Coup : UN éclat par coup (comme la bille du chapitre 18). Il part du contact, en x sur l'axe ; quand la pièce touche de
   *  part et d'autre (r : rayon des deux contacts), il part d'assez loin pour entourer les deux : deux anneaux se croisaient et
   *  cachaient la pièce. e : son avance (0 → 1, sinon rien) ; gros : plus petit rayon à l'écran, en demi-largeurs de flèche ;
   *  force : l'image tremble d'autant ; libre : place sans nom autour de chaque contact (demi-côté, en demi-largeurs de
   *  flèche ; 0 : aucune) ; son : son bruit (coupe-sons.js ; sans lui, celui du chapitre). */
  function choc(x, r, e, { gros = 66, fixe = false, force = 0.7, a = 1, libre = 4.5, son = null, petit = false, ouvre = 1.5 } = {}) {
    if (petit) { etincelle(x, r, e, fixe); return; }
    const ici = e >= 0 && e < 1, uW = communs.uW.value, vy = r * (fixe ? tour.haut * Math.cos(tour.a) : _u.y), vz = r * (fixe ? Math.sin(tour.a) : _u.z);
    if (ici && (coup.e < 0 || e < coup.e)) { coup.e = e; coup.son = son; }
    if (libre) { garder(x, vy, vz, (libre * uW) / prVu); if (r) garder(x, -vy, -vz, (libre * uW) / prVu); }
    const { A, max } = S.eclats;
    if (!ici || S.nE >= max) return;
    const r0 = Math.max(0.36 * gros, r ? (1.15 * ecartVu(x, vy, vz)) / uW + 2 : 0), r1 = Math.max(0.72 * gros, ouvre * r0); // rayon de l'anneau, au départ et à la fin
    A.iA.setXYZW(S.nE, x, 0, 0, 0); A.iB.setXYZW(S.nE++, e, a, r1 / 0.72, (0.72 * r0) / r1);
    secousse = Math.max(secousse, force * (1 - e) ** 4);
  }
  /** Étincelle (coup « petit ») : un maillon prend le suivant ; ni secousse ni bruit, le coup de l'étape vient après. r : rayon signé ; e : son avance. */
  function etincelle(x, r, e, fixe) {
    const { A, max } = S.eclats;
    if (!(e >= 0 && e < 1) || S.nE >= max) return;
    A.iA.setXYZW(S.nE, x, r * (fixe ? tour.haut * Math.cos(tour.a) : _u.y), r * (fixe ? Math.sin(tour.a) : _u.z), 0); A.iB.setXYZW(S.nE++, e, 0.95, 9, 0.36); // (9 : à peine plus grande que le contact)
  }
  /** Distance à l'écran (px du rendu) de l'axe, en x, au point (x, y, z). */
  function ecartVu(x, y, z) {
    _s.set(x, y, z).applyMatrix4(repereVu.matrixWorld).project(camera);
    _s2.set(x, 0, 0).applyMatrix4(repereVu.matrixWorld).project(camera);
    return 0.5 * Math.hypot((_s.x - _s2.x) * communs.uEcran.value.x, (_s.y - _s2.y) * communs.uEcran.value.y);
  }
  // Durée d'un éclat : en secondes. En direct, le cycle va si vite que la même étendue en k ne durait qu'un dixième de seconde.
  const partis = {}; // nom du coup → { v (moment à l'image d'avant), t (s depuis le coup ; −1 : pas parti), n (image), S, x, r, o }
  let nImage = 0, pas = 0, chapVu = null; // pas : s depuis l'image d'avant (0 : en pause)
  /** Le coup nommé part quand v passe a ; en pause ou après un saut, il est où le veut v (d : son étendue, dans l'unité de v). */
  function frappe(nom, v, a, d, x, r, o) {
    const q = partis[nom] || (partis[nom] = { v: null, t: -1, n: -9, S: null, x: 0, r: 0, o: null });
    if (v == null || v < a) q.t = -1;
    else if (pas > 0 && q.n === nImage - 1 && v >= q.v && v - q.v < 0.05) q.t = q.v < a ? 0 : q.t < 0 ? -1 : q.t + pas;
    else if (pas > 0 || v !== q.v || q.n !== nImage - 1) q.t = v < a + d ? ((v - a) / d) * DUREE_ECLAT : -1;
    q.v = v; q.n = nImage; q.S = S; q.x = x; q.r = r; q.o = o;
    choc(x, r, q.t < 0 ? -1 : q.t / DUREE_ECLAT, o);
  }
  /** En marche, un éclat parti juste avant un changement de plan finit à sa place (en direct, un plan ne dure qu'un instant ;
   *  dans la séquence, il s'arrête avec le chapitre). */
  function finirEclats(chap, enSeq) {
    if (pas > 0 && (!enSeq || chap === chapVu)) for (const nom in partis) { const q = partis[nom]; if (q.n === nImage - 1 && q.S === S && q.t >= 0 && q.t < DUREE_ECLAT) { q.t += pas; q.n = nImage; choc(q.x, q.r, q.t / DUREE_ECLAT, q.o); } }
    chapVu = chap;
  }
  /** Anneau de flèches qui tourne (sens ±1 : + horaire vu du collet) autour de l'axe, en x, au rayon r. */
  function tourne(x, r, phase, { a = 1, n = 3, sens = 1, gros = 1, ouvert = false } = {}) { // ouvert : on voit la carotte dedans, l'anneau s'efface devant elle
    const { A, max } = S.anneaux;
    if (a < 0.02 || S.nA >= max) return;
    A.iA.setXYZW(S.nA, x, r, phase * tour.haut, n); A.iB.setXYZW(S.nA++, ouvert ? 0.25 : 0, sens * tour.haut, a, gros); // (image en miroir haut-bas : le sens aussi)
    vus.bouge = true;
  }
  /** Signe fixe « ne tourne pas » (rotation barrée), répété autour de la pièce ; mot : avec ses mots, à droite (1) ou à gauche (−1)
   *  du signe (grand écran). */
  function immobile(x, r, { a = 1, n = 4, gros = 4.4, mot = 0 } = {}) {
    const { A, max } = S.anneaux;
    if (a < 0.02 || S.nA >= max) return;
    // 4 signes autour de la pièce : il y en a toujours un presque face à la caméra (45° au plus), et ils ne bougent pas
    const c = Math.atan2(_cam.z, _cam.y), pas = TAU / n, cran = Math.round((c - Math.PI / 2) / pas) * pas + Math.PI / 2;
    A.iA.setXYZW(S.nA, x, r, cran - 0.5 * pas, n); A.iB.setXYZW(S.nA++, 1, 1, a, gros);
    const cy = r * Math.cos(cran), cz = r * Math.sin(cran), e = 0.45 * r;
    placer(x - e, cy + e * Math.sin(cran), cz - e * Math.cos(cran), x + e, cy - e * Math.sin(cran), cz + e * Math.cos(cran));
    vus.fixe = true;
    if (mot && a > 0.6 && !dejaDit) dire(places[nPlaces - 1], mot);
  }
  // Petits mots posés sur l'image, que les noms évitent : « ne tourne pas », à côté du signe ; « before (avant) », au bout d'un contour en
  // pointillé (comme à l'étape 5). Pas sur téléphone : la place va aux noms.
  const creerMot = (texte, style) => {
    const el = document.createElement('span');
    el.hidden = true; el.textContent = texte;
    el.style.cssText = `position:absolute;left:0;top:0;padding:calc(2px * var(--ech, 1)) calc(7px * var(--ech, 1));font:600 calc(13px * var(--ech, 1))/1.25 "IBM Plex Sans",system-ui,sans-serif;white-space:nowrap;will-change:transform;${style}`;
    bloc.appendChild(el);
    return { el, vu: false, ech: 0, l: 0, h: 0, x: -999, y: -999 };
  };
  const motFixe = creerMot('ne tourne pas', 'border-radius:calc(8px * var(--ech, 1));background:rgba(13,17,22,.78);color:#f2f5f8');
  const motAvant = creerMot('before (avant)', 'font-size:calc(15px * var(--ech, 1));color:#ffd3a3;text-shadow:0 0 2px #140c04,0 0 3px #140c04,0 1px 4px #140c04,0 0 5px #140c04');
  let dejaDit = false; // un nom de l'image le dit déjà (« Core, ne tourne pas »)
  const mesurer = (m) => { if (m.ech !== echVu || !m.l) { m.ech = echVu; m.el.hidden = false; m.l = m.el.offsetWidth; m.h = m.el.offsetHeight; } return m; };
  function poserMot(m, x, y) {
    if (x < 8 || x + m.l > cadre.l - 8) return; // (pas la place : la légende le dit)
    const b = places[nPlaces] || (places[nPlaces] = {});
    b.x0 = x / echVu; b.x1 = (x + m.l) / echVu; b.y0 = y / echVu; b.y1 = (y + m.h) / echVu; b.trait = true;
    nPlaces++;
    if (Math.abs(x - m.x) > 0.2 || Math.abs(y - m.y) > 0.2) { m.x = x; m.y = y; m.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }
    m.vu = true;
  }
  function dire(p, cote) {
    if (cadre.l < 520) return;
    const m = mesurer(motFixe);
    poserMot(m, cote > 0 ? p.x1 * echVu + 1 : p.x0 * echVu - 1 - m.l, ((p.y0 + p.y1) / 2) * echVu - m.h / 2);
  }

  /** Étendue d'une pièce de la tête le long de l'axe, à cette image (repère : x vers la couronne) ; null : pas vue. */
  function etendue(id) {
    const ms = mailles.get(id);
    if (!ms) return null;
    let x0 = Infinity, x1 = -Infinity;
    for (const m of ms) {
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      _b.copy(m.geometry.boundingBox).applyMatrix4(_m.multiplyMatrices(_inv, m.matrixWorld));
      x0 = Math.min(x0, _b.min.x); x1 = Math.max(x1, _b.max.x);
    }
    return x1 > x0 ? { x0, x1 } : null;
  }

  // ---------------------------------------------------------------- ce que montre chaque moment
  const vus = {}; // couleurs présentes à l'image (légende)
  // Légende (seulement ce qui est dans l'image) : une couleur vue VUE s (en marche) s'ajoute au bout ; partie de l'image, son mot s'efface, et
  // FERME s plus tard sa place se referme : les mots d'après y glissent (glisser). Ce qui est écrit garde son ordre. NEUVE s après le début d'une
  // étape (ou d'une vue), ce qu'on n'y a pas vu s'en va. Quatre au plus : la cinquième prend la place d'une absente, sinon de « fixe ».
  const dite = [], vuesDe = {}, partie = {}, VUE = 0.3, NEUVE = 2, FERME = 0.6, RESTE = { eau: 0.8, dort: 0.8, boue: 0.8 }; // (s ; valeurs non validées, à l'œil)
  let etapeDite = '', tDite = 0, jouee = false, idee = null, phrase = '';
  const absente = (c, plus = 0) => (partie[c] ?? 9) > (RESTE[c] ?? 2.5) + plus; // (les flèches vont et viennent : leur mot reste un peu plus longtemps que celui d'une eau)
  function suivreLegende(etape, dt, arret) {
    if (etape !== etapeDite) { etapeDite = etape; tDite = 0; jouee = false; }
    if (!arret) jouee = true;
    else if (!jouee) { dite.length = 0; for (const [c] of LEGENDE) { partie[c] = vus[c] ? 0 : 9; vuesDe[c] = 0; if (vus[c] && dite.length < 4) dite.push(c); } return; } // (étape ouverte en pause : ce qu'on voit, rien d'autre)
    for (const [c] of LEGENDE) { if (vus[c]) { vuesDe[c] = (vuesDe[c] || 0) + dt; partie[c] = 0; } else { vuesDe[c] = 0; partie[c] = (partie[c] ?? 9) + dt; } }
    const avant = tDite;
    tDite += dt;
    if (avant < NEUVE && tDite >= NEUVE) for (let i = dite.length; i--;) if (partie[dite[i]] > tDite || absente(dite[i])) dite.splice(i, 1); // (pas vue depuis le début de l'étape)
    if (!arret) for (let i = dite.length; i--;) if (absente(dite[i], FERME)) dite.splice(i, 1);
    for (const [c] of LEGENDE) {
      if (!vus[c] || dite.includes(c) || (vuesDe[c] < VUE && !arret)) continue;
      while (dite.length && absente(dite[dite.length - 1])) dite.pop(); // (vides au bout : rien ne bouge)
      if (dite.length >= 4) {
        let i = dite.findIndex(absente);
        if (i < 0) i = c === 'fixe' ? -1 : dite.indexOf('fixe');
        if (i < 0) continue;
        dite.splice(i, 1, c);
      } else dite.push(c);
    }
  }
  /** Écrit la légende ; en marche, un mot déjà là glisse à sa nouvelle place au lieu d'y sauter, un mot neuf paraît en fondu. */
  function glisser(ecrire, enMarche) {
    nLegende++;
    const lis = enMarche && !elLegende.hidden ? Object.values(lignes) : [], avant = lis.map((li) => (li.offsetWidth ? li.offsetLeft : null));
    ecrire();
    lis.forEach((li, j) => {
      if (!li.offsetWidth) return;
      const d = avant[j] == null ? 0 : avant[j] - li.offsetLeft;
      if (avant[j] == null) li.animate?.([{ opacity: 0 }, { opacity: 1 }], 250); else if (Math.abs(d) > 2) li.animate?.([{ transform: `translateX(${d}px)` }, { transform: 'none' }], { duration: 350, easing: 'ease-out' });
    });
  }
  let nLegende = 0; // change avec la légende (coupe.js : les noms s'écartent tout de suite)
  let place = 0; // px, à droite de la légende : place d'un mot de plus (un nom s'y pose seulement s'il n'a pas mieux)
  let phase = 0, tourneTete = false;
  /** Vue « Tête » : r = résultat de TT.maj ; o : état du cycle. */
  function scenesTete(r, o) {
    const G = TT.pedago, D = G.D, K = G.K_D, plan = r.plan, k = o.k;
    const verrous = () => etendue('verrous');
    // Une grosse flèche d'effort, dans l'axe, sur la pièce qui pousse (comme devant la bille) : jamais dans le passage de
    // l'eau, et sa pointe s'arrête avant le contact, qu'on doit voir.
    // poussée vers le haut, bloquée : le bec des verrous bute sous le raccord de verrouillage ; w : elle grandit (0 → 1)
    const bloque = (w) => { const v = verrous(); if (v) fleche(v.x0 + (0.052 + 0.026 * w) * K, 0, v.x0 + 0.027 * K, 0, 1, EFFORT, { a: entre(w, 0.04, 0.3), gros: 1 + 0.9 * w, devant: D }); };
    const auxVerrous = (nom, v, a, d, o) => { const q = verrous(); if (q) frappe(nom, v, a, d, q.x0 + 0.0065 * K, 0.5 * D, { fixe: true, ...o }); };
    // poids du tube : l'épaulement porte sur la bague d'appui (xA : le haut de la bague) ; w : il grandit (0 → 1)
    const xAppui = () => etendue('bague')?.x0 ?? 0;
    const porte = (w) => { const e = etendue('epaulement'); if (e) fleche(e.x0 - (0.034 + 0.034 * w) * K, 0, e.x0 - 0.005 * K, 0, 1, EFFORT, { a: entre(w, 0.02, 0.3), gros: 1 + 0.9 * w, devant: D }); };
    if (plan === 'lecon0') {
      tourneTete = o.rpm > 30;
      const e = etendue('ecrou'), b = etendue('bouchon');
      if (e && b) {
        const a = tourneTete ? 1 : 0;
        tourne(e.x0 - 0.022 * K, G.rCorps * 1.05, phase, { a, gros: 1.15 }); // le haut de la tête
        tourne(b.x1 + 0.012 * K, G.otO * 1.09, phase, { a, gros: 1.15 }); // le tube extérieur, vissé aux tiges
        immobile(b.x0 + 0.74 * (b.x1 - b.x0), G.rBouchon + 0.0004); // (sur le bas du bouchon : le ressort, lui, tourne avec la broche)
        const c = etendue('butees'), w = a * entre(r.u ?? 0, 0.45, 0.55); // les billes roulent entre les deux, à mi-vitesse
        if (c) for (const x of [c.x0, c.x1]) tourne(x + (x === c.x0 ? 0.004 : -0.004) * K, 0.34 * D, phase / 2, { a: w, n: 4, gros: 0.6 });
      }
    } else if (plan === 'lecon1' && r.u != null && o.enSeq) {
      // l'eau descend autour de la tête, pousse sur l'épaulement et bute : il ferme le tour ; elle passera par le dedans
      const e = etendue('epaulement'), w = entre(r.u, GOUTTE.bute - 0.09, GOUTTE.bute);
      if (e) {
        deux(e.x0 - (0.03 + 0.05 * w) * K, 0.94 * G.sh, e.x0 - 0.003 * K, 0.94 * G.sh, EFFORT, { a: entre(w, 0.05, 0.4) * (1 - entre(r.u, GOUTTE.ferme, GOUTTE.entre)), devant: 0.5 * D, gros: 0.8 + 0.5 * w, bute: r.u >= GOUTTE.bute, libre: false });
        choc(e.x0, 0.94 * G.sh, avanceEclat(r.u, GOUTTE.bute, 0.06), { force: 0.35, a: 0.8 });
      }
    } else if (plan === 'lecon2' && o.reglage != null) {
      // la broche tourne et descend (ou remonte) : l'écart se règle
      const v = o.reglage - (precRegl ?? o.reglage);
      if (o.dt > 0) { sensRegl = Math.abs(v) > 1e-7 ? Math.sign(v) : 0; precRegl = o.reglage; }
      const e = etendue('ecrou'), s = etendue('soupapes');
      if (sensRegl && e && s) {
        tourne(e.x1 + 0.62 * (s.x0 - e.x1), G.rCorps * 1.04, o.tours * TAU, { n: 3, sens: sensRegl, gros: 1.2 });
        deux(s.x1 + (sensRegl > 0 ? 0.006 : 0.05) * K, 0.62 * D, s.x1 + (sensRegl > 0 ? 0.05 : 0.006) * K, 0.62 * D, BOUGE, { devant: D });
      }
      // le contre-écrou : desserré, puis resserré (il tourne sur place) ; serré, il bloque la broche
      if (o.dt > 0) { sensEcrou = Math.sign(o.ecrou - (precEcrou ?? o.ecrou)); precEcrou = o.ecrou; }
      if (e && sensEcrou) tourne((e.x0 + e.x1) / 2, G.rCorps * 1.06, o.ecrou * 1.25 * TAU, { n: 3, sens: sensEcrou, gros: 1.2 });
      if (e) choc((e.x0 + e.x1) / 2, 0, avanceEclat(avanceReglage(r.u ?? 0), SERRE, 0.14), { force: 0.5 });
    } else if (plan === 'lecon3') { const v = verrous(); bloque(r.pousse); if (v) choc(v.x0 + 0.0065 * K, 0.5 * D, eclatVerrous(r.u ?? -1), { fixe: true }); }
    else if (plan === 'lecon4') porte(entre(r.u ?? 1, 0.12, 0.4)); // (posé depuis le début : l'effort grandit, pas d'éclat)
    else if (plan === 'plein' || plan === 'plein-verre') {
      const p = o.passe, c = etendue('carotte'), s = etendue('soupapes'), b = etendue('boitier');
      const w = entre(p, 0.964, COUPS.ferme), a = entre(p, 0.962, 0.97) * (1 - entre(p, COUPS.ferme, COUPS.ferme + 0.001)); // (tout s'efface au coup)
      // la carotte pousse le tube vers le haut, de plus en plus fort (flèche posée sur elle, seulement quand on la voit)…
      if (c) fleche(c.x0 + (0.05 + 0.03 * w) * K, 0, c.x0 + 0.004 * K, 0, 1, EFFORT, { a, devant: D, gros: 1.1 + 0.7 * w, bord: false });
      if (b) fleche(b.x0 + (0.034 + 0.036 * w) * K, 0, b.x0 + 0.005 * K, 0, 1, EFFORT, { a, devant: D, gros: 1.1 + 0.9 * w }); // … et le boîtier, au bout du tube, écrase les soupapes
      if (s) {
        const x = (s.x0 + s.x1) / 2, q = entre(p, COUPS.ferme + 0.0008, 0.9965);
        deux(x, 0.16 * D, x, 0.42 * D, BOUGE, { a: entre(p, 0.97, 0.98) * (1 - entre(p, COUPS.ferme - 0.0025, COUPS.ferme)), devant: D, libre: false }); // elles gonflent
        frappe('ferme', p, COUPS.ferme, 0.0026, x, 0.52 * D); // elles touchent la paroi : l'eau s'arrête
        deux(s.x0 - (0.02 + 0.045 * q) * K, 0.44 * D, s.x0 - 0.004 * K, 0.44 * D, EFFORT, { a: entre(q, 0.05, 0.4), devant: 0.8 * D, gros: 0.7 + 0.6 * q, libre: false }); // l'eau pousse derrière : la pression monte
      }
    } else if (plan === 'retrait') {
      // les tiges et le tube extérieur montent (orange) ; le ressort écrasé, le tube appuyé sur la couronne, ils tirent sur elle (effort)
      const appui = entre(k, COUPS.fond + 0.0022, COUPS.fond + 0.005) * (1 - entre(k, COUPS.casse, 0.068)), x = r.centre, y = (G.otI + G.otO) / 2;
      const a = appui || entre(k, 0.004, 0.012) * (1 - entre(k, COUPS.fond - 0.0015, COUPS.fond)) + entre(k, 0.068, 0.072) * (1 - entre(k, 0.09, 0.097));
      deux(x - 0.055 * K, y, x - 0.115 * K, y, appui ? EFFORT : BOUGE, { a, devant: 0.4 * D, gros: 1.1 }); // (à gauche ; à droite, la carotte retient)
      if (k > COUPS.fond) deux(x + 0.075 * K, y, x + 0.015 * K, y, appui ? EFFORT : BOUGE, { a, devant: 0.4 * D, gros: 1.1 });
      // elles tirent la broche et son écrou vers le haut ; la carotte, prise dans le roc, RETIENT le tube : entre les deux, le
      // ressort s'écrase, de plus en plus fort (deux flèches qui s'éloignent de lui : personne ne pousse sur la carotte)
      const s = etendue('ressort'), e = etendue('ecrou'), c = etendue('carotte'), w = entre(k, 0.03, COUPS.fond), f = entre(w, 0.03, 0.25) * (1 - entre(k, COUPS.fond, COUPS.fond + 0.0008));
      if (e) fleche(e.x1 + (0.012 + 0.03 * w) * K, 0, e.x1 - 0.026 * K, 0, 1, EFFORT, { a: f, devant: D, gros: 1.1 + 0.9 * w });
      if (c) deux(c.x0 - (0.016 + 0.026 * w) * K, 0.4 * D, c.x0 - 0.002 * K, 0.4 * D, EFFORT, { a: f, devant: 0.7 * D, gros: 0.8 + 0.6 * w, bord: false });
      if (s) frappe('fond', k, COUPS.fond, 0.0024, (s.x0 + s.x1) / 2, 0.25 * D, { force: 0.9 });
    } else if (plan === 'overshot') {
      const ov = etendue('cliquets'), l = etendue('lance');
      if (ov && l) { const j = l.x0 - ov.x1; fleche(ov.x1 + 0.004 * K, 0, ov.x1 + Math.min(0.055 * K, j - 0.004 * K), 0, 1, BOUGE, { a: entre(j / K, 0.02, 0.05), devant: D, gros: 1.3 }); }
    } else if (plan === 'cliquets') {
      const c = etendue('cliquets');
      if (c) {
        const x = c.x1 - 0.024 * K; // (derrière les crochets, là où le cône pousse)
        for (const s of [1, -1]) { // le cône de la lance les écarte ; sa tête passée, le ressort les referme
          fleche(x, 0.3 * D, x, 0.62 * D, s, EFFORT, { a: entre(k, 0.344, 0.348) * (1 - entre(k, 0.3525, COUPS.passeLance)), devant: D, fixe: true });
          fleche(x, 0.68 * D, x, 0.3 * D, s, BOUGE, { a: entre(k, COUPS.passeLance - 0.0004, COUPS.passeLance + 0.0002) * (1 - entre(k, COUPS.accroche + 0.0006, COUPS.accroche + 0.0016)), devant: D, gros: 1.25, fixe: true });
        }
        frappe('accroche', k, COUPS.accroche, 0.0018, c.x1 - 0.004 * K, 0.2 * D, { fixe: true });
      }
    } else if (plan === 'verrous') {
      // la chaîne qui tire, maillon après maillon (r.tire : la douille monte ; r.replie : ses fenêtres rentrent les verrous) : le câble tire la lance
      // et sa goupille, la goupille tire la douille, la douille pousse les verrous. Une étincelle là où chaque maillon prend le suivant.
      const g = etendue('goupille7'), b = etendue('baseLance'), d = etendue('douille'), v = verrous(), libre = k >= COUPS.libre;
      const w1 = entre(k, 0.36, 0.366), w2 = entre(r.tire, 0.02, 0.3), w3 = entre(r.replie, 0.01, 0.25), part = 1 - entre(k, COUPS.libre - 0.0006, COUPS.libre);
      // (l'effort vient du câble, par l'overshot : la caméra s'approche des verrous, sa flèche reste au bord de l'image, du côté du collet)
      const ov = etendue('cliquets');
      if (ov && !libre) fleche(ov.x1 - 0.012 * K, 0, ov.x1 - 0.062 * K, 0, 1, EFFORT, { a: entre(k, 0.3602, 0.3608), devant: 1.2 * D, gros: 1.5 });
      // (il s'arrête à la goupille 7, dans le bas de la lumière de la base : on les voit se toucher)
      if (b && !libre) fleche(b.x1 - 0.001 * K, 0, g ? g.x1 + 0.0035 * K : b.x1 - 0.034 * K, 0, 1, EFFORT, { a: w1, devant: 1.2 * D, gros: 1 + 0.7 * w1, bord: false });
      else if (b) fleche(b.x1 - 0.002 * K, 0, b.x1 - 0.036 * K, 0, 1, BOUGE, { a: 1, devant: 1.2 * D, gros: 1.3 });
      if (g) frappe('goupille', r.tire, 0.004, 0.2, (g.x0 + g.x1) / 2, 0, MAILLON);
      if (d && v) {
        const xf = d.x1 - (K > 1.1 ? 0.0635 : 0.0589), rd = 0.44 * D; // bas des fenêtres de la douille (depuis son bas, tete-vraie.js fiche : e0), milieu de sa paroi
        deux(xf + (0.024 + 0.022 * w3) * K, rd, xf + 0.004 * K, rd, EFFORT, { a: w2 * part, devant: 0.6 * D, gros: 0.7 + 0.5 * w3, fixe: true }); // (la pointe s'arrête avant le bord : on le voit toucher le verrou)
        for (const s of [1, -1]) frappe(s > 0 ? 'fenetreH' : 'fenetreB', r.replie, 0.004, 0.2, xf, s * rd, MAILLON);
        // les becs rentrent : la flèche part du bec, pas du dehors
        for (const s of [1, -1]) fleche(v.x0 + 0.013 * K, 0.55 * D, v.x0 + 0.013 * K, 0.2 * D, s, BOUGE, { a: w3 * part, devant: D, gros: 1.15, fixe: true });
      }
      auxVerrous('libre', k, COUPS.libre, 0.006, { force: 0.6 }); // rentrés : plus rien ne retient la tête
      for (const s of [1, -1]) contourAvant(G.verrou(s, true), entre(r.replie, 0.12, 0.4), 0.8 * D, libre ? 1 : 0); // (en pointillé : sortis, sous le raccord ; son mot quand la flèche d'effort est partie)
    } else if (plan === 'pompage' || plan === 'arrive') {
      const e = etendue('epaulement'), pose = k >= 0.85;
      if (e && !pose) fleche(e.x1 + 0.004 * K, 0, e.x1 + 0.046 * K, 0, 1, BOUGE, { devant: 1.2 * D, gros: 1.4 }); // (sous la bille, dans le creux de la tête : la bille reste visible)
      frappe('toc', k, COUPS.toc, 0.0014, xAppui(), 0.92 * G.sh, { force: 1 }); // (posé : plus de flèche, il ne bouge plus)
    } else if (plan === 'pose') {
      // l'eau pousse sur la bille, de plus en plus fort ; plus rien dès qu'elle a passé
      const b = etendue('bille'), q = r.bille;
      if (b && q) for (const c of [1, -1]) fleche(b.x0 - (0.022 + 0.022 * q.force) * K, 0.15 * D, b.x0 - 0.0015 * K, 0.1 * D, c, EFFORT, { a: entre(q.force, 0.05, 0.3) * (1 - entre(q.passe, 0, 0.3)), devant: 0.6 * D, gros: 0.8 + 0.5 * q.force });
      const i = etendue('indicatrice');
      if (i && q) { // la bague cède, la bille passe d'un coup
        if (o.enSeq) choc((i.x0 + i.x1) / 2, 0, q.eclat, BILLE); else frappe('bille', k, POSE.cede, POSE.calme - POSE.cede, (i.x0 + i.x1) / 2, 0, BILLE);
      }
    } else if (plan === 'verrouille') {
      const v = verrous();
      // le ressort pousse, de plus en plus fort, puis les verrous partent d'un coup
      if (v) for (const s of [1, -1]) fleche(v.x0 + 0.014 * K, 0.2 * D, v.x0 + 0.014 * K, (0.4 + 0.17 * entre(k, 0.9025, COUPS.clac)) * D, s, k < COUPS.sort ? EFFORT : BOUGE, { a: entre(k, 0.901, 0.903) * (1 - entre(k, COUPS.clac, COUPS.clac + 0.0005)), devant: D, gros: 1.3, fixe: true }); // (sa pointe laisse sa place au mot du coup, et elle s'en va avec lui)
      auxVerrous('clac', k, COUPS.clac, 0.0026);
      for (const s of [1, -1]) contourAvant(G.verrou(s, false), entre(k, COUPS.sort, COUPS.sort + 0.0006), 0.8 * D, -1); // (en pointillé : rentrés, dans l'alésage)
    }
  }
  const BILLE = { gros: 84, force: 0.7, libre: 0 }, CASSE = { gros: 84, force: 1 }, APPUI = { gros: 60, force: 0.45, son: 'toc' }, PART = { force: 0.6 }, DEHORS = { force: 0.6, gros: 60 }, MAILLON = { petit: true, fixe: true }; // réglages des éclats (la même force partout : la bille a plu à François)
  let precRegl = null, sensRegl = 0, precEcrou = null, sensEcrou = 0;
  /** Coupe du trou : o : état du cycle et places des ensembles ; dl : demi-largeur vue (m). */
  function scenesTrou(o, dl) {
    const k = o.k, x = o.xVue, vue = o.vue;
    if (k == null && (o.fore || (o.enSeq && o.chap === 'reprise')) && o.rpm > 30) {
      // forage : tiges, tube extérieur et couronne tournent ; la carotte, elle, non (étape 20 : la bit tourne avant de toucher le roc)
      // (« Descendre », devant la tête du tube intérieur : l'anneau cachait ses pièces ; il attend sur les tiges, puis reparaît sur le tube)
      const pres = o.bit > 0.5, xr = x - 0.5 * dl, xv = o.xLance - 0.7, tete = vue == null && xr > xv ? entre(xr, o.xTube + 0.3, o.xTube + 1.2) : 1;
      const xa = pres ? o.xCar - 0.98 : Math.min(tete ? xr : xv, o.xCar - 0.12 * ALLONGE);
      tourne(xa, R.trou * (pres ? 1.12 : 1.04), phase, { gros: 1.25, a: vue === 'ecart' ? 0 : tete || 1, ouvert: o.carotte && (pres ? o.ouverte : xa > o.xBasCar - o.lgCar) });
      // on pousse sur la couronne (l'effort passe par le tube extérieur) : au début du forage, puis quand la passe reprend
      const p = !o.enSeq || vue !== 'fond' ? 0 : o.chap === 'forage' ? entre(o.passe, PASSE_POUSSE[0], PASSE_POUSSE[1]) * (1 - entre(o.passe, PASSE_POUSSE[2], PASSE_POUSSE[3])) : o.chap === 'reprise' ? entre(o.moment, COUPS.avance - 0.03, COUPS.avance + 0.03) * (1 - entre(o.moment, 0.9, 0.95)) : 0;
      // (dans l'épaisseur du tube, qui la porte : ni dans l'eau propre au-dedans, ni dans l'eau de retour au-dehors)
      const yp = (R.extI + R.extD) / 2;
      deux(o.xCar - 1.05, yp, o.xCar - 0.62 + 0.2 * p, yp, EFFORT, { a: p, devant: R.trou, gros: 0.7 + 0.2 * p });
      // ne tourne pas : signe sur la carotte, ou sur le tube intérieur tant qu'elle n'est pas là ; entre l'anneau orange et
      // l'arrêtoir, qui en cachait la moitié
      const xc = Math.min(x - 0.2 * dl, o.xTI + o.xEcart - 0.5), c0 = o.xBasCar - o.lgCar;
      if (!pres && vue === 'fond') immobile(xc, o.carotte && xc > c0 + 0.1 ? R.carotte * 1.012 : R.intI, { a: 1 - (o.large || 0), mot: 1 });
      else if (pres && o.ouverte) immobile(xa - 0.25, o.carotte ? R.carotte * 1.012 : R.intI, { mot: -1 }); // (à gauche de l'anneau : à droite, l'arrache-carotte)
    }
    if (o.chap === 'reprise' && o.enSeq) { // les tiges redescendent (une flèche dans l'épaisseur du tube), la bit touche le roc
      const y = (R.extI + R.extD) / 2, q = COUPS.touche;
      deux(o.xCar - 1.02, y, o.xCar - 0.5, y, BOUGE, { a: entre(o.moment, 6.2 / 18, 6.7 / 18) * (1 - entre(o.moment, q - 0.02, q)), devant: R.trou, gros: 1.1 });
      frappe('touche', o.moment, q, 0.053, o.xCar, (R.carotte + R.trou) / 2, { force: 0.45 });
    }
    if (vue === 'pres' && k != null) {
      // 1. le tube extérieur monte (orange) ; la bague, tenue par la carotte, reste : dans le boîtier, elle descend (en pointillé, sa place de départ) ;
      // 2. le cône du boîtier la serre : l'effort part du carottier, pas du roc, et sa pointe s'arrête à la bague (cernée d'orange : coupe.js) ;
      // 3. le tube s'appuie dans la couronne : au même endroit, la flèche orange devient un effort (il ne monte plus, il tire), puis, la carotte
      //    cassée, elle redevient orange. Rien sur la couronne : on voit le contact.
      const L = o.lifter, w = entre(k, 0.055, COUPS.casse), loinB = entre(k, 0.048, 0.063); // w : la traction grandit jusqu'à la cassure ; loinB : la caméra a reculé (etatSequence)
      const serre = entre(k, 0.012, 0.022) * (1 - entre(k, 0.074, 0.08)), tire = entre(k, COUPS.fond - 0.0008, COUPS.fond + 0.0004) * (1 - entre(k, COUPS.casse - 0.0003, COUPS.casse));
      const leve = entre(k, 0.0055, 0.009) * (1 - entre(k, COUPS.fond - 0.0025, COUPS.fond - 0.0005)) + entre(k, 0.0675, 0.0695) * (1 - entre(k, 0.088, 0.096));
      const xl = Math.min(x - (0.8 - 0.55 * loinB) * dl, L ? L.x0 - 0.05 - 0.14 * dl : Infinity), re = (R.extI + R.extD) / 2; // (jamais à droite de la bague : sur un téléphone, elle croisait les flèches qui la serrent)
      if (tire > 0.02) deux(xl + 0.14 * dl, re, xl - (0.14 + 0.05 * w) * dl, re, EFFORT, { a: tire, devant: R.trou, gros: 1.15 + 0.6 * w });
      else deux(xl + 0.14 * dl, re, xl - 0.14 * dl, re, BOUGE, { a: leve, devant: R.trou, gros: 1.15 });
      if (L) {
        const xm = (L.x0 + L.x1) / 2, rm = (L.r0 + L.r1) / 2;
        pointille(L.x0 - L.dx, L.r0 * L.s, L.x0, L.r0 * L.s, entre(k, 0.0055, 0.0075) * (1 - entre(k, 0.05, 0.056)));
        deux(xm, R.extD, xm, rm + 0.004, EFFORT, { a: serre, devant: R.trou, gros: 1.05 + 0.5 * w });
      }
      frappe('appui', k, COUPS.fond, 0.0022, o.xTI + o.xEcart, R.intD * 0.95, APPUI); // le boîtier touche l'épaulement de la bit : c'est elle qui tire
      frappe('casse', k, COUPS.casse, 0.0022, o.xCassure, 0, CASSE); // la carotte casse au fond
    }
    const loin = 0.34 * dl;
    if (vue === 'ov' && o.xOv != null) { // l'overshot descend ; la flèche raccourcit à l'approche de la lance, sans la couvrir
      const x0 = o.xOv + o.ovBouche + 0.04 * dl, j = o.xTI + o.xLance - 0.04 * dl - x0;
      if (j > 0) fleche(x0, 0, x0 + Math.min(loin, j), 0, 1, BOUGE, { a: entre(j / dl, 0.06, 0.16), devant: R.extI, gros: 1.4 });
    }
    // tube plein, tube vide : l'effort grandit (le câble se tend, l'eau pousse), puis le tube part d'un coup
    if (vue === 'ti' && o.xOv != null) {
      if (o.xOv - x > 3) { cableTendu(entre(k, 0.434, COUPS.decolle), x + 0.2 * dl, loin); return; } // (la caméra est sur le câble)
      const w = entre(k, 0.434, COUPS.decolle), bouge = k >= COUPS.decolle;
      fleche(o.xOv - 0.1 * dl, 0, o.xOv - 0.1 * dl - loin * (0.55 + 0.6 * w), 0, 1, bouge ? BOUGE : EFFORT, { a: bouge ? 1 : entre(w, 0.01, 0.2), devant: R.trou, gros: 1 + 0.8 * w * (bouge ? 0.5 : 1), bord: bouge || o.enSeq }); // (en séquence, l'effort se voit toujours avant le départ)
      if (o.xBague != null) frappe('decolle', k, COUPS.decolle, 0.0075, o.xBague, R.extI * 0.9, { ...PART, ouvre: 1.2 }); // (plus petit : à droite, il sortait de la vue)
    }
    if (vue === 'tv' && o.xTV != null) {
      // l'eau pousse sur la bille (effort, comme au chapitre 18), qui bouche la tête ; puis tout le tube part
      const w = entre(k, 0.684, COUPS.pousse), bouge = entre(k, COUPS.pousse, COUPS.pousse + 0.0012), x1 = o.xTV + o.xLance - 0.03 * dl, xb = o.xBille - 0.055 * dl;
      if (o.xBille != null) fleche(xb - (0.12 + 0.14 * w) * dl, 0, xb, 0, 1, EFFORT, { a: entre(w, 0.01, 0.2) * (1 - bouge), devant: R.trou, gros: 1 + 0.8 * w, bord: false });
      fleche(x1 - loin * 1.15, 0, x1, 0, 1, BOUGE, { a: bouge, devant: R.trou, gros: 1.4 });
      if (o.xBille != null) frappe('pousse', k, COUPS.pousse, 0.0056, o.xBille, 0, PART);
    }
    if (vue === 'collet' && o.xCollet != null) {
      const x0 = o.xCollet + 0.12 * dl + loin; // (elle s'efface quand le bas du tube la rejoint : elle restait seule au bout des tiges)
      if (o.xOv != null && o.sort > 0.02 && o.sort < 0.98) fleche(x0, 0, x0 - loin, 0, 1, BOUGE, { a: entre(o.xTI + o.xEcart, x0, x0 + 0.6 * loin), devant: R.trou, gros: 1.4 });
      else if (o.rentre > 0.02 && o.rentre < 0.98) fleche(o.xCollet + 0.12 * dl, 0, o.xCollet + 0.12 * dl + loin, 0, 1, BOUGE, { devant: R.trou, gros: 1.4 });
      frappe('dehors', k, COUPS.dehors, 0.0009, o.xTI + o.xEcart, R.intD, DEHORS); // le bas du tube plein est sorti des tiges : l'éclat est autour de lui
      frappe('repart', k, COUPS.repart, 0.0009, o.xTV + o.xEcart, R.intD, DEHORS); // le bas du tube vide entre dans leur bouche
    }
  }

  /** Le wireline (câble) se tend : deux flèches d'effort qui grandissent, de part et d'autre de lui (w : 0 → 1). */
  const cableTendu = (w, x, l) => deux(x, 0.085, x - l * (0.6 + 0.9 * w), 0.085, EFFORT, { a: entre(w, 0.01, 0.12), devant: R.trou, gros: 1 + 1.1 * w });

  // ---------------------------------------------------------------- à chaque image
  const vu = { idee: undefined, bloquee: false };
  const VIDE = {};
  /** Pose le poids de chaque pièce d'une scène, en douceur. poids : null (tout dans la lumière) ou { pièce: 0 à 1 }. */
  function eclairer(Sc, poids, a) {
    Sc.force.value += ((poids ? VOILE : 0) - Sc.force.value) * a;
    if (Sc.force.value < 0.002) Sc.force.value = 0;
    if (!poids) return; // (le voile s'efface, les pièces gardent leur place dans la lumière)
    for (const [id, f] of Sc.foyers) f.value += ((poids[id] ?? 0) - f.value) * a;
  }
  /**
   * o : { dt, dtReel, vueT, r (résultat de TT.maj), chap (id du chapitre ou de l'étape en cours, null : hors du cycle), enSeq, k, passe,
   * fore, rpm, debit, reglage, tours, ecrou (contre-écrou desserré : 0 à 1), nomme (vue « Pièces » : pièce nommée), eclatee, vue ('fond', 'ecart', 'pres', 'ov',
   * 'ti', 'tv', 'collet', null), moment (dans l'unité du chapitre : k, passe ou u), xCassure (où la carotte casse), bit, xVue, xCar, xTI, xTV, xOv, ovBouche, xLance, xTube (haut du tube intérieur), xEcart, xCollet, xBasCar, lgCar,
   * carotte, ouverte (vue Bit « Ouverte »), bleue, boue, sort, rentre, large, ecran (Vector2 : taille du dessin), pr }.
   */
  function maj(o) {
    if (o.chap === 'ensembles') o.moment += T_RANGS / T_ENSEMBLES; // (compté depuis le début du chapitre, pas depuis la venue de l'overshot)
    for (const c in vus) vus[c] = false;
    const a = 1 - Math.exp(-o.dtReel * 5), l = cadre.l;
    communs.uW.value = o.pr * Math.max(3.2, Math.min(12, l * 0.0048));
    communs.uT.value = (communs.uT.value + o.dtReel) % 1000;
    phase = (phase + Math.min(o.rpm / 60, TOURS_VUS) * o.dt * TAU) % TAU;
    S = o.vueT ? TETE : TROU;
    S.nF = S.nA = S.nE = nPlaces = secousse = 0; prVu = o.pr; echVu = o.ech;
    nImage++; pas = o.dt > 0 ? o.dtReel : 0; motFixe.vu = motAvant.vu = false; dejaDit = !!o.dejaDit;
    coup.e = -1; coup.son = null; coup.chap = o.chap; coup.v = o.moment;
    tourneTete = false;
    if (o.vueT) envelopper();
    const idee = !o.chap ? null : (o.vueT && !o.enSeq && IDEES[`lecon-${o.chap}`]) || ideeA(IDEES[o.chap], o.moment, o.venue); // (lecon- : hors séquence, une leçon de 7 s ne dit qu'une chose)
    if (actif) {
      communs.uEcran.value.copy(o.ecran);
      repereVu = o.vueT ? TT.groupe : tout; tour = o.tour;
      orienter(repereVu);
      borner(o.vueT ? o.r.centre : o.xVue);
      if (o.vueT) scenesTete(o.r, o);
      else if (o.eclatee) choc(o.xLance, 0, o.clac, { gros: 60, libre: o.clac >= 0 ? 4.5 : 0 }); // vue « Pièces » : l'overshot accroche la tête
      else if (!o.eclatee) {
        const d = camera.position.distanceTo(_h.set(o.xVue, 0, 0).applyMatrix4(tout.matrixWorld));
        scenesTrou(o, (d * Math.tan((camera.fov * Math.PI) / 360) * Math.min(camera.aspect, 2.7)) / camera.zoom);
      }
    }
    if (!actif && o.sonne) { // aides masquées, son allumé : on cherche quand même les éclats (coup, plus haut), rien n'est montré
      if (o.vueT) scenesTete(o.r, o); else if (o.eclatee) choc(o.xLance, 0, o.clac); else scenesTrou(o, 1);
    }
    finirEclats(o.chap, o.enSeq);
    if (!actif) { S.nF = S.nA = S.nE = nPlaces = secousse = 0; tourneTete = motFixe.vu = motAvant.vu = false; }
    for (const m of [motFixe, motAvant]) if (m.el.hidden === m.vu) m.el.hidden = !m.vu;
    // projecteur : vue « Tête », les pièces dont on parle ; coupe, celles du chapitre ; « Pièces », celle qu'on nomme
    let poids = null;
    if (actif && o.vueT) {
      poids = FOYERS_TETE[o.r.plan];
      if (!poids && o.r.allume.size) { poids = VIDE; for (const id in poids) delete poids[id]; for (const id of o.r.allume) poids[id] = 1; }
    } else if (actif && o.eclatee) { if (o.nomme) { poids = VIDE; for (const id in poids) delete poids[id]; poids[o.nomme] = 1; if (o.nomme === 'arrache') poids.boitier = poids.arretoir = 1; if (o.nomme === 'couronne') poids.alesoir = 0.6; } } else if (actif && o.enSeq && o.vue) poids = FOYERS_TROU[o.chap] || null;
    eclairer(S, poids, a);
    for (const Sc of [TROU, TETE]) {
      if (!Sc) continue;
      const ici = Sc === S && actif;
      for (const [T, n] of [[Sc.fleches, ici ? Sc.nF : 0], [Sc.anneaux, ici ? Sc.nA : 0], [Sc.eclats, ici ? Sc.nE : 0]]) {
        T.objet.visible = n > 0;
        T.objet.geometry.instanceCount = n;
        if (n) for (const t of Object.values(T.A)) t.needsUpdate = true;
      }
    }
    // écran : idée clé (dans la barre sous le dessin, à la place du titre du chapitre : ecran.css) et légende
    if (idee !== vu.idee) {
      vu.idee = idee;
      elIdee.hidden = !idee;
      panneau.classList.toggle('avec-idee', !!idee);
      if (idee) { elPhrase.textContent = insecable(idee[0]); elPourquoi.textContent = insecable(idee[1]); }
    }
    vus.eau = !o.eclatee && (o.vueT ? !o.r.sec && o.debit : o.vu) > 0.05; vus.dort = o.vueT ? !!o.r.dort : !!o.dort && !o.eclatee; vus.boue = !!o.boue && !o.eclatee && !(o.deFace > 0.5); // (Pièces : pas une goutte ; de face : l'eau de retour est derrière la couronne)
    if (motFixe.vu) vus.fixe = false; // (déjà écrit à côté du signe)
    // l'eau que la bille ou les soupapes arrêtent change de bleu : la même ligne change de mot (étapes 8 et 16 à 18)
    const bloquee = o.k != null ? (o.k >= 0.68 && o.k < POSE.cede) || (!!o.vueT && o.k < 0.02) : !!o.vueT && o.passe >= COUPS.ferme;
    if (bloquee !== vu.bloquee) { vu.bloquee = bloquee; glisser(() => { lignes.eau.innerHTML = mots(bloquee ? 'blocked water (eau bloquée)' : LEGENDE.find(([c]) => c === 'eau')[1]); lignes.eau.classList.toggle('bloquee', bloquee); }, o.dt > 0); }
    suivreLegende(`${o.chap}|${o.enSeq}|${!!o.vueT}`, o.dtReel, !(o.dt > 0)); // (vueT : à l'étape 5, de la vue du fond à la tête à la surface, à sec)
    const rang = (c) => (actif ? dite.indexOf(c) : -1);
    if (LEGENDE.some(([c]) => lignes[c].hidden === rang(c) >= 0 || (rang(c) >= 0 && lignes[c].dataset.i !== `${rang(c)}`))) glisser(() => {
      for (const [c] of LEGENDE) { const i = rang(c), li = lignes[c]; li.hidden = i < 0; if (i >= 0) { li.dataset.i = `${i}`; li.style.order = i; } }
    }, o.dt > 0);
    let n = 0;
    for (const [c] of LEGENDE) {
      const li = lignes[c], loin = !li.hidden && absente(c);
      if (!li.hidden && !loin) n++;
      if (li.classList.contains('absente') !== loin) li.classList.toggle('absente', loin);
    }
    if (elLegende.hidden === n > 0) elLegende.hidden = n === 0;
    place = o.dt > 0 && dite.length < 4 ? 118 : 0;
    if (tourneTete) TT.pedago.tourner(phase); // le temps du rendu (apres)
  }
  /** Juste après le rendu : les pièces de la tête reprennent leur place (noms et mouvements sont calculés sans rotation). */
  function apres() { if (tourneTete) { TT.pedago.tourner(0); tourneTete = false; } }
  /** Places à laisser libres : légende (et si possible la place d'un mot de plus : peut), flèches et signes de l'image (repère des calques des noms). */
  function rects() {
    const l = places.slice(0, nPlaces).map((b) => ({ ...b, trait: 2 }));
    if (elLegende.hidden || !elLegende.offsetWidth) return l;
    const r = { ...rectDans(elLegende), dur: true };
    return [r, ...(place ? [{ x0: r.x1, x1: r.x1 + place, y0: r.y0, y1: r.y1, trait: false, peut: true }] : []), ...l];
  }
  function liberer() {
    for (const v of variantes.values()) v.dispose();
    for (const Sc of [TROU, TETE]) if (Sc) for (const T of [Sc.fleches, Sc.anneaux, Sc.eclats]) { T.objet.geometry.dispose(); T.objet.material.dispose(); }
    variantes.clear(); lot.length = 0; nomDe.clear(); mailles.clear();
  }
  return { habiller, tete, envelopper, maj, apres, rects, montrer, liberer, get actif() { return actif; }, get legende() { return nLegende; }, /** La phrase montrée et sa ligne du dessous. */ get phrase() { if (vu.idee !== idee) { idee = vu.idee; phrase = idee ? idee.join(' ') : ''; } return phrase; }, get secousse() { return secousse; }, coup, basse };
}
