// Récupération de la carotte au câble sur la DR1500-U (étape 5) et manutention du tube intérieur NQ, adaptées de la
// STM-1500 (stm-1500.js) et de la méthode du formateur :
//   - le overshot descend au bout du câble dans les tiges, accroche la lance (spearhead) du tube intérieur (inner tube)
//     plein et le treuil (winch) le remonte jusqu'à ce que le haut du overshot arrive sous la poulie avant du kit de
//     poulie bascule MA616 ; aide-foreur dehors, porte fermée et verrouillée ;
//   - treuil arrêté, l'aide-foreur entre, monte sur le plancher secondaire de 18 po, décroche le overshot (il reste
//     pendu au câble, côté foreuse), tire le tube à la main hors des tiges par l'arrière du mandrin ;
//   - le tube s'appuie sur le coin de la plaque d'about du mât ; il descend le bas du tube (arrache-carotte, core
//     lifter) au plancher, le redresse sur son bout, le couche vers la porte, le prend à la hanche (jamais plus haut) ;
//   - il le porte à la hanche jusqu'à la table à carottes, le pose dans la bracket du coffre ; il rapporte le tube vide
//     par le même chemin à rebours, le remet dans l'axe : il glisse dans les tiges par son poids ;
//   - le foreur lui fait signe de sortir ; porte fermée et verrouillée, la nouvelle tige est ajoutée ; l'eau pousse le
//     tube vide au fond ; pendant la course suivante, il vide le tube plein sur la bracket (vidage-carotte.js).
// Tube intérieur, tête et overshot NQ du Catalogue équipement 3D (tete-carottier.js, P021/P022/P032), comme la coupe du
// trou de la DR (coupe.js, carottier NQ) : pas des pièces du manuel de la foreuse, ajoutés pour montrer le forage.
// Valeurs de positions et de durées : valeurs d'aspect, non validées.
import * as THREE from 'three';
import { fondreAutour } from './fusion.js';
import { creerVidage } from './vidage-carotte.js';
import { allure, CHEVILLE } from './personnage.js';
import { POULIE, MAST } from '../models/dr1500-u/layout.js';
import { PF, END_TOP } from '../models/dr1500-u/parts/_structure.js';
import { CABLE_R } from '../models/dr1500-u/pose.js';

const lisse = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const mix = (a, b, k) => a + (b - a) * k;
const borne = (k) => Math.max(0, Math.min(1, k));

// Carottier NQ (coupe.js DIAM.NQ ; tete-carottier.js piecesCoupe, mesuré : tête 0,6905 m, overshot 1,7050 m)
const L_TETE = 0.6905; // tête du tube intérieur NQ (head assembly, le « backend »)
const TUBE_L = 3.028 + L_TETE; // tube intérieur de 10 pi et sa tête
const R_TUBE = 0.0556 / 2; // diamètre extérieur du tube intérieur NQ : 55,6 mm
const R_CAROTTE = 0.0476 / 2; // carotte NQ : 47,6 mm
const ROD_I = 0.0603; // alésage des tiges NQ : 60,3 mm
const OV_L = 1.705; // overshot NQ, de la lance tenue à l'attache du câble
const R_TAMBOUR = 0.11; // rayon d'enroulement du câble sur le tambour (pose.js, rD)
const HANCHE = 1.15; // centre du tube porté à la hanche (comme la STM-1500)
const SOL = 0.229; // dessus du plancher de bois (PONT)

function materiauTube() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 32;
  const x = c.getContext('2d');
  x.fillStyle = '#9aa0a5';
  x.fillRect(0, 0, 256, 32);
  for (let i = 0; i < 120; i++) {
    x.fillStyle = `rgba(${84 + Math.random() * 30},${74 + Math.random() * 24},${62 + Math.random() * 18},${0.15 + Math.random() * 0.35})`;
    x.fillRect(Math.random() * 256, Math.random() * 32, 6 + Math.random() * 60, 1 + Math.random() * 3);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({ map: t, metalness: 0.7, roughness: 0.4, envMapIntensity: 1.1 });
}

/** Câble souple : tube de N points (rééchantillonné à longueur égale), géométrie réécrite sur place à chaque image. */
class CableVif {
  constructor(n, r, materiau, radial = 6) {
    this.n = n; this.radial = radial; this.r = r;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(n * radial * 3);
    this.nor = new Float32Array(n * radial * 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage));
    const idx = [];
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < radial; j++) {
      const a = i * radial + j, b = i * radial + ((j + 1) % radial), c = a + radial, d = b + radial;
      idx.push(a, c, b, b, c, d);
    }
    g.setIndex(idx);
    this.objet = new THREE.Mesh(g, materiau);
    this.objet.frustumCulled = false;
    this.objet.castShadow = true;
    this.objet.matrixAutoUpdate = false;
    this.p = Array.from({ length: n }, () => new THREE.Vector3());
    this._t = new THREE.Vector3(); this._u = new THREE.Vector3(); this._v = new THREE.Vector3(); this._w = new THREE.Vector3();
  }
  /** pts : points du câble (repère du parent), dans l'ordre. */
  maj(pts) {
    const { n, radial, r, p } = this;
    let L = 0;
    const cum = [0];
    for (let i = 1; i < pts.length; i++) { L += pts[i].distanceTo(pts[i - 1]); cum.push(L); }
    let s = 0;
    for (let i = 0; i < n; i++) {
      const d = (L * i) / (n - 1);
      while (s < pts.length - 2 && cum[s + 1] < d) s++;
      const k = cum[s + 1] > cum[s] ? (d - cum[s]) / (cum[s + 1] - cum[s]) : 0;
      p[i].lerpVectors(pts[s], pts[s + 1], Math.max(0, Math.min(1, k)));
    }
    const t = this._t, u = this._u, v = this._v, w = this._w;
    u.set(0, 0, 1);
    for (let i = 0; i < n; i++) {
      t.subVectors(p[Math.min(n - 1, i + 1)], p[Math.max(0, i - 1)]).normalize();
      v.crossVectors(t, u); if (v.lengthSq() < 1e-8) v.crossVectors(t, w.set(1, 0, 0));
      v.normalize(); u.crossVectors(v, t).normalize(); // transport du repère (pas de torsion)
      for (let j = 0; j < radial; j++) {
        const a = (2 * Math.PI * j) / radial, ca = Math.cos(a), sa = Math.sin(a);
        const nx = u.x * ca + v.x * sa, ny = u.y * ca + v.y * sa, nz = u.z * ca + v.z * sa, o = (i * radial + j) * 3;
        this.nor[o] = nx; this.nor[o + 1] = ny; this.nor[o + 2] = nz;
        this.pos[o] = p[i].x + r * nx; this.pos[o + 1] = p[i].y + r * ny; this.pos[o + 2] = p[i].z + r * nz;
      }
    }
    const g = this.objet.geometry;
    g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true;
  }
}

/**
 * ctx : { machine, gB (mât basculé), vivant, decor, qualite, compiler, porte, enc (creerEnceinte), aide, foreur, e (état
 * du cycle), AXIS_Y, X_ARRIERE, ROD_L, ROD_R, X_COLLET, cableFixe (points du câble du treuil, repère du mât, du tambour
 * à la poulie arrière #2 compris), cableMat, teteMonde(out), enceinteA(etape, t, b), solA(x, z) }
 */
export function creerRecupDR(ctx) {
  const { machine, gB, vivant, decor, qualite, compiler, porte, enc, aide, foreur, e, AXIS_Y, X_ARRIERE, ROD_L, ROD_R, X_COLLET } = ctx;
  machine.updateMatrix();
  const MM = new THREE.Matrix4().multiplyMatrices(machine.matrix, gB.matrix); // repère du mât → monde
  const MMi = MM.clone().invert();
  const _p0 = new THREE.Vector3(), _q0 = new THREE.Quaternion(), _s0 = new THREE.Vector3();
  MM.decompose(_p0, _q0, _s0);
  const Q_MAT = _q0.clone(); // orientation du mât (axe des tiges : x local)
  const AX = new THREE.Vector3(1, 0, 0).applyQuaternion(Q_MAT); // axe des tiges, vers le collet (monde)
  const HAUT = new THREE.Vector3(0, 1, 0);
  const axe = (x, out) => out.set(x, AXIS_Y, 0).applyMatrix4(MM);
  const mat = (x, y, z, out) => out.set(x, y, z).applyMatrix4(MM);

  // ------------------------------------------------------------ repères le long de l'axe (repère du mât)
  // haut du overshot remonté : sous l'avant de la poulie avant (POULIE.pos, flasque Ø 250) ; il ne peut aller plus loin
  const X_TOP = POULIE.pos[0] + 0.08;
  const OV_PARQUE = X_TOP + OV_L; // crochets du overshot remonté
  const X_SORTI = OV_PARQUE + 0.01; // lance du tube quand le overshot est remonté
  const X_TETE = 0.1; // bas du tube sorti : derrière le bout des tiges (à l'arrière du mandrin)
  // tirage main sur main près du bout des tiges, coups courts : l'axe y est à hauteur d'épaule (plancher secondaire),
  // les poignets restent dessous (valeurs non validées)
  const N_TIR = 18;
  const TIR = [0.12, 0.16]; // prises du tirage derrière le bout des tiges (gauche côté tête, droite)
  const DEGAGE = 0.06;
  const COURSE_MAN = 0.03; // course du manchon de libération (tete-carottier.js COURSE_MANCHON)
  // coin −z du dessus de la plaque d'about (le tube s'y appuie), avec le rayon du tube
  const X_ABOUT = MAST.xRear - 0.01;
  const P_COIN = mat(X_ABOUT, END_TOP + 0.7 * R_TUBE, -MAST.w / 2 - 0.7 * R_TUBE, new THREE.Vector3());
  // câble : centres des poulies (repère du mât), rayon d'enroulement
  const C_AV = new THREE.Vector2(POULIE.pos[0], POULIE.pos[1]);
  const C_AR = new THREE.Vector2(POULIE.pos[0] + PF.lower[0], POULIE.pos[1] + PF.lower[1]);
  const R_P = POULIE.r + CABLE_R;
  // Le retour plié du flasque du kit de poulie (P006, côté +z, de 1,4 à 5,4 cm de l'axe) coupe l'axe des tiges derrière
  // la plaque d'about (mesuré : x local ≈ −2,45) : le tube qui en sort par l'arrière (tirage, remise) s'incline de
  // ≈ 0,6° vers −z, pivot dans les tiges (X_PIV), dès que sa lance approche du kit (XL_KIT) : 3 cm de jeu au retour plié.
  const XL_KIT = [-2.05, -2.35], X_PIV = X_ARRIERE + 0.8, B_KIT = 0.03 / (X_PIV + 2.45);
  const _iD = new THREE.Vector3(), _iC = new THREE.Vector3(), _iL = new THREE.Vector3(), _iQ = new THREE.Quaternion();
  /** Inclinaison du tube dont le bout avant est en x (repère du mât) : 0 → B_KIT selon la place de sa lance. */
  const incl = (x) => B_KIT * lisse((XL_KIT[0] - (x - TUBE_L)) / (XL_KIT[0] - XL_KIT[1]));

  // ------------------------------------------------------------ objets : tubes, overshot, câble
  const matTI = materiauTube();
  const matTeteTI = new THREE.MeshStandardMaterial({ color: 0x4f545a, metalness: 0.85, roughness: 0.42 });
  const matArracheTI = new THREE.MeshStandardMaterial({ color: 0xaeb2b6, metalness: 0.7, roughness: 0.36 });
  const matOv = new THREE.MeshStandardMaterial({ color: 0x4f545a, metalness: 0.85, roughness: 0.42 });
  const cylX = (r, x0, x1, m, seg = 20) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, x1 - x0, seg).rotateZ(-Math.PI / 2), m);
    c.position.x = (x0 + x1) / 2;
    c.castShadow = true;
    return c;
  };
  /** Tube intérieur : bout avant (arrache-carotte) en x = 0, lance au bout arrière (x = −TUBE_L). */
  function tubeInterieur() {
    const g = new THREE.Group();
    const x0 = -(TUBE_L - L_TETE);
    g.add(cylX(R_TUBE, x0, -0.05, matTI), cylX(R_TUBE, -0.05, 0, matArracheTI));
    const tete = new THREE.Group();
    tete.add(cylX(R_TUBE * 0.98, x0 - 0.45, x0, matTeteTI), cylX(R_TUBE * 0.4, x0 - L_TETE + 0.05, x0 - 0.45, matTeteTI, 12));
    const lance = new THREE.Mesh(new THREE.ConeGeometry(R_TUBE * 0.45, 0.06, 16).rotateZ(Math.PI / 2), matTeteTI);
    lance.position.x = x0 - L_TETE + 0.03;
    tete.add(lance);
    g.add(tete);
    g.userData.tete = tete;
    g.userData.backend = tete;
    g.matrixAutoUpdate = false;
    g.visible = false;
    return g;
  }
  const overshot = new THREE.Group();
  overshot.add(cylX(0.026, -OV_L + 0.03, -0.08, matOv, 16), cylX(0.022, -0.08, 0, matOv, 16), cylX(0.01, -OV_L, -OV_L + 0.03, matOv, 10));
  overshot.matrixAutoUpdate = false;
  const tubePlein = tubeInterieur(), tubeVide = tubeInterieur();
  const recup = new THREE.Group();
  recup.name = 'recuperation-cable';
  recup.add(overshot, tubePlein, tubeVide);
  vivant.add(recup);
  // câble vivant : de la poulie arrière #2 à la poulie avant (côté arrière), par-dessus elle, jusqu'au overshot
  const cable = new CableVif(90, CABLE_R, ctx.cableMat);
  cable.objet.name = 'cable-treuil';
  gB.add(cable.objet);

  // Pièces du catalogue (têtes NQ des deux tubes, overshot NQ) : chargées après l'apparition de la scène, comme à la STM
  const catalogue = { tetes: null, ov: null, replie: [false, false] };
  const tache = (f) => new Promise((ok) => {
    const lancer = () => { try { ok(f()); } catch (err) { ok(null); console.warn('Pièces du catalogue (tube intérieur NQ) :', err); } };
    if (typeof requestIdleCallback === 'function') requestIdleCallback(lancer, { timeout: 3000 }); else setTimeout(lancer, 200);
  });
  function elaguer(o, garder) {
    for (const c of [...o.children]) elaguer(c, garder);
    if (garder.has(o) || !o.parent) return;
    const vide = o.isMesh ? !o.visible && !o.geometry.attributes.position : !o.isMesh && !o.children.length;
    if (vide) o.parent.remove(o);
  }
  async function chargerCatalogue() {
    const mod = await import('./tete-carottier.js');
    const C = await tache(() => mod.piecesCoupe({ serie: 'NQ', qualite: qualite.niveau === 'basse' ? 0.45 : 0.6, seules: true }));
    if (!C) return;
    if (Math.abs(C.tetes[0].longueur - L_TETE) > 0.002 || Math.abs(C.overshot.haut - OV_L) > 0.002) {
      console.warn(`Tube intérieur NQ : longueurs du catalogue (tête ${C.tetes[0].longueur.toFixed(4)} m, overshot ${C.overshot.haut.toFixed(4)} m) différentes de L_TETE / OV_L`);
    }
    const fait = await tache(() => {
      for (const T of C.tetes) {
        T.poser();
        fondreAutour(T.groupe, T.mobiles);
        elaguer(T.groupe, new Set([T.groupe, ...T.mobiles]));
        T.groupe.position.x = -(TUBE_L - L_TETE);
      }
      const O = C.overshot;
      O.poser(0);
      O.groupe.updateMatrixWorld(true);
      const R_ALESAGE = ROD_I / 2 - 0.0003; // cliquets rognés à l'alésage des tiges (0,3 mm de jeu, valeur non validée)
      const inv = new THREE.Matrix4().copy(O.groupe.matrixWorld).invert(), M = new THREE.Matrix4(), Mi = new THREE.Matrix4(), v = new THREE.Vector3();
      for (const piv of O.cliquets) piv.traverse((m) => {
        if (!m.isMesh) return;
        const g = m.geometry.clone(), p = g.attributes.position;
        M.multiplyMatrices(inv, m.matrixWorld);
        Mi.copy(M).invert();
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i).applyMatrix4(M);
          const r = Math.hypot(v.y, v.z);
          if (r <= R_ALESAGE) continue;
          v.y *= R_ALESAGE / r; v.z *= R_ALESAGE / r;
          v.applyMatrix4(Mi);
          p.setXYZ(i, v.x, v.y, v.z);
        }
        m.geometry = g;
      });
      const mobilesOv = [...O.manchons, ...O.cliquets];
      fondreAutour(O.groupe, mobilesOv);
      elaguer(O.groupe, new Set([O.groupe, ...mobilesOv]));
      return true;
    });
    if (!fait) return;
    const essai = new THREE.Group();
    essai.add(...C.tetes.map((T) => T.groupe), C.overshot.groupe);
    await compiler?.(essai);
    [tubePlein, tubeVide].forEach((tube, i) => {
      tube.userData.tete.visible = false;
      C.tetes[i].groupe.userData.x0 = -(TUBE_L - L_TETE);
      tube.add(C.tetes[i].groupe);
      tube.userData.backend = C.tetes[i].groupe;
    });
    for (const c of overshot.children) c.visible = false;
    overshot.add(C.overshot.groupe);
    catalogue.tetes = C.tetes;
    catalogue.ov = C.overshot;
    catalogue.replie = [false, false];
  }
  function poserTete(i, replie) {
    if (!catalogue.tetes || catalogue.replie[i] === replie) return;
    catalogue.replie[i] = replie;
    catalogue.tetes[i].poser(replie ? { replie: 1 } : {});
  }

  // ------------------------------------------------------------ enceinte, vidage, chronologie de l'étape 5
  // Postes de l'aide-foreur (monde, x et z ; hauteur : plancher secondaire, solA) : sur le plancher haut, derrière la
  // tête, face à l'axe des tiges (cap 0 : +z), entre ses mains au tirage.
  const POSTE_T = new THREE.Vector3(axe(X_ARRIERE - 0.32, _s0).x, 0, 0.42);
  const E_TUBE = enc.entree(POSTE_T, 0); // treuil arrêté : il entre décrocher le overshot et sortir le tube plein…
  const S_AJOUT = enc.sortie(POSTE_T, 0); // … et sort avant que la tête recule (ajout de tige)
  const vidage = creerVidage(decor.groupe, { rTube: R_TUBE, longueur: TUBE_L, lTete: L_TETE, q0: enc.Q0, cap0: enc.CAP_DEHORS, rCarotte: R_CAROTTE,
    // tube NQ (3,72 m) : son haut reste devant le grillage de la paroi (z −2,49) en se couchant dans la bracket ; couché
    // au bord de la caisse, son bout reste à gauche de l'aide-foreur devant la bracket (S_K du vidage, x −5,58)
    zHaut: -2.45, xLance: -9.55 });
  vivant.add(vidage.objet);
  const vidEnCours = () => e.vid && e.etape >= 1 && e.etape <= 3;

  // Chronologie (temps de l'étape 5, s). Fin de course (ARRET) : rotation arrêtée, eau coupée, serre-tiges fermé,
  // mandrin ouvert (aide-foreur dehors, porte verrouillée). Treuil : overshot mis dans l'axe (ov0), descendu dans les
  // tiges (→ desc), accroché (→ acc), remonté (→ mont), sorti jusqu'à la poulie (→ sort). L'aide-foreur entre (PO.e2 →
  // PO.tube), décroche (→ decr), tire le tube à la main (→ main) ; au mât (sortieMat) : bas au plancher (→ sol), tube
  // redressé (→ dresse), couché vers la porte (→ couche), pris à la hanche (→ bas) ; porté (→ arr), posé dans la bracket
  // (→ pose) ; tube vide pris (→ prise, dep), rapporté (→ vide), au mât à rebours (→ vCouche, vDresse, vSol, axe),
  // glisse dans les tiges (→ enfile). Signe du foreur (PO.s2), sortie, porte verrouillée (R2) : ajout de tige.
  const ARRET = 3;
  const RC = { mandrin: 2.5 };
  RC.ov0 = ARRET + 0.5;
  Object.assign(RC, { ov1: RC.ov0 + 2, desc: RC.ov0 + 6.5, acc: RC.ov0 + 8, mont: RC.ov0 + 13.5, sort: RC.ov0 + 15.5 });
  const PO = { e2: RC.sort + 0.5 };
  PO.tube = PO.e2 + E_TUBE.duree;
  RC.saisit = PO.tube + 0.9;
  Object.assign(RC, { man0: RC.saisit + 0.25, man: RC.saisit + 0.95, deg: RC.saisit + 1.65 });
  RC.ecarte = RC.deg + 2.0;
  RC.decr = RC.ecarte + 0.5;
  RC.main = RC.decr + 7.8;
  Object.assign(RC, { sol: RC.main + 4.6 });
  Object.assign(RC, { dresse: RC.sol + 1.8 });
  Object.assign(RC, { couche: RC.dresse + 3.4 });
  Object.assign(RC, { bas: RC.couche + 1.4 });
  RC.arr = RC.bas + 5.6;
  Object.assign(RC, { ligne: RC.arr + 1.6, pose: RC.arr + 7.1, prise: RC.arr + 8.9, dep: RC.arr + 10.5 });
  RC.vide = RC.dep + 5.6;
  Object.assign(RC, { vCouche: RC.vide + 1.4 });
  Object.assign(RC, { vDresse: RC.vCouche + 3.4 });
  Object.assign(RC, { vSol: RC.vDresse + 2.2 });
  Object.assign(RC, { axe: RC.vSol + 4.6 });
  RC.enfile = RC.axe + 2.4;
  PO.s2 = RC.enfile + 0.8; // tube vide dans les tiges : signe du foreur
  const R2 = PO.s2 + S_AJOUT.duree + 0.6; // la tête recule
  // ajout de tige d'avant (temps T de l'ancienne chronologie : tête reculée de 3 à 8 s, tige neuve de 8 à 20,5 s,
  // mandrin refermé à 23 s) : il attend R2 ; l'eau pousse le tube vide au fond (POMPE)
  const T0_AJOUT = 2.9;
  const DR = R2 - T0_AJOUT;
  const tA = (t) => (t < R2 ? Math.min(t, T0_AJOUT) : t - DR);
  const POMPE = [21 + DR, 25 + DR];
  const D_AJOUT = POMPE[1] + 2.5;

  /** Aide-foreur et porte à l'étape 5 (b : enc.etat()), comme enceinteA de la STM-1500. */
  function enceinte4(t, b) {
    b.signe = null; b.dedans = false; b.bloc = null;
    const bloc = (B, t0, d0) => {
      const u = t - t0;
      B.pose(Math.min(u, B.duree), b);
      b.d += d0;
      if (u < B.duree) b.bloc = B;
      if (B.signe && u < B.signe[1] + 1.3) b.signe = u; // (comme l'étape 1 : le foreur repose la main sur le levier en 1 s)
      return b;
    };
    const dans = (d0) => {
      b.dedans = true; b.ouvre = 1; b.verrou = 1; b.d = d0; b.wG = b.wD = 0; b.salut = 0; b.regard = null; b.phase = 'dedans';
      return b;
    };
    if (t < PO.e2) return enc.approche(t - PO.e2, enc.dehors(b)); // dehors : treuil
    let d = 0;
    if (t < PO.tube) return bloc(E_TUBE, PO.e2, d);
    d += E_TUBE.dTotal;
    if (t < PO.s2) return dans(d);
    return bloc(S_AJOUT, PO.s2, d + pasTubes() + 2 * (D_TIR.length() + D_VAXE.length()));
  }

  // ------------------------------------------------------------ overshot écarté (pendu au câble, côté foreuse)
  const OV_COTE = { haut: 0.03, main: 0.05, cote: 0.45, recul: 0.08, bas: 0.06, leve: (3 * Math.PI) / 180, duree: 1.1 };
  const _oc = { p0: new THREE.Vector3(), lat: new THREE.Vector3(), hx: new THREE.Vector3(), top0: new THREE.Vector3(),
    qr: new THREE.Quaternion(), q: new THREE.Quaternion(), dir: new THREE.Vector3(), o: new THREE.Vector3(), t: new THREE.Vector3() };
  _oc.lat.crossVectors(AX, HAUT).normalize(); // côté foreuse (+z)
  _oc.hx.set(AX.x, 0, AX.z).normalize();
  const _rs = new THREE.Vector3(1, 1, 1);
  /** Overshot écarté (c : { kA, kS, tau }) : place le overshot (sauf placer = false) ; haut (attache du câble) dans top,
   *  prise de la main droite (manchon) dans prise. */
  function poseOvCote(c, top, prise, placer = true) {
    const o = _oc;
    axe(X_SORTI, o.p0);
    o.top0.copy(o.p0).addScaledVector(AX, -OV_L);
    const C = OV_COTE, kA = lisse(c.kA), kS = c.kS;
    const b1 = lisse(Math.min(1, kS / 0.6)), b2 = lisse((kS - 0.3) / 0.7);
    top.copy(o.top0).addScaledVector(HAUT, C.haut * kA * (1 - b2) - C.bas * b2)
      .addScaledVector(o.lat, C.main * kA + (C.cote - C.main) * b1).addScaledVector(o.hx, -C.recul * b2);
    const aBas = -Math.acos(Math.max(-1, Math.min(1, -AX.y)));
    let th = C.leve * kA + (aBas - C.leve) * lisse(kS);
    if (c.tau > 0) th += 0.07 * Math.exp(-c.tau / 0.9) * Math.sin((2 * Math.PI * c.tau) / 2.2); // il se balance
    o.qr.setFromAxisAngle(o.lat, th);
    o.q.multiplyQuaternions(o.qr, Q_MAT);
    o.dir.copy(AX).applyQuaternion(o.qr);
    o.o.copy(top).addScaledVector(o.dir, OV_L);
    if (placer) { overshot.matrix.compose(o.o, o.q, _rs); overshot.matrixWorldNeedsUpdate = true; }
    if (prise) prise.copy(o.o).addScaledVector(o.dir, -0.07);
    return top;
  }
  const PENDU = { kA: 1, kS: 1, tau: 99 };

  // ------------------------------------------------------------ état de la récupération
  function tirage(T) {
    const tau = borne((T - RC.decr) / (RC.main - RC.decr)) * N_TIR;
    const j = Math.min(N_TIR - 1, Math.floor(tau));
    return (j + lisse(tau - j)) / N_TIR;
  }
  function marche(T, a, b, r = 0.9) {
    const d = b - a, t = Math.max(0, Math.min(d, T - a)), v = 1 / (d - r);
    if (t < r) return (0.5 * v * t * t) / r;
    if (t > d - r) return 1 - (0.5 * v * (d - t) * (d - t)) / r;
    return v * (t - r / 2);
  }
  const glisse = (T, bout) => mix(bout - X_TETE, bout + TUBE_L, borne((T - RC.axe) / (RC.enfile - RC.axe)) ** 2);
  /** État à l'instant T de l'étape 5 : crochets du overshot dans l'axe (ov, ou null), overshot écarté (cote), bout avant
   *  du tube plein dans l'axe (tube), manchon (lib), angle du tambour (treuil). */
  function etatRecup(T) {
    const r = { ov: null, tube: null, treuil: 0, lib: 0, cote: PENDU };
    if (e.etape !== 4) return r;
    const bout = e.tige;
    if (T >= RC.deg) {
      r.treuil = -(X_SORTI - OV_PARQUE) / R_TAMBOUR;
      const dA = OV_COTE.duree;
      r.cote = { kA: Math.min(1, (T - RC.deg) / dA), kS: borne((T - RC.deg - dA) / (RC.ecarte - RC.deg - dA)), tau: T - RC.ecarte };
      r.lib = 1;
    } else if (T >= RC.ov1) r.cote = null;
    else if (T > RC.ov0) {
      // l'overshot pendu côté foreuse revient dans l'axe en continu (à rebours de l'écart), puis le treuil le descend
      const k = (T - RC.ov0) / (RC.ov1 - RC.ov0);
      r.cote = { kA: 1 - borne((k - 0.55) / 0.45), kS: 1 - borne(k / 0.7), tau: 99 };
      r.treuil = -(X_SORTI - OV_PARQUE) / R_TAMBOUR;
    }
    if (T <= RC.ov0 || T >= RC.main) return r;
    const lanceBas = Math.max(bout + 0.5, X_COLLET + e.profondeur - 0.07 - TUBE_L);
    const u = (a, b) => lisse((T - a) / (b - a));
    if (T < RC.ov1) r.ov = null;
    else if (T < RC.ov1 + 1.6) r.ov = mix(X_SORTI, bout + OV_L, u(RC.ov1, RC.ov1 + 1.6)); // il entre dans les tiges
    else if (T < RC.desc) r.ov = mix(bout + OV_L, lanceBas, u(RC.ov1 + 1.6, RC.desc) ** 1.5);
    else if (T < RC.acc) r.ov = lanceBas;
    else if (T < RC.mont) r.ov = mix(lanceBas, bout, u(RC.acc, RC.mont));
    else if (T < RC.sort) r.ov = mix(bout, X_SORTI, u(RC.mont, RC.sort));
    else if (T < RC.deg) r.ov = X_SORTI;
    if (T >= RC.man0 && T < RC.deg) r.lib = lisse((T - RC.man0) / (RC.man - RC.man0));
    if (T >= RC.acc && T < RC.man) r.tube = r.ov + TUBE_L;
    else if (T >= RC.acc && T < RC.decr) r.tube = X_SORTI + TUBE_L + DEGAGE * lisse((T - RC.man) / (RC.deg - RC.man));
    else if (T >= RC.acc) r.tube = mix(X_SORTI + TUBE_L + DEGAGE, bout - X_TETE, tirage(T));
    if (T < RC.deg && r.ov !== null) r.treuil = -Math.max(0, r.ov - OV_PARQUE) / R_TAMBOUR;
    return r;
  }

  // ------------------------------------------------------------ sortie du tube au mât (méthode du formateur)
  // s de 0 à 4 (tube vide : de 4 à 0) :
  //  S (0 → 1) : décalé de côté sur le coin −z de la plaque d'about (0 → 0,25), puis le bas descend devant lui, par-dessus
  //    le plancher secondaire, jusqu'au plancher de bois du côté de la galerie (F_SOL) : le tube glisse sur le coin et
  //    s'y appuie comme une échelle ;
  //  D (1 → 2) : redressé sur son bout ; C (2 → 3) : couché vers la porte, le bout au plancher ; H (3 → 4) : à la hanche.
  // F_SOL est à plus de 3,2 m du mur de la clôture : couché vers la porte, le tube de 3,72 m ne touche ni le mur ni le
  // haut du cadre de la porte (essai etape5.cjs).
  const F_SOL = new THREE.Vector3(0.3, SOL + R_TUBE, -1.0);
  const PORTE = new THREE.Vector3(-3.0, 0, -0.36); // ouverture de la porte
  const W_DEBOUT = new THREE.Vector3(0.12, 1, -0.1).normalize(); // (penché à l'opposé de sa marche autour du bas)
  const _hz = new THREE.Vector3(PORTE.x - F_SOL.x, 0, PORTE.z - F_SOL.z).normalize();
  const W_Y = (HANCHE - F_SOL.y) / (TUBE_L / 2);
  const W_COUCHE = _hz.clone().multiplyScalar(Math.sqrt(1 - W_Y * W_Y)).setY(W_Y);
  const C_HANCHE = F_SOL.clone().addScaledVector(W_COUCHE, TUBE_L / 2);
  const B_DECALE = new THREE.Vector3(); // bas du tube décalé sur le coin (calculé avec bout)
  const B_2 = new THREE.Vector3(0.45, 1.45, 0.15), B_3 = new THREE.Vector3(0.33, 0.78, -0.72);
  const cheminBas = new THREE.CatmullRomCurve3([new THREE.Vector3(), new THREE.Vector3(), B_2, B_3, F_SOL], false, 'centripetal');
  const sortieBas = new THREE.Vector3();
  let xbBas = NaN;
  /** Bas du tube pendant S (s de 0,25 à 1) : à vitesse régulière le long du chemin (le balayage reste lent). */
  function basChemin(s, xb, out) {
    if (xb !== xbBas) {
      xbBas = xb;
      mat(xb, END_TOP + 0.7 * R_TUBE, -MAST.w / 2 - 0.7 * R_TUBE, B_DECALE);
      cheminBas.points[0].copy(B_DECALE);
      cheminBas.points[1].copy(B_DECALE).lerp(B_2, 0.45).setY(mix(B_DECALE.y, B_2.y, 0.45) + 0.08);
      cheminBas.needsUpdate = true;
    }
    return cheminBas.getPointAt(lisse((s - 0.25) / 0.75), out);
  }
  const _sW = new THREE.Vector3(), _sW2 = new THREE.Vector3(), _sC = new THREE.Vector3(), _sQ = new THREE.Quaternion(), _sQ2 = new THREE.Quaternion(),
    _rI = new THREE.Quaternion();
  const versDir = (a, b, k, out) => { _sQ2.setFromUnitVectors(a, b); return out.copy(a).applyQuaternion(_sQ.identity().slerp(_sQ2, k)); };
  // Appui réel du tube au mât (relevé sur le modèle, 20 déc.) : le coin de la plaque d'about (P_COIN, END_TOP) flottait
  // ≈ 0,25 m au-dessus de la foreuse de ce côté ; le tube repose sur le bord −z du dessus de la plaque d'usure arrière
  // (MAST.top, bord mesuré à z −0,20), à 8 cm de l'arrière du mât, son axe à un rayon du bord.
  const E_APPUI = mat(MAST.xRear + 0.08, MAST.top, -MAST.wearZ - 0.03, new THREE.Vector3());
  const _uA = new THREE.Vector3(), _tA = new THREE.Vector3();
  /** Point de l'axe du tube posé sur le bord (E_APPUI), le bas du tube en b. */
  function appui(b, out) {
    out.copy(E_APPUI);
    for (let i = 0; i < 2; i++) {
      _tA.subVectors(out, b).normalize();
      _uA.crossVectors(AX, _tA).normalize();
      if (_uA.y < 0) _uA.negate();
      out.copy(E_APPUI).addScaledVector(_uA, R_TUBE);
    }
    return out;
  }
  const _aS = new THREE.Vector3(), _aS0 = new THREE.Vector3(), _aS1 = new THREE.Vector3();
  const W_ECHELLE = appui(F_SOL, new THREE.Vector3()).sub(F_SOL).normalize(); // tube appuyé au mât, bas au plancher
  /** Tube au mât à l'avancement s : centre c, orientation q (comme tubeEn) ; bas du tube dans sortieBas. */
  function sortieMat(s, bout, c, q) {
    const xb = bout - X_TETE;
    if (s < 3) {
      if (s < 0.25) { // l'arrière passe à côté de la plaque d'about (−z), puis se pose sur le bord de la plaque d'usure
        const k = lisse(s / 0.25), b = incl(xb);
        _iL.crossVectors(AX, HAUT).normalize();
        _iD.copy(AX).addScaledVector(_iL, b).normalize();
        axe(X_PIV, _aS0).addScaledVector(_iD, xb - X_PIV); // bas du tube incliné (fin du tirage)
        axe(X_PIV, _aS1).addScaledVector(_iD, MAST.xRear + 0.08 - X_PIV); // son point au-dessus de l'appui
        sortieBas.copy(_aS0).lerp(mat(xb, END_TOP + 0.7 * R_TUBE, -MAST.w / 2 - 0.7 * R_TUBE, _sC), k);
        appui(sortieBas, _aS);
        mat(MAST.xRear + 0.08, AXIS_Y, -MAST.wearZ - 0.03 - 2 * R_TUBE, _sC); // à côté de la plaque d'about
        if (k < 0.5) _aS.copy(_aS1).lerp(_sC, lisse(k / 0.5)); else _aS.lerpVectors(_sC, _aS, lisse((k - 0.5) / 0.5));
        _sW.subVectors(_aS, sortieBas).normalize();
        c.copy(sortieBas).addScaledVector(_sW, TUBE_L / 2);
        return q.setFromUnitVectors(AX, _sW2.copy(_sW).negate()).multiply(Q_MAT);
      }
      if (s < 1) {
        basChemin(s, xb, sortieBas);
        _sW.subVectors(appui(sortieBas, _aS), sortieBas).normalize();
      } else {
        sortieBas.copy(F_SOL);
        if (s < 2) versDir(W_ECHELLE, W_DEBOUT, lisse(s - 1), _sW);
        else versDir(W_DEBOUT, W_COUCHE, lisse(s - 2), _sW);
      }
      c.copy(sortieBas).addScaledVector(_sW, TUBE_L / 2);
      return q.setFromUnitVectors(AX, _sW2.copy(_sW).negate()).multiply(Q_MAT);
    }
    _sQ2.setFromUnitVectors(AX, _sW2.copy(W_COUCHE).negate()).multiply(Q_MAT);
    q.slerpQuaternions(_sQ2, _rI.identity(), lisse(s - 3));
    c.copy(C_HANCHE);
    sortieBas.copy(c).addScaledVector(_sW.set(1, 0, 0).applyQuaternion(q), TUBE_L / 2);
    return q;
  }
  function sMat(T) {
    const seg = (a, b) => borne((T - a) / (b - a));
    // (le tube quitte l'axe et se pose sur le mât en 0,6 s : s de 0 à 0,25)
    const kc = 0.6 / (RC.sol - RC.main), kv = 0.6 / (RC.axe - RC.vSol);
    const sS = (k) => (k < kc ? (0.25 * k) / kc : 0.25 + (0.75 * (k - kc)) / (1 - kc)), sV = (k) => (k < kv ? (0.25 * k) / kv : 0.25 + (0.75 * (k - kv)) / (1 - kv));
    if (T < RC.bas) return T < RC.sol ? sS(seg(RC.main, RC.sol)) : T < RC.dresse ? 1 + seg(RC.sol, RC.dresse) : T < RC.couche ? 2 + seg(RC.dresse, RC.couche) : 3 + seg(RC.couche, RC.bas);
    return T < RC.vCouche ? 4 - seg(RC.vide, RC.vCouche) : T < RC.vDresse ? 3 - seg(RC.vCouche, RC.vDresse) : T < RC.vSol ? 2 - seg(RC.vDresse, RC.vSol) : sV(1 - seg(RC.vSol, RC.axe));
  }

  // ------------------------------------------------------------ transport à la hanche, table à carottes
  const courbe = (pts) => new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const PASSAGE = [[-3.7, HANCHE, -0.42], [-5.0, HANCHE, -0.55], [-6.4, HANCHE, -0.85]].map(([x, y, z]) => new THREE.Vector3(x, y, z));
  // devant la table : milieu des prises du tube couché à plat au bord de la caisse (vidage.poseTable, K_PLAT)
  const _hA = [new THREE.Vector3(), new THREE.Vector3()];
  vidage.poseTable(vidage.K_PLAT, new THREE.Vector3(), new THREE.Quaternion(), _hA);
  const ARRIVEE = new THREE.Vector3(Math.max(-7.28, Math.min(-5.45, (_hA[0].x + _hA[1].x) / 2)), HANCHE, -0.92);
  const ALLER = courbe([C_HANCHE, ...PASSAGE, ARRIVEE]);
  const RETOUR = courbe([ARRIVEE, ...[...PASSAGE].reverse(), C_HANCHE]);
  const PORT_H = 0.28; // le tube à 0,28 m de son milieu, à la hanche
  const porteur = (c, out) => out.set(c.x, 0, c.z + PORT_H);
  const P_H = porteur(C_HANCHE, new THREE.Vector3());
  const POSTE_A = porteur(ARRIVEE, new THREE.Vector3());
  const Z_TABLE = -1.32, Z_BRACKET = -1.42, X_K = -5.58; // devant la table ; devant la bracket (S_K du vidage)
  const X_TV = ARRIVEE.x;
  // tube plein glissé vers la bracket : couché sur le tube vide (au bord de la caisse) tant que sa lance y passe
  function posePlein(k, c, q, h) {
    vidage.poseTable(k, c, q, h);
    const dy = k >= 0.85 ? 0 : (2 * R_TUBE + 0.004 - 0.03) * (1 - lisse((k - 0.75) / 0.1));
    c.y += dy;
    if (h) for (const m of h) m.y += dy;
    return c;
  }
  const _cV = new THREE.Vector3(), _qV = new THREE.Quaternion();
  const cVide = () => vidage.poseTable(0, _cV, _qV);
  const kBracket = (T) => mix(vidage.K_PLAT, 1, borne((T - RC.ligne) / (RC.pose - RC.ligne)));
  const _hB = [new THREE.Vector3(), new THREE.Vector3()], _cB = new THREE.Vector3(), _qB = new THREE.Quaternion();
  // x de l'aide-foreur qui porte le tube vers la bracket : entre ses mains, puis devant la bracket (X_K) quand le tube
  // se dresse (k > 0,6, K_COULE du vidage) ; il ne s'approche de la caisse (Z_BRACKET) qu'à droite du bout du tube vide
  const xBracket = (k) => {
    vidage.poseTable(k, _cB, _qB, _hB);
    return mix(Math.max(-7.28, Math.min(-5.45, (_hB[0].x + _hB[1].x) / 2)), X_K, lisse((k - 0.6) / 0.4));
  };
  const zBracket = (x) => mix(Z_TABLE, Z_BRACKET, lisse((x - X_K + 0.12) / 0.12));
  // pas faits vers la bracket : longueur du chemin (xBracket, zBracket) de K_PLAT à k, en 80 morceaux
  let sBracket = null;
  const pasBracketK = (k) => {
    if (sBracket === null) {
      sBracket = [0];
      let x0 = xBracket(vidage.K_PLAT);
      for (let i = 1; i <= 80; i++) { const x = xBracket(mix(vidage.K_PLAT, 1, i / 80)); sBracket.push(sBracket[i - 1] + Math.hypot(x - x0, zBracket(x) - zBracket(x0))); x0 = x; }
    }
    const f = borne((k - vidage.K_PLAT) / (1 - vidage.K_PLAT)) * 80, i = Math.min(79, Math.floor(f));
    return mix(sBracket[i], sBracket[i + 1], f - i);
  };
  const pasBracket = () => pasBracketK(1);
  const L_ALLER = ALLER.getLength(), L_RETOUR = RETOUR.getLength(), L_TABLE = POSTE_A.z - Z_TABLE;
  const TOUR = 0.25, DEMI = Math.PI / 2;
  // au mât. Le bas du tube descend au plancher en balayant le dessus du plancher secondaire (le tube pivote sur le coin
  // de la plaque d'about, P_COIN) : l'aide-foreur reste en avant de ce balayage, à 0,3 m du tube, et finit sur la marche
  // au sud-ouest du tube appuyé (P_M), le tube à hauteur de hanche. Il le redresse en marchant dessous vers son bas
  // (comme on dresse une échelle), fait le tour du tube debout jusqu'au nord (P_D), puis marche vers l'ouest sur la
  // marche pendant que le tube se couche vers la porte et descend au plancher à côté de son milieu (P_H).
  // Places en fonction de l'avancement s de la sortie (sortieMat) : les mêmes à l'aller et au retour.
  const P_PIV = new THREE.Vector2(P_COIN.x, P_COIN.z);
  const polP = (v) => [Math.atan2(-(v.z - P_PIV.y), v.x - P_PIV.x), Math.hypot(v.x - P_PIV.x, v.z - P_PIV.y)];
  const P_M = new THREE.Vector3(-0.52, 0, -0.42), P_D = new THREE.Vector3(0.17, 0, -0.64);
  const [PHI0, R0] = polP(POSTE_T), [PHI1, R1] = polP(P_M), [PHI_F] = polP(F_SOL);
  const DPHI = PHI1 - PHI_F; // avance de l'aide-foreur sur le tube, en angle autour du coin
  const _bS = new THREE.Vector3();
  /** Place de l'aide-foreur pendant S (s de 0 à 1) : en avant du tube qui balaie, autour du coin. */
  function placeS(s, out) {
    let th = 0;
    if (s >= 0.25) {
      // (bout des tiges à la récupération : course finie, X_ARRIERE ; pas e.tige, qui vaut autre chose à la création)
      basChemin(s, X_ARRIERE - X_TETE, _bS);
      th = polP(_bS)[0];
    }
    const phi = Math.min(PHI1, Math.max(PHI0, th + DPHI)), k = (phi - PHI0) / (PHI1 - PHI0);
    const r = mix(R0, R1, k);
    out.set(P_PIV.x + r * Math.cos(phi), 0, P_PIV.y - r * Math.sin(phi));
    return k; // part du chemin faite (pour le cap)
  }
  // pendant D : autour du bas du tube (F_SOL), en (angle en degrés depuis +x vers +z, distance) ; il passe du côté
  // nord quand le tube est presque debout (au-delà de 85°, la trace du tube au sol est plus courte que sa distance)
  const D_CLES = [[0, null], [0.4, [155, 0.75]], [0.72, [145, 0.55]], [0.88, [128, 0.45]], [1, null]];
  const CH_DD = courbe(D_CLES.map(([, c], i) => i === 0 ? P_M.clone() : i === D_CLES.length - 1 ? P_D.clone()
    : new THREE.Vector3(F_SOL.x + c[1] * Math.cos(c[0] * Math.PI / 180), 0, F_SOL.z + c[1] * Math.sin(c[0] * Math.PI / 180))));
  function placeD(s, out) {
    const k = lisse(s - 1);
    let j = 0; while (j < D_CLES.length - 2 && k > D_CLES[j + 1][0]) j++;
    const u0 = (k - D_CLES[j][0]) / (D_CLES[j + 1][0] - D_CLES[j][0]);
    return CH_DD.getPoint((j + u0) / (D_CLES.length - 1), out);
  }
  // caps : face à l'axe au tirage (0), face au tube appuyé (CAP_M), face au bas du tube debout (CAP_D), à l'ouest en le
  // couchant (3π/2, comme −π/2) ; au retour, les mêmes moins un tour
  const _cF = new THREE.Vector3();
  {
    const u2 = new THREE.Vector2(P_PIV.x - F_SOL.x, P_PIV.y - F_SOL.z).normalize(), w2 = new THREE.Vector2(P_M.x - F_SOL.x, P_M.z - F_SOL.z);
    const tt = w2.dot(u2); _cF.set(F_SOL.x + u2.x * tt, 0, F_SOL.z + u2.y * tt); // trace du tube appuyé la plus proche de P_M
  }
  const CAP_M = Math.atan2(_cF.x - P_M.x, _cF.z - P_M.z);
  let CAP_D = Math.atan2(F_SOL.x - P_D.x, F_SOL.z - P_D.z); if (CAP_D < CAP_M) CAP_D += 2 * Math.PI;
  const capS = (k) => CAP_M * lisse(k), capD = (s) => mix(CAP_M, CAP_D, lisse(lisse(s - 1)));
  // pas faits (longueur du chemin et quarts de tour) en fonction de s, de 0 à 2
  const N_PAS = 120, pasS = [0];
  {
    const a = new THREE.Vector3(), b = new THREE.Vector3();
    let c0 = 0; placeS(0, a);
    for (let i = 1; i <= N_PAS; i++) {
      const s2 = (2 * i) / N_PAS;
      let c1;
      if (s2 <= 1) c1 = capS(placeS(s2, b)); else { placeD(s2, b); c1 = capD(s2); }
      pasS.push(pasS[i - 1] + a.distanceTo(b) + TOUR * Math.abs(c1 - c0));
      a.copy(b); c0 = c1;
    }
  }
  const pasSD = (s2) => { const f = borne(s2 / 2) * N_PAS, i = Math.min(N_PAS - 1, Math.floor(f)); return mix(pasS[i], pasS[i + 1], f - i); };
  const CH_C = courbe([P_D.clone(), new THREE.Vector3(-0.5, 0, -0.56), P_H.clone()]);
  const L_C = CH_C.getLength();
  const PAS_C = L_C + TOUR * Math.abs(3 * DEMI - CAP_D), PAS_VC = L_C + TOUR * Math.abs(CAP_D - 2 * Math.PI + 3 * DEMI);
  const PAS_MAT = pasSD(2) + PAS_C, PAS_VMAT = pasSD(2) + PAS_VC; // pas faits au mât, à l'aller et au retour
  const pasTubes = () => PAS_MAT + PAS_VMAT + 2 * TOUR * DEMI + L_ALLER + L_RETOUR + 2 * L_TABLE + pasBracket() + Math.abs(Z_BRACKET - Z_TABLE) + Math.abs(X_K - X_TV);

  // ------------------------------------------------------------ pose des tubes, du overshot et du câble
  const _rm = new THREE.Matrix4(), _rc = new THREE.Vector3(), _rq = new THREE.Quaternion(), _vb = new THREE.Vector3(), _vb2 = new THREE.Vector3();
  const recupVu = { ov: false, tube: null };
  let libOv = 0;
  function surAxe(o, x) {
    o.matrix.copy(MM).multiply(_rm.makeTranslation(x, AXIS_Y, 0));
    o.matrixWorldNeedsUpdate = true;
  }
  /** Tube dans l'axe, bout avant en x, incliné vers −z autour de X_PIV quand sa lance passe le kit (incl). */
  function surAxeIncl(o, x) {
    const b = incl(x);
    if (b <= 0) return surAxe(o, x);
    _iL.crossVectors(AX, HAUT).normalize();
    _iD.copy(AX).addScaledVector(_iL, b).normalize();
    axe(X_PIV, _iC).addScaledVector(_iD, x - X_PIV);
    o.matrix.compose(_iC, _iQ.setFromUnitVectors(AX, _iD).multiply(Q_MAT), _rs);
    o.matrixWorldNeedsUpdate = true;
  }
  function tubeEn(o, c, q) {
    o.matrix.compose(c, q, _rs).multiply(_rm.makeTranslation(TUBE_L / 2, 0, 0));
    o.matrixWorldNeedsUpdate = true;
  }
  const boutPlace = (c, out) => out.set(c.x + TUBE_L / 2, c.y, c.z);
  let vidMains = null;
  // câble : passage de l'arrière de la poulie arrière #2 à la poulie avant ; il croise l'axe des tiges derrière le mât
  const ang = (c, p) => Math.atan2(p.y - c.y, p.x - c.x);
  const sur = (c, a, out) => out.set(c.x + R_P * Math.cos(a), c.y + R_P * Math.sin(a), 0);
  const _u2 = new THREE.Vector2().subVectors(C_AV, C_AR).normalize();
  const A_N = Math.atan2(_u2.x, -_u2.y); // normale côté −x de la tangente commune (pose.js)
  const T_AR = sur(C_AR, A_N, new THREE.Vector3()), T_AV = sur(C_AV, A_N, new THREE.Vector3());
  const X_CROISE = mix(T_AR.x, T_AV.x, (AXIS_Y - T_AR.y) / (T_AV.y - T_AR.y)); // x où le câble croise l'axe
  const fixe = (ctx.cableFixe ?? []).map((p) => p.clone());
  const ptsC = Array.from({ length: 40 }, () => new THREE.Vector3());
  const _fin = new THREE.Vector3(), _tg = new THREE.Vector2();
  /** Rayon de ce qui occupe l'axe des tiges au croisement du câble (0 : rien) : le câble s'écarte de son épaisseur. */
  function occupe(tubes) {
    let r = 0;
    if (e.tige <= X_CROISE + 0.02) r = ROD_R;
    if (e.neuve && Math.abs(e.neuve.y) < 0.08 && e.neuve.x <= X_CROISE + 0.02 && e.neuve.x + ROD_L >= X_CROISE - 0.02) r = ROD_R;
    for (const x of tubes) if (x !== null && x - TUBE_L <= X_CROISE + 0.03 && x >= X_CROISE - 0.03) r = Math.max(r, R_TUBE);
    return r;
  }
  function poserCable(finMonde, tubes) {
    _fin.copy(finMonde).applyMatrix4(MMi);
    let n = 0;
    const pt = (x, y, z) => ptsC[n++].set(x, y, z);
    for (const p of fixe) pt(p.x, p.y, p.z);
    if (!fixe.length) pt(T_AR.x, T_AR.y, 0);
    // tangente commune, écartée vers +z (entre l'axe et le flasque du kit) quand une tige ou le tube y passe
    const r = occupe(tubes);
    if (r > 0) {
      const dz = r + CABLE_R + 0.002;
      for (const [dy, k] of [[-0.14, 0.15], [-0.06, 0.85], [0, 1], [0.06, 0.85], [0.14, 0.15]]) {
        const y = AXIS_Y + dy, kk = (y - T_AR.y) / (T_AV.y - T_AR.y);
        pt(mix(T_AR.x, T_AV.x, kk), y, dz * k);
      }
    }
    pt(T_AV.x, T_AV.y, 0);
    // par-dessus la poulie avant jusqu'à la tangente vers le bout du câble
    const d = Math.hypot(_fin.x - C_AV.x, _fin.y - C_AV.y);
    const phi = Math.atan2(_fin.y - C_AV.y, _fin.x - C_AV.x), al = Math.acos(Math.min(1, R_P / Math.max(d, R_P)));
    let aOut = Math.sin(phi + al) > Math.sin(phi - al) ? phi + al : phi - al;
    while (aOut > A_N) aOut -= 2 * Math.PI;
    while (aOut < A_N - 2 * Math.PI) aOut += 2 * Math.PI;
    const k = 12;
    for (let i = 1; i <= k; i++) sur(C_AV, A_N + ((aOut - A_N) * i) / k, ptsC[n++]);
    ptsC[n - 1].z = 0;
    _tg.set(ptsC[n - 1].x, ptsC[n - 1].y);
    pt(_fin.x, _fin.y, _fin.z);
    cable.maj(ptsC.slice(0, n));
  }

  function poserRecup(T) {
    const bout = e.tige;
    const r = etatRecup(T);
    recupVu.ov = false; recupVu.tube = null;
    // overshot : pendu au câble (côté foreuse), sinon dans l'axe tant qu'il n'est pas dans les tiges
    let fin = _vb2;
    if (r.cote) { poseOvCote(r.cote, fin, null); overshot.visible = true; }
    else {
      overshot.visible = r.ov !== null && r.ov - OV_L < bout + 0.01;
      if (overshot.visible) surAxe(overshot, r.ov);
      axe(r.ov === null ? bout : Math.min(r.ov - OV_L, bout + 0.05), fin);
    }
    recupVu.ov = overshot.visible;
    if (catalogue.ov && libOv !== r.lib) { catalogue.ov.poser(0, r.lib); libOv = r.lib; }
    tubeVide.visible = false;
    poserTete(0, e.etape === 4 && T >= RC.acc && T < RC.man);
    poserTete(1, false);
    const tubesAxe = [];
    if (e.etape !== 4) {
      tubePlein.visible = true;
      recupVu.tube = tubePlein;
      if (e.vid) vidMains = vidage.poser(e.tv, boutPlace(cVide(), _vb), e.vRun, tubePlein, tubePlein.userData.backend);
      else {
        vidMains = null;
        vidage.ranger(tubePlein.userData.backend);
        tubeEn(tubePlein, vidage.poseTable(0, _rc, _rq), _rq);
      }
      poserCable(fin, tubesAxe);
      return r;
    }
    vidMains = null;
    if (e.vid) vidage.poser(vidage.DUREE, null, e.vRun, null, tubePlein.userData.backend); else vidage.ranger(tubePlein.userData.backend);
    tubePlein.visible = false;
    if (r.tube !== null && r.tube - TUBE_L < bout + 0.02) {
      tubePlein.visible = true;
      surAxeIncl(tubePlein, r.tube);
      tubesAxe.push(r.tube);
    } else if (T >= RC.main) {
      tubePlein.visible = true;
      if (T < RC.bas) sortieMat(sMat(T), bout, _rc, _rq);
      else if (T < RC.arr) { ALLER.getPointAt(marche(T, RC.bas, RC.arr), _rc); _rq.identity(); }
      else if (T < RC.ligne) {
        posePlein(vidage.K_PLAT, _vb, _rq);
        _rc.lerpVectors(ARRIVEE, _vb, lisse((T - RC.arr) / (RC.ligne - RC.arr)));
      } else posePlein(kBracket(T), _rc, _rq);
      tubeEn(tubePlein, _rc, _rq);
    }
    if (tubePlein.visible) recupVu.tube = tubePlein;
    if (T < RC.enfile) {
      tubeVide.visible = true;
      if (T < RC.prise) tubeEn(tubeVide, vidage.poseTable(0, _rc, _rq), _rq);
      else if (T < RC.dep) {
        const k = (T - RC.prise) / (RC.dep - RC.prise);
        vidage.poseTable(0, _vb, _rq);
        _rc.lerpVectors(_vb, ARRIVEE, lisse((k - 0.2) / 0.8)).y = mix(_vb.y, HANCHE, lisse(k / 0.4));
        tubeEn(tubeVide, _rc, _rI.identity());
      } else if (T < RC.vide) { RETOUR.getPointAt(marche(T, RC.dep, RC.vide), _rc); tubeEn(tubeVide, _rc, _rI.identity()); }
      else if (T < RC.axe) { sortieMat(sMat(T), bout, _rc, _rq); tubeEn(tubeVide, _rc, _rq); }
      else { const x = glisse(T, bout); surAxeIncl(tubeVide, x); tubesAxe.push(x); }
      if (T >= RC.pose) recupVu.tube = tubeVide;
    }
    poserCable(fin, tubesAxe);
    return r;
  }

  // ------------------------------------------------------------ aide-foreur (personnage.js)
  const solA = ctx.solA;
  const _ta = { p: new THREE.Vector3(), cap: 0, d: 0, kv: 0, b: enc.etat() }, _tb = { p: new THREE.Vector3(), cap: 0, d: 0, kv: 0, b: enc.etat() };
  const D_VAXE = new THREE.Vector3(0, 0, -0.1); // remise dans l'axe : en retrait du bord du plancher secondaire
  const D_TIR = new THREE.Vector3(0.1, 0, 0.03); // pas vers le bout des tiges au tirage (valeur non validée)
  const _ad = new THREE.Vector3(), _ac = new THREE.Vector3(), _aq = new THREE.Vector3(), _aa = new THREE.Vector3(), _af = new THREE.Vector3(),
    _ag = new THREE.Vector3(), _ah = new THREE.Vector3(), _ap = new THREE.Vector3(), _ah2 = new THREE.Vector3(), _aL = new THREE.Vector3(),
    _aDir = new THREE.Vector3(), _aR = new THREE.Vector3(), _aOv = new THREE.Vector3(), _aG2 = new THREE.Vector3();
  const epA = [new THREE.Vector3(), new THREE.Vector3()];
  const D_PRISE = [TUBE_L / 2 - 0.23, TUBE_L / 2 + 0.22];
  const pasAide = { pieds: [new THREE.Vector3(), new THREE.Vector3()], centre: new THREE.Vector3(), bob: 0, phase: 0, ampleur: 0 };
  const mainsA = [new THREE.Vector3(), new THREE.Vector3()];
  const regardA = new THREE.Vector3();
  const prisesA = [0, 1].map(() => ({ point: new THREE.Vector3(), axe: new THREE.Vector3() }));
  const poseAide = { pieds: pasAide.pieds, centre: pasAide.centre, cap: 0, bob: 0, mains: [null, null], poids: [1, 1], prises: [null, null], serre: [1, 1], regard: regardA, balance: pasAide, souffle: 0, plie: 0, penchePlus: 0 };

  /** Trajet de l'aide-foreur à l'instant t de l'étape : position au sol (p), cap, pas faits (d) ; out.b : porte. */
  function trajetAide(t, out) {
    const p = out.p, b = ctx.enceinteA(e.etape, t, out.b);
    out.kv = 0;
    if (!b.dedans && vidEnCours()) {
      const tv = Math.max(0, Math.min(vidage.DUREE, e.tv + (t - e.t) * e.kv));
      vidage.trajet(tv, out, boutPlace(cVide(), _vb2));
      out.d += b.d;
      return out;
    }
    if (!b.dedans) { p.copy(b.p); out.cap = b.cap; out.d = b.d; return out; }
    const u = (a, c) => lisse((t - a) / (c - a));
    let d = b.d, k;
    if (t < RC.main) {
      // au tirage, un pas vers le bout des tiges (coudes pliés), puis retour au poste pour la sortie au mât
      const w = Math.min(lisse((t - RC.decr) / 0.7), 1 - lisse((t - RC.main + 0.7) / 0.7));
      p.copy(POSTE_T).addScaledVector(D_TIR, w); out.cap = E_TUBE.capFin;
      out.d = d + D_TIR.length() * (t < (RC.decr + RC.main) / 2 ? w : 2 - w);
      return out;
    }
    d += 2 * D_TIR.length();
    if (t < RC.bas) {
      const sm = sMat(t);
      if (t < RC.sol) { out.cap = capS(placeS(sm, p)); out.d = d + pasSD(sm); }
      else if (t < RC.dresse) { placeD(sm, p); out.cap = capD(sm); out.d = d + pasSD(sm); }
      else if (t < RC.couche) { k = u(RC.dresse, RC.couche); CH_C.getPointAt(k, p); out.cap = mix(CAP_D, 3 * DEMI, lisse(k / 0.6)); out.d = d + pasSD(2) + PAS_C * k; }
      else { p.copy(P_H); out.cap = -DEMI; out.d = d + PAS_MAT; }
      return out;
    }
    d += PAS_MAT;
    if (t < RC.arr) { k = marche(t, RC.bas, RC.arr); porteur(ALLER.getPointAt(k, _ac), p); out.cap = -DEMI; out.d = d + L_ALLER * k; return out; }
    d += L_ALLER;
    if (t < RC.ligne) {
      k = lisse((t - RC.arr) / (RC.ligne - RC.arr));
      p.set(X_TV, 0, mix(POSTE_A.z, Z_TABLE, k)); out.cap = -DEMI - DEMI * k; out.kv = k;
      out.d = d + (L_TABLE + TOUR * DEMI) * k;
      return out;
    }
    d += L_TABLE + TOUR * DEMI;
    if (t < RC.pose) {
      const kb = kBracket(t);
      const xb = xBracket(kb);
      p.set(xb, 0, zBracket(xb));
      out.cap = -Math.PI; out.kv = 1; out.d = d + pasBracketK(kb);
      return out;
    }
    d += pasBracket();
    // recule d'abord de la caisse, puis va devant le milieu du tube vide
    const dZ = Math.abs(Z_BRACKET - Z_TABLE), dK = dZ + Math.abs(X_K - X_TV);
    if (t < RC.prise) {
      k = marche(t, RC.pose, RC.prise, 0.5);
      const sK = dK * k;
      if (sK < dZ) p.set(X_K, 0, mix(Z_BRACKET, Z_TABLE, sK / dZ)); else p.set(mix(X_K, X_TV, (sK - dZ) / (dK - dZ)), 0, Z_TABLE);
      out.cap = -Math.PI; out.d = d + sK; out.kv = 1; return out;
    }
    d += dK;
    if (t < RC.dep) {
      k = lisse((t - RC.prise) / (RC.dep - RC.prise));
      p.set(X_TV, 0, mix(Z_TABLE, POSTE_A.z, k)); out.cap = -Math.PI - DEMI * k; out.kv = 1 - k;
      out.d = d + (L_TABLE + TOUR * DEMI) * k;
      return out;
    }
    d += L_TABLE + TOUR * DEMI;
    if (t < RC.vide) { k = marche(t, RC.dep, RC.vide); porteur(RETOUR.getPointAt(k, _ac), p); out.cap = -3 * DEMI; out.d = d + L_RETOUR * k; return out; }
    d += L_RETOUR;
    if (t < RC.axe) {
      const sm = sMat(t), T2 = 2 * Math.PI;
      if (t < RC.vCouche) { p.copy(P_H); out.cap = -3 * DEMI; out.d = d; }
      else if (t < RC.vDresse) { k = u(RC.vCouche, RC.vDresse); CH_C.getPointAt(1 - k, p).z += 0.06 * Math.sin(Math.PI * k); out.cap = mix(-3 * DEMI, CAP_D - T2, lisse((k - 0.3) / 0.7)); out.d = d + PAS_VC * k; }
      else if (t < RC.vSol) { placeD(sm, p); out.cap = capD(sm) - T2; out.d = d + PAS_VC + pasSD(2) - pasSD(sm); }
      else { out.cap = capS(placeS(sm, p)) - T2; out.d = d + PAS_VC + pasSD(2) - pasSD(sm); p.addScaledVector(D_VAXE, lisse(1 - sm)); }
      return out;
    }
    d += PAS_VMAT;
    // (pied avant resté sur le plancher secondaire : il finit un peu en retrait, puis revient au poste en glissant le tube)
    k = lisse((t - RC.axe) / (RC.enfile - RC.axe));
    p.copy(POSTE_T).addScaledVector(D_VAXE, 1 - k); out.cap = 0; out.d = d + D_VAXE.length() * (1 + k);
    return out;
  }
  const _pA = new THREE.Vector3(), _pF = new THREE.Vector3(), _pD = new THREE.Vector3();
  function pres(tube, q, out) {
    const el = tube.matrix.elements;
    _pA.set(el[12], el[13], el[14]);
    _pF.set(el[0], el[1], el[2]).normalize();
    const s = Math.max(0.1, Math.min(TUBE_L - 0.1, -_pD.subVectors(q, _pA).dot(_pF)));
    return out.copy(_pA).addScaledVector(_pF, -s);
  }
  /** Genoux pliés (0 → 1) : le bout du tube quitte le plancher (tube plein) ou s'y pose (tube vide). */
  function baisseAide(t) {
    if (e.etape !== 4 || !_ta.b.dedans) return 0;
    if (t >= RC.couche && t < RC.bas) return Math.sin(Math.PI * lisse((t - RC.couche) / (RC.bas - RC.couche)));
    if (t >= RC.vide && t < RC.vCouche) return Math.sin(Math.PI * lisse((t - RC.vide) / (RC.vCouche - RC.vide)));
    return 0;
  }
  const PLIE = 0.12, PENCHE = 0.1;

  /** Pose de l'aide-foreur (après poserRecup). */
  function poserAide(temps) {
    const t = e.t;
    trajetAide(t + 0.12, _tb);
    const dPlus = _tb.d;
    _aDir.copy(_tb.p);
    trajetAide(Math.max(0, t - 0.12), _tb);
    const v = (dPlus - _tb.d) / (t + 0.12 - Math.max(0, t - 0.12));
    _aDir.sub(_tb.p).setY(0);
    trajetAide(t, _ta);
    const dep = _aDir.length(), kd = Math.min(1, dep / 0.06);
    const vPas = Math.min(v, dep / (t + 0.12 - Math.max(0, t - 0.12)) + 0.3);
    const rho = dPlus - _tb.d > 1e-4 ? Math.min(1, dep / (dPlus - _tb.d)) : 0;
    _aDir.multiplyScalar(dep > 1e-9 ? kd / dep : 0).addScaledVector(_af.set(Math.sin(_ta.cap), 0, Math.cos(_ta.cap)), 1 - kd);
    pasAide.t = t; // (pied posé qui garde sa place et son orientation d'une image à l'autre : allure)
    allure(_ta.p, _ta.cap, _ta.d, vPas, solA, pasAide, _aDir.lengthSq() > 1e-6 ? _aDir.normalize() : null, rho);
    // épaules à la hauteur du corps : le bassin suit le pied le plus bas (personnage.js), pas le sol sous le centre (sur
    // une marche, les cibles des mains descendraient d'un coup)
    const sol = Math.min(pasAide.pieds[0].y, pasAide.pieds[1].y) - CHEVILLE;
    _af.set(Math.sin(_ta.cap), 0, Math.cos(_ta.cap));
    _ag.set(_af.z, 0, -_af.x);
    for (let i = 0; i < 2; i++) epA[i].copy(_ta.p).addScaledVector(_ag, (i ? -1 : 1) * aide.mesures.demiEpaules).setY(sol + aide.mesures.hauteurEpaule);
    const bs = baisseAide(t);
    for (let i = 0; bs > 0 && i < 2; i++) epA[i].addScaledVector(_af, 0.05 * bs).y -= PLIE * bs;
    poseAide.souffle = temps;
    cibles(t, bs);
    aide.poser(poseAide);
  }

  function cibles(t, bs) {
    const bout = e.tige;
    const f = _af, haut = _ah.set(0, 1, 0);
    const poitrine = _ap.copy(epA[0]).add(epA[1]).multiplyScalar(0.5).addScaledVector(haut, -0.1);
    const prise = (pt, recul = 0.075) => pt.addScaledVector(_ad.subVectors(poitrine, pt).normalize(), recul);
    const { mains, poids, prises, serre } = poseAide;
    mains[0] = mains[1] = null; poids[0] = poids[1] = 1; prises[0] = prises[1] = null; serre[0] = serre[1] = 1;
    const serrer = (i, pt, dir, recul = 0.075) => { prisesA[i].point.copy(pt); prisesA[i].axe.copy(dir); prises[i] = prisesA[i]; return prise(pt, recul); };
    const axeTube = (tube, out) => out.set(tube.matrix.elements[0], tube.matrix.elements[1], tube.matrix.elements[2]).normalize();
    const surLance = (tube, d, out) => { const el = tube.matrix.elements; axeTube(tube, out); return out.multiplyScalar(d - TUBE_L).add(_aL.set(el[12], el[13], el[14])); };
    const surTube = (tube, i, av, h, m, out) => pres(tube, _aq.copy(epA[i]).addScaledVector(f, av).addScaledVector(haut, h)
      .addScaledVector(_aa.subVectors(poitrine, epA[i]).setY(0).normalize(), m), out);
    const tenir = (tube, i, av, h, m = 0) => (mains[i] = serrer(i, surTube(tube, i, av, h, m, mainsA[i]), axeTube(tube, _ah2)));
    // main i sur l'axe des tiges en pt : poignet à recul du point, vers le bas de la poitrine (prise par en dessous)
    const sousTube = (i, pt, recul) => {
      prisesA[i].point.copy(pt); prisesA[i].axe.copy(AX); prises[i] = prisesA[i];
      return pt.addScaledVector(_ad.copy(poitrine).addScaledVector(haut, -0.3).sub(pt).normalize(), recul);
    };
    const fondu = (x, a, b2, dp, dl = dp) => Math.min(lisse((x - a) / dp), 1 - lisse((x - b2 + dl) / dl));
    const mainsMat = (tube, s, bas) => {
      const kc = lisse(s - 2);
      // au retour (face à l'est), le bas du tube qui descend au plancher est devant lui : la main de devant le prend
      // plus près du corps et plus haut (sinon elle ne l'atteint pas)
      const kv = bas ? 0 : 1 - lisse(s - 3), avD = mix(0.35, 0.12, kv), hD = mix(-0.45, -0.3, kv);
      for (let i = 0; i < 2; i++) {
        const b2 = i === bas;
        // (tube vide : bas du tube monté vers l'axe, les deux mains basses, poignets sous les épaules)
        tenir(tube, i, mix(0.42, b2 ? 0.02 : avD, kc), mix(b2 ? -0.32 : bas ? -0.08 : -0.3, b2 ? -0.5 : hD, kc), mix(0.1, b2 ? 0 : 0.45, kc));
      }
    };
    const devant = (out) => out.set(_ta.p.x + 2 * f.x, poitrine.y - 0.1, _ta.p.z + 2 * f.z);
    const regard = regardA;
    const regardMat = (tube, s) => {
      regard.copy(sortieBas).lerp(pres(tube, _aq.copy(poitrine).addScaledVector(haut, 0.5), _aR), lisse((s - 0.8) / 0.4));
      return regard.lerp(devant(_aR), lisse((s - 1.9) / 0.4));
    };
    const b = _ta.b;
    if (!b.dedans && vidMains && vidEnCours()) {
      for (let i = 0; i < 2; i++) {
        const m = vidMains.mains[i];
        if (m.poids <= 0.001) continue;
        mains[i] = serrer(i, mainsA[i].copy(m.p), m.axe, m.recul);
        poids[i] = m.poids; serre[i] = m.serre;
      }
      if (e.tv >= vidage.V.revisse || e.tv < vidage.V.table * 0.6) devant(regard); else regard.copy(vidMains.regard);
    } else if (!b.dedans) {
      if (b.wG > 0) { mains[0] = serrer(0, mainsA[0].copy(b.gauche.point), b.gauche.axe); poids[0] = b.wG; }
      if (b.wD > 0) { mains[1] = serrer(1, mainsA[1].copy(b.droite.point), b.droite.axe); poids[1] = b.wD; }
      if (b.salut > 0) {
        mains[1] = mainsA[1].copy(epA[1]).addScaledVector(f, 0.3).addScaledVector(haut, 0.36).addScaledVector(_ag, -0.2);
        poids[1] = b.salut; prises[1] = null;
      }
      if (b.regard === 'foreur') regard.copy(foreur.articulations.tete);
      else if (b.regard === 'poignee' && porte) porte.poignee(b.ouvre, b.verrou, regard);
      else if (b.regard === 'bouton' && porte) porte.bouton(b.ouvre, b.verrou, regard);
      else if (b.regard === 'voyant' && porte) regard.copy(porte.voyant);
      else if (b.bloc && (b.phase === 'sort' || b.phase === 'entre')) devant(regard);
      else if (e.etape === 4 && t >= RC.ov0 && t < PO.e2) axe(bout - 0.6, regard); // le treuil : bout des tiges, overshot
      else ctx.teteMonde(regard);
    } else if (t < RC.decr) { // décroche le overshot
      poids[0] = poids[1] = lisse((t - PO.tube) / 0.9);
      const kf = lisse((t - RC.saisit + 0.55) / 0.55);
      mains[0] = sousTube(0, axe(bout - TIR[0] + DEGAGE * lisse((t - RC.man) / (RC.deg - RC.man)), mainsA[0]), 0.17 - 0.095 * kf);
      serre[0] = kf;
      if (t < RC.deg) {
        mains[1] = sousTube(1, axe(X_SORTI - 0.07 + COURSE_MAN * lisse((t - RC.man0) / (RC.man - RC.man0)), mainsA[1]), 0.17 - 0.095 * kf);
        serre[1] = kf;
        axe(X_SORTI, regard);
      } else {
        const tl = Math.min(t, RC.deg + 1.1), el = overshot.matrix.elements;
        poseOvCote({ kA: Math.min(1, (tl - RC.deg) / OV_COTE.duree), kS: 0, tau: 0 }, _oc.t, _aR, false);
        _aOv.copy(AX).applyQuaternion(_oc.qr);
        const kl = lisse((t - RC.deg - 0.8) / 0.3), kr = lisse((t - RC.deg - 1.0) / (RC.decr - RC.deg - 1.0));
        axe(bout - TIR[1] + DEGAGE, _aq);
        _aR.lerp(_aq, kr);
        _aOv.lerp(AX, kr).normalize();
        mains[1] = serrer(1, mainsA[1].copy(_aR), _aOv, 0.075 + 0.095 * kl);
        serre[1] = 1 - kl;
        if (kr < 0.5) regard.set(el[12], el[13], el[14]); else axe(bout - 0.6, regard);
      }
    } else if (t < RC.main) { // tire le tube à la main, une main après l'autre
      const tau = borne((t - RC.decr) / (RC.main - RC.decr)) * N_TIR;
      const j = Math.min(N_TIR - 1, Math.floor(tau)), ph = lisse(tau - j);
      const coup = (X_SORTI + TUBE_L + DEGAGE - (bout - X_TETE)) / N_TIR;
      for (let i = 0; i < 2; i++) {
        let x = bout - TIR[i] + DEGAGE, recul = 0.075;
        if (j % 2 === i) x -= ph * coup;
        else if (j === 0) recul = 0.17 - 0.095 * lisse((tau - 0.1) / 0.85);
        else { x -= coup * (1 - ph); recul += 0.025 * Math.sin(Math.PI * ph); } // la main ouverte glisse sur le tube
        // poignet sous le tube (prise par en dessous, coude bas) : il reste sous l'épaule
        mains[i] = sousTube(i, axe(x, mainsA[i]), recul);
        serre[i] = 1 - borne((recul - 0.075) / 0.06);
      }
      axe(bout - 0.65, regard);
    } else if (t < RC.bas) { // au mât : mains sur le tube devant la poitrine, puis à la hanche
      const sm = sMat(t);
      mainsMat(tubePlein, sm, 1);
      if (sm < 0.25) {
        const a = lisse(sm / 0.25), coup = (X_SORTI + TUBE_L + DEGAGE - (bout - X_TETE)) / N_TIR;
        for (let i = 0; i < 2; i++) {
          axe(bout - TIR[i] + DEGAGE - (i ? coup : 0), _ac);
          _ac.addScaledVector(_ad.copy(poitrine).addScaledVector(haut, -0.3).sub(_ac).normalize(), 0.075); // (sousTube)
          mains[i].lerpVectors(_ac, mains[i], a);
        }
      }
      regardMat(tubePlein, sm);
    } else if (t < RC.arr) { // porté à la hanche droite
      tenir(tubePlein, 1, 0.02, -0.5, 0);
      tenir(tubePlein, 0, 0.35, -0.45, 0.45);
      devant(regard).lerp(pres(tubePlein, poitrine, _aR), lisse((t - RC.arr + 1.2) / 1.2));
    } else if (t < RC.ligne) {
      const k = lisse((t - RC.arr) / (RC.ligne - RC.arr));
      for (let i = 0; i < 2; i++) {
        surTube(tubePlein, i, i ? 0.02 : 0.35, i ? -0.5 : -0.45, i ? 0 : 0.45, _ac);
        mains[i] = serrer(i, mainsA[i].copy(_ac).lerp(surLance(tubePlein, D_PRISE[i], _aR), k), axeTube(tubePlein, _ah2));
      }
      pres(tubePlein, poitrine, regard);
    } else if (t < RC.pose) {
      const kb = kBracket(t);
      posePlein(kb, _ac, _qB, _hB);
      for (let i = 0; i < 2; i++) mains[i] = serrer(i, mainsA[i].copy(_hB[i]), axeTube(tubePlein, _ah2));
      if (kb < vidage.K_PLAT + 0.45) regard.copy(_hB[0]).addScaledVector(axeTube(tubePlein, _aR), -0.8);
      else regard.set(-4.775, 2.04, -2.2);
    } else if (t < RC.prise) {
      const wl = 1 - lisse((t - RC.pose) / 0.9), wp = lisse((t - RC.prise + 0.55) / 0.55);
      if (wl > 0.001 || wp > 0.001) {
        const tb = wl > 0.001 ? tubePlein : tubeVide;
        vidage.poseTable(wl > 0.001 ? 1 : 0, _ac, _qB, _hB);
        for (let i = 0; i < 2; i++) { mains[i] = serrer(i, mainsA[i].copy(_hB[i]), axeTube(tb, _ah2)); poids[i] = Math.max(wl, wp); }
      }
      pres(tubeVide, poitrine, regard);
    } else if (t < RC.dep) {
      const k = lisse((t - RC.prise) / (RC.dep - RC.prise));
      for (let i = 0; i < 2; i++) {
        surTube(tubeVide, i, i ? 0.35 : 0.02, i ? -0.45 : -0.5, i ? 0.45 : 0, _ac);
        mains[i] = serrer(i, mainsA[i].copy(surLance(tubeVide, D_PRISE[i], _aR)).lerp(_ac, lisse((k - 0.3) / 0.7)), axeTube(tubeVide, _ah2));
      }
      pres(tubeVide, poitrine, regard).lerp(devant(_aR), lisse((k - 0.5) / 0.5));
    } else if (t < RC.vide) { // tube vide à la hanche gauche
      tenir(tubeVide, 0, 0.02, -0.5, 0);
      tenir(tubeVide, 1, 0.35, -0.45, 0.45);
      devant(regard);
    } else if (t < RC.axe) { // au mât, à rebours
      const sm = sMat(t);
      mainsMat(tubeVide, sm, 0);
      if (sm < 0.3) { // les prises glissent vers celles du tube dans l'axe (point de prise et main ensemble)
        const a = 1 - lisse(sm / 0.3);
        for (let i = 0; i < 2; i++) {
          _aG2.copy(prisesA[i].point).lerp(surLance(tubeVide, TUBE_L - (i ? 0.35 : 0.08), _ac), a); // (dans l'axe : bout − 0,18 / 0,45)
          mains[i] = serrer(i, mainsA[i].copy(_aG2), axeTube(tubeVide, _ah2));
        }
      }
      regardMat(tubeVide, sm);
    } else if (t < RC.enfile + 0.2) { // le tube vide glisse dans les tiges : les mains le guident, puis le lâchent
      const xa = glisse(t, bout);
      for (let i = 0; i < 2; i++) {
        const dm = i ? 0.35 : 0.05, xm = xa - dm, lim = 0.1;
        const tl = RC.axe + (RC.enfile - RC.axe) * Math.sqrt(Math.max(0, (X_TETE - lim + dm) / (X_TETE + TUBE_L)));
        mains[i] = serrer(i, axe(Math.min(xm, bout - lim), mainsA[i]), AX);
        poids[i] = 1 - lisse((t - tl - 0.2) / 1.0);
        serre[i] = 0.6;
      }
      axe(bout - 0.6, regard);
    } else ctx.teteMonde(regard);
    poseAide.plie = PLIE * bs; poseAide.penchePlus = PENCHE * bs;
    poseAide.cap = _ta.cap;
    poseAide.bob = pasAide.bob;
  }

  // ------------------------------------------------------------ textes
  const PHASES = [
    [RC.ov0, 'Fin de la course : rotation arrêtée, eau coupée ; le serre-tiges retient les tiges, le mandrin (chuck) s\'ouvre.'],
    [RC.ov1, 'L\'overshot pendu côté foreuse revient dans l\'axe, derrière le mandrin.'],
    [RC.desc, 'L\'overshot descend dans le train de tiges (rod string) au bout du câble (wireline), par son poids.'],
    [RC.acc, 'Au fond, il accroche la lance (spearhead) du tube intérieur (inner tube) plein.'],
    [RC.sort, 'Le treuil (winch) remonte le tube plein ; l\'aide-foreur attend dehors, porte fermée et verrouillée.'],
    [PO.e2, 'L\'overshot arrive sous la poulie du mât : la tête du tube sort à l\'arrière du mandrin. Treuil arrêté.'],
    [PO.tube, 'Treuil arrêté : l\'aide-foreur entre et monte sur le plancher secondaire, derrière la tête.'],
    [RC.deg, 'Il pousse le manchon de libération (release sleeve) : les cliquets (lifting dogs) lâchent la lance.'],
    [RC.decr, 'Il écarte l\'overshot : il reste pendu au câble, côté foreuse.'],
    [RC.main, 'Il tire le tube à la main, une main après l\'autre, près du bout des tiges : plus de 45 kg (100 lb) plein.'],
    [RC.sol, 'Le tube s\'appuie sur l\'arrière du mât ; le bas (arrache-carotte, core lifter) descend au plancher.'],
    [RC.dresse, 'Il redresse le tube sur son bout, sans le soulever.'],
    [RC.couche, 'Il descend au plancher et couche le tube vers la porte, le bout toujours au plancher.'],
    [RC.bas, 'Il le prend à la hanche, genoux pliés, dos droit : jamais au-dessus de la tête.'],
    [RC.arr, 'Il porte le tube plein à la hanche, par la porte de la clôture, jusqu\'à la table à carottes.'],
    [RC.pose, 'Il couche le haut du tube dans la bracket du coffre : vidé pendant la course suivante.'],
    [RC.dep, 'Il prend le tube vide couché au bord de la caisse.'],
    [RC.vide, 'Il rapporte le tube vide à la hanche.'],
    [RC.axe, 'Au mât, à rebours : bout au plancher, tube redressé, appuyé sur l\'arrière du mât, remis dans l\'axe.'],
    [RC.enfile, 'Le tube vide glisse dans les tiges par son poids (trou descendant).'],
    [PO.s2, 'Tube vide dans les tiges : il attend le signe du foreur.'],
  ];
  const AJOUT = [
    [R2 + 5.1, 'Porte fermée et verrouillée : la tête recule au bout de sa course (stroke), le long de la tige.'],
    [R2 + 8.1, 'La nouvelle tige (rod) est amenée derrière la tête.'],
    [R2 + 13.1, 'Elle est enfilée par l\'arrière du mandrin et de la broche creuse (hollow spindle).'],
    [R2 + 17.6, 'Elle est vissée sur le train de tiges (rod string).'],
    [POMPE[1], 'L\'eau pousse le tube vide jusqu\'au fond, où il se verrouille ; le mandrin se referme.'],
    [Infinity, 'La course suivante peut commencer.'],
  ];
  const MANUT = {
    entre: 'Treuil arrêté et voyant rouge : aucune fonction hydraulique ne marche pendant que l\'aide-foreur est dans l\'enceinte.',
    doigts: 'Mains hors de la bouche de l\'overshot et des cliquets ; l\'overshot décroché reste pendu au câble.',
    dos: 'Tube plein : plus de 45 kg (100 lb). Un bout au plancher avant de le prendre à la hanche ; genoux pliés, dos droit ; jamais au-dessus de la tête.',
    carotte: 'Sur la bracket : la carotte sort par gravité, sans changer l\'ordre ; un bloc de profondeur à chaque course.',
  };
  /** Ligne « en ce moment » de l'étape 5 (null hors de l'étape 5 : phaseVidage). */
  function phase(t) {
    const b = ctx.enceinteA(4, t, _bP);
    if (b.bloc && t >= PO.e2 && t < PO.tube) return 'Treuil arrêté : l\'aide-foreur tire le verrou, entre et monte sur le plancher secondaire.';
    if (b.bloc && t >= PO.s2) return b.signe !== null && b.signe < 2 ? 'Le foreur fait signe à l\'aide-foreur de sortir avant de reculer la tête.' : 'L\'aide-foreur sort, ferme la porte et pousse le verrou (voyant vert).';
    if (t < PO.s2) return PHASES.find(([x]) => t < x)?.[1] ?? null;
    return AJOUT.find(([x]) => t < x)?.[1] ?? null;
  }
  const _bP = enc.etat();
  function consigne(t) {
    if (t >= PO.e2 && t < PO.tube) return MANUT.entre;
    if (t >= PO.tube && t < RC.main) return MANUT.doigts;
    if (t >= RC.main && t < RC.vide + (RC.axe - RC.vide)) return MANUT.dos;
    return null;
  }
  const phaseVidage = () => (vidEnCours() && e.tv < vidage.DUREE ? vidage.phase(e.tv) : null);
  const consigneVidage = () => (vidEnCours() && e.tv > vidage.V.table * 0.6 && e.tv < vidage.V.revisse ? MANUT.carotte : null);

  // ------------------------------------------------------------ son du treuil
  let treuilPrec = 0, vTreuil = 0, etapePrec = -1, tPrec = 0;
  function treuil(dt) {
    const r = etatRecup(e.t);
    if (dt > 0 && dt < 0.25 && e.etape === etapePrec && e.t >= tPrec) vTreuil = Math.abs(r.treuil - treuilPrec) / dt; else vTreuil = 0;
    treuilPrec = r.treuil; etapePrec = e.etape; tPrec = e.t;
    return Math.min(1, vTreuil / 8);
  }

  chargerCatalogue();
  return {
    RC, PO, R2, DR, POMPE, D_AJOUT, tA, T0_AJOUT, ARRET,
    enceinte4, vidage, vidEnCours, poserRecup, poserAide, phase, consigne, phaseVidage, consigneVidage, treuil,
    recupVu, overshot, tubePlein, tubeVide, cable, TUBE_L, OV_L, L_TETE, R_TUBE, X_CROISE, P_COIN, F_SOL, C_HANCHE,
    posteT: POSTE_T, sortieAide: S_AJOUT, entreeAide: E_TUBE,
    essai: { bout: () => e.tige, axe }, // essais : bout arrière des tiges, point de l'axe (repère du mât → monde)
  };
}
