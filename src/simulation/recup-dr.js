// Récupération de la carotte au câble sur la DR1500-U (étape 5) et manutention du tube intérieur NQ, adaptées de la
// STM-1500 (stm-1500.js) et de la méthode du formateur :
//   - l'overshot descend au bout du câble dans les tiges, accroche la lance (spearhead) du tube intérieur (inner tube)
//     plein et le treuil (winch) le remonte jusqu'à ce que le haut de l'overshot arrive sous la poulie avant du kit de
//     poulie bascule MA616 ; aide-foreur dehors, porte fermée et verrouillée ;
//   - treuil arrêté, l'aide-foreur entre, monte sur le plancher secondaire de 18 po, décroche l'overshot (il reste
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
import { creerVidage, C_HANCHE_TABLE } from './vidage-carotte.js';
import { Y_HANCHE, PORT, BIAIS, TORSION, mainPortage, autourDuTube } from './portage-hanche.js';
import { allure, premierPas, CHEVILLE } from './personnage.js';
import { POULIE, MAST, HOIST } from '../models/dr1500-u/layout.js';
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
// centre du tube porté à la hanche (portage-hanche.js) ; HANCHE0 : hauteur d'avant la 7e vague, gardée pour le tube
// couché vers la porte (mêmes chemins au sol, mêmes durées)
const HANCHE = Y_HANCHE, HANCHE0 = 1.15;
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
 * ctx : { machine, gB (assise basculée), gAv (mât avancé sur l'assise, de avance m le long de l'axe), vivant, decor, qualite, compiler, porte, enc (creerEnceinte), aide, foreur, e (état
 * du cycle), AXIS_Y, X_ARRIERE, ROD_L, ROD_R, X_COLLET, cableFixe (points du câble du treuil, repère du mât, du tambour
 * à la poulie arrière #2 compris), cableMat, teteMonde(out), enceinteA(etape, t, b), solA(x, z) }
 */
export function creerRecupDR(ctx) {
  const { machine, gB, vivant, decor, qualite, compiler, porte, enc, aide, foreur, e, AXIS_Y, X_ARRIERE, ROD_L, ROD_R, X_COLLET } = ctx;
  const gAv = ctx.gAv ?? gB, AVANCE = ctx.gAv ? ctx.avance ?? 0 : 0;
  machine.updateMatrix();
  // repère du mât → monde (le mât, la poulie, le serre-tiges et les tiges sont avancés sur l'assise : dr1500.js, gAv)
  const MM = new THREE.Matrix4().multiplyMatrices(machine.matrix, gB.matrix).multiply(new THREE.Matrix4().makeTranslation(AVANCE, 0, 0));
  const MMi = MM.clone().invert();
  const _p0 = new THREE.Vector3(), _q0 = new THREE.Quaternion(), _s0 = new THREE.Vector3();
  MM.decompose(_p0, _q0, _s0);
  const Q_MAT = _q0.clone(); // orientation du mât (axe des tiges : x local)
  const AX = new THREE.Vector3(1, 0, 0).applyQuaternion(Q_MAT); // axe des tiges, vers le collet (monde)
  const HAUT = new THREE.Vector3(0, 1, 0);
  const axe = (x, out) => out.set(x, AXIS_Y, 0).applyMatrix4(MM);
  const mat = (x, y, z, out) => out.set(x, y, z).applyMatrix4(MM);

  // ------------------------------------------------------------ repères le long de l'axe (repère du mât)
  // haut de l'overshot remonté : sous l'avant de la poulie avant (POULIE.pos, flasque Ø 250) ; il ne peut aller plus loin
  const X_TOP = POULIE.pos[0] + 0.08;
  const OV_PARQUE = X_TOP + OV_L; // crochets de l'overshot remonté
  const X_SORTI = OV_PARQUE + 0.01; // lance du tube quand l'overshot est remonté
  const X_TETE = 0.1; // bas du tube sorti : derrière le bout des tiges (à l'arrière du mandrin)
  // (vague 6c) fin du tirage : le bas reste à 3 cm du bout des tiges, appuyé sur leur bord, jusqu'à ce que le haut
  // se pose sur le mât ; au retour, le tube vide s'engage de là (valeur d'aspect)
  const X_TIRE = 0.03;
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
  // la plaque d'about (relevé au rayon le 20 déc., mât avancé : x local −2,52 à −2,507) : le tube qui en sort par l'arrière (tirage, remise) s'incline de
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
  // câble vivant : du tambour du treuil à la poulie arrière #2, à la poulie avant (côté arrière), par-dessus elle, jusqu'à
  // l'overshot
  const cable = new CableVif(200, CABLE_R, ctx.cableMat); // (2,2 cm entre points sur 4,5 m : il ne coupe pas les gorges)
  cable.objet.name = 'cable-treuil';
  gAv.add(cable.objet); // (poulies sur le mât avancé ; le treuil, lui, reste sur l'assise : voir « fixe »)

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
  const E_TUBE = enc.entree(POSTE_T, 0); // treuil arrêté : il entre décrocher l'overshot et sortir le tube plein…
  const S_AJOUT = enc.sortie(POSTE_T, 0); // … et sort avant que la tête recule (ajout de tige)
  // Pose dans la bracket par bascule, comme la STM-1500 (vidage-carotte.js, option bascule). Tube NQ (3,72 m, 16 cm de
  // plus que le BQ) : la lance montée sur la caisse suit W_NQ (plus basse et plus à gauche que celle de la STM), pour que
  // le haut, au-delà du creux du Y, reste devant le grillage et le soutènement de la paroi (z −2,46…−2,49), que le
  // tube passe sous la tablette des clés (y 1,73) et au-dessus du marteau rangé en C7 et du tube vide (essais
  // cherche-w.mjs, verif-chemin.mjs contre le décor). Tube vide en attente : son milieu au-dessus de la caisse, la lance
  // à 1,2 m du bout de la table (palier de l'escalier). Valeurs non validées.
  const W_NQ = [[-7.343, 0.509, -0.497], [-7.539, 0.887, -0.891], [-7.552, 1.217, -1.29], [-7.373, 1.252, -1.519], [-7.199, 1.244, -1.601],
    // (6e vague : au-dessus du tube vide qui attend le long du coffre, la lance passe 2 à 4,5 cm plus haut ; essais
    // cand.mjs, chaine.mjs : axes à 7 cm, ni tablette ni marteau ; valeurs non validées)
    [-7.112, 1.242, -1.686], [-6.958, 1.245, -1.814], [-6.83, 1.24, -1.846], [-6.644, 1.205, -1.882], [-6.55, 1.165, -1.95]].map(([x, y, z]) => new THREE.Vector3(x, y, z));
  // marteau à carotte (core knocker) : en C7 il est sous la lance de W_NQ ou sous le tube vide qui attend en biais sur
  // la caisse, où qu'on le glisse ; il est rangé dans la rangée du fond (C1, zMarteau), glissé de 0,25 m vers la droite :
  // à plus de 11 cm de l'axe des deux tubes pendant tout le cycle, à gauche des clés pendues (essai marteau2.cjs ;
  // valeurs non validées)
  decor.groupe.traverse((o) => { if (o.isMesh && /^Core_knocker/.test(o.name)) { const v = o.getWorldPosition(new THREE.Vector3()); v.x += 0.25; o.position.copy(o.parent.worldToLocal(v)); o.updateMatrix(); } });
  // fin du vidage par bascule (parts de V.retour0 → V.pose2, voir vidage-carotte.js FB)
  const FB_DR = { r1: 0.6 / 9, r2: 4.1 / 9, r3: 5.4 / 9, r4: 6.0 / 9 };
  const vidage = creerVidage(decor.groupe, { rTube: R_TUBE, longueur: TUBE_L, lTete: L_TETE, q0: enc.Q0, cap0: enc.CAP_DEHORS, rCarotte: R_CAROTTE,
    xLance: -8.6, bascule: true, wLance: W_NQ, zMarteau: -2.078,
    // tête NQ plus longue : joint 8 cm plus haut sur la bracket ; clé du tube et main droite plus près du joint, poignets
    // sous l'épaule (valeurs non validées)
    dCle: 0.07, dDesc: 0.12,
    // gestes affinés de la STM-1500 : départ tourné puis marché, prises hautes des clés (avant-bras droit à 15 cm au
    // moins du tube posé), carotte qui ne bascule qu'une fois sortie
    affine: true,
    // geste « recul » de la STM-1500 : bouche partie du plus à gauche possible, carotte poussée à la main puis tube
    // reculé, paume sur la bouche. Tube NQ plus gros : la bouche part plus à droite (tube jusqu'au creux
    // du Y à 5 mm au moins des manches des clés pendues et du panneau du bout de la table ; essai limite-nq.cjs).
    // Tête NQ de 0,69 m : sur la bande libre du bout de la table (x −5,86…−5,79, joint contre le montant du panneau), sa
    // lance dépasserait de 16 cm vers l'allée, à hauteur de ceinture, là où il passe, le tube en mains, pour aller aux
    // rangées (essais tete-table.cjs, sonde-tete.js). Elle va donc dans la rangée avant de la caisse (C9), comme avant.
    // Valeurs non validées.
    recul: true, xsRangees: [-5.99, -6.565], pTable: null,
    // fin du vidage (même durée) : il descend la lance au plancher en 3,5 s au lieu de 2,9 et va au milieu du tube en
    // 1,3 s : il marchait à 1,3 m/s (pas trop longs, cheville qui sautait de 12,5 cm) ; la pause tube à la hanche est
    // plus courte (valeurs non validées)
    fb: FB_DR,
    // lance soulevée du plancher : bassin à 0,57 m des prises au lieu de 0,55 (cuisse gauche à 15 cm de la lance pendant
    // le pas ; valeur non validée)
    dLance: 0.57,
    // tube vide qui attend : couché sur la caisse le long du coffre, hors du passage (vidage-carotte.js, L_ATT2)
    attente: true,
    // places du vidage (WK, PK) reculées de 6 cm des chaudières (à 12 cm, clés et tube remonté bras tendus : sonde de
    // la 6e vague) ; valeur non validée
    ecartSeaux: 0.06,
    // (vague 6c) il descend la bouche dans la rangée le bassin déjà tourné vers elle : torsion du dos sous charge
    // 17,6° → sous 15° (valeur non validée)
    capDesc: -0.12 });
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
  // portage contre la hanche (portage) : durées tirées de la longueur du chemin (4,75 m) à 0,9 m/s (plein) et 1 m/s
  // (vide), plus 0,9 s, comme la STM-1500 ; à la table, pose par bascule (vidage-carotte.js, poseBascule) : il fait
  // basculer le tube contre sa hanche (→ bascule), enfile le haut dans le creux du Y (→ dansY), va à la lance
  // (→ baisse), la monte sur la caisse, genoux pliés (→ caisse), la glisse à sa place (→ pose) ; il va au tube vide
  // (→ prise), le prend à la hanche et part (→ dep). Valeurs non validées.
  const D_ALLER = 6.2, D_RETOUR = 5.6;
  RC.arr = RC.bas + D_ALLER;
  Object.assign(RC, { bascule: RC.arr + 2.2, dansY: RC.arr + 3.4 });
  Object.assign(RC, { baisse: RC.dansY + 2.4 });
  Object.assign(RC, { caisse: RC.baisse + 2.8, pose: RC.baisse + 4.2 });
  Object.assign(RC, { prise: RC.pose + 2.6, dep: RC.pose + 5.6 });
  RC.vide = RC.dep + D_RETOUR;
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
  const OV_COTE = { haut: 0, main: 0.05, cote: 0.45, recul: 0.08, bas: 0.06, leve: (3 * Math.PI) / 180, duree: 1.1 };
  const _oc = { p0: new THREE.Vector3(), lat: new THREE.Vector3(), hx: new THREE.Vector3(), top0: new THREE.Vector3(),
    qr: new THREE.Quaternion(), q: new THREE.Quaternion(), dir: new THREE.Vector3(), o: new THREE.Vector3(), t: new THREE.Vector3() };
  _oc.lat.crossVectors(AX, HAUT).normalize(); // côté foreuse (+z)
  _oc.hx.set(AX.x, 0, AX.z).normalize();
  const _rs = new THREE.Vector3(1, 1, 1);
  /** Overshot écarté (c : { kA, kS, tau }) : place l'overshot (sauf placer = false) ; haut (attache du câble) dans top,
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
  // tube vide remis dans l'axe : il engage d'abord le bout dans les tiges (3 cm, en K_ENG de la durée), puis le tube
  // glisse par son poids (valeurs non validées)
  const K_ENG = 0.12, G_ENG = (X_TIRE + 0.03) / (X_TIRE + TUBE_L);
  const glisseK = (k) => (k < K_ENG ? G_ENG * lisse(k / K_ENG) : G_ENG + (1 - G_ENG) * ((k - K_ENG) / (1 - K_ENG)) ** 2);
  const glisse = (T, bout) => mix(bout - X_TIRE, bout + TUBE_L, glisseK(borne((T - RC.axe) / (RC.enfile - RC.axe))));
  /** État à l'instant T de l'étape 5 : crochets de l'overshot dans l'axe (ov, ou null), overshot écarté (cote), bout avant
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
    else if (T >= RC.acc) r.tube = mix(X_SORTI + TUBE_L + DEGAGE, bout - X_TIRE, tirage(T));
    if (T < RC.deg && r.ov !== null) r.treuil = -Math.max(0, r.ov - OV_PARQUE) / R_TAMBOUR;
    return r;
  }

  // ------------------------------------------------------------ sortie du tube au mât (méthode du formateur)
  // s de 0 à 4 (tube vide : de 4 à 0) :
  //  S (0 → 1) : le haut glisse de l'axe sur le bord de la plaque d'usure arrière (0 → 0,25), puis le bas descend devant
  //    lui, par-dessus le plancher secondaire, jusqu'au plancher de bois (F_SOL) : le tube s'appuie au mât comme une échelle ;
  //  P (1 → 3) : il pivote sur son bout vers la porte, sans passer par la verticale (pente de 46° à 30°) ;
  //  H (3 → 4) : le bout glisse au plancher pendant que le tube baisse à 19° (genoux pliés), puis le bout quitte le
  //    plancher et le tube vient à l'horizontale, à la hanche.
  // Un bout repose toujours sur un appui tant que le tube n'est pas à la hanche (choix à valider par François).
  // F_SOL est à plus de 3,2 m du mur de la clôture : couché vers la porte, le tube de 3,72 m ne touche ni le mur ni le
  // haut du cadre de la porte (essai etape5.cjs ; pivot P : garde ≥ 8 cm au décor, essai geo-chemin.js).
  const F_SOL = new THREE.Vector3(0.3, SOL + R_TUBE, -1.0);
  const PORTE = new THREE.Vector3(-3.0, 0, -0.36); // ouverture de la porte
    const _hz = new THREE.Vector3(PORTE.x - F_SOL.x, 0, PORTE.z - F_SOL.z).normalize();
  const W_Y = (HANCHE0 - F_SOL.y) / (TUBE_L / 2);
  const W_COUCHE = _hz.clone().multiplyScalar(Math.sqrt(1 - W_Y * W_Y)).setY(W_Y);
  const C_HANCHE = F_SOL.clone().addScaledVector(W_COUCHE, TUBE_L / 2).setY(HANCHE);
  // H : tube baissé à 19° (sous les 20° de la prise à la hanche), le bout glissé de 0,2 m vers le mât : le haut reste en
  // deçà de la clôture (valeurs non validées)
  const A_BAS = (19 * Math.PI) / 180, D_GLISSE = 0.2;
  const W_BAS = _hz.clone().multiplyScalar(Math.cos(A_BAS)).setY(Math.sin(A_BAS));
  const F_BAS = F_SOL.clone().addScaledVector(_hz, -D_GLISSE), C_BAS = F_BAS.clone().addScaledVector(W_BAS, TUBE_L / 2);
  const B_DECALE = new THREE.Vector3(); // bas du tube décalé sur le coin (calculé avec bout)
  const B_2 = new THREE.Vector3(0.33, 1.45, 0.15), B_3 = new THREE.Vector3(0.26, 0.78, -0.72); // (à 0,3 m au moins de E_S)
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
  // (H_APPUI : axe relevé de 0,8 cm et écarté de 0,5 cm vers −z, sinon le tube entrait de 2 à 2,8 cm dans la plaque et
  // le haut de la plaque d'about ; relevé au rayon le 20 déc. ; valeur d'aspect)
  const H_APPUI = 0.008;
  const E_APPUI = mat(MAST.xRear + 0.08, MAST.top + H_APPUI, -MAST.wearZ - 0.035, new THREE.Vector3());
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
  function sortieMat(s, bout, c, q, retour = false) {
    const xb = bout - X_TETE;
    if (s < 3) {
      if (s < 0.25) { // le haut glisse de l'axe sur le bord de la plaque d'usure (appuyé tout du long), le bas va de côté
        const k = lisse(s / 0.25), b = incl(xb);
        _iL.crossVectors(AX, HAUT).normalize();
        _iD.copy(AX).addScaledVector(_iL, b).normalize();
        axe(X_PIV, _aS0).addScaledVector(_iD, bout - X_TIRE - X_PIV); // bas du tube incliné (fin du tirage)
        axe(X_PIV, _aS1).addScaledVector(_iD, MAST.xRear + 0.08 - X_PIV); // son point au-dessus de l'appui
        sortieBas.copy(_aS0).lerp(mat(xb, END_TOP + 0.7 * R_TUBE, -MAST.w / 2 - 0.7 * R_TUBE, _sC), k);
        appui(sortieBas, _aS).addScaledVector(HAUT, H_POSE); // (H_POSE : voir plus bas)
        _aS.lerpVectors(_aS1, _aS, k).addScaledVector(HAUT, 0.065 * Math.sin(Math.PI * Math.min(1, Math.max(0, (k - 0.1) / (K_BOSSE - 0.1))))); // (sans entrer dans le mât : il passe par-dessus le haut de la plaque d'about, 6,5 cm ; valeur d'aspect)
        _sW.subVectors(_aS, sortieBas).normalize();
        c.copy(sortieBas).addScaledVector(_sW, TUBE_L / 2);
        return q.setFromUnitVectors(AX, _sW2.copy(_sW).negate()).multiply(Q_MAT);
      }
      if (s < 1) {
        basChemin(s, xb, sortieBas);
        // (vague 6c : le haut du tube frôlait le coin du retour plié du flasque du kit de poulie, 1 à 2 cm ; le bas descend
        // un peu (BAS_KIT), le tube pivote sur le bord de la plaque d'usure et son haut passe au-dessus ; valeur d'aspect)
        sortieBas.y += BAS_KIT[2] * Math.sin(Math.PI * borne((s - BAS_KIT[0]) / (BAS_KIT[1] - BAS_KIT[0])));
        // (en se posant sur la plaque d'usure, le tube, encore presque dans l'axe du mât, la longe : il y arrive de H_POSE
        // plus haut, sinon il entrait de 1 cm dans son dessus ; valeur d'aspect)
        appui(sortieBas, _aS).addScaledVector(HAUT, H_POSE * (1 - lisse((s - 0.25) / 0.2)));
        _sW.subVectors(_aS, sortieBas).normalize();
      } else { // P : pivot sur le bout, de l'appui au mât vers la porte
        sortieBas.copy(F_SOL);
        const k = kPivot(s, retour ? K_BR : K_B);
        versDir(W_ECHELLE, W_COUCHE, k, _sW);
        // (début du pivot : il soulève le haut du tube de la plaque, sinon la tête passait dans le rebord ; LEVE_P rad)
        if (k > 0 && k < K_LEVE) leveDir(_sW, LEVE_P * Math.sin((Math.PI * k) / K_LEVE));
      }
      c.copy(sortieBas).addScaledVector(_sW, TUBE_L / 2);
      return q.setFromUnitVectors(AX, _sW2.copy(_sW).negate()).multiply(Q_MAT);
    }
    const h = s - 3;
    if (h < H_BAS) { // le bout glisse au plancher, le tube baisse à 19°
      const k = lisse(h / H_BAS);
      sortieBas.lerpVectors(F_SOL, F_BAS, k);
      versDir(W_COUCHE, W_BAS, k, _sW);
      c.copy(sortieBas).addScaledVector(_sW, TUBE_L / 2);
      return q.setFromUnitVectors(AX, _sW2.copy(_sW).negate()).multiply(Q_MAT);
    }
    const k = lisse((h - H_BAS) / (1 - H_BAS)); // le bout quitte le plancher : à l'horizontale, à la hanche
    _sQ2.setFromUnitVectors(AX, _sW2.copy(W_BAS).negate()).multiply(Q_MAT);
    q.slerpQuaternions(_sQ2, _rI.identity(), k);
    c.lerpVectors(C_BAS, C_HANCHE, k);
    sortieBas.copy(c).addScaledVector(_sW.set(1, 0, 0).applyQuaternion(q), TUBE_L / 2);
    return q;
  }
  const H_BAS = 0.45; // part de H où le bout reste au plancher
  const BAS_KIT = [0.7, 0.92, -0.045]; // [s début, s fin, m] (valeurs d'aspect)
  const LEVE_P = 0.012, K_LEVE = 0.1, H_POSE = 0.018, K_BOSSE = 0.8; // (valeurs d'aspect ; bosse entre k 0,1 et K_BOSSE : il quitte le haut de la plaque d'about plus tard et se repose avant la fin du glissement)
  /** Relève la direction w (unitaire) de a rad vers le haut. */
  const leveDir = (w, a) => { const h = Math.hypot(w.x, w.z), el = Math.atan2(w.y, h) + a; return w.set((w.x / h) * Math.cos(el), Math.sin(el), (w.z / h) * Math.cos(el)); };
  // P en cinq temps (à l'aller, de RC.sol à RC.couche) : pivot depuis le plancher secondaire (→ S_A0), tube arrêté le
  // temps de descendre sur la marche (→ S_A1), pivot depuis la marche (→ S_B0), tube arrêté le temps de descendre au
  // plancher (→ S_B1), pivot jusqu'au tube couché (→ 3). Les pieds ne changent de niveau que tube arrêté. (Le tube
  // appuyé au mât barre le plancher secondaire : il ne peut pas descendre avant de l'avoir pivoté ; valeurs non validées)
  // (aller : K_B 0,72 → 0,75, tube arrêté un peu plus tourné vers la porte, sinon il passait à 15 cm des yeux quand il
  // descend au plancher ; retour : K_BR, inchangé ; valeur d'aspect)
  const S_A0 = 1 + 1.3 / 1.8, S_A1 = 2 + 0.5 / 3.4, S_B0 = 2 + 1.4 / 3.4, S_B1 = 2 + 2.4 / 3.4, K_A = 0.45, K_B = 0.75, K_BR = 0.72;
  const kPivot = (s, kb = K_B) => (s < S_A0 ? K_A * lisse((s - 1) / (S_A0 - 1)) : s < S_A1 ? K_A : s < S_B0 ? mix(K_A, kb, lisse((s - S_A1) / (S_B0 - S_A1)))
    : s < S_B1 ? kb : mix(kb, 1, lisse((s - S_B1) / (3 - S_B1))));
  function sMat(T) {
    const seg = (a, b) => borne((T - a) / (b - a));
    // (le tube quitte l'axe et se pose sur le mât en 0,6 s : s de 0 à 0,25)
    const kc = 0.6 / (RC.sol - RC.main), kv = 0.6 / (RC.axe - RC.vSol);
    const sS = (k) => (k < kc ? (0.25 * k) / kc : 0.25 + (0.75 * (k - kc)) / (1 - kc)), sV = (k) => (k < kv ? (0.25 * k) / kv : 0.25 + (0.75 * (k - kv)) / (1 - kv));
    if (T < RC.bas) return T < RC.sol ? sS(seg(RC.main, RC.sol)) : T < RC.dresse ? 1 + seg(RC.sol, RC.dresse) : T < RC.couche ? 2 + seg(RC.dresse, RC.couche) : 3 + seg(RC.couche, RC.bas);
    return T < RC.vCouche ? 4 - seg(RC.vide, RC.vCouche) : T < RC.vDresse ? 3 - seg(RC.vCouche, RC.vDresse) : T < RC.vSol ? 2 - seg(RC.vDresse, RC.vSol) : sV(1 - seg(RC.vSol, RC.axe));
  }

  // ------------------------------------------------------------ transport à la hanche, table à carottes
  // Portage contre la hanche, comme la STM-1500 (stm-1500.js, portage) : le tube suit son chemin (ALLER, RETOUR) dans
  // l'axe de la marche, contre la hanche droite à l'aller, gauche au retour ; il s'arrête devant le coffre
  // (C_HANCHE_TABLE) pour la pose par bascule (vidage-carotte.js, poseBascule).
  const courbe = (pts) => new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const PASSAGE = [[-3.7, HANCHE, -0.42], [-5.0, HANCHE, -0.55], [-5.5, HANCHE, -0.75]].map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const ARRIVEE = C_HANCHE_TABLE.clone();
  const ALLER = courbe([C_HANCHE, ...PASSAGE, ARRIVEE]);
  const RETOUR = courbe([ARRIVEE, ...[...PASSAGE].reverse(), C_HANCHE]);
  // axe du tube porté à PORT_H du milieu du bassin (STM : 0,225 m ; tube NQ plus gros de 6 mm) ; à côté du tube (th :
  // angle du tube autour de la verticale, 0 : axe x), sans entrer dans la table (bord adouci sur 0,1 m). Non validé.
  const PORT_H = 0.231;
  const porteur = (c, out, th = 0) => {
    const z = c.z + PORT_H * Math.cos(th) + 1.3;
    return out.set(c.x + PORT_H * Math.sin(th), 0, -1.3 + (z + Math.sqrt(z * z + 0.01)) / 2);
  };
  // place au mât (sortieMat) à côté du tube couché vers la porte, à 0,28 m de son axe comme avant ; le portage s'y raccorde
  // sur ses premiers et derniers 15 % (D_PH)
  const P_H = new THREE.Vector3(C_HANCHE.x, 0, C_HANCHE.z + 0.25);
  const D_PH = P_H.clone().sub(porteur(C_HANCHE, new THREE.Vector3()));
  const auMat = (P, p) => p.addScaledVector(D_PH, P.aller ? 1 - lisse(P.k / 0.15) : lisse((P.k - 0.85) / 0.15));
  const POSTE_A = porteur(ARRIVEE, new THREE.Vector3());
  const _cV = new THREE.Vector3(), _qV = new THREE.Quaternion();
  const cVide = () => vidage.poseTable(0, _cV, _qV);
  // Z_PRES : à la table, il reste à 0,25 m au moins de l'axe du tube vide couché au bord de la caisse
  const Z_PRES = -1.23;
  /** Avancement du tube plein (0 : à la hanche devant le coffre ; 4 : dans la bracket) à l'instant T. */
  function sPlein(T) {
    const u = (a, b) => borne((T - a) / (b - a)), S = vidage.S_LEVE;
    // (bascule : la lance arrive au plancher sans ralentir, le tube ne reste pas en l'air hors de la hanche)
    if (T < RC.bascule) return 1 - Math.sqrt(1 - u(RC.arr, RC.bascule));
    if (T < RC.dansY) return 1 + u(RC.bascule, RC.dansY);
    if (T < RC.baisse) return 2 + (S - 2) * u(RC.dansY + 0.7, RC.baisse - 0.7); // il va du milieu à la lance
    if (T < RC.caisse) return S + (3 - S) * u(RC.baisse, RC.caisse);
    return 3 + u(RC.caisse, RC.pose);
  }
  /** Avancement du tube vide (−1 : couché à sa place ; 0 : à la hanche, au départ du retour) à l'instant T. */
  const sVide = (T) => (T < RC.prise + 1.4 ? -1 + 0.5 * borne((T - RC.prise) / 1.4) : -0.5 + 0.5 * borne((T - RC.prise - 1.4) / (RC.dep - RC.prise - 1.4)));
  const _hB = [new THREE.Vector3(), new THREE.Vector3()], _cB = new THREE.Vector3(), _qB = new THREE.Quaternion();
  const _plT = { p: new THREE.Vector3(), cap: 0 }, _plT2 = { p: new THREE.Vector3(), cap: 0 }, _plB = { plie: 0, penche: 0 };
  /** Place de l'aide-foreur à l'avancement s (vidage.placeBascule), raccordée à celle du portage (POSTE_A). */
  function placeTable(s, sens, out) {
    vidage.placeBascule(s, Z_PRES, sens, out);
    const w = s >= 0 ? 1 - lisse(Math.min(1, s)) : lisse((s + 0.5) / 0.5);
    if (w > 0) { vidage.placeBascule(0, Z_PRES, sens, _plT2); out.p.addScaledVector(_plT2.p.sub(POSTE_A).negate().setY(0), w); }
    out.p.add(plusPres(s, _plT2.p)); // (lance poussée sur la caisse : plus près de la table)
    return out;
  }
  // Lance poussée sur la caisse (s de 2,7 à 4) : il s'approche de la table jusqu'à Z_POUSSE au lieu de Z_PRES (le tube vide
  // attend en biais sur la caisse, à plus de 0,3 m de lui) ; sinon le bras gauche se tendait à 178° (valeur non validée).
  // Rend le décalage (sol) ; compté dans les pas (decalPres) et ramené à zéro en allant vers le tube vide.
  const Z_POUSSE = -1.36, _pP = { p: new THREE.Vector3(), cap: 0 }, _dP = new THREE.Vector3();
  function plusPres(s, out) {
    const w = lisse((s - 2.7) / 0.3);
    if (w <= 0) return out.set(0, 0, 0);
    vidage.placeBascule(s, Z_PRES, 1, _pP); _dP.copy(_pP.p);
    vidage.placeBascule(s, Z_POUSSE, 1, _pP);
    return out.subVectors(_pP.p, _dP).multiplyScalar(w).setY(0);
  }
  const decalPres = (s) => plusPres(s, _dP).length();
  // (pasBascule compte en s = 0 le demi-tour entre le départ, face à la porte, et l'arrivée, face au coffre : les pas du
  // tube vide s'arrêtent juste avant, sinon les pieds sautent au départ du retour)
  const S_V0 = -0.012;
  let pasT = null; // pas faits de RC.arr à RC.dep : bascule, vers le tube vide, tube vide pris et emporté
  const pasTable = () => {
    if (pasT === null) {
      vidage.placeBascule(4, Z_PRES, 1, _plT); vidage.placeBascule(-1, Z_PRES, 1, _plT2);
      pasT = { b: vidage.pasBascule(0, 4, Z_PRES, 1), w: _plT.p.distanceTo(_plT2.p), v: vidage.pasBascule(-1, S_V0, Z_PRES, 1) };
    }
    return pasT;
  };
  const PORTAGE = { c: new THREE.Vector3(), th: 0, k: 0, aller: true }, _pT = new THREE.Vector3();
  /** Portage à l'instant T : centre du tube c, angle th (autour de la verticale, 0 : axe x), avancement k (0 → 1). */
  function portage(T) {
    const aller = T < RC.dep, ch = aller ? ALLER : RETOUR;
    const k = aller ? marche(T, RC.bas, RC.arr) : marche(T, RC.dep, RC.vide);
    ch.getPointAt(k, PORTAGE.c);
    ch.getTangentAt(Math.min(0.999, Math.max(0.001, k)), _pT);
    const th = aller ? Math.atan2(_pT.z, -_pT.x) : Math.atan2(-_pT.z, _pT.x);
    PORTAGE.th = th * lisse(k / 0.2) * lisse((1 - k) / 0.2); PORTAGE.k = k; PORTAGE.aller = aller;
    return PORTAGE;
  }
  // milieu de la porte ouverte de la clôture : il la regarde en y passant
  const PORTE_M = new THREE.Vector3(-2.99, 1.3, -0.37);
  const L_ALLER = ALLER.getLength(), L_RETOUR = RETOUR.getLength();
  const TOUR = 0.25, DEMI = Math.PI / 2;
  // au mât (sortieMat), places et caps en fonction de s, de 0 à 3. Pendant S, il se met à l'est du chemin du bas (E_S) :
  // le bas passe devant lui, il le guide des mains ; puis il va au milieu du tube appuyé, du côté du mât (Q_S, + côté :
  // le tube pivote en s'éloignant de lui). Pendant P, il suit le milieu du tube à 0,3 m de son axe, du même côté, et
  // descend au plancher à côté du milieu du tube couché (P_H) ; il y reste pendant H. Il ne passe jamais sous le tube.
  const E_S = new THREE.Vector3(0.63, 0, 0.12); // (plancher secondaire haut : x ≤ 0,9, z ≤ 0,5)
  const D_COTE = 0.34; // distance de l'axe du tube au milieu de ses pieds pendant P (valeur non validée)
  const _wP = new THREE.Vector3(), _mP = new THREE.Vector3();
  /** Direction du tube pendant P (comme sortieMat) et place à côté de son milieu, du côté du mât. */
  function placeP(k, out) {
    versDir(W_ECHELLE, W_COUCHE, k, _wP);
    _mP.copy(F_SOL).addScaledVector(_wP, TUBE_L / 2);
    const n = Math.hypot(_wP.x, _wP.z);
    return out.set(_mP.x + (D_COTE * _wP.z) / n, 0, _mP.z - (D_COTE * _wP.x) / n);
  }
  const Q_S = placeP(0, new THREE.Vector3());
  // places de P (sol, m ; dessus du plancher secondaire 0,69 jusqu'à x −0,72 ; marche 0,46 de x −1,1 à −0,72 ; valeurs
  // d'aspect, non validées) : au bord du plancher secondaire, puis sur la marche (nord et sud), puis au plancher
  const ST_A = new THREE.Vector3(-0.57, 0, 0.03), ST_B1 = new THREE.Vector3(-0.95, 0, 0.22), ST_B2 = new THREE.Vector3(-0.93, 0, -0.08);
  const ST_C = new THREE.Vector3(-1.33, 0, -0.06);
  // (retour : il arrive à ST_C un peu avant le palier, DS_RC en s ; sinon le pied droit l'y rattrapait en 0,15 s, saut de
  // 12,5 cm ; valeur d'aspect)
  const DS_RC = 0.06;
  const D_STA = ST_A.clone().sub(placeP(K_A, new THREE.Vector3()));
  // changement de niveau au début du palier (en temps : à l'aller, s croît ; au retour, il décroît)
  const palier = (s, a, b, retour) => (retour ? 1 - lisse((b - s) / (0.9 * (b - a))) : lisse((s - a) / (0.9 * (b - a))));
  const _bS = new THREE.Vector3(), _qS = new THREE.Vector3(), _cS = new THREE.Vector3();
  /** Place de l'aide-foreur au mât à l'avancement s (0 → 3) ; rend le point du tube qu'il regarde (cap) dans _cS. */
  function placeM(s, out, retour = false) {
    if (s < 1) {
      // (bout des tiges à la récupération : course finie, X_ARRIERE ; pas e.tige, qui vaut autre chose à la création)
      basChemin(Math.max(0.25, s), X_ARRIERE - X_TETE, _bS);
      // il recule devant le bas du tube (à 0,35 m au moins), sur le plancher secondaire haut, puis va à Q_S
      out.copy(POSTE_T).lerp(E_S, lisse(Math.min(1, s / 0.55)));
      // puis à côté du tube, du côté du mât, à D_COTE de son axe, face au point du tube à 1,6 m de haut (mains sous les
      // épaules) ; en s = 1, ce point est le milieu du tube (Q_S)
      appui(_bS, _qS);
      _wP.subVectors(_qS, _bS).normalize();
      const dY = Math.max(0.25, Math.min(TUBE_L / 2, (1.6 - _bS.y) / Math.max(0.1, _wP.y)));
      _cS.copy(_bS).addScaledVector(_wP, mix(0.3, dY, lisse((s - 0.45) / 0.3)));
      if (s > 0.5) {
        const n = Math.hypot(_wP.x, _wP.z);
        _mP.copy(_bS).addScaledVector(_wP, dY);
        _qS.set(_mP.x + (D_COTE * _wP.z) / n, 0, Math.min(0.3, _mP.z - (D_COTE * _wP.x) / n));
        out.lerp(_qS, lisse((s - 0.5) / 0.3));
      }
      return out;
    }
    // P : il suit le milieu du tube sur le plancher secondaire jusqu'à ST_A ; tube arrêté, il descend sur la marche
    // (ST_B1), la suit pendant le pivot (ST_B2) ; tube arrêté, il descend au plancher (ST_C), puis va à P_H
    const k = kPivot(s, retour ? K_BR : K_B);
    if (s < S_A0) placeP(k, out).addScaledVector(D_STA, k / K_A);
    else if (s < S_A1) out.lerpVectors(ST_A, ST_B1, palier(s, S_A0, S_A1, retour)); // (les deux pieds posés avant que le tube reparte)
    else if (s < S_B0) out.lerpVectors(ST_B1, ST_B2, lisse((s - S_A1) / (S_B0 - S_A1)));
    else if (s < S_B1) out.lerpVectors(ST_B2, ST_C, palier(s, S_B0, S_B1, retour));
    else out.lerpVectors(ST_C, P_H, lisse((s - S_B1 - (retour ? DS_RC : 0)) / (3 - S_B1 - (retour ? DS_RC : 0))));
    if (s >= S_A0) placeP(k, _qS); // (milieu du tube regardé : _mP)
    _cS.copy(_mP);
    return out;
  }
  // caps : face à l'axe à la fin du tirage (0), puis face au point regardé ; à l'ouest à la fin de P (−π/2, comme au
  // départ du portage). Au retour, il arrive face à l'est (−3π/2) : il se tourne vers le tube en passant par le sud,
  // dès que le bout est au plancher.
  const capVers = (p, c) => { let a = Math.atan2(c.x - p.x, c.z - p.z); if (a > 0.5) a -= 2 * Math.PI; return a; };
  const _pM = new THREE.Vector3();
  // Cap visé : face au point regardé (S), face au milieu du tube (P), un peu tourné vers la porte (aller) ou vers le mât
  // (retour) pendant le dernier pivot ; pendant H, il se tourne avec les pieds vers la porte (aller, −π/2) ou arrive
  // face au mât (retour, −3π/2). Le cap suivi en est la moyenne glissante sur 0,4 s (gaussienne, en temps) : sans
  // pointe de vitesse quand le tube passe devant lui (valeurs non validées)
  const BIAIS_H = 0.8, BIAIS_V = 0.3; // (retour : plus tourné vers le tube vide, que la main droite atteigne)
  const fondu01 = (x, a, b, d) => Math.min(lisse((x - a) / d), 1 - lisse((x - b + d) / d));
  function capCible(s, retour) {
    const s3 = Math.min(3, s);
    placeM(s3, _pM, retour);
    let cap = s3 < 0.3 ? mix(0, capVers(_pM, _cS), lisse(s3 / 0.3)) : capVers(_pM, _cS);
    // paliers de l'aller (tube arrêté) : à moitié tourné vers où il descend (ouest) : les pieds se posent l'un devant
    // l'autre sur la marche, étroite dans ce sens (0,38 m) ; au retour, il monte face au tube vide (la main droite l'atteint)
    const wM = retour ? 0 : Math.max(fondu01(s, S_A0, S_A1, 0.06), fondu01(s, S_B0, S_B1, 0.06));
    if (wM > 0) cap = mix(cap, -DEMI, 0.5 * wM);
    const fin = cap + (retour ? -BIAIS_V : BIAIS_H);
    if (s < 3) return mix(cap, fin, lisse((s - S_B1) / (3 - S_B1)));
    return mix(fin, retour ? -3 * DEMI : -DEMI, lisse(s - 3));
  }
  // temps depuis s = 0 (durées de sMat : aller RC.main → RC.bas ; retour, à rebours, RC.axe → RC.vide)
  const DUR_A = [0.6, RC.sol - RC.main - 0.6, RC.dresse - RC.sol, RC.couche - RC.dresse, RC.bas - RC.couche];
  const DUR_R = [0.6, RC.axe - RC.vSol - 0.6, RC.vSol - RC.vDresse, RC.vDresse - RC.vCouche, RC.vCouche - RC.vide];
  const BORNES = [0, 0.25, 1, 2, 3, 4];
  const tempsS = (s, D) => {
    let u = 0;
    for (let i = 0; i < 5; i++) { const a = BORNES[i], b = BORNES[i + 1]; if (s <= b) return u + D[i] * borne((s - a) / (b - a)); u += D[i]; }
    return u;
  };
  const sTemps = (u, D) => {
    for (let i = 0; i < 5; i++) { if (u <= D[i] || i === 4) return BORNES[i] + (BORNES[i + 1] - BORNES[i]) * borne(u / D[i]); u -= D[i]; }
    return 4;
  };
  const DT_CAP = 1 / 60, SIG_CAP = 0.4;
  // (vague 6c : à l'aller, jusqu'au palier sur la marche (S_CAP), moyenne sur 0,65 s : le tube plein pivote sans que le
  // bassin tourne à plus de 60°/s ; valeur non validée)
  const SIG_CAP_A = 0.65, S_CAP = [2.0, 2.4];
  function tableCap(D, retour, SIG = SIG_CAP) {
    const T = D.reduce((x, y) => x + y, 0), n = Math.ceil(T / DT_CAP) + 1, brut = [];
    for (let i = 0; i < n; i++) brut.push(capCible(sTemps(Math.min(T, i * DT_CAP), D), retour));
    const r = Math.ceil((3 * SIG) / DT_CAP), g = [];
    for (let j = -r; j <= r; j++) g.push(Math.exp(-0.5 * ((j * DT_CAP) / SIG) ** 2));
    const lisseT = [];
    for (let i = 0; i < n; i++) {
      let sv = 0, sw = 0;
      for (let j = -r; j <= r; j++) { const v = brut[Math.max(0, Math.min(n - 1, i + j))]; sv += v * g[j + r]; sw += g[j + r]; }
      lisseT.push(sv / sw);
    }
    // bouts exacts (fin du tirage, départ du portage) : écart ramené à zéro sur 3 σ
    const e0 = brut[0] - lisseT[0], e1 = brut[n - 1] - lisseT[n - 1];
    for (let i = 0; i < n; i++) lisseT[i] += e0 * (1 - lisse((i * DT_CAP) / (3 * SIG))) + e1 * (1 - lisse(((n - 1 - i) * DT_CAP) / (3 * SIG)));
    return lisseT;
  }
  const CAP_A = tableCap(DUR_A, false, SIG_CAP_A), CAP_R = tableCap(DUR_R, true);
  // (pas comptés au mât : avec la moyenne d'avant, 0,4 s, sinon le pied qui part aux paliers change ; vague 6c)
  const CAP_A0 = tableCap(DUR_A, false);
  function capM(s, retour, tabA = CAP_A) {
    const tab = retour ? CAP_R : tabA, f = tempsS(s, retour ? DUR_R : DUR_A) / DT_CAP, i = Math.min(tab.length - 2, Math.floor(f));
    const c = mix(tab[i], tab[i + 1], Math.min(1, f - i));
    // (à partir du palier sur la marche : cap d'avant ; les pieds se posent où ils se posaient, la cuisse droite reste
    // à sa distance du tube pendant H)
    const wH = tab === CAP_A ? lisse((s - S_CAP[0]) / (S_CAP[1] - S_CAP[0])) : 0;
    return wH > 0 ? mix(c, mix(CAP_A0[i], CAP_A0[i + 1], Math.min(1, f - i)), wH) : c;
  }
  // pas faits (longueur du chemin et quarts de tour) en fonction de s, de 0 à 4 (H : il tourne avec les pieds), à l'aller
  // et au retour
  const N_PAS = 200, pasA = [0], pasR = [0];
  {
    const a = new THREE.Vector3(), b = new THREE.Vector3(), a2 = new THREE.Vector3(), b2 = new THREE.Vector3();
    let cA = capM(0, false, CAP_A0), cR = capM(0, true); placeM(0, a); placeM(0, a2, true);
    for (let i = 1; i <= N_PAS; i++) {
      const s2 = (4 * i) / N_PAS;
      placeM(Math.min(3, s2), b); placeM(Math.min(3, s2), b2, true);
      const dA = capM(s2, false, CAP_A0), dR = capM(s2, true);
      pasA.push(pasA[i - 1] + a.distanceTo(b) + TOUR * Math.abs(dA - cA)); pasR.push(pasR[i - 1] + a2.distanceTo(b2) + TOUR * Math.abs(dR - cR));
      a.copy(b); a2.copy(b2); cA = dA; cR = dR;
    }
  }
  const pasM = (s2, tab) => { const f = borne(s2 / 4) * N_PAS, i = Math.min(N_PAS - 1, Math.floor(f)); return mix(tab[i], tab[i + 1], f - i); };
  // pas faits au mât, à l'aller et au retour ; plus DPAS (un pas, ajouté pendant P) : les pieds repartent du même côté
  // qu'avant ce changement au portage et après la remise dans l'axe, sans saut à l'arrêt en RC.axe (piège
  // « premierPas » ; valeurs d'essai, à revoir si les places ou les durées du mât changent)
  // Totaux de pas au mât gardés (ceux de ce6000a : 3,456 + 0,9 et 3,728 + 0,84) quand les places changent : les pieds
  // en aval (portage, table, vidage) ne bougent pas ; DPAS_A et DPAS_R en sont déduits
  const PAS_MAT = 4.356, PAS_VMAT = 4.568;
  const DPAS_A = PAS_MAT - pasA[N_PAS], DPAS_R = PAS_VMAT - pasR[N_PAS];
  const pasTubes = () => { const pT = pasTable(); return PAS_MAT + PAS_VMAT + L_ALLER + L_RETOUR + pT.b + pT.w + pT.v; };

  // ------------------------------------------------------------ pose des tubes, de l'overshot et du câble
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
  if (fixe.length) fixe[0].x -= AVANCE; // (départ du tambour : le treuil n'avance pas avec le mât)
  else {
    // Sans le câble du modèle (P002 chargé sans l'option « pose ») : du dessus du tambour du treuil (sur le skid, qui ne
    // bascule ni n'avance) sous la poulie arrière #2, qu'il contourne par l'arrière, comme pose.js (cableTreuil)
    const dT = new THREE.Vector3(HOIST.pos[0], HOIST.pos[1] + HOIST.drumY, 0).applyMatrix4(gB.matrix.clone().invert());
    const cD = new THREE.Vector2(dT.x - AVANCE, dT.y);
    const tang = (p, c, rr, haut) => { // angle du point de tangence sur (c, rr) d'une droite issue de p
      const dd = Math.hypot(p.x - c.x, p.y - c.y), phi = Math.atan2(p.y - c.y, p.x - c.x), al = Math.acos(Math.min(1, rr / dd));
      return (Math.sin(phi + al) > Math.sin(phi - al)) === haut ? phi + al : phi - al;
    };
    const aIn = tang(cD, C_AR, R_P, false), pIn = new THREE.Vector2(C_AR.x + R_P * Math.cos(aIn), C_AR.y + R_P * Math.sin(aIn));
    const aDep = tang(pIn, cD, R_TAMBOUR, true);
    let aFin = A_N; while (aFin > aIn) aFin -= 2 * Math.PI;
    fixe.push(new THREE.Vector3(cD.x + R_TAMBOUR * Math.cos(aDep), cD.y + R_TAMBOUR * Math.sin(aDep), 0));
    for (let i = 0; i <= 10; i++) { const a = aIn + ((aFin - aIn) * i) / 10; fixe.push(new THREE.Vector3(C_AR.x + R_P * Math.cos(a), C_AR.y + R_P * Math.sin(a), 0)); }
  }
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
    // overshot écarté (hors du plan de la poulie) : le câble reste dans la gorge jusqu'au bord du flasque (Ø 250, 7 cm le
    // long de la tangente) avant de partir de côté ; sinon il traversait le flasque de la poulie avant
    const dT = Math.hypot(_fin.x - _tg.x, _fin.y - _tg.y);
    if (Math.abs(_fin.z) > 0.01 && dT > 0.15) pt(_tg.x + ((_fin.x - _tg.x) * 0.07) / dT, _tg.y + ((_fin.y - _tg.y) * 0.07) / dT, 0);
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
      else if (T < RC.arr) { const P = portage(T); _rc.copy(P.c); _rq.setFromAxisAngle(HAUT, P.th); } // contre la hanche
      else vidage.poseBascule(Math.min(4, sPlein(T)), _rc, _rq); // basculé, enfilé dans le Y, lance montée sur la caisse
      tubeEn(tubePlein, _rc, _rq);
    }
    if (tubePlein.visible) recupVu.tube = tubePlein;
    if (T < RC.enfile) {
      tubeVide.visible = true;
      if (T < RC.prise) tubeEn(tubeVide, vidage.poseTable(0, _rc, _rq), _rq);
      else if (T < RC.dep) tubeEn(tubeVide, vidage.poseBascule(sVide(T), _rc, _rq), _rq); // soulevé à la hanche
      else if (T < RC.vide) { const P = portage(T); tubeEn(tubeVide, P.c, _rq.setFromAxisAngle(HAUT, P.th)); }
      else if (T < RC.axe) { sortieMat(sMat(T), bout, _rc, _rq, true); tubeEn(tubeVide, _rc, _rq); }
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
  const pasAide = { pieds: [new THREE.Vector3(), new THREE.Vector3()], centre: new THREE.Vector3(), bob: 0, phase: 0, ampleur: 0 };
  const mainsA = [new THREE.Vector3(), new THREE.Vector3()];
  const regardA = new THREE.Vector3();
  const prisesA = [0, 1].map(() => ({ point: new THREE.Vector3(), axe: new THREE.Vector3() }));
  const poseAide = { pieds: pasAide.pieds, centre: pasAide.centre, cap: 0, bob: 0, mains: [null, null], poids: [1, 1], prises: [null, null], serre: [1, 1], regard: regardA, balance: pasAide, souffle: 0, plie: 0, penchePlus: 0 };

  // Passage de l'étape 5 au vidage (comme la STM-1500, e.dVid et PIED_VID) : pas faits (dVid) et horloge des pas (hVid)
  // continués, pied qui part le premier fixé (premierPas) ; sans cela les pieds sautaient au départ (12 à 13 cm)
  const PIED_VID = 1, PIED_DEP = 0, PIED_R2 = 0;
  // début des paliers au mât (aller : descente sur la marche, puis au plancher, pied gauche d'abord, le second 0,1 s
  // avant le palier, sinon pic de 8 cm au pied droit ; retour : montée sur le plancher secondaire, pied droit d'abord, 0,04 s avant ;
  // la montée sur la marche tombe d'elle-même dans son palier, un premierPas y faisait sauter le pied). Valeurs d'aspect.
  const PIEDS_PALIER = [[RC.main + tempsS(S_A0, DUR_A), 0], [RC.main + tempsS(S_B0, DUR_A) - 0.1, 0], [RC.axe - tempsS(S_A1, DUR_R) - 0.04, 1]];
  let dVid = 0, hVid = 0, vidPrec = false, dPrec = null, hPrec = 0, tpPrec = 0, tDepPrec = null, tvPrec = null;
  // Regard au sol avant l'ouverture de la porte de la clôture (comme pour la STM-1500 ; le plancher est plat ici) : quand
  // son trajet y passe dans les 2,7 s qui viennent, il baisse la tête vers le sol, 1 à 1,5 m devant ses pieds, environ une
  // seconde (de 1,9 s à 0,6 s avant d'y arriver), puis la relève ; seulement en avançant ; la tête n'y va qu'aux 6/10
  // (les yeux font le reste). wSol : part du regard au sol ; rSol : point du sol regardé. (valeurs non validées)
  const rSol = new THREE.Vector3();
  const _tc = { p: new THREE.Vector3(), cap: 0, d: 0, kv: 0, b: enc.etat() };
  let wSol = 0;
  function regardSol(t, p, u, v, f) {
    wSol = 0;
    if (v < 0.15 || u.x * f.x + u.z * f.z < 0.5) return;
    const xP = porte ? porte.axe.x : -3.01;
    let px = p.x, tauE = -1, sR = 0;
    for (let tau = 0.3; tau <= 2.71; tau += 0.3) {
      const q = trajetAide(t + tau, _tc).p;
      const sq = Math.hypot(q.x - p.x, q.z - p.z);
      if (sq <= 1.5) { sR = sq; rSol.copy(q); } // point du trajet le plus loin à moins de 1,5 m
      if ((q.x - xP) * (px - xP) < 0 && q.z > -1.0 && q.z < 0.3) { tauE = tau; break; } // ouverture (z −0,85 à 0,13)
      px = q.x;
    }
    if (tauE < 0) return;
    wSol = 0.6 * Math.min(1, (v - 0.15) / 0.2) * lisse((2.1 - tauE) / 0.5) * lisse((tauE - 0.3) / 0.5);
    if (sR < 1.0) rSol.set(p.x + u.x, 0, p.z + u.z); // au moins 1 m devant lui
    rSol.y = SOL;
  }
  /** Trajet de l'aide-foreur à l'instant t de l'étape : position au sol (p), cap, pas faits (d) ; out.b : porte. */
  function trajetAide(t, out) {
    const p = out.p, b = ctx.enceinteA(e.etape, t, out.b);
    out.kv = 0;
    if (!b.dedans && vidEnCours()) {
      let tv = Math.max(0, Math.min(vidage.DUREE, e.tv + (t - e.t) * e.kv));
      // du panneau au joint (clés raccrochées → dévissage) : en 1 s au lieu de 0,8 (un grand pas qui glissait)
      const v0 = vidage.V.dev0 - 1;
      if (tv > v0 && tv < vidage.V.dev0) tv = v0 + (tv - v0) * 0.8;
      vidage.trajet(tv, out, boutPlace(cVide(), _vb2)); // (départ de la porte : tourné, puis marché, option affine)
      out.d += b.d + dVid;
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
      const s4 = Math.min(4, sMat(t)), sm = Math.min(3, s4);
      placeM(sm, p); out.cap = capM(s4, false); out.d = d + pasM(s4, pasA) + DPAS_A * lisse((sm - 1) / 2);
      return out;
    }
    d += PAS_MAT;
    if (t < RC.arr) { // porte le tube plein contre la hanche droite jusque devant le coffre, face à son chemin
      const P = portage(t); auMat(P, porteur(P.c, p, P.th));
      out.cap = -DEMI + P.th; out.d = d + L_ALLER * P.k;
      return out;
    }
    d += L_ALLER;
    const pT = pasTable();
    if (t < RC.pose + 0.8) { // bascule le tube, l'enfile dans le Y, monte la lance sur la caisse (placeTable)
      // (pendant la bascule, sa place suit le temps et non la lance qui accélère vers le plancher : sinon il se déplaçait
      // de 20 cm en 0,1 s à la fin et le pied gauche sautait de 13 cm)
      const s = t < RC.bascule ? borne((t - RC.arr) / (RC.bascule - RC.arr)) : Math.min(4, sPlein(t));
      placeTable(s, 1, out); out.d = d + vidage.pasBascule(0, s, Z_PRES, 1) + decalPres(s);
      return out;
    }
    d += pT.b;
    if (t < RC.prise) { // lâche le tube plein, va devant le tube vide couché sur la caisse (le long du coffre)
      k = lisse((t - RC.pose - 0.9) / (RC.prise - RC.pose - 1.2)); // pas chassés, sans se presser
      vidage.placeBascule(4, Z_PRES, 1, _plT); vidage.placeBascule(-1, Z_PRES, 1, _plT2);
      const d4 = decalPres(4); _plT.p.add(plusPres(4, _dP)); // (il part de sa place près de la table)
      p.lerpVectors(_plT.p, _plT2.p, k); out.cap = -Math.PI; out.d = d + d4 + (pT.w - d4) * k;
      return out;
    }
    d += pT.w;
    if (t < RC.dep) { // prend le tube vide à la hanche, genoux pliés, se tourne vers la porte et part
      const s = sVide(t);
      placeTable(s, 1, out); out.d = d + vidage.pasBascule(-1, Math.min(s, S_V0), Z_PRES, 1);
      return out;
    }
    d += pT.v;
    if (t < RC.vide) { // rapporte le tube vide contre la hanche gauche jusqu'au mât, face à son chemin
      const P = portage(t); auMat(P, porteur(P.c, p, P.th));
      out.cap = -3 * DEMI + P.th; out.d = d + L_RETOUR * P.k;
      return out;
    }
    d += L_RETOUR;
    if (t < RC.axe) {
      const s4 = Math.min(4, sMat(t)), sm = Math.min(3, s4);
      // (montée sur le plancher secondaire et premier pivot : 6 cm plus au nord, hors des pas comptés ; sinon le tube
      // vide frôlait la cuisse droite qui monte, 9 à 11 cm ; valeur d'aspect)
      placeM(sm, p, true); p.z += 0.09 * Math.min(lisse((sm - 0.8) / 0.3), lisse((2.3 - sm) / 0.3)); out.cap = capM(s4, true); out.d = d + PAS_VMAT - pasM(s4, pasR) - DPAS_R * lisse((sm - 1) / 2);
      // (en retrait du bord du plancher secondaire, compté en pas : la suite part de PAS_VMAT + |D_VAXE|)
      if (sm < 1) { p.addScaledVector(D_VAXE, lisse(1 - sm)); out.d += D_VAXE.length() * lisse(1 - sm); }
      return out;
    }
    d += PAS_VMAT;
    // (pied avant resté sur le plancher secondaire : il finit un peu en retrait, puis revient au poste en glissant le tube)
    k = lisse((t - RC.axe) / (RC.enfile - RC.axe));
    p.copy(POSTE_T).addScaledVector(D_VAXE, 1 - k); out.cap = 0; out.d = d + D_VAXE.length() * (1 + k);
    return out;
  }
  const _pA = new THREE.Vector3(), _pF = new THREE.Vector3(), _pD = new THREE.Vector3();
  // (vague 6c) portée des mains au mât : épaule–poignet visé ≤ PORTEE (bras de 0,54 m : coude ≈ 150°) ; part de la
  // correction (0 → 1) du tirage au tube couché vers la porte, et du tube vide pivoté vers le mât jusqu'au signe du foreur
  // (pendant H, le bassin près du tube : rien)
  const PORTEE = 0.50, D_CUISSE = 0.165, V_R = 0.6, _rW = new THREE.Vector3(), _rV = new THREE.Vector3(), _rD = new THREE.Vector3(), _rApp = new THREE.Vector3(),
    _rC0 = new THREE.Vector3(), _rO = new THREE.Vector3(), _rX = new THREE.Vector3();
  let tRPrec = -1;
  /** Distance (m) de l'axe du tube aux deux cuisses (hanche → genou). */
  function cuisses(J, tube) {
    const el = tube.matrix.elements;
    _rO.set(el[12], el[13], el[14]); _rX.set(el[0], el[1], el[2]).normalize().multiplyScalar(-TUBE_L);
    let d = 9;
    for (let i = 0; i < 2; i++) d = Math.min(d, distSeg(_rO, _rX, J.hanche[i], J.genou[i]));
    return d;
  }
  const _sA = new THREE.Vector3(), _sB = new THREE.Vector3(), _sR = new THREE.Vector3();
  /** Distance entre le segment p + [0, 1]·u et le segment a → b. */
  function distSeg(p, u, a, b) {
    _sB.subVectors(b, a); _sR.subVectors(p, a);
    const A = u.dot(u), E = _sB.dot(_sB), F = _sB.dot(_sR), c = u.dot(_sR), bb = u.dot(_sB), den = A * E - bb * bb;
    let s1 = den > 1e-9 ? Math.min(1, Math.max(0, (bb * F - c * E) / den)) : 0, t1 = (bb * s1 + F) / E;
    if (t1 < 0) { t1 = 0; s1 = Math.min(1, Math.max(0, -c / A)); } else if (t1 > 1) { t1 = 1; s1 = Math.min(1, Math.max(0, (bb - c) / A)); }
    return _sA.copy(p).addScaledVector(u, s1).distanceTo(_sR.copy(a).addScaledVector(_sB, t1));
  }
  function porteeMat(t) {
    if (e.etape !== 4 || !_ta.b.dedans) return 0;
    if (t > RC.decr && t < RC.couche) return Math.min(lisse((t - RC.decr) / 0.3), 1 - lisse((t - RC.couche + 0.4) / 0.4));
    if (t > RC.vCouche && t < PO.s2) return Math.min(lisse((t - RC.vCouche) / 0.4), 1 - lisse((t - PO.s2 + 0.3) / 0.3));
    return 0;
  }
  function pres(tube, q, out) {
    const el = tube.matrix.elements;
    _pA.set(el[12], el[13], el[14]);
    _pF.set(el[0], el[1], el[2]).normalize();
    const s = Math.max(0.1, Math.min(TUBE_L - 0.1, -_pD.subVectors(q, _pA).dot(_pF)));
    return out.copy(_pA).addScaledVector(_pF, -s);
  }
  /** Genoux pliés (0 → 1) pendant H : au plus bas quand le bout quitte le plancher (tube plein) ou s'y pose (tube vide). */
  function baisseAide(t) {
    if (e.etape !== 4 || !_ta.b.dedans) return 0;
    if (!((t >= RC.sol && t < RC.bas) || (t >= RC.vide && t < RC.vSol))) return 0;
    // (pendant P, genoux un peu fléchis : BS_P)
    const sm = sMat(t), h = sm - 3;
    if (h < 0) return BS_P * lisse((sm - 1) / 0.2);
    // (tube vide posé au plancher : genoux plus pliés, K_BV, sinon la cuisse gauche passait à 14 cm de son axe ; valeur d'aspect)
    const kb = t >= RC.vide ? K_BV : 1;
    return h < H_BAS ? mix(BS_P, kb, lisse(h / H_BAS)) : kb * (1 - lisse((h - H_BAS) / (1 - H_BAS)));
  }
  const K_BV = 1.2;
  const PLIE = 0.25, PENCHE = 0.1, BS_P = 0.2; // (valeurs non validées)
  const K_TORS = 0.8, K_TORS_V = 0.6; // (tube vide : rien tant qu'il le baisse à sa gauche, que la main droite l'atteigne)
  /** Torsion du tronc vers les mains que personnage.js donnera (même calcul : milieu des mains pondéré, bassin, cap). */
  function tourneMains() {
    const { mains, poids } = poseAide;
    let x = 0, z = 0, w = 0;
    for (let i = 0; i < 2; i++) if (mains[i] && poids[i] > 0) { x += mains[i].x * poids[i]; z += mains[i].z * poids[i]; w += poids[i]; }
    if (w < 1e-3) return 0;
    const dx = x / w - pasAide.centre.x, dz = z / w - pasAide.centre.z;
    if (Math.hypot(dx, dz) <= 0.05) return 0;
    const a = Math.atan2(dx, dz) - (_ta.cap + (pasAide.lacet || 0));
    return Math.max(-0.75, Math.min(0.75, Math.atan2(Math.sin(a), Math.cos(a)))) * 0.6 * Math.min(1, w);
  }
  // portage à la hanche : prises dans portage-hanche.js (PORT) ; corps : tronc penché au plus, torsion de plus vers le
  // tube, contrepoids du côté opposé, genoux un peu fléchis, tronc vers le tube dans la porte (comme la STM-1500 ; 7e
  // vague : dos droit, genoux de la marche normale ; valeurs non validées)
  const PORT_DOS = [0.05, 0, 0.02, 0.02, 0.03];
  const PORT_PLIE = 0.02; // genoux fléchis en portant (m, remplace PORT_DOS[3] de la prise au mât jusqu'à la table)
  // + 0,06 : la marche de la DR est sans charge, les épaules avancent moins
  const PORT_TOR = TORSION + 0.06; // plafond de la torsion du tronc vers les mains (rad ; personnage.js, tourneMax)
  const _hW = [new THREE.Vector3(), new THREE.Vector3()], _hP = [new THREE.Vector3(), new THREE.Vector3()], _hG = new THREE.Vector3();
  const _aT = new THREE.Vector3(), _hV = [new THREE.Vector3(), new THREE.Vector3()], _tW = [new THREE.Vector3(), new THREE.Vector3()], _tP = [new THREE.Vector3(), new THREE.Vector3()];

  const AVANCE_T = 0.08; // m, bassin avancé vers le tube au bout des tiges (valeur non validée)
  // Au mât, prise à la hanche (fin de H) et début du portage : le bassin se porte vers le tube (D_PH, 4,6 cm), pieds
  // posés, à la place qu'il aura en marchant (porteur) ; sinon le bras qui passe devant le ventre restait tendu et
  // manquait le tube. Au retour, à rebours. (part de D_PH, 0 → 1 ; plus tôt, le tube passait à moins de 15 cm des cuisses)
  function versHancheMat(t) {
    if (e.etape !== 4 || !_ta.b.dedans) return 0;
    const kH = () => lisse((sMat(t) - 3 - H_BAS) / (1 - H_BAS));
    if (t >= RC.couche && t < RC.bas) return kH();
    if (t >= RC.bas && t < RC.arr) return 1 - lisse(portage(t).k / 0.15);
    if (t >= RC.dep && t < RC.vide) return lisse((portage(t).k - 0.85) / 0.15);
    if (t >= RC.vide && t < RC.vCouche) return kH();
    return 0;
  }
  // (bords du dessus vers le tube et vers le front : z 0,52 et x 0,97 relevés au rayon ; solA les adoucit dès z 0,5 et
  // x 0,9, et le pied posé au bord faisait descendre le bassin de 10 à 20 cm)
  const solBout = (x, z) => Math.max(solA(x, z), solA(Math.min(x, 0.9), Math.min(z, POSTE_T.z + 0.08)));
  // Attente dehors pendant l'ajout de tige (R2 → D_AJOUT), porte fermée et verrouillée : debout, mains le long du corps, il
  // suit des yeux ce qui bouge (la tête qui recule, la tige neuve, l'arrière de la tête où elle se visse) et change
  // parfois de pied d'appui, pieds en place (valeurs non validées)
  const attend = (t) => (e.etape === 4 && !_ta.b.dedans && t > R2 - 0.6 && t < D_AJOUT ? Math.min(lisse((t - R2 + 0.6) / 0.8), 1 - lisse((t - D_AJOUT + 1.4) / 1.1)) : 0);
  const APPUIS = [[R2 + 2.2, 0.03], [R2 + 9, -0.03], [R2 + 16.5, 0.025]]; // (instant, bassin de côté ; + : vers sa gauche, m)
  function piedAppui(t) {
    let x = 0;
    for (const [t0, c] of APPUIS) x = mix(x, c, lisse((t - t0) / 1.6));
    return x * attend(t);
  }
  /** Point qu'il regarde en attendant. */
  function regardAttente(t, out) {
    axe(X_GUET - e.p, out); // arrière de la tête de forage
    if (e.neuve) out.lerp(axe(e.neuve.x + 0.5 * ROD_L, _aR), Math.min(lisse((t - R2 - 5) / 0.8), 1 - lisse((t - R2 - 10.8) / 1)));
    out.y -= 0.55 * Math.max(0, out.y - 1.75); // (la tête se lève à demi, les yeux font le reste : pas de cou renversé)
    return out;
  }
  const X_GUET = -0.57; // (le long de l'axe, tête avancée ; relevé)
  /** Pose de l'aide-foreur (après poserRecup). */
  function poserAide(temps) {
    const t = e.t, tm = vidEnCours() ? t - 0.12 : Math.max(0, t - 0.12); // (vidage : à cheval sur deux étapes)
    const vid = vidEnCours();
    if (vid && !vidPrec && dPrec !== null && e.tv < 0.5) { // départ du vidage : il continue les pas de l'étape 5
      dVid = 0; dVid = dPrec - trajetAide(t, _tb).d;
      hVid = hPrec + Math.max(0, Math.min(0.1, temps - tpPrec)) - (1e4 + e.tv);
      premierPas(pasAide, PIED_VID);
    }
    // départ du retour (RC.dep) : pied qui part fixé, comme au départ du vidage ; la marche au mât ne dépend plus des
    // pas faits à la table (valeur d'aspect)
    if (e.etape === 4 && tDepPrec !== null && tDepPrec < RC.dep && t >= RC.dep && t - tDepPrec < 0.2) premierPas(pasAide, PIED_DEP);
    // paliers au mât (tube arrêté, il change de niveau) : il part arrêté ; pied qui part fixé (celui du côté où il va)
    if (e.etape === 4 && tDepPrec !== null && t - tDepPrec < 0.2) for (const [tp, i] of PIEDS_PALIER) if (tDepPrec < tp && t >= tp) premierPas(pasAide, i);
    tDepPrec = e.etape === 4 ? t : null;
    // fin du vidage : il repart de la lance posée au plancher vers le milieu du tube (FB_DR.r2 + 0,2 s) : pied qui part
    // fixé (sinon le pied droit, à peine posé, repartait d'un coup : pic de 10 cm ; valeur d'aspect)
    const tR2 = vidage.V.retour0 + (vidage.V.pose2 - vidage.V.retour0) * FB_DR.r2 + 0.1;
    if (vid && tvPrec !== null && tvPrec < tR2 && e.tv >= tR2 && e.tv - tvPrec < 0.2) premierPas(pasAide, PIED_R2);
    tvPrec = vid ? e.tv : null;
    trajetAide(t + 0.12, _tb);
    const dPlus = _tb.d;
    _aDir.copy(_tb.p);
    trajetAide(tm, _tb);
    const v = (dPlus - _tb.d) / (t + 0.12 - tm);
    _aDir.sub(_tb.p).setY(0);
    trajetAide(t, _ta);
    const dep = _aDir.length(), kd = Math.min(1, dep / 0.06);
    const vPas = Math.min(v, dep / (t + 0.12 - tm) + 0.3);
    const rho = dPlus - _tb.d > 1e-4 ? Math.min(1, dep / (dPlus - _tb.d)) : 0;
    _aDir.multiplyScalar(dep > 1e-9 ? kd / dep : 0).addScaledVector(_af.set(Math.sin(_ta.cap), 0, Math.cos(_ta.cap)), 1 - kd);
    pasAide.t = t; // (pied posé qui garde sa place et son orientation d'une image à l'autre : allure)
    // vidage : horloge du vidage, continue quand la course change d'étape (e.t remis à 0 : les pieds sautaient)
    if (!_ta.b.dedans && vidEnCours()) pasAide.t = 1e4 + e.tv + hVid;
    // au bout des tiges (décrochage, tirage ; tube vide remis dans l'axe) : ses pas restent sur le plancher secondaire ;
    // le pied prévu au bord du dessus ne compte pas sa pente adoucie (sinon le bassin descendait de 30 cm pour un pas
    // de 10 cm, comme pour descendre une marche, et les mains passaient au-dessus des épaules)
    // (tout le temps passé au mât : la remise dans l'axe passe aussi au bord du dessus ; plus bas, solBout = solA)
    const auBout = e.etape === 4 && _ta.b.dedans && t > PO.tube && (t < RC.bas || (t > RC.vide && t < PO.s2));
    allure(_ta.p, _ta.cap, _ta.d, vPas, auBout ? solBout : solA, pasAide, _aDir.lengthSq() > 1e-6 ? _aDir.normalize() : null, rho);
    vidPrec = vid; dPrec = _ta.d; hPrec = pasAide.t; tpPrec = temps;
    if (attend(t) > 0) pasAide.centre.addScaledVector(_ag.set(Math.cos(_ta.cap), 0, -Math.sin(_ta.cap)), piedAppui(t));
    regardSol(t, _ta.p, _aDir, dep / (t + 0.12 - tm), _af.set(Math.sin(_ta.cap), 0, Math.cos(_ta.cap)));
    // tirage et tube vide guidé dans les tiges : le bassin s'avance vers le tube au-dessus de l'avant des pieds (pieds
    // posés, ils ne bougent pas), coudes fléchis au lieu de bras tendus, comme à la STM-1500 (AVANCE_T)
    if (e.etape === 4 && _ta.b.dedans && ((t > RC.decr && t < RC.main) || (t > RC.axe && t < PO.s2))) {
      const kv = t < RC.main ? Math.min(lisse((t - RC.decr) / 0.7), lisse((RC.main - t) / 0.5)) : Math.min(lisse((t - RC.axe) / 0.25), lisse((PO.s2 - t) / 0.5));
      pasAide.centre.addScaledVector(_af, AVANCE_T * kv);
    }
    const wH = versHancheMat(t);
    if (wH > 0) pasAide.centre.addScaledVector(D_PH, -wH);
    // sortie au mât (S, tube plein) : le bas du tube passe devant lui ; mât avancé, il part 0,19 m plus près : le bassin
    // recule de 6 cm, pieds posés, le temps qu'il passe (sinon 13 cm de la cuisse droite ; valeur non validée)
    if (e.etape === 4 && _ta.b.dedans && t > RC.main && t < RC.sol) {
      const sm = sMat(t), w = lisse((sm - 0.3) / 0.12) * (1 - lisse((sm - 0.66) / 0.12));
      if (w > 0) { _ah2.subVectors(pasAide.centre, sortieBas).setY(0).normalize(); pasAide.centre.addScaledVector(_ah2, 0.06 * w); }
    }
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
    // (vague 6c) au mât, sous charge : main trop loin de l'épaule (bras tendu à 178°) : le bassin se porte vers elle,
    // pieds posés, jusqu'à PORTEE (au plus 0,1 m) ; les mains travaillent près du tronc (valeurs non validées)
    const wR = porteeMat(t);
    if (wR > 0) {
      const J = aide.articulations, tube = t < RC.bas ? tubePlein : tubeVide;
      _rC0.copy(pasAide.centre);
      const tp0 = poseAide.tournePlus, tm0 = tourneMains(), dc0 = cuisses(J, tube);
      // (le tronc tourne de lui-même vers les mains, vues du bassin : torsion gardée telle qu'avant le déplacement)
      const appliquer = (v) => { pasAide.centre.copy(_rC0).add(v); poseAide.tournePlus = tp0 - (tourneMains() - tm0); aide.poser(poseAide); };
      _rD.set(0, 0, 0);
      for (let it = 0; it < 3; it++) {
        let ex = 0;
        for (let i = 0; i < 2; i++) {
          if (!poseAide.mains[i] || !poseAide.prises[i] || poseAide.poids[i] < 0.5) continue;
          _rW.subVectors(poseAide.mains[i], J.epaule[i]);
          const d = _rW.length(), dh = Math.hypot(_rW.x, _rW.z), x = (d - PORTEE) * poseAide.poids[i];
          if (x > ex && dh > 0.05) { ex = x; _rV.set(_rW.x, 0, _rW.z).multiplyScalar(Math.min(3, d / dh) / dh); }
        }
        const pas = Math.min(0.1 - _rD.length(), ex * wR);
        if (pas <= 0.001) break;
        _rD.addScaledVector(_rV, pas);
        appliquer(_rD);
      }
      // cuisses à D_CUISSE au moins de l'axe du tube (ou pas plus près que sans le déplacement)
      const dcMin = Math.min(dc0, D_CUISSE);
      if (_rD.lengthSq() > 1e-6 && cuisses(J, tube) < dcMin) { // (part gardée du déplacement : par dichotomie)
        let lo = 0, hi = 1;
        _rV.copy(_rD);
        for (let it = 0; it < 4; it++) { const k = (lo + hi) / 2; appliquer(_rD.copy(_rV).multiplyScalar(k)); if (cuisses(J, tube) < dcMin) hi = k; else lo = k; }
        appliquer(_rD.copy(_rV).multiplyScalar(lo));
      }
      // au plus V_R m/s d'une image à l'autre (sinon le bassin sautait quand un pied quitte la marche)
      const dt = t - tRPrec;
      if (dt > 0 && dt < 0.2) { _rW.subVectors(_rD, _rApp); const n = _rW.length(); if (n > V_R * dt) { _rApp.addScaledVector(_rW, (V_R * dt) / n); appliquer(_rApp); } else _rApp.copy(_rD); }
      else _rApp.copy(_rD);
      tRPrec = t;
    } else { _rApp.set(0, 0, 0); tRPrec = t; }
    // vidage : bras tendu qui n'atteint pas sa prise (clé prise ou raccrochée au panneau, de 3 à 4,5 cm) : il se penche un
    // peu vers elle, dos droit (penché ≈ écart / 0,3 m, au plus 0,15 rad ; valeurs non validées)
    if (vidMains && vidEnCours() && !_ta.b.dedans && e.tv < vidage.V.retour0) {
      const J = aide.articulations;
      let ec = 0;
      for (let i = 0; i < 2; i++) if (poseAide.mains[i] && poseAide.poids[i] > 0.5) ec = Math.max(ec, J.poignet[i].distanceTo(J.vise[i]));
      if (ec > 0.002) { poseAide.penchePlus += Math.min(0.15, ec / 0.3); aide.poser(poseAide); }
    }
    // portage à la hanche : le tube suit le bassin, qui descend un peu à chaque pas ; mains et regard recalculés
    const tP = e.etape !== 4 ? null : t >= RC.bas && t < RC.arr ? tubePlein : t >= RC.dep && t < RC.vide ? tubeVide : null;
    if (tP) {
      const a = tP === tubePlein ? RC.bas : RC.dep, b = tP === tubePlein ? RC.arr : RC.vide;
      tP.matrix.elements[13] -= 0.9 * (aide.articulations.descente - poseAide.plie) * Math.min(lisse((t - a) / 0.7), lisse((b - t) / 0.7));
      tP.matrixWorldNeedsUpdate = true;
      cibles(t, bs);
      aide.poser(poseAide);
    }
  }

  // part du portage sous le bras (w : 0 → 1 ; il commence pendant H au mât et finit dans la bascule à la table) et biais du
  // bassin vers le tube (rad ; + : vers la gauche), comme la STM-1500
  const _kN = { w: 0, biais: 0 };
  function portNaturel(t) {
    let w = 0, cote = -1;
    const h = () => { const s = sMat(t); return s <= 3 ? 0 : lisse((s - 3 - H_BAS) / (1 - H_BAS)); };
    if (e.etape === 4 && _ta.b.dedans) {
      if (t >= RC.couche && t < RC.bas) w = h();
      else if (t >= RC.bas && t < RC.arr) w = 1;
      else if (t >= RC.arr && t < RC.bascule) w = 1 - lisse((t - RC.arr) / 1.3);
      else if (t >= RC.prise && t < RC.dep) { w = lisse((sVide(t) + 0.95) / 0.35); cote = 1; }
      else if (t >= RC.dep && t < RC.vide) { w = 1; cote = 1; }
      else if (t >= RC.vide && t < RC.vCouche) { w = h(); cote = 1; }
    } else if (!_ta.b.dedans && vidEnCours() && e.tv >= vidage.V.retour0) w = vidage.kHanche(vidage.sFin(Math.min(e.tv, vidage.V.pose2)));
    _kN.w = w; _kN.biais = cote * BIAIS * w;
    return _kN;
  }

  function cibles(t, bs) {
    const bout = e.tige;
    const f = _af, haut = _ah.set(0, 1, 0);
    const poitrine = _ap.copy(epA[0]).add(epA[1]).multiplyScalar(0.5).addScaledVector(haut, -0.1);
    const prise = (pt, recul = 0.075) => pt.addScaledVector(_ad.subVectors(poitrine, pt).normalize(), recul);
    const { mains, poids, prises, serre } = poseAide;
    mains[0] = mains[1] = null; poids[0] = poids[1] = 1; prises[0] = prises[1] = null; serre[0] = serre[1] = 1;
    prisesA[0].part = prisesA[1].part = 0; // (> 0 : prise du portage, portage-hanche.js)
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
    // Au mât (sortieMat) : les deux mains sur le tube de part et d'autre du point le plus près du ventre, la droite du côté
    // du bas du tube, poignets vers la poitrine (sous les épaules) ; pendant H, elles vont aux prises du portage à la
    // hanche (comme mainsHanche ; iH : côté du tube, 1 droite, 0 gauche).
    const surBas = (tube, d, out) => { const el = tube.matrix.elements; axeTube(tube, out); return out.multiplyScalar(-d).add(_aL.set(el[12], el[13], el[14])); };
    const mainsMat = (tube, s, iH) => {
      const el = tube.matrix.elements;
      axeTube(tube, _ah2);
      // le bas de la poitrine (coudes pliés), un peu devant lui : les mains restent dans l'axe de son bassin (pas de torsion)
      // (paliers : il change de niveau, tube arrêté ; ses mains glissent un peu plus bas sur le tube, poignets sous les
      // épaules quand il est sur la marche du haut ; valeur d'aspect)
      const wPal = Math.max(fondu(s, S_A0, S_A1, 0.1), fondu(s, S_B0, S_B1 + 0.12, 0.1, 0.2));
      _aq.copy(poitrine).addScaledVector(haut, -0.18 - 0.12 * wPal).addScaledVector(f, 0.15 * lisse((s - 0.6) / 0.4));
      // (pendant S, le bas du tube passe devant lui : il le guide près du bout, puis ses mains glissent vers le milieu)
      const kS = lisse((s - 0.55) / 0.35);
      const dC = mix(0.2, Math.max(0.25, Math.min(TUBE_L - 0.35, -_ad.subVectors(_aq, _aL.set(el[12], el[13], el[14])).dot(_ah2))), kS);
      // mains à 0,5 m au plus sous les épaules (le long du tube qui monte) : bras pliés (valeur non validée)
      const pente = -_ah2.y, dMin = pente > 0.05 ? (Math.min(epA[0].y, epA[1].y) - 0.5 - el[13]) / pente : 0;
      for (let i = 0; i < 2; i++) mains[i] = serrer(i, surBas(tube, Math.min(TUBE_L - 0.1, Math.max(dMin + (i ? 0 : 0.16), dC + (i ? mix(-0.02, -0.08, kS) : mix(0.16, 0.24, kS)))), mainsA[i]), _ah2);
      const kH = s <= 3 ? 0 : lisse((s - 3 - H_BAS) / (1 - H_BAS));
      if (kH <= 0) return;
      const gH = _hG.set(f.z, 0, -f.x).multiplyScalar(iH ? -1 : 1); // vers le tube
      for (let i = 0; i < 2; i++) {
        const w0 = _hW[i].copy(mains[i]), p0 = _hP[i].copy(prisesA[i].point);
        pres(tube, _aq.copy(_ta.p).addScaledVector(f, (i === iH ? PORT.cote : PORT.devant).av), prisesA[i].point);
        mainPortage(i === iH, prisesA[i], gH, f, mains[i], 0.075, kH);
        autourDuTube(w0, p0, mains[i], prisesA[i].point, _ah2, gH, kH);
        prisesA[i].point.lerp(p0, 1 - kH);
      }
    };
    // son chemin : plus loin, un peu plus bas que l'horizontale (3,5 m devant, 0,5 m sous la poitrine ; valeur non validée)
    const devant = (out) => out.set(_ta.p.x + 3.5 * f.x, poitrine.y - 0.5, _ta.p.z + 3.5 * f.z);
    const regard = regardA;
    // regard au mât : le bas du tube qui descend, puis le haut du tube qui pivote ; pendant H, la porte (aller, comme le
    // portage) ou le plancher où il pose le bout (retour)
    const regardMat = (tube, s, aller) => {
      regard.copy(sortieBas).lerp(surBas(tube, TUBE_L - 0.5, _aR), lisse((s - 0.9) / 0.4));
      if (aller) regard.lerp(PORTE_M, lisse((s - 3) / 0.7)); else regard.lerp(F_SOL, lisse((s - 2.7) / 0.5));
      // tube arrêté, il change de niveau : il regarde où il pose les pieds (marche, plancher secondaire ou plancher)
      const wP = Math.max(fondu(s, S_A0, S_A1, 0.05), fondu(s, S_B0, S_B1, 0.05));
      if (wP > 0) {
        const A = s < S_A1 + 0.1;
        _aR.copy(A ? (aller ? ST_B1 : ST_A) : aller ? ST_C : ST_B2).setY(A ? (aller ? 0.46 : 0.69) : aller ? SOL : 0.46);
        regard.lerp(_aR, wP);
      }
      return regard;
    };
    // Portage contre la hanche (iH : côté du tube, 1 droite pour le tube plein, 0 gauche pour le tube vide), comme la
    // STM-1500 : la main de ce côté tient le tube à côté de la hanche, près du centre de gravité ; l'autre passe devant
    // le ventre et le tient 0,4 m plus loin devant, paume dessus (portage-hanche.js). Les
    // gestes voisins (sortie au mât : mainsMat ; table) partent de ces prises ou y arrivent (comme la STM-1500).
    const mainsHanche = (tube, iH) => {
      const gH = _hG.set(f.z, 0, -f.x).multiplyScalar(iH ? -1 : 1); // vers le tube
      axeTube(tube, _ah2);
      for (let i = 0; i < 2; i++) {
        pres(tube, _aq.copy(_ta.p).addScaledVector(f, (i === iH ? PORT.cote : PORT.devant).av), prisesA[i].point);
        prisesA[i].axe.copy(_ah2); prises[i] = prisesA[i];
        mains[i] = mainPortage(i === iH, prisesA[i], gH, f, mainsA[i]);
      }
    };
    // Regard pendant le portage : la porte de la clôture tant qu'il en est près et qu'il va vers elle, sinon son chemin
    // (2,4 m devant, au sol) ; en arrivant (1,6 s), la bracket (aller) ou le plancher où il posera le bout du tube vide.
    const regardPortage = (t, a, b) => {
      const P = portage(t), ch = P.aller ? ALLER : RETOUR, L = P.aller ? L_ALLER : L_RETOUR;
      porteur(ch.getPointAt(Math.min(1, P.k + 2.4 / L), _aR), regard, P.th).setY(SOL + 0.3);
      const dP = (PORTE_M.x - _ta.p.x) * f.x + (PORTE_M.z - _ta.p.z) * f.z; // distance à la porte, devant lui
      regard.lerp(PORTE_M, Math.min(lisse((dP + 0.2) / 0.4), 1 - lisse((dP - 2.6) / 0.6)));
      if (P.aller) _aR.set(-4.775, 2.04, -2.2); else _aR.copy(F_SOL); // (le creux du Y de la bracket)
      regard.lerp(_aR, lisse((t - b + 1.6) / 1.0));
    };
    const b = _ta.b;
    if (!b.dedans && vidMains && vidEnCours()) {
      for (let i = 0; i < 2; i++) {
        const m = vidMains.mains[i];
        if (m.poids <= 0.001) continue;
        if (m.poignet) { mains[i] = mainsA[i].copy(m.poignet); prisesA[i].point.copy(m.p); prisesA[i].axe.copy(m.axe); prises[i] = prisesA[i]; if (m.part > 0) { (prisesA[i].doigts || (prisesA[i].doigts = new THREE.Vector3())).copy(m.doigts); prisesA[i].biais = m.biais; prisesA[i].part = m.part; } } // poignet donné par le vidage (comme la STM)
        else mains[i] = serrer(i, mainsA[i].copy(m.p), m.axe, m.recul);
        poids[i] = m.poids; serre[i] = m.serre;
      }
      // main gauche en chemin d'une prise à l'autre (tête posée → bout du tube ; tube remonté → bloc) : ouverte (elle
      // garde sa prise suivante pour s'orienter : sans prise, la main se remettait d'un coup dans l'axe de l'avant-bras)
      const V = vidage.V, ch = Math.max(fondu(e.tv, V.pose + 0.1, V.desc0 - 0.55, 0.15), fondu(e.tv, V.monte, V.bloc0 + 0.55, 0.15));
      if (ch > 0 && mains[0]) serre[0] *= 1 - 0.7 * ch;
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
      const wA = e.etape === 4 ? lisse((t - R2 + 0.6) / 0.8) : 0;
      if (wA > 0) regard.lerp(regardAttente(t, _aq), wA); // (sinon il fixait le voyant de la porte, tête basse)
    } else if (t < RC.decr) { // décroche l'overshot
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
        // (prise par en dessous, poignet vers le bas de la poitrine : il reste sous l'épaule ; lâché, la main ouverte ne
        // tient plus rien et le bras se détend un peu, comme à la STM-1500)
        prisesA[1].point.copy(_aR); prisesA[1].axe.copy(_aOv); prises[1] = prisesA[1];
        mains[1] = mainsA[1].copy(_aR).addScaledVector(_ad.copy(poitrine).addScaledVector(haut, -0.3).sub(_aR).normalize(), 0.075 + 0.095 * kl);
        serre[1] = 1 - kl; poids[1] = 1 - 0.08 * Math.min(1, 3 * kl);
        if (kr < 0.5) regard.set(el[12], el[13], el[14]); else axe(bout - 0.6, regard);
      }
    } else if (t < RC.main) { // tire le tube à la main, une main après l'autre
      const tau = borne((t - RC.decr) / (RC.main - RC.decr)) * N_TIR;
      const j = Math.min(N_TIR - 1, Math.floor(tau)), ph = lisse(tau - j);
      const coup = (X_SORTI + TUBE_L + DEGAGE - (bout - X_TIRE)) / N_TIR;
      for (let i = 0; i < 2; i++) {
        let x = bout - TIR[i] + DEGAGE, recul = 0.075;
        if (j % 2 === i) x -= ph * coup;
        else if (j === 0) recul = 0.17 - 0.095 * lisse((tau - 0.1) / 0.85);
        else { x -= coup * (1 - ph); recul += 0.025 * Math.sin(Math.PI * ph); } // la main ouverte glisse sur le tube
        // poignet sous le tube (prise par en dessous, coude bas) : il reste sous l'épaule
        mains[i] = sousTube(i, axe(x, mainsA[i]), recul);
        serre[i] = 1 - borne((recul - 0.075) / 0.06);
        poids[i] = 1 - 0.08 * lisse((recul - 0.08) / 0.03); // (main ouverte, qui ne tire pas : bras un peu détendu)
      }
      axe(bout - 0.65, regard);
    } else if (t < RC.bas) { // au mât : mains sur le tube devant la poitrine, puis à la hanche
      const sm = sMat(t);
      mainsMat(tubePlein, sm, 1);
      if (sm < 0.25) {
        const a = lisse(sm / 0.25), coup = (X_SORTI + TUBE_L + DEGAGE - (bout - X_TIRE)) / N_TIR;
        for (let i = 0; i < 2; i++) {
          axe(bout - TIR[i] + DEGAGE - (i ? coup : 0), _ac);
          _ac.addScaledVector(_ad.copy(poitrine).addScaledVector(haut, -0.3).sub(_ac).normalize(), 0.075); // (sousTube)
          mains[i].lerpVectors(_ac, mains[i], a);
        }
      }
      regardMat(tubePlein, sm, true);
    } else if (t < RC.arr) { // tube plein contre la hanche droite : les deux mains du même côté (mainsHanche)
      mainsHanche(tubePlein, 1);
      regardPortage(t, RC.bas, RC.arr);
    } else if (t < RC.dep) { // à la table : pose par bascule (vidage-carotte.js, poseBascule), puis le tube vide
      // prises du portage à la hanche (mainsHanche sans fondu : point tenu _tP, poignet _tW) : les mains en partent
      // (tube plein, à l'arrivée) ou y arrivent (tube vide, au départ), en glissant le long du tube (comme la STM-1500)
      const hanche = (tube, iH) => { mainsHanche(tube, iH); for (let i = 0; i < 2; i++) { _tW[i].copy(mains[i]); _tP[i].copy(prisesA[i].point); } };
      const dLe = (h, tube) => { const el = tube.matrix.elements; return TUBE_L + _ad.subVectors(h, _aL.set(el[12], el[13], el[14])).dot(axeTube(tube, _ah2)); };
      // poignet au-dessus du point tenu, un peu vers lui (paume sur le dessus du tube : les avant-bras restent hors du tube)
      const dessus = (pt, recul, out) => out.copy(pt).addScaledVector(_ad.subVectors(poitrine, pt).setY(0).normalize().multiplyScalar(0.55).add(haut).normalize(), recul);
      // main i à d du bout de la lance, mélangée en k (1 : exactement) avec sa prise à la hanche
      const versHanche = (tube, i, d, k, recul, out, parDessus) => {
        const p = surLance(tube, mix(d, dLe(_tP[i], tube), k), _ac);
        prisesA[i].point.copy(p); prisesA[i].axe.copy(axeTube(tube, _ah2)); prises[i] = prisesA[i];
        if (parDessus) dessus(p, recul, out); else out.copy(prise(p, recul));
        if (k <= 0) { prisesA[i].part = 0; return out; }
        prisesA[i].part = k; // (la prise du portage, posée par hanche)
        _aT.copy(out); return autourDuTube(_aT, p, out.subVectors(_tW[i], _tP[i]).add(p), p, _ah2, _hG, k);
      };
      if (t < RC.pose + 0.3) { // tube plein
        const sp = Math.min(4, sPlein(t)), milieu = t < RC.dansY + 0.8; // tenu par le milieu, puis par la lance
        if (t < RC.arr + 1.3) hanche(tubePlein, 1);
        vidage.poseBascule(milieu ? Math.min(sp, 2) : Math.max(sp, vidage.S_LEVE), _cB, _qB, _hB);
        // il lâche : les mains s'ouvrent (0,3 s), puis partent ; il reprend le tube près de la lance
        const tl = milieu ? RC.dansY : RC.pose;
        const ouvre = lisse((t - tl) / 0.3);
        const w = milieu ? 1 - lisse((t - tl - 0.25) / 0.65) : lisse((t - RC.baisse + 0.8) / 0.8);
        for (let i = 0; i < 2; i++) {
          const recul = 0.075 + 0.05 * (ouvre + (milieu ? 0 : 1 - lisse((t - RC.baisse + 0.8) / 0.5)));
          if (t < RC.arr + 1.3) mains[i] = versHanche(tubePlein, i, dLe(_hB[i], tubePlein), 1 - lisse((t - RC.arr) / 1.3), recul, mainsA[i]);
          else mains[i] = serrer(i, mainsA[i].copy(_hB[i]), axeTube(tubePlein, _ah2), recul);
          poids[i] = w; serre[i] = 1 - Math.max(ouvre, milieu ? 0 : 1 - lisse((t - RC.baisse + 0.5) / 0.5));
          // (lance lâchée : la main qui s'ouvre et s'écarte ne tient plus, sinon « fermée dans le vide »)
          if (!milieu) poids[i] = Math.min(poids[i], 1 - 0.06 * lisse((t - RC.pose - 0.03) / 0.1));
        }
        // tube posé sur le plancher et dans le Y : il ne le lâche pas, ses mains glissent du milieu vers la lance pendant
        // qu'il y va (main gardée sur un tube plein appuyé sur deux points)
        if (t >= RC.dansY && t < RC.baisse) {
          const kL = lisse((t - RC.dansY - 0.3) / (RC.baisse - RC.dansY - 0.6)), gl = Math.min(lisse((t - RC.dansY) / 0.3), 1 - lisse((t - RC.baisse + 0.4) / 0.4));
          for (let i = 0; i < 2; i++) {
            vidage.poseBascule(2, _cB, _qB, _hB); const dMil = dLe(_hB[i], tubePlein);
            vidage.poseBascule(vidage.S_LEVE, _cB, _qB, _hB); const dLan = dLe(_hB[i], tubePlein);
            mains[i] = serrer(i, surLance(tubePlein, mix(dMil, dLan, kL), mainsA[i]), axeTube(tubePlein, _ah2), 0.075 + 0.015 * gl);
            poids[i] = 1; serre[i] = 1 - 0.5 * gl;
          }
        }
        if (sp < 2.05) regard.set(-4.775, 2.04, -2.2); // le creux du Y
        else if (sp < 3.2) regard.copy(_hB[0]).addScaledVector(axeTube(tubePlein, _aR), -0.25); // la lance
        else regard.set(-6.3, 1.16, -1.98); // sa place sur la caisse
      } else if (t < RC.prise) { // lâche la lance, mains ouvertes : elles remontent et reviennent par-dessus le tube vide,
        // l'attendent devant lui pendant qu'il se décale, puis descendent sur le tube vide, paumes sur le dessus
        vidage.poseBascule(4, _cB, _qB, _hB);
        vidage.poseBascule(-1, _cB, _qB, _hV);
        const k1 = lisse((t - RC.pose - 0.3) / 0.9), k2 = lisse((t - RC.prise + 0.9) / 0.9), kk = 0.5 * (k1 + k2);
        for (let i = 0; i < 2; i++) {
          const pret = _ac.copy(epA[i]).addScaledVector(f, 0.16).addScaledVector(haut, -0.22); // prête, devant lui
          const w0 = prise(_aR.copy(_hB[i]), 0.125);
          _aT.subVectors(_hB[i], w0); // main portée telle quelle : point tenu à côté du poignet (doigts qui ne sautent pas)
          _aq.copy(w0).lerp(pret, lisse((t - RC.pose - 0.45) / 0.75)); _aq.y += 0.2 * Math.sin(Math.PI * k1); // remontent d'abord, puis reviennent par-dessus le tube vide
          mains[i] = mainsA[i].copy(_aq).lerp(dessus(_hV[i], 0.075 + 0.06 * (1 - k2), _aR), k2);
          _aT.lerp(_aR.subVectors(_hV[i], dessus(_hV[i], 0.075, _aR)), kk);
          prisesA[i].point.copy(mains[i]).add(_aT);
          prisesA[i].axe.copy(axeTube(tubePlein, _aR)).lerp(axeTube(tubeVide, _ah2), kk).normalize(); prises[i] = prisesA[i];
          // (presque entièrement posée : la main ouverte ne compte pas comme une prise dans le vide)
          poids[i] = 1 - 0.06 * Math.min(lisse((t - RC.pose - 0.03) / 0.1), 1 - lisse((t - RC.prise + 0.25) / 0.25));
          serre[i] = 0;
        }
        if (t < RC.pose + 1.0) regard.set(-6.3, 1.16, -1.98); else pres(tubeVide, poitrine, regard);
      } else { // tube vide : soulevé, genoux pliés ; en se tournant vers la porte, ses mains passent aux prises du portage
        // (main gauche à la hanche) ; il part, le tube à sa gauche
        const sv = sVide(t);
        vidage.poseBascule(sv, _cB, _qB, _hB);
        hanche(tubeVide, 0);
        const k = lisse((sv + 0.95) / 0.35);
        for (let i = 0; i < 2; i++) {
          mains[i] = versHanche(tubeVide, i, dLe(_hB[i], tubeVide), k, 0.075, mainsA[i], true);
          serre[i] = lisse((t - RC.prise) / 0.3);
        }
        pres(tubeVide, poitrine, regard).lerp(devant(_aR), lisse((sv + 0.8) / 0.4));
      }
    } else if (t < RC.vide) { // tube vide contre la hanche gauche : miroir de l'aller
      mainsHanche(tubeVide, 0);
      regardPortage(t, RC.dep, RC.vide);
    } else if (t < RC.axe) { // au mât, à rebours
      const sm = sMat(t);
      mainsMat(tubeVide, sm, 0);
      if (sm < 0.3) { // les prises glissent vers celles du tube dans l'axe (point de prise et main ensemble)
        const a = 1 - lisse(sm / 0.3);
        for (let i = 0; i < 2; i++) {
          _aG2.copy(prisesA[i].point).lerp(surLance(tubeVide, TUBE_L - (i ? 0.25 : 0.08), _ac), a); // (dans l'axe : bout − 0,18 / 0,35)
          mains[i] = serrer(i, mainsA[i].copy(_aG2), axeTube(tubeVide, _ah2));
        }
      }
      regardMat(tubeVide, sm, false);
    } else if (t < RC.enfile + 0.2) { // le tube vide glisse dans les tiges : les mains le guident, puis le lâchent
      // la gauche, près du bout des tiges, le guide jusqu'à ce qu'il soit engagé ; la droite, plus haut sur le tube, le
      // lâche dès qu'il est dans l'axe et redescend, ouverte, sous l'épaule (le tube glisse seul ; valeurs non validées)
      const xa = glisse(t, bout);
      for (let i = 0; i < 2; i++) {
        // (main droite à 0,25 m du bout du tube, et non 0,35 : le tube monte de 0,5 m par mètre, le poignet restait au-dessus
        // de l'épaule ; valeur non validée)
        const dm = i ? 0.25 : 0.05, xm = xa - dm, lim = 0.1;
        let tl = RC.axe, th = RC.enfile; // (instant où la main arrive à bout − lim : glisse est croissante)
        for (let n = 0; n < 24; n++) { const tm = (tl + th) / 2; if (glisse(tm, bout) - dm < bout - lim) tl = tm; else th = tm; }
        mains[i] = serrer(i, axe(Math.min(xm, bout - lim), mainsA[i]), AX);
        poids[i] = 1 - lisse((t - tl - 0.2) / 1.0);
        serre[i] = 0.6;
        if (i) {
          const kl = lisse((t - RC.axe) / 0.35);
          mains[i].addScaledVector(_ad.copy(poitrine).addScaledVector(haut, -0.25).sub(mains[i]).normalize(), 0.06 * kl);
          poids[i] = Math.min(poids[i], 1 - 0.08 * kl); serre[i] = 0.6 * (1 - kl);
        }
      }
      axe(bout - 0.6, regard);
    } else ctx.teteMonde(regard);
    // avant la porte de la clôture : le sol devant ses pieds (regardSol), sauf s'il tient la porte, regarde le foreur ou
    // porte un tube (regardPortage regarde déjà la porte)
    const porteTube = e.etape === 4 && b.dedans && ((t >= RC.bas && t < RC.arr) || (t >= RC.dep && t < RC.vide));
    if (wSol > 0 && !(b.wG > 0 || b.wD > 0) && b.regard !== 'foreur' && !porteTube) regard.lerp(rSol, wSol);
    poseAide.plie = PLIE * bs; poseAide.penchePlus = PENCHE * bs;
    // fin du tirage : le bas du tube sort des tiges, il en prend le poids genoux pliés (revenus à RC.main, où la sortie
    // au mât prend le relais ; valeur non validée)
    if (e.etape === 4 && b.dedans && t > RC.main - 0.8 && t < RC.main) poseAide.plie += 0.05 * Math.min(lisse((t - RC.main + 0.8) / 0.4), 1 - lisse((t - RC.main + 0.17) / 0.17));
    // à la table (pose par bascule) et à la fin du vidage (même chemin à l'envers) : genoux pliés, dos droit, pour prendre
    // ou poser un bout du tube (vidage-carotte.js, plieBascule)
    // (avant la prise du tube vide, il se baisse peu à peu, comme à la STM-1500 : le bassin tombait de 10 cm en une image ;
    // au départ du retour, la flexion qui reste s'en va en 0,6 s : il remontait de 5 cm d'un coup)
    const sB = e.etape === 4 && b.dedans && t >= RC.arr && t < RC.dep ? (t < RC.pose ? Math.min(4, sPlein(t)) : t < RC.prise - 0.7 ? 4 + 0.3 * lisse((t - RC.pose - 0.2) / 0.6) : t < RC.prise ? -1.05 + 0.05 * lisse((t - RC.prise + 0.7) / 0.7) : sVide(t))
      : !b.dedans && vidEnCours() && vidage.surChemin(e.tv) ? vidage.sFin(e.tv) : null;
    if (sB !== null) {
      vidage.plieBascule(sB, _plB);
      // (fin du vidage : fondu de 0,6 s aux deux bouts, sinon le tronc se penche d'un coup)
      const wB = b.dedans ? 1 : Math.min(lisse((e.tv - vidage.V.retour0) / 0.6), 1 - lisse((e.tv - vidage.V.pose2 + 0.6) / 0.6));
      poseAide.plie += _plB.plie * wB; poseAide.penchePlus += _plB.penche * wB;
    } else if (e.etape === 4 && b.dedans && t >= RC.dep && t < RC.dep + 0.6) {
      vidage.plieBascule(0, _plB);
      const wB = 1 - lisse((t - RC.dep) / 0.6);
      poseAide.plie += _plB.plie * wB; poseAide.penchePlus += _plB.penche * wB;
    }
    // portage à la hanche : dos droit, torsion modérée vers le tube, léger contrepoids (moindre avec le tube vide)
    let wP = 0, sP = 0;
    // (en 0,7 s au mât ; à la table, cette tenue continue : bloc « à la table », plus bas, comme la STM-1500)
    if (e.etape === 4 && t >= RC.bas && t < RC.arr) { wP = lisse((t - RC.bas) / 0.7); sP = 1; }
    else if (e.etape === 4 && t >= RC.dep && t < RC.vide) { wP = lisse((RC.vide - t) / 0.7); sP = -0.5; }
    poseAide.pencheMax = wP > 0 ? mix(0.6, PORT_DOS[0], wP) : null;
    poseAide.tournePlus = -PORT_DOS[1] * Math.sign(sP) * wP;
    // au mât, tube vide baissé au plancher à sa gauche (H, à rebours) : épaules tournées vers le tube, comme au portage,
    // pour que la main droite l'atteigne (valeur non validée)
    // Au mât, sous charge (sortie et remise, de RC.main à RC.bas et de RC.vide à RC.axe) : les épaules restent dans le
    // plan du bassin, il tourne avec les pieds (capM) ; la torsion du tronc vers les mains (personnage.js : 0,6 × l'angle
    // des mains, au plus 0,45 rad) est retirée en grande partie (K_TORS), puis rendue au portage en 0,6 s (valeurs non validées)
    if (e.etape === 4 && b.dedans && ((t >= RC.main && t < RC.bas) || (t >= RC.vide && t < RC.axe))) {
      const w = t < RC.bas ? Math.min(lisse((t - RC.main) / 0.5), 1 - lisse((t - RC.bas + 0.6) / 0.6)) : Math.min(lisse((t - RC.vide) / 0.35), 1 - lisse((t - RC.axe + 0.5) / 0.5));
      poseAide.tournePlus -= (t < RC.bas ? K_TORS : K_TORS_V * lisse((t - RC.vCouche) / 0.6)) * w * tourneMains();
    }
    const wD = 1 - lisse((Math.abs(_ta.p.x - PORTE_M.x) - 0.4) / 0.6); // dans la porte : épaule rentrée vers le tube
    poseAide.inclineLat = (PORT_DOS[2] * sP * (1 - wD) - PORT_DOS[4] * Math.sign(sP) * wD) * wP;
    // (épaules d'équerre : plafond de la torsion vers les mains, de la prise à la hanche au mât jusqu'à l'arrivée au mât ;
    // à l'aller, il prend le relais de K_TORS pendant ses 0,6 dernières secondes)
    const wH = e.etape !== 4 || !b.dedans ? 0 : (t >= RC.bas && t < RC.arr) || (t >= RC.dep && t < RC.vide) ? 1
      : t >= RC.bas - 0.6 && t < RC.bas ? lisse((t - RC.bas + 0.6) / 0.6) : t >= RC.vide && t < RC.vCouche ? portNaturel(t).w : 0; // (tube vide au mât : la main droite doit l'atteindre)
    poseAide.tourneMax = wH > 0 ? mix(0.45, PORT_TOR, wH) : null;
    // (genoux : PORT_PLIE en marchant avec le tube et à la prise au mât, PORT_DOS[3] arrêté à la table)
    const kM = e.etape !== 4 || !b.dedans ? 0 : t < RC.bas ? wH : t < RC.arr + 0.3 ? 1 - lisse((t - RC.arr + 0.3) / 0.6)
      : t >= RC.dep && t < RC.vide + 0.6 ? Math.min(lisse((t - RC.dep) / 0.7), 1 - lisse((t - RC.vide) / 0.6)) : 0;
    poseAide.plie += PORT_DOS[3] * (t < RC.arr ? Math.max(wP, wH) : wP) + (t < RC.dep ? PORT_PLIE - PORT_DOS[3] : PORT_PLIE - PORT_DOS[3] * wP) * kM;
    // à la table : la tenue du portage (torsion vers le tube, contrepoids, genoux) continue pendant que les mains quittent
    // leurs prises à la hanche (tube plein, à l'arrivée) ou y arrivent (tube vide, au départ)
    if (e.etape === 4 && b.dedans && t >= RC.arr && t < RC.dep) {
      const kT = t < RC.prise ? 1 - lisse((t - RC.arr) / 1.3) : -0.5 * lisse((sVide(t) + 0.95) / 0.35);
      poseAide.tournePlus -= PORT_DOS[1] * Math.sign(kT) * Math.min(1, 2 * Math.abs(kT));
      poseAide.inclineLat += PORT_DOS[2] * kT; poseAide.plie += PORT_DOS[3] * Math.min(1, 2 * Math.abs(kT));
      if (kT !== 0) poseAide.pencheMax = mix(0.6, PORT_DOS[0], Math.min(1, 2 * Math.abs(kT))); // (dos droit, comme au portage)
      // (épaules d'équerre aussi pendant la bascule contre la hanche, jusqu'à ce que le haut du tube monte vers le Y)
      // (tube vide, pris sur la caisse : la torsion est bornée à mesure que les mains vont aux prises du portage)
      const wB = t < RC.prise ? 1 - lisse((t - RC.bascule) / 0.6) : portNaturel(t).w;
      if (wB > 0) poseAide.tourneMax = mix(0.45, PORT_TOR, wB);
    }
    // fin du vidage : tube à la hanche droite, torsion vers lui (comme la STM-1500)
    const VV = vidage.V;
    if (!b.dedans && vidEnCours() && e.tv >= VV.retour0 && e.tv < VV.pose2 + 0.8) poseAide.tournePlus -= PORT_DOS[1] * vidage.kHanche(vidage.sFin(Math.min(e.tv, VV.pose2)));
    if (!b.dedans && vidEnCours() && e.tv >= VV.retour0 && e.tv < VV.pose2 + 0.8) { // (épaules d'équerre)
      const kH = vidage.kHanche(vidage.sFin(Math.min(e.tv, VV.pose2)));
      if (kH > 0) poseAide.tourneMax = mix(0.45, PORT_TOR, kH);
    }
    if (vidMains && vidEnCours() && !b.dedans) { // vidage : il se penche, moins si un poignet chargé passait au-dessus de l'épaule
      let pe = vidMains.penche || 0, pl = vidMains.plie || 0, marge = 1;
      // baisse des épaules ≈ plie + 0,12 × penche (mesurée, valeur non validée) ; 1 cm de marge, selon le poids de la
      // main (sans saut quand elle prend ou lâche). Les genoux se déplient d'abord (le penché garde la portée des bras)
      for (let i = 0; i < 2; i++) if (mains[i]) marge = Math.min(marge, mix(0.12, Math.min(epA[0].y, epA[1].y) - 0.01 - mains[i].y, lisse(poids[i])));
      const trop = pl + 0.12 * pe - Math.max(0, marge);
      if (trop > 0) { const dp = Math.min(pl, trop); pl -= dp; pe = Math.max(0, pe - (trop - dp) / 0.12); }
      poseAide.plie += pl; poseAide.penchePlus += pe;
    }
    // portage sous le bras (7e vague, comme la STM-1500) : coude naturel, bassin un peu tourné vers le tube
    const kN = portNaturel(t);
    poseAide.brasNaturel = kN.w; poseAide.cap = _ta.cap + kN.biais - 0.12 * attend(t); // (en attendant : un peu tourné vers la foreuse)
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
    [RC.main, 'Il tire le tube hors des tiges, une main après l\'autre, coudes pliés : plus de 45 kg (100 lb) plein.'],
    [RC.sol, 'Le tube s\'appuie sur l\'arrière du mât ; il guide le bas (arrache-carotte, core lifter) jusqu\'au plancher.'],
    [RC.main + tempsS(S_A0, DUR_A), 'Il prend le tube par le milieu et le décolle du mât, le bout au plancher.'],
    [RC.main + tempsS(S_A1, DUR_A), 'Tube arrêté, bout au plancher : il descend sur la marche en regardant ses pieds.'],
    [RC.main + tempsS(S_B0, DUR_A), 'Les pieds sur la marche, il fait pivoter le tube sur son bout vers la porte, sans le redresser.'],
    [RC.main + tempsS(S_B1, DUR_A), 'Tube arrêté : il descend au plancher en regardant ses pieds.'],
    [RC.couche, 'Les pieds au plancher, il finit de pivoter le tube vers la porte.'],
    [RC.bas, 'Genoux pliés, dos droit, il soulève le bout du plancher et prend le tube à la hanche.'],
    [RC.arr, 'Il porte le tube plein sous le bras droit, contre la hanche, par la porte de la clôture, jusque devant le coffre.'],
    [RC.bascule, 'Il bascule le tube contre sa hanche : la lance (spearhead) descend au plancher, le haut monte devant la bracket.'],
    [RC.dansY + 0.8, 'Il enfile le haut dans le creux du Y : le tube repose sur le plancher et la bracket, ses mains restent dessus.'],
    [RC.caisse, 'Les mains sur le tube, il va à la lance ; genoux pliés, dos droit, il la monte sur la caisse (le Y porte le haut).'],
    [RC.pose + 0.9, 'Il glisse la lance sur la caisse : le tube plein est posé dans la bracket.'],
    [RC.dep, 'Il va au tube vide, couché sur la caisse le long du coffre, et le prend à la hanche, genoux pliés.'],
    [RC.vide, 'Il rapporte le tube vide sous le bras gauche, contre la hanche, par la porte de la clôture, jusqu\'au mât.'],
    [RC.axe - tempsS(S_B1, DUR_R), 'Au mât, il pose le bout au plancher et fait pivoter le tube vide vers le mât.'],
    [RC.axe - tempsS(S_B0, DUR_R), 'Tube arrêté : il monte sur la marche en regardant ses pieds.'],
    [RC.axe - tempsS(S_A1, DUR_R), 'Les pieds sur la marche, il fait pivoter le tube vers le mât.'],
    [RC.axe - tempsS(S_A0, DUR_R), 'Tube arrêté : il monte sur le plancher secondaire.'],
    [RC.axe, 'Il appuie le tube à l\'arrière du mât, puis le remet dans l\'axe.'],
    [RC.enfile, 'Il engage le bout du tube vide dans les tiges et le lâche : il glisse par son poids (trou descendant).'],
    [PO.s2, 'Tube vide dans les tiges : il attend le signe du foreur.'],
  ];
  const AJOUT = [
    [R2 + 5.1, 'Porte fermée et verrouillée, l\'aide-foreur attend dehors et regarde : la tête recule au bout de sa course (stroke).'],
    [R2 + 8.1, 'La nouvelle tige (rod) est amenée derrière la tête.'],
    [R2 + 13.1, 'Elle est enfilée par l\'arrière du mandrin et de la broche creuse (hollow spindle).'],
    [R2 + 17.6, 'Le mandrin se ferme et la rotation, lente, la visse sur le train de tiges (rod string), que le serre-tiges retient.'],
    [POMPE[1], 'L\'eau pousse le tube vide jusqu\'au fond, où il se verrouille.'],
    [Infinity, 'La course suivante peut commencer.'],
  ];
  const MANUT = {
    entre: 'Treuil arrêté et voyant rouge : aucune fonction hydraulique ne marche pendant que l\'aide-foreur est dans l\'enceinte.',
    doigts: 'Mains hors de la bouche de l\'overshot et des cliquets ; l\'overshot décroché reste pendu au câble.',
    tirage: 'Tube plein : plus de 45 kg (100 lb). Coudes pliés, mains sous les épaules, une prise courte à la fois.',
    remise: 'Tube vide dans l\'axe : mains sous les épaules, doigts hors du bout des tiges.',
    dos: 'Tube plein : plus de 45 kg (100 lb). Bout au plancher ; tube arrêté pour changer de niveau ; il tourne avec ses pieds ; genoux pliés, dos droit ; jamais au-dessus de la tête.',
    dosVide: 'Tube vide : tube arrêté pour changer de niveau ; dos droit, genoux pliés, jamais au-dessus de la tête.',
    port: 'Tube plein : plus de 45 kg (100 lb). Sous le bras, contre la hanche : une main dessous, l\'autre devant ; dos droit, coudes près du corps.',
    portVide: 'Tube vide sous le bras, une main dessous, l\'autre devant : regarde ton chemin et le cadre de la porte.',
    carotte: 'Sur la bracket : la carotte sort par gravité, sans changer l\'ordre ; un bloc de profondeur à chaque course.',
    bascule: 'La lance au plancher, le tube bascule contre la hanche : les mains restent sous les épaules.',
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
    if (t >= PO.tube && t < RC.decr) return MANUT.doigts;
    if (t >= RC.decr && t < RC.main) return MANUT.tirage;
    if (t >= RC.axe && t < RC.enfile) return MANUT.remise;
    if (t >= RC.bas && t < RC.arr) return MANUT.port; // portage à la hanche
    if (t >= RC.dep && t < RC.vide) return MANUT.portVide;
    if (t >= RC.arr && t < RC.dansY) return MANUT.bascule; // bascule devant le coffre : le haut monte au creux du Y (2 m)
    if (t >= RC.main && t < RC.pose + 0.9) return MANUT.dos; // tube plein : au mât, puis à la table
    if (t >= RC.pose + 0.9 && t < RC.axe) return MANUT.dosVide; // tube vide : pris à la table, remis au mât
    return null;
  }
  // Vidage, de la porte aux clés raccrochées (avant V.retour0) : textes plus courts que ceux de vidage-carotte.js,
  // reconnus par leur début (le bloc porte la profondeur)
  const VID_COURT = [
    ['L\'aide-foreur (helper) va vider', 'L\'aide-foreur (helper) va à la table vider le tube plein posé sur la bracket du coffre.'],
    ['Il décroche les deux clés', 'Il décroche les deux clés à tube (tube wrenches) et les porte basses.'],
    ['Il pose les clés au joint :', 'Clés au joint : la gauche sur la tête (backend), la droite sur le tube.'],
    ['La clé de la tête retient', 'La clé de la tête retient ; il pousse celle du tube vers le bas : la tête décolle.'],
    ['Il dévisse la tête', 'Il dévisse la tête (backend) à la main, par demi-tours ; le boîtier d\'arrache-carotte (core lifter case) reste en place.'],
    ['La tête sort du filet', 'La tête sort du filet : la main droite bouche le tube, la gauche pose la tête (backend) dans la rangée avant de la caisse.'],
    ['Il revisse la tête', 'Il revisse la tête (backend) à la main, par demi-tours.'],
    ['Il reprend les deux clés', 'Il reprend les deux clés à tube et les porte basses.'],
    ['La clé du tube retient', 'La clé du tube retient ; il pousse celle de la tête vers le bas : la tête est serrée.'],
  ];
  const phaseVidage = () => {
    if (!vidEnCours() || e.tv >= vidage.DUREE) return null;
    const txt = vidage.phase(e.tv);
    if (!txt || e.tv >= vidage.V.retour0) return txt;
    const c = VID_COURT.find(([debut]) => txt.startsWith(debut));
    return c ? c[1] : txt;
  };
  // (aux clés : portées basses, doigts hors du joint ; de la tête dévissée à la tête revissée : la carotte)
  const CLES_VID = 'Clés à tube portées basses, le long de la cuisse ; doigts hors du joint.';
  const CAROTTE_VID = 'La carotte sort par gravité, dans l\'ordre ; un bloc de profondeur à chaque course.';
  const consigneVidage = () => {
    if (!vidEnCours()) return null;
    const tv = e.tv, V = vidage.V;
    // (6e vague : la consigne de la bracket pendant que la carotte sort, de V.desc0 à V.c3 ; avant, elle paraissait
    // quand le tube vide était déjà rangé ; tube vidé porté puis posé : celle du tube vide)
    if (vidage.surChemin(tv) || (tv >= V.retour0 && tv < V.revisse)) return MANUT.dosVide;
    if (tv <= V.table * 0.6 || tv >= V.revisse) return null;
    if (tv >= V.desc0 && tv < V.c3) return MANUT.carotte;
    return tv < V.dev0 - 0.5 || tv >= V.vis ? CLES_VID : CAROTTE_VID;
  };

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
    essai: { bout: () => e.tige, axe, pas: () => [PAS_MAT, PAS_VMAT, pasA[N_PAS], pasR[N_PAS], E_TUBE.dTotal],
      trajet: (t) => { const o = trajetAide(t, { p: new THREE.Vector3(), cap: 0, d: 0, kv: 0, b: enc.etat() }); return [o.p.x, o.p.z, o.cap, o.d]; } }, // essais : bout arrière des tiges, point de l'axe (repère du mât → monde)
  };
}
