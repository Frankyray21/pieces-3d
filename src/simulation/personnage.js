// Personnages (aide-foreur, foreur) : l'avatar détaillé des simulateurs (src/simulateur-du/decor/travailleurs.js, le
// même que la visite du plancher DD et le jeu du chantier Cubex : visage MetaHuman, couvre-tout haute visibilité,
// casque à lampe, lunettes, gants, bottes ; T2 = l'aide, barbe et casque orange, un peu plus large). Jamais de
// silhouette simplifiée : rien n'est montré avant que le modèle soit chargé (les articulations sont calculées quand
// même, sur les mesures du modèle).
// À chaque image, les os sont posés par calcul : bassin au-dessus des pieds, tronc penché et tourné vers les mains (le
// mouvement réparti sur les cinq vertèbres, surtout dans le bas du dos), clavicules qui montent et avancent quand la
// main monte ou va loin devant, bras et jambes à deux segments par cinématique inverse (mains et chevilles visent des
// cibles, coudes et genoux pliés du bon côté), main tournée sur ce qu'elle tient (paume vers l'axe du tube, doigts
// refermés, avant-bras qui tourne en partie avec elle), tête qui regarde un point, pas de marche réglés sur la distance
// parcourue. Repère du modèle : face à +z, gauche +x, haut +y, en mètres sans l'échelle du modèle.
import * as THREE from 'three';
import { creerAtelier } from '../simulateur-du/decor/travailleurs.js';
import { faisceauLampe } from './faisceaux.js';

const URL_MODELE = '../simulateur-du/modeles/T1_Travailleur.glb';
const TAILLE = 0.966, CARRURE_T2 = 1.04; // comme travailleurs.js : 1,72 m ; l'aide un peu plus large
// le fichier est lu et décodé une seule fois pour les deux personnages (et pour la machine suivante) : chacun reçoit une
// copie du modèle à son propre squelette, qui partage géométries, matières et textures (travailleurs.js, partage)
let atelier = null;

// Articulations du modèle au repos (repère du modèle, m), relevées sur T1_Travailleur.glb ; remplacées au chargement
// par celles du fichier. Côté droit : symétrique du gauche.
const REPOS = {
  pelvis: [0, 0.9225, 0.0242], spine_01: [0, 0.9627, 0.0247], spine_02: [0, 1.0294, 0.0401], spine_03: [0, 1.1006, 0.0472],
  spine_04: [0, 1.1896, 0.0412], spine_05: [0, 1.3231, 0.012], neck_01: [0, 1.4897, -0.013], neck_02: [0, 1.533, -0.0035],
  head: [0, 1.5784, 0.0056], clavicle_l: [0.0137, 1.4283, -0.0196], upperarm_l: [0.1843, 1.4044, -0.0234],
  lowerarm_l: [0.3521, 1.1846, -0.016], hand_l: [0.4848, 1.0256, 0.1466], middle_01_l: [0.5292, 0.9787, 0.2023],
  thigh_l: [0.0986, 0.9189, 0.0261], calf_l: [0.1187, 0.4883, 0.0172], foot_l: [0.1367, 0.0813, 0.0015],
};
const SEMELLE = -0.026; // dessous des bottes (repère du modèle)
const YEUX = [0, 1.6575, 0.096]; // entre les yeux (repère du modèle)
/** Hauteur de la cheville (os du pied) au-dessus du sol (m). */
export const CHEVILLE = (REPOS.foot_l[1] - SEMELLE) * TAILLE;
const ECART_PIEDS = REPOS.foot_l[0] * TAILLE * 0.9; // demi-écart des pieds debout (m)
const LONG_PAS = 1.3; // un cycle de marche (deux pas), m
// avec le pied posé fixe (allure, rho donné) : pas un peu plus courts et plus nombreux (125 pas/min à 1,2 m/s, en
// portant un tube) ; le bassin descend moins quand les pieds sont écartés (valeur non validée)
const LONG_PAS_FIXE = 1.15;
const VERTEBRES = ['spine_01', 'spine_02', 'spine_03', 'spine_04', 'spine_05'];
// part de la torsion et de la flexion du tronc portée jusqu'à chaque vertèbre (cumulée) : le dos plie surtout en bas
const PART_TOURNE = [0.15, 0.35, 0.6, 0.8, 1], PART_PENCHE = [0.45, 0.7, 0.85, 0.95, 1];
const DOIGTS = ['index', 'middle', 'ring', 'pinky'];
const PLI = [0.95, 1.15, 0.65]; // doigts refermés sur un tube (rad) : jointures 01, 02, 03
const PLI_POUCE = [0.2, 0.4, 0.5];
const PHI = 0.65; // angle entre la main et la ligne poignet → axe tenu (le gant entoure le tube)
// Haut du col du couvre-tout autour du cou (repère du modèle) : [angle autour du cou (degrés, 0 = devant), hauteur]
const COL = [[0, 1.484], [30, 1.504], [60, 1.538], [90, 1.56], [120, 1.568], [150, 1.57], [180, 1.566]];
// Hauteur du dessus de l'épaule (couvre-tout, à 0,15 m du milieu du corps) au-dessus de l'articulation de l'épaule (m)
const DESSUS_EPAULE = 0.086 * TAILLE;

const _d = new THREE.Vector3(), _n = new THREE.Vector3(), _t = new THREE.Vector3(), _v = new THREE.Vector3(), _w = new THREE.Vector3();
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _e = new THREE.Vector3(), _h = new THREE.Vector3();
const _ra = new THREE.Vector3(), _rh = new THREE.Vector3(), _rc = new THREE.Vector3(), _rm = new THREE.Matrix4();
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _q4 = new THREE.Quaternion(), _m = new THREE.Matrix4();
const HAUT = new THREE.Vector3(0, 1, 0), AXE_X = new THREE.Vector3(1, 0, 0), AXE_Z = new THREE.Vector3(0, 0, 1);
const UN = [1, 1];
const borne = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

/** Cinématique inverse à deux segments : racine a, cible c, longueurs l1 et l2, pli du côté de pole. Écrit
 *  l'articulation du milieu (coude, genou) dans m et le bout (la cible, ou le point atteignable le plus proche) dans b.
 *  Laisse dans _d la direction racine → cible et dans _n le côté du pli (unitaires). */
function ik2(a, c, l1, l2, pole, m, b) {
  _d.subVectors(c, a);
  let L = _d.length();
  if (L < 1e-6) { _d.set(0, -1, 0); L = 1e-6; } else _d.divideScalar(L);
  L = Math.min(Math.max(L, Math.abs(l1 - l2) + 1e-3), l1 + l2 - 1e-4);
  b.copy(a).addScaledVector(_d, L);
  const cosA = (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L);
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  _n.copy(pole).addScaledVector(_d, -pole.dot(_d));
  if (_n.lengthSq() < 1e-8) _n.set(0, 0, 1).addScaledVector(_d, -_d.z);
  _n.normalize();
  m.copy(a).addScaledVector(_d, l1 * cosA).addScaledVector(_n, l1 * sinA);
}

/** Orientation du repère (a, h, a × h) : a direction de l'os, h vecteur de référence (rendu perpendiculaire à a). */
function repere(a, h, out) {
  _ra.copy(a).normalize();
  _rh.copy(h).addScaledVector(_ra, -h.dot(_ra)).normalize();
  _rc.crossVectors(_ra, _rh);
  return out.setFromRotationMatrix(_rm.makeBasis(_ra, _rh, _rc));
}

/** Peau du visage MetaHuman (elle descend sur le cou et les épaules) : les sommets sous le haut du col du
 *  couvre-tout sont rentrés vers le cou et vers le bas, pour qu'ils restent sous le tissu quand le bras bouge. */
function rentrerSousCol(geo) {
  const P = geo.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    if (y > 1.58) continue;
    const zc = z + 0.01, r = Math.hypot(x, zc);
    const a = Math.abs(Math.atan2(x, zc)) * 180 / Math.PI;
    let k = 0;
    while (k < COL.length - 2 && a > COL[k + 1][0]) k++;
    const [a0, y0] = COL[k], [a1, y1] = COL[k + 1];
    const col = y0 + (y1 - y0) * borne((a - a0) / (a1 - a0));
    const w = borne((col - 0.01 - y) / 0.02);
    if (w <= 0 || r < 1e-4) continue;
    P.setXYZ(i, x - (x / r) * 0.025 * w, y - 0.02 * w, z - (zc / r) * 0.025 * w);
  }
  P.needsUpdate = true;
}

/** Pas de marche : pieds (chevilles) pour un centre au sol p, un cap (rad : 0 = vers +z, π/2 = vers +x), une
 *  distance parcourue d (m) et une vitesse v (m/s) ; sol(x, z) donne la hauteur du sol sous chaque pied ; dir
 *  (facultatif, vecteur unitaire horizontal) : sens du déplacement, pour les pas de côté (plus courts, sans croiser
 *  les pieds) ou en arrière. rho (facultatif, 0 → 1) : part de d qui fait vraiment avancer le centre (1 : il marche ;
 *  0 : il tourne sur place, d compte alors les petits pas). Donné, le pied posé reste fixe au sol pendant tout son
 *  appui (pas de pied qui glisse) et le pied levé passe devant ; sans rho, ancien pas (pied qui oscille autour du
 *  centre). Écrit aussi le balancement (bob, m) du bassin, la phase et l'ampleur du pas (balancement des bras libres). */
export function allure(p, cap, d, v, sol, out, dir = null, rho = null) {
  const fx = Math.sin(cap), fz = Math.cos(cap);
  const a = Math.min(1, Math.abs(v) / 1.0);
  const fixe = rho !== null, LP = fixe ? LONG_PAS_FIXE : LONG_PAS;
  const phase = (d / LP) * 2 * Math.PI;
  let mx = fx, mz = fz; // sens des pas
  if (dir) {
    const df = dir.x * fx + dir.z * fz, dg = dir.x * fz - dir.z * fx; // composantes devant et à gauche
    mx = df * fx + 0.5 * dg * fz; mz = df * fz - 0.5 * dg * fx;
  }
  const lm = Math.hypot(mx, mz) || 1, ux = mx / lm, uz = mz / lm;
  // Pied posé fixe (rho donné) : pendant l'appui (une moitié du cycle), le pied recule par rapport au centre
  // exactement de ce que le centre avance le long du sens des pas, de +A à −A (A : un quart du cycle, en proportion de
  // rho) ; pendant le pas, il revient de −A à +A, vite au milieu, en douceur au départ et à l'arrivée (vitesse au sol
  // presque nulle quand il quitte le sol et quand il s'y pose). Le pied le plus rapide va ainsi à 2,75 fois la vitesse
  // de marche environ (2,45 fois avec l'ancien pas, mais le pied posé y glissait jusqu'à la vitesse de marche).
  const proj = dir ? Math.max(0, dir.x * ux + dir.z * uz) : 1;
  // (pas de côté : moitié moins longs, comme l'ancien pas, pour ne pas croiser les pieds ; le pied y glisse un peu.
  // Sous 0,5 m/s, pas raccourcis en proportion : les pieds se rejoignent quand il s'arrête ; le pied posé glisse alors
  // de 0,5 cm par image au plus. Pied levé plus haut sous 1 m/s qu'avec l'ancien pas : il ne traîne pas.)
  const kv = fixe ? Math.min(1, Math.abs(v) / 0.5) : a;
  const A = fixe ? (LP / 4) * borne(rho) * proj * lm * kv : 0.3 * a;
  const lev = fixe ? 0.075 * Math.min(1, Math.abs(v) / 0.6) : 0.075 * a; // hauteur du pied levé (m)
  const av = fixe ? 1 : lm; // (ancien pas : déplacement le long de m, non unitaire)
  for (let i = 0; i < 2; i++) {
    const s = phase + i * Math.PI;
    const sm = (((s + Math.PI / 2) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI); // 0 → π : pied levé
    let avant;
    if (!fixe) avant = 0.3 * a * Math.sin(s);
    else if (sm < Math.PI) { const q = sm / Math.PI; avant = A * (2 * (4.5 * q * q - 3 * q * q * q - 0.5 * q) - 1); } // pas
    else avant = A * (1 - 2 * (sm - Math.PI) / Math.PI); // appui : pied fixe au sol
    const cote = i === 0 ? ECART_PIEDS : -ECART_PIEDS; // gauche : +cote
    const x = p.x + ux * av * avant + fz * cote, z = p.z + uz * av * avant - fx * cote;
    // Pied levé (cos s > 0) : sa hauteur passe de celle du sol où il a quitté terre à celle du sol où il se posera,
    // au lieu de suivre le sol sous lui. Une marche (plateforme) se descend ou se monte ainsi pendant tout le pas,
    // et le bassin (posé sur le pied le plus bas) ne tombe plus de 15 cm d'une image à l'autre.
    let h = sol(x, z);
    if (sm < Math.PI && a > 0.01) {
      const q = sm / Math.PI, r = fixe ? borne(rho) * proj : 1;
      const arriere = r * q * LP / 2 + (avant + A) * av; // du point de départ du pied au pied
      const devant = r * (1 - q) * LP / 2 + (A - avant) * av; // du pied au point où il se posera
      const h0 = sol(x - ux * arriere, z - uz * arriere), h1 = sol(x + ux * devant, z + uz * devant);
      const k = q * q * (3 - 2 * q);
      h += (h0 + (h1 - h0) * k - h) * Math.min(1, a * 2);
    }
    out.pieds[i].set(x, h + CHEVILLE + lev * Math.max(0, Math.cos(s)), z);
  }
  // centre du bassin : sur p (il avance à vitesse régulière), pas au milieu des pieds (avec le pied posé fixe, le milieu
  // des pieds avance par à-coups : le bassin, les mains et la tête allaient de 0,25 à 1,4 fois la vitesse de marche)
  if (out.centre) out.centre.set(p.x, 0, p.z);
  out.bob = -0.025 * a * Math.sin(phase) ** 2;
  out.phase = phase;
  out.ampleur = fixe ? a * LP / LONG_PAS : a; // (pas plus courts : bras balancés d'autant moins, à la même vitesse)
  return out;
}

/**
 * Personnage détaillé. t2 : l'aide (barbe, casque orange) ; lampe : faisceau de la lampe de casque ; mobile : appareil
 * modeste (dents cachées) ; compiler(o) : promesse qui compile d'avance les matériaux du modèle (scene.js preparer),
 * pour qu'il apparaisse sans arrêter l'image. Renvoie { objet, poser(e), articulations (repère du parent), mesures,
 * pret (promesse) }.
 */
export function creerPersonnage({ nom = 'personnage', t2 = false, lampe = false, mobile = false, compiler = null } = {}) {
  const objet = new THREE.Group();
  objet.name = nom;
  // Lampe de casque : sa lumière est réservée dès le départ (éteinte), puis remplacée par celle du modèle quand il
  // arrive. Le nombre de lumières de la scène ne change donc pas ; sinon tous les matériaux de la scène se
  // recompilent à l'arrivée des personnages (arrêt de l'image de plusieurs secondes, surtout sous Windows).
  const reserve = lampe ? new THREE.SpotLight(0xfff0d2, 0) : null;
  if (reserve) { reserve.name = `${nom} (lampe réservée)`; objet.add(reserve); }
  const S = new THREE.Vector3(TAILLE * (t2 ? CARRURE_T2 : 1), TAILLE, TAILLE * (t2 ? CARRURE_T2 : 1)); // échelle du modèle
  const SI = new THREE.Vector3(1 / S.x, 1 / S.y, 1 / S.z);
  const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
  const C = ['_l', '_r'];

  // ---- repos : articulations (R), orientations des os (RQ, une fois le modèle chargé), repères des membres (F0)
  const R = {};
  for (const [n, v] of Object.entries(REPOS)) {
    R[n] = new THREE.Vector3(...v);
    if (n.endsWith('_l')) R[n.slice(0, -1) + 'r'] = new THREE.Vector3(-v[0], v[1], v[2]);
  }
  const yeux = new THREE.Vector3(...YEUX);
  const L = { bras: [0, 0], avantBras: [0, 0], cuisse: [0, 0], jambe: [0, 0] };
  const F0 = {}; // inverse du repère (os, charnière) au repos de chaque segment de membre
  function preparer() {
    for (let i = 0; i < 2; i++) {
      const c = C[i];
      const Sh = R['upperarm' + c], El = R['lowerarm' + c], Wr = R['hand' + c];
      L.bras[i] = Sh.distanceTo(El); L.avantBras[i] = El.distanceTo(Wr);
      // charnière du coude au repos (le bras est exporté plié) : normale au plan épaule, coude, poignet
      _a.subVectors(Wr, Sh).normalize();
      _b.subVectors(El, Sh); _b.addScaledVector(_a, -_b.dot(_a)).normalize();
      _h.crossVectors(_b, _a).normalize();
      F0['upperarm' + c] = repere(_e.subVectors(El, Sh), _h, Q()).invert();
      F0['lowerarm' + c] = repere(_e.subVectors(Wr, El), _h, Q()).invert();
      // jambe presque droite au repos : genou vers l'avant
      const Th = R['thigh' + c], Kn = R['calf' + c], An = R['foot' + c];
      L.cuisse[i] = Th.distanceTo(Kn); L.jambe[i] = Kn.distanceTo(An);
      _a.subVectors(An, Th).normalize();
      _b.set(0, 0, 1).addScaledVector(_a, -_a.z).normalize();
      _h.crossVectors(_b, _a).normalize();
      F0['thigh' + c] = repere(_e.subVectors(Kn, Th), _h, Q()).invert();
      F0['calf' + c] = repere(_e.subVectors(An, Kn), _h, Q()).invert();
    }
  }
  preparer();

  // ---- pose : rotation de chaque os posé (D, repère du modèle : orientation = D × orientation au repos), positions (P)
  const POSES = [...VERTEBRES, 'neck_01', 'neck_02', 'head',
    ...['clavicle', 'upperarm', 'lowerarm', 'hand', 'thigh', 'calf'].flatMap((b) => [b + '_l', b + '_r'])];
  const D = {};
  for (const n of POSES) D[n] = Q();
  const P = {};
  for (const n of Object.keys(R)) P[n] = V();
  const torsion = [0, 0], serre = [0, 0]; // rotation de l'avant-bras portée par ses os de torsion ; doigts refermés (0 → 1)
  const origine = V(), qCap = Q(), qCapI = Q();
  const versModele = (v, out) => out.copy(v).sub(origine).applyQuaternion(qCapI).multiply(SI);
  const versParent = (v, out) => out.copy(v).multiply(S).applyQuaternion(qCap).add(origine);

  // articulations (repère du parent)
  const J = {
    bassin: V(), cou: V(), tete: V(),
    hanche: [V(), V()], genou: [V(), V()], cheville: [V(), V()],
    epaule: [V(), V()], coude: [V(), V()], poignet: [V(), V()], doigts: [V(), V()],
    vise: [V(), V()], // point visé par chaque poignet (main posée en partie : entre le bras au repos et la cible)
  };
  objet.userData.articulations = J;
  const f = V(), g = V(), uT = V(), avT = V(), gT = V(), fH = V(), gH = V(), milieu = V(), pole = V(), ep0 = V(), cible = V();
  const gp = V(), ga = V(), fa = V(), a1 = V(), a2 = V(), p1 = V(), w2 = V(), qg = Q();
  let derniere = null;
  // état gardé d'une image à l'autre (lecture continue) : côté de la prise de chaque main, regard lissé
  const cote = [0, 0];
  const vue = { t: null, a0: 0, h0: 0, a: 0, h: 0, k: 1, max: Infinity, brut: null };
  objet.userData.cote = cote; // (sondes d'essai : côté de la prise de chaque main)
  const monte = { t: null, dt: -1, y: null, base: null }; // hauteur du bassin à l'image précédente
  const qMain = [Q(), Q()], kpPrec = [0, 0], lache = [false, false]; // orientation et part de la prise de chaque main

  // ---- modèle détaillé
  let av = null; // { modele, os, RQ, parents, doigts, torsions }
  if (!atelier) atelier = creerAtelier(URL_MODELE, { partage: true });
  const pret = atelier.travailleur(`${nom} (modèle)`, { t2, lampe, mobile }).then(async (o) => {
    const { modele, os, repos } = o.userData;
    for (const [b, q] of repos) b.quaternion.copy(q); // pose d'exportation
    modele.position.set(0, 0, 0); modele.quaternion.identity(); modele.scale.copy(S);
    o.position.set(0, 0, 0); o.rotation.set(0, 0, 0);
    o.updateMatrixWorld(true);
    // orientations et positions au repos dans le repère du modèle
    const Mi = new THREE.Matrix4().copy(modele.matrixWorld).invert();
    const RQ = {}, pos = {}, sc = V();
    for (const [n, b] of Object.entries(os)) {
      RQ[n] = Q(); pos[n] = V();
      _m.multiplyMatrices(Mi, b.matrixWorld).decompose(pos[n], RQ[n], sc);
    }
    for (const n of Object.keys(R)) if (pos[n]) R[n].copy(pos[n]);
    preparer();
    const parents = {};
    for (const n of [...POSES, 'foot_l', 'foot_r']) parents[n] = os[n].parent.name;
    // doigts : axe des jointures (repère de chaque os parent), sens qui referme la main
    const doigts = [], torsions = [];
    for (let i = 0; i < 2; i++) {
      const c = C[i];
      const ah = _a.subVectors(pos['middle_01' + c], pos['hand' + c]).normalize();
      const k = _b.subVectors(pos['index_01' + c], pos['pinky_01' + c]); k.addScaledVector(ah, -k.dot(ah)).normalize();
      const pli = _c.subVectors(pos['middle_03' + c], pos['middle_01' + c]); pli.addScaledVector(ah, -pli.dot(ah));
      const paume = _e.crossVectors(ah, k).normalize();
      if (paume.dot(pli) < 0) paume.negate(); // la paume est du côté où les doigts se plient
      F0['hand' + c] = repere(ah, paume, Q()).invert();
      const sens = _t.crossVectors(k, ah).dot(paume) > 0 ? 1 : -1;
      for (const nd of DOIGTS) {
        for (let j = 0; j < 3; j++) {
          const n = `${nd}_0${j + 1}${c}`, b = os[n];
          if (!b) continue;
          const axe = k.clone().applyQuaternion(RQ[b.parent.name].clone().invert());
          doigts.push({ b, repos: repos.get(b).clone(), axe, angle: sens * PLI[j], i });
        }
      }
      const dp = V().subVectors(pos['thumb_03' + c], pos['thumb_01' + c]).normalize();
      const kp = V().crossVectors(dp, paume).normalize();
      for (let j = 0; j < 3; j++) {
        const b = os[`thumb_0${j + 1}${c}`];
        if (!b) continue;
        doigts.push({ b, repos: repos.get(b).clone(), axe: kp.clone().applyQuaternion(RQ[b.parent.name].clone().invert()), angle: PLI_POUCE[j], i });
      }
      // os de torsion de l'avant-bras : part de la rotation de la main selon leur place le long de l'avant-bras
      const af = V().subVectors(pos['hand' + c], pos['lowerarm' + c]);
      const lf = af.length(); af.normalize();
      const axeL = af.clone().applyQuaternion(RQ['lowerarm' + c].clone().invert());
      for (const n of [`lowerarm_twist_01${c}`, `lowerarm_twist_02${c}`]) {
        const b = os[n];
        if (!b) continue;
        const part = borne(_t.subVectors(pos[n], pos['lowerarm' + c]).dot(af) / lf);
        torsions.push({ b, repos: repos.get(b).clone(), axe: axeL, part, i });
      }
    }
    // os correcteurs de l'épaule (dessus de l'épaule, aisselle) : à mi-chemin entre la clavicule et le bras, comme
    // le ferait le rig d'Unreal ; sans eux, le couvre-tout suit trop le bras et la peau du cou ressort au-dessus
    const correcteurs = C.filter((c) => os['upperarm_correctiveRoot' + c]).map((c) => ({ b: os['upperarm_correctiveRoot' + c], c }));
    modele.traverse((m) => {
      if (!m.isSkinnedMesh) return;
      const nm = m.material?.name || '';
      // couvre-tout vu des deux côtés : un pli très tiré sous le bras ne laisse pas de trou
      if (/Couvre/.test(nm)) m.material.side = THREE.DoubleSide;
      // peau du cou et des épaules cachée sous le col : rentrée de 2 à 3 cm, pour qu'elle reste sous le tissu (sur une
      // copie propre au personnage : la géométrie du modèle chargé, partagée et réutilisée ensuite, reste intacte)
      if (/Face_Skin/.test(nm)) { m.geometry = m.geometry.clone(); rentrerSousCol(m.geometry); }
    });
    av = { modele, os, RQ, parents, doigts, torsions, correcteurs };
    // faisceau de la lampe de casque dans l'air humide de la galerie (faisceaux.js), compilé avec le modèle
    if (lampe && o.userData.lampe) faisceauLampe(o.userData.lampe);
    if (compiler) {
      // compilé avec la lampe du modèle à la place de la réserve (mêmes lumières qu'une fois ajouté)
      if (reserve) reserve.visible = false;
      const compile = compiler(o);
      if (reserve) reserve.visible = true;
      await compile;
    }
    objet.add(o);
    if (reserve) objet.remove(reserve);
    if (derniere) poser(derniere);
    return objet;
  }).catch((err) => { console.warn(`Personnage ${nom} : modèle non chargé`, err); });

  /** Écrit la pose calculée dans les os du modèle. */
  const QP = {};
  function ecrire() {
    const { modele, os, RQ, parents } = av;
    modele.position.copy(origine); modele.quaternion.copy(qCap); modele.scale.copy(S);
    QP.pelvis = RQ.pelvis; // bassin : orientation du repos (le modèle est tourné du cap)
    for (const n of POSES) {
      const q = QP[n] || (QP[n] = Q());
      q.copy(D[n]).multiply(RQ[n]);
      os[n].quaternion.copy(QP[parents[n]]).invert().multiply(q);
    }
    for (const c of C) os['foot' + c].quaternion.copy(QP[parents['foot' + c]]).invert().multiply(RQ['foot' + c]); // pieds à plat
    for (const t of av.torsions) t.b.quaternion.copy(_q.setFromAxisAngle(t.axe, torsion[t.i] * t.part)).multiply(t.repos);
    for (const { b, c } of av.correcteurs) { // orientation : D à mi-chemin entre clavicule et bras, × repos (parent : le bras)
      _q.slerpQuaternions(D['clavicle' + c], D['upperarm' + c], 0.5).multiply(RQ[b.name]);
      b.quaternion.copy(QP['upperarm' + c]).invert().multiply(_q);
    }
    for (const d of av.doigts) d.b.quaternion.copy(_q.setFromAxisAngle(d.axe, d.angle * serre[d.i])).multiply(d.repos);
  }

  /**
   * Pose : e = { pieds: [gauche, droit] (chevilles), cap (rad, direction du bassin et des pieds), bob (m),
   *   mains: [gauche|null, droite|null] (poignets visés), poids: [g, d] (0 → 1, facultatif : part de la cible dans la
   *   pose de chaque main, le reste étant le bras au repos ; pour prendre ou lâcher sans saut), prises: [g, d]
   *   (facultatif, { point, axe } : point de l'axe de ce que la main tient et direction de cet axe ; la main s'y
   *   referme), serre: [g, d] (facultatif, 0 → 1 : main fermée ; 1 par défaut), regard: Vector3|null, balance: { phase, ampleur }|null, souffle: temps (s) pour la respiration,
   *   penche: rad (facultatif : le tronc penché de cet angle au lieu de se pencher de lui-même vers les mains),
   *   penchePlus: rad (facultatif : ajouté au penché du tronc, pour se baisser sous une charge), plie: m (facultatif :
   *   bassin descendu d'autant, genoux pliés),
   *   centre: Vector3 (facultatif : bassin au-dessus de ce point au lieu du milieu des chevilles ; allure l'écrit),
   *   assis: Vector3 (facultatif : bassin posé à ce point, sur une chaise ; les jambes vont de là aux pieds) }.
   */
  function poser(e) {
    derniere = objet.userData.pose = e; // (la dernière pose demandée : sondes d'essai)
    // lecture continue (temps qui avance de moins de 0,25 s, ou même instant) : la pose précédente sert de référence
    const dtv = e.souffle === undefined || vue.t === null ? -1 : e.souffle - vue.t;
    const suite = dtv >= 0 && dtv < 0.25;
    f.set(Math.sin(e.cap), 0, Math.cos(e.cap));
    g.set(f.z, 0, -f.x); // gauche
    const [pg, pd] = e.pieds;
    // bassin au-dessus du milieu des chevilles (un peu devant, comme au repos), genoux presque tendus, sans étirer une
    // jambe au-delà de sa longueur
    const B = J.bassin;
    if (e.centre) B.set(e.centre.x, 0, e.centre.z); else B.set((pg.x + pd.x) / 2, 0, (pg.z + pd.z) / 2);
    B.addScaledVector(f, (R.pelvis.z - R.foot_l.z) * S.z);
    const jambe = Math.min(L.cuisse[0] + L.jambe[0], L.cuisse[1] + L.jambe[1]) * S.y;
    const dy = (R.pelvis.y - R.thigh_l.y) * S.y, hanche = R.thigh_l.x * S.x;
    let y = Math.min(pg.y, pd.y) + jambe * 0.992 + dy;
    for (let i = 0; i < 2; i++) {
      const p = e.pieds[i], s = i === 0 ? 1 : -1;
      const hx = B.x + g.x * s * hanche - p.x, hz = B.z + g.z * s * hanche - p.z;
      y = Math.min(y, p.y + Math.sqrt(Math.max(0, (jambe * 0.997) ** 2 - hx * hx - hz * hz)) + dy);
    }
    // en lecture continue, le bassin ne monte pas plus vite que 0,6 m/s (marche de la plateforme montée : il ne
    // remonte pas de 4 cm d'une image à l'autre ; valeur non validée)
    if (e.souffle !== undefined) {
      if (e.souffle !== monte.t) { monte.dt = monte.t === null ? -1 : e.souffle - monte.t; monte.t = e.souffle; monte.base = monte.y; }
      if (monte.dt > 0 && monte.dt < 0.25 && monte.base !== null) y = Math.min(y, monte.base + 0.6 * monte.dt);
    }
    monte.y = y;
    B.y = y + (e.bob || 0) - (e.plie || 0); // (plie : il fléchit les genoux, pieds à plat)
    if (e.assis) { B.copy(e.assis); B.y += e.bob || 0; monte.y = B.y; } // assis : bassin posé sur l'assise
    // le modèle est tourné du cap, son bassin sur B
    qCap.setFromAxisAngle(HAUT, e.cap);
    qCapI.copy(qCap).invert();
    origine.copy(B).sub(_t.copy(R.pelvis).multiply(S).applyQuaternion(qCap));

    // tronc : tourné et penché vers les mains quand elles visent quelque chose
    const poids = e.poids || UN;
    let tourne = 0, penche = 0.04, somme = 0;
    milieu.set(0, 0, 0);
    for (let i = 0; i < 2; i++) if (e.mains[i] && poids[i] > 0) { milieu.addScaledVector(e.mains[i], poids[i]); somme += poids[i]; }
    if (somme > 1e-3) {
      milieu.divideScalar(somme);
      const force = Math.min(1, somme); // une main qui arrive ou qui lâche tourne et penche le tronc en proportion
      _t.subVectors(milieu, B).setY(0);
      const dh = _t.length();
      if (dh > 0.05) {
        const a = Math.atan2(_t.x, _t.z) - e.cap;
        tourne = Math.max(-0.75, Math.min(0.75, Math.atan2(Math.sin(a), Math.cos(a)))) * 0.6 * force;
      }
      penche += Math.max(0, Math.min(0.55, (dh - 0.32) * 0.9 + Math.max(0, B.y + 0.43 - milieu.y) * 0.7)) * force;
    }
    if (e.penche !== undefined && e.penche !== null) penche = e.penche;
    if (e.penchePlus) penche += e.penchePlus;
    const sf = e.souffle ? 0.012 * Math.sin(e.souffle * 1.6) : 0; // respiration
    for (let k = 0; k < VERTEBRES.length; k++) {
      D[VERTEBRES[k]].setFromAxisAngle(HAUT, tourne * PART_TOURNE[k]).multiply(_q.setFromAxisAngle(AXE_X, (penche + sf) * PART_PENCHE[k]));
    }
    P.spine_01.copy(R.spine_01);
    for (let k = 1; k < VERTEBRES.length; k++) {
      const n = VERTEBRES[k], m = VERTEBRES[k - 1];
      P[n].subVectors(R[n], R[m]).applyQuaternion(D[m]).add(P[m]);
    }
    const D5 = D.spine_05;
    P.neck_01.subVectors(R.neck_01, R.spine_05).applyQuaternion(D5).add(P.spine_05);
    uT.set(0, 1, 0).applyQuaternion(D5); avT.set(0, 0, 1).applyQuaternion(D5); gT.set(1, 0, 0).applyQuaternion(D5);
    fH.set(Math.sin(tourne), 0, Math.cos(tourne)); gH.set(fH.z, 0, -fH.x);

    // bras : clavicule, puis épaule → poignet par cinématique inverse, coudes vers le bas, l'arrière et l'extérieur
    for (let i = 0; i < 2; i++) {
      const c = C[i], s = i === 0 ? 1 : -1, cl = 'clavicle' + c;
      P[cl].subVectors(R[cl], R.spine_05).applyQuaternion(D5).add(P.spine_05);
      ep0.subVectors(R['upperarm' + c], R[cl]).applyQuaternion(D5).add(P[cl]);
      const Lb = L.bras[i] + L.avantBras[i];
      const k = e.mains[i] ? borne(poids[i]) : 0;
      if (k < 1) { // bras le long du corps, balancés en marchant (ou en chemin vers la cible)
        const b = e.balance ? -0.17 * e.balance.ampleur * Math.sin(e.balance.phase + i * Math.PI) : 0;
        cible.copy(ep0).addScaledVector(HAUT, -(Lb - 0.03)).addScaledVector(fH, 0.05 + b).addScaledVector(gH, s * 0.06);
        if (k > 0) cible.lerp(versModele(e.mains[i], _v), k);
      } else versModele(e.mains[i], cible);
      // clavicule : monte quand la main monte au-dessus de l'épaule, avance quand elle va loin devant
      _v.subVectors(cible, ep0);
      const monte = 0.34 * borne((_v.y / Lb + 0.2) / 1.2) ** 1.5;
      const avance = 0.2 * borne((_v.dot(avT) / Lb - 0.45) / 0.45);
      D[cl].copy(D5).multiply(_q.setFromAxisAngle(AXE_Z, s * monte)).multiply(_q2.setFromAxisAngle(HAUT, -s * avance));
      const Sh = P['upperarm' + c].subVectors(R['upperarm' + c], R[cl]).applyQuaternion(D[cl]).add(P[cl]);
      pole.copy(uT).multiplyScalar(-0.7).addScaledVector(avT, -0.3).addScaledVector(gT, s * 0.55);
      const El = P['lowerarm' + c], Wr = P['hand' + c];
      ik2(Sh, cible, L.bras[i], L.avantBras[i], pole, El, Wr);
      _h.crossVectors(_n, _d); // charnière du coude
      repere(_e.subVectors(El, Sh), _h, D['upperarm' + c]).multiply(F0['upperarm' + c]);
      repere(_e.subVectors(Wr, El), _h, D['lowerarm' + c]).multiply(F0['lowerarm' + c]);
      // main : dans le prolongement de l'avant-bras, ou refermée sur ce qu'elle tient
      const Dh = D['hand' + c].copy(D['lowerarm' + c]);
      const pr = e.prises?.[i], kp = pr && e.mains[i] && av ? k : 0, ks = kp * (e.serre ? e.serre[i] : 1);
      torsion[i] = 0;
      serre[i] = ks;
      if (kp <= 0) cote[i] = 0;
      if (kp > 0) {
        versModele(pr.point, gp);
        ga.copy(pr.axe).applyQuaternion(qCapI).multiply(SI).normalize();
        _v.subVectors(gp, Wr); _v.addScaledVector(ga, -_v.dot(ga));
        if (_v.lengthSq() > 1e-8) {
          _v.normalize();
          w2.crossVectors(ga, _v);
          fa.subVectors(Wr, El).normalize();
          // deux façons de refermer la main autour de l'axe : celle qui plie le moins le poignet
          const cs = Math.cos(PHI), sn = Math.sin(PHI);
          a1.copy(_v).multiplyScalar(cs).addScaledVector(w2, sn);
          a2.copy(_v).multiplyScalar(cs).addScaledVector(w2, -sn);
          // préférence : pouce vers le milieu du corps, vers le haut, vers l'avant ; et poignet peu plié ; on ne
          // change de côté que si l'autre est nettement meilleur (pas de main qui se retourne d'une image à l'autre)
          const pref = ga.dot(_t.copy(gT).multiplyScalar(-s)) + 0.7 * ga.dot(uT) + 0.4 * ga.dot(avT);
          const note1 = pref + 0.6 * a1.dot(fa), note2 = -pref + 0.6 * a2.dot(fa);
          let sg = note1 >= note2 ? 1 : -1;
          // (une main qui tient, qui lâche, ou qui approche ne tourne pas autour de ce qu'elle tient : elle garde son
          // côté ; elle n'en change qu'au début du geste, quand elle est encore loin)
          if (cote[i] && sg !== cote[i] && (kp > 0.2 || lache[i] || Math.abs(note1 - note2) < 0.35)) sg = cote[i];
          cote[i] = sg;
          p1.copy(_v).multiplyScalar(sn).addScaledVector(w2, -sg * cs);
          repere(sg > 0 ? a1 : a2, p1, qg).multiply(F0['hand' + c]);
          if (kp >= 1) Dh.copy(qg);
          else {
            // de la main dans le prolongement de l'avant-bras à la prise : rotation par le plus court chemin, ou par
            // l'autre sens s'il reste plus près de la pose précédente. Une rotation proche du demi-tour ne fait ainsi
            // pas passer la main d'un sens à l'autre d'une image à l'autre (doigts qui sautaient de 20 cm).
            _q3.copy(qg).multiply(_q4.copy(Dh).invert());
            if (_q3.w < 0) _q3.set(-_q3.x, -_q3.y, -_q3.z, -_q3.w);
            const th = 2 * Math.acos(Math.min(1, _q3.w)), sh = Math.sqrt(Math.max(1e-12, 1 - _q3.w * _q3.w));
            _w.set(_q3.x / sh, _q3.y / sh, _q3.z / sh);
            _q3.setFromAxisAngle(_w, kp * th).multiply(Dh);
            if (suite) {
              _q4.setFromAxisAngle(_w, kp * (th - 2 * Math.PI)).multiply(Dh);
              if (Math.abs(_q4.dot(qMain[i])) > Math.abs(_q3.dot(qMain[i]))) _q3.copy(_q4);
            }
            Dh.copy(_q3);
          }
          // rotation de la main autour de l'avant-bras : en partie portée par les os de torsion
          _q.copy(Dh).multiply(_q2.copy(D['lowerarm' + c]).invert());
          let tw = 2 * Math.atan2(_q.x * fa.x + _q.y * fa.y + _q.z * fa.z, _q.w);
          tw = Math.atan2(Math.sin(tw), Math.cos(tw));
          torsion[i] = borne(tw, -1.7, 1.7);
        }
      }
      qMain[i].copy(Dh);
      if (kp !== kpPrec[i]) { lache[i] = kp < kpPrec[i]; kpPrec[i] = kp; } // (la main lâche-t-elle ?)
      J.doigts[i].subVectors(R['middle_01' + c], R['hand' + c]).applyQuaternion(Dh).add(Wr);
      versParent(J.doigts[i], J.doigts[i]);
      versParent(Sh, J.epaule[i]); versParent(El, J.coude[i]); versParent(Wr, J.poignet[i]); versParent(cible, J.vise[i]);
    }

    // jambes : genoux vers l'avant, pieds à plat
    for (let i = 0; i < 2; i++) {
      const c = C[i], s = i === 0 ? 1 : -1;
      const Th = P['thigh' + c].copy(R['thigh' + c]), Kn = P['calf' + c], An = P['foot' + c];
      versModele(e.pieds[i], cible);
      pole.set(s * 0.12, 0, 1);
      ik2(Th, cible, L.cuisse[i], L.jambe[i], pole, Kn, An);
      _h.crossVectors(_n, _d);
      repere(_e.subVectors(Kn, Th), _h, D['thigh' + c]).multiply(F0['thigh' + c]);
      repere(_e.subVectors(An, Kn), _h, D['calf' + c]).multiply(F0['calf' + c]);
      versParent(Th, J.hanche[i]); versParent(Kn, J.genou[i]); versParent(An, J.cheville[i]);
    }

    // tête : regarde le point demandé (tourne au plus de 70°, lève ou baisse au plus de 40°) ; le cou en prend une part
    versParent(_t.subVectors(yeux, R.neck_01).applyQuaternion(D5).add(P.neck_01), J.tete);
    let ta = 0, th = -0.3 * (penche + sf);
    if (e.regard) {
      _v.subVectors(e.regard, J.tete).applyQuaternion(qCapI).multiply(SI);
      const r = Math.hypot(_v.x, _v.z);
      let a = Math.atan2(_v.x, _v.z) - tourne;
      a = Math.atan2(Math.sin(a), Math.cos(a));
      // point regardé qui passe derrière lui (pendant la lecture) : la tête reste tournée du côté où elle était, au lieu
      // de passer d'un coup de l'autre côté ; elle n'y passe que quand le point est revenu de l'autre côté (à 90°)
      if (suite && vue.brut !== null) {
        a = vue.brut + Math.atan2(Math.sin(a - vue.brut), Math.cos(a - vue.brut));
        if (Math.abs(a) > 1.5 * Math.PI) a -= Math.sign(a) * 2 * Math.PI;
      }
      vue.brut = a;
      ta = Math.max(-1.2, Math.min(1.2, a));
      th = Math.max(-0.7, Math.min(0.7, Math.atan2(_v.y, Math.max(1e-3, r))));
    } else vue.brut = null;
    // la tête tourne en douceur vers un nouveau point (≈ 0,3 s) pendant la lecture, sans dépasser 3,5 rad/s (le regard
    // qui passe d'un coup à un point loin derrière ne fait plus sauter la tête de 8 cm d'une image à l'autre ; valeur
    // non validée) ; d'un coup après un saut dans le temps
    if (e.souffle !== undefined) {
      const dt = vue.t === null ? -1 : e.souffle - vue.t;
      if (dt !== 0) {
        vue.a0 = vue.a; vue.h0 = vue.h; vue.t = e.souffle;
        vue.k = dt > 0 && dt < 0.25 ? 1 - Math.exp(-dt * 9) : 1;
        vue.max = vue.k < 1 ? 3.5 * dt : Infinity;
      }
      ta = vue.a = vue.a0 + borne((ta - vue.a0) * vue.k, -vue.max, vue.max);
      th = vue.h = vue.h0 + borne((th - vue.h0) * vue.k, -vue.max, vue.max);
    }
    D.head.setFromAxisAngle(HAUT, tourne + ta).multiply(_q.setFromAxisAngle(AXE_X, -th));
    D.neck_01.slerpQuaternions(D5, D.head, 0.35);
    D.neck_02.slerpQuaternions(D5, D.head, 0.7);
    P.neck_02.subVectors(R.neck_02, R.neck_01).applyQuaternion(D.neck_01).add(P.neck_01);
    P.head.subVectors(R.head, R.neck_02).applyQuaternion(D.neck_02).add(P.neck_02);
    versParent(P.neck_01, J.cou);
    versParent(_t.subVectors(yeux, R.head).applyQuaternion(D.head).add(P.head), J.tete);

    if (av) ecrire();
  }

  // mesures (m) : dessus de l'épaule au-dessus de son articulation, hauteur des épaules debout, demi-écart des épaules
  const mesures = {
    dessusEpaule: DESSUS_EPAULE,
    hauteurEpaule: (R.upperarm_l.y - SEMELLE) * S.y - 0.02,
    demiEpaules: R.upperarm_l.x * S.x,
  };
  /**
   * Saut dans le cycle (étape choisie : Précédent, Suivant, Répéter ; allerEtape de stm-1500.js et dr1500.js) : la
   * pose suivante ne se cale plus sur celle d'avant le saut. La « lecture continue » se juge sur souffle (l'horloge de
   * l'écran, qui continue pendant le saut) : sans cela, le bassin remontait à 0,6 m/s vers sa nouvelle place, la tête
   * tournait en douceur depuis l'ancien regard, et le côté de la prise des mains venait de la pose d'avant.
   */
  function oublier() {
    monte.t = null; monte.dt = -1; monte.base = null;
    vue.t = null; vue.brut = null;
    cote[0] = cote[1] = 0;
    kpPrec[0] = kpPrec[1] = 0; lache[0] = lache[1] = false;
  }

  return { objet, poser, oublier, articulations: J, mesures, pret };
}
