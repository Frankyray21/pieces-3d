// Vidage du tube intérieur plein à la table à carottes (core table), pendant le forage de la passe suivante
// (STM-1500). Tout ce qui sert est dans le décor de la place de travail (place-travail.glb) : la caisse à carottes
// (core box) posée sur la table, la bracket en Y sur le coffre rouge, les deux clés à tube pendues au panneau et les
// blocs de profondeur (depth blocks). Rien n'est ajouté au décor : le marteau à carotte (core knocker) et les blocs,
// posés là où va la carotte, sont seulement rangés à côté (rangées C9 et C1) ; seuls la carotte de la course, le tube,
// sa tête (backend) et les gestes sont animés.
//
// Séquence, d'après le formateur (19 déc. 2026) : « on dévisse la backend et on met le tube sur la bracket prévue à cet
// effet sur le coffre ; pas besoin de remettre en ordre, la roche qui est après la backend est déjà dans le bon ordre » ;
// la carotte sort par gravité (pas au marteau) ; le boîtier d'arrache-carotte (core lifter case) reste en place ;
// l'arrache-carotte n'est changé que s'il est usé ; un bloc de profondeur à chaque course ; jamais de tube au-dessus de
// la tête (plus de 45 kg, 100 lb). La backend est dévissée sur la bracket (sur la table, elle serait au-dessus de
// l'escalier, hors de portée) :
//   1. le tube plein est déjà couché dans la bracket, posé là pendant la remontée (stm-1500.js) : en pente, la tête en
//      bas sur la caisse, le haut dans le creux du Y ;
//   2. l'aide-foreur quitte la porte de la clôture (il est dehors : l'enceinte reste fermée pendant le forage) et vient
//      devant les deux clés à tube du panneau ;
//   3. il prend les deux clés à tube au panneau : une retient le tube, l'autre décolle la tête (backend) ; il les
//      raccroche (outils rangés), finit de dévisser la tête à la main et la pose dans la rangée avant (C9) ;
//   4. il fait glisser le tube vers le bas dans la bracket, jusqu'à ce que le bout ouvert touche le bout droit de la
//      rangée C2 : la carotte glisse par gravité et se couche dans la rangée (la moins profonde va au bout gauche, la
//      caisse se lit de gauche à droite, rangée du haut d'abord) ; il passe le bout ouvert à la rangée C3 pour l'autre
//      moitié ;
//   5. il remonte le tube dans la bracket et pose le bloc de profondeur au bout droit de C3 (après le roc le plus
//      profond) ;
//   6. il revisse la tête à la main, puis la serre avec les deux clés (une retient la tête, l'autre tourne le tube) et
//      les raccroche ;
//   7. il ressort le haut du tube de la bracket, le passe devant le coffre et le couche au bord avant de la caisse (la
//      lance au-dessus du palier de l'escalier, devant sa rampe) : c'est le tube vide du prochain cycle (stm-1500.js,
//      poserRecup). Il retourne surveiller la foreuse devant la porte.
// Durées, angles, chemins et prises des mains : valeurs d'aspect, non validées. Filets à droite : on dévisse la tête
// en la tournant dans le sens positif autour de l'axe qui sort du tube vers la tête (vu du bout de la lance, dans le
// sens inverse des aiguilles d'une montre).
import * as THREE from 'three';
import { creerCles, tourManche, Y_MANCHE, DIR_SABOT } from './cles-tube.js';
import { R as R_CLE, APPROCHE, LEVE } from '../models/cle-a-tube/index.js';

const lisse = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const mix = (a, b, k) => a + (b - a) * k;
const borne = (k) => Math.max(0, Math.min(1, k));

// Caisse posée sur la table (mesurée dans le décor, repère de la simulation) : fond des rangées à y 1,056, dessus des
// séparations à 1,104-1,108 ; rangées de 1,476 m de long (x −7,336 → −5,860), au pas de 0,06 m. Au départ, les
// rangées C1 (marteau et blocs), C2, C3 et C9 (devant) sont vides ; C4 à C7 sont pleines, C8 à moitié.
const FOND = 1.056, X_G = -7.336, X_D = -5.86;
const Z_C1 = -2.078, Z_C2 = -2.018, Z_C3 = -1.958, Z_C7 = -1.694, Z_C9 = -1.566;
const R_CAROTTE = 0.0365 / 2; // carotte BQ : 36,5 mm (coupe.js, DIAM.BQ.carotte)
const BLOC = 0.022; // place du bloc de profondeur au bout de la course (x)
const Z_A = -1.32; // l'aide-foreur devant la table (sol)
const X_MIN = -7.28; // bout gauche de la table : l'escalier commence juste après
const X_SC = -6.0; // l'aide-foreur devant les deux clés à tube du panneau (entre elles)
const RECUL_CLES = 0.74; // pour les clés, il se tient à 0,74 m du tube (en z) : leurs manches viennent vers lui
// Bracket en Y sur le coffre rouge (partie du maillage Mesh_3 du décor) : axe d'un tube couché dans son creux
// (creux à y 2,019, z −2,20 ; plaque à x −4,79…−4,76 ; bras jusqu'à 2,148 m)
const CREUX = new THREE.Vector3(-4.775, 2.04, -2.2);
// Tube en pente sur la bracket (bout de la lance sur la caisse) et chemin de la bracket à la place du tube vide,
// couché au bord avant de la caisse (z −1,52) : sa lance dépasse au-dessus du palier de l'escalier, devant la main
// courante (z −1,57…−1,62) et devant le poteau de la rampe (z −1,60…−1,70), son bout avant s'arrête avant le coffre
// rouge (x −4,92). Entre les deux, la lance glisse sur la caisse et le haut du tube passe au-dessus du devant en pente
// du coffre (1,3-1,4 m de haut au bord avant), puis il se dresse au-dessus du coffre pour passer par-dessus le bras
// avant de la bracket. Chemin essayé contre le décor (essais collision2.cjs, collision-vidage.cjs).
const Y_LANCE = 1.16; // bout de la lance glissé sur la caisse
const X_BRACKET = -6.3; // bout de la lance quand le tube est sur la bracket (sur la caisse, pente ≈ 30°)
const X_AV = -8.84, Y_AV = 1.13, Z_AV = -1.52; // lance du tube vide couché au bord avant de la caisse
const A_DRESSE = 40 * Math.PI / 180; // pente du tube dressé au-dessus du coffre
// lance du tube couché sur la bracket : entre les rangées C2 et C3 ; le bas du tube passe devant les clés à tube
// pendues au panneau (z −2,08) et devant le panneau du bout de la table ; plus à pic, le bout avant toucherait le
// grillage de la paroi (z −2,5)
const L_BRACKET = new THREE.Vector3(X_BRACKET, Y_LANCE, -1.98);
const AU_DESSUS = new THREE.Vector3(-4.775, 2.26, -2.17); // au-dessus du creux : le tube passe par-dessus le bras avant
// bout ouvert du tube (tête enlevée) au bout droit des rangées C2 et C3, la carotte glisse dans la rangée
const Y_BOUCHE = 1.108 + 0.022;
// bouche au bout droit de C2 ; sur C3 (plus près de l'aide-foreur), le tube penche davantage vers la paroi : sa bouche
// reste 9 cm plus à gauche, sinon son haut frôle le grillage de la paroi de la galerie (z −2,49)
const E_C2 = new THREE.Vector3(X_D + 0.015, Y_BOUCHE, Z_C2), E_C3 = new THREE.Vector3(X_D - 0.09, Y_BOUCHE, Z_C3);
const X_FIN3 = E_C3.x - 0.015; // bout droit de la course dans C3 (le bloc de profondeur y finit)
const P_C9 = new THREE.Vector3(-6.02, FOND + 0.024, Z_C9); // tête posée dans la rangée avant (son joint, lance vers −x)
// clés à tube sur le tube (valeurs d'aspect, non validées) : manches vers l'aide-foreur, relevés de BETA ; celle qu'on
// appuie tourne de COURSE ; la main prend le manche à 0,36 m du centre de la mâchoire, puis glisse vers son bout
// (0,44 m) pour appuyer
const BETA_APPUI = 40 * Math.PI / 180, BETA_RETIENT = 50 * Math.PI / 180, COURSE = 25 * Math.PI / 180;
const PRISE_CLE = new THREE.Vector3(-0.36, Y_MANCHE, 0), GLISSE = -0.08; // repère de l'outil (cles-tube.js)

// Clés à tube : temps (s) depuis l'arrivée devant le panneau. Il prend les clés et les soulève de leur clou, les porte
// devant lui jusqu'au joint tube-tête, les pose (mâchoires ouvertes, puis refermées), retient l'une et appuie sur
// l'autre, les retire, les rapporte et les raccroche.
const C = { main: -0.7, prise: 0.2, leve: 0.6, porte: 1.8, s1: 2.6, approche: 4.1, contact: 4.4, ferme: 4.7, force: 5.7,
  ouvre: 6.0, recule: 6.3, porte2: 7.8, sc: 8.6, monte: 9.8, pose: 10.1, lache: 10.9 };
// Chronologie (s, temps du vidage) ; voir l'en-tête. table : devant les clés du panneau (le tube est sur la
// bracket) ; cles : décollage ; dev0 → devisse : tête dévissée à la main ; pose : tête dans C9 ; desc0 → desc : tube
// descendu à C2 ; c2, chg, c3 : carotte dans C2, bouche à C3, carotte dans C3 ; monte : tube remonté ; bloc ;
// reprend → vis : tête revissée ; cles2 : serrage ; retour0 → pose2 : tube sorti de la bracket et couché au bord de
// la caisse ; revisse → fin : retour à la porte.
const V = { table: 3.6, cles: 4.4, dev0: 16.4, devisse: 19.8, pose: 21.4, desc0: 22.2, desc: 24.0, c2: 28.4, chg: 29.6,
  c3: 34.0, monte: 35.8, bloc0: 36.6, bloc: 39.2, reprend: 40.8, vis0: 41.6, vis: 44.0, cles2: 45.0, retour0: 57.0,
  retire: 59.4, glisse2: 64.8, pose2: 66.0, lache2: 66.6, revisse: 66.8, fin: 70.8 };
// parts du chemin place couchée → bracket (k) : soulevé, glissé vers le coffre, dressé, couché dans la bracket
const K_PLAT = 0.1, K_COULE = 0.6, K_DRESSE = 0.75;

// Pose par bascule (option bascule : STM-1500). Le creux du Y est à 1,81 m du plancher, au-dessus de l'épaule ; entre
// la table et le coffre, le plancher est pris (chaudières, poste de secours) et la paroi (z −2,49) arrête le haut d'un
// tube dressé : on ne peut pas y poser le bout au plancher. L'aide-foreur fait donc basculer le tube contre sa hanche,
// dans l'allée : le bout de la lance descend au plancher, le haut monte devant le creux ; il l'enfile dans l'encoche
// (le tube repose sur le plancher et sur le Y), puis, genoux pliés, monte le bout de la lance sur la caisse et le glisse
// à sa place. Avancement s : −1 couché à sa place d'attente, −0,5 à la hanche devant elle, 0 à la hanche devant le
// coffre (C_HANCHE_TABLE), 1 basculé (lance au plancher, haut devant l'encoche), 2 enfilé, 3 lance sur la caisse,
// 4 posé dans la bracket. Valeurs non validées (essais : dessin.cjs, contre le décor).
export const C_HANCHE_TABLE = new THREE.Vector3(-5.95, 1.15, -0.92); // centre du tube à la hanche, avant la bascule
const CAP_BASCULE = 40 * Math.PI / 180; // tube basculé, vu de dessus : de +x vers −z (le haut vers le creux)
const E_AV = 0.08, E_DANS = 0.3; // bout avant devant l'encoche, puis enfilé au-delà
const S_LEVE = 2.3; // de s = 2 à S_LEVE, le tube repose (plancher et Y) : l'aide-foreur va de son milieu à la lance
// lance soulevée du plancher : vers la gauche d'abord (le haut du tube reste devant la paroi), au-dessus du tube vide
// et du marteau, puis posée sur la caisse (dernier point) et glissée jusqu'à sa place sur la bracket
const W_LANCE = [[-7.15, 0.55, -0.5], [-7.42, 0.95, -0.8], [-7.45, 1.3, -1.25], [-7.32, 1.33, -1.5], [-7.1, 1.32, -1.64], [-6.8, 1.18, -1.82], [-6.55, 1.165, -1.95]]
  .map(([x, y, z]) => new THREE.Vector3(x, y, z));

/**
 * @param {THREE.Object3D} groupe  décor (place de travail)
 * @param {object} o  { rTube (rayon du tube intérieur), longueur (tube avec sa tête), lTete (tête), q0 (place dehors,
 *   devant la porte), cap0 (cap à cette place), rCarotte (rayon de la carotte : BQ par défaut, NQ pour la DR1500-U),
 *   zHaut (z minimal du haut du tube qui se couche dans la bracket, devant le grillage de la paroi : sans limite par
 *   défaut ; tube NQ plus long de la DR1500-U), xLance (x de la lance du tube couché au bord de la caisse : X_AV par
 *   défaut ; plus à gauche pour un tube plus long, dont le bout resterait devant la bracket), bascule (pose dans la
 *   bracket par bascule, voir C_HANCHE_TABLE et poseBascule ; sinon l'ancien chemin couché, glissé, dressé) }
 */
export function creerVidage(groupe, { rTube, longueur, lTete, q0, cap0, rCarotte = R_CAROTTE, zHaut = -Infinity, xLance = X_AV, bascule = false }) {
  const LB = longueur - lTete; // tube sans sa tête : du joint au bout du boîtier d'arrache-carotte
  groupe.updateMatrixWorld(true);
  // pièces du décor qui bougent : repère monde de départ et inverse du repère du parent
  const mobile = (o) => { o.updateWorldMatrix(true, false); o.matrixAutoUpdate = false; return { o, w0: o.matrixWorld.clone(), pi: o.parent.matrixWorld.clone().invert() }; };
  const marteau = [], blocs = [];
  groupe.traverse((o) => {
    if (!o.isMesh) return;
    if (/^Core_knocker/.test(o.name)) marteau.push(mobile(o));
    else if (/^bloc-bois-\d$/.test(o.name)) blocs.push(mobile(o));
  });
  // le marteau, posé en travers des séparations au-dessus de C1 et C2, gênerait la carotte qui glisse dans C2 : il est
  // rangé dans la rangée C7, à gauche (la carotte sort par gravité, il ne sert pas) ; la rangée avant (C9) reçoit la
  // tête et le bord avant de la caisse, le tube vide qui attend ; à droite de C7 et C8 passe la lance du tube qui va à
  // la bracket
  const boite = new THREE.Box3();
  for (const m of marteau) boite.union(new THREE.Box3().setFromObject(m.o));
  const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
  _m.makeTranslation(0, 0, Z_C7 - boite.getCenter(_v).z);
  for (const m of marteau) { m.w0.premultiply(_m); m.o.matrix.multiplyMatrices(m.pi, m.w0); m.o.matrixWorldNeedsUpdate = true; }
  // les blocs de profondeur étaient debout dans la rangée C2, où va la carotte : ils sont rangés dans C1, juste derrière
  for (const b of blocs) { b.w0.premultiply(_m.makeTranslation(0, 0, Z_C1 - Z_C2 + 0.004)); b.o.matrix.multiplyMatrices(b.pi, b.w0); b.o.matrixWorldNeedsUpdate = true; }
  const blocP = blocs.find((b) => b.o.name === 'bloc-bois-1') || blocs[0] || null; // celui qui marque la course
  const bb = new THREE.Box3();
  if (blocP) bb.setFromObject(blocP.o);
  const cBloc = bb.getCenter(new THREE.Vector3()), hBloc = bb.max.y - bb.min.y;
  const poserMobile = (m, M) => { m.o.matrix.multiplyMatrices(m.pi, _m2.multiplyMatrices(M, m.w0)); m.o.matrixWorldNeedsUpdate = true; };

  // --- carotte de la course : morceaux (longueurs tirées au hasard, toujours les mêmes pour une tige donnée). Dans le
  // tube, ils se suivent sur son axe, le moins profond au bout ouvert ; ils sortent par gravité, le premier poussé vers
  // la gauche par les suivants : C2 (moitié haute, lue d'abord), puis C3 (moitié profonde, finie par le bloc).
  const geo = new THREE.CylinderGeometry(rCarotte, rCarotte, 1, 14).rotateZ(-Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({ color: 0x6f6c66, roughness: 0.55, metalness: 0 }); // roc frais et mouillé, plus foncé que la carotte sèche du décor (valeur d'aspect)
  const MAX = 48;
  const carotte = new THREE.InstancedMesh(geo, mat, MAX);
  carotte.name = 'carotte-course';
  carotte.castShadow = carotte.receiveShadow = true;
  carotte.count = 0;
  carotte.frustumCulled = false;
  const AXE_X = new THREE.Vector3(1, 0, 0), AXE_Z = new THREE.Vector3(0, 0, 1);
  const pieces = []; // { a, b, z, rot } : place finale dans la rangée (x de a à b, z)
  let nRun = null, n3 = 0;
  const lg = [0, 0], g0 = [0, 0]; // longueur du train de chaque rangée (C2, C3) et x de son bout gauche
  function morceaux(run) {
    if (run === nRun) return;
    nRun = run;
    pieces.length = 0;
    let graine = ((run * 9301 + 49297) % 233280 + 233280) % 233280;
    const hasard = () => { graine = (graine * 9301 + 49297) % 233280; return graine / 233280; };
    const rangee = (x0, x1, z) => { // de droite (x1, le plus profond) à gauche
      let x = x1;
      while (x - x0 > 0.03 && pieces.length < MAX) {
        const l = Math.min(x - x0, 0.06 + 0.34 * hasard());
        pieces.push({ a: x - l + 0.002, b: x - 0.002, z: z + (hasard() - 0.5) * 0.004, rot: hasard() * 6.28 });
        x -= l;
      }
    };
    rangee(X_G + 0.003, X_FIN3 - BLOC - 0.002, Z_C3); // moitié profonde : rangée C3, jusqu'au bloc
    n3 = pieces.length;
    rangee(X_G + 0.003, X_D - 0.003, Z_C2); // moitié haute : rangée C2 (lue avant C3)
    for (const [j, i0, i1] of [[0, n3, pieces.length], [1, 0, n3]]) {
      let a = Infinity, b = -Infinity;
      for (let i = i0; i < i1; i++) { a = Math.min(a, pieces[i].a); b = Math.max(b, pieces[i].b); }
      lg[j] = b - a + 0.004; g0[j] = a;
    }
  }
  const _pi = new THREE.Vector3(), _pr = new THREE.Vector3(), _qi = new THREE.Quaternion(), _qr = new THREE.Quaternion();
  /**
   * Morceaux [i0, i1) d'une rangée : sortis de kr (0 : tous dans le tube, 1 : tous couchés à leur place). Le train
   * est poussé vers la gauche : un morceau est à c + décalage ; à droite de la bouche, il est dans le tube (sur son
   * axe, à la même distance de la bouche) ; à la bouche, il bascule de la pente du tube à plat dans la rangée.
   * dec : distance en plus le long du tube ; attend : la moitié C3, encore derrière la moitié C2.
   */
  function poserMorceaux(i0, i1, j, kr, bouche, u, qu, dec, attend) {
    const decal = (1 - kr) * (lg[j] + 0.03);
    for (let i = i0; i < i1; i++) {
      const P = pieces[i], l = P.b - P.a, c = (P.a + P.b) / 2 + decal;
      const d = c - (j ? E_C3.x : E_C2.x) + dec; // distance à la bouche le long du tube (positive : dedans)
      _pi.copy(bouche).addScaledVector(u, d);
      _qi.copy(qu).multiply(_q2.setFromAxisAngle(AXE_X, P.rot));
      _pr.set(c, FOND + rCarotte, P.z);
      _qr.setFromAxisAngle(AXE_X, P.rot);
      const w = kr >= 1 ? 1 : attend ? 0 : lisse((l / 2 - d) / (l + 0.02)); // 0 : dans le tube ; 1 : couché dans la rangée
      _v.lerpVectors(_pi, _pr, w);
      _v.y += 0.012 * Math.sin(Math.PI * w); // il tombe du bord du tube
      _q.slerpQuaternions(_qi, _qr, w);
      _m.compose(_v, _q, _s.set(l, 1, 1));
      carotte.setMatrixAt(i, _m);
    }
    _s.set(1, 1, 1);
  }

  // --- tube : bout de la lance L et direction u (du bas vers le haut du tube, vers le boîtier d'arrache-carotte)
  const dirVers = (a, b, out) => out.subVectors(b, a).normalize();
  const U_BRACKET = dirVers(L_BRACKET, CREUX, new THREE.Vector3());
  const J_BRACKET = L_BRACKET.clone().addScaledVector(U_BRACKET, lTete); // joint tube-tête, tube sur la bracket
  // pente pour que le haut du tube passe au-dessus du devant du coffre (1,47 m à x −4,92, marge comprise) quand la
  // lance est en x ; nulle tant que le bout avant n'arrive pas au coffre (lance à gauche de x −8,5)
  const penteCoffre = (x) => Math.atan(0.33 / Math.max(0.3, -4.92 - x)) * lisse((x - xLance) / 0.35);
  // le bout avant du tube (sa tête de carottier vers le coffre) reste à gauche de la clôture (Cloture_cage001, x −2,96) :
  // la lance qui approche du coffre relève le tube d'autant
  const X_CLOTURE = -3.1;
  const pente = (x) => Math.max(penteCoffre(x), Math.acos(Math.min(1, (X_CLOTURE - x) / longueur)));
  const U_DRESSE = new THREE.Vector3(Math.cos(A_DRESSE), Math.sin(A_DRESSE), 0);
  const L_AU_DESSUS = new THREE.Vector3(X_BRACKET, Y_LANCE, mix(Z_AV, L_BRACKET.z, 0.6));
  const U_AU_DESSUS = dirVers(L_AU_DESSUS, AU_DESSUS, new THREE.Vector3());
  /** Tube entre sa place couchée au bord de la caisse (k = 0) et la bracket (k = 1) : lance en L, direction u. */
  function chemin(k, L, u) {
    if (k <= K_PLAT) { // soulevé de sa place
      L.set(xLance, mix(Y_AV, Y_LANCE, lisse(k / K_PLAT)), Z_AV);
      return u.set(1, 0, 0);
    }
    if (k <= K_COULE) { // la lance glisse sur la caisse vers le coffre ; le haut passe au-dessus du devant du coffre
      const x = mix(xLance, X_BRACKET, lisse((k - K_PLAT) / (K_COULE - K_PLAT))), a = pente(x);
      L.set(x, Y_LANCE, Z_AV);
      return u.set(Math.cos(a), Math.sin(a), 0);
    }
    L.set(X_BRACKET, Y_LANCE, Z_AV);
    if (k <= K_DRESSE) { // dressé au-dessus du coffre
      const a = mix(pente(X_BRACKET), A_DRESSE, lisse((k - K_COULE) / (K_DRESSE - K_COULE)));
      return u.set(Math.cos(a), Math.sin(a), 0);
    }
    const kk = lisse((k - K_DRESSE) / (1 - K_DRESSE)); // le haut passe par-dessus le bras avant et se couche dans le creux
    L.z = mix(Z_AV, L_BRACKET.z, kk);
    if (kk < 0.6) u.lerpVectors(U_DRESSE, U_AU_DESSUS, kk / 0.6).normalize();
    else u.lerpVectors(U_AU_DESSUS, U_BRACKET, (kk - 0.6) / 0.4).normalize();
    return devantParoi(L, u);
  }
  /** Haut du tube gardé devant la paroi (z ≥ zHaut) : u tourné autour de la verticale, sa pente gardée. */
  function devantParoi(L, u) {
    if (L.z + u.z * longueur >= zHaut) return u;
    const h = Math.hypot(u.x, u.z);
    u.z = Math.max(-h, (zHaut - L.z) / longueur);
    u.x = Math.sqrt(Math.max(0, h * h - u.z * u.z));
    return u;
  }
  /** Avancement sur le chemin place couchée → bracket au temps tv (sur la bracket, puis le retour à la place). */
  function kChemin(tv) {
    const u = (a, b) => borne((tv - a) / (b - a));
    if (tv < V.retour0) return 1;
    if (tv < V.retire) return mix(1, K_DRESSE, u(V.retour0, V.retire));
    if (tv < V.glisse2) return mix(K_DRESSE, K_PLAT, u(V.retire, V.glisse2));
    if (tv < V.pose2) return K_PLAT * (1 - u(V.glisse2, V.pose2));
    return 0;
  }
  const surChemin = (tv) => tv >= V.retour0 && tv < V.pose2;

  // --- pose par bascule (option bascule ; voir C_HANCHE_TABLE) : lance en L, direction u, pour s de −1 à 4
  const Y_SOL = 0.227 + rTube; // axe du tube dont le bout repose sur le plancher
  /** Lance au plancher, à la distance D du creux, le tube tourné de CAP_BASCULE (vu de dessus). */
  const surSol = (D) => { const h = Math.sqrt(D * D - (CREUX.y - Y_SOL) ** 2); return new THREE.Vector3(CREUX.x - h * Math.cos(CAP_BASCULE), Y_SOL, CREUX.z + h * Math.sin(CAP_BASCULE)); };
  const F1 = surSol(longueur + E_AV), F2 = surSol(longueur - E_DANS); // lance basculée, puis tube enfilé
  const U1 = dirVers(F1, CREUX, new THREE.Vector3()), C_B1 = F1.clone().addScaledVector(U1, longueur / 2);
  const lanceC = new THREE.CatmullRomCurve3([F2.clone(), ...W_LANCE.map((w) => w.clone())], false, 'centripetal');
  const C_PLACE = new THREE.Vector3(xLance + longueur / 2, Y_AV, Z_AV); // centre du tube couché à sa place d'attente
  const C_DEVANT = new THREE.Vector3(C_PLACE.x, C_HANCHE_TABLE.y, C_HANCHE_TABLE.z); // à la hanche devant sa place
  const _qa1 = new THREE.Quaternion(), _qa2 = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), U1);
  const _cB = new THREE.Vector3(), _ux = new THREE.Vector3(1, 0, 0);
  /** Tube à l'avancement s (voir C_HANCHE_TABLE) : lance en L, direction u (vers le haut du tube). */
  function cheminBascule(s, L, u) {
    if (s < 0) { // à la hanche ou posé à sa place d'attente : horizontal
      if (s < -0.5) { const k = lisse((s + 1) / 0.5); _cB.lerpVectors(C_PLACE, C_DEVANT, k); _cB.y = mix(Y_AV, C_DEVANT.y, lisse(k / 0.6)); }
      else _cB.lerpVectors(C_DEVANT, C_HANCHE_TABLE, lisse((s + 0.5) / 0.5));
      u.copy(_ux);
      return L.copy(_cB).addScaledVector(u, -longueur / 2);
    }
    if (s < 1) { // bascule autour de la hanche : la lance descend au plancher, le haut monte devant l'encoche
      const k = lisse(s);
      _cB.lerpVectors(C_HANCHE_TABLE, C_B1, k);
      u.copy(_ux).applyQuaternion(_qa1.identity().slerp(_qa2, k));
      return L.copy(_cB).addScaledVector(u, -longueur / 2);
    }
    if (s < 2) L.lerpVectors(F1, F2, lisse(s - 1)); // enfilé : la lance glisse sur le plancher, le haut passe dans l'encoche
    else if (s < S_LEVE) L.copy(F2); // posé sur le plancher et dans le Y : il va de son milieu à la lance
    else if (s < 3) lanceC.getPointAt(lisse((s - S_LEVE) / (3 - S_LEVE)), L); // lance montée du plancher sur la caisse
    else L.lerpVectors(W_LANCE[W_LANCE.length - 1], L_BRACKET, lisse(Math.min(1, s - 3))); // glissée sur la caisse
    return dirVers(L, CREUX, u);
  }
  // prises des mains (distance au bout de la lance) : près du centre de gravité pendant la bascule (gauche plus bas,
  // côté lance) ; près de la lance quand il la monte du plancher (elles glissent vers le bout à mesure qu'elle monte)
  const PRISE_B = [longueur / 2 - 0.3, longueur / 2 + 0.16], PRISE_SOL = [0.75, 1.1], PRISE_CAISSE = [0.06, 0.24];
  /** Prises (0 : gauche, 1 : droite) sur le tube à l'avancement s : distances au bout de la lance. */
  const dPrise = (s, i) => (s <= 2.15 ? PRISE_B[i] : mix(PRISE_SOL[i], PRISE_CAISSE[i], lisse(Math.min(1, (s - S_LEVE) / 0.6))));
  const _Lb = new THREE.Vector3(), _ub = new THREE.Vector3();
  /** Tube à l'avancement s : centre c et rotation q (axe x vers le bout avant) ; prises des mains dans h si donné. */
  function poseBascule(s, c, q, h) {
    cheminBascule(s, _Lb, _ub);
    c.copy(_Lb).addScaledVector(_ub, longueur / 2);
    q.setFromUnitVectors(X, _ub);
    if (h) for (let i = 0; i < 2; i++) h[i].copy(_Lb).addScaledVector(_ub, dPrise(s, i));
    return c;
  }
  // places de l'aide-foreur (sol) le long du chemin par bascule : du côté de l'allée, face au tube, à 0,4 m de ses
  // prises ; jamais plus près que zMin de la paroi (bassin à 0,25 m au moins de l'axe d'un tube couché au bord de la
  // caisse). sens : +1, il repart vers la porte avec le tube à la hanche (tube vide) ; −1, il arrive de la porte.
  const N_B = new THREE.Vector3(Math.sin(CAP_BASCULE), 0, Math.cos(CAP_BASCULE)); // de l'axe du tube vers l'allée
  const CAP_B = Math.atan2(-N_B.x, -N_B.z), Z_HANCHE_P = C_HANCHE_TABLE.z + 0.28; // face au tube basculé ; porté à sa droite
  const _hP = [new THREE.Vector3(), new THREE.Vector3()], _cP = new THREE.Vector3(), _qP = new THREE.Quaternion(), _nP = new THREE.Vector3();
  const angleB = (a, b, k) => { const d = ((b - a) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI; return a + d * k; };
  /** Place (out.p, sol) et cap (out.cap) de l'aide-foreur à l'avancement s. */
  const D_LANCE = 0.62; // bassin → prises quand il soulève la lance du plancher (genoux hors du tube)
  function placeBascule(s, zMin, sens, out) {
    if (s < -0.5) { // devant la place d'attente : il pose le tube (ou le prend), puis se tourne vers son chemin
      const k = lisse((s + 1) / 0.5);
      out.p.set(C_PLACE.x, 0, mix(Z_POSE, Z_HANCHE_P, k));
      out.cap = angleB(-Math.PI, sens > 0 ? Math.PI / 2 : -Math.PI / 2, lisse((k - 0.2) / 0.8));
      return out;
    }
    if (s < 0) { out.p.set(mix(C_PLACE.x, C_HANCHE_TABLE.x, lisse((s + 0.5) / 0.5)), 0, Z_HANCHE_P); out.cap = sens > 0 ? Math.PI / 2 : -Math.PI / 2; return out; }
    poseBascule(s, _cP, _qP, _hP);
    const m = _hP[0].add(_hP[1]).multiplyScalar(0.5); // milieu des prises
    if (s < 1) { // il se tourne vers la table pendant la bascule
      const k = lisse(s);
      _nP.copy(N_B).multiplyScalar(0.4);
      out.p.set(mix(C_HANCHE_TABLE.x, m.x + _nP.x, k), 0, mix(Z_HANCHE_P, m.z + _nP.z, k));
      out.cap = angleB(-Math.PI / 2, CAP_B, k);
    } else if (s <= 2) { out.p.set(m.x, 0, m.z).addScaledVector(N_B, 0.4); out.cap = CAP_B; }
    else if (s < S_LEVE) { // il va du milieu du tube posé à sa lance (prises de l'une à l'autre)
      const k = lisse((s - 2) / (S_LEVE - 2));
      poseBascule(2, _cP, _qP, _hP); const ax = (_hP[0].x + _hP[1].x) / 2, az = (_hP[0].z + _hP[1].z) / 2;
      poseBascule(S_LEVE, _cP, _qP, _hP); const bx = (_hP[0].x + _hP[1].x) / 2, bz = (_hP[0].z + _hP[1].z) / 2;
      out.p.set(mix(ax + 0.4 * N_B.x, bx + D_LANCE * N_B.x, k), 0, mix(az + 0.4 * N_B.z, bz + D_LANCE * N_B.z, k)); out.cap = CAP_B;
    } else { // près de la lance : il se tourne peu à peu face à la caisse
      const k = lisse(Math.min(1, (s - S_LEVE) / (3 - S_LEVE)));
      _nP.copy(N_B).lerp(Z_P, k).normalize();
      out.p.set(m.x, 0, m.z).addScaledVector(_nP, mix(D_LANCE, 0.42, lisse((s - 2.9) / 0.5))); // genoux loin du tube quand il est bas
      out.cap = angleB(CAP_B, -Math.PI, k);
    }
    out.p.z = Math.max(out.p.z, zMin);
    return out;
  }
  const Z_P = new THREE.Vector3(0, 0, 1), Z_POSE = -1.22; // devant le tube couché à sa place (bassin à 0,3 m de son axe)
  // pas faits le long du chemin (avec les tours sur place, TOUR m par radian) : table cumulée, par zMin
  const N_PAS = 500, TOUR_B = 0.7, tablesPas = new Map();
  const _pl = { p: new THREE.Vector3(), cap: 0 };
  /** Pas faits de s0 à s1 (sens, zMin) le long du chemin par bascule. */
  function pasBascule(s0, s1, zMin, sens) {
    const cle = zMin + ':' + sens;
    let T = tablesPas.get(cle);
    if (!T) {
      T = new Float64Array(N_PAS + 1);
      placeBascule(-1, zMin, sens, _pl); let x = _pl.p.x, z = _pl.p.z, c = _pl.cap;
      for (let i = 1; i <= N_PAS; i++) {
        placeBascule(-1 + 5 * i / N_PAS, zMin, sens, _pl);
        T[i] = T[i - 1] + Math.hypot(_pl.p.x - x, _pl.p.z - z) + TOUR_B * Math.abs(angleB(c, _pl.cap, 1) - c);
        x = _pl.p.x; z = _pl.p.z; c = _pl.cap;
      }
      tablesPas.set(cle, T);
    }
    const f = (s) => { const v = (Math.max(-1, Math.min(4, s)) + 1) / 5 * N_PAS, i = Math.min(N_PAS - 1, Math.floor(v)); return mix(T[i], T[i + 1], v - i); };
    return Math.abs(f(s1) - f(s0));
  }
  /** Genoux pliés (m) et tronc penché en plus (rad) à l'avancement s : la lance au plancher (bascule, il la prend ou la
   *  pose), il pousse la lance sur la caisse (bras loin devant), il prend ou pose le tube à sa place. */
  function plieBascule(s, out) {
    const bosse = (a, b, c, d) => Math.min(lisse((s - a) / (b - a)), 1 - lisse((s - c) / (d - c)));
    const sol = bosse(1.9, S_LEVE, S_LEVE + 0.05, 2.75), bas = bosse(0.6, 1, 1.1, 1.6), loin = bosse(2.8, 3.2, 4.0, 4.3), place = bosse(-1.05, -1, -0.95, -0.7);
    const bas2 = bosse(0.1, 0.5, 1.6, 2.05); // mains basses pendant la bascule
    const hanche = bosse(-0.7, -0.5, -0.15, 0); // tube vide à la hanche : un peu fléchi, la main gauche l'atteint
    out.plie = 0.36 * sol + 0.06 * bas + 0.12 * bas2 + 0.06 * loin + 0.1 * place + 0.05 * hanche;
    out.penche = 0.3 * sol + 0.05 * bas + 0.1 * bas2 + 0.3 * loin + 0.12 * place;
    return out;
  }
  // fin du vidage par bascule (V.retour0 → V.pose2, même chemin à l'envers) : instants, en parts de cette durée
  const FB = { r1: 0.8 / 9, r2: 3.0 / 9, r3: 4.8 / 9, r4: 5.7 / 9, r5: 7 / 9, r6: 8 / 9 };
  const tFB = (k) => mix(V.retour0, V.pose2, FB[k]);
  /** Avancement s du tube vidé (4 → −1) au temps tv de la fin du vidage. */
  function sFin(tv) {
    const u = (a, b) => borne((tv - a) / (b - a));
    if (tv < V.retour0) return 4;
    if (tv < tFB('r1')) return 4 - u(V.retour0, tFB('r1'));
    if (tv < tFB('r2')) return 3 - (3 - S_LEVE) * u(tFB('r1'), tFB('r2'));
    if (tv < tFB('r3')) return S_LEVE - (S_LEVE - 2) * u(tFB('r2') + 0.3, tFB('r3') - 0.2); // il va de la lance au milieu
    if (tv < tFB('r4')) return 2 - u(tFB('r3'), tFB('r4'));
    if (tv < tFB('r5')) return 1 - u(tFB('r4'), tFB('r5'));
    if (tv < tFB('r6')) return -0.5 * u(tFB('r5'), tFB('r6'));
    return -0.5 - 0.5 * u(tFB('r6'), V.pose2);
  }
  const _L = new THREE.Vector3(), _b = new THREE.Vector3(), _u = new THREE.Vector3();
  /**
   * Tube au temps tv : joint (bas du tube sans sa tête) en b, direction u. Sur la bracket : en pente, posé dans le
   * creux ; descendu (tête enlevée), son bout ouvert va de son joint au bout droit de C2, passe à C3, puis remonte.
   */
  function tubeA(tv, pl, b, u) {
    const uu = (a, c) => lisse((tv - a) / (c - a));
    if (tv < V.desc0 || tv >= V.retour0) {
      if (bascule) cheminBascule(sFin(tv), _L, u); else chemin(kChemin(tv), _L, u);
      return b.copy(_L).addScaledVector(u, lTete);
    }
    if (tv < V.desc) b.lerpVectors(J_BRACKET, E_C2, uu(V.desc0, V.desc));
    else if (tv < V.c2) b.copy(E_C2);
    else if (tv < V.chg) { const k = uu(V.c2, V.chg); b.lerpVectors(E_C2, E_C3, k); b.y += 0.015 * Math.sin(Math.PI * k); }
    else if (tv < V.c3) b.copy(E_C3);
    else if (tv < V.monte) b.lerpVectors(E_C3, J_BRACKET, uu(V.c3, V.monte));
    else b.copy(J_BRACKET);
    return dirVers(b, CREUX, u);
  }

  // --- tête (backend) du tube : objet du tube qui la montre (forme simple ou tête du catalogue, userData.x0 : sa place
  // sur le tube), tournée autour de l'axe du tube (dévissée), décalée vers la lance, ou portée et posée dans C9
  const N_TOURS = 3, PAS = 0.004; // tours pour dévisser à la main, pas du filet (m, valeur d'aspect)
  const _qt = new THREE.Quaternion(), _Mt = new THREE.Matrix4(), _Mj = new THREE.Matrix4(), _Mj2 = new THREE.Matrix4(), _pj = new THREE.Vector3(), _pj2 = new THREE.Vector3();
  const _sj = new THREE.Vector3(), _qj = new THREE.Quaternion(), _qj2 = new THREE.Quaternion();
  /** Repère du joint de la tête vissée sur le tube de repère Mt (monde), tête tournée de rot et sortie de dx. */
  const jointSurTube = (Mt, rot, dx, out) => out.copy(Mt).multiply(_m.makeTranslation(-LB - dx, 0, 0)).multiply(_m2.makeRotationX(-rot));
  /** Repère du joint de la tête couchée dans C9 (sa lance vers −x). */
  const jointC9 = (out) => out.makeTranslation(P_C9.x, P_C9.y, P_C9.z);
  /** Tête (objet o du tube de repère Mt) à son repère de joint Mj (monde). */
  function poserTeteA(o, Mt, Mj) {
    const h = o.userData.x0 ?? 0; // place de l'objet sur le tube : joint à x = −LB
    o.matrixAutoUpdate = false;
    o.matrix.copy(Mt).invert().multiply(Mj).multiply(_m.makeTranslation(LB + h, 0, 0));
    o.matrixWorldNeedsUpdate = true;
  }
  function teteEnPlace(o) {
    if (!o) return;
    o.matrixAutoUpdate = false;
    o.matrix.makeTranslation(o.userData.x0 ?? 0, 0, 0);
    o.matrixWorldNeedsUpdate = true;
  }
  /** Entre deux repères de joint (interpolés, levés en arc de haut). */
  const entre = (A, B, k, haut, out) => {
    A.decompose(_pj, _qj, _sj); B.decompose(_pj2, _qj2, _sj);
    _pj.lerp(_pj2, k); _pj.y += haut * Math.sin(Math.PI * k);
    return out.compose(_pj, _qj.slerp(_qj2, k), _s.set(1, 1, 1));
  };

  // places de l'aide-foreur (sol), face à la table : cap π (vers −z)
  // devant le milieu du tube couché au bord de la caisse (lance déplacée : entre ses mains, sans aller dans l'escalier)
  const S_T = new THREE.Vector3(xLance === X_AV ? -7.06 : Math.max(X_MIN, Math.min(-5.45, xLance + longueur / 2 - 0.005)), 0, bascule ? -1.22 : Z_A);
  const S_K = new THREE.Vector3(-5.58, 0, -1.42); // devant la bracket, entre la table et le coffre
  const W = new THREE.Vector3(J_BRACKET.x, 0, J_BRACKET.z + RECUL_CLES); // devant le joint tube-tête (clés, tête à la main)
  const S9 = new THREE.Vector3(-6.12, 0, Z_A); // pose la tête dans la rangée avant
  const SD = new THREE.Vector3(-5.66, 0, -1.4); // descend le tube, guide la carotte
  const S6 = new THREE.Vector3(-5.95, 0, Z_A); // bloc de profondeur
  const SC = new THREE.Vector3(X_SC, 0, Z_A); // devant les deux clés à tube du panneau
  const PASSE = new THREE.Vector3(-4.45, 0, -0.78); // dans l'allée, devant le coffre rouge
  const allerC = new THREE.CatmullRomCurve3([q0.clone(), PASSE, SC.clone()], false, 'centripetal');
  const retourC = new THREE.CatmullRomCurve3([S_T.clone(), PASSE, q0.clone()], false, 'centripetal');
  const L_ALLER = allerC.getLength(), L_RETOUR = retourC.getLength();
  const CAP_T = Math.PI;
  const angle = (a, b, k) => { const d = ((b - a) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI; return a + d * k; };
  const capCourbe = (c, k) => { const t = c.getTangentAt(Math.min(0.999, Math.max(0.001, k))); return Math.atan2(t.x, t.z); };

  // prises des mains sur le tube porté (distance au bout de la lance, le long du tube) : de part et d'autre du milieu
  // quand il est presque à plat, puis plus bas à mesure qu'il monte, jamais plus haut que l'épaule (Y_EPAULE)
  const Y_EPAULE = 1.62;
  const _hp = [new THREE.Vector3(), new THREE.Vector3()], _Lh = new THREE.Vector3(), _uh = new THREE.Vector3();
  /** Prises des mains (0 : gauche, côté lance ; 1 : droite) sur le tube porté, au temps tv. */
  function prisesChemin(tv, pl) {
    const k = kChemin(tv);
    chemin(k, _Lh, _uh);
    const kg = borne((k - K_PLAT) / (K_DRESSE - K_PLAT));
    const dMax = _uh.y > 0.05 ? (Y_EPAULE - _Lh.y) / _uh.y : 9;
    const d1 = Math.min(mix(longueur / 2 + 0.22, 0.72, kg), dMax), d0 = Math.min(mix(longueur / 2 - 0.23, 0.3, kg), d1 - 0.42);
    _hp[0].copy(_Lh).addScaledVector(_uh, d0);
    _hp[1].copy(_Lh).addScaledVector(_uh, d1);
    return _hp;
  }
  /** x de l'aide-foreur qui porte le tube : entre ses mains, sans aller dans l'escalier. */
  const xPorte = (tv, pl) => { const h = prisesChemin(tv, pl); return Math.max(X_MIN, Math.min(-5.45, (h[0].x + h[1].x) / 2)); };

  // déplacements devant la table : [début, fin, x au début, x à la fin, avancement, z au début, z à la fin]. Pour les
  // clés, il recule devant le joint (z), les manches tournés vers lui.
  // fin du vidage par bascule : il va du panneau des clés à la lance du tube posé, puis suit le chemin par bascule à
  // l'envers (placeBascule ; ce second segment ne compte que les pas faits). Personne n'attend couché au bord de la
  // caisse : il peut s'approcher à 0,8 m de la paroi.
  const Z_VIDAGE = -1.4;
  function finBascule(k) {
    placeBascule(4, Z_VIDAGE, -1, _pl);
    const lFin = pasBascule(4, -1, Z_VIDAGE, -1);
    return [
      [V.cles2 + C.lache, V.retour0 - 0.2, SC.x, _pl.p.x, k(V.cles2 + C.lache, V.retour0 - 0.2), Z_A, _pl.p.z],
      [V.retour0, V.pose2, 0, lFin, (tv) => pasBascule(4, sFin(tv), Z_VIDAGE, -1) / lFin, 0, 0],
    ];
  }
  function segments(pl) {
    const k = (a, b) => (tv) => lisse((tv - a) / (b - a));
    const suit = (a, b, x0, x1) => (tv) => (Math.abs(x1 - x0) < 1e-6 ? 1 : borne((xPorte(tv, pl) - x0) / (x1 - x0)));
    const xT = xPorte(V.pose2, pl), xK = xPorte(V.retour0, pl);
    const cles = (tA) => [
      [tA + C.porte, tA + C.s1, SC.x, W.x, k(tA + C.porte, tA + C.s1), Z_A, W.z],
      [tA + C.porte2, tA + C.sc, W.x, SC.x, k(tA + C.porte2, tA + C.sc), W.z, Z_A],
    ];
    return [
      ...cles(V.cles),
      [V.cles + C.lache, V.dev0, SC.x, W.x, k(V.cles + C.lache, V.dev0), Z_A, W.z],
      [V.devisse, V.pose - 0.3, W.x, S9.x, k(V.devisse, V.pose - 0.3), W.z, Z_A],
      [V.pose + 0.1, V.desc0, S9.x, SD.x, k(V.pose + 0.1, V.desc0), Z_A, SD.z],
      [V.monte + 0.1, V.bloc0 + 0.4, SD.x, S6.x, k(V.monte + 0.1, V.bloc0 + 0.4), SD.z, Z_A],
      [V.bloc + 0.2, V.reprend - 0.6, S6.x, S9.x, k(V.bloc + 0.2, V.reprend - 0.6)],
      [V.reprend, V.vis0, S9.x, W.x, k(V.reprend, V.vis0), Z_A, W.z],
      [V.vis + 0.1, V.cles2 - 0.2, W.x, SC.x, k(V.vis + 0.1, V.cles2 - 0.2), W.z, Z_A],
      ...cles(V.cles2),
      ...(bascule ? finBascule(k) : [
        [V.cles2 + C.lache, V.retour0 - 0.2, SC.x, xK, k(V.cles2 + C.lache, V.retour0 - 0.2), Z_A, S_K.z],
        [V.retour0, V.pose2, xK, xT, suit(V.retour0, V.pose2, xK, xT), S_K.z, Z_A],
      ]),
    ];
  }

  /** Aide-foreur pendant le vidage : position au sol (out.p), cap (out.cap), pas faits (out.d) ; pl : place du tube. */
  function trajet(tv, out, pl) {
    if (tv < V.table) { // de la porte aux clés du panneau
      const k = lisse(tv / V.table);
      allerC.getPointAt(k, out.p);
      out.cap = angle(angle(cap0, capCourbe(allerC, 0.05), lisse(k / 0.15)), CAP_T, lisse((k - 0.8) / 0.2));
      out.d = L_ALLER * k;
      return out;
    }
    const seg = segments(pl);
    let d = L_ALLER, x = SC.x, z = Z_A;
    for (const [a, b, x0, x1, f, z0 = Z_A, z1 = Z_A] of seg) {
      if (tv < a) break;
      const k = tv >= b ? 1 : f(tv);
      x = mix(x0, x1, k); z = mix(z0, z1, k);
      d += Math.hypot(x1 - x0, z1 - z0) * k;
    }
    if (tv >= V.revisse) { // retour à la porte
      const k = lisse((Math.min(tv, V.fin) - V.revisse) / (V.fin - V.revisse));
      retourC.getPointAt(k, out.p);
      out.cap = angle(angle(CAP_T, capCourbe(retourC, 0.05), lisse(k / 0.2)), cap0, lisse((k - 0.85) / 0.15));
      out.d = d + L_RETOUR * k;
      return out;
    }
    out.p.set(x, 0, z); out.cap = CAP_T; out.d = d;
    if (bascule && tv >= V.retour0) placeBascule(sFin(tv), Z_VIDAGE, -1, out); // (pas : finBascule)
    return out;
  }

  const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);
  const mains = [0, 1].map(() => ({ p: new THREE.Vector3(), axe: new THREE.Vector3(), serre: 1, poids: 0, recul: 0.075 }));
  const regard = new THREE.Vector3();
  const _a = new THREE.Vector3(), _c = new THREE.Vector3(), _f = new THREE.Vector3();
  const fondu = (tv, a, b, dp, dl = dp) => Math.min(lisse((tv - a) / dp), 1 - lisse((tv - b + dl) / dl)); // prend à a, lâche à b

  // --- clés à tube du panneau (cles-tube.js) : 0 à gauche (elle va sur le tube), 1 à droite (sur la tête)
  const cles = creerCles(groupe);
  const RAD = Math.PI / 180, JEU = R_CLE * 0.001 - rTube; // jeu des mâchoires (clé N sur un tube plus mince)
  const qRepos = cles.ok ? cles.repos.map((M) => new THREE.Quaternion().setFromRotationMatrix(M)) : [];
  const Mc = [new THREE.Matrix4(), new THREE.Matrix4()];
  const phiC = [0, 0], psiC = [0, 0];
  const _o = new THREE.Vector3(), _o2 = new THREE.Vector3(), _o3 = new THREE.Vector3(), _g = new THREE.Vector3();
  const _xt = new THREE.Vector3(), _yt = new THREE.Vector3(), _zt = new THREE.Vector3(), _ap = new THREE.Vector3();
  const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _mb = new THREE.Matrix4(), _un = new THREE.Vector3(1, 1, 1);
  const _corps = { p: new THREE.Vector3(), cap: 0, d: 0 };
  // repère du joint du tube sur la bracket (clés) : x sort du tube vers la tête (sens du dévissage), z à l'horizontale
  // vers l'aide-foreur, y perpendiculaire (vers le haut)
  const RJ = new THREE.Matrix4();
  {
    const xj = U_BRACKET.clone().negate(), zj = new THREE.Vector3(0, 1, 0).cross(xj).normalize(), yj = zj.clone().cross(xj);
    RJ.makeBasis(xj, yj, zj);
  }
  /** Séquence de clés en cours au temps tv : 0 (décoller la tête), 1 (la serrer) ou −1. */
  const sequenceCles = (tv) => (!cles.ok ? -1 : tv >= V.cles + C.main && tv < V.cles + C.lache ? 0
    : tv >= V.cles2 + C.main && tv < V.cles2 + C.lache ? 1 : -1);
  /**
   * Repère de la clé i en prise (out) pour la séquence s, tournée de psi autour de l'axe qui sort vers la tête (sens du
   * dévissage) ; rend dans _ap la direction d'où elle vient coiffer le tube. Pour décoller, on appuie sur la clé de la
   * tête (son z vers la tête : elle serre en tournant dans le sens positif) et on retient celle du tube, retournée ;
   * pour serrer, c'est l'inverse. Manches vers l'aide-foreur ; le sabot de la mâchoire de liaison porte sur le tube.
   * Calculé dans le repère du joint (RJ), puis mis en monde.
   */
  function enPrise(i, s, psi, out) {
    const appuie = (s === 0) === (i === 1), sz = appuie ? 1 : -1;
    const beta = (appuie ? BETA_APPUI : BETA_RETIENT) - psi;
    _xt.set(0, -Math.sin(beta), -Math.cos(beta)); // le manche part vers −x de l'outil
    _zt.set(sz, 0, 0);
    _yt.crossVectors(_zt, _xt);
    const ds = DIR_SABOT * RAD, da = APPROCHE * RAD;
    _o.set(i ? 0.035 : -0.15, 0, 0) // sur la tête, juste après le joint, ou sur le tube, 15 cm plus haut
      .addScaledVector(_xt, -JEU * Math.cos(ds)).addScaledVector(_yt, -JEU * Math.sin(ds));
    _ap.copy(_xt).multiplyScalar(Math.cos(da)).addScaledVector(_yt, Math.sin(da)).transformDirection(RJ);
    _o.applyMatrix4(RJ).add(J_BRACKET);
    _xt.transformDirection(RJ); _yt.transformDirection(RJ); _zt.transformDirection(RJ);
    return out.makeBasis(_xt, _yt, _zt).setPosition(_o);
  }
  // portée à la hanche, à côté de la jambe, la clé est tournée d'un quart de tour : son plan le long de la jambe,
  // son z déjà dans le sens où elle sera posée sur le tube (qPorte[0] : clé qu'on appuie, z vers +x ; [1] : retournée)
  const qPorte = [1, -1].map((sg) => qRepos.map((q) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), sg * Math.PI / 2).multiply(q)));
  /** Repère de la clé i droite (orientation q), prise de la main (PRISE_CLE) en g. */
  const portee = (q, g, out) => out.compose(_o3.copy(PRISE_CLE).applyQuaternion(q).negate().add(g), q, _un);
  /** Prise de la main sur la clé portée à côté de l'aide-foreur (à la hanche, en dehors des jambes), au temps tv. */
  const priseCorps = (i, tv, pl, out) => { trajet(tv, _corps, pl); return out.set(_corps.p.x + (i ? 0.36 : -0.36), 1.0, _corps.p.z - 0.08); };
  /**
   * Prise de la main (out) et direction du manche (dir) sur la clé de repère M, manche relevé de psi, u s après l'arrivée
   * aux clés : sur le tube, la main glisse vers le bout du manche.
   */
  const _tmM = new THREE.Matrix4();
  const priseDe = (M, u, psi, out, dir) => {
    const g = GLISSE * (lisse((u - C.s1) / (C.approche - C.s1)) - lisse((u - C.recule) / (C.porte2 - C.recule)));
    _tmM.multiplyMatrices(M, tourManche(psi, _mb));
    if (dir) dir.set(-1, 0, 0).transformDirection(_tmM);
    return out.copy(PRISE_CLE).setX(PRISE_CLE.x + g).applyMatrix4(_tmM);
  };
  /**
   * Clé i entre pendue (k = 0, soulevée de son clou) et portée (k = 1) : tirée vers lui et vers le côté au-dessus de la
   * caisse, tournée le long de la jambe, puis descendue devant le bord de la table.
   */
  function decroche(i, k, tv, pl, qp, out) {
    priseDe(cles.repos[i], 0, 0, _o2).y += 0.03;
    priseCorps(i, tv, pl, _g);
    const k1 = lisse(k / 0.55), k2 = lisse((k - 0.55) / 0.45);
    // relevée de 8 cm d'abord : la mâchoire crochet ouverte pend à 0,48 m sous la main
    _o2.set(mix(_o2.x, _g.x, k1), _o2.y + 0.08 * lisse(k / 0.2), mix(_o2.z, -1.4, k1)).lerp(_g, k2);
    return portee(_qa.copy(qRepos[i]).slerp(qp, k1), _o2, out);
  }
  /** Tour de la clé appuyée (rad) pendant la poussée, kf : 0 → 1 ; le premier tiers, le manche s'appuie et serre. */
  const tourForce = (kf) => COURSE * lisse((kf - 0.3) / 0.7);
  /** Relevé du manche (degrés) : relevé (LEVE) pour coiffer le tube et pour l'ôter, appuyé (0) pour serrer. */
  const releve = (u) => LEVE * (1 - lisse((u - C.ferme) / ((C.force - C.ferme) * 0.3)) + lisse((u - C.force) / (C.ouvre - C.force)));
  /**
   * Repère de la clé i au temps tv, séquence s ; ouverture de sa mâchoire crochet (phiC[i]) et relevé de son manche
   * (psiC[i]). Comme dans le catalogue : mâchoire ouverte et manche relevé, la clé coiffe le tube ; la mâchoire se
   * referme, le manche s'appuie (la coche presse l'ergot : la clé serre), puis la clé tourne.
   */
  function poseCle(i, s, tv, pl, out) {
    const u = tv - (s ? V.cles2 : V.cles), appuie = (s === 0) === (i === 1), qp = qPorte[appuie ? 0 : 1][i];
    phiC[i] = cles.OUVERT; psiC[i] = 0;
    if (u < C.prise) return out.copy(cles.repos[i]);
    if (u < C.leve) return out.copy(cles.repos[i]).premultiply(_mb.makeTranslation(0, 0.03 * lisse((u - C.prise) / (C.leve - C.prise)), 0));
    if (u < C.porte) return decroche(i, (u - C.leve) / (C.porte - C.leve), tv, pl, qp, out);
    if (u >= C.sc) { // raccrochée : remontée au-dessus de la table, puis posée sur son clou
      if (u < C.monte) return decroche(i, 1 - (u - C.sc) / (C.monte - C.sc), tv, pl, qp, out);
      return out.copy(cles.repos[i]).premultiply(_mb.makeTranslation(0, 0.03 * (1 - lisse((u - C.monte) / (C.pose - C.monte))), 0));
    }
    if (u < C.s1 || u >= C.porte2) return portee(qp, priseCorps(i, tv, pl, _o2), out);
    // sur le tube : rotation autour de son axe (psi), mâchoire fermée de C.contact à C.ouvre, manche relevé sauf pour serrer
    const kf = borne((u - C.ferme) / (C.force - C.ferme));
    const psi = appuie ? tourForce(kf) : 0.03 * Math.sin(Math.PI * lisse((kf - 0.3) / 0.7)); // celle qu'on retient cède à peine
    enPrise(i, s, psi, out);
    phiC[i] = cles.OUVERT * (1 - lisse((u - C.contact) / (C.ferme - C.contact)) + lisse((u - C.force) / (C.ouvre - C.force)));
    psiC[i] = releve(u);
    if (u >= C.approche && u < C.recule) { // approche le long de APPROCHE, et recul
      const kr = u < C.ouvre ? 1 - lisse((u - C.approche) / (C.contact - C.approche)) : lisse((u - C.ouvre) / (C.recule - C.ouvre));
      _o.setFromMatrixPosition(out).addScaledVector(_ap, 0.08 * kr);
      return out.setPosition(_o);
    }
    // entre portée et le départ de l'approche : la clé avance d'abord à côté de lui (loin du ventre), à la hauteur
    // d'arrivée, puis vient au-dessus (ou au-dessous) du tube et arrive le long de APPROCHE ; elle se couche (manche
    // vers l'aide-foreur) seulement près du tube, et se redresse dès qu'elle le quitte
    const k = u < C.approche ? (u - C.s1) / (C.approche - C.s1) : 1 - (u - C.recule) / (C.porte2 - C.recule);
    psiC[i] *= lisse(k); // le manche se relève en chemin (pendue et portée, il est appuyé)
    _o2.setFromMatrixPosition(out).addScaledVector(_ap, 0.08); // départ de l'approche
    _qb.setFromRotationMatrix(out);
    portee(qp, priseCorps(i, tv, pl, _g), _mb);
    _o.setFromMatrixPosition(_mb); // mâchoire de la clé portée
    _o3.copy(_o2).addScaledVector(_ap, 0.15); // sur la ligne d'approche
    _xt.set(_o.x, _o3.y + (_ap.y > 0.5 ? 0.25 : 0), _o3.z); // à côté de lui, à la distance d'arrivée (plus haut s'il coiffe le tube par-dessus)
    const kk = lisse(k), a = (1 - kk) ** 3, b2 = 3 * (1 - kk) ** 2 * kk, c = 3 * (1 - kk) * kk * kk, d = kk ** 3;
    _o.multiplyScalar(a).addScaledVector(_xt, b2).addScaledVector(_o3, c).addScaledVector(_o2, d);
    _qa.copy(qp).slerp(_qb, lisse((k - 0.35) / 0.65));
    return out.compose(_o, _qa, _un);
  }
  /** Clés au temps tv : posées (ou pendues) ; rend la séquence en cours (−1 : aucune). */
  function poserCles(tv, pl) {
    const s = pl ? sequenceCles(tv) : -1;
    if (s < 0) { if (cles.ok) cles.ranger(); return s; }
    for (let i = 0; i < 2; i++) { poseCle(i, s, tv, pl, Mc[i]); cles.poser(i, Mc[i], phiC[i], psiC[i]); }
    return s;
  }
  /** Rotation de la tête par la clé pendant le décollage (sens du dévissage). */
  const casse = (tv) => tourForce(borne((tv - V.cles - C.ferme) / (C.force - C.ferme)));
  const CASSE = COURSE;

  /** Marteau, bloc et carotte rangés (vidage pas commencé) : la carotte n'est pas montrée. */
  function ranger(tete) {
    for (const m of marteau) poserMobile(m, _m.identity());
    if (blocP) poserMobile(blocP, _m.identity());
    if (cles.ok) cles.ranger();
    carotte.count = 0;
    teteEnPlace(tete);
  }

  /**
   * Pose du vidage au temps tv (s ; V.fin et plus : fini). pl : bout avant du tube à sa place sur la table (monde) ;
   * run : numéro de la tige (morceaux) ; tube et tete (objet qui montre sa tête, enfant du tube ; userData.x0 : sa
   * place) : null pour ne montrer que la carotte rangée et le bloc (tube ailleurs). Renvoie les cibles des mains de
   * l'aide-foreur (monde) et son regard, ou null.
   */
  function poser(tv, pl, run, tube, tete) {
    for (const m of mains) { m.poids = 0; m.serre = 1; m.recul = 0.075; m.axe.copy(X); }
    for (const m of marteau) poserMobile(m, _m.identity());
    morceaux(run);
    const pl0 = pl || _f.set(-5.28, 1.125, -1.86);
    // --- tube (repère du tube : origine au bout avant, x vers le boîtier d'arrache-carotte)
    tubeA(Math.min(tv, V.fin), pl0, _b, _u);
    _c.copy(_b).addScaledVector(_u, LB); // bout avant
    _qt.setFromUnitVectors(X, _u);
    _Mt.compose(_c, _qt, _s.set(1, 1, 1));
    if (tube) { tube.matrix.copy(_Mt); tube.matrixWorldNeedsUpdate = true; }
    // --- tête : décollée à la clé, dévissée à la main, posée dans C9 ; reprise, revissée, serrée
    const tw = (k) => N_TOURS * 2 * Math.PI * k;
    let tenueTete = false; // la tête n'est pas sur le tube (portée ou posée)
    if (tete && tube && tv < V.fin) {
      if (tv < V.cles + C.ferme) teteEnPlace(tete);
      else if (tv < V.dev0 + 0.3) poserTeteA(tete, _Mt, jointSurTube(_Mt, casse(tv), 0, _Mj));
      else if (tv < V.devisse) {
        const k = borne((tv - V.dev0 - 0.3) / (V.devisse - V.dev0 - 0.9));
        poserTeteA(tete, _Mt, jointSurTube(_Mt, CASSE + tw(lisse(k)), PAS * N_TOURS * k + 0.06 * lisse((tv - V.devisse + 0.6) / 0.6), _Mj));
      } else if (tv < V.vis0) {
        tenueTete = true;
        jointSurTube(_Mt, CASSE + tw(1), PAS * N_TOURS + 0.06, _Mj2); // sortie du filet, au bout du tube sur la bracket
        jointC9(_Mj);
        if (tv < V.pose) entre(_Mj2, _Mj, lisse((tv - V.devisse) / (V.pose - V.devisse)), 0.1, _Mj);
        else if (tv >= V.reprend) entre(_Mj, _Mj2, lisse((tv - V.reprend) / (V.vis0 - V.reprend)), 0.1, _Mj);
        poserTeteA(tete, _Mt, _Mj);
      } else if (tv < V.vis - 0.3) {
        const k = borne((tv - V.vis0) / (V.vis - V.vis0 - 0.3));
        const kin = lisse(k / 0.15), kv = borne((k - 0.15) / 0.85); // enfoncée dans le filet, puis vissée
        poserTeteA(tete, _Mt, jointSurTube(_Mt, CASSE + tw(1 - lisse(kv)), PAS * N_TOURS * (1 - kv) + 0.06 * (1 - kin), _Mj));
      } else poserTeteA(tete, _Mt, jointSurTube(_Mt, CASSE * (1 - borne((tv - V.cles2 - C.ferme) / (C.force - C.ferme))), 0, _Mj));
    } else teteEnPlace(tete);
    // --- carotte : visible dès que la tête est enlevée ; C2 de V.desc à V.c2, C3 de V.chg à V.c3, puis couchée
    const vue = !tube || tv >= V.devisse;
    carotte.count = vue ? pieces.length : 0;
    if (carotte.count) {
      const k2 = !tube ? 1 : borne((tv - V.desc - 0.3) / (V.c2 - V.desc - 0.6)), k3 = !tube ? 1 : borne((tv - V.chg - 0.2) / (V.c3 - V.chg - 0.6));
      // dans le tube, la moitié C3 attend derrière la moitié C2 (encore dedans)
      poserMorceaux(n3, pieces.length, 0, lisse(k2), _b, _u, _qt, 0, false);
      poserMorceaux(0, n3, 1, lisse(k3), _b, _u, _qt, (1 - lisse(k2)) * (lg[0] + 0.03) + 0.04 * (1 - lisse(k3)), k2 < 1);
      carotte.instanceMatrix.needsUpdate = true;
    }
    // --- bloc de profondeur : pris dans C1, debout au bout droit de la rangée C3 (après la carotte la plus profonde)
    const bA = V.bloc0, bP = V.bloc0 + 0.6, bF = V.bloc - 0.5;
    if (blocP) {
      const fin = _a.set(X_FIN3 - BLOC / 2, FOND + hBloc / 2, Z_C3);
      const k = !tube ? 1 : tv < bP ? 0 : lisse((tv - bP) / (bF - bP));
      _v.copy(cBloc).lerp(fin, k); _v.y += 0.12 * Math.sin(Math.PI * k);
      poserMobile(blocP, _m.makeTranslation(_v.x - cBloc.x, _v.y - cBloc.y, _v.z - cBloc.z));
    }
    // --- clés à tube : pendues au panneau, sauf pendant leurs deux séquences
    const seqC = poserCles(tube ? tv : V.fin, pl);
    if (tv >= V.fin || !tube) return null;
    // une prise posée par-dessus une autre (fondus qui se chevauchent) : la nouvelle passe devant selon son poids
    const tenir = (i, p, axe = X, recul = 0.075, poids = 1) => {
      const m = mains[i], wt = poids + m.poids * (1 - poids), a = wt > 1e-6 ? poids / wt : 1;
      m.p.lerp(p, a); m.axe.lerp(axe, a);
      if (m.axe.lengthSq() < 1e-6) m.axe.copy(axe); else m.axe.normalize();
      m.recul = mix(m.recul, recul, a); m.poids = wt; return m;
    };
    const surTube = (d, out) => out.copy(_b).addScaledVector(_u, d); // point du tube à d du joint (vers le haut)
    regard.set(-6.6, 1.06, -1.95);
    // --- tube porté de la bracket à sa place couchée : deux mains, jamais plus haut que l'épaule
    if (bascule && tv >= V.retour0 - 0.7 && tv < V.lache2 + 0.9) { // par bascule, à l'envers (voir sFin)
      const sb = sFin(Math.min(tv, V.pose2));
      // il lâche la lance posée au plancher (les mains s'ouvrent, puis partent), va près du milieu et le reprend
      const r2 = tFB('r2'), r3 = tFB('r3');
      const w = tv < r2 + 0.6 ? fondu(tv, V.retour0 - 0.7, r2 + 0.6, 0.7, 0.6) : fondu(tv, r3 - 0.6, V.lache2 + 0.9, 0.6, 0.9);
      poseBascule(tv < r2 + 0.6 ? Math.max(sb, S_LEVE) : Math.min(sb, 2), _o3, _qt2, _hb);
      const ouvre = 0.075 + 0.05 * (tv < r2 + 0.6 ? lisse((tv - r2) / 0.3) : lisse((tv - V.pose2) / 0.4));
      tenir(0, _hb[0], _ub, ouvre, w); tenir(1, _hb[1], _ub, ouvre, w);
      mains[0].serre = mains[1].serre = 1 - (ouvre - 0.075) / 0.05;
      if (sb > 2.5) regard.copy(_hb[0]).addScaledVector(_ub, -0.3); // la lance
      else if (sb > 1.9) regard.copy(F2);
      else if (sb > 0.3) regard.copy(CREUX); // le haut du tube qui sort du Y
      else regard.set(C_PLACE.x, Y_AV, Z_AV); // sa place au bord de la caisse
    }
    if (!bascule && tv >= V.retour0 - 0.7 && tv < V.lache2 + 0.2) {
      const w = fondu(tv, V.retour0 - 0.7, V.lache2 + 0.2, 0.7, 0.6);
      const h = prisesChemin(Math.max(Math.min(tv, V.pose2), V.retour0), pl0);
      tenir(0, h[0], _uh, 0.075, w); tenir(1, h[1], _uh, 0.075, w);
      const versLance = tv >= V.retire; // le bout de la lance qui glisse sur la caisse, sinon la bracket
      regard.copy(versLance ? _o3.copy(h[0]).addScaledVector(_uh, -0.8) : CREUX);
    }
    const _ax = _a; // axe local commode
    // --- clés à tube : chaque main tient le manche d'une clé
    if (seqC >= 0) {
      const tA = seqC ? V.cles2 : V.cles, u = tv - tA, w = fondu(tv, tA + C.main, tA + C.lache, 0.9, C.lache - C.pose);
      for (let i = 0; i < 2; i++) {
        priseDe(Mc[i], u, psiC[i], _o3, _ax);
        tenir(i, _o3, _ax, 0.035, w);
      }
      if (u < C.porte - 0.3 || u >= C.sc) regard.set(X_SC, 1.3, -2.09); // les clés au panneau
      else regard.copy(J_BRACKET); // le joint
    }
    // --- tête dévissée à la main : la gauche tient le tube, la droite tourne la tête ; portée dans C9, reprise, revissée
    const pTete = (out) => out.set(-0.12, 0, 0).applyMatrix4(_Mj); // sur la tête, 12 cm sous le joint (repère du joint)
    if (tv >= V.dev0 - 0.6 && tv < V.devisse + 0.3) tenir(0, surTube(0.25, _o3), _u, 0.075, fondu(tv, V.dev0 - 0.6, V.devisse + 0.3, 0.8, 0.6));
    if (tv >= V.dev0 - 0.6 && tv < V.devisse) {
      const va = 0.02 * Math.sin(tv * 9) * fondu(tv, V.dev0, V.devisse - 0.6, 0.3);
      tenir(1, pTete(_o3).addScaledVector(_u, va), _u, 0.055, lisse((tv - V.dev0 + 0.6) / 0.8));
      regard.copy(J_BRACKET);
    } else if (tete && tenueTete && (tv < V.pose + 0.5 || tv >= V.reprend - 0.8)) {
      const w = tv < V.reprend - 0.8 ? 1 - lisse((tv - V.pose) / 0.5) : lisse((tv - V.reprend + 0.8) / 0.8);
      tenir(1, pTete(_o3), _c2.set(1, 0, 0).transformDirection(_Mj), 0.055, w);
      regard.copy(_o3);
    }
    if (tv >= V.vis0 - 0.2 && tv < V.vis) { // revissée à la main
      tenir(1, pTete(_o3), _u, 0.055, fondu(tv, V.vis0 - 0.2, V.vis, 0.3, 0.6));
      mains[1].p.addScaledVector(_u, 0.02 * Math.sin(tv * 9) * fondu(tv, V.vis0 + 0.1, V.vis - 0.4, 0.3));
      tenir(0, surTube(0.25, _o3), _u, 0.075, fondu(tv, V.vis0 - 0.2, V.vis, 0.6));
      regard.copy(J_BRACKET);
    }
    // --- tube descendu, carotte guidée, tube remonté : la droite près du bout ouvert (jamais devant), la gauche plus haut
    if (tv >= V.pose && tv < V.monte + 0.6) {
      const w = fondu(tv, V.pose, V.monte + 0.6, V.desc0 - V.pose, 0.6);
      tenir(1, surTube(0.22, _o3), _u, 0.075, w);
      tenir(0, surTube(0.62, _o3), _u, 0.075, w);
      regard.set(mix(X_D - 0.5, X_D, 0.5), FOND, tv < V.chg ? Z_C2 : Z_C3); // la carotte qui sort
    }
    // --- bloc de profondeur
    if (blocP && tv >= bA - 0.1 && tv < bF + 0.6) {
      const k = tv < bP ? 0 : lisse((tv - bP) / (bF - bP));
      _v.copy(cBloc).lerp(_o3.set(X_FIN3 - BLOC / 2, FOND + hBloc / 2, Z_C3), k); _v.y += 0.12 * Math.sin(Math.PI * k);
      tenir(1, _o3.set(_v.x, _v.y + hBloc / 2 - 0.01, _v.z), Z, 0.05, fondu(tv, bA - 0.1, bF + 0.6, 0.6, 0.5));
      regard.copy(_v);
    }
    return { mains, regard };
  }
  const _c2 = new THREE.Vector3(), _qt2 = new THREE.Quaternion(), _hb = [new THREE.Vector3(), new THREE.Vector3()];

  /** Ligne « en ce moment » pendant le vidage. */
  function phase(tv) {
    if (tv < V.table) return 'L\'aide-foreur (helper) va vider le tube plein, posé dans la bracket du coffre, hors de l\'enceinte.';
    if (tv < V.cles + C.s1) return 'Il prend les deux clés à tube (tube wrenches) au panneau.';
    if (tv < V.cles + C.ouvre) return 'Une clé retient le tube, l\'autre décolle la tête (backend).';
    if (tv < V.cles + C.lache) return 'Il raccroche les clés au panneau.';
    if (tv < V.devisse) return 'Il dévisse la tête à la main. Le boîtier d\'arrache-carotte (core lifter case) reste en place.';
    if (tv < V.pose) return 'Il pose la tête dans la rangée avant de la caisse.';
    if (tv < V.desc) return 'Il descend le tube dans la bracket : le bout ouvert touche le bout de la rangée.';
    if (tv < V.c3) return 'La carotte (core) glisse par gravité dans la rangée, déjà dans le bon ordre.';
    if (tv < V.monte) return 'Il remonte le tube dans la bracket.';
    if (tv < V.bloc) return 'Il pose le bloc de profondeur (depth block) au bout de la course.';
    if (tv < V.vis) return 'Il revisse la tête à la main.';
    if (tv < V.cles2 + C.s1) return 'Il reprend les deux clés à tube.';
    if (tv < V.cles2 + C.ouvre) return 'Une clé retient la tête, l\'autre serre le tube : le tube est prêt pour la course suivante.';
    if (tv < V.cles2 + C.lache) return 'Il raccroche les clés au panneau.';
    if (bascule && tv < tFB('r2')) return 'Il recule la lance sur la caisse et la descend au plancher, genoux pliés, dos droit.';
    if (bascule && tv < V.lache2) return 'Il sort le haut du tube du Y, le ramène à la hanche et le couche au bord de la caisse : c\'est le prochain tube vide.';
    if (tv < V.lache2) return 'Il sort le haut du tube de la bracket et le couche au bord de la caisse : c\'est le prochain tube vide.';
    if (tv < V.fin) return 'Il retourne devant la porte surveiller la foreuse.';
    return null;
  }

  /**
   * Tube (avec sa tête) sur le chemin place couchée (k = 0) → bracket (k = 1) : centre c et rotation q (axe x du tube vers
   * son bout avant), comme tubeEn de stm-1500.js ; mains (prises 0 et 1) dans h si donné.
   */
  function poseTable(k, c, q, h) {
    chemin(k, _Lh, _uh);
    c.copy(_Lh).addScaledVector(_uh, longueur / 2);
    q.setFromUnitVectors(X, _uh);
    if (h) {
      const kg = borne((k - K_PLAT) / (K_DRESSE - K_PLAT));
      const dMax = _uh.y > 0.05 ? (Y_EPAULE - _Lh.y) / _uh.y : 9;
      const d1 = Math.min(mix(longueur / 2 + 0.22, 0.72, kg), dMax), d0 = Math.min(mix(longueur / 2 - 0.23, 0.3, kg), d1 - 0.42);
      h[0].copy(_Lh).addScaledVector(_uh, d0); h[1].copy(_Lh).addScaledVector(_uh, d1);
    }
    return c;
  }

  return { objet: carotte, DUREE: V.fin, V, trajet, poser, ranger, phase, surChemin, poseTable, K_PLAT, poseBascule, cheminBascule, placeBascule, pasBascule, plieBascule, sFin, S_LEVE };
}
