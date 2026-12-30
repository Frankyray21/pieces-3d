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
import { corpsAppris } from './corps-appris.js';
import { appui, bruit, guette, palier, souffler } from './regard-vivant.js';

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
  ball_l: [0.14, 0.013, 0.144],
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
// Pied qui déroule (pied posé fixe) : part du cycle où le pied touche le sol (60 % : un court double appui à chaque
// pas, les deux pieds au sol), attaque par le talon (pointe levée), pied à plat, talon qui décolle en roulant sur la
// plante, poussée sur les orteils ; pointe relevée pendant le pas pour ne pas accrocher (angles : valeurs non validées)
const APPUI = 0.6;
const SERRE_PIEDS = 0.4; // part de l'écart des pieds retirée en marchant à pleine vitesse
const ATTAQUE = 0.28, POUSSEE = 0.6, RELEVE = 0.08; // pointe levée au contact, talon levé au décollage, pointe relevée (rad)
const PLANTE = (REPOS.ball_l[2] - REPOS.foot_l[2]) * TAILLE; // de la cheville à la plante, vers l'avant (m)
const H_PLANTE = (REPOS.ball_l[1] - SEMELLE) * TAILLE; // hauteur de l'articulation des orteils (m)
const TALON = 0.07; // de la cheville au bord du talon, vers l'arrière (m)
// Jambe levée (pied posé fixe) : juste après le décollage des orteils, le genou plie (≈ 60° au plus) et le talon monte
// vers l'arrière ; au milieu du pas, le pied passe près du sol (pointe relevée : talon à 2 cm, bout à 4 cm) ; puis la jambe se
// déplie vers l'avant et le talon attaque genou presque tendu (valeurs non validées)
const LEV_TALON = 0.115, Q_TALON = 0.62; // levée de la cheville en début de pas (m), part du pas où elle retombe
const LEV_PASSE = 0.022; // garde de la cheville au milieu du pas (m)
// Genou d'appui (flexion permise à la jambe posée, rad) : presque tendu à l'attaque du talon, il amortit (≈ 15° au plus
// à 18 % du cycle), se retend au milieu de l'appui, puis replie avant le décollage (≈ 20° quand l'autre talon touche :
// le bassin redescend en douceur au lieu de tomber d'un coup au double appui) ; le bassin est posé à la hauteur que
// permet la jambe la plus tendue (valeurs non validées)
const GENOU_TENDU = 0.07, GENOU_AMORTI = 0.27, FIN_AMORTI = 0.36; // fin de l'amorti : part du cycle depuis l'attaque
const GENOU_REPLI = 0.6, REPLI = [0.3, 0.62]; // genou qui replie en fin d'appui (rad), début et fin (part du cycle)
// Bas de la courbe du bassin : après l'attaque du talon, la jambe avant (genou qui amortit) ne laisse remonter le bassin
// que peu à peu, sur cette part du cycle (bas arrondi, pas de rebond ; valeur non validée)
const ARRONDI = 0.15;
// Bascule du bassin : la hanche du côté du pied levé descend (au plus juste après le décollage, à 17 % du cycle de
// l'autre jambe) ; le tronc reste droit (valeurs non validées)
const BASCULE = 0.06, PIC_BASCULE = 0.17;
// Descente du bassin vers l'attaque du talon : part du pas de la jambe levée où elle commence (le bassin est au plus
// haut quand le pied posé passe sous lui, vers le milieu du pas de l'autre ; valeur non validée)
const DESCENTE = 0.35, V_BASSIN = 0.8;
// Charge portée d'un côté (out.charge 0 → 1, out.coteCharge +1 gauche / −1 droite, écrits par l'appelant avant allure ;
// tube carottier plein ≈ 1, vide ≈ 0,5) : pas plus courts, pieds plus écartés, bassin qui tourne et bascule moins ;
// tronc penché du côté opposé et un peu en arrière, épaule du côté de la charge abaissée (poser ; out.chargeEpaule :
// part de la charge posée sur l'épaule, qui n'est alors pas tirée vers le bas). Valeurs non validées.
const CH_PAS = 0.13, CH_ECART = 0.3, CH_LACET = 0.5, CH_BASCULE = 0.45, CH_INCL = 0.05, CH_RECUL = 0.03, CH_EPAULE = 0.25, CH_AVANCE = 0.3;
// Charge portée devant à deux mains (out.coteCharge 0 : rod à hauteur des hanches) : mêmes pas plus courts, pieds plus
// écartés, bassin qui tourne moins (allure), sans penché de côté ; tronc un peu en arrière pour l'équilibrer (rad ;
// valeur non validée)
const CH_DEVANT = 0.03;
const lisse01 = (x) => { const q = borne(x); return q * q * (3 - 2 * q); };
const VERTEBRES = ['spine_01', 'spine_02', 'spine_03', 'spine_04', 'spine_05'];
// part de la torsion et de la flexion du tronc portée jusqu'à chaque vertèbre (cumulée) : le dos plie surtout en bas
const PART_TOURNE = [0.15, 0.35, 0.6, 0.8, 1], PART_PENCHE = [0.45, 0.7, 0.85, 0.95, 1];
const DOIGTS = ['index', 'middle', 'ring', 'pinky'];
const PLI = [0.95, 1.15, 0.65]; // doigts refermés sur un tube (rad) : jointures 01, 02, 03
const PLI_POUCE = [0.2, 0.4, 0.5];
// Bras au repos : écart du bras vers l'extérieur et angle de port du coude (avant-bras encore un peu plus écarté), rad ;
// part de la fermeture des doigts quand la main ne tient rien (main détendue, doigts demi-fermés). Valeurs non validées.
const BRAS_ECART = 0.145, PORT_COUDE = 0.045, SERRE_REPOS = 0.32;
// Main libre (ne tient rien, ne vise rien) : poignet un peu fléchi vers la paume (rad), paume tournée vers la cuisse et
// un peu vers l'arrière (part de l'arrière), main qui suit le balancement de l'avant-bras avec un retard de phase (rad) ;
// part de cette pose dans celle de la main (le reste : dans le prolongement de l'avant-bras). Valeurs non validées.
const FLEX_POIGNET = 0.12, PAUME_ARRIERE = 0.15, RETARD_MAIN = 0.35, PART_MAIN = 0.9;
// vitesse la plus grande du poignet du bras libre (m/s, repère du parent ; poser) : valeur non validée
const V_POIGNET = 2.2;
// vitesse la plus grande du bout des doigts de la main libre (m/s, repère du parent ; poser) : valeur non validée
const V_DOIGTS = 2.35;
const ECART_ARRIERE = 0.17, RAMENE_DEVANT = 0.03; // bras plus écarté derrière, ramené devant (rad par rad de balancement)
// Attente debout : déport du bassin vers la jambe chargée (m), bassin qui penche du côté libre (rad) ; captés : 3,5 à 10 cm
// de part et d'autre, 2 à 6° (regard-vivant.js). Au bas de la fourchette : valeurs d'aspect, non validées.
const ATTENTE_DEPORT = 0.042, ATTENTE_PENCHE = 0.055;
// Tête : vitesse du suivi (rad/s ; trois filtres à la file : cloche de 0,55 s environ, comme les virages captés), vitesse la
// plus grande (captée : 5,3 rad/s pour 60 à 130°), part du thorax dans le regard (mains libres), le plus loin que la tête
// tourne sur le thorax et le plus qu'elle se penche sur lui (rad).
const SUIVI_TETE = 11, V_TETE = 5.3, PART_THORAX = 0.24, TETE_TOURNE = 1.2, COU_PLIE = 0.6;
const PHI = 0.65; // angle entre la main et la ligne poignet → axe tenu (le gant entoure le tube)
// Haut du col du couvre-tout autour du cou (repère du modèle) : [angle autour du cou (degrés, 0 = devant), hauteur]
const COL = [[0, 1.484], [30, 1.504], [60, 1.538], [90, 1.56], [120, 1.568], [150, 1.57], [180, 1.566]];
// Hauteur du dessus de l'épaule (couvre-tout, à 0,15 m du milieu du corps) au-dessus de l'articulation de l'épaule (m)
const DESSUS_EPAULE = 0.086 * TAILLE;

// Bras naturel (poser, option brasNaturel) : tronc du couvre-tout vu en coupe, [hauteur, demi-largeur, milieu avant-
// arrière, demi-profondeur] (repère du modèle au repos, m ; relevé sur le maillage, essais v7-bras/maillage.cjs), haut de
// la part portée par chaque vertèbre ; rayons du bras, de l'avant-bras et de la main (tissu qui s'écrase compris), de la
// cuisse et de la tête. Valeurs mesurées puis arrondies, tolérances non validées.
const COUPES = [[0.86, 0.165, 0.02, 0.14], [0.96, 0.186, 0.03, 0.155], [1.04, 0.188, 0.033, 0.158], [1.12, 0.18, 0.028, 0.158], [1.2, 0.178, 0.02, 0.158], [1.28, 0.172, 0.015, 0.155], [1.36, 0.15, 0.012, 0.148], [1.44, 0.09, -0.005, 0.11]];
const BANDES = [['pelvis', 0.963], ['spine_01', 1.029], ['spine_02', 1.1], ['spine_03', 1.19], ['spine_04', 1.323], ['spine_05', 1.44]];
const R_BRAS = 0.045, R_AVANT = 0.042, R_MAINS = 0.03, R_CUISSE = 0.105, R_TETE = 0.125, R_TUBE_N = 0.026;
// coûts du choix du coude (par rad² ou par m d'interpénétration) : valeurs non validées, réglées à l'œil
const N_COUDE = 24, C_BAS = 0.25, C_ECART = 6, C_SERRE = 5, C_ARRIERE = 2.5, C_POIGNET = 1.6, C_GENE = 60, C_SUITE = 0.015;
const ECART_LIBRE = 0.3, ARRIERE_LIBRE = 0.5, PLI_POIGNET = 0.3; // sans coût jusque-là (rad)
const V_COUDE = 5; // rotation la plus rapide du coude autour de l'axe épaule → poignet (rad/s)
const AVANCE_NAT = 0.15; // clavicule qui avance quand la main va loin (rad), avec brasNaturel

const _d = new THREE.Vector3(), _n = new THREE.Vector3(), _t = new THREE.Vector3(), _v = new THREE.Vector3(), _w = new THREE.Vector3();
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _e = new THREE.Vector3(), _h = new THREE.Vector3();
const _ra = new THREE.Vector3(), _rh = new THREE.Vector3(), _rc = new THREE.Vector3(), _rm = new THREE.Matrix4();
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _q4 = new THREE.Quaternion(), _m = new THREE.Matrix4();
const HAUT = new THREE.Vector3(0, 1, 0), AXE_X = new THREE.Vector3(1, 0, 0), AXE_Z = new THREE.Vector3(0, 0, 1);
const UN = [1, 1];
const borne = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

// Suivi sans à-coup (lecture continue). Ce qui est demandé au corps (pied, bassin, tronc, main) saute parfois d'une image à
// l'autre quand l'appelant passe d'un geste au suivant (autre sol, autre prise, genoux pliés d'un coup, pas qui recommence) :
// un pied sautait de 9 cm, le corps entier descendait de 5 cm en une image. Le point suivi, lui, change de vitesse d'au plus
// acc (m/s² ou rad/s²), freine à temps et ne dépasse pas sa cible ; une demande douce est suivie sans aucun retard.
// (accélérations : valeurs d'aspect, non validées)
const ACC_PIED = 55, ACC_LEVE = 30, ACC_BASSIN = 28, ACC_TRONC = 45, ACC_MAIN = 55, ACC_ROULE = 200, PRISE_PAR_S = 6;
// Genou, coude : membre presque tendu, 5 mm de plus entre la hanche et la cheville plient le genou de 3 cm ; en une image,
// il claquait vers l'avant ou l'arrière (de 4 à 11 cm). La flexion change de vitesse d'au plus ACC_PLI (rad/s²) ; pendant
// ces quelques images, le bout du membre est au plus à JEU_PLI (m) de sa place.
const ACC_PLI = 230, JEU_PLI = 0.009, ACC_GENOU = 170, JEU_GENOU = 0.012; // (jeu : écart du bout du membre toléré quelques images, m)
const ACC_APPRIS = 9, ACC_APPRIS_ROT = 25; // m/s², rad/s² : bassin qui accompagne les mains (valeurs d'aspect, non validées)
const V_EPAULE = 0.6; // m/s : vitesse de l'épaule qui s'avance vers la prise, ou qui en revient (valeur d'aspect, non validée)
const ROT_MAIN = 9; // rad/s : rotation la plus rapide de la main sur l'avant-bras quand elle change de prise (idem)
const EPAULE_VERS = 0.05; // m : épaule qui s'avance vers une prise un peu trop loin (valeur d'aspect, non validée)
const suivi = () => ({ x: new THREE.Vector3(), v: new THREE.Vector3(), c: new THREE.Vector3(), x0: new THREE.Vector3(), v0: new THREE.Vector3(), c0: new THREE.Vector3(), ok: false, ok0: false });
/** Nouvel instant : l'état d'avant devient la référence (une pose redemandée au même instant redonne le même résultat). */
function suiviSuivant(r) { r.x0.copy(r.x); r.v0.copy(r.v); r.c0.copy(r.c); r.ok0 = r.ok; }
const _sv = new THREE.Vector3(), _se = new THREE.Vector3();
/** Avance r vers la cible c (dt en s ; hors de 0 → 0,25 s : saut dans le temps, r se pose sur c). Rend r.x. */
function suivre(r, c, dt, acc, vmax = Infinity) {
  if (!(dt > 0 && dt < 0.25) || !r.ok0) { r.x.copy(c); r.v.set(0, 0, 0); r.c.copy(c); r.ok = true; return r.x; }
  _se.subVectors(c, r.x0);
  const d = _se.length(), vc = _sv.subVectors(c, r.c0).length() / dt; // (vc : vitesse de la cible)
  _se.multiplyScalar(d > 1e-9 ? Math.min(d / dt, vmax, Math.sqrt(acc * d) + vc) / d : 0).sub(r.v0); // changement de vitesse voulu
  const dv = _se.length();
  if (dv > acc * dt) _se.multiplyScalar((acc * dt) / dv);
  r.v.addVectors(r.v0, _se); r.x.copy(r.x0).addScaledVector(r.v, dt); r.c.copy(c); r.ok = true;
  return r.x;
}

/** Cible c d'un membre (racine a, segments l1 et l2) ramenée le long du membre pour que son articulation ne claque pas. */
const _sp = new THREE.Vector3();
function plier(r, a, c, l1, l2, dt, jeu = JEU_PLI, acc = ACC_PLI) {
  _sp.subVectors(c, a);
  const L0 = _sp.length(), L = Math.min(Math.max(L0, Math.abs(l1 - l2) + 1e-3), l1 + l2 - 1e-4);
  const angle = (x) => Math.acos(Math.max(-1, Math.min(1, (x * x - l1 * l1 - l2 * l2) / (2 * l1 * l2))));
  let q = suivre(r, _se.set(angle(L), 0, 0).clone(), dt, acc).x;
  let M = Math.sqrt(l1 * l1 + l2 * l2 + 2 * l1 * l2 * Math.cos(Math.max(0, q)));
  if (Math.abs(M - L) > jeu || q < 0) { M = Math.min(Math.max(M, L - jeu), Math.min(L + jeu, l1 + l2 - 1e-4)); q = angle(M); r.x.x = q; if (dt > 0) r.v.x = (q - r.x0.x) / dt; }
  if (L0 > 1e-6 && Math.abs(M - L) > 1e-6) c.copy(a).addScaledVector(_sp, M / L0);
}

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

/** Prise d'une main « dessous » ou « dessus » (poser, prises[i].doigts) : la main traverse le tube (prise.point,
 *  prise.axe) vers doigts (direction des doigts, à peu près perpendiculaire à l'axe), la paume du côté de paume (vecteur ;
 *  vers le haut : main dessous ; vers le bas : main dessus) ; biais : doigts inclinés vers prise.axe (rad, − : à
 *  l'opposé), pour garder le poignet droit quand l'avant-bras n'est pas perpendiculaire au tube ; part (0 → 1) : part de
 *  cette prise dans l'orientation de la main (le reste : prise choisie toute seule). Écrit la prise et renvoie dans out
 *  le poignet à viser (mains[i]). */
export function prendrePar(prise, doigts, paume, biais, out, recul = 0.075, part = 1) {
  const ax = _rc.copy(prise.axe).normalize(), a = _ra.copy(doigts).addScaledVector(ax, -doigts.dot(ax)).normalize();
  const p = _rh.copy(paume).addScaledVector(ax, -paume.dot(ax)).addScaledVector(a, -paume.dot(a)).normalize();
  (prise.doigts || (prise.doigts = new THREE.Vector3())).copy(a); prise.biais = biais; prise.part = part;
  return out.copy(prise.point).addScaledVector(p, -recul * Math.sin(PHI))
    .addScaledVector(a, -recul * Math.cos(PHI) * Math.cos(biais)).addScaledVector(ax, -recul * Math.cos(PHI) * Math.sin(biais));
}

/** Complément de pose (7e vague b, vidage) : nom du personnage → fonction (e) => e', appelée au début de poser ; absent
 *  par défaut (rien ne change). Le vidage (vidage-carotte.js) y ajoute ses pieds décalés, son tronc et ses coudes. */
export const complementPose = new Map();
/** Part du corps appris de vrais mouvements (corps-appris.js) : 0, l'ancienne formule ; 1, appris (défaut). Une pose peut
 *  la réduire (e.appris). Essais : ?appris=0 dans l'adresse. */
export const reglageAppris = { part: typeof location !== 'undefined' && /[?&]appris=0/.test(location.search) ? 0 : 1 };
const BASSIN_PART = 0.42; // part du penché du tronc prise par le bassin (hanches), relevée sur les mouvements captés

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

// Pied posé qui ne tourne ni ne glisse au sol (allure, pied posé fixe, out.t donné : temps de l'appelant, s) : chaque
// pied garde la place et l'orientation qu'il avait en se posant ; en l'air, il va de là où il a quitté le sol à sa
// place nominale (celle que donne le cycle de pas) ; il se pose déjà tourné vers la nouvelle direction en virage. Arrêté
// (plus de pas depuis ARRET s), un pied resté en arrière ou de travers vient se poser à côté de l'autre par un petit
// pas levé (D_REJOINT s), au lieu de glisser. Saut dans le temps (Précédent, Suivant, image lointaine) : tout repart
// des places nominales. Valeurs non validées : D_REJOINT, ARRET, LEVE_REJOINT, LEVE_PAS (m), ANTICIPE (s de virage d'avance).
const TOUR_PAS = 0.7; // m de pas par radian tourné : un pas (demi-cycle de 1,15 m) pour 45° environ, valeur non validée
const D_REJOINT = 0.45, ARRET = 0.25, LEVE_REJOINT = 0.045, LEVE_PAS = 0.05, ANTICIPE = 0.15, V_PIED = 3.7;
// Pied levé qui descend une marche (P.desc, allure) : chemin en L, d'abord au-dessus de sa place (part S_DESC du chemin),
// puis à la verticale, à vitesse lissée sur tout le chemin (sinon il franchissait le bord à la fin du pas et tombait de
// 25 cm en deux images, la semelle se posant au ras du bord). Place nominale qui saute en plein pas (l'appelant change
// de sens ou de cap d'une image à l'autre) de plus de SAUT_NOM m : le saut est compensé (P.cx, P.cz) puis résorbé en
// douceur de l'image d'avant jusqu'à la pose, au lieu d'être fait en une image. Même place d'arrivée (au mm près).
// Valeurs non validées.
const S_DESC = 0.4, Q_DESC = 0.3, SAUT_NOM = 0.06;
/** Descente d'une marche, pied i levé (P.desc) : avancement du chemin en L (0 → 1, lissé) depuis le lever, et ses deux
 *  parts : horizontale (fh) puis verticale (fv). */
function cheminDesc(P, q) {
  const s = lisse01(borne((q - P.q0) / (1 - P.q0)));
  return { fh: borne(s / S_DESC), fv: borne((s - S_DESC) / (1 - S_DESC)) };
}
export const angleRamene = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** État d'une image : continuité, vitesse de virage lissée (out.virage, rad/s, + vers la gauche), temps à l'arrêt. */
function etatPas(out, t, d, cap, p) {
  let s = out._pas;
  if (!s) s = out._pas = { t: null, d: 0, dd: 0, dcap: 0, rapport: 1, phi: 0, cap: 0, virage: 0, repart: false, arret: 0, dt: 0, cont: false, rejoint: -1, px: 0, pz: 0,
    pieds: [0, 1].map(() => ({ x: 0, z: 0, nx: 0, nz: 0, lx: 0, lz: 0, tm: 0, yaw: 0, mode: -1, fini: false, ox: 0, oz: 0, oyaw: 0, q0: 0, t0: 0, sx: 0, sz: 0, syaw: 0, s: suivi(), h: suivi(), r: suivi() })) };
  const dt = s.t === null ? -1 : t - s.t, dcap = angleRamene(cap - s.cap);
  // (compteur de pas qui repart de zéro, corps à la même place : l'étape change et un autre trajet commence ; les pieds
  // gardent leur place au lieu de sauter, de 4 à 9 cm, à leur place nominale)
  if (dt >= 0 && dt < 0.25 && Math.abs(d - s.d) >= 0.6 && Math.hypot(p.x - s.px, p.z - s.pz) < 0.15) s.d = d;
  s.px = p.x; s.pz = p.z;
  s.cont = dt >= 0 && dt < 0.25 && Math.abs(d - s.d) < 0.6 && Math.abs(dcap) < 0.8;
  s.dt = s.cont ? dt : 0;
  s.repart = false;
  if (!s.cont) { s.virage = 0; s.arret = 0; s.rejoint = -1; for (const P of s.pieds) P.mode = -1; }
  else if (dt > 0) {
    s.virage += (dcap / dt - s.virage) * (1 - Math.exp(-dt / 0.15));
    s.repart = s.arret > 0 && Math.abs(d - s.d) > 1e-4;
    s.arret = Math.abs(d - s.d) > 1e-4 ? 0 : s.arret + dt;
  }
  s.dd = s.cont ? d - s.d : 0; s.dcap = s.cont ? dcap : 0;
  s.t = t; s.d = d; s.cap = cap;
  out.virage = s.virage;
  return s;
}
/** Pied i : place nominale (x, z), en l'air ou posé (q : avancement de la phase) ; écrit dans r { x, z, yaw, haut }. */
function ancrer(s, i, x, z, cap, leve, q, t, A, rho, r) {
  const P = s.pieds[i];
  const yawPose = cap + borne(s.virage * ANTICIPE, -0.4, 0.4); // posé déjà tourné vers la nouvelle direction
  if (P.mode === -1) { P.x = P.lx = x; P.z = P.lz = z; P.yaw = cap; P.mode = leve ? 1 : 0; P.ox = P.oz = P.oyaw = 0; P.q0 = q; P.cx = P.cz = 0; P.cq = P.qqp = 0; P.jx = undefined; P.desc = false; }
  r.haut = 0; P.nx = x; P.nz = z;
  // arrêté, pieds écartés ou de travers : le pied le plus loin de sa place vient se poser à côté de l'autre
  if (s.arret > ARRET && A < 0.01 && s.rejoint < 0 && i === 0) { // (A nul : il ne va pas repartir)
    let pire = 0.03, k = -1;
    for (let j = 0; j < 2; j++) {
      const Q = s.pieds[j], e = Math.hypot(Q.x - Q.nx, Q.z - Q.nz) + 0.15 * Math.abs(angleRamene(Q.yaw - cap));
      if (e > pire) { pire = e; k = j; }
    }
    if (k >= 0) { const Q = s.pieds[k]; Q.mode = 2; Q.t0 = t; Q.sx = Q.x; Q.sz = Q.z; Q.syaw = Q.yaw; s.rejoint = k; }
  }
  // pied posé resté à plus de 0,6 m de sa place (trajet qui tourne court) : petit pas levé à son rythme (D_REJOINT)
  if (!leve || s.repart) P.fini = false; // (après ce petit pas, il attend l'appui suivant, ou qu'il reparte)
  if (P.mode === 0 && Math.hypot(P.x - x, P.z - z) > 0.6) {
    P.mode = 2; P.t0 = t; P.sx = P.x; P.sz = P.z; P.syaw = P.yaw;
  }
  if (P.mode === 2) {
    const k = borne((t - P.t0) / D_REJOINT), w = lisse01(k);
    r.x = P.sx + (x - P.sx) * w; r.z = P.sz + (z - P.sz) * w; r.yaw = P.syaw + angleRamene(cap - P.syaw) * w;
    r.haut = LEVE_REJOINT * Math.sin(Math.PI * k);
    if (k >= 1) { P.mode = 0; P.x = x; P.z = z; P.yaw = cap; P.ox = P.oz = P.oyaw = 0; P.q0 = q; P.fini = leve; if (s.rejoint === i) s.rejoint = -1; }
    return r;
  }
  if (leve && P.mode !== 0 || leve && s.arret === 0 && !P.fini) {
    if (P.mode === 0) { P.ox = P.x - x; P.oz = P.z - z; P.oyaw = angleRamene(P.yaw - cap); P.q0 = q; P.mode = 1; P.lx = P.x; P.lz = P.z; P.tm = 0; P.jx = undefined; P.cx = P.cz = 0; P.cq = P.qqp = 0; }
    // (arrêté en l'air : chemin de descente et compensation retirés en 0,2 s, il se pose là où il se serait posé sans eux)
    const ka = borne(1 - s.arret / 0.2), qq = borne((q - P.q0) / (1 - P.q0));
    const wy = lisse01(qq); // (orientation : comme sans chemin de descente, la place calée au bord en dépend)
    let w = wy;
    if (P.desc) w += (cheminDesc(P, q).fh - w) * ka;
    // (saut de la place nominale : compensation reprise à l'image d'avant, résorbée à la dernière image avant la pose,
    // estimée d'après l'avance du pas à cette image, dqq)
    const dqq = Math.max(0, qq - P.qqp), gc = (u) => 1 - lisse01((u - P.cq) / Math.max(1e-3, 1 - dqq - P.cq));
    if (P.jx !== undefined && Math.hypot(P.jx, P.jz) > SAUT_NOM && qq < 1) {
      const g0 = gc(P.qqp); P.cx = P.cx * g0 - P.jx; P.cz = P.cz * g0 - P.jz; P.cq = P.qqp;
    }
    const gk = gc(qq); P.qqp = qq;
    r.x = x + P.ox * (1 - w) + P.cx * gk * ka; r.z = z + P.oz * (1 - w) + P.cz * gk * ka; r.yaw = cap + P.oyaw * (1 - wy) + (yawPose - cap) * wy;
    // pied levé d'au moins LEVE_PAS pour un pas de 0,25 m ou plus (pas lents de la fin d'une marche : le pied ne frotte
    // pas le sol) ; arrêté en l'air (la phase ne bouge plus), il se pose là en 0,2 s
    P.tm = Math.max(P.tm, Math.hypot(r.x - P.lx, r.z - P.lz) + Math.hypot(x - r.x, z - r.z) + 2 * A * (1 - w));
    r.haut = LEVE_PAS * borne(P.tm / 0.25) * Math.sin(Math.PI * qq) * borne(1 - s.arret / 0.2);
    // le pied levé ne va pas plus vite que V_PIED (virage rapide : il se pose là où il est arrivé, un peu en deçà de
    // sa place, au lieu de sauter de 20 cm d'une image à l'autre ; valeur non validée)
    if (s.dt > 0) {
      const ex = r.x - P.x, ez = r.z - P.z, e = Math.hypot(ex, ez), max = V_PIED * s.dt;
      if (e > max) { r.x = P.x + ex * max / e; r.z = P.z + ez * max / e; }
      r.yaw = P.yaw + borne(angleRamene(r.yaw - P.yaw), -6 * s.dt, 6 * s.dt);
    }
    P.x = r.x; P.z = r.z; P.yaw = r.yaw;
    if (s.arret > 0.2) P.mode = 0;
    return r;
  }
  if (P.mode === 1) P.mode = 0; // il se pose là où il est arrivé, avec l'orientation qu'il avait en l'air
  r.x = P.x; r.z = P.z; r.yaw = P.yaw;
  return r;
}
const _pied = { x: 0, z: 0, yaw: 0, haut: 0 };
// Botte et marche nette (plateforme) : si l'appelant donne sol.dur (hauteur vraie du sol, marche non adoucie), un pied
// posé repose sur ce qui est le plus haut sous sa semelle (plante, talon, côtés : il ne s'enfonce pas dans le dessus ni
// dans le flanc d'une marche), un pied posé dont seul le bout passerait sous le bord se pose un peu en deçà, et le pied
// levé reste au-dessus du bord tant qu'il ne l'a pas franchi (il s'en approche en pente, PENTE_BORD m de hauteur par m,
// et s'en éloigne en descendant presque à la verticale, 4 fois plus raide) ; bout de la botte à BOUT m devant la
// cheville. Valeurs non validées.
const BOUT = PLANTE + 0.07, PENTE_BORD = 1, V_DESCENTE = 3.6, V_MONTEE = 2.6, V_PLANTE = 3.9, MARCHE_ANT = 0.15, ANTICIPE_DESC = 0.15;
/** Hauteur du sol sous la semelle d'un pied (cheville x, z, orientation yaw) : plante, talon, côtés ; levé : avec le
 *  bout de la botte et, dans le sens (mx, mz) où il va, le bord d'une marche proche en pente (devant, jusqu'à là où il se
 *  posera, et derrière, jusqu'à là d'où il est parti). */
const SEMELLE_PTS = [[0, 0], [PLANTE, 0], [-(TALON + 0.01), 0], [0.05, 0.05], [0.05, -0.05], [BOUT, 0.03], [BOUT, -0.03], [-(TALON + 0.01), 0.04], [-(TALON + 0.01), -0.04]];
function solPied(sd, x, z, yaw, leve, mx, mz, devant = 1, derriere = 1) {
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  let m = -Infinity;
  for (let j = 0; j < (leve ? SEMELLE_PTS.length : 5); j++) {
    const a = SEMELLE_PTS[j][0], b = SEMELLE_PTS[j][1], px = x + fx * a + fz * b, pz = z + fz * a - fx * b;
    m = Math.max(m, sd(px, pz));
    // (levé : la semelle un peu plus loin devant, et derrière, en pente)
    for (let k = 1; leve && k <= 4; k++) {
      const sk = 0.06 * k;
      if (sk < devant) m = Math.max(m, sd(px + mx * sk, pz + mz * sk) - PENTE_BORD * sk); // (pas au-delà de la pose)
      if (sk < derriere + 0.03) m = Math.max(m, sd(px - mx * sk, pz - mz * sk) - 4 * PENTE_BORD * sk);
    }
  }
  return m;
}
/** Place d'un pied posé près du bord d'une marche (plateforme) : la semelle (talon, cheville, plante, côtés) repose
 *  entièrement sur le dessus ou entièrement en bas, jamais à cheval sur l'arête (talon ou plante dans le vide), et le
 *  bout de la botte ne passe pas sous le bord quand la plante est en bas (le bout peut dépasser du dessus, comme debout
 *  au bord d'une marche). Sinon, la place est décalée du plus petit pas qui convient (le long du pied ou de côté, ou les
 *  deux, CALE_PAS) ; écrit le décalage dans r { dx, dz } (0 : place bonne). Le pied est décalé avant de se poser (place
 *  nominale et place prévue à la pose, allure), pas après. Valeurs non validées. */
// (points de la semelle avec 2 cm de marge : le pied se pose parfois un peu tourné ou décalé par rapport à sa place)
const CALE_PL = PLANTE + 0.02, CALE_TA = -(TALON + 0.03);
const CALE_PTS = [[0, 0], [CALE_PL, 0], [CALE_TA, 0], [0.05, 0.06], [0.05, -0.06], [CALE_TA, 0.05], [CALE_TA, -0.05], [CALE_PL, 0.05], [CALE_PL, -0.05]];
const CALE_PAS = []; // (décalages essayés, du plus petit au plus grand : [devant, gauche], m)
for (let a = -18; a <= 18; a++) for (let b = -6; b <= 6; b++) if (a || b) CALE_PAS.push([0.02 * a, 0.02 * b]);
CALE_PAS.sort((u, w) => Math.hypot(u[0], u[1]) - Math.hypot(w[0], w[1]));
function semelleBonne(sd, x, z, fx, fz) {
  const h = sd(x, z);
  for (let j = 1; j < CALE_PTS.length; j++) {
    const a = CALE_PTS[j][0], b = CALE_PTS[j][1];
    if (Math.abs(sd(x + fx * a + fz * b, z + fz * a - fx * b) - h) > 0.02) return false;
  }
  for (let b = -0.03; b <= 0.031; b += 0.06) if (sd(x + fx * (BOUT + 0.03) + fz * b, z + fz * (BOUT + 0.03) - fx * b) > h + 0.02) return false; // (bout : 3 cm de marge)
  return true;
}
function caleBord(sd, x, z, yaw, yaw2, niv, r) {
  // (yaw2 : orientation qu'a déjà le pied levé, qui tourne à vitesse bornée, ancrer : la semelle doit convenir dans les
  // deux ; niv : hauteur choisie pour ce pas, gardée jusqu'à la pose, sinon la place sautait d'un côté du bord à l'autre)
  const fx = Math.sin(yaw), fz = Math.cos(yaw), gx = Math.sin(yaw2), gz = Math.cos(yaw2);
  r.dx = 0; r.dz = 0; r.h = sd(x, z); r.ok = true;
  if (placeBonne(sd, x, z, fx, fz, gx, gz, niv)) return r;
  for (let passe = 0; passe < (niv === undefined ? 1 : 2); passe++) {
    for (let k = 0; k < CALE_PAS.length; k++) {
      const a = CALE_PAS[k][0], b = CALE_PAS[k][1], dx = fx * a + fz * b, dz = fz * a - fx * b;
      if (passe ? semelleBonne(sd, x + dx, z + dz, fx, fz) : placeBonne(sd, x + dx, z + dz, fx, fz, gx, gz, niv)) { r.dx = dx; r.dz = dz; r.h = sd(x + dx, z + dz); r.ok = !passe; return r; }
    }
  }
  r.ok = false;
  return r;
}
function placeBonne(sd, x, z, fx, fz, gx, gz, niv) {
  return semelleBonne(sd, x, z, fx, fz) && semelleBonne(sd, x, z, gx, gz) && (niv === undefined || Math.abs(sd(x, z) - niv) < 0.02);
}
const _cale = { dx: 0, dz: 0, h: 0, ok: true };

/** Premier pas du prochain départ (allure, pied posé gardé : out.t donné), à appeler à l'arrêt : c'est le pied i (0 ou 1,
 *  comme out.pieds) qui part le premier, l'autre reste posé, quel que soit le chemin fait avant (sinon le pied qui part
 *  dépend de la parité des pas déjà faits, et un départ réglé pour l'un donne un pied posé loin derrière avec l'autre).
 *  Ne déplace aucun pied posé. */
export function premierPas(out, i) {
  if (out._pas) out._pas.phi = 2 * Math.PI * (1 - APPUI / 2) - Math.PI / 2 - (1 - i) * Math.PI; // (milieu de l'appui de l'autre pied)
}

/** Pas de marche : pieds (chevilles) pour un centre au sol p, un cap (rad : 0 = vers +z, π/2 = vers +x), une
 *  distance parcourue d (m) et une vitesse v (m/s) ; sol(x, z) donne la hauteur du sol sous chaque pied ; dir
 *  (facultatif, vecteur unitaire horizontal) : sens du déplacement, pour les pas de côté (plus courts, sans croiser
 *  les pieds) ou en arrière. rho (facultatif, 0 → 1) : part de d qui fait vraiment avancer le centre (1 : il marche ;
 *  0 : il tourne sur place, d compte alors les petits pas). Donné, le pied posé reste fixe au sol pendant tout son
 *  appui (pas de pied qui glisse) et le pied levé passe devant ; sans rho, ancien pas (pied qui oscille autour du
 *  centre). Écrit aussi le balancement (bob, m), le déport (lateral, m, + vers la gauche) et la rotation (lacet, rad) du
 *  bassin, la phase et l'ampleur du pas (balancement des bras libres), l'inclinaison de chaque pied (roule, rad,
 *  + pointe levée) et le pli de ses orteils (orteils, rad). */
export function allure(p, cap, d, v, sol, out, dir = null, rho = null) {
  const sd = sol.dur || null; // (sol vrai, marche nette : solPied)
  if (sd) sol = sd;
  const fx = Math.sin(cap), fz = Math.cos(cap);
  const a = Math.min(1, Math.abs(v) / 1.0);
  const ch = borne(out.charge || 0); // charge portée d'un côté (CH_*)
  const fixe = rho !== null, LP = (fixe ? LONG_PAS_FIXE : LONG_PAS) * (1 - CH_PAS * ch);
  let phase = (d / LP) * 2 * Math.PI;
  let mx = fx, mz = fz; // sens des pas
  if (dir) {
    const df = dir.x * fx + dir.z * fz, dg = dir.x * fz - dir.z * fx; // composantes devant et à gauche
    mx = df * fx + 0.5 * dg * fz; mz = df * fz - 0.5 * dg * fx;
  }
  const lm = Math.hypot(mx, mz) || 1, ux = mx / lm, uz = mz / lm;
  // Pied posé fixe (rho donné) : pendant l'appui (60 % du cycle), le pied recule par rapport au centre
  // exactement de ce que le centre avance le long du sens des pas, de +A à −A (A : 30 % du cycle, en proportion de
  // rho) ; pendant le pas, il revient de −A à +A, vite au milieu, en douceur au départ et à l'arrivée (vitesse au sol
  // presque nulle quand il quitte le sol et quand il s'y pose). Le pied le plus rapide va ainsi à 2,75 fois la vitesse
  // de marche environ (2,45 fois avec l'ancien pas, mais le pied posé y glissait jusqu'à la vitesse de marche).
  const proj = dir ? Math.max(0, dir.x * ux + dir.z * uz) : 1;
  // (pas de côté : moitié moins longs, comme l'ancien pas, pour ne pas croiser les pieds ; le pied y glisse un peu.
  // Sous 0,5 m/s, pas raccourcis en proportion : les pieds se rejoignent quand il s'arrête ; le pied posé glisse alors
  // de 0,5 cm par image au plus. Pied levé plus haut sous 1 m/s qu'avec l'ancien pas : il ne traîne pas.)
  // (pied posé gardé d'une image à l'autre, out.t donné : pas raccourcis sous 0,8 m/s, premier pas et derniers pas
  // courts ; valeur non validée)
  const kv = fixe ? Math.min(1, Math.abs(v) / (out.t !== undefined ? 0.8 : 0.5)) : a;
  const B = fixe ? APPUI : 0.5, NB = 1 - B; // part du cycle au sol, en l'air
  const A0 = (LP * B) / 2; // demi-course du pied posé pour un pas complet
  // pied posé gardé d'une image à l'autre (out.t donné) : cycle de pas aussi court que les pas (pas raccourcis en
  // partant, en s'arrêtant, de côté : le pied posé, fixe, ne finit pas loin derrière le corps, et les derniers pas se
  // font jusqu'au bout) ; en tournant (sur place ou dans un coude du trajet), au moins un pas pour 45° environ
  // (TOUR_PAS), pas raccourcis d'autant : le pied posé ne reste pas loin derrière quand le corps tourne autour de lui
  const garde = fixe && out.t !== undefined;
  const st = garde ? etatPas(out, out.t, d, cap, p) : null;
  const kvp = Math.max(0.15, kv * proj * lm);
  let cycles = 0; // (cycles de pas faits depuis l'image précédente)
  if (st) {
    const cyW = (borne(rho) * st.dd) / kvp, cyT = Math.max((1 - borne(rho)) * st.dd, TOUR_PAS * Math.abs(st.dcap));
    const m = Math.max(cyW, cyT);
    if (!st.cont) st.rapport = 1;
    else if (m > 1e-6) st.rapport += (cyW / m - st.rapport) * (1 - Math.exp(-st.dt / 0.1));
    cycles = m / LP;
  }
  const A = st ? A0 * kvp * st.rapport : fixe ? A0 * borne(rho) * proj * lm * kv : 0.3 * a;
  const lev = fixe ? Math.min(1, Math.abs(v) / 0.6) : 0.075 * a; // hauteur du pied levé (m ; pied fixe : part des levées)
  const av = fixe ? 1 : lm; // (ancien pas : déplacement le long de m, non unitaire)
  // déroulé du pied : en proportion de la longueur du pas, seulement en marchant vers l'avant (pas de côté, en arrière
  // ou sur place : pied posé à plat, comme avant)
  const ks = fixe ? borne(A / A0) * borne((ux * fx + uz * fz - 0.3) / 0.6) : 0;
  const pente = -2 * NB / B * 0.9; // vitesse du pied levé au départ et à l'arrivée (presque nulle au sol)
  if (!out.roule) { out.roule = [0, 0]; out.orteils = [0, 0]; }
  if (!out.genou) { out.genou = [0, 0]; out.cycle = [0, 0]; }
  // pied levé : où et à quelle hauteur il se posera (poser : le bassin descend en douceur vers la hauteur que permettra
  // la jambe avant à l'attaque du talon, au lieu de tomber d'un coup dans les dernières images du pas) ; q : avancement
  // du pas (−1 : pied posé) ; x, z : place de la cheville à la pose par rapport au centre (p) à ce moment-là ; y : hauteur
  // Marche descendue d'au moins MARCHE_ANT m (plateforme) : le bassin commence à descendre un peu avant que le pied ne
  // quitte le dessus (fin d'appui, dernière part ANTICIPE_DESC du cycle : les deux genoux plient) et continue pendant
  // tout le pas ; s : avancement de cette descente (0 → 1 à la pose, −1 : pas de marche) ; qa, xa, za, ya : pied posé
  // qui va descendre (qa : 0 → 1 dans cette fin d'appui ; place et hauteur prévues à la pose, comme x, z, y). Le
  // bassin descendait de 23 cm en 0,3 s, pendant le seul pas. (valeurs non validées)
  if (!out.atterrit) out.atterrit = [0, 1].map(() => ({ q: -1, x: 0, z: 0, y: 0, s: -1, qa: 0, xa: 0, za: 0, ya: 0 }));
  // pied posé qui garde sa place et son orientation (out.t donné par l'appelant), virage, penché dans le virage : le
  // corps se penche vers l'intérieur de moitié moins que l'équilibre (v × virage / g) et au plus de 0,05 rad (valeurs
  // non validées) ; out.capPieds : orientation de chaque pied (rad, comme cap)
  if (!st) out.virage = 0;
  else {
    if (!st.cont) st.phi = phase;
    else st.phi += 2 * Math.PI * cycles;
    // il repart, pieds côte à côte : le cycle reprend au milieu de l'appui d'un pied (là où sa place nominale est sous
    // le corps : il reste posé) et au milieu du pas de l'autre, qui fait un premier pas court ; pas de pied qui part et
    // se pose en deux ou trois images, ni de pied posé qui finit loin derrière
    if (st.repart) {
      let dmin = Infinity;
      for (let i = 0; i < 2; i++) {
        const uc = ((st.phi + i * Math.PI + Math.PI / 2) / (2 * Math.PI)) % 1, u = uc < 0 ? uc + 1 : uc;
        const du = (((1 - B / 2 - u) % 1) + 1) % 1; // (avance jusqu'au milieu de l'appui de ce pied)
        if (du < dmin) dmin = du;
      }
      st.phi += dmin * 2 * Math.PI;
    }
    // pied posé resté plus loin derrière que ne le dit le cycle (pas posé court dans un virage, puis pas qui
    // rallongent en sortant du virage : il finissait à 45-50 cm derrière le bassin, qui descendait de 7 cm) : le cycle
    // avance plus vite (au plus 1,4 fois), ce pied quitte le sol plus tôt et l'autre se pose plus tôt, sans saut
    // (valeurs non validées)
    if (st.cont && cycles > 0 && A0 * kvp * st.rapport > 0.08) {
      // (limite : derrière le bassin d'un demi-pas complet et 3 cm ; un pied posé court au départ, quand les pas
      // s'allongent, n'est pas concerné)
      const Ac = A0 * kvp * st.rapport, lim = Math.max(Ac, 0.9 * A0) + 0.03;
      let ret = 0;
      for (let i = 0; i < 2; i++) {
        const P = st.pieds[i];
        if (P.mode !== 0) continue;
        const uc = ((st.phi + i * Math.PI + Math.PI / 2) / (2 * Math.PI)) % 1, u = uc < 0 ? uc + 1 : uc;
        if (u < NB) continue;
        // (avancement du cycle auquel ce pied, fixe, finirait l'appui à la limite, au lieu de qn)
        const qn = (u - NB) / B, qa = 1 - (((P.x - p.x) * ux + (P.z - p.z) * uz) + lim) / (2 * Ac);
        ret = Math.max(ret, Math.min(1, qa) - qn);
      }
      if (ret > 0) st.phi += Math.min(ret * B * 2 * Math.PI, 0.4 * 2 * Math.PI * cycles);
    }
    phase = st.phi;
  }
  out.penteVirage = borne(0.5 * Math.abs(v) * out.virage / 9.81, -0.05, 0.05);
  if (!out.capPieds) out.capPieds = [cap, cap];
  for (let i = 0; i < 2; i++) {
    const s = phase + i * Math.PI;
    const uc = ((s + Math.PI / 2) / (2 * Math.PI)) % 1, u = uc < 0 ? uc + 1 : uc; // 0 → NB : pied levé ; NB → 1 : posé
    const leve = u < NB, q = leve ? u / NB : (u - NB) / B;
    let avant, th = 0, ort = 0, haut = 0, bt = 0, kd = 0; // bt : levée du talon en début de pas ; kd : marche descendue
    if (!fixe) avant = 0.3 * a * Math.sin(s);
    else if (leve) {
      // pas : de −A à +A (courbe d'Hermite), vite au milieu, en douceur au départ et à l'arrivée
      // (marche descendue, P.desc : le pied arrive au-dessus de sa place plus tôt, ancrer)
      const Pd = st && st.pieds[i].mode === 1 && st.pieds[i].desc ? st.pieds[i] : null;
      const qh = Pd ? q + (Pd.q0 + (1 - Pd.q0) * cheminDesc(Pd, q).fh - q) * borne(1 - st.arret / 0.2) : q;
      const q2 = qh * qh, q3 = q2 * qh;
      avant = A * (-(2 * q3 - 3 * q2 + 1) + pente * (q3 - 2 * q2 + qh) + (-2 * q3 + 3 * q2) + pente * (q3 - q2));
      th = q < 0.5 ? -POUSSEE + (POUSSEE + RELEVE) * lisse01(q / 0.5) : RELEVE + (ATTAQUE - RELEVE) * lisse01((q - 0.5) / 0.5);
      ort = POUSSEE * (1 - lisse01(q / 0.35)); // orteils encore pliés au décollage, redressés en l'air
      // talon qui monte derrière (genou qui plie), pied qui passe bas au milieu, jambe qui se déplie vers l'avant
      const qt = q / Q_TALON;
      bt = lev * LEV_TALON * (qt < 1 ? Math.sin(Math.PI * qt) ** 2 * (1 - 0.35 * qt) : 0); // (ajouté plus bas)
      haut = lev * LEV_PASSE * Math.sin(Math.PI * q);
    } else {
      avant = A * (1 - 2 * q); // appui : pied fixe au sol
      if (q < 0.14) th = ATTAQUE * (1 - lisse01(q / 0.14)); // talon qui touche, puis le pied se pose à plat
      else if (q > 0.5) { th = -POUSSEE * ((q - 0.5) / 0.5) ** 1.6; ort = -th; } // talon qui décolle, orteils à plat
    }
    th *= ks; ort *= ks;
    // (en marchant, les pieds se posent plus près de la ligne de marche que debout : 14 cm entre les chevilles au lieu
    // de 24 ; valeur non validée)
    out.atterrit[i].q = -1; out.atterrit[i].s = -1; out.atterrit[i].qa = 0; // (pied posé, ou levé sans pas réglé : rempli plus bas)
    const ec = ECART_PIEDS * (1 - (fixe ? SERRE_PIEDS * a * borne(A / A0) : 0)) * (1 + CH_ECART * ch + (out.ecartPlus || 0)); // (ecartPlus, facultatif : pieds écartés pendant un effort, pose-table.js)
    const cote = i === 0 ? ec : -ec; // gauche : +cote
    let x = p.x + ux * av * avant + fz * cote, z = p.z + uz * av * avant - fx * cote, yaw = cap;
    // (semelle entière sur le dessus ou en bas, pas à cheval sur le bord ; pied orienté comme il se posera : caleBord, ancrer)
    const yawB = st ? cap + borne(st.virage * ANTICIPE, -0.4, 0.4) : cap;
    const Pa = st ? st.pieds[i] : null, x0 = Pa ? Pa.x : 0, z0 = Pa ? Pa.z : 0, yaw0 = Pa ? Pa.yaw : 0; // (image précédente : plante)
    // (pied posé, ou qui rejoint l'autre à l'arrêt : sa place est cherchée à la hauteur où il est, il ne change pas de
    // côté du bord sans un vrai pas)
    if (Pa && !leve) Pa.niv = sd && st.cont ? (Pa.mode === 2 ? sd(Pa.sx, Pa.sz) : sd(Pa.x, Pa.z)) : undefined;
    const yawL = Pa && leve && st.cont ? Pa.yaw : yawB;
    if (sd && fixe && Pa && leve && (q < 0.6 || Pa.gele !== true)) {
      // (pied levé : hauteur de la pose d'après sa place nominale à la pose, centre qui avance encore du reste du pas,
      // pied à +A devant lui ; la place de cette image et la place prévue à la pose, plus bas, sont cherchées à cette
      // hauteur : elles ne sautent pas d'un côté du bord à l'autre, sauf une fois, quand la pose passe le bord)
      const dv = A + borne(rho) * proj * (1 - q) * NB * 2 * A / B; // (2A/B : avance du centre par cycle à ce pas)
      caleBord(sd, p.x + ux * av * dv + fz * cote, p.z + uz * av * dv - fx * cote, yawB, yawL, undefined, _cale);
      Pa.niv = _cale.h; Pa.gele = q >= 0.6; // (gardée à partir de 60 % du pas : pas de changement tardif)
    }
    if (Pa && !leve) Pa.gele = false;
    // (au lever du pied : descend-il une marche par un pas court, levé en milieu de pas (premier pas au redémarrage,
    // Q_DESC) ? gardé jusqu'à la pose, ancrer ; un pas entier a le temps de franchir le bord, il n'est pas changé)
    if (Pa && leve && (Pa.mode === 0 || Pa.mode === -1)) Pa.desc = !!sd && fixe && q >= Q_DESC && Pa.hs !== undefined && Pa.niv !== undefined && Pa.hs - Pa.niv > MARCHE_ANT;
    // (saut de la place nominale depuis l'image précédente, à pied et temps égaux : sens des pas, cap, longueur ; pas le
    // décalage au bord, caleBord, qui garde la semelle hors de l'arête ; ancrer)
    const Hq = A > 1e-6 ? avant / A : 0;
    if (Pa) {
      Pa.jx = undefined;
      if (leve && st.cont && Pa.pA !== undefined) {
        const avP = Pa.pA * Hq;
        Pa.jx = x - (p.x + Pa.pux * av * avP + Pa.pfz * Pa.pcote); Pa.jz = z - (p.z + Pa.puz * av * avP - Pa.pfx * Pa.pcote);
      }
      Pa.pux = ux; Pa.puz = uz; Pa.pfx = fx; Pa.pfz = fz; Pa.pA = A; Pa.pcote = cote;
    }
    if (sd && fixe) { caleBord(sd, x, z, yawB, yawL, Pa ? Pa.niv : undefined, _cale); x += _cale.dx; z += _cale.dz; }
    if (st) { ancrer(st, i, x, z, cap, leve, q, out.t, out.ecartPlus > 0 && Math.abs(v) < 0.02 ? 0 : A, rho, _pied); x = _pied.x; z = _pied.z; yaw = _pied.yaw; haut = Math.max(haut, _pied.haut); }
    // Pied levé : sa hauteur passe de celle du sol où il a quitté terre à celle du sol où il se posera, au lieu de
    // suivre le sol sous lui. Une marche (plateforme) se descend ou se monte ainsi pendant tout le pas, et le bassin
    // (posé sur le pied le plus bas) ne tombe plus de 15 cm d'une image à l'autre.
    let h = sd ? solPied(sd, x, z, yaw, false) : sol(x, z);
    if (leve && a > 0.01) {
      const r = fixe ? borne(rho) * proj : 1, LL = NB * LP;
      const arriere = r * q * LL + (avant + A) * av; // du point de départ du pied au pied
      const devant = r * (1 - q) * LL + (A - avant) * av; // du pied au point où il se posera
      // (départ : hauteur du sol sous le pied quand il s'est levé, si elle est connue ; sinon estimée)
      const Pp = st ? st.pieds[i] : null;
      const h0 = Pp && st.cont && Pp.hs !== undefined ? Pp.hs : sol(x - ux * arriere, z - uz * arriere);
      // (arrivée : place décalée comme la place nominale si la semelle y serait à cheval sur le bord : caleBord)
      let lx = x + ux * devant, lz = z + uz * devant;
      if (sd) { caleBord(sd, lx, lz, yawB, yawL, Pp ? Pp.niv : undefined, _cale); lx += _cale.dx; lz += _cale.dz; }
      const h1 = sol(lx, lz);
      // (marche montée : le pied est au-dessus du haut de la marche aux deux tiers du pas, avant d'y arriver ; le pied
      // levé, qui passe bas au milieu du pas, n'accroche pas le bord ; descente : il ne descend qu'après le bord)
      // (marche descendue, P.desc : il ne descend qu'une fois au-dessus de sa place, cheminDesc)
      // (chemin suivi en entier même en marchant lentement : le pied ne suit pas le sol du bas sous lui avant d'y être)
      const kdsc = Pp && Pp.desc && Pp.mode === 1 ? borne(1 - st.arret / 0.2) : 0;
      const kh = h1 > h0 ? lisse01(q / 0.65) : lisse01(q) + (kdsc ? (cheminDesc(Pp, q).fv - lisse01(q)) * kdsc : 0);
      h += (h0 + (h1 - h0) * kh - h) * (Math.min(1, a * 2) + (1 - Math.min(1, a * 2)) * kdsc);
      // (marche descendue : talon moins levé, sinon le pied tombe ensuite de la levée et de la marche à la fois, et le
      // bassin avec lui ; valeur non validée)
      kd = borne((h0 - h1) / 0.12);
      // (au-dessus du bord tant qu'il ne l'a pas franchi ; devant : jusqu'à la place de la pose, décalée s'il le faut,
      // caleBord : un pied qui se pose en bas, au pied de la marche, ne reste pas levé au-dessus du dessus)
      if (sd) h = Math.max(h, solPied(sd, x, z, yaw, true, ux, uz, Math.max(0, Math.min(devant, (lx - x) * ux + (lz - z) * uz)), arriere));
      // (sol adouci, DR1500-U : le pied qui descend une marche reste au-dessus tant que sa semelle y est ; il passait 13 à
      // 15 cm sous le dessus, à travers)
      else if (st && rho > 0.4 && h0 - h1 > 0.08) h = Math.max(h, solPied(sol, x, z, yaw, false));
      if (fixe) {
        // (talon qui attaque, pointe levée de ATTAQUE × ks : la cheville est un peu plus haute et un peu en arrière)
        const ta = ATTAQUE * ks, dfa = TALON * Math.cos(ta) - CHEVILLE * Math.sin(ta) - TALON, at = out.atterrit[i];
        at.q = q; at.y = h1 + TALON * Math.sin(ta) + CHEVILLE * Math.cos(ta);
        at.x = ux * av * A + fz * cote + fx * dfa; at.z = uz * av * A - fx * cote + fz * dfa;
        if (st && sd && h0 - h1 > MARCHE_ANT) at.s = (ANTICIPE_DESC + q * NB) / (ANTICIPE_DESC + NB);
      }
    } else if (st && sd && !leve && u > 1 - ANTICIPE_DESC && A > 0.05) {
      // (pied posé en fin d'appui : là où il se posera, s'il va descendre une marche ; centre qui avance encore de la
      // fin de cet appui et de tout le pas, pied qui finit à +A devant lui)
      const r = borne(rho) * proj, dv = A + r * (NB + (1 - q) * B) * 2 * A / B;
      let lx = p.x + ux * av * dv + fz * cote, lz = p.z + uz * av * dv - fx * cote;
      caleBord(sd, lx, lz, yawB, yawB, undefined, _cale); lx += _cale.dx; lz += _cale.dz;
      const h1 = sd(lx, lz);
      if (h - h1 > MARCHE_ANT) {
        const ta = ATTAQUE * ks, dfa = TALON * Math.cos(ta) - CHEVILLE * Math.sin(ta) - TALON, at = out.atterrit[i];
        at.qa = (u - 1 + ANTICIPE_DESC) / ANTICIPE_DESC; at.s = at.qa * ANTICIPE_DESC / (ANTICIPE_DESC + NB);
        at.ya = h1 + TALON * Math.sin(ta) + CHEVILLE * Math.cos(ta);
        at.xa = ux * av * A + fz * cote + fx * dfa; at.za = uz * av * A - fx * cote + fz * dfa;
      }
    }
    if (st && !leve) st.pieds[i].hs = h; // (sol sous le pied posé : départ de son prochain pas)
    haut += bt * (1 - 0.5 * kd);
    // cheville d'un pied incliné de th (pointe levée : il pivote sur le bord du talon ; talon levé : sur la plante)
    let df = 0, dh = CHEVILLE;
    if (th > 0) { df = TALON * Math.cos(th) - CHEVILLE * Math.sin(th) - TALON; dh = TALON * Math.sin(th) + CHEVILLE * Math.cos(th); }
    else if (th < 0) {
      const al = -th, y0 = CHEVILLE - H_PLANTE;
      df = PLANTE - PLANTE * Math.cos(al) + y0 * Math.sin(al); dh = H_PLANTE + PLANTE * Math.sin(al) + y0 * Math.cos(al);
    }
    if (!fixe) haut = lev * Math.max(0, Math.cos(s));
    let yp = h + dh + haut;
    // pied levé qui descend ou monte une marche (plateforme) : il descend au plus de V_DESCENTE m/s et monte au plus de
    // V_MONTEE m/s (le bord franchi, il ne tombe pas de 20 cm d'une image à l'autre ; près du bord, il ne bondit pas
    // dessus dès qu'il quitte le sol ; valeurs non validées)
    if (st) {
      const P = st.pieds[i];
      // (out.vMontee : montée plus lente demandée par l'appelant, facultative ; STM : pas qui monte sur la plateforme)
      // (out.vDescente : de même, descente plus lente ; STM : il quitte la plateforme à côté du tube plein)
      // (près du sol, il ralentit : il s'arrête à la hauteur de la pose sans s'enfoncer, suivre)
      const vDesc = Math.min(out.vDescente || V_DESCENTE, 0.4 + Math.sqrt(1.4 * ACC_LEVE * Math.max(0, (P.hy || 0) - Math.min(yp, h + dh))));
      if (leve && st.dt > 0 && P.hy !== undefined) yp = Math.min(Math.max(yp, P.hy - vDesc * st.dt), P.hy + (out.vMontee || V_MONTEE) * st.dt);
      P.hy = yp;
    }
    // Plante du pied levé pas plus vite que V_PLANTE (m/s, en tout sens : avance, rotation du pied, levée, déroulé) :
    // dans un virage serré, la cadence des pas monte (un pas pour 45° environ, TOUR_PAS) et le pas dure moins de 0,3 s ;
    // la cheville, limitée seule à V_PIED à l'horizontale, montait en même temps de 5 à 7 cm et le pied tournait et se
    // remettait à plat : la plante sautait de 16 cm d'une image à l'autre. Au-delà, tout le pied (place, orientation,
    // hauteur, inclinaison) ne fait que la part permise du chemin de cette image ; il rattrape ensuite sa place (ancrer)
    // ou se pose un peu en deçà. (valeur non validée)
    if (st) {
      const fb = PLANTE * Math.cos(th) + (CHEVILLE - H_PLANTE) * Math.sin(th), yb = PLANTE * Math.sin(th) - (CHEVILLE - H_PLANTE) * Math.cos(th);
      let bx = x + Math.sin(yaw) * (df + fb), by = yp + yb, bz = z + Math.cos(yaw) * (df + fb);
      if (leve && st.dt > 0 && Pa.bx !== undefined) {
        const e = Math.hypot(bx - Pa.bx, by - Pa.by, bz - Pa.bz), max = V_PLANTE * st.dt;
        if (e > max) {
          const k = max / e;
          x = x0 + (x - x0) * k; z = z0 + (z - z0) * k; yaw = yaw0 + angleRamene(yaw - yaw0) * k;
          th = Pa.th + (th - Pa.th) * k; yp = Pa.by0 + (yp - Pa.by0) * k;
          df = 0;
          if (th > 0) df = TALON * Math.cos(th) - CHEVILLE * Math.sin(th) - TALON;
          else if (th < 0) df = PLANTE - PLANTE * Math.cos(-th) + (CHEVILLE - H_PLANTE) * Math.sin(-th);
          Pa.x = x; Pa.z = z; Pa.yaw = yaw; Pa.hy = yp;
          const fk = PLANTE * Math.cos(th) + (CHEVILLE - H_PLANTE) * Math.sin(th);
          bx = x + Math.sin(yaw) * (df + fk); by = yp + PLANTE * Math.sin(th) - (CHEVILLE - H_PLANTE) * Math.cos(th); bz = z + Math.cos(yaw) * (df + fk);
        }
      }
      // (sans à-coup : levé, il se pose là où il est arrivé ; posé, il finit de rejoindre sa place en quelques images)
      if (st.dt > 0 || !st.cont) {
        suiviSuivant(Pa.s); suiviSuivant(Pa.h); suiviSuivant(Pa.r);
        const dtp = st.cont ? st.dt : -1;
        suivre(Pa.s, _w.set(x, 0, z), dtp, ACC_PIED); suivre(Pa.h, _w.set(0, yp, 0), dtp, ACC_LEVE); suivre(Pa.r, _w.set(th, ort, 0), dtp, ACC_ROULE);
      }
      if (Math.abs(x - Pa.s.x.x) + Math.abs(yp - Pa.h.x.y) + Math.abs(z - Pa.s.x.z) + Math.abs(th - Pa.r.x.x) > 1e-6) {
        x = Pa.s.x.x; yp = Pa.h.x.y; z = Pa.s.x.z; th = Pa.r.x.x; ort = Pa.r.x.y;
        // (jamais sous le sol qui est sous lui : arrivé au sol, ou encore au-dessus du bord d'une marche, il s'arrête ;
        // sol qui monte sous un pied déjà trop bas : il remonte en quelques images)
        const bas = (sd ? solPied(sd, x, z, yaw, false) : sol(x, z)) + (th >= 0 ? TALON * Math.sin(th) + CHEVILLE * Math.cos(th) : H_PLANTE + PLANTE * Math.sin(-th) + (CHEVILLE - H_PLANTE) * Math.cos(th));
        if (yp < bas) { yp = Pa.h.x.y = Pa.by0 >= bas - 0.005 ? bas : Math.min(bas, yp + 0.015); if (Pa.h.v.y < 0) Pa.h.v.y = 0; }
        if (Pa.mode === 1) { Pa.x = x; Pa.z = z; Pa.hy = yp; }
        df = 0;
        if (th > 0) df = TALON * Math.cos(th) - CHEVILLE * Math.sin(th) - TALON;
        else if (th < 0) df = PLANTE - PLANTE * Math.cos(-th) + (CHEVILLE - H_PLANTE) * Math.sin(-th);
        const fk = PLANTE * Math.cos(th) + (CHEVILLE - H_PLANTE) * Math.sin(th);
        bx = x + Math.sin(yaw) * (df + fk); by = yp + PLANTE * Math.sin(th) - (CHEVILLE - H_PLANTE) * Math.cos(th); bz = z + Math.cos(yaw) * (df + fk);
      }
      Pa.bx = bx; Pa.by = by; Pa.bz = bz; Pa.th = th; Pa.by0 = yp;
    }
    out.pieds[i].set(x + Math.sin(yaw) * df, yp, z + Math.cos(yaw) * df);
    out.roule[i] = th; out.orteils[i] = ort; out.capPieds[i] = yaw;
    // flexion permise au genou de cette jambe (c : part du cycle depuis l'attaque de son talon) : amorti en début
    // d'appui, presque tendu ailleurs (jambe levée : elle n'est limitée qu'à sa longueur)
    const c = leve ? B + u : u - NB;
    // (fin d'appui : le genou arrière plie de plus en plus jusqu'au décollage des orteils, ≈ 35° pour un pas complet,
    // moins pour un pas court où le pied arrière reste sous le corps : il ne retient plus le bassin au double appui ;
    // jambe levée : tendue, elle n'est limitée qu'à sa longueur)
    out.genou[i] = GENOU_TENDU + (c < FIN_AMORTI ? (GENOU_AMORTI - GENOU_TENDU) * Math.sin(Math.PI * c / FIN_AMORTI) ** 2 : 0)
      + (!leve ? (GENOU_REPLI - GENOU_TENDU) * borne(A / A0) * lisse01((c - REPLI[0]) / (REPLI[1] - REPLI[0])) : 0);
    out.cycle[i] = c;
    if (i === 0) out.bascule = Math.cos(2 * Math.PI * (c - PIC_BASCULE)); // + : hanche gauche plus haute
  }
  // centre du bassin : sur p (il avance à vitesse régulière), pas au milieu des pieds (avec le pied posé fixe, le milieu
  // des pieds avance par à-coups : le bassin, les mains et la tête allaient de 0,25 à 1,4 fois la vitesse de marche)
  if (out.centre) out.centre.set(p.x, 0, p.z);
  // Bassin : au plus bas pendant le double appui, au plus haut au milieu de l'appui (genoux un peu fléchis en marchant) ;
  // il se porte de 1,5 cm vers le pied posé et tourne de 4° avec la jambe qui avance (les épaules tournent en sens
  // inverse, poser) ; phase : celle des bras (bras gauche le plus en arrière quand le talon gauche touche)
  const kb = fixe ? a * borne(A / A0) : a;
  out.phase = phase + Math.PI * (2 * B - 1);
  // (les jambes, qui ne s'étirent pas au-delà de leur longueur, font déjà descendre le bassin au double appui : 1 cm
  // de plus seulement, sinon il marche accroupi)
  // (pied posé fixe : le bassin est posé par le genou d'appui, poser ; plus de balancement ajouté)
  out.bob = fixe ? 0 : -0.025 * a * Math.sin(phase + Math.PI * (B - 0.5)) ** 2;
  out.kgenou = fixe ? borne(A / A0) : 0; // part du genou d'appui dans la hauteur du bassin (0 : debout, ancien calcul)
  out.bascule *= fixe ? BASCULE * kb * ks * (1 - CH_BASCULE * ch) : 0; // (rad, + : hanche gauche plus haute)
  out.marche = fixe ? kb : 0; // (tronc un peu penché vers l'avant en marchant)
  out.lateral = fixe ? 0.015 * kb * Math.sin(phase + Math.PI * (B - 1)) : 0; // + : vers la gauche
  out.lacet = fixe ? -0.07 * kb * ks * (1 - CH_LACET * ch) * Math.cos(out.phase - Math.PI / 2) : 0;
  out.ampleur = fixe ? a * LP / LONG_PAS : a; // (pas plus courts : bras balancés d'autant moins, à la même vitesse)
  if (st) out.ampleur *= st.rapport * st.rapport; // (pas réglés sur la rotation, plus fréquents : bras balancés bien moins)
  return out;
}

/**
 * Équipe attendue pendant le chargement de la simulation : le foreur et l'aide-foreur sont à leur place dès la première
 * image (avant, ils apparaissaient plusieurs secondes après, foreuse déjà en marche). Rend { compiler, attendre } :
 * compiler (scene.js preparer) va à creerPersonnage ; il ne sert plus qu'à un modèle en retard, car la préparation de la
 * scène, juste après charger(), compile celui qui est déjà là. attendre(...gens) finit quand leurs modèles sont là ou ont
 * échoué (fichier manquant, hors ligne) ; réseau bloqué : au plus `max` secondes, puis la simulation s'ouvre sans eux.
 */
export function equipeAttendue(compiler, max = 60) {
  let tard = false;
  return {
    compiler: compiler && ((o) => (tard ? compiler(o) : null)),
    async attendre(...gens) {
      let minuterie = 0;
      await Promise.race([Promise.all(gens.map((g) => g.pret)), new Promise((r) => { minuterie = setTimeout(r, max * 1000); })]);
      clearTimeout(minuterie);
      tard = true;
    },
  };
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
  const origine = V(), qCap = Q(), qCapI = Q(), qBassin = Q(); // qBassin : bascule du bassin (repère du modèle)
  const versModele = (v, out) => out.copy(v).sub(origine).applyQuaternion(qCapI).multiply(SI);
  const versParent = (v, out) => out.copy(v).multiply(S).applyQuaternion(qCap).add(origine);

  // articulations (repère du parent)
  const J = {
    bassin: V(), cou: V(), tete: V(),
    hanche: [V(), V()], genou: [V(), V()], cheville: [V(), V()],
    epaule: [V(), V()], coude: [V(), V()], poignet: [V(), V()], doigts: [V(), V()],
    vise: [V(), V()], // point visé par chaque poignet (main posée en partie : entre le bras au repos et la cible)
    descente: 0, // (m) bassin plus bas qu'avec les jambes tendues
    // par bras (°) : angle intérieur du coude (180 : tendu), élévation du bras par rapport au tronc (0 : le long du
    // corps), écart sur le côté (+ : vers l'extérieur), extension vers l'arrière (+), pli du poignet ; gene : profondeur
    // (m) dont le bras ou la main entre dans le tronc, la cuisse ou la tête
    bras: [0, 1].map(() => ({ coude: 0, elevation: 0, ecart: 0, arriere: 0, poignet: 0, gene: 0 })),
  };
  objet.userData.articulations = J;
  const f = V(), g = V(), uT = V(), avT = V(), gT = V(), fH = V(), gH = V(), milieu = V(), pole = V(), ep0 = V(), cible = V();
  const u1 = V(), u2 = V();
  const hA = V(), hP = V(); // main libre : axe de la main, paume
  const gp = V(), ga = V(), fa = V(), a1 = V(), a2 = V(), p1 = V(), w2 = V(), qg = Q();
  let derniere = null;
  // état gardé d'une image à l'autre (lecture continue) : côté de la prise de chaque main, regard lissé
  const cote = [0, 0];
  // (y : lacet de la tête par rapport au cap, h : montée, chacun en trois filtres ; tr : part du thorax ; appr : part du regard
  // prise par la main qui va prendre quelque chose ; *0 : à l'instant précédent distinct ; sondes : objet.userData.vue)
  const main0 = () => ({ k: 0, k0: 0, w: 0, w0: 0, P: V() });
  const vue = { t: null, dt: -1, y: [0, 0, 0], y0: [0, 0, 0], h: [0, 0, 0], h0: [0, 0, 0], tr: 0, tr0: 0, roulis: 0, cap: 0, cap0: 0, P: V(), P0: V(), appr: [main0(), main0()], tourne: 0, monte: 0 };
  const graine = [...nom].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 7); // (chacun ses petits mouvements)
  objet.userData.vue = vue;
  objet.userData.cote = cote; // (sondes d'essai : côté de la prise de chaque main)
  const monte = { t: null, dt: -1, y: null, base: null }; // hauteur du bassin à l'image précédente
  const qMain = [Q(), Q()], kpPrec = [0, 0], lache = [false, false]; // orientation et part de la prise de chaque main
  // bras libre (balancé, ou qui rejoint, qui quitte une cible), dans le repère du parent, à l'image précédente : poignet
  // (p), orientation de la main (q), bout des doigts (d), coude (c) ; *0 : à l'instant précédent distinct, pour qu'une
  // pose redemandée au même instant donne le même résultat ; vitesses bornées en lecture continue (poser)
  const libre = {
    t: null, dt: -1, p: [V(), V()], p0: [V(), V()], q: [Q(), Q()], q0: [Q(), Q()], d: [V(), V()], d0: [V(), V()],
    c: [V(), V()], c0: [V(), V()], ok: [false, false], ok0: [false, false], kc: [false, false], kc0: [false, false],
  };
  // (distance au point de référence ref du bout des doigts, main d'orientation q (repère du parent), poignet wP
  // (repère du parent), bout des doigts à off du poignet (repère du modèle, main au repos))
  const boutDoigts = (q, off, wP, ref) =>
    _v.copy(off).applyQuaternion(_q4.copy(qCapI).multiply(q)).multiply(S).applyQuaternion(qCap).add(wP).distanceTo(ref);
  // (distance au point de référence ref du coude tourné de l'angle a autour de l'axe ax, coude à rel de l'épaule Sh,
  // repère du modèle)
  const coudeTourne = (a, ax, rel, Sh, ref) =>
    versParent(a2.copy(rel).applyQuaternion(_q4.setFromAxisAngle(ax, a)).add(Sh), a2).distanceTo(ref);
  // --- bras naturel : coude choisi autour de l'axe épaule → poignet (poser, brasNaturel)
  const nat = { phi: [NaN, NaN], phi0: [NaN, NaN] }; // angle du coude à cette image, à la précédente
  const natR = V(), natS = V(), natE = V(), natP = V(), natL = V(), natF = V(), natH = V(), genouN = [V(), V()], hancheN = [V(), V()];
  const natQ = Q();
  /** Profondeur (m) dont une boule (centre X, rayon r, repère du modèle) entre dans le tronc. */
  function dansTronc(X, r) {
    let prof = 0;
    for (let b = 0; b < BANDES.length; b++) {
      const n = BANDES[b][0], y0 = b ? BANDES[b - 1][1] : 0.86, y1 = BANDES[b][1];
      natL.subVectors(X, b ? P[n] : R.pelvis).applyQuaternion(natQ.copy(b ? D[n] : qBassin).invert()).add(R[n]);
      if (natL.y < y0 - 0.005 || natL.y > y1 + 0.005) continue;
      let k = 0;
      while (k < COUPES.length - 2 && natL.y > COUPES[k + 1][0]) k++;
      const A = COUPES[k], Z = COUPES[k + 1], w = borne((natL.y - A[0]) / (Z[0] - A[0]));
      const hx = A[1] + (Z[1] - A[1]) * w + r, zc = A[2] + (Z[2] - A[2]) * w, hz = A[3] + (Z[3] - A[3]) * w + r;
      const q = Math.hypot(natL.x / hx, (natL.z - zc) / hz);
      if (q < 1) prof = Math.max(prof, q < 0.05 ? hz : (1 / q - 1) * Math.hypot(natL.x, natL.z - zc));
    }
    return prof;
  }
  /** Même chose, avec la tête et la cuisse du côté i. */
  function dansCorps(X, r, i) {
    let prof = dansTronc(X, r);
    natP.copy(P.neck_01).addScaledVector(uT, 0.2).addScaledVector(avT, 0.03);
    prof = Math.max(prof, r + R_TETE - natP.distanceTo(X));
    natL.subVectors(genouN[i], hancheN[i]); const L2 = natL.lengthSq(), t = borne(natP.subVectors(X, hancheN[i]).dot(natL) / L2, 0.15, 1);
    return Math.max(prof, r + R_CUISSE - natP.addScaledVector(natL, -t).length());
  }
  /** Profondeur dont le bras entre dans ce que la main tient (tube : ligne par gp, direction ga, repère du modèle). */
  function dansTube(S0, E, W) {
    let prof = 0;
    for (let j = 2; j <= 14; j++) {
      const r = (j <= 8 ? R_BRAS : R_AVANT) + R_TUBE_N;
      natF.lerpVectors(j <= 8 ? S0 : E, j <= 8 ? E : W, j <= 8 ? j / 8 : (j - 8) / 7).sub(gp);
      prof = Math.max(prof, r - natF.addScaledVector(ga, -natF.dot(ga)).length());
    }
    return prof;
  }
  /** Profondeur dont le bras (épaule S, coude E, poignet W, repère du modèle ; à partir du tiers du bras) entre dans le corps. */
  function geneBras(S0, E, W, i) {
    let prof = 0;
    for (let j = 3; j <= 7; j++) prof = Math.max(prof, dansCorps(natF.lerpVectors(S0, E, j / 8), R_BRAS, i));
    for (let j = 0; j <= 6; j++) prof = Math.max(prof, dansCorps(natF.lerpVectors(E, W, j / 6), R_AVANT, i));
    return prof;
  }
  /** Cuisses de cette image (les jambes ne sont posées qu'après les bras). */
  function cuissesN(e, capM, capPieds) {
    for (let i = 0; i < 2; i++) {
      const c = C[i], s = i === 0 ? 1 : -1, ap = capPieds ? 0.65 * borne(angleRamene(capPieds[i] - capM), -1.2, 1.2) : 0, ca = Math.cos(ap), sa = Math.sin(ap);
      hancheN[i].subVectors(R['thigh' + c], R.pelvis).applyQuaternion(qBassin).add(R.pelvis);
      ik2(hancheN[i], versModele(e.pieds[i], natE), L.cuisse[i], L.jambe[i], natS.set(s * 0.12 * ca + sa, 0, -s * 0.12 * sa + ca), genouN[i], natP);
    }
  }
  /** Axe de la main (poignet → doigts, dans a) et paume (dans p) d'une prise donnée par prendrePar, poignet en W (repère du
   *  modèle). Faux si la prise n'en donne pas. */
  function mainPar(pr, W, a, p) {
    if (!pr || !pr.doigts || !(pr.part > 0)) return false;
    const bi = pr.biais || 0, ph = Math.atan2(Math.sin(PHI), Math.cos(PHI) * Math.cos(bi));
    ga.copy(pr.axe).applyQuaternion(qCapI).multiply(SI).normalize();
    a.subVectors(versModele(pr.point, natL), W); a.addScaledVector(ga, -a.dot(ga));
    if (a.lengthSq() < 1e-8) return false;
    a.normalize(); p.crossVectors(ga, a);
    natL.copy(pr.doigts).applyQuaternion(qCapI).multiply(SI);
    const sg = p.dot(natL) >= 0 ? 1 : -1, cs = Math.cos(ph), sn = Math.sin(ph);
    natP.copy(a);
    a.multiplyScalar(cs).addScaledVector(p, sg * sn); // perpendiculaire au tube
    p.multiplyScalar(-sg * cs).addScaledVector(natP, sn);
    a.multiplyScalar(Math.cos(bi)).addScaledVector(ga, Math.sin(bi));
    return true;
  }
  /** Coude naturel du bras i : après ik2 (axe _d, côté du pli _n, coude El), tourne le coude autour de l'axe épaule →
   *  poignet vers le moindre coût (part w ; le reste : côté du pli habituel). Renvoie la rotation faite. */
  function coudeNaturel(i, s, Sh, El, Wr, pr, w, suivi) {
    // direction de référence (angle 0) : vers le bas et l'arrière, perpendiculaire à l'axe
    natR.copy(uT).negate().sub(avT); natR.addScaledVector(_d, -natR.dot(_d)).normalize();
    natS.crossVectors(_d, natR); // (angle π/2)
    const h = _e.subVectors(El, Sh).dot(_d), ry = Math.sqrt(Math.max(0, _e.lengthSq() - h * h));
    const phi1 = Math.atan2(_n.dot(natS), _n.dot(natR)); // côté du pli habituel
    const prec = suivi ? nat.phi0[i] : NaN;
    const main = mainPar(pr, Wr, hA, hP);
    if (main) versModele(pr.point, gp); // (axe : ga, écrit par mainPar)
    const place = (phi, out) => out.copy(Sh).addScaledVector(_d, h).addScaledVector(natR, ry * Math.cos(phi)).addScaledVector(natS, ry * Math.sin(phi));
    const cout = (phi) => {
      place(phi, natE);
      _c.subVectors(natE, Sh).normalize();
      const bas = -_c.dot(uT), dehors = s * _c.dot(gT), devantB = _c.dot(avT);
      const ec = Math.asin(borne(dehors, -1, 1)), arr = Math.atan2(-devantB, Math.max(0.05, bas));
      let v = C_BAS * (1 - bas) + C_ECART * Math.max(0, ec - ECART_LIBRE) ** 2 + 0.3 * Math.max(0, ec) ** 2 + C_SERRE * Math.max(0, -ec) ** 2 + C_ARRIERE * Math.max(0, arr - ARRIERE_LIBRE) ** 2 + 0.15 * Math.max(0, arr) ** 2;
      if (main) v += pr.part * C_POIGNET * Math.max(0, Math.acos(borne(_c.subVectors(Wr, natE).normalize().dot(hA), -1, 1)) - PLI_POIGNET) ** 2;
      if (!Number.isNaN(prec)) v += C_SUITE * angleRamene(phi - prec) ** 2;
      return v + C_GENE * (geneBras(Sh, natE, Wr, i) + (main ? pr.part * dansTube(Sh, natE, Wr) : 0));
    };
    let best = phi1, cb = Infinity;
    for (let j = 0; j < N_COUDE; j++) { const a = (2 * Math.PI * j) / N_COUDE, v = cout(a); if (v < cb) { cb = v; best = a; } }
    for (let pas = Math.PI / N_COUDE; pas > 0.004; pas /= 2) { // affinage
      const va = cout(best - pas), vb = cout(best + pas);
      if (va < cb && va <= vb) { cb = va; best -= pas; } else if (vb < cb) { cb = vb; best += pas; }
    }
    let phi = phi1 + w * angleRamene(best - phi1);
    if (!Number.isNaN(prec)) { const m = V_COUDE * libre.dt; phi = prec + borne(angleRamene(phi - prec), -m, m); }
    nat.phi[i] = phi;
    place(phi, El);
    _n.copy(natR).multiplyScalar(Math.cos(phi)).addScaledVector(natS, Math.sin(phi));
  }
  const roule = { lacet: 0, th: [0, 0], ort: [0, 0] }; // pieds qui déroulent en marchant (allure)
  // bassin, tronc (torsion, penché, roulis) et poignets sans à-coup en lecture continue (suivre) ; part de la prise de
  // chaque main (une main qui trouve ou quitte ce qu'elle tient tourne en un cinquième de seconde, pas en une image)
  const sansSaut = { t: null, dt: -1, bassin: suivi(), tronc: suivi(), mains: [suivi(), suivi()], coudes: [suivi(), suivi()], genoux: [suivi(), suivi()], kp: [0, 0], kp0: [0, 0], vc: [0, 0], vc0: [0, 0], av: [0, 0], av0: [0, 0], qm: [new THREE.Quaternion(), new THREE.Quaternion()], qm0: [new THREE.Quaternion(), new THREE.Quaternion()], qmOk: [false, false], prises: [0, 1].map(() => ({ point: V(), axe: V() })) };
  const hauteurPose = [0, 0], posee = [false, false]; // bassin que permettra chaque jambe levée à sa pose (poser)
  const departDesc = [NaN, NaN]; // bassin au début de la descente d'une marche par chaque jambe (poser, allure : at.s)
  const capPied = [0, 0]; // orientation de chaque pied par rapport au cap (allure : le pied posé ne tourne pas au sol)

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
    for (const n of [...POSES, 'foot_l', 'foot_r', 'pelvis']) parents[n] = os[n].parent.name;
    for (const n of ['ball_l', 'ball_r']) if (os[n]) parents[n] = os[n].parent.name;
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
    // bassin : orientation du repos, incliné de la bascule en marchant (le modèle est tourné du cap) ; le tronc, dont
    // les orientations D sont dans le repère du modèle, reste droit
    const qp = (QP.pelvis || (QP.pelvis = Q())).copy(qBassin).multiply(RQ.pelvis);
    os.pelvis.quaternion.copy(RQ[parents.pelvis]).invert().multiply(qp);
    for (const n of POSES) {
      const q = QP[n] || (QP[n] = Q());
      q.copy(D[n]).multiply(RQ[n]);
      os[n].quaternion.copy(QP[parents[n]]).invert().multiply(q);
    }
    // pieds : à plat, ou inclinés autour de l'axe gauche-droite (talon qui touche, talon qui décolle) ; orteils pliés
    // pour rester à plat au sol quand le talon se lève ; ni l'un ni l'autre ne tourne avec le bassin
    for (let i = 0; i < 2; i++) {
      const c = C[i], ft = 'foot' + c, bl = 'ball' + c;
      _q2.setFromAxisAngle(HAUT, -roule.lacet + capPied[i]);
      QP[ft] = (QP[ft] || Q()).copy(_q2).multiply(_q.setFromAxisAngle(AXE_X, -roule.th[i])).multiply(RQ[ft]);
      os[ft].quaternion.copy(QP[parents[ft]]).invert().multiply(QP[ft]);
      if (!os[bl] || parents[bl] !== ft) continue;
      _q3.copy(_q2).multiply(_q.setFromAxisAngle(AXE_X, -(roule.th[i] + roule.ort[i]))).multiply(RQ[bl]);
      os[bl].quaternion.copy(QP[ft]).invert().multiply(_q3);
    }
    for (const t of av.torsions) t.b.quaternion.copy(_q.setFromAxisAngle(t.axe, torsion[t.i] * t.part)).multiply(t.repos);
    for (const { b, c } of av.correcteurs) { // orientation : D à mi-chemin entre clavicule et bras, × repos (parent : le bras)
      _q.slerpQuaternions(D['clavicle' + c], D['upperarm' + c], 0.5).multiply(RQ[b.name]);
      b.quaternion.copy(QP['upperarm' + c]).invert().multiply(_q);
    }
    for (const d of av.doigts) d.b.quaternion.copy(_q.setFromAxisAngle(d.axe, d.angle * serre[d.i])).multiply(d.repos);
  }

  /** Attente debout (immobile, mains libres, pas assis) : le poids passe d'une jambe à l'autre, à intervalles irréguliers
   *  (appui, regard-vivant.js), le bassin penche du côté de la jambe libre, dont le genou plie, et tourne un peu ; le tout en
   *  fonction du temps (souffle), sans hasard ; la part de l'attente suit en douceur (≈ 0,8 s) l'arrêt, le départ, les
   *  mains qui prennent ou lâchent. Arrêté mains occupées, il reste un petit balancement de quelques millimètres. Les pieds ne
   *  bougent pas. x, z : déport du bassin vers la gauche, vers l'avant (m) ; roulis, lacet : du bassin ; tourne : du thorax (rad). */
  const attente = { t: null, k: 0, x: 0, z: 0, roulis: 0, lacet: 0, tourne: 0 };
  // corps appris : entrées, réponse, part (0 → 1) et suivi sans à-coup (déport du bassin, sa rotation, le tronc)
  const appris = { pieds: [0, 0, 0, 0], mains: [[0, 0, 0], [0, 0, 0]], f: [0, 0], o: new Float32Array(11), w: 0, dep: suivi(), rot: suivi(), t: null };
  objet.userData.appris = appris;
  const L_J = (L.cuisse[0] + L.jambe[0]) * S.y, H_EP = (R.upperarm_l.y - R.foot_l.y) * S.y, H_HA = 0.98 * L_J;
  const L_B = 1.07 * (L.bras[0] + L.avantBras[0]) * S.y; // (longueur de bras comptée comme dans l'apprentissage)
  function calculAppris(e, poids, marche) {
    const A = appris, [pg, pd] = e.pieds;
    let k = 0;
    for (let i = 0; i < 2; i++) { A.f[i] = e.mains[i] ? borne(poids[i]) : 0; k = Math.max(k, A.f[i]); }
    A.w = e.assis ? 0 : reglageAppris.part * (e.appris ?? 1) * (1 - lisse01(marche)) * lisse01(k);
    if (A.w <= 0) return 0;
    const mx = (pg.x + pd.x) / 2, mz = (pg.z + pd.z) / 2, y0 = Math.min(pg.y, pd.y);
    const ecart = (v, q) => (v.x - mx) * q.x + (v.z - mz) * q.z;
    A.pieds[0] = (ecart(pg, g) - ecart(pd, g)) / L_J; A.pieds[1] = (ecart(pg, f) - ecart(pd, f)) / L_J;
    A.pieds[2] = (pg.y - pd.y) / L_J; A.pieds[3] = 0.12;
    for (let i = 0; i < 2; i++) {
      const m = e.mains[i], r = A.mains[i];
      if (!A.f[i]) { r[0] = r[1] = r[2] = 0; continue; }
      const h = m.y - y0;
      r[0] = ecart(m, g) / L_B; r[1] = h < H_HA ? h / H_HA : 1 + (h - H_HA) / (H_EP - H_HA); r[2] = ecart(m, f) / L_B;
    }
    corpsAppris(A.pieds, A.mains, A.f, A.o);
    return A.w;
  }
  function attenteDebout(e, bal) {
    let but = 0;
    if (bal && !e.assis && e.souffle !== undefined) {
      const ec = Math.hypot(e.pieds[0].x - e.pieds[1].x, e.pieds[0].z - e.pieds[1].z);
      but = borne((0.55 - ec) / 0.1) * borne(1 - (Math.abs(e.pieds[0].y - e.pieds[1].y) - 0.02) / 0.03) * borne(1 - 4 * (bal.marche || 0)) * borne(1 - 4 * (bal.ampleur || 0)) * borne(1 - Math.abs(bal.virage || 0) / 0.3);
      for (let i = 0; i < 2; i++) if (e.mains[i]) but *= 1 - borne((e.poids || UN)[i]);
    }
    const dt = attente.t === null || e.souffle === undefined ? -1 : e.souffle - attente.t;
    if (dt > 0 && dt < 0.25) attente.k += (but - attente.k) * (1 - Math.exp(-dt / 0.8));
    else if (dt !== 0) attente.k = but;
    if (e.souffle !== undefined) attente.t = e.souffle;
    attente.x = attente.z = attente.roulis = attente.lacet = attente.tourne = 0;
    if (e.souffle === undefined || e.assis || !bal) return;
    const u = e.souffle, k = attente.k, a = k > 0 ? appui(u, graine) : 0;
    const m = (1 - borne(2 * (bal.marche || 0))) * (0.6 + 0.4 * k); // (petit balancement, même mains occupées)
    attente.x = k * ATTENTE_DEPORT * a + 0.0035 * m * bruit(0.6 * u, graine + 1);
    attente.z = 0.009 * k * bruit(0.31 * u, graine + 2) + 0.004 * m * bruit(0.5 * u, graine + 3);
    attente.roulis = k * ATTENTE_PENCHE * a; // (+ : hanche gauche plus haute, le poids à gauche)
    attente.lacet = k * (0.03 * bruit(0.21 * u, graine + 4) - 0.025 * a);
    attente.tourne = k * 0.035 * bruit(0.27 * u, graine + 5) - 0.6 * attente.lacet;
  }

  /**
   * Regard. La tête va vers le point regardé (e.regard) comme chez une vraie personne : départ doux, pointe au milieu, 0,5 s
   * environ quelle que soit l'ampleur ; le haut du tronc suit (PART_THORAX), les yeux font le reste vers le bas. Quand une
   * main part prendre quelque chose (son poids monte, ou sa prise est loin devant elle), la tête va d'abord à cette prise et y
   * reste un instant après le contact ; l'appelant peut la donner d'avance (e.prochain : [{ P, k }, { P, k }], k de 0 à 1), sinon
   * c'est la cible de la main en chemin. Mains occupées, sur place : il regarde tour à tour son travail et chacune de ses
   * mains ; en attendant : de petits coups d'œil autour. Écrit dans vue : tourne, monte, roulis (tête), tr (thorax).
   */
  const _yeux = V(), _pv = V();
  const versPoint = (p, th, out) => { // direction d'un point : a, lacet par rapport au thorax ; el, montée ; r, distance à plat des yeux ; av, devant lui
    _pv.subVectors(p, _yeux);
    out.r = Math.max(0, Math.hypot(_pv.x, _pv.z) - yeux.z); // (_yeux est sur l'axe du cou : les yeux tournent autour, avec la tête)
    out.a = angleRamene(Math.atan2(_pv.x, _pv.z) - th); out.el = Math.atan2(_pv.y, Math.max(0.05, out.r)); out.av = out.r * Math.cos(out.a);
    return out;
  };
  const _d0 = {}, _d1 = {};
  function viserRegard(e, bal, lacet, tourne, pen, poids) {
    const u = e.souffle;
    if (u === undefined || u !== vue.t) { // (nouvel instant)
      vue.dt = vue.t === null || u === undefined ? -1 : u - vue.t; vue.t = u ?? null;
      for (let j = 0; j < 3; j++) { vue.y0[j] = vue.y[j]; vue.h0[j] = vue.h[j]; }
      vue.tr0 = vue.tr; vue.cap0 = vue.cap; vue.P0.copy(vue.P);
      for (const a of vue.appr) { a.k0 = a.k; a.w0 = a.w; }
    }
    const dt = vue.dt, cont = dt > 0 && dt < 0.25, marche = bal?.marche || 0, th = e.cap + lacet + tourne;
    versParent(_pv.set(0, yeux.y - R.neck_01.y, 0).applyAxisAngle(AXE_X, 0.5 * pen).applyAxisAngle(HAUT, lacet + tourne).add(P.neck_01), _yeux);
    // point demandé, et de combien il se déplace (point porté avec lui, son chemin : la tête tourne avec le corps ; point fixe :
    // elle y reste pendant que le corps tourne)
    let a = 0, el = -0.3 * pen, tient = 0, mp = 0;
    if (e.regard) {
      versPoint(e.regard, th, _d0); a = _d0.a; el = _d0.el;
      if (cont) tient = 1 - lisse01((vue.P0.distanceTo(e.regard) / dt - 0.4) / 0.8);
      vue.P.copy(e.regard);
      a *= lisse01(_d0.r / 0.25); // (sous son nez : le côté ne veut plus rien dire)
      const loin = lisse01((Math.abs(a) - 1.75) / 0.9); // (derrière lui : il ne garde pas la tête tournée, il regarde devant lui)
      a *= 1 - loin; el += (-0.3 * pen - el) * loin;
    } else vue.P.set(0, 0, 0);
    // la main qui va prendre
    let kA = 0, aA = 0, eA = 0;
    for (let i = 0; i < 2; i++) {
      const A = vue.appr[i], w = e.mains[i] ? borne(poids[i]) : 0, pr = e.prises?.[i], pc = e.prochain?.[i];
      A.w = w;
      let but = 0;
      if (pr && e.mains[i] && !e.assis) {
        mp = Math.max(mp, w);
        if (cont && w > A.w0 + 0.1 * dt && w < 0.999) but = 1;
        else if (cont && w >= 0.98 && libre.kc[i]) but = lisse01((J.poignet[i].distanceTo(e.mains[i]) - 0.1) / 0.1);
        if (but > 0) A.P.copy(pr.point);
      }
      if (pc && pc.k > but) { but = pc.k; A.P.copy(pc.P); }
      A.k = cont ? A.k0 + (but - A.k0) * (1 - Math.exp(-dt / (but > A.k0 ? 0.05 : 0.4))) : 0;
      if (A.k < 0.01) continue;
      versPoint(A.P, th, _d1);
      const k = A.k * lisse01((_d1.av - 0.05) / 0.15); // (devant lui seulement : pas une main posée le long de la cuisse)
      aA += k * _d1.a * lisse01(_d1.r / 0.25); eA += k * _d1.el; kA += k;
    }
    if (kA > 0) { const k = Math.min(1, kA); a += (aA / kA - a) * k; el += (eA / kA - el) * k; tient = Math.max(tient, k); }
    // petits changements de regard
    const occupe = lisse01((mp - 0.9) / 0.1) * (1 - borne(4 * marche)) * (1 - Math.min(1, kA));
    if (u !== undefined && occupe > 0) {
      const i = guette(u, [5, 2, 2], 1.5, graine + 11) - 1, pr = i >= 0 && e.mains[i] && poids[i] > 0.98 ? e.prises?.[i] : null;
      if (pr) {
        versPoint(pr.point, th, _d1);
        const da = _d1.a * lisse01(_d1.r / 0.25) - a, de = _d1.el - el, k = 0.6 * occupe * lisse01((_d1.av - 0.05) / 0.15) * (1 - lisse01((Math.hypot(da, de) - 0.6) / 0.5));
        a += da * k; el += de * k;
      }
    } else if (u !== undefined && attente.k > 0.05) {
      const q = palier(u, 2.6, graine + 12), x = Math.abs(q) - 0.3, k = attente.k * (e.guet ? 0.35 : 1);
      if (x > 0) { a += k * Math.sign(q) * (0.12 + 0.5 * x); el += k * 0.16 * palier(u, 2.6, graine + 13); }
    }
    // en marchant, point regardé droit devant (son chemin), ou sans point : la tête tourne avant le corps dans un virage (0,3 s
    // d'avance, valeur non validée ; pas si l'appelant regarde déjà d'avance : e.avance)
    const kv = e.regard ? marche * borne((_d0.r - 1.2) / 0.6) * borne(1.5 - Math.abs(a) / 0.35) * (1 - Math.min(1, kA)) * (e.avance ? 0.3 : 1) : 1;
    if (kv > 0) a += kv * borne(0.3 * (bal?.virage || 0), -0.45, 0.45);
    // part de la tête : presque tout le côté ; vers le bas, 40 à 45° au plus, et le cou ne plie pas de plus de COU_PLIE
    a = borne(0.94 * a, -TETE_TOURNE, TETE_TOURNE);
    const bas = Math.min(0.82, Math.max(0.35, pen + COU_PLIE));
    el = Math.min(el < 0 ? -bas * Math.tanh(-el / bas) : 0.7 * Math.tanh(el / 0.7), 0.8 - pen); // (penché, il ne relève la tête que de 45° environ par rapport au tronc ; valeur non validée)
    const but = lacet + tourne + a; // (par rapport au cap)
    // suivi : trois filtres à la file ; le corps qui tourne n'emporte pas la tête d'un point fixe
    vue.cap = e.cap;
    const dc = cont ? tient * angleRamene(e.cap - vue.cap0) : 0, p = cont ? 1 - Math.exp(-dt * SUIVI_TETE) : 1, vm = V_TETE * dt;
    for (let j = 0, y = but, z = el; j < 3; j++) {
      const y0 = vue.y0[j] - dc, dy = (y - y0) * p, dz = (z - vue.h0[j]) * p;
      y = vue.y[j] = cont ? y0 + (j === 2 ? borne(dy, -vm, vm) : dy) : but;
      z = vue.h[j] = cont ? vue.h0[j] + dz : el;
    }
    // le thorax suit la tête (un peu plus tard), surtout mains libres
    const pt = (e.tourneMax ? 0.3 : 1) * PART_THORAX * (1 - 0.75 * (e.assis ? 0.5 : 1) * mp);
    const tb = borne(pt * (vue.y[2] - lacet - tourne), -0.25, 0.25);
    vue.tr = cont ? vue.tr0 + (tb - vue.tr0) * (1 - Math.exp(-dt / 0.16)) : tb;
    // la tête ne se tient jamais tout à fait immobile (un peu plus en travaillant)
    const v = u ?? 0, na = 0.02 + 0.03 * occupe;
    vue.tourne = borne(vue.y[2] - lacet - tourne - vue.tr, -TETE_TOURNE, TETE_TOURNE) + lacet + tourne + vue.tr + na * bruit(0.55 * v, graine + 14);
    vue.monte = vue.h[2] + (0.015 + 0.035 * occupe) * bruit(0.5 * v, graine + 15);
    vue.roulis = 0.025 * bruit(0.3 * v, graine + 16) - 0.3 * attente.roulis;
  }

  /**
   * Pose : e = { pieds: [gauche, droit] (chevilles), cap (rad, direction du bassin et des pieds), bob (m),
   *   mains: [gauche|null, droite|null] (poignets visés), poids: [g, d] (0 → 1, facultatif : part de la cible dans la
   *   pose de chaque main, le reste étant le bras au repos ; pour prendre ou lâcher sans saut), prises: [g, d]
   *   (facultatif, { point, axe } : point de l'axe de ce que la main tient et direction de cet axe ; la main s'y
   *   referme), serre: [g, d] (facultatif, 0 → 1 : main fermée ; 1 par défaut),
   *   cotes: [g, d] (facultatif, 1 ou −1 : façon imposée de refermer chaque main ; pouce selon l'axe tenu : 1 à gauche, −1 à droite), regard: Vector3|null, prochain, avance, guet (facultatifs : viserRegard), balance: { phase, ampleur }|null, souffle: temps (s) pour la respiration,
   *   penche: rad (facultatif : le tronc penché de cet angle au lieu de se pencher de lui-même vers les mains),
   *   penchePlus: rad (facultatif : ajouté au penché du tronc, pour se baisser sous une charge), plie: m (facultatif :
   *   bassin descendu d'autant, genoux pliés),
   *   pencheMax: rad (facultatif : plafond du penché que le tronc prend de lui-même vers les mains ; dos droit en portant),
   *   tourneMax: rad (facultatif : plafond de la torsion que le tronc prend de lui-même vers les mains ; charge portée
   *   à la hanche : épaules d'équerre avec le bassin),
   *   tournePlus: rad (facultatif, + vers la gauche : ajouté à la torsion du tronc vers les mains),
   *   inclineLat: rad (facultatif, + vers la gauche : tronc incliné de côté, contrepoids d'une charge portée d'un côté),
   *   brasNaturel: 0 → 1, ou [g, d] (facultatif : coude choisi autour de l'axe épaule → poignet, bas, près du flanc, hors
   *   du tronc, de la cuisse, de la tête (et du tube tenu par prendrePar) ; la main reste sur sa prise ; poser écrit alors gene: [g, d], profondeur en
   *   m dont le bras entre encore dans le corps, et tendu: [g, d], 1 si la cible est hors de portée ou le bras presque
   *   tendu) ; prises données par prendrePar : main dessous ou dessus,
   *   coudes: [Vector3|null, Vector3|null] (facultatif : côté du pli du coude imposé, repère du parent ; longueur de 0 à 1 :
   *   sa part, le reste étant le côté habituel ; bras qui passe au-dessus d'une poutre ; avec brasNaturel, le coude naturel cède
   *   cette part),
   *   mainDirecte: booléen (facultatif : la main qui prend ou lâche tourne toujours par le plus court chemin, sauf presque
   *   demi-tour ; sinon elle peut faire le grand tour, poignet cassé à 170° en chemin),
   *   centre: Vector3 (facultatif : bassin au-dessus de ce point au lieu du milieu des chevilles ; allure l'écrit),
   *   assis: Vector3 (facultatif : bassin posé à ce point, sur une chaise ; les jambes vont de là aux pieds) }.
   */
  function poser(e) {
    const compl = complementPose.get(nom);
    if (compl) e = compl(e);
    derniere = objet.userData.pose = e; // (la dernière pose demandée : sondes d'essai)
    // lecture continue (temps qui avance de moins de 0,25 s, ou même instant) : la pose précédente sert de référence
    const dtv = e.souffle === undefined || vue.t === null ? -1 : e.souffle - vue.t;
    const suite = dtv >= 0 && dtv < 0.25;
    if (e.souffle === undefined || e.souffle !== sansSaut.t) { // (nouvel instant)
      sansSaut.dt = sansSaut.t === null || e.souffle === undefined ? -1 : e.souffle - sansSaut.t; sansSaut.t = e.souffle ?? null;
      suiviSuivant(sansSaut.bassin); suiviSuivant(sansSaut.tronc); suiviSuivant(appris.dep); suiviSuivant(appris.rot);
      for (let i = 0; i < 2; i++) {
        suiviSuivant(sansSaut.mains[i]); suiviSuivant(sansSaut.coudes[i]); suiviSuivant(sansSaut.genoux[i]);
        sansSaut.kp0[i] = sansSaut.kp[i]; sansSaut.vc0[i] = sansSaut.vc[i];
        sansSaut.av0[i] = sansSaut.av[i]; sansSaut.qm0[i].copy(sansSaut.qm[i]);
      }
    }
    const dts = sansSaut.dt;
    // marche (allure) : bassin qui se porte sur le pied posé et tourne avec la jambe qui avance
    const bal = e.balance, lacetPas = bal?.lacet || 0;
    const chP = borne(bal?.charge || 0) * (bal?.coteCharge || 0); // charge portée d'un côté (CH_*), + : à gauche
    f.set(Math.sin(e.cap), 0, Math.cos(e.cap));
    g.set(f.z, 0, -f.x); // gauche
    const [pg, pd] = e.pieds;
    // corps appris de vrais mouvements : où une vraie personne met son bassin et son tronc pour ces mains et ces pieds
    const poids = e.poids || UN;
    const wa = calculAppris(e, poids, bal?.marche || 0), ao = appris.o;
    const dA = suivre(appris.dep, _t.set(wa * ao[0] * L_J, wa * ao[1] * L_J, wa * ao[2] * L_J), dts, ACC_APPRIS);
    const apG = dA.x, apH = dA.y, apF = dA.z;
    // (penché du bassin : la part apprise, au moins BASSIN_PART du penché demandé par le geste)
    const pB = Math.max(ao[4], BASSIN_PART * Math.min(0.6, e.penche ?? e.penchePlus ?? 0));
    const dR = suivre(appris.rot, _t.set(wa * ao[3], wa * pB, wa * ao[5]), dts, ACC_APPRIS_ROT);
    attenteDebout(e, bal); // (attente debout : poids sur une jambe puis l'autre)
    const apL = dR.x + attente.lacet, apP = dR.y, apR = dR.z + attente.roulis;
    const lacet = lacetPas + apL, capM = e.cap + lacet;
    // bassin au-dessus du milieu des chevilles (un peu devant, comme au repos), genoux presque tendus, sans étirer une
    // jambe au-delà de sa longueur
    const B = J.bassin;
    if (e.centre) B.set(e.centre.x, 0, e.centre.z); else B.set((pg.x + pd.x) / 2, 0, (pg.z + pd.z) / 2);
    B.addScaledVector(f, (R.pelvis.z - R.foot_l.z) * S.z);
    if (bal?.lateral) B.addScaledVector(g, bal.lateral);
    B.addScaledVector(g, apG + attente.x).addScaledVector(f, apF + attente.z);
    const jambe = Math.min(L.cuisse[0] + L.jambe[0], L.cuisse[1] + L.jambe[1]) * S.y;
    const dy = (R.pelvis.y - R.thigh_l.y) * S.y, hanche = R.thigh_l.x * S.x;
    let y = Math.min(pg.y, pd.y) + jambe * 0.992 + dy;
    const yDroit = y;
    for (let i = 0; i < 2; i++) {
      const p = e.pieds[i], s = i === 0 ? 1 : -1;
      const hx = B.x + g.x * s * hanche - p.x, hz = B.z + g.z * s * hanche - p.z;
      y = Math.min(y, p.y + Math.sqrt(Math.max(0, (jambe * 0.997) ** 2 - hx * hx - hz * hz)) + dy);
    }
    // bassin incliné en marchant (bascule : la hanche du côté du pied levé descend), autour de l'articulation du bassin
    qBassin.setFromAxisAngle(AXE_Z, (bal?.bascule || 0) + apR).multiply(_q.setFromAxisAngle(AXE_X, apP));
    qCap.setFromAxisAngle(HAUT, capM);
    const kg = bal?.kgenou || 0;
    if (kg > 0) {
      // en marchant : bassin à la hauteur que permet la jambe la plus tendue, chaque genou ne pliant que de ce que
      // permet son temps de pas (genou d'appui qui amortit puis se retend : allure) ; hanches du bassin incliné et
      // tourné (lacet) ; mêlé à l'ancien calcul au départ et à l'arrêt
      // Jambe levée : elle ne retient pas le bassin pendant son pas (elle se plie, ou reste un peu courte en se tendant
      // vers l'avant) ; le bassin descend en douceur, dès le milieu du pas, vers la hauteur que permettra la jambe avant
      // tendue à l'attaque du talon (allure : out.atterrit). Sans cela, la jambe levée qui va chercher loin devant et
      // redescend tirait le bassin de 3 à 4 cm vers le bas dans les 2 ou 3 dernières images du pas, après une montée
      // lente. La limite de longueur de chaque jambe reste vraie à toute image (yg).
      let yg = Infinity, yAppui = Infinity, rampe = Infinity;
      const at = e.centre ? bal.atterrit : null;
      for (let i = 0; i < 2; i++) {
        const p = e.pieds[i], c = C[i], l1 = L.cuisse[i], l2 = L.jambe[i];
        _w.subVectors(R['thigh' + c], R.pelvis).applyQuaternion(qBassin).multiply(S).applyQuaternion(qCap);
        const leve = at && at[i].q >= 0;
        const lk = Math.sqrt(l1 * l1 + l2 * l2 + 2 * l1 * l2 * Math.cos(leve ? GENOU_TENDU : bal.genou[i])) * S.y;
        const hx = B.x + _w.x - p.x, hz = B.z + _w.z - p.z;
        let yi = p.y + Math.sqrt(Math.max(0, lk * lk - hx * hx - hz * hz)) - _w.y;
        if (leve) { yg = Math.min(yg, yi); continue; }
        // (talon qui vient de se poser : bassin qui remonte peu à peu depuis sa hauteur à la pose)
        const cy = bal.cycle ? bal.cycle[i] : 1;
        if (at && suite && posee[i] && cy < ARRONDI && hauteurPose[i] < yi) yi = hauteurPose[i] + (yi - hauteurPose[i]) * lisse01(cy / ARRONDI);
        if (!at || cy >= ARRONDI) posee[i] = false;
        yg = Math.min(yg, yi);
        yAppui = Math.min(yAppui, yi);
      }
      for (let i = 0; at && i < 2; i++) {
        const A = at[i];
        if (A.q < 0) continue;
        const c = C[i], l1 = L.cuisse[i], l2 = L.jambe[i];
        _w.subVectors(R['thigh' + c], R.pelvis).applyQuaternion(qBassin).multiply(S).applyQuaternion(qCap);
        const lk = Math.sqrt(l1 * l1 + l2 * l2 + 2 * l1 * l2 * Math.cos(GENOU_TENDU)) * S.y;
        // (hanche à la pose : même place par rapport au centre qu'à cette image)
        const hx = B.x - e.centre.x + _w.x - A.x, hz = B.z - e.centre.z + _w.z - A.z;
        const yPose = A.y + Math.sqrt(Math.max(0, lk * lk - hx * hx - hz * hz)) - _w.y;
        if (yAppui === Infinity) yAppui = yPose;
        hauteurPose[i] = yPose; posee[i] = true;
      }
      let ya = yAppui;
      for (let i = 0; at && i < 2; i++) {
        if (at[i].q < 0 || hauteurPose[i] >= yAppui) continue;
        // (marche descendue : le bassin commence à descendre plus tôt, dès le début du pas pour 15 cm ou plus, et dès la
        // fin de l'appui précédent pour une marche de plus de MARCHE_ANT m : allure, at.s)
        const q0 = DESCENTE * (1 - borne((yAppui - hauteurPose[i] - 0.05) / 0.1));
        // (descente commencée en fin d'appui : depuis la hauteur d'alors, sans à-coup quand le pied quitte le dessus)
        const y0 = at[i].s >= 0 && suite && !Number.isNaN(departDesc[i]) ? Math.max(departDesc[i], yAppui) : yAppui;
        ya = Math.min(ya, y0 + (hauteurPose[i] - y0) * lisse01(at[i].s >= 0 ? at[i].s : (at[i].q - q0) / (1 - q0)));
      }
      for (let i = 0; i < 2; i++) if (!at || !suite || (at[i].qa <= 0 && at[i].s < 0)) departDesc[i] = NaN;
      for (let i = 0; at && i < 2; i++) {
        if (at[i].qa <= 0 || yAppui === Infinity) continue;
        // (pied encore posé qui va descendre la marche : début de cette descente, les deux genoux plient)
        const c = C[i], l1 = L.cuisse[i], l2 = L.jambe[i];
        _w.subVectors(R['thigh' + c], R.pelvis).applyQuaternion(qBassin).multiply(S).applyQuaternion(qCap);
        const lk = Math.sqrt(l1 * l1 + l2 * l2 + 2 * l1 * l2 * Math.cos(GENOU_TENDU)) * S.y;
        const hx = B.x - e.centre.x + _w.x - at[i].xa, hz = B.z - e.centre.z + _w.z - at[i].za;
        const yPose = at[i].ya + Math.sqrt(Math.max(0, lk * lk - hx * hx - hz * hz)) - _w.y;
        if (Number.isNaN(departDesc[i])) departDesc[i] = yAppui;
        if (yPose < departDesc[i]) ya = Math.min(ya, departDesc[i] + (yPose - departDesc[i]) * lisse01(at[i].s));
      }
      // (le bassin ne descend pas vers la pose plus vite que V_BASSIN m/s : départ, où le cycle reprend au milieu d'un
      // pas, ou pose mal prévue ; la longueur des jambes, yg, reste la limite vraie ; valeur non validée)
      const neuf = e.souffle !== monte.t, yPrec = neuf ? monte.y : monte.base;
      const dtm = neuf ? (monte.t === null || e.souffle === undefined ? -1 : e.souffle - monte.t) : monte.dt;
      if (dtm > 0 && dtm < 0.25 && yPrec !== null && ya < yAppui) ya = Math.min(yAppui, Math.max(ya, yPrec - V_BASSIN * dtm));
      if (yAppui < Infinity) { yg = Math.min(yg, ya); rampe = ya; }
      for (let i = 0; at && i < 2; i++) if (at[i].q >= 0) hauteurPose[i] = Math.min(hauteurPose[i], ya); // (hauteur à la pose)
      y += (yg - y) * kg;
      // (descente vers l'attaque du talon suivie même au départ, à l'arrêt et en pas de côté, où l'ancien calcul se mêle
      // à celui-ci : marche de la plateforme descendue de côté, le bassin ne tombe pas de 12 cm d'une image à l'autre)
      y = Math.min(y, rampe);
    }
    // en lecture continue, le bassin ne monte pas plus vite que 0,6 m/s (marche de la plateforme montée : il ne
    // remonte pas de 4 cm d'une image à l'autre ; valeur non validée)
    if (e.souffle !== undefined) {
      if (e.souffle !== monte.t) { monte.dt = monte.t === null ? -1 : e.souffle - monte.t; monte.t = e.souffle; monte.base = monte.y; }
      if (monte.dt > 0 && monte.dt < 0.25 && monte.base !== null) y = Math.min(y, monte.base + 0.6 * monte.dt);
    }
    monte.y = y;
    y -= hanche * Math.abs(attente.roulis); // (la hanche chargée ne monte pas : c'est l'autre qui descend, genou plié)
    B.y = Math.min(y + (e.bob || 0) - (e.plie || 0), yDroit + Math.min(0, apH)); // (plie : il fléchit les genoux, pieds à plat)
    if (!e.assis) B.copy(suivre(sansSaut.bassin, B, dts, ACC_BASSIN));
    J.descente = yDroit - B.y; // bassin plus bas que jambes tendues (pas, genoux pliés) : une charge portée le suit
    if (e.assis) { B.copy(e.assis); B.y += e.bob || 0; monte.y = B.y; } // assis : bassin posé sur l'assise
    // le modèle est tourné du cap, son bassin sur B (qCap : avec la rotation du bassin en marchant ; les pieds n'en
    // tournent pas)
    qCapI.copy(qCap).invert();
    origine.copy(B).sub(_t.copy(R.pelvis).multiply(S).applyQuaternion(qCap));

    // tronc : tourné et penché vers les mains quand elles visent quelque chose
    let tourne = 0, penche = 0.04, somme = 0;
    milieu.set(0, 0, 0);
    for (let i = 0; i < 2; i++) if (e.mains[i] && poids[i] > 0) { milieu.addScaledVector(e.mains[i], poids[i]); somme += poids[i]; }
    if (somme > 1e-3) {
      milieu.divideScalar(somme);
      const force = Math.min(1, somme); // une main qui arrive ou qui lâche tourne et penche le tronc en proportion
      _t.subVectors(milieu, B).setY(0);
      const dh = _t.length();
      if (dh > 0.05) {
        const a = Math.atan2(_t.x, _t.z) - capM;
        tourne = Math.max(-0.75, Math.min(0.75, Math.atan2(Math.sin(a), Math.cos(a)))) * 0.6 * force;
      }
      penche += Math.max(0, Math.min(0.55, (dh - 0.32) * 0.9 + Math.max(0, B.y + 0.43 - milieu.y) * 0.7)) * force;
    }
    // (corps appris : torsion entre le bassin et le thorax, penché du thorax)
    if (wa > 0) { tourne += (ao[6 + 2] - ao[3] - tourne) * wa; penche += (0.04 + ao[9] - penche) * wa; }
    if (e.pencheMax !== undefined && e.pencheMax !== null) penche = Math.min(penche, e.pencheMax);
    if (e.tourneMax !== undefined && e.tourneMax !== null) tourne = Math.max(-e.tourneMax, Math.min(e.tourneMax, tourne));
    if (e.tournePlus) tourne += e.tournePlus;
    // en marchant : tronc un peu penché vers l'avant, et qui s'assouplit à chaque pas (il fléchit un peu plus quand le
    // bassin est au plus bas, au contact du talon : ≈ 0,7° ; valeur non validée)
    const marche = bal?.marche || 0;
    const chC = borne(bal?.charge || 0) * (1 - Math.abs(bal?.coteCharge || 0)); // charge portée devant (CH_DEVANT)
    let pencheMarche = 0.05 * marche + 1.2 * Math.min(0, bal?.bob || 0) * -marche - CH_RECUL * Math.abs(chP) - CH_DEVANT * chC;
    if (e.penche !== undefined && e.penche !== null) { penche = e.penche; pencheMarche = 0; }
    if (e.penchePlus) penche = penche * (1 - wa) + wa * Math.max(penche, 0.04 + e.penchePlus) + (1 - wa) * e.penchePlus;
    { const T = suivre(sansSaut.tronc, _t.set(tourne, penche, e.inclineLat || 0), dts, ACC_TRONC); tourne = T.x + attente.tourne; penche = T.y; }
    const sf = e.souffle ? 0.012 * souffler(e.souffle, graine) : 0; // respiration
    // épaules qui tournent à l'inverse du bassin en marchant (le tronc se tord, surtout au milieu du dos) ; épaule qui
    // descend un peu du côté du pied posé (le bassin s'y porte : lateral, + vers la gauche ; ≈ 1,7° au plus, valeur
    // non validée)
    const rA = wa * ao[10]; // (roulis du thorax appris)
    const roulis = -2 * (bal?.lateral || 0) - 0.35 * attente.x + CH_INCL * chP - sansSaut.tronc.x.z; // (+ : penché vers la droite, à l'opposé d'une charge à gauche)
    const D5 = D.spine_05;
    const colonne = () => {
      for (let k = 0; k < VERTEBRES.length; k++) {
        D[VERTEBRES[k]].setFromAxisAngle(HAUT, (tourne - 1.6 * lacetPas) * PART_TOURNE[k])
          .multiply(_q.setFromAxisAngle(AXE_Z, roulis * PART_TOURNE[k] + apR + (rA - apR) * PART_TOURNE[k]))
          .multiply(_q2.setFromAxisAngle(AXE_X, apP + (penche + pencheMarche + sf - apP) * PART_PENCHE[k]));
      }
      for (let k = 0; bal?.penteVirage && k < VERTEBRES.length; k++) D[VERTEBRES[k]].premultiply(_q.setFromAxisAngle(AXE_Z, -bal.penteVirage * PART_PENCHE[k])); // penché dans le virage (allure)
      P.spine_01.subVectors(R.spine_01, R.pelvis).applyQuaternion(qBassin).add(R.pelvis); // (suit le bassin incliné)
      for (let k = 1; k < VERTEBRES.length; k++) {
        const n = VERTEBRES[k], m = VERTEBRES[k - 1];
        P[n].subVectors(R[n], R[m]).applyQuaternion(D[m]).add(P[m]);
      }
      P.neck_01.subVectors(R.neck_01, R.spine_05).applyQuaternion(D5).add(P.spine_05);
    };
    colonne(); // (d'abord pour savoir où sont ses yeux, puis avec la part du regard)
    viserRegard(e, bal, lacet, tourne, penche + pencheMarche, poids);
    tourne += vue.tr; // (le haut du tronc prend sa part du regard)
    colonne();
    uT.set(0, 1, 0).applyQuaternion(D5); avT.set(0, 0, 1).applyQuaternion(D5); gT.set(1, 0, 0).applyQuaternion(D5);
    fH.set(Math.sin(tourne), 0, Math.cos(tourne)); gH.set(fH.z, 0, -fH.x);

    // bras : clavicule, puis épaule → poignet par cinématique inverse, coudes vers le bas, l'arrière et l'extérieur
    if (e.souffle !== libre.t) { // (nouvel instant : la pose précédente devient la référence du bras libre)
      libre.dt = libre.t === null || e.souffle === undefined ? -1 : e.souffle - libre.t; libre.t = e.souffle;
      for (let i = 0; i < 2; i++) {
        libre.p0[i].copy(libre.p[i]); libre.q0[i].copy(libre.q[i]); libre.d0[i].copy(libre.d[i]); libre.ok0[i] = libre.ok[i];
        libre.c0[i].copy(libre.c[i]); libre.kc0[i] = libre.kc[i];
        nat.phi0[i] = nat.phi[i]; nat.phi[i] = NaN;
      }
    }
    const natu = e.brasNaturel || 0;
    cuissesN(e, capM, bal?.capPieds);
    if (natu && !e.gene) { e.gene = [0, 0]; e.tendu = [0, 0]; }
    for (let i = 0; i < 2; i++) {
      const c = C[i], s = i === 0 ? 1 : -1, cl = 'clavicle' + c;
      P[cl].subVectors(R[cl], R.spine_05).applyQuaternion(D5).add(P.spine_05);
      ep0.subVectors(R['upperarm' + c], R[cl]).applyQuaternion(D5).add(P[cl]);
      const Lb = L.bras[i] + L.avantBras[i];
      const k = e.mains[i] ? borne(poids[i]) : 0;
      let retard = 0, doigtsBal = 0; // (main libre : angle de retard sur l'avant-bras, rad ; doigts qui bougent à peine)
      // coude vers le bas, l'arrière et l'extérieur (bras qui tient ou qui vise quelque chose)
      pole.copy(uT).multiplyScalar(-0.7).addScaledVector(avT, -0.3).addScaledVector(gT, s * 0.55);
      if (k < 1) {
        // Bras le long du corps, balancés en marchant (ou en chemin vers la cible) : le balancement part de l'épaule
        // (le bras décrit un arc, la main ne glisse pas), bras opposé à la jambe qui avance. Bras écarté du corps
        // (le bras et, plus encore, l'avant-bras : angle de port du coude), pour que la main passe à côté de la
        // cuisse et de la hanche du couvre-tout ; coude un peu plié (≈ 15°), plus en avant qu'en arrière.
        // (angles : valeurs non validées)
        const sw = bal ? -bal.ampleur * Math.sin(bal.phase + i * Math.PI) : 0; // + : bras en avant
        const tu = 0.3 * sw; // bras (épaule)
        const tf = tu + 0.27 + 0.25 * Math.max(0, sw) - 0.08 * Math.max(0, -sw); // avant-bras (coude plié)
        // main libre : orientée comme l'avant-bras un peu plus tôt dans le cycle (elle « traîne » derrière lui)
        const swR = bal ? -bal.ampleur * Math.sin(bal.phase - RETARD_MAIN + i * Math.PI) : 0;
        retard = (0.3 * swR + 0.25 * Math.max(0, swR) - 0.08 * Math.max(0, -swR)) - (tf - 0.27);
        doigtsBal = 0.03 * sw; // (doigts à peine plus fermés bras en avant)
        // (bras balancé un peu en biais, comme en vrai : vers l'avant et le milieu du corps, vers l'arrière et
        // l'extérieur ; la main libre, paume vers la cuisse et poignet fléchi, a ses doigts et son pouce plus près de la
        // cuisse : derrière, là où la cuisse de son côté passe vers l'avant, le bras s'écarte d'autant ; valeurs non
        // validées)
        const ab = BRAS_ECART + 0.015 * Math.abs(sw) + ECART_ARRIERE * Math.min(0.35, Math.max(0, -sw)) - RAMENE_DEVANT * Math.max(0, sw), af = ab + PORT_COUDE;
        u1.copy(HAUT).multiplyScalar(-Math.cos(tu) * Math.cos(ab)).addScaledVector(fH, Math.sin(tu) * Math.cos(ab)).addScaledVector(gH, s * Math.sin(ab));
        u2.copy(HAUT).multiplyScalar(-Math.cos(tf) * Math.cos(af)).addScaledVector(fH, Math.sin(tf) * Math.cos(af)).addScaledVector(gH, s * Math.sin(af));
        cible.copy(ep0).addScaledVector(u1, L.bras[i]).addScaledVector(u2, L.avantBras[i]);
        // côté du pli du coude : celui du bras calculé ici, puis celui du geste à mesure que la main va vers la cible
        _v.copy(u1).addScaledVector(u2, -u1.dot(u2)); // (vers l'arrière : à l'opposé de l'avant-bras)
        if (_v.lengthSq() > 1e-8) pole.lerp(_v.normalize(), (1 - k) ** 2);
        if (k > 0) cible.lerp(versModele(e.mains[i], _v), k);
        // Le poignet du bras libre (ou qui rejoint, qui quitte une cible) ne va pas plus vite que V_POIGNET (repère du
        // parent : avec la marche et la rotation du corps). Le balancement suit la phase du pas : quand la cadence monte
        // (pas courts et rapides en tournant), que l'ampleur change vite ou que le cap tourne vite (virage serré), la main
        // libre sautait de 10 à 12 cm d'une image à l'autre ; bornée ainsi, quelles que soient la phase et la cadence.
        if (libre.dt > 0 && libre.dt < 0.25 && libre.ok0[i]) {
          versParent(cible, _v).sub(libre.p0[i]);
          const dl = _v.length(), dmax = V_POIGNET * libre.dt;
          if (dl > dmax) versModele(_v.multiplyScalar(dmax / dl).add(libre.p0[i]), cible);
        }
        versParent(cible, libre.p[i]); libre.ok[i] = true;
      } else { versModele(e.mains[i], cible); libre.ok[i] = false; } // (main qui tient : plus de bras libre)
      versModele(suivre(sansSaut.mains[i], versParent(cible, _v), dts, ACC_MAIN), cible);
      if (k < 1) versParent(cible, libre.p[i]);
      // clavicule : monte quand la main monte au-dessus de l'épaule, avance quand elle va loin devant
      _v.subVectors(cible, ep0);
      const monte = 0.34 * borne((_v.y / Lb + 0.2) / 1.2) ** 1.5;
      // (charge portée d'un côté : la clavicule avance encore quand la main n'atteint pas tout à fait sa prise, celle
      // qui tient le tube en travers du ventre ; valeur non validée)
      const avance = 0.2 * borne((_v.dot(avT) / Lb - 0.45) / 0.45) + CH_AVANCE * borne(4 * Math.abs(chP)) * k * borne((_v.length() - 0.97 * Lb) / 0.08);
      const wn = natu ? (typeof natu === 'number' ? natu : natu[i]) * lisse01(k) : 0; // (bras naturel : 0, comme avant)
      const avanceN = wn > 0 ? wn * AVANCE_NAT * lisse01((_v.length() / Lb - 0.72) / 0.26) * borne(_v.dot(avT) / Lb / 0.3) : 0; // (l'épaule avance vers une main loin devant)
      const baisseCh = CH_EPAULE * Math.max(0, s * chP) * (1 - borne(bal?.chargeEpaule || 0)); // épaule tirée par la charge
      D[cl].copy(D5).multiply(_q.setFromAxisAngle(AXE_Z, s * (monte - baisseCh))).multiply(_q2.setFromAxisAngle(HAUT, -s * (avance + avanceN)));
      const Sh = P['upperarm' + c].subVectors(R['upperarm' + c], R[cl]).applyQuaternion(D[cl]).add(P[cl]);
      // (bras tendu, la main n'atteint pas tout à fait sa prise : l'épaule va vers elle, comme l'omoplate qui glisse, d'au
      // plus EPAULE_VERS ; sinon la main s'arrêtait à 3 à 5,5 cm de la pièce)
      const continu = dts > 0 && dts < 0.25; // (elle avance et revient à V_EPAULE au plus : jamais d'un coup)
      const avMin = continu ? Math.max(0, sansSaut.av0[i] - V_EPAULE * dts) : 0;
      sansSaut.av[i] = 0;
      for (let n = 0, reste = Math.max(avMin, Math.min(EPAULE_VERS * k, continu ? sansSaut.av0[i] + V_EPAULE * dts : 1)); n < 2 && reste > 1e-5; n++) {
        _v.subVectors(cible, Sh);
        const lv = _v.length(), va = Math.min(reste, Math.max(lv - 0.998 * Lb, n ? 0 : avMin));
        if (va <= 0) break;
        sansSaut.av[i] += va;
        _e.subVectors(Sh, P[cl]); const le = _e.length();
        _w.copy(_e).addScaledVector(_v, va / lv).setLength(le);
        D[cl].premultiply(_q.setFromUnitVectors(_e.divideScalar(le), _b.copy(_w).divideScalar(le)));
        Sh.copy(P[cl]).add(_w); reste -= va;
      }
      const El = P['lowerarm' + c], Wr = P['hand' + c];
      const pc = e.coudes ? e.coudes[i] : null; // (côté du pli imposé)
      if (pc) { _v.copy(pc).applyQuaternion(qCapI); pole.normalize().multiplyScalar(1 - Math.min(1, pc.length())).add(_v); }
      plier(sansSaut.coudes[i], Sh, cible, L.bras[i], L.avantBras[i], dts);
      ik2(Sh, cible, L.bras[i], L.avantBras[i], pole, El, Wr);
      const wc = pc ? wn * (1 - Math.min(1, pc.length())) : wn;
      if (wc > 0) coudeNaturel(i, s, Sh, El, Wr, e.mains[i] && e.prises?.[i], wc, libre.dt > 0 && libre.dt < 0.25);
      // Coude : en lecture continue, il ne va pas plus vite que V_POIGNET ; sinon il tourne moins vite autour de l'axe
      // épaule → poignet (le poignet ne bouge pas : une main qui tient reste sur sa prise). Main tout près de l'épaule
      // (tube sur l'épaule), l'axe passe presque à l'opposé du côté visé pour le pli : le coude tournait de 9 cm d'une
      // image à l'autre pour un poignet qui bougeait de 2 cm
      if (libre.dt > 0 && libre.dt < 0.25 && libre.kc0[i]) {
        // (et sa vitesse monte d'au plus ACC_MAIN)
        const dmax = Math.min(V_POIGNET, sansSaut.vc0[i] + ACC_MAIN * libre.dt) * libre.dt;
        if (versParent(El, a2).distanceTo(libre.c0[i]) > dmax) {
          versModele(libre.c0[i], a1).sub(Sh); a1.addScaledVector(_d, -a1.dot(_d));
          if (a1.lengthSq() > 1e-10) {
            a1.normalize();
            const phi = Math.atan2(_c.crossVectors(_n, a1).dot(_d), _n.dot(a1));
            _e.subVectors(El, Sh); // (coude par rapport à l'épaule)
            let lo = 0, hi = 1;
            if (coudeTourne(phi, _d, _e, Sh, libre.c0[i]) <= dmax) {
              for (let n = 0; n < 6; n++) {
                const m = (lo + hi) / 2;
                if (coudeTourne(m * phi, _d, _e, Sh, libre.c0[i]) > dmax) lo = m; else hi = m;
              }
            }
            _q4.setFromAxisAngle(_d, hi * phi);
            El.copy(_e.applyQuaternion(_q4)).add(Sh); _n.applyQuaternion(_q4);
          }
        }
      }
      versParent(El, libre.c[i]); libre.kc[i] = true;
      sansSaut.vc[i] = libre.dt > 0 && libre.dt < 0.25 && libre.kc0[i] ? libre.c[i].distanceTo(libre.c0[i]) / libre.dt : 0;
      _h.crossVectors(_n, _d); // charnière du coude
      repere(_e.subVectors(El, Sh), _h, D['upperarm' + c]).multiply(F0['upperarm' + c]);
      repere(_e.subVectors(Wr, El), _h, D['lowerarm' + c]).multiply(F0['lowerarm' + c]);
      // main : dans le prolongement de l'avant-bras, ou refermée sur ce qu'elle tient
      const Dh = D['hand' + c].copy(D['lowerarm' + c]);
      const prV = e.mains[i] && av ? e.prises?.[i] : null, prG = sansSaut.prises[i];
      let kp = prV ? k : 0;
      if (dts > 0 && dts < 0.25) kp = Math.max(sansSaut.kp0[i] - PRISE_PAR_S * dts, Math.min(kp, sansSaut.kp0[i] + PRISE_PAR_S * dts));
      if (prV) { prG.point.copy(prV.point).sub(e.mains[i]); prG.axe.copy(prV.axe); }
      else if (kp > 0) kp = Math.max(0, kp);
      sansSaut.kp[i] = kp;
      // (prise quittée : la main se rouvre et se redresse peu à peu, autour de l'axe qu'elle tenait)
      const pr = prV || (kp > 0 ? prG : null), ks = kp * (e.serre ? e.serre[i] : 1);
      torsion[i] = 0;
      // main libre (en proportion de ce qu'elle ne tient ni ne vise : sans saut quand elle prend ou lâche) : main qui
      // traîne derrière l'avant-bras qui se balance (rotation autour de l'axe gauche-droite du corps), paume vers la
      // cuisse et un peu vers l'arrière, poignet un peu fléchi ; l'avant-bras porte une part de sa rotation (torsion)
      const kl = av ? (1 - k) * PART_MAIN : 0;
      if (kl > 0) {
        // (à partir de la main dans le prolongement de l'avant-bras, qui garde l'écart du poignet de la pose au repos :
        // le pouce reste à l'écart de la cuisse) axe de la main et paume ; avant-bras
        _q2.copy(F0['hand' + c]).invert();
        hA.set(1, 0, 0).applyQuaternion(_q2).applyQuaternion(Dh);
        hP.set(0, 1, 0).applyQuaternion(_q2).applyQuaternion(Dh);
        _w.subVectors(Wr, El).normalize();
        // 1. rotation autour de l'avant-bras : paume vers la cuisse et un peu vers l'arrière
        _a.copy(gH).multiplyScalar(-s).addScaledVector(fH, -PAUME_ARRIERE);
        _a.addScaledVector(_w, -_a.dot(_w)); _b.copy(hP).addScaledVector(_w, -hP.dot(_w));
        if (_a.lengthSq() > 1e-8 && _b.lengthSq() > 1e-8) {
          let ang = Math.atan2(_c.crossVectors(_b, _a).dot(_w), _b.dot(_a));
          ang *= borne((2.6 - Math.abs(ang)) / 0.6); // (paume à l'opposé, bras levé : pas de demi-tour, pas de saut à ±π)
          _q.setFromAxisAngle(_w, ang * kl); Dh.premultiply(_q); hA.applyQuaternion(_q); hP.applyQuaternion(_q);
        }
        // 2. main qui traîne derrière l'avant-bras (autour de l'axe gauche-droite du corps)
        _q.setFromAxisAngle(gH, -retard * kl); Dh.premultiply(_q); hA.applyQuaternion(_q); hP.applyQuaternion(_q);
        // 3. poignet un peu fléchi : l'axe de la main tourne vers la paume
        _c.crossVectors(hA, hP).normalize();
        Dh.premultiply(_q.setFromAxisAngle(_c, FLEX_POIGNET * kl));
        _q.copy(Dh).multiply(_q2.copy(D['lowerarm' + c]).invert());
        hA.subVectors(Wr, El).normalize();
        const tw = 2 * Math.atan2(_q.x * hA.x + _q.y * hA.y + _q.z * hA.z, _q.w);
        torsion[i] = borne(Math.atan2(Math.sin(tw), Math.cos(tw)), -1.7, 1.7);
      }
      // doigts : demi-fermés, détendus, quand la main ne tient rien ; refermés sur ce qu'elle tient ; tendus quand elle
      // vise un point sans rien tenir (bouton, levier : comme avant)
      serre[i] = ks + (SERRE_REPOS + doigtsBal) * (1 - k);
      if (kp <= 0) cote[i] = 0;
      if (kp > 0) {
        if (prV) versModele(pr.point, gp); else versModele(_v.copy(prG.point).add(J.poignet[i]), gp);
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
          if (e.cotes) sg = e.cotes[i];
          cote[i] = sg;
          p1.copy(_v).multiplyScalar(sn).addScaledVector(w2, -sg * cs);
          repere(sg > 0 ? a1 : a2, p1, qg).multiply(F0['hand' + c]);
          if (mainPar(pr, Wr, hA, hP)) { // prise donnée (prendrePar) : main dessous ou dessus, poignet droit
            repere(hA, hP, _q3).multiply(F0['hand' + c]);
            if (pr.part >= 1) qg.copy(_q3); else qg.slerp(_q3, pr.part);
          }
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
            if (suite && !(e.mainDirecte && th < 2.7)) {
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
      // main libre, ou qui prend, qui lâche : le bout des doigts ne va pas plus vite que V_DOIGTS (repère du parent) ;
      // sinon la main tourne moins vite, vers son orientation précédente. Sa rotation suit le retard de phase du
      // balancement et le passage à la prise ; ajoutée à la vitesse du poignet, elle faisait sauter les doigts de 9 à
      // 11 cm d'une image à l'autre quand la cadence ou le cap changeaient vite (lecture continue). Bout des doigts : la
      // jointure du majeur portée à 1,7 fois sa distance au poignet (≈ dernière phalange ; valeur non validée)
      if (k < 1) {
        _q3.copy(qCap).multiply(Dh);
        _e.subVectors(R['middle_01' + c], R['hand' + c]).multiplyScalar(1.7);
        if (libre.dt > 0 && libre.dt < 0.25 && libre.ok0[i]) {
          const dmax = V_DOIGTS * libre.dt;
          versParent(Wr, w2);
          if (boutDoigts(_q3, _e, w2, libre.d0[i]) > dmax) {
            let lo = 0, hi = 1;
            for (let n = 0; n < 6; n++) {
              const m = (lo + hi) / 2;
              if (boutDoigts(qg.slerpQuaternions(libre.q0[i], _q3, m), _e, w2, libre.d0[i]) > dmax) hi = m; else lo = m;
            }
            _q3.copy(qg.slerpQuaternions(libre.q0[i], _q3, lo));
            Dh.copy(qCapI).multiply(_q3);
            _q.copy(Dh).multiply(_q2.copy(D['lowerarm' + c]).invert());
            fa.subVectors(Wr, El).normalize();
            const tw = 2 * Math.atan2(_q.x * fa.x + _q.y * fa.y + _q.z * fa.z, _q.w);
            torsion[i] = borne(Math.atan2(Math.sin(tw), Math.cos(tw)), -1.7, 1.7);
          }
        }
        libre.q[i].copy(_q3);
        libre.d[i].copy(_e).applyQuaternion(Dh).add(Wr); versParent(libre.d[i], libre.d[i]);
      }
      // La main tourne sur l'avant-bras à ROT_MAIN au plus (changement de prise : elle se retournait en une image)
      {
        const qm = sansSaut.qm[i], qa = D['lowerarm' + c];
        _q.copy(qa).invert().multiply(Dh);
        if (continu && sansSaut.qmOk[i]) qm.copy(sansSaut.qm0[i]).rotateTowards(_q, ROT_MAIN * dts); else qm.copy(_q);
        sansSaut.qmOk[i] = true; Dh.copy(qa).multiply(qm);
      }
      qMain[i].copy(Dh);
      if (kp !== kpPrec[i]) { lache[i] = kp < kpPrec[i]; kpPrec[i] = kp; } // (la main lâche-t-elle ?)
      J.doigts[i].subVectors(R['middle_01' + c], R['hand' + c]).applyQuaternion(Dh).add(Wr);
      versParent(J.doigts[i], J.doigts[i]);
      { // mesures du bras (sondes) ; ne changent rien à la pose
        const m = J.bras[i], deg = 180 / Math.PI;
        const u = _a.subVectors(El, Sh).normalize(), w = _b.subVectors(Wr, El).normalize();
        m.coude = 180 - Math.acos(borne(u.dot(w), -1, 1)) * deg;
        m.elevation = Math.acos(borne(-u.dot(uT), -1, 1)) * deg;
        m.ecart = Math.asin(borne(s * u.dot(gT), -1, 1)) * deg;
        m.arriere = Math.atan2(-u.dot(avT), Math.max(0.05, -u.dot(uT))) * deg;
        if (av) { _c.set(1, 0, 0).applyQuaternion(_q.copy(F0['hand' + c]).invert()).applyQuaternion(Dh); m.poignet = Math.acos(borne(_c.dot(w), -1, 1)) * deg; }
        _e.subVectors(R['middle_01' + c], R['hand' + c]).applyQuaternion(Dh).add(Wr);
        m.gene = Math.max(geneBras(Sh, El, Wr, i), dansCorps(_e, R_MAINS, i), 0);
        if (natu) { e.gene[i] = m.gene; e.tendu[i] = k > 0 && (Sh.distanceTo(cible) > L.bras[i] + L.avantBras[i] - 1e-3 || m.coude > 165) ? 1 : 0; }
      }
      versParent(Sh, J.epaule[i]); versParent(El, J.coude[i]); versParent(Wr, J.poignet[i]); versParent(cible, J.vise[i]);
    }

    // jambes : genoux vers l'avant, pieds à plat
    for (let i = 0; i < 2; i++) {
      const c = C[i], s = i === 0 ? 1 : -1;
      const Th = P['thigh' + c].subVectors(R['thigh' + c], R.pelvis).applyQuaternion(qBassin).add(R.pelvis); // (bascule)
      const Kn = P['calf' + c], An = P['foot' + c];
      versModele(e.pieds[i], cible);
      // genou plié vers l'avant du bassin, tourné vers la pointe du pied quand celui-ci est posé de travers (virage :
      // le pied se pose déjà tourné, allure) : entre les deux, plus près du pied (la jambe tourne avec lui ; part : valeur
      // non validée)
      const ap = bal?.capPieds ? 0.65 * borne(angleRamene(bal.capPieds[i] - capM), -1.2, 1.2) : 0;
      const ca = Math.cos(ap), sa = Math.sin(ap);
      pole.set(s * 0.12 * ca + sa, 0, -s * 0.12 * sa + ca);
      plier(sansSaut.genoux[i], Th, cible, L.cuisse[i], L.jambe[i], dts, JEU_GENOU, ACC_GENOU);
      ik2(Th, cible, L.cuisse[i], L.jambe[i], pole, Kn, An);
      _h.crossVectors(_n, _d);
      repere(_e.subVectors(Kn, Th), _h, D['thigh' + c]).multiply(F0['thigh' + c]);
      repere(_e.subVectors(An, Kn), _h, D['calf' + c]).multiply(F0['calf' + c]);
      versParent(Th, J.hanche[i]); versParent(Kn, J.genou[i]); versParent(An, J.cheville[i]);
    }

    // tête (viserRegard : lacet par rapport au cap, montée) ; le cou en prend une part
    D.head.setFromAxisAngle(HAUT, vue.tourne - lacet).multiply(_q.setFromAxisAngle(AXE_X, -vue.monte)).multiply(_q2.setFromAxisAngle(AXE_Z, vue.roulis));
    D.neck_01.slerpQuaternions(D5, D.head, 0.35);
    D.neck_02.slerpQuaternions(D5, D.head, 0.7);
    P.neck_02.subVectors(R.neck_02, R.neck_01).applyQuaternion(D.neck_01).add(P.neck_01);
    P.head.subVectors(R.head, R.neck_02).applyQuaternion(D.neck_02).add(P.neck_02);
    versParent(P.neck_01, J.cou);
    versParent(_t.subVectors(yeux, R.head).applyQuaternion(D.head).add(P.head), J.tete);

    roule.lacet = lacet;
    for (let i = 0; i < 2; i++) { roule.th[i] = bal?.roule ? bal.roule[i] : 0; roule.ort[i] = bal?.orteils ? bal.orteils[i] : 0; }
    for (let i = 0; i < 2; i++) capPied[i] = bal?.capPieds ? angleRamene(bal.capPieds[i] - e.cap) : 0;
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
    monte.t = null; monte.dt = -1; monte.base = null; posee[0] = posee[1] = false;
    sansSaut.t = null; sansSaut.dt = -1; sansSaut.kp[0] = sansSaut.kp[1] = 0;
    // pieds posés gardés d'une image à l'autre (allure, état dans l'objet de l'appelant, e.balance._pas) : ils repartent
    // de leurs places nominales, au lieu de se juger d'après le temps et la distance d'avant le saut
    if (derniere?.balance?._pas) derniere.balance._pas.t = null;
    vue.t = null; for (const a of vue.appr) a.k = a.w = 0;
    attente.t = null;
    cote[0] = cote[1] = 0;
    nat.phi[0] = nat.phi[1] = nat.phi0[0] = nat.phi0[1] = NaN;
    kpPrec[0] = kpPrec[1] = 0; lache[0] = lache[1] = false;
  }

  return { objet, poser, oublier, articulations: J, mesures, pret };
}
