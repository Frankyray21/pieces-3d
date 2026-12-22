// Coupe du trou (coupe.js) et vue « Tête » (tete-carottier.js) : aides visuelles, pour que l'image s'explique toute seule
// (François, formateur, 2026-12-21 : « visuel éducatif peut être amélioré »).
//  1. Projecteur : la pièce dont on parle garde ses vraies couleurs, le reste recule (plus sombre, moins coloré). Un
//     uniforme par pièce ajouté aux matières (projeter) : rien à recompiler en route, pas de passe de plus.
//  2. Tourne / ne tourne pas : anneau de flèches orange autour de l'axe, à la vitesse de la pièce ; signe blanc et fixe
//     (rotation barrée) sur ce qui ne tourne pas. Dans la vue « Tête », ce qui tourne tourne vraiment (TT.pedago.tourner).
//  3. Flèches : mouvement (orange) ou effort et pression (jaune vers rouge), avec un trait blanc au bout quand la pièce bute.
//  4. L'idée clé du chapitre, en grand dans la vue, et un « pourquoi » très court (à la place de la ligne du pied).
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
import { esc } from './outils.js';
import { POSE } from './pression-eau.js';

const PROTO = THREE.Material.prototype;
const TAU = 2 * Math.PI;
const lisse = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const entre = (k, a, b) => lisse((k - a) / (b - a));

// Idée clé (4 à 9 mots) et « pourquoi » de chaque chapitre, par id de chapitre (comme COURTS de coupe.js). Textes de l'agent
// « metier » (faits.md, vérifiés : vidéo Fordia « Core barrel », Epiroc, brevet US5020612).
const IDEES = {
  ensembles: ['Trois ensembles : outer tube, inner tube, overshot', 'On sort le core (carotte) sans sortir les rods (tiges).'],
  forage: ['La bit (couronne) tourne, le core (carotte) ne tourne pas', 'Elle coupe un anneau de roc ; le centre reste entier.'],
  roulements: ['Les rods (tiges) tournent, l\'inner tube reste immobile', 'Un tube qui tournerait casserait et userait le core (carotte).'],
  eau: ['L\'eau traverse la tête, puis descend entre les tubes', 'Le landing shoulder (épaulement) posé ferme le passage autour de la tête.'],
  ecart: ['Un petit gap (écart) laisse sortir l\'eau au fond', 'Trop petit : la bit (couronne) chauffe. Trop grand : le core (carotte) est lavé.'],
  verrous: ['Latches (verrous) sortis : le tube ne peut pas remonter', 'Sinon le core (carotte) repousserait le tube dans les rods (tiges).'],
  appui: ['La landing ring (bague d\'appui) porte le tube', 'Le landing shoulder (épaulement) repose dessus, à la bonne hauteur.'],
  plein: ['Tube plein : la pression monte, on arrête', 'Le core (carotte) pousse ; les valves (soupapes) gonflent et freinent l\'eau.'],
  leve: ['Rotation arrêtée, on lève un peu les rods (tiges)', 'Le core (carotte) retient le tube ; le gap (écart) se ferme.'],
  casse: ['Le core lifter (arrache-carotte) serre, on tire, ça casse', 'La force passe par la bit (couronne), pas par la tête.'],
  descend: ['L\'overshot va chercher le tube plein', 'Seul l\'inner tube (tube intérieur) remonte ; les rods (tiges) restent.'],
  accroche: ['Les lifting dogs (cliquets) se referment sous la spearhead', 'Un ressort les ramène sous la tête de la lance.'],
  replie: ['Le câble tire, les latches (verrous) se replient', 'La latch retracting case (douille) monte d\'abord et les rentre.'],
  remonte: ['Le wireline (câble) remonte le tube, pas les rods (tiges)', 'On évite de dévisser toutes les tiges à chaque run (passe).'],
  surface: ['Un inner tube (tube intérieur) se vide, l\'autre repart', 'Avec deux tubes, la foreuse attend moins.'],
  pompe: ['L\'eau pousse le tube vide vers le fond', 'La ball (bille) bouche la tête : l\'eau pousse au lieu de passer.'],
  arrive: ['L\'épaulement touche la landing ring (bague) : arrêt net', 'Le landing shoulder (épaulement) est plus large que le trou de la bague.'],
  pression: [
    ['La pression monte : le tube est posé', 'La ball (bille) bouche la bushing (bague indicatrice), qui résiste.'],
    [POSE.cede, 'La ball (bille) passe d\'un coup : l\'eau repasse', 'La pression retombe : le foreur le voit au cadran.'],
  ],
  verrouille: ['Latches (verrous) sortis : maintenant, on peut forer', 'Mal verrouillé, le tube remonterait dans les rods (tiges).'],
  reprise: ['Nouvelle run (passe) : l\'eau d\'abord, puis on fore', 'Couper à sec brûle la bit (couronne).'],
  // vue « Couronne » : une phrase par cadrage ; bit-vide : le tube intérieur est remonté avec son arrache-carotte
  'bit-entiere': ['La bit (couronne) coupe, l\'eau sort la poudre de roc', 'L\'eau passe par les waterways (passages d\'eau) et refroidit la bit.'],
  'bit-ouverte': ['Le core lifter (arrache-carotte) laisse entrer le core', 'Bague fendue dans un cône : quand on lève, elle descend et serre le core (carotte).'],
  'bit-face': ['On coupe l\'anneau, on garde le centre', 'La matrice s\'use et découvre de nouveaux diamants.'],
  'bit-vide': ['L\'inner tube est remonté avec le core (carotte)', 'Le core lifter (arrache-carotte) et son boîtier sont partis avec lui.'],
};

/** Idée à montrer à k : l'entrée elle-même, ou, si elle a plusieurs temps ([idée, [k, idée], …]), celle du moment. */
function ideeA(e, k) {
  if (!e || typeof e[0] === 'string') return e || null;
  let r = e[0];
  for (let i = 1; i < e.length; i++) if (k >= e[i][0]) r = e[i];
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
const BOUGE = [[1, 0.74, 0.34], [1, 0.54, 0.06]], EFFORT = [[1, 0.84, 0.3], [0.95, 0.24, 0.13]]; // [queue, pointe]
const GLSL_FLECHE = `
// distance signée d'une flèche (unité : demi-largeur du fût) : x le long, de la queue (0) à la pointe (L), y en travers
float sdFleche(vec2 p, float L) {
  float lt = min(3.5, 0.75 * L), xh = L - lt;
  float fut = max(max(-p.x, p.x - xh), abs(p.y) - 1.0);
  float pte = max(xh - p.x, dot(vec2(p.x - L, abs(p.y)), normalize(vec2(2.6, lt))));
  return min(fut, pte);
}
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
    // iE : couleur de la queue, butée (1 : trait blanc au bout)
    vertexShader: `attribute vec4 iA; attribute vec4 iB; attribute vec4 iC; attribute vec4 iE;
uniform float uW; uniform vec2 uEcran;
varying vec2 vP; varying float vL; varying vec4 vC; varying vec4 vE;
void main() {
  vec3 a = (modelViewMatrix * vec4(iA.xyz, 1.0)).xyz, b = (modelViewMatrix * vec4(iB.xyz, 1.0)).xyz;
  vec3 d = b - a; float L = max(length(d), 1e-6); d /= L;
  vec3 mi = 0.5 * (a + b);
  vec3 n = cross(d, normalize(-mi)); n /= max(length(n), 1e-4);
  float w = uW * iA.w * -mi.z / (projectionMatrix[1][1] * 0.5 * uEcran.y); // demi-largeur du fût (m)
  vL = L / w;
  float x = mix(-1.0, vL + 1.0 + 2.0 * iE.w, position.x);
  vP = vec2(x, position.y * 3.8);
  vec3 p = a + (d * x + n * vP.y) * w;
  gl_Position = projectionMatrix * vec4(p, 1.0);
  // profondeur prise un peu plus près de la caméra : la flèche passe devant la pièce qu'elle montre
  vec4 q = projectionMatrix * vec4(p * (1.0 - min(iB.w / max(length(p), 1e-4), 0.9)), 1.0);
  gl_Position.z = q.z / q.w * gl_Position.w;
  vC = vec4(iC.rgb, iC.a * smoothstep(4.0, 7.0, vL)); vE = iE;
}`,
    fragmentShader: `uniform float uT;
varying vec2 vP; varying float vL; varying vec4 vC; varying vec4 vE;
${GLSL_FLECHE}
void main() {
  float d = sdFleche(vP, vL), e = max(fwidth(vP.y), 1e-4);
  float b = vE.w > 0.5 ? max(abs(vP.x - vL - 0.75) - 0.42, abs(vP.y) - 3.1) : 1e3; // butée : trait en travers, au bout
  float plein = 1.0 - smoothstep(-0.5 * e, 0.5 * e, min(d, b));
  float cerne = 1.0 - smoothstep(0.45, 0.45 + 1.2 * e, min(d, b));
  float s = clamp(vP.x / vL, 0.0, 1.0);
  // reflet qui file de la queue à la pointe : le sens se lit même sur une image arrêtée (dégradé), et mieux en marche
  float file = smoothstep(0.75, 1.0, 1.0 - abs(fract(s - uT * 0.55) - 0.5) * 2.0);
  vec3 c = mix(vE.rgb, vC.rgb, smoothstep(0.05, 0.85, s)) + 0.22 * file;
  if (b < d) c = vec3(0.95);
  float a = vC.a * mix(0.55 * cerne, 1.0, plein) * (b < d ? 1.0 : mix(0.35, 1.0, smoothstep(0.0, 0.3, s)));
  if (a < 0.01) discard;
  gl_FragColor = vec4(mix(vec3(0.07, 0.05, 0.04), min(c, vec3(1.0)), plein), a);
}`,
    transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
  });
  const o = new THREE.Mesh(g, m);
  o.frustumCulled = false; o.renderOrder = 8; o.raycast = () => {}; o.visible = false;
  return { objet: o, A, max };
}
/** Anneaux autour de l'axe (x) : flèches qui tournent (genre 0) ou rotation barrée, fixe (genre 1). */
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
  if (vB.x < 0.5) { // flèches qui tournent : queue qui s'efface, pointe franche
    float x = mod((vTh - vA.y) * vB.y, P) * R, L = P * R * 0.9;
    float d = sdFleche(vec2(x, vY), L);
    plein = 1.0 - smoothstep(-0.5 * e, 0.5 * e, d);
    cerne = 1.0 - smoothstep(0.4, 0.4 + 1.2 * e, d);
    float s = clamp(x / L, 0.0, 1.0);
    c = mix(vec3(1.0, 0.70, 0.28), vec3(1.0, 0.54, 0.06), s);
    a = smoothstep(0.02, 0.6, s);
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
  a *= vB.z * mix(0.5 * cerne, 1.0, plein) * smoothstep(0.02, 0.2, abs(vF));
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
  ['bouge', 'tourne ou bouge'], ['fixe', 'ne bouge pas'], ['eau', 'eau propre'], ['boue', 'eau chargée de roc'], ['effort', 'pression, effort'],
];
const TOURS_VUS = 0.3; // tours par seconde des anneaux et des pièces de la tête (au ralenti, sinon l'œil ne suit pas)

export function creerAides({ panneau, vue, camera, tout, R, ALLONGE, rectDans, basse = false }) {
  // ---------------------------------------------------------------- écran : idée clé, légende, bouton
  const bloc = document.createElement('div');
  bloc.className = 'sm-aides';
  bloc.innerHTML = `<p class="sm-aides-idee" hidden><strong></strong><em></em></p><ul class="sm-aides-legende" aria-label="Couleurs de l'image" hidden>${LEGENDE.map(([c, t]) => `<li class="${c}" hidden>${esc(t)}</li>`).join('')}</ul>`;
  vue.appendChild(bloc);
  const elIdee = bloc.firstChild, elPhrase = elIdee.firstChild, elPourquoi = elIdee.lastChild, elLegende = bloc.lastChild;
  const lignes = Object.fromEntries([...elLegende.children].map((li) => [li.className, li]));
  const bouton = document.createElement('button');
  bouton.type = 'button';
  bouton.className = 'sm-btn sm-coupe-btn';
  bouton.dataset.aides = '';
  bouton.textContent = 'Aides';
  bouton.title = 'Idée clé, flèches et pièce mise en lumière : montrer ou masquer';
  bouton.setAttribute('aria-pressed', 'true');
  panneau.querySelector('.sm-coupe-montrer').appendChild(bouton);
  let actif = true;
  function montrer(on = !actif) {
    actif = !!on;
    bouton.setAttribute('aria-pressed', String(actif));
    return actif;
  }
  bouton.addEventListener('click', () => montrer());

  // ---------------------------------------------------------------- scènes (coupe du trou, vue « Tête »)
  const communs = { uW: { value: 5 }, uT: { value: 0 }, uEcran: { value: new THREE.Vector2(1, 1) } };
  const scene = () => ({ force: { value: 0 }, foyers: new Map(), fleches: creerFleches(14, communs), anneaux: creerAnneaux(6, communs), nF: 0, nA: 0 });
  const TROU = scene();
  let TETE = null, TT = null;
  tout.add(TROU.fleches.objet, TROU.anneaux.objet);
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
    const parGeo = new Map([...nomDe].map(([m, id]) => [m.geometry, id]));
    TT.groupe.traverse((m) => { if (m.isMesh && m.material?.isMeshStandardMaterial) lot.push(m); });
    for (const { mesh, t: tr } of TT.pedago.tranches) projeter(tr.material, TETE.force, foyer(TETE, nomDe.get(mesh) || 'autre')); // tranches (tete-reel.js) : avec leur pièce
    TT.scene.traverse((m) => { if (m.userData.verre && !m.userData.tranche) projeter(m.material, TETE.force, foyer(TETE, parGeo.get(m.geometry) || 'autre'), true); });
    TT.groupe.add(TETE.fleches.objet, TETE.anneaux.objet);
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
    const l = vue.clientWidth, h = vue.clientHeight, ech = echVu;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i < pts.length; i += 3) {
      _s.set(pts[i], pts[i + 1], pts[i + 2]).applyMatrix4(repereVu.matrixWorld).project(camera);
      const x = ((_s.x + 1) / 2) * l, y = ((1 - _s.y) / 2) * h;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    const m = communs.uW.value / prVu * 1.8, b = places[nPlaces] || (places[nPlaces] = { x0: 0, y0: 0, x1: 0, y1: 0 });
    b.x0 = (x0 - m) / ech; b.x1 = (x1 + m) / ech; b.y0 = (y0 - m) / ech; b.y1 = (y1 + m) / ech;
    nPlaces++;
  }
  let prVu = 1, echVu = 1;
  /** Flèche de (x0, r0) à (x1, r1) : r rayon, cote : 1 au-dessus de l'axe à l'écran, −1 au-dessous (fixe : haut et bas de
   *  la pièce, qui tourne avec la vue ; verrous, cliquets). devant : m, passe devant les pièces. */
  function fleche(x0, r0, x1, r1, cote, coul, { a = 1, bute = false, devant = 0, gros = 1, fixe = false, libre = true } = {}) {
    const { A, max } = S.fleches;
    if (a < 0.02 || S.nF >= max) return;
    if (r0 === r1) { // le long de l'axe : entière dans la vue, la pointe à sa place si possible
      const s = Math.sign(x1 - x0), lg = Math.abs(x1 - x0), aGauche = Math.min(x0, x1) < xMin;
      x1 = Math.max(xMin, Math.min(xMax, x1));
      x0 = Math.max(xMin, Math.min(xMax, x0));
      if ((x1 - x0) * s < 0.6 * lg) { // coupée : elle se colle au bord le plus proche de sa vraie place
        const a = aGauche ? xMin : xMax - 0.6 * lg, b = a + 0.6 * lg;
        x0 = s > 0 ? a : b; x1 = s > 0 ? b : a;
      }
    }
    const uy = fixe ? tour.haut * Math.cos(tour.a) : _u.y, uz = fixe ? Math.sin(tour.a) : _u.z, i = S.nF++;
    if (a > 0.5 && libre) placer(x0, cote * r0 * uy, cote * r0 * uz, x1, cote * r1 * uy, cote * r1 * uz);
    A.iA.setXYZW(i, x0, cote * r0 * uy, cote * r0 * uz, gros);
    A.iB.setXYZW(i, x1, cote * r1 * uy, cote * r1 * uz, devant);
    A.iC.setXYZW(i, ...coul[1], a);
    A.iE.setXYZW(i, ...coul[0], bute ? 1 : 0);
    if (coul === EFFORT) vus.effort = true; else vus.bouge = true;
  }
  const deux = (x0, r0, x1, r1, coul, o) => { fleche(x0, r0, x1, r1, 1, coul, o); fleche(x0, r0, x1, r1, -1, coul, o); };
  /** Anneau de flèches qui tourne (sens ±1 : + horaire vu du collet) autour de l'axe, en x, au rayon r. */
  function tourne(x, r, phase, { a = 1, n = 3, sens = 1, gros = 1 } = {}) {
    const { A, max } = S.anneaux;
    if (a < 0.02 || S.nA >= max) return;
    A.iA.setXYZW(S.nA, x, r, phase * tour.haut, n); A.iB.setXYZW(S.nA++, 0, sens * tour.haut, a, gros); // (image en miroir haut-bas : le sens aussi)
    vus.bouge = true;
  }
  /** Signe fixe « ne tourne pas » (rotation barrée), répété autour de la pièce. */
  function immobile(x, r, { a = 1, n = 4, gros = 4.4 } = {}) {
    const { A, max } = S.anneaux;
    if (a < 0.02 || S.nA >= max) return;
    // 4 signes autour de la pièce : il y en a toujours un presque face à la caméra (45° au plus), et ils ne bougent pas
    const c = Math.atan2(_cam.z, _cam.y), pas = TAU / n, cran = Math.round((c - Math.PI / 2) / pas) * pas + Math.PI / 2;
    A.iA.setXYZW(S.nA, x, r, cran - 0.5 * pas, n); A.iB.setXYZW(S.nA++, 1, 1, a, gros);
    const cy = r * Math.cos(cran), cz = r * Math.sin(cran), e = 0.45 * r;
    placer(x - e, cy + e * Math.sin(cran), cz - e * Math.cos(cran), x + e, cy - e * Math.sin(cran), cz + e * Math.cos(cran));
    vus.fixe = true;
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
  let phase = 0, tourneTete = false;
  /** Vue « Tête » : r = résultat de TT.maj ; o : état du cycle. */
  function scenesTete(r, o) {
    const G = TT.pedago, D = G.D, K = G.K_D, plan = r.plan, k = o.k;
    const verrous = () => etendue('verrous');
    // poussée vers le haut, bloquée : le bec des verrous bute sous le raccord de verrouillage
    const bloque = (a) => { const v = verrous(); if (v) for (const c of [1, -1]) fleche(v.x0 + 0.055 * K, 0.4 * D, v.x0 + 0.0065 * K, 0.5 * D, c, EFFORT, { a, bute: true, devant: 0.6 * D, fixe: true, libre: false }); };
    // poids du tube : l'épaulement porte sur la bague d'appui (x = 0)
    const porte = (a) => deux(-0.052 * K, 0.92 * G.sh, -0.006 * K, 0.92 * G.sh, EFFORT, { a, bute: true, devant: 0.4 * D, libre: false });
    if (plan === 'lecon0') {
      tourneTete = o.rpm > 30;
      const e = etendue('ecrou'), b = etendue('bouchon');
      if (e && b) {
        const a = tourneTete ? 1 : 0;
        tourne(e.x0 - 0.022 * K, G.rCorps * 1.05, phase, { a, gros: 1.15 }); // le haut de la tête
        tourne(b.x1 + 0.012 * K, G.otO * 1.09, phase, { a, gros: 1.15 }); // le tube extérieur, vissé aux tiges
        immobile(b.x0 + 0.42 * (b.x1 - b.x0), G.rBouchon + 0.0004);
      }
    } else if (plan === 'lecon2' && o.reglage) {
      // la broche tourne et descend (ou remonte) : l'écart se règle
      const v = o.reglage - (precRegl ?? o.reglage);
      if (o.dt > 0) { sensRegl = Math.abs(v) > 1e-7 ? Math.sign(v) : 0; precRegl = o.reglage; }
      const e = etendue('ecrou'), s = etendue('soupapes');
      if (sensRegl && e && s) {
        tourne(s.x1 + 0.004 * K, 0.36 * D, -o.tours * TAU, { n: 2, sens: -sensRegl });
        deux(s.x1 + (sensRegl > 0 ? 0.006 : 0.05) * K, 0.62 * D, s.x1 + (sensRegl > 0 ? 0.05 : 0.006) * K, 0.62 * D, BOUGE, { devant: D });
      }
    } else if (plan === 'lecon3') bloque(1);
    else if (plan === 'lecon4') porte(1);
    else if (plan === 'plein' || plan === 'plein-verre') {
      const a = entre(o.passe, 0.962, 0.975), c = etendue('carotte'), s = etendue('soupapes'), b = etendue('boitier');
      if (c) fleche(c.x0 + 0.095 * K, 0, c.x0 + 0.006 * K, 0, 1, EFFORT, { a, devant: D, gros: 1.5 }); // la carotte pousse le bouchon
      if (b && s) deux(b.x0 + 0.05 * K, 0.36 * D, b.x0 + 0.004 * K, 0.36 * D, EFFORT, { a, devant: 0.7 * D, libre: false }); // le boîtier écrase les soupapes
      if (s) deux((s.x0 + s.x1) / 2, 0.16 * D, (s.x0 + s.x1) / 2, 0.46 * D, BOUGE, { a: entre(o.passe, 0.97, 0.985), devant: D, libre: false }); // elles gonflent
    } else if (plan === 'retrait') {
      const a = entre(k, 0.004, 0.012) * (1 - entre(k, 0.09, 0.097)), x = r.centre, y = (G.otI + G.otO) / 2;
      for (const dx of [-0.085, 0.045]) deux(x + (dx + 0.03) * K, y, x + (dx - 0.03) * K, y, BOUGE, { a, devant: 0.4 * D, gros: 1.1 });
    } else if (plan === 'overshot') {
      const ov = etendue('cliquets'), l = etendue('lance');
      if (ov && l) { const j = l.x0 - ov.x1; fleche(ov.x1 + 0.004 * K, 0, ov.x1 + Math.min(0.055 * K, j - 0.004 * K), 0, 1, BOUGE, { a: entre(j / K, 0.02, 0.05), devant: D, gros: 1.3 }); }
    } else if (plan === 'cliquets') {
      const c = etendue('cliquets');
      if (c) for (const s of [1, -1]) fleche(c.x1 - 0.045 * K, 0.62 * D, c.x1 - 0.045 * K, 0.3 * D, s, BOUGE, { a: entre(k, 0.349, 0.353), devant: D, fixe: true });
    } else if (plan === 'verrous') {
      const l = etendue('lance'), v = verrous();
      if (l) fleche(l.x0 - 0.004 * K, 0, l.x0 - 0.075 * K, 0, 1, EFFORT, { a: 1, devant: 1.2 * D, gros: 1.5 }); // le câble tire
      if (v) for (const s of [1, -1]) fleche(v.x0 + 0.012 * K, 0.74 * D, v.x0 + 0.012 * K, 0.42 * D, s, BOUGE, { a: 1 - entre(k, 0.396, 0.404), devant: D, fixe: true });
    } else if (plan === 'pompage' || plan === 'arrive') {
      const e = etendue('epaulement'), pose = k >= 0.85;
      if (e && !pose) fleche(e.x0 - 0.07 * K, 0, e.x0 - 0.006 * K, 0, 1, BOUGE, { devant: 1.2 * D, gros: 1.4 });
      if (pose) porte(entre(k, 0.85, 0.852));
    } else if (plan === 'pose') {
      // l'eau pousse sur la bille, de plus en plus fort ; plus rien dès qu'elle a passé
      const b = etendue('bille'), q = r.bille;
      if (b && q) for (const c of [1, -1]) fleche(b.x0 - (0.022 + 0.022 * q.force) * K, 0.15 * D, b.x0 - 0.0015 * K, 0.1 * D, c, EFFORT, { a: entre(q.force, 0.05, 0.3) * (1 - entre(q.passe, 0, 0.3)), devant: 0.6 * D, gros: 0.8 + 0.5 * q.force });
    } else if (plan === 'verrouille') {
      const v = verrous();
      if (v && k < 0.93) for (const s of [1, -1]) fleche(v.x0 + 0.014 * K, 0.2 * D, v.x0 + 0.014 * K, 0.62 * D, s, BOUGE, { a: entre(k, 0.901, 0.905) * (1 - entre(k, 0.924, 0.93)), devant: D, fixe: true });
      bloque(entre(k, 0.93, 0.934) * (1 - entre(k, 0.965, 0.98)));
    }
  }
  let precRegl = null, sensRegl = 0;
  /** Coupe du trou : o : état du cycle et places des ensembles ; dl : demi-largeur vue (m). */
  function scenesTrou(o, dl) {
    const k = o.k, x = o.xVue, vue = o.vue;
    if (k == null && o.fore && o.rpm > 30) {
      // forage : tiges, tube extérieur et couronne tournent ; la carotte, elle, non
      const pres = o.bit > 0.5, xa = pres ? o.xCar - 0.98 : Math.min(x - 0.5 * dl, o.xCar - 0.12 * ALLONGE);
      tourne(xa, R.trou * (pres ? 1.12 : 1.04), phase, { gros: 1.25, a: vue === 'ecart' ? 0 : 1 });
      const c0 = o.xBasCar - o.lgCar, xc = Math.max(c0 + 0.35 * dl, x + 0.05 * dl);
      if (o.carotte && !pres && vue === 'fond' && xc < o.xBasCar - 0.1) immobile(xc, R.carotte * 1.012, { a: 1 - (o.large || 0) });
    }
    if (vue === 'pres' && k != null) {
      const xL = o.xTI + o.xEcart - 0.03 * ALLONGE; // l'arrache-carotte
      // il serre la carotte ; les tiges montent, puis la couronne tire sur le boîtier : la force passe par elle
      const serre = entre(k, 0.006, 0.014) * (1 - entre(k, 0.074, 0.08)), leve = entre(k, 0.024, 0.03) * (1 - entre(k, 0.088, 0.096)), tire = entre(k, 0.056, 0.061) * (1 - entre(k, 0.088, 0.096));
      deux(xL, R.extD, xL, R.carotte * 0.66, EFFORT, { a: serre, devant: R.trou, gros: 1.1 });
      deux(o.xCar - 0.5 * dl - 0.3 + 0.16 * dl, (R.extI + R.extD) / 2, o.xCar - 0.5 * dl - 0.3 - 0.16 * dl, (R.extI + R.extD) / 2, leve > tire ? BOUGE : EFFORT, { a: leve, devant: R.trou, gros: 1.15 });
      deux(o.xCar - 0.03 * ALLONGE + 0.14 * dl, R.extD * 0.99, o.xCar - 0.03 * ALLONGE - 0.07 * dl, R.extD * 0.99, EFFORT, { a: tire, devant: R.trou, gros: 1.15 });
    }
    const loin = 0.34 * dl;
    if (vue === 'ov' && o.xOv != null) fleche(o.xOv + o.ovBouche + 0.04 * dl, 0, o.xOv + o.ovBouche + 0.04 * dl + loin, 0, 1, BOUGE, { devant: R.extI, gros: 1.4 });
    if (vue === 'ti' && o.xOv != null) fleche(o.xOv - 0.12 * dl, 0, o.xOv - 0.12 * dl - loin, 0, 1, EFFORT, { devant: R.trou, gros: 1.4 });
    if (vue === 'tv' && o.xTV != null) fleche(o.xTV + o.xLance - 0.03 * dl - loin, 0, o.xTV + o.xLance - 0.03 * dl, 0, 1, EFFORT, { devant: R.trou, gros: 1.4 });
    if (vue === 'collet' && o.xCollet != null) {
      if (o.xOv != null && o.sort > 0.02 && o.sort < 0.98) fleche(o.xCollet + 0.12 * dl + loin, 0, o.xCollet + 0.12 * dl, 0, 1, BOUGE, { devant: R.trou, gros: 1.4 });
      else if (o.rentre > 0.02 && o.rentre < 0.98) fleche(o.xCollet + 0.12 * dl, 0, o.xCollet + 0.12 * dl + loin, 0, 1, BOUGE, { devant: R.trou, gros: 1.4 });
    }
  }

  // ---------------------------------------------------------------- à chaque image
  const vu = { idee: undefined };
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
   * fore, rpm, debit, reglage, tours, nomme (vue « Pièces » : pièce nommée), eclatee, vue ('fond', 'ecart', 'pres', 'ov',
   * 'ti', 'tv', 'collet', null), bit, xVue, xCar, xTI, xTV, xOv, ovBouche, xLance, xEcart, xCollet, xBasCar, lgCar,
   * carotte, bleue, boue, sort, rentre, large, ecran (Vector2 : taille du dessin), pr }.
   */
  function maj(o) {
    for (const c in vus) vus[c] = false;
    const a = 1 - Math.exp(-o.dtReel * 5), l = vue.clientWidth;
    communs.uW.value = o.pr * Math.max(3.2, Math.min(12, l * 0.0048));
    communs.uT.value = (communs.uT.value + o.dtReel) % 1000;
    phase = (phase + Math.min(o.rpm / 60, TOURS_VUS) * o.dt * TAU) % TAU;
    S = o.vueT ? TETE : TROU;
    S.nF = S.nA = nPlaces = 0; prVu = o.pr; echVu = o.ech;
    tourneTete = false;
    if (o.vueT) envelopper();
    const idee = actif && o.chap ? ideeA(IDEES[o.chap], o.k) : null;
    if (actif) {
      communs.uEcran.value.copy(o.ecran);
      repereVu = o.vueT ? TT.groupe : tout; tour = o.tour;
      orienter(repereVu);
      borner(o.vueT ? o.r.centre : o.xVue);
      if (o.vueT) scenesTete(o.r, o);
      else if (!o.eclatee) {
        const d = camera.position.distanceTo(_h.set(o.xVue, 0, 0).applyMatrix4(tout.matrixWorld));
        scenesTrou(o, (d * Math.tan((camera.fov * Math.PI) / 360) * Math.min(camera.aspect, 2.7)) / camera.zoom);
      }
    }
    // projecteur : vue « Tête », les pièces dont on parle ; coupe, celles du chapitre ; « Pièces », celle qu'on nomme
    let poids = null;
    if (actif && o.vueT) {
      poids = FOYERS_TETE[o.r.plan];
      if (!poids && o.r.allume.size) { poids = VIDE; for (const id in poids) delete poids[id]; for (const id of o.r.allume) poids[id] = 1; }
    } else if (actif && o.eclatee) { if (o.nomme) { poids = VIDE; for (const id in poids) delete poids[id]; poids[o.nomme] = 1; if (o.nomme === 'arrache') poids.boitier = poids.arretoir = 1; if (o.nomme === 'couronne') poids.alesoir = 0.6; } } else if (actif && o.enSeq && o.vue) poids = FOYERS_TROU[o.chap] || null;
    eclairer(S, poids, a);
    for (const Sc of [TROU, TETE]) {
      if (!Sc) continue;
      for (const [T, n] of [[Sc.fleches, Sc === S && actif ? Sc.nF : 0], [Sc.anneaux, Sc === S && actif ? Sc.nA : 0]]) {
        T.objet.visible = n > 0;
        T.objet.geometry.instanceCount = n;
        if (n) for (const t of Object.values(T.A)) t.needsUpdate = true;
      }
    }
    // écran : idée clé (à la place de la ligne du pied) et légende
    if (idee !== vu.idee) {
      vu.idee = idee;
      elIdee.hidden = !idee;
      panneau.classList.toggle('avec-idee', !!idee);
      if (idee) { elPhrase.textContent = idee[0]; elPourquoi.textContent = idee[1]; }
      vu.l = 0;
    }
    if (vu.l !== l) { vu.l = l; panneau.style.setProperty('--idee', `${idee ? elIdee.offsetTop + elIdee.offsetHeight : 0}px`); } // (marques posées dessous, sur téléphone)
    vus.eau = o.vueT ? o.debit > 0.05 : !!o.bleue; vus.boue = !!o.boue && !o.eclatee;
    let n = 0;
    for (const [c] of LEGENDE) { const on = actif && !!vus[c]; if (on) n++; if (lignes[c].hidden === on) lignes[c].hidden = !on; }
    if (elLegende.hidden === n > 0) elLegende.hidden = n === 0;
    if (tourneTete) TT.pedago.tourner(phase); // le temps du rendu (apres)
  }
  /** Juste après le rendu : les pièces de la tête reprennent leur place (noms et mouvements sont calculés sans rotation). */
  function apres() { if (tourneTete) { TT.pedago.tourner(0); tourneTete = false; } }
  /** Places à laisser libres : idée clé, légende, flèches et signes de l'image (repère des calques des noms). */
  const rects = () => [elIdee, elLegende].filter((e) => !e.hidden && e.offsetWidth > 0).map((e) => rectDans(e)).concat(places.slice(0, nPlaces).map((b) => ({ ...b })));
  function liberer() {
    for (const v of variantes.values()) v.dispose();
    for (const Sc of [TROU, TETE]) if (Sc) for (const T of [Sc.fleches, Sc.anneaux]) { T.objet.geometry.dispose(); T.objet.material.dispose(); }
    variantes.clear(); lot.length = 0; nomDe.clear(); mailles.clear();
  }
  return { habiller, tete, envelopper, maj, apres, rects, montrer, liberer, get actif() { return actif; }, basse };
}
