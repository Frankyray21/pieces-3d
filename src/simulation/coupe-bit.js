// Coupe du trou (coupe.js) : la mise en scène de la bit (couronne). François : « montre mieux la bit de forage », « doit
// avoir vue intérieur sans la carote », « montré vue intérieur avec vrai matériaux ».
//
//  - debutForage(t) : chapitre 2, t secondes après son début : la bit seule, entière et de près, puis le roc, l'eau et la
//    carotte (core) arrivent, et la bit s'ouvre ; la carotte monte alors dans l'arrache-carotte (core lifter) ;
//  - creerEntree() : la carotte entre dans la bit quand on coche « Core » dans la vue « Bit » ;
//  - ouvertePieces(t) et creerPivot() : bouton « Pièces », dernier arrêt : la bit ouverte en deux (vraie matière, sans verre),
//    puis refermée pendant que la caméra tourne vers sa face ;
//  - creerSorties(ctx) : de face, de petits chevrons bleus dans les 8 waterways (passages d'eau), du centre vers le bord.
// Durées et longueurs : valeurs non validées, à l'œil.
import * as THREE from 'three';
import { PASSAGES } from './couronne-detail.js';
import { T_BIT } from './coupe-pieces.js';

const lisse = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const borne = (v, a, b) => Math.min(b, Math.max(a, v));

// ---------------------------------------------------------------- chapitre 2
/** Chapitre 2 (s) : la bit seule jusqu'à SEULE ; elle s'ouvre de OUVRE[0] à OUVRE[1]. */
const SEULE = 1.2, OUVRE = [6, 7.8];
// passe : le haut de la carotte est juste sous l'arrache-carotte quand la bit finit de s'ouvrir, puis il monte (part du tube, par s)
const SOUS_LIFTER = 0.0115, VITESSE = 0.0185;
/** Durée du chapitre (s) et passe à sa fin (coupe.js : CHAPITRES). */
export const DUREE_FORAGE = 15, PASSE_FORAGE = +(SOUS_LIFTER + VITESSE * (DUREE_FORAGE - OUVRE[1])).toFixed(3);
/** Passe où la bit est ouverte : la phrase change (coupe-pedago.js) ; passes où l'effort de poussée se montre puis s'efface (pendant
 *  que la bit s'ouvre : avant, ses noms ; après, la carotte). */
export const PASSE_OUVERTE = SOUS_LIFTER, PASSE_POUSSE = [0.0084, 0.0095, 0.0106, SOUS_LIFTER];
const D = { passe: 0, fore: false, eau: 0, arrive: 0, bit: 1 };
/** t : s depuis le début du chapitre. Rend (toujours le même objet) { passe, fore (elle coupe), eau (0 à 1), arrive (0 à 1 :
 *  le roc et la carotte arrivent à la face), bit (1 : bit de près, entière ; 0 : ouverte) }. */
export function debutForage(t) {
  D.fore = t >= SEULE;
  D.eau = lisse((t - SEULE) / 0.8);
  D.arrive = borne((t - SEULE) / 0.9, 0, 1);
  D.passe = t < OUVRE[1] ? SOUS_LIFTER * borne((t - SEULE) / (OUVRE[1] - SEULE), 0, 1) : Math.min(PASSE_FORAGE, SOUS_LIFTER + VITESSE * (t - OUVRE[1]));
  D.bit = 1 - lisse((t - OUVRE[0]) / (OUVRE[1] - OUVRE[0]));
  return D;
}

// ---------------------------------------------------------------- la carotte entre dans la bit
/** Longueur de core (carotte) montrée dans la vue « Bit », même en début de passe (en rayons du core : ni veine ni bande sombre près
 *  de la bit à cette place, coupe-lithologie.js : une veine blanche à l'endroit de la cassure se lisait comme une fente). */
export const LG_VUE = 40;
const TOUT = 1e3, VUE = 2.7, T_ENTREE = 1.5; // (u : ce qui entre à l'écran ; s)
/** La carotte glisse en place : elle entre par la face et passe l'arrache-carotte. longueur : ce qui est entré (u). */
export function creerEntree() {
  let l = TOUT;
  return {
    lancer() { l = 0; },
    maj(dt) { l = l < VUE && dt < 1e6 ? Math.min(VUE, l + (dt * VUE) / T_ENTREE) : TOUT; return l; },
    get enRoute() { return l < TOUT; },
    /** fin : longueur une fois entrée. Ce qui n'est pas montré pendant l'entrée (u) : sans lui, le motif de la roche sautait à la fin. */
    reste(fin) { return l < TOUT ? Math.max(0, fin - VUE) : 0; },
    /** 0 à 1 : la carotte arrive à la face de la bit (0,3 s). */
    get arrive() { return borne(l / 0.55, 0, 1); },
  };
}
/** Avance de la carotte devant la face pendant qu'elle arrive (u). */
export const avantFace = (arrive) => 0.1 * (1 - arrive) * (1 - arrive);

// ---------------------------------------------------------------- bouton « Pièces », dernier arrêt
const LIRE = 4, TOURNE = 2.6; // s : la bit ouverte se lit, puis la caméra tourne vers sa face
/** Fin de la présentation (s, même horloge) : ensuite, la vue peut se reposer. */
export const FIN_PIECES = T_BIT + LIRE + TOURNE + 1.5;
/** Bit ouverte en deux au dernier arrêt de « Pièces » (t : s depuis que l'overshot a remis le tube). */
export const ouvertePieces = (t) => t > T_BIT - 1.3 && t < T_BIT + LIRE;
/** Caméra qui tourne vers la face (w : 0 à 1). Le premier geste l'arrête où elle est : la vue est à l'utilisateur. */
export function creerPivot() {
  let k = 0;
  return {
    /** t : comme ouvertePieces, ou null hors du dernier arrêt ; prise : l'utilisateur tient la vue. */
    maj(t, dt, prise) { if (t == null || t < T_BIT) k = 0; else if (!prise && t > T_BIT + LIRE) k = Math.min(1, k + dt / TOURNE); return lisse(k); },
    get w() { return lisse(k); },
  };
}
const _d0 = new THREE.Vector3(), _d1 = new THREE.Vector3();
/** Caméra c et visée v (monde) menées de w vers un point de vue droit devant la face : centre f, axe a (unitaire), distance d.
 *  Elle tourne autour de la bit sans passer dedans (direction et distance mêlées à part). */
export function versFace(c, v, w, f, a, d) {
  _d0.copy(c).sub(v); const l = _d0.length(); _d0.divideScalar(l || 1); _d1.copy(a);
  v.lerp(f, w);
  c.copy(_d0.lerp(_d1, w).normalize()).multiplyScalar(Math.exp(Math.log(l) * (1 - w) + Math.log(d) * w)).add(v);
}

// ---------------------------------------------------------------- de face : l'eau sort par les waterways
/** Petits chevrons bleus dans les passages d'eau, du bord de la carotte vers la paroi (aide visuelle) ; un seul dessin. */
export function creerSorties({ R, basse }) {
  const uT = { value: 0, reel: true }, uOp = { value: 0 }, uTourne = { value: 0 }, r0 = R.carotte * 1.02, r1 = R.trou * 0.985;
  const demi = PASSAGES.demi * (r0 + r1) / 2; // demi-largeur d'un passage (u)
  const m = new THREE.ShaderMaterial({
    uniforms: { uT, uOp, uTourne },
    vertexShader: 'varying vec2 vP; void main() { vP = position.yz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uT; uniform float uOp; uniform float uTourne; varying vec2 vP;
const float PAS = ${(2 * Math.PI / PASSAGES.n).toFixed(6)}, A = ${r0.toFixed(5)}, L = ${(r1 - r0).toFixed(5)}, W = ${(demi * 0.72).toFixed(5)};
void main() {
  float r = length(vP), a = atan(vP.y, vP.x) - uTourne, d = a - floor(a / PAS + 0.5) * PAS;
  vec2 q = vec2(r * cos(d) - A, abs(r * sin(d))); // le long du passage, et de son milieu vers ses bords
  if (q.y > W * 1.25) discard;
  float u = (q.x + q.y * 0.85) / L * 2.0 - uT, f = abs(fract(u) - 0.5) * L * 0.5, px = fwidth(q.x) + fwidth(q.y); // distance au chevron
  float bord = max(f - W * 0.2, q.y - W), trait = 1.0 - smoothstep(-0.4 * px, 0.6 * px, bord), ombre = 1.0 - smoothstep(-0.4 * px, 0.6 * px, bord - W * 0.24);
  float a1 = ombre * uOp * smoothstep(0.0, 0.16, q.x / L) * (1.0 - smoothstep(0.86, 1.0, q.x / L));
  if (a1 < 0.01) discard;
  gl_FragColor = vec4(mix(vec3(0.004, 0.02, 0.06), vec3(0.24, 0.62, 1.0), trait), a1 * mix(0.75, 1.0, trait));
  #include <colorspace_fragment>
}`,
    transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
  });
  const o = new THREE.Mesh(new THREE.RingGeometry(r0, r1, basse ? 48 : 96, 1).rotateY(Math.PI / 2), m);
  o.position.x = 0.005; o.renderOrder = 7; o.visible = false; o.raycast = () => {};
  return {
    objet: o,
    /** a : opacité ; coule : 0 à 1 (l'eau sort ; 0 : pompe arrêtée, les chevrons ne bougent pas) ; tourne : angle
     *  de la bit à l'écran (rad ; celui de `cale`, pour que les chevrons restent dans les passages quand on tourne autour du trou). */
    maj({ a, coule, dt, tourne, x }) {
      uOp.value = a; o.visible = a > 0.01 && x > -0.02;
      if (!o.visible) return;
      uT.value = (uT.value + dt * 0.9 * coule) % 64;
      uTourne.value = tourne;
    },
    liberer() { o.geometry.dispose(); m.dispose(); },
  };
}
