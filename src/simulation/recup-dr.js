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
//   - toujours porte ouverte et hydraulique bloquée, il prend une tige (rod) debout au rack, la porte debout au pied
//     des marches, y pose le bout mâle et monte face au mât, la tige à sa droite, qui penche avec lui ; il l'appuie au mât,
//     lève le bout main par-dessus main, la met dans l'axe et la visse à la main sur le train ;
//   - le foreur lui fait signe de sortir ; porte fermée et verrouillée, la tête recule le long de la tige et le mandrin la
//     serre ; l'eau pousse le tube vide au fond ; pendant la course suivante, il vide le tube plein sur la bracket
//     (vidage-carotte.js).
// Tube intérieur, tête et overshot NQ du Catalogue équipement 3D (tete-carottier.js, P021/P022/P032), comme la coupe du
// trou de la DR (coupe.js, carottier NQ) : pas des pièces du manuel de la foreuse, ajoutés pour montrer le forage.
// Valeurs de positions et de durées : valeurs d'aspect, non validées.
import * as THREE from 'three';
import { fondreAutour } from './fusion.js';
import { creerVidage, C_HANCHE_TABLE } from './vidage-carotte.js';
import { TEMPS_TABLE } from './pose-table.js';
import { Y_HANCHE, BAS_PLEIN, PORT, BIAIS, MARCHE_PLEIN, mainPortage, autourDuTube, chargePortage, corpsPortage, creerBalancement, TORSION, MARCHE_VIDE, cheminPortage } from './portage-hanche.js';
import { allure, premierPas, prendrePar, CHEVILLE } from './personnage.js';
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
 * à la poulie arrière #2 compris), cableMat, teteMonde(out), enceinteA(etape, t, b), solA(x, z), geoTige (tige : bout
 * femelle en x = 0, bout mâle en ROD_L), matTige, VISSE et T_TRAIN (serrage de la tige par la tête, temps tA) }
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
  const N_TIR = 9; // tirées (la gauche commence et finit : la droite est alors au bas du tube, contre la hanche droite, voir mainsMat)
  // prises du tirage derrière le bout des tiges (gauche côté tête, droite), moins DEGAGE : doigts à 0,20 m du bord ; TIR_0 :
  // prise de la gauche au décrochage (la lance ne dépasse que de 0,24 m)
  const TIR = [0.26, 0.28], TIR_0 = 0.12;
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
  const catalogue = { tetes: null, ov: null, replie: [0, 0] };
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
    catalogue.replie = [0, 0];
  }
  function poserTete(i, replie) {
    if (!catalogue.tetes || catalogue.replie[i] === replie) return;
    catalogue.replie[i] = replie;
    catalogue.tetes[i].poser({ replie });
  }
  /** Part des verrous repliés (0 → 1) : ils se replient et se rouvrent en un quart de seconde, pas d'un coup (valeur d'aspect). */
  const verrousReplies = (T) => (e.etape === 4 ? Math.max(0, Math.min(1, (T - RC.acc) / 0.25, (RC.man - T) / 0.25)) : 0);

  // ------------------------------------------------------------ enceinte, vidage, chronologie de l'étape 5
  // Postes de l'aide-foreur (monde, x et z ; hauteur : plancher secondaire, solA) : sur le plancher haut, derrière la
  // tête, face à l'axe des tiges (cap 0 : +z), entre ses mains au tirage.
  const POSTE_T = new THREE.Vector3(axe(X_ARRIERE - 0.32, _s0).x, 0, 0.42);
  const E_TUBE = enc.entree(POSTE_T, 0); // treuil arrêté : il entre décrocher l'overshot et sortir le tube plein…
  const S_BASE = enc.sortie(POSTE_T, 0); // … et sort avant que la tête recule (ajout de tige)
  // (6e vague) Signe franc : il se tourne avec ses pieds vers le foreur (CAP_FOREUR), lève la main ouverte à côté de l'épaule, la
  // tient plus d'une demi-seconde, la baisse, puis seulement part (avant : le bras montait seul, corps figé). À la porte, la main
  // gauche reste à plat sur le montant du battant jusqu'à ce que le verrou soit poussé, puis les deux descendent ensemble (avant :
  // elle quittait la poignée porte fermée et restait en l'air). [début, fin] en s depuis le signe du foreur ; VERROU : pousser le
  // verrou, puis les mains (enceinte.js, D_VERROU, D_MAINS). La porte et son verrou ne changent pas. Valeurs non validées.
  const D_SIGNE_PLUS = 0.8, D_LACHER = 0.15, CAP_FOREUR = -1.25, SIGNE = { tourne: [0.25, 1.4], leve: [1.2, 1.8], baisse: [2.5, 3.05], part: [2.85, 3.8] }, VERROU = [0.7, 0.6];
  const S_AJOUT = { ...S_BASE, duree: S_BASE.duree + D_SIGNE_PLUS + D_LACHER, vert: S_BASE.vert + D_SIGNE_PLUS, signe: [0, S_BASE.signe[1] + D_SIGNE_PLUS],
    pose(u, out) {
      const fin = S_BASE.signe[1], v = u - D_SIGNE_PLUS, lache = S_BASE.duree - VERROU[1], k = ([a, b]) => lisse((u - a) / (b - a));
      S_BASE.pose(Math.min(lache, Math.max(fin, v)), out);
      out.salut = 0;
      if (v < fin) {
        const cA = out.cap;
        out.cap = mix(CAP_FOREUR * k(SIGNE.tourne), cA, k(SIGNE.part)); out.d *= out.cap / cA;
        out.salut = Math.min(k(SIGNE.leve), 1 - k(SIGNE.baisse));
        out.regard = u > 0.3 ? 'foreur' : null; out.phase = 'signe';
      } else if (v > lache - VERROU[0]) {
        const w = 1 - lisse((v - lache - 0.05) / (VERROU[1] + D_LACHER - 0.05));
        out.wG = w; if (v > lache) out.wD = w; else out.wD = 1;
      }
      return out;
    } };
  // Pose dans la bracket par bascule, comme la STM-1500 (vidage-carotte.js, option bascule). Tube NQ (3,72 m, 16 cm de
  // plus que le BQ) : la lance montée sur la caisse suit LANCE_NQ (plus basse et plus à gauche que celle de la STM), pour que
  // le haut, au-delà du creux du Y, reste devant le grillage et le soutènement de la paroi (z −2,46…−2,49), que le
  // tube passe sous la tablette des clés (y 1,73) et au-dessus du marteau rangé en C7 et du tube vide (essais
  // cherche-w.mjs, verif-chemin.mjs contre le décor). Tube vide en attente : son milieu au-dessus de la caisse, la lance
  // à 1,2 m du bout de la table (palier de l'escalier). Valeurs non validées.
  const LANCE_NQ = { bord: [[-7.53, 1.06, -0.9], [-7.52, 1.19, -1.3], [-7.27, 1.17, -1.55]], glisse: [[-7.0, 1.2, -1.72], [-6.8, 1.22, -1.8], [-6.6, 1.215, -1.9]] };
  // marteau à carotte (core knocker) : en C7 il est sous la lance de LANCE_NQ ou sous le tube vide qui attend en biais sur
  // la caisse, où qu'on le glisse ; il est rangé dans la rangée du fond (C1, zMarteau), glissé de 0,25 m vers la droite :
  // à plus de 11 cm de l'axe des deux tubes pendant tout le cycle, à gauche des clés pendues (essai marteau2.cjs ;
  // valeurs non validées)
  decor.groupe.traverse((o) => { if (o.isMesh && /^Core_knocker/.test(o.name)) { const v = o.getWorldPosition(new THREE.Vector3()); v.x += 0.25; o.position.copy(o.parent.worldToLocal(v)); o.updateMatrix(); } });
  const vidage = creerVidage(decor.groupe, { rTube: R_TUBE, longueur: TUBE_L, lTete: L_TETE, q0: enc.Q0, cap0: enc.CAP_DEHORS, rCarotte: R_CAROTTE,
    xLance: -8.6, bascule: true, wLance: LANCE_NQ, zMarteau: -2.078,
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
    // tube vide qui attend : couché sur la caisse le long du coffre, hors du passage (vidage-carotte.js, L_ATT2)
    attente: true,
    // places du vidage (WK, PK) reculées de 6 cm des chaudières (à 12 cm, clés et tube remonté bras tendus : sonde de
    // la 6e vague) ; valeur non validée
    ecartSeaux: 0.06,
    // (vague 6c) il descend la bouche dans la rangée le bassin déjà tourné vers elle : torsion du dos sous charge
    // 17,6° → sous 15° (valeur non validée)
    capDesc: -0.12, dFin: 6.6773 });
  vivant.add(vidage.objet);
  const vidEnCours = () => e.vid && e.etape >= 1 && e.etape <= 3;

  // Chronologie (temps de l'étape 5, s). Fin de course (ARRET) : rotation arrêtée, eau coupée, serre-tiges fermé,
  // mandrin ouvert (aide-foreur dehors, porte verrouillée). Treuil : overshot mis dans l'axe (ov0), descendu dans les
  // tiges (→ desc), accroché (→ acc), remonté (→ mont), sorti jusqu'à la poulie (→ sort). L'aide-foreur entre (PO.e2 →
  // PO.tube), décroche (→ decr), tire le tube à la main (→ main) ; au mât (sortieMat) : bas au plancher (→ sol), tube
  // redressé (→ dresse), couché vers la porte (→ couche), pris à la hanche (→ bas) ; porté (→ arr), posé dans la bracket
  // (→ pose) ; tube vide pris (→ prise, dep), rapporté (→ vide), au mât à rebours (→ vCouche, vDresse, vSol, axe),
  // glisse dans les tiges (→ enfile). Nouvelle tige prise au rack et vissée à la main (RT). Signe du foreur (PO.s2),
  // sortie, porte verrouillée (R2) : la tête recule le long de la tige et la serre.
  // Fin de passe : tête reculée un peu, mandrin fermé (LEV) : elle lève les tiges, la carotte casse au fond (coupe du trou
  // au même moment) ; le serre-tiges (dr1500.js, T_SERRE) les retient levées jusqu'à ce que le tube vide soit verrouillé, puis
  // la tête les redescend (LEV2), comme à la STM-1500. Levée de 4 cm et durées : valeurs d'aspect, non validées.
  const LEVEE = 0.04, LEV = [2, 3.5];
  const ARRET = 5.6;
  const RC = { mandrin: 4.4 };
  RC.ov0 = ARRET + 0.5;
  Object.assign(RC, { ov1: RC.ov0 + 2, desc: RC.ov0 + 6.5, acc: RC.ov0 + 8, mont: RC.ov0 + 13.5, sort: RC.ov0 + 15.5 });
  const PO = { e2: RC.sort + 0.5 };
  PO.tube = PO.e2 + E_TUBE.duree;
  RC.saisit = PO.tube + 0.9;
  Object.assign(RC, { man0: RC.saisit + 0.25, man: RC.saisit + 0.95, deg: RC.saisit + 1.65 });
  RC.ecarte = RC.deg + 2.0;
  RC.decr = RC.ecarte + 0.5;
  RC.main = RC.decr + 19.8; // (6e vague : 9 longues tirées de 1,7 à 2,15 s et un vrai arrêt pour souffler ; somme de COUPS ; valeur non validée)
  // Descente du bas du tube plein (7e vague), s depuis RC.main : il se pose sur la plaque du mât (→ pose), le bas est freiné jusqu'à la
  // hanche (→ taille ; q : part du chemin, basChemin), s'arrête, tenu à deux mains (→ repart), puis est freiné jusqu'au plancher (→ sol). Avant :
  // d'un trait, en moins de 2 s. Valeurs non validées
  const DESC = { pose: 1.15, taille: 3.75, repart: 4.6, sol: 8.5, q: 0.42 };
  Object.assign(RC, { sol: RC.main + DESC.sol });
  Object.assign(RC, { dresse: RC.sol + 2.7 });
  Object.assign(RC, { couche: RC.dresse + 5 });
  Object.assign(RC, { bas: RC.couche + 4.1 }); // (il cherche le point d'équilibre, s'arrête, puis pousse des jambes : leveeK)
  // portage contre la hanche (portage) : durées tirées de la longueur du chemin (4,75 m) à la vitesse de MARCHE_PLEIN
  // (plein) et de MARCHE_VIDE (vide), plus le départ et l'arrêt, comme la STM-1500 ; à la table, pose par bascule (pose-table.js,
  // TEMPS_TABLE) : tube basculé contre sa hanche (→ bascule), à sa place (→ pose), tube vide pris (→ prise), à la hanche
  // (→ dep). Valeurs non validées.
  const D_ALLER = 4.75 / MARCHE_PLEIN.v + MARCHE_PLEIN.r, D_RETOUR = 4.7 / MARCHE_VIDE.v + MARCHE_VIDE.r;
  RC.arr = RC.bas + D_ALLER;
  Object.assign(RC, { bascule: RC.arr + TEMPS_TABLE.touche[1], pose: RC.arr + TEMPS_TABLE.lache, prise: RC.arr + TEMPS_TABLE.prend[1], dep: RC.arr + TEMPS_TABLE.fin });
  RC.vide = RC.dep + D_RETOUR;
  Object.assign(RC, { vCouche: RC.vide + 1.4 });
  Object.assign(RC, { vDresse: RC.vCouche + 5 }); // (7e vague de gestes : + 0,3 s, le bout posé, il se redresse avant de monter)
  Object.assign(RC, { vSol: RC.vDresse + 3.6 });
  // (7e vague de gestes : + 3,1 s. Le bas du tube vide quitte le plancher en trois levées, SV, avec un arrêt après chacune, puis il vise
  // l'ouverture des tiges ; avant, il balayait devant le ventre, du plancher à l'axe, en moins de 2 s ; valeur non validée)
  Object.assign(RC, { axe: RC.vSol + 8.6 });
  RC.enfile = RC.axe + 3; // (6e vague : + 0,6 s, il l'engage d'une longue poussée de tout le corps)
  // Nouvelle tige (rod), comme à la STM-1500 : tout est encore arrêté, porte ouverte, hydraulique bloquée (avant, elle
  // arrivait toute seule derrière la tête, porte verrouillée). Il descend au rack (→ arrive), la prend debout (→ prise),
  // la dégage du rack (→ tire), la porte debout à deux pas de là et pose son bout mâle au plancher, au pied des marches
  // (→ pied) ; face au mât, la tige à côté de lui, il monte les deux marches en la laissant pencher devant lui (→ monte) et
  // l'appuie au mât (→ sol). De là elle suit le chemin du tube vide (sTige ; → axe) ; il engage le filet (→ engage), la
  // visse à la main (→ visse) et la lâche (→ fin). Durées non validées.
  const RT = { dep: RC.enfile + 0.5 };
  RT.arrive = RT.dep + 4.2;
  RT.prise = RT.arrive + 1.0;
  RT.tire = RT.prise + 1.6;
  RT.pied = RT.tire + 2.8;
  RT.monte = RT.pied + 6.4;
  RT.sol = RT.monte + 3.0;
  RT.axe = RT.sol + 11.2; // (quatre poussées des jambes, la tige arrêtée pendant qu'il change ses mains de place ; 6e vague : + 2 s, bouts de la tige sous 0,8 m/s)
  RT.engage = RT.axe + 0.9;
  RT.visse = RT.engage + 11.6; // (cinq grands quarts de tour d'environ 1,8 s et un arrêt où il vérifie le filet ; 6e vague : + 2,6 s, tout le corps va d'un pied à l'autre)
  RT.fin = RT.visse + 0.9;
  PO.s2 = RT.fin; // tige vissée à la main : signe du foreur
  const R2 = PO.s2 + S_AJOUT.duree + 0.6; // la tête recule
  // fin de l'ajout (temps T = tA(t) : tête reculée de 3 à 8 s le long de la tige, mandrin refermé, serrage VISSE, tige
  // comptée dans le train à T_TRAIN) : elle attend R2 ; puis l'eau pousse le tube vide au fond (POMPE)
  const T0_AJOUT = 2.9;
  const DR = R2 - T0_AJOUT;
  const tA = (t) => (t < R2 ? Math.min(t, T0_AJOUT) : t - DR);
  const VISSE = ctx.VISSE, POMPE = [ctx.T_TRAIN + 0.4 + DR, ctx.T_TRAIN + 4.4 + DR];
  const LEV2 = [POMPE[1] + 1.2, POMPE[1] + 2.7];
  const D_AJOUT = LEV2[1] + 1.2;
  /** Levée des tiges (m) à l'instant t de l'étape 5. */
  const leveTiges = (t) => LEVEE * lisse((t - LEV[0]) / (LEV[1] - LEV[0])) * (1 - lisse((t - LEV2[0]) / (LEV2[1] - LEV2[0])));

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
    return bloc(S_AJOUT, PO.s2, d + pasTubes() + 2 * (L_TIR + D_VAXE.length()) + pasRod(rangT()));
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
  // Tirage à la main, d'après de vraies personnes qui tirent une charge lourde, pieds posés (CMU 81_07 et 81_09 : pieds à 48
  // et 59 cm, le bassin fait 10 à 14 cm par coup, 0,21 à 0,25 m/s, en même temps que les mains et autant qu'elles) ou qui
  // vont et viennent sur place (62_03, 62_21). COUPS : durée relative de chaque coup, L_COUP : sa longueur relative (la main
  // gauche, qui finit devant l'autre épaule, tire plus court que la droite : son coude reste bas) ; le premier décolle le
  // tube, le septième reprend son souffle, le dernier retient le bas du tube qui sort. Dans un coup (q, 0 → 1) : le poids part
  // d'abord (corpsTir), puis le tube avance (TUBE_Q), pris des deux mains ; l'autre main s'ouvre ensuite, revient vers les
  // tiges et reprend le tube arrêté (LIBRE_Q). Valeurs non validées.
  // (6e vague) neuf tirées longues au lieu de douze petites : tout le corps recule avec le tube (CORPS_T). Le premier coup le décolle, les
  // tirées de la main droite sont les plus longues : le pied droit recule d'un vrai pas, puis revient à la suivante. PAUSE (s, comprise
  // dans COUPS) : avant la cinquième (J_SOUFFLE), tube arrêté, il se redresse, ramène ses pieds et souffle, les deux mains sur
  // le tube (7e vague : la droite glisse, fermée, jusqu'à ECART_R au-dessus de la gauche, sous ses épaules ; elle ne quitte pas le tube).
  // Suite choisie à la main, valeurs non validées.
  const J_SOUFFLE = 4, PAUSE = [0, 0, 0, 0, 2.8, 0, 0, 0, 0], ECART_R = 0.15;
  const COUPS = [2.05, 1.95, 1.75, 2.15, 4.6, 1.95, 1.7, 1.9, 1.75], TUBE_Q = [0.12, 0.7], LIBRE_Q = [0.24, 0.86];
  const L_COUP = [0.7, 1.05, 0.94, 1.12, 1, 1.06, 0.94, 1.06, 1.1];
  const DEB_COUP = COUPS.reduce((a, d) => [...a, a[a.length - 1] + d], [0]), DEB_L = L_COUP.reduce((a, d) => [...a, a[a.length - 1] + d], [0]);
  const _ct = { j: 0, q: 0, ph: 0, repos: 0, glisse: 0 };
  /** Part du coup faite par le tube, x de 0 à 1 : il se lance (0,3), avance d'une vitesse égale, s'arrête (0,34). */
  const avanceCoup = (x) => {
    const A = 0.3, B = 0.34, v = 1 / (1 - (A + B) / 2), i = (k) => k * k * k * (1 - k / 2); // (i : intégrale de lisse)
    return x <= 0 ? 0 : x >= 1 ? 1 : x < A ? v * A * i(x / A) : x > 1 - B ? 1 - v * B * i((1 - x) / B) : v * (x - A / 2);
  };
  /** Coup j de l'instant T, son avancement q, part du coup faite par le tube ph. */
  function coupTir(T) {
    const tau = borne((T - RC.decr) / (RC.main - RC.decr)) * DEB_COUP[N_TIR];
    let j = 0;
    while (j < N_TIR - 1 && tau >= DEB_COUP[j + 1]) j++;
    const u = tau - DEB_COUP[j], pa = PAUSE[j];
    _ct.repos = j === J_SOUFFLE ? Math.min(lisse((u - 0.1) / 0.8), 1 - lisse((u - pa + 0.95) / 0.85)) : 0; // (1 : il souffle, tube tenu des deux mains)
    _ct.glisse = j === J_SOUFFLE ? lisse((u - 0.05) / 0.65) : 0; // (la droite est descendue à côté de la gauche)
    _ct.j = j; _ct.q = Math.max(0, u - pa) / (COUPS[j] - pa); _ct.ph = avanceCoup((_ct.q - TUBE_Q[0]) / (TUBE_Q[1] - TUBE_Q[0]));
    return _ct;
  }
  const partCoup = (j) => L_COUP[j] / DEB_L[N_TIR]; // (part de la course du tube)
  const tirage = (T) => { const c = coupTir(T); return (DEB_L[c.j] + L_COUP[c.j] * c.ph) / DEB_L[N_TIR]; };
  function marche(T, a, b, r = 0.9) {
    const d = b - a, t = Math.max(0, Math.min(d, T - a)), v = 1 / (d - r);
    if (t < r) return (0.5 * v * t * t) / r;
    if (t > d - r) return 1 - (0.5 * v * (d - t) * (d - t)) / r;
    return v * (t - r / 2);
  }
  // tube vide remis dans l'axe : il l'accompagne des deux mains sur G_ACC m (part K_ACC de la durée), puis le lâche ; le tube
  // glisse par son poids, sans à-coup de vitesse (valeurs non validées)
  const K_ACC = 0.5, G_ACC = 0.4, N_ACC = 2;
  const glisseK = (k) => {
    const L = X_TIRE + TUBE_L, g = G_ACC / L, v = (g * N_ACC) / K_ACC, u = k - K_ACC;
    return k < K_ACC ? g * (k / K_ACC) ** N_ACC : g + v * u + (1 - g - v * (1 - K_ACC)) * (u / (1 - K_ACC)) ** 2;
  };
  const glisse = (T, bout) => mix(bout - X_TIRE, bout + TUBE_L, glisseK(borne((T - RC.axe) / (RC.enfile - RC.axe))));
  /** État à l'instant T de l'étape 5 : crochets de l'overshot dans l'axe (ov, ou null), overshot écarté (cote), bout avant
   *  du tube plein dans l'axe (tube), manchon (lib), angle du tambour (treuil). */
  function etatRecup(T) {
    // (manchon : poussé au décrochage, il le reste tant que l'overshot pend, d'une tige à l'autre ; il revient quand le câble se retend)
    const r = { ov: null, tube: null, treuil: 0, lib: 1, cote: PENDU };
    if (e.etape !== 4) return r;
    const bout = e.tige;
    if (T >= RC.deg) {
      r.treuil = -(X_SORTI - OV_PARQUE) / R_TAMBOUR;
      const dA = OV_COTE.duree;
      r.cote = { kA: Math.min(1, (T - RC.deg) / dA), kS: borne((T - RC.deg - dA) / (RC.ecarte - RC.deg - dA)), tau: T - RC.ecarte };
    } else if (T >= RC.ov1) { r.cote = null; r.lib = 0; }
    else if (T > RC.ov0) {
      // l'overshot pendu côté foreuse revient dans l'axe en continu (à rebours de l'écart), puis le treuil le descend
      const k = (T - RC.ov0) / (RC.ov1 - RC.ov0);
      r.cote = { kA: 1 - borne((k - 0.55) / 0.45), kS: 1 - borne(k / 0.7), tau: 99 };
      r.treuil = -(X_SORTI - OV_PARQUE) / R_TAMBOUR; r.lib = 1 - lisse(k);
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
  //  P (1 → 3) : il pivote sur son bout vers la porte, sans passer par la verticale (pente de 46° à 30°) ; pendant le
  //    dernier pivot, le tube baisse à 23° et le bout glisse un peu au plancher (genoux pliés, mains déjà aux prises) ;
  //  H (3 → 4) : le bout quitte le plancher et le tube vient à l'horizontale, à la hanche.
  // Un bout repose toujours sur un appui tant que le tube n'est pas à la hanche (choix à valider par François).
  // F_SOL est à plus de 3,2 m du mur de la clôture : couché vers la porte, le tube de 3,72 m ne touche ni le mur ni le
  // haut du cadre de la porte (essai etape5.cjs ; pivot P : garde ≥ 8 cm au décor, essai geo-chemin.js).
  const F_SOL = new THREE.Vector3(0.3, SOL + R_TUBE, -1.0);
  const PORTE = new THREE.Vector3(-3.0, 0, -0.36); // ouverture de la porte
    const _hz = new THREE.Vector3(PORTE.x - F_SOL.x, 0, PORTE.z - F_SOL.z).normalize();
  const W_Y = (HANCHE0 - F_SOL.y) / (TUBE_L / 2);
  const W_COUCHE = _hz.clone().multiplyScalar(Math.sqrt(1 - W_Y * W_Y)).setY(W_Y);
  const C_HANCHE = F_SOL.clone().addScaledVector(W_COUCHE, TUBE_L / 2).setY(HANCHE - BAS_PLEIN); // (tube plein : portage-hanche.js)
  // fin de P : tube baissé à 23° pendant qu'il finit de tourner, le bout glissé de 0,12 m vers le mât : le haut reste en
  // deçà de la clôture, le milieu à hauteur de hanche genoux pliés (7e vague ; valeurs non validées)
  const A_BAS = (23 * Math.PI) / 180, D_GLISSE = 0.12;
  const W_BAS = _hz.clone().multiplyScalar(Math.cos(A_BAS)).setY(Math.sin(A_BAS));
  const F_BAS = F_SOL.clone().addScaledVector(_hz, -D_GLISSE), C_BAS = F_BAS.clone().addScaledVector(W_BAS, TUBE_L / 2);
  const B_DECALE = new THREE.Vector3(); // bas du tube décalé sur le coin (calculé avec bout)
  const B_2 = new THREE.Vector3(0.37, 1.45, 0.14), B_3 = new THREE.Vector3(0.26, 0.78, -0.72); // (à 0,3 m au moins de ses pieds)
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
      // (tube presque dans l'axe : la normale passe d'un côté du bord à l'autre ; il passe par-dessus le bord, au lieu de
      // changer de côté d'une image à l'autre : 6 cm d'un coup pour le tube, 5 cm pour la nouvelle tige)
      const w = lisse(_uA.y / 0.3);
      _uA.multiplyScalar(w); _uA.y += 1 - w; _uA.normalize();
      out.copy(E_APPUI).addScaledVector(_uA, R_TUBE);
    }
    return out;
  }
  const _aS = new THREE.Vector3(), _aS0 = new THREE.Vector3(), _aS1 = new THREE.Vector3();
  const W_ECHELLE = appui(F_SOL, new THREE.Vector3()).sub(F_SOL).normalize(); // tube appuyé au mât, bas au plancher
  /** Tube au mât à l'avancement s : centre c, orientation q (comme tubeEn) ; bas du tube dans sortieBas. */
  function sortieMat(s, bout, c, q, retour = false, T = 0) {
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
        tubeP(retour ? MAT_R : MAT_A, T, _sW);
        sortieBas.copy(F_SOL).lerp(F_BAS, lisse((s - S_B1) / (3 - S_B1))); // (fin de P : le bout glisse un peu vers le mât)
      }
      c.copy(sortieBas).addScaledVector(_sW, TUBE_L / 2);
      return q.setFromUnitVectors(AX, _sW2.copy(_sW).negate()).multiply(Q_MAT);
    }
    const uL = (s - 3) * (RC.bas - TM.leve), k = retour ? lisse(s - 3) : leveeK(uL, 1), kc = retour ? k : leveeK(uL, 0); // (k : pente ; kc : montée) le bout quitte le plancher : à l'horizontale, à la hanche
    _sQ2.setFromUnitVectors(AX, _sW2.copy(W_BAS).negate()).multiply(Q_MAT);
    q.slerpQuaternions(_sQ2, _rI.identity(), k);
    c.lerpVectors(C_BAS, retour ? C_HANCHE_R : C_HANCHE, kc);
    sortieBas.copy(c).addScaledVector(_sW.set(1, 0, 0).applyQuaternion(q), TUBE_L / 2);
    return q;
  }
  const BAS_KIT = [0.7, 0.92, -0.045]; // [s début, s fin, m] (valeurs d'aspect)
  const LEVE_P = 0.012, K_LEVE = 0.1, A_LEVE = 0.09, H_POSE = 0.018, K_BOSSE = 0.8; // (valeurs d'aspect ; bosse entre k 0,1 et K_BOSSE : il quitte le haut de la plaque d'about plus tard et se repose avant la fin du glissement)
  /** Relève la direction w (unitaire) de a rad vers le haut. */
  const leveDir = (w, a) => { const h = Math.hypot(w.x, w.z), el = Math.atan2(w.y, h) + a; return w.set((w.x / h) * Math.cos(el), Math.sin(el), (w.z / h) * Math.cos(el)); };
  // P en cinq temps (à l'aller, de RC.sol à RC.couche) : il avance vers le bord du dessus (→ S_A0), descend sur la marche,
  // puis au plancher (→ S_B1), et couche le tube vers la porte (→ 3). (3e vague : le tube, bout posé au plancher, suit la
  // poitrine tout du long, voir tubeP ; avant, il s'arrêtait en l'air à chaque marche et les mains coulissaient dessus. Appuyé
  // au mât, il barre le plancher secondaire : l'aide-foreur ne peut pas descendre avant de l'avoir pivoté ; valeurs non validées)
  const S_A0 = 1 + 1.3 / 2.7, S_B1 = 2 + 3.3 / 4.3, K_A = 0.45, K_BR = 0.72; // (K_A, K_BR : paliers de la nouvelle tige, kPivotT)
  // instants des paliers (aller : a0 → a1 marche, b0 → b1 plancher ; retour : rb1 → rb0 marche, ra1 → ra0 dessus haut) et
  // de la hanche (7e vague : le bout quitte le plancher en 1,5 s, de leve à RC.bas ; il s'y pose en 1,5 s, de RC.vide à pose)
  const TM = { a0: RC.sol + 1.3, a1: RC.dresse + 0.5, b0: RC.dresse + 1.4, b1: RC.dresse + 3.3, leve: RC.dresse + 4.9,
    pose: RC.vide + 1.8, rb1: RC.vDresse - 3.4, rb0: RC.vDresse - 1.0, ra1: RC.vDresse - 0.5, ra0: RC.vDresse + (2 - S_A0) * (RC.vSol - RC.vDresse) };
  // Tube plein levé (u : s depuis TM.leve) : il soulève d'abord le bout de quelques centimètres pour sentir le poids (ESSAI),
  // le repose, rapproche la main droite du point d'équilibre (PRISES_A), puis lève en deux temps, d'abord avec les jambes
  // (LEVE_2 : début et fin de chaque temps). Avant : à l'horizontale en 1,5 s, d'un trait. Valeurs non validées.
  // (7e vague de gestes : + 0,5 s. L'essai se fait mains rapprochées : le bout redescend ; il écarte alors les mains de part et d'autre du
  // point d'équilibre, replie les genoux, et lève en 2,8 s, les jambes d'abord (le tube monte, encore en pente), puis il le met à
  // l'horizontale. LEVE_2 : montée, puis bascule ; valeurs non validées)
  const ESSAI = [0.05, 0.95, 0.16], LEVE_2 = [[1.4, 3.2], [1.9, 4.2]];
  const essaiK = (u) => Math.sin(Math.PI * borne((u - ESSAI[0]) / (ESSAI[1] - ESSAI[0]))) ** 2;
  const leveeK = (u, i) => ESSAI[2] * essaiK(u) + (i ? lisse((u - LEVE_2[1][0]) / (LEVE_2[1][1] - LEVE_2[1][0])) : 0.75 * lisse((u - LEVE_2[0][0]) / (LEVE_2[0][1] - LEVE_2[0][0])) + 0.25 * lisse((u - LEVE_2[1][0]) / (LEVE_2[1][1] - LEVE_2[1][0])));
  /** Vitesse presque égale entre un départ et un arrêt doux (R : part de chacun) : part faite à x (0 → 1). */
  const palierV = (x, R = 0.3) => { x = borne(x); const v = 1 / (1 - R); return x < R ? (v * x * x) / (2 * R) : x > 1 - R ? 1 - (v * (1 - x) ** 2) / (2 * R) : v * (x - R / 2); };
  /** Avancement s (0 → 1) de la descente du bas du tube plein, u s après RC.main (DESC) : en deux temps, arrêté entre les deux. */
  function descente(u) {
    const D = DESC;
    if (u < D.pose) return (0.25 * u) / D.pose;
    const q = D.q * palierV((u - D.pose) / (D.taille - D.pose)) + (1 - D.q) * palierV((u - D.repart) / (D.sol - D.repart), 0.28);
    return 0.25 + 0.75 * (0.5 - Math.sin(Math.asin(1 - 2 * borne(q)) / 3)); // (inverse de lisse : basChemin y passe la part du chemin)
  }
  // Bas du tube vide, du plancher à l'axe des tiges (s après RC.vSol) : SV, [début, fin, part du chemin de cheminBas à la fin] : deux levées
  // des jambes, un temps debout, le bout passe devant lui à hauteur de ceinture, un temps (il change ses mains de place), le bout monte
  // jusqu'à côté des tiges, il vise, puis (SV_AXE) le met dans l'axe. Bouts du tube à 0,8 m/s au plus. Valeurs non validées.
  const SV = [[0.3, 1.45, 0.24], [2.15, 3.35, 0.46], [4, 5.1, 0.66], [5.7, 7.3, 1]], SV_AXE = 7.45;
  function sVide(T) {
    const u = T - RC.vSol;
    if (u >= SV_AXE) return 0.25 * (1 - borne((T - RC.vSol - SV_AXE) / (RC.axe - RC.vSol - SV_AXE)));
    let k = 0;
    for (const [a, b, c] of SV) { if (u <= a) break; k = mix(k, c, u >= b ? 1 : marche(u, a, b, 0.28 * (b - a))); }
    return k <= 0 ? 1 : 0.25 + 0.75 * (0.5 - Math.sin(Math.asin(2 * k - 1) / 3)); // (l'inverse de lisse : basChemin est réglé en longueur de chemin)
  }
  function sMat(T) {
    const seg = (a, b) => borne((T - a) / (b - a));
    // (le tube quitte l'axe et se pose sur le mât en 1,1 s : s de 0 à 0,25)
    if (T < RC.bas) return T < RC.sol ? descente(T - RC.main) : T < RC.dresse ? 1 + seg(RC.sol, RC.dresse) : T < TM.b1 ? 2 + (S_B1 - 2) * seg(RC.dresse, TM.b1) : T < TM.leve ? mix(S_B1, 3, seg(TM.b1, TM.leve)) : 3 + seg(TM.leve, RC.bas);
    return T < TM.pose ? 4 - seg(RC.vide, TM.pose) : T < TM.rb1 ? mix(3, S_B1, seg(TM.pose, TM.rb1)) : T < RC.vDresse ? mix(S_B1, 2, seg(TM.rb1, RC.vDresse)) : T < RC.vSol ? 2 - seg(RC.vDresse, RC.vSol) : sVide(T);
  }

  // ------------------------------------------------------------ nouvelle tige (rod) : du rack au mât, vissée à la main
  // N_RACK tiges libres, debout au plancher dans les creux du premier rang du rack, bout mâle en bas, comme la rod suivante
  // de la STM-1500 (stm-1500.js, B_RK, U_RK : relevés sur le décor). Celle de rang n sert au n-ième ajout ; une fois serrée
  // par la tête, elle fait partie du train (dr1500.js, e.tiges) : le rack se vide, rien n'apparaît ni ne disparaît ; la
  // séquence finit quand la dernière est vissée (rackVide, e.fini).
  // La tige couchée du support porte la swivel : elle n'est pas prise ici.
  const N_RACK = 12, TIGES0 = e.tiges;
  const B_RK = new THREE.Vector3(0.885, SOL + 0.008, -1.311), PAS_RK = new THREE.Vector3(0.07, 0, -0.0018), U_RK = new THREE.Vector3(-0.006, 1, -0.152).normalize();
  // dégagée du rack et portée debout, à H_RT du plancher, en Z_RT (couloir entre la marche et le support de la swivel), puis
  // posée en F_SOL, là où le bas du tube vide se pose aussi. Valeurs d'aspect, non validées.
  const D_PETIT = 2.55 / 6; // s, un petit pas avec la tige debout dans les bras (6 pas ; valeur non validée)
  const Z_RT = -1.1, H_RT = 0.07, BAL_RT = 0.014; // (BAL_RT : rad, le haut de la tige suit chaque petit pas avec un temps de retard)
  const U_PORT = new THREE.Vector3(-0.055, 1, -0.012).normalize(); // (6e vague) portée debout, le haut un peu écarté de lui : 8 cm de plus au visage (valeur non validée)
  const DY_T = ROD_R - R_TUBE; // la tige est plus grosse que le tube : son axe passe plus haut sur les mêmes appuis
  const JEU_T = [X_TIRE, 0.012, 0.003]; // bout mâle derrière le train : amenée dans l'axe, filet engagé, vissée à la main
  // Vissage à la main, une main après l'autre. Personnes captées qui vissent et dévissent (CMU 62_04 à 62_06) : 75 à 90° par
  // coup, la main revient en 0,25 à 0,35 s, épaules qui tournent de 13 à 30° en tout. Une tige est bien plus lourde qu'un
  // tournevis : tout le corps y va. Chaque coup : [durée relative, angle relatif, main (0 gauche, 1 droite, 2 les deux, −1 pause),
  // part du corps, prise (m du bout mâle)]. Il cherche le filet doucement, prend son rythme, s'arrête pour vérifier
  // l'alignement et souffler, reprend, replace ses mains, puis serre le joint des deux mains. Valeurs non validées.
  // (6e vague : cinq grands coups au lieu de sept petits, un seul arrêt, J_ARRET, avec un vrai pas en arrière.)
  // (7e vague : coups inégaux, même durée en tout. Un petit coup lent pour engager le filet, une grande poussée, un coup vif ; l'arrêt ;
  // une grande traction, un coup vif, le serrage des deux mains.)
  const COUPS_VIS = [[2.1, 0.5, 1, 0.35, 0.46], [1.6, 1.2, 0, 1.1, 0.1], [1.15, 0.7, 1, 0.8, 0.46], [2.6, 0, -1, 0], [1.75, 1.3, 1, 1.15, 0.42], [1.1, 0.7, 0, 0.7, 0.08], [1.3, 0.75, 2, 1.2, 0.08, 0.44]], N_VIS = COUPS_VIS.length, J_ARRET = 3;
  const cumul = (V) => V.reduce((c, x) => [...c, c[c.length - 1] + x], [0]).map((x, i, c) => x / c[c.length - 1]);
  const T_COUPS = cumul(COUPS_VIS.map((c) => c[0])), D_VIS = COUPS_VIS.map((c, j) => (RT.visse - RT.engage) * (T_COUPS[j + 1] - T_COUPS[j])), A_COUPS = cumul(COUPS_VIS.map((c) => c[1])); // (instant et part de l'angle au début de chaque coup ; durée de chaque coup, s)
  /** Vrai quand la tige ajoutée est comptée dans le train (dr1500.js). */
  const auTrain = () => e.etape === 4 && e.tiges !== Math.round(e.profondeur / ROD_L);
  /** Tiges déjà prises au rack. */
  const prises = () => Math.max(0, Math.min(N_RACK, e.tiges - TIGES0));
  /** Rang de la tige de l'étape 5 en cours. */
  const rangT = () => Math.min(N_RACK - 1, prises() - (auTrain() ? 1 : 0));
  const tigeM = { matrix: new THREE.Matrix4(), long: ROD_L }; // comme les tubes : bout mâle à l'origine, x vers l'avant
  const lon = (o) => o.long ?? TUBE_L;
  const _tU = new THREE.Vector3(), _tQ = new THREE.Quaternion(), _tR = new THREE.Matrix4(), _tS = new THREE.Vector3(1, 1, 1);
  const _tB = new THREE.Vector3();
  /** Tige de rang n avant le mât (T < RT.sol) : bout mâle b, direction u vers le bout femelle. */
  function gesteTige(T, n, b, u) {
    const k = (a, c) => lisse((T - a) / (c - a)), k1 = k(RT.prise, RT.tire - 0.2), k2 = k(RT.tire - 0.3, RT.pied - 0.2);
    u.lerpVectors(U_RK, U_PORT, k1).normalize();
    if (T > RT.pied) { const D = pasTige(n).u, f = Math.min(D.length - 1.001, (T - RT.pied) / DT_MAT), i = Math.floor(f); u.lerpVectors(D[i], D[i + 1], f - i).normalize(); }
    const wB = Math.min(k(RT.tire, RT.tire + 0.6), 1 - k(RT.pied - 0.6, RT.pied)); // (portée : elle balance un peu)
    if (wB > 0) { const a = (Math.PI * (T - RT.tire + 0.1)) / D_PETIT; u.x += BAL_RT * wB * Math.sin(a - 0.6); u.z += 0.6 * BAL_RT * wB * Math.sin(2 * a - 1); u.normalize(); }
    b.copy(B_RK).addScaledVector(PAS_RK, n);
    b.x = mix(b.x, F_SOL.x, k2); b.z = mix(mix(b.z, Z_RT, k1), F_SOL.z, k2);
    // (levée par les jambes, reposée sans choc ; penchée, elle porte sur le bord de son bout : son axe monte jusqu'à un rayon)
    b.y += H_RT * Math.min(k(RT.prise + 0.05, RT.prise + 0.95), 1 - k(RT.pied - 0.7, RT.pied)) + (F_SOL.y + DY_T - B_RK.y) * borne((1 - u.y) / (1 - W_ECHELLE.y));
  }
  /** Pose de tigeM : bout mâle en b, u vers le bout femelle, tournée de a autour de son axe. */
  function placerTige(b, u, a = 0) {
    tigeM.matrix.compose(b, _tQ.setFromUnitVectors(AX, _iD.copy(u).negate()).multiply(Q_MAT), _tS);
    if (a) tigeM.matrix.multiply(_tR.makeRotationX(a));
  }
  /** Vissage à la main à l'instant T : coup en cours j (0 → N_VIS), avancement ph du coup, part totale k (0 → 1). */
  const _vm = { j: 0, u: 0, ph: 0, k: 0 };
  function visseMain(T) {
    const x = borne((T - RT.engage) / (RT.visse - RT.engage));
    let j = 0;
    while (j < N_VIS - 1 && x >= T_COUPS[j + 1]) j++;
    _vm.j = j; _vm.u = borne((x - T_COUPS[j]) / (T_COUPS[j + 1] - T_COUPS[j])); _vm.ph = lisse((_vm.u - 0.24) / 0.72); _vm.k = mix(A_COUPS[j], A_COUPS[j + 1], _vm.ph);
    return _vm; // (0,24 : le corps s'arme et part avant la main)
  }
  /** Main i au vissage à l'instant T : out.th (part de tour, 0 : milieu du coup), d (prise, m du bout mâle), ouvre (0 → 1 → 0 : elle
   *  lâche, revient et reprend pendant que l'autre tient). */
  const T_RETOUR = 0.55; // s, retour de la main ouverte (personnes captées : 0,25 à 0,35 s ; plus lent, la prise est lourde ; valeur non validée)
  const _mv = { th: 0, d: 0, ouvre: 0 };
  function mainVis(i, T) {
    const { j, u, ph } = visseMain(T), serre = (c) => c[2] === i || c[2] === 2, prise = (c) => (c[2] === 2 && i ? c[5] : c[4]), tour = (n) => A_COUPS[n + 1] - A_COUPS[n];
    _mv.ouvre = 0;
    if (serre(COUPS_VIS[j])) {
      _mv.th = tour(j) * (ph - 0.5); _mv.d = prise(COUPS_VIS[j]);
      if (j > 0 && serre(COUPS_VIS[j - 1])) { // (elle vient de tourner : l'autre tient, elle revient d'abord en arrière)
        const rv = lisse(u / 0.24); _mv.th = mix(tour(j - 1) / 2, _mv.th, rv); _mv.d = mix(prise(COUPS_VIS[j - 1]), _mv.d, rv); _mv.ouvre = Math.sin(Math.PI * rv);
      }
      return _mv;
    }
    let n = j + 1; while (n < N_VIS && !serre(COUPS_VIS[n])) n++;
    const suit = n < N_VIS, av = j > 0 && serre(COUPS_VIS[j - 1]) ? j - 1 : -1; // (elle revient dès que l'autre a pris)
    const rv = av < 0 ? 1 : lisse((u * D_VIS[j] - 0.12) / T_RETOUR), a = av < 0 ? 0 : tour(av) / 2, d = av < 0 ? 0 : prise(COUPS_VIS[av]);
    _mv.th = mix(a, suit ? -tour(n) / 2 : a, rv); _mv.d = mix(d, suit ? prise(COUPS_VIS[n]) : d, rv);
    _mv.ouvre = av < 0 ? 0 : Math.sin(Math.PI * rv);
    return _mv;
  }
  /** Angle fait à la main : un tour et ce qu'il faut pour finir à l'angle du train (elle en fait ensuite partie). */
  const angleMain = () => 2 * Math.PI + ((e.angleTige % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  /** Jeu entre le bout mâle et le train (m). */
  const jeuTige = (T) => (T < RT.engage ? mix(JEU_T[0], JEU_T[1], lisse((T - RT.axe) / (RT.engage - RT.axe))) : mix(JEU_T[1], JEU_T[2], visseMain(T).k)) * (1 - lisse((tA(T) - VISSE[0]) / (VISSE[1] - VISSE[0])));
  /** Tige de rang n à l'instant T de l'étape 5, dans tigeM. */
  function etatTige(T, n) {
    if (T < RT.sol) { gesteTige(T, n, _tB, _tU); return placerTige(_tB, _tU); }
    if (T < RT.axe) { // appuyée au mât, puis mise dans l'axe : le chemin du tube vide
      const s = sTige(T);
      sortieMat(s, e.tige, _iC, _iQ, true);
      _iC.addScaledVector(_tU.set(1, 0, 0).applyQuaternion(_iQ), TUBE_L / 2);
      _iC.y += DY_T * lisse(s / 0.25);
      return placerTige(_iC, _tU.negate());
    }
    // dans l'axe (inclinée comme le tube vide en arrivant : retour plié du flasque du kit), engagée, vissée
    const b = incl(e.tige - X_TIRE) * (1 - lisse((T - RT.axe) / (RT.engage + 1 - RT.axe)));
    _iL.crossVectors(AX, HAUT).normalize();
    _tU.copy(AX).addScaledVector(_iL, b).normalize();
    axe(X_PIV, _iC).addScaledVector(_tU, e.tige - jeuTige(T) - X_PIV);
    placerTige(_iC, _tU.negate(), angleMain() * visseMain(T).k + 2 * Math.PI * lisse((tA(T) - VISSE[0]) / (VISSE[1] - VISSE[0])));
  }
  /** Part de la tige arrivée dans l'axe (le câble s'écarte de son épaisseur : occupe). */
  const tigeAxe = (T) => (e.etape !== 4 || auTrain() || T < RT.sol ? 0 : T >= RT.axe ? 1 : 1 - lisse(sTige(T) / 0.2));
  const tigesRack = new THREE.InstancedMesh(ctx.geoTige, ctx.matTige, N_RACK);
  tigesRack.name = 'tiges-rack';
  tigesRack.castShadow = true;
  tigesRack.frustumCulled = false;
  recup.add(tigesRack);
  const _ti = new THREE.Matrix4(), BOUT_F = new THREE.Matrix4().makeTranslation(-ROD_L, 0, 0);
  let rangPose = -1;
  /** Tiges du rack, dont celle que l'aide-foreur a en mains. */
  function poserTiges(T) {
    const n = prises(), libre = e.etape === 4 && !auTrain();
    if (!libre && n === rangPose) return;
    rangPose = libre ? -1 : n;
    tigesRack.count = N_RACK - n; // (rangées à l'envers : les tiges parties sont les dernières de la liste)
    for (let i = n; i < N_RACK; i++) {
      if (libre && i === n) { etatTige(T, n); _ti.copy(tigeM.matrix); } else _ti.compose(_iC.copy(B_RK).addScaledVector(PAS_RK, i), _tQ.setFromUnitVectors(AX, _tU.copy(U_RK).negate()).multiply(Q_MAT), _tS);
      tigesRack.setMatrixAt(N_RACK - 1 - i, _ti.multiply(BOUT_F));
    }
    tigesRack.instanceMatrix.needsUpdate = true;
  }

  // ------------------------------------------------------------ transport à la hanche, table à carottes
  // Portage contre la hanche, comme la STM-1500 (stm-1500.js, portage) : le tube suit son chemin (ALLER, RETOUR) dans
  // l'axe de la marche, contre la hanche droite à l'aller, gauche au retour ; il s'arrête devant le coffre
  // (C_HANCHE_TABLE) pour la pose par bascule (pose-table.js).
  const courbe = (pts) => new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const ARRIVEE = C_HANCHE_TABLE.clone();
  const RECUL_R = 0.11, C_HANCHE_R = C_HANCHE.clone().setX(C_HANCHE.x - RECUL_R).setY(HANCHE); // (voir P_HR)
  const ALLER = cheminPortage(C_HANCHE, ARRIVEE), RETOUR = cheminPortage(C_HANCHE_R, ARRIVEE, 0, true); // (portage-hanche.js)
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
  // pose dans la bracket par bascule, puis prise du tube vide (RC.arr → RC.dep) : pose-table.js. Pas comptés à la table
  // ramenés au total d'avant : la parité des pieds, ensuite, ne change pas
  const D_TABLE = 6.6932;
  vidage.table.depart(POSTE_A);
  const PORTAGE = { c: new THREE.Vector3(), th: 0, k: 0, aller: true }, _pT = new THREE.Vector3();
  /** Portage à l'instant T : centre du tube c, angle th (autour de la verticale, 0 : axe x), avancement k (0 → 1). */
  function portage(T) {
    const aller = T < RC.dep, ch = aller ? ALLER : RETOUR;
    const k = aller ? marche(T, RC.bas, RC.arr, MARCHE_PLEIN.r) : marche(T, RC.dep, RC.vide, MARCHE_VIDE.r);
    ch.getPointAt(k, PORTAGE.c);
    ch.getTangentAt(Math.min(0.999, Math.max(0.001, k)), _pT);
    PORTAGE.th = aller ? Math.atan2(_pT.z, -_pT.x) : Math.atan2(-_pT.z, _pT.x); PORTAGE.k = k; PORTAGE.aller = aller;
    return PORTAGE;
  }
  // milieu de la porte ouverte de la clôture : il la regarde en y passant
  const PORTE_M = new THREE.Vector3(-2.99, 1.3, -0.37);
  const MONTANT = new THREE.Vector3(-2.99, 1.2, -0.85); // montant de la porte du côté du tube porté (z −0,85 : bord de l'ouverture)
  // (pas comptés pendant le portage : longueurs du chemin d'avant, pour que la parité des pieds, ensuite, ne change pas)
  const L_ALLER = 4.7473, L_RETOUR = 4.7473;
  const DEMI = Math.PI / 2;
  // Au mât, l'aide-foreur ne marche pas (allure) : chaque pied est posé à une place choisie, l'autre reste au sol (7e
  // vague : un pied par marche, l'autre le rejoint à 0,25 m environ, pieds jamais joints ni croisés). MAT_A : sortie du
  // tube plein (RC.main → RC.bas) ; MAT_R : remise du tube vide (RC.vide → RC.axe). Il se met à l'est du bas du tube, qui
  // passe devant lui, puis suit le tube du côté du mât, à 0,3 m environ de son axe ; il ne passe jamais dessous. Le tube
  // appuyé au mât barre le dessus du plancher secondaire (son dessous est à 1,8 m au plus du dessus) : il ne peut pas
  // descendre avant de l'avoir pivoté. Bout au plancher, tenu des deux mains, le tube suit sa poitrine quand il change de niveau (tubeP).
  // pas : [début (s), durée (s), pied (0 gauche, 1 droit), x, z, orientation (°, 0 : +z, −90 : vers la porte), 1 s'il
  // change de niveau] ; cap du bassin : [instant, °]. Valeurs réglées à l'œil et sur les distances au tube, non validées.
  // (retour : il s'arrête RECUL_R plus loin de la marche, le tube avec lui ; sinon le bout de sa botte droite entrait dedans)
  const P_HR = P_H.clone().setX(P_H.x - RECUL_R);
  const P_AXE = POSTE_T.clone().add(new THREE.Vector3(0, 0, -0.1)); // (POSTE_T + D_VAXE ; nouvelle tige)
  // (vague 7c : 0,8 s par pied sur les marches ; bassin tourné vers ses mains, le bras du bas n'est plus tendu)
  // (5e vague : le haut du tube passe la plaque du mât en 0,35 s de plus ; les pieds et les mains gardent leur avance sur le bas)
  const deA = (u) => RC.main + u, deR = (u) => RC.vide + u, deS = (u) => RC.vSol + u;
  const MAT_A = { t0: RC.main, t1: RC.bas, p0: POSTE_T, p1: P_H, phi: 5.626,
    pieds: [[0.84, 0.45, 26], [0.44, 0.36, -8]],
    pas: [
      // (7e vague) un vrai pas en arrière du pied droit, le gauche se tourne : pieds décalés de 45 cm avant que le bas descende ; il le
      // freine sur ses jambes ; puis trois grands pas (au lieu de cinq petits) le long du tube, jamais les pieds joints
      [deA(0.3), 0.65, 1, 0.42, 0.04, -46], [deA(1.15), 0.6, 0, 0.77, 0.36, -66],
      [deA(4.0), 0.85, 0, 0.2, 0.38, -98], [deA(5.5), 0.95, 1, -0.12, 0.08, -110], [deA(6.95), 0.95, 0, -0.26, 0.41, -116],
      [TM.a0 - 1.24, 0.42, 1, -0.36, 0.09, -120], [TM.a0 - 0.8, 0.4, 0, -0.62, 0.3, -120], [TM.a0 - 0.38, 0.38, 1, -0.58, 0.03, -120],
      [TM.a0 + 0.08, 0.78, 0, -0.94, 0.24, -114, 1], [TM.a0 + 0.98, 0.78, 1, -0.9, -0.03, -114, 1], // sur la marche
      [TM.b0 + 0.08, 0.78, 0, -1.36, 0.12, -114, 1], [TM.b0 + 0.98, 0.78, 1, -1.3, -0.16, -114, 1], // au plancher
      [TM.b1 + 0.03, 0.55, 1, -1.17, -0.56, -108], [TM.b1 + 0.62, 0.55, 0, -1.55, -0.24, -86]],
    cap: [[RC.main, 0], [deA(0.4), -6], [deA(1.2), -36], [deA(2.3), -72], [deA(3.7), -86], [deA(5), -97], [deA(6.5), -108], [deA(8), -118], [TM.a0, -124],
      [TM.a1, -120], [TM.b0, -120], [TM.b1, -116], [TM.b1 + 0.6, -106], [TM.leve - 0.1, -92], [TM.leve + 0.1, -90], [RC.bas, -90]] };
  // Décrochage fini, il se campe : pied gauche devant, vers les tiges, pied droit derrière lui, pointes ouvertes. (6e vague) Un vrai pas
  // toutes les deux tirées (instTir : instant de l'avancement q de la tirée j) : penché vers les tiges, le poids sur le pied gauche, il
  // recule le pied droit de 30 à 35 cm et se laisse aller dessus en tirant ; il le ramène en allant reprendre le tube. Au quatrième coup, le
  // plus dur, le gauche suit. Pour souffler, il rapproche ses pieds ; au dernier coup le droit avance : le bas du tube va sortir.
  // (décrochage, 4e vague : dès l'arrivée il écarte les pieds, le gauche devant, pour pousser de tout le corps ; valeurs non validées)
  const MAT_D = { t0: PO.tube, t1: RC.deg + 1.3, p0: POSTE_T, p1: POSTE_T, phi: MAT_A.phi, pieds: [[0.71, 0.4, 0], [0.54, 0.52, 0]],
    pas: [[PO.tube + 0.04, 0.46, 1, 0.41, 0.28, -14], [PO.tube + 0.5, 0.4, 0, 0.82, 0.46, 18]], cap: [[PO.tube, E_TUBE.capFin / (Math.PI / 180)], [RC.deg + 1.3, 0]] };
  const instTir = (j, q) => RC.decr + ((RC.main - RC.decr) * (DEB_COUP[j] + PAUSE[j] + q * (COUPS[j] - PAUSE[j]))) / DEB_COUP[N_TIR];
  const MAT_T = { t0: RC.deg + 1.3, t1: RC.main, p0: POSTE_T, p1: POSTE_T, phi: MAT_A.phi,
    pieds: [[0.71, 0.42, 0], [0.475, 0.42, 0]],
    pas: [[RC.deg + 1.7, 0.55, 1, 0.3, 0.24, -16],
      [instTir(1, 0.02), 0.55, 1, 0, 0.22, -20], // il recule d'un pas et tire
      [instTir(2, 0) - 0.5, 0.55, 1, 0.3, 0.25, -14],
      [instTir(3, 0.02), 0.55, 1, -0.03, 0.2, -24], [instTir(3, 0.5), 0.5, 0, 0.62, 0.42, 16], // coup dur : les deux pieds reculent
      [instTir(3, 0.93), 0.55, 1, 0.33, 0.3, -12], [instTir(4, 0) - 0.65, 0.55, 0, 0.84, 0.45, 26], // il souffle, puis revient vers les tiges
      [instTir(5, 0.02), 0.55, 1, 0.01, 0.22, -20], [instTir(6, 0) - 0.5, 0.55, 1, 0.29, 0.27, -14],
      [instTir(7, 0.02), 0.55, 1, 0.02, 0.22, -20], [instTir(8, 0) - 0.5, 0.55, 1, 0.32, 0.3, -14], [RC.main - 0.5, 0.45, 1, 0.44, 0.36, -8]],
    cap: [[RC.deg + 1.3, 0], [RC.deg + 2.3, 20], [instTir(3, 0.9), 20], [instTir(4, 0) - 1.6, 6], [instTir(4, 0) - 0.7, 6], [instTir(4, 0), 20], [RC.main - 0.9, 18], [RC.main - 0.1, 0]] };
  // MAT_R : bout posé, il se tourne vers le tube (tube devant sa poitrine, le bas à sa droite) et le garde des DEUX mains tout
  // du long : il monte les marches de côté, le pied droit d'abord, en poussant avec les jambes, puis longe le tube jusqu'au
  // mât. (Avant, il montait de face, le tube contre l'épaule gauche : la main droite ne l'atteignait plus et pendait.)
  const MAT_R = { t0: RC.vide, t1: RC.axe, p0: P_HR, p1: POSTE_T, phi: 4.3,
    pieds: [[-1.47, -0.56, -270], [-1.31, -0.32, -270]],
    pas: [
      [deR(0.02), 0.38, 0, -1.5, -0.46, -254], [deR(0.44), 0.4, 1, -1.29, -0.24, -236], // pieds écartés, puis il pose le bout
      [TM.pose - 0.42, 0.42, 0, -1.54, -0.32, -216], [TM.pose + 0.08, 0.42, 1, -1.2, -0.2, -198], [TM.pose + 0.53, 0.42, 0, -1.4, -0.16, -214], // il se tourne vers le tube
      // (7e vague de gestes) sur chaque marche : le pied droit à plat, le poids passe dessus, le talon gauche se lève et pousse, la jambe droite se
      // tend, le pied gauche rejoint, et il se tient debout avant la suivante
      [TM.rb1 + 0.05, 0.72, 1, -0.88, -0.2, -224, 1], [TM.rb1 + 1.12, 0.78, 0, -1.03, 0, -226, 1],
      [TM.ra1 + 0.05, 0.72, 1, -0.48, -0.03, -218, 1], [TM.ra1 + 1.12, 0.78, 0, -0.62, 0.16, -214, 1], // sur le dessus, de même
      [TM.ra0 + 0.1, 0.45, 1, -0.12, 0.22, -178], [TM.ra0 + 0.62, 0.45, 0, -0.42, 0.24, -180], [TM.ra0 + 1.12, 0.42, 1, 0.04, 0.3, -162],
      // (7e vague de gestes) pieds plantés pendant les levées ; entre elles, il va de côté vers le bout du tube, le dépasse pour le laisser
      // passer devant lui, puis le suit jusqu'aux tiges
      [deS(0.85), 0.5, 1, 0.16, -0.02, -146], [deS(1.42), 0.45, 0, -0.14, 0.24, -134], // (sous le tube qu'il va lever : plus loin, il se penchait de côté, en déséquilibre)
      [deS(2.95), 0.5, 1, 0.5, -0.12, -96], [deS(3.5), 0.45, 0, 0.32, 0.27, -88], [deS(4), 0.5, 1, 0.76, -0.12, -70], [deS(4.55), 0.5, 0, 0.5, 0.25, -72],
      [deS(5.5), 0.5, 0, 0.68, 0.33, -44], [deS(6.2), 0.45, 1, 0.46, 0.12, -34], [deS(6.9), 0.42, 0, 0.77, 0.46, 0], [deS(7.36), 0.42, 1, 0.38, 0.31, -10]],
    // (6e vague) appui : part du poids sur le pied gauche [instant, 0 à 1] ; avant que le pied d'en bas quitte le sol, le bassin est passé
    // au-dessus du pied posé à plat sur la marche. talon : [pied, début, départ du pied] : ce talon se lève en poussant. (valeurs non validées)
    appui: [TM.rb1, TM.ra1].flatMap((a) => [[a - 0.35, 0.5], [a + 0.1, 0.78], [a + 0.6, 0.72], [a + 1.12, 0.45], [a + 1.62, 0.1], [a + 2.1, 0.5]]),
    talon: [[0, TM.rb1 + 0.7, TM.rb1 + 1.12], [0, TM.ra1 + 0.7, TM.ra1 + 1.12]],
    cap: [[RC.vide, -270], [TM.pose - 0.5, -240], [TM.pose + 0.4, -205], [TM.pose + 0.65, -205], [TM.rb1 + 0.2, -218], [TM.rb0, -220], [TM.ra1, -218], [TM.ra0, -206], [TM.ra0 + 0.9, -172], [deS(0.2), -158],
      [deS(1.3), -152], [deS(2), -142], [deS(2.7), -118], [deS(3.4), -96], [deS(4.1), -80], [deS(5.1), -64], [deS(5.9), -58], [deS(6.6), -36], [deS(7.3), -12], [deS(7.9), 0], [RC.axe, 0]] };
  const RAD = Math.PI / 180;
  /** Place du pied i à l'instant t : out { x, z, yaw, y (sol), leve (m) } ; dep : place d'où part le premier pas. */
  function pasPose(M, i, t, dep, out) {
    let x = dep[0], z = dep[1], yaw = dep[2] * RAD;
    out.leve = 0; out.q = -1;
    for (const P of M.pas) {
      if (P[2] !== i || t < P[0]) continue;
      if (t >= P[0] + P[1]) { x = P[3]; z = P[4]; yaw = P[5] * RAD; continue; }
      const q = (t - P[0]) / P[1], y0 = ctx.solA(x, z), y1 = ctx.solA(P[3], P[4]), dy = y1 - y0;
      // marche descendue : il avance d'abord, puis descend ; montée : il lève d'abord, puis avance
      const fh = dy < -0.1 ? lisse(q / 0.7) : dy > 0.1 ? lisse((q - 0.3) / 0.7) : lisse(q), fv = dy < -0.1 ? lisse((q - 0.35) / 0.65) : dy > 0.1 ? lisse(q / 0.65) : lisse(q);
      out.x = mix(x, P[3], fh); out.z = mix(z, P[4], fh); out.yaw = mix(yaw, P[5] * RAD, lisse(q)); out.y = mix(y0, y1, fv);
      out.leve = 0.06 * Math.sin(Math.PI * q); out.q = q;
      return out;
    }
    out.x = x; out.z = z; out.yaw = yaw; out.y = ctx.solA(x, z);
    return out;
  }
  // bassin : au milieu des pieds, porté un peu vers le pied posé pendant chaque pas, lissé ; aux deux bouts, exactement
  // aux places voisines (tirage, portage, tube dans l'axe)
  const DT_MAT = 1 / 60, PORTE_PAS = 0.15; // (part du poids portée vers le pied posé ; valeur non validée)
  /** Moyenne glissante (gaussienne, sig en s) d'une suite de valeurs à DT_MAT. */
  const flou = (V, sig) => {
    const n = V.length, r = Math.ceil((3 * sig) / DT_MAT), R = [];
    for (let j = 0; j < n; j++) { let a = 0, b = 0; for (let k = -r; k <= r; k++) { const g = Math.exp(-0.5 * ((k * DT_MAT) / sig) ** 2); a += g * V[Math.max(0, Math.min(n - 1, j + k))]; b += g; } R.push(a / b); }
    return R;
  };
  function preparerPas(M) {
    const n = Math.round((M.t1 - M.t0) / DT_MAT) + 1, X = [], Y = [], Z = [], C = [], o = [{}, {}];
    for (let j = 0; j < n; j++) {
      const t = M.t0 + ((M.t1 - M.t0) * j) / (n - 1);
      for (let i = 0; i < 2; i++) pasPose(M, i, t, M.pieds[i], o[i]);
      let wA = 0.5, kA = 1; // (part du poids sur le pied gauche)
      if (M.appui) for (let k = 1; k < M.appui.length; k++) { const [a, u] = M.appui[k - 1], [b, v] = M.appui[k]; if (t >= a && t < b) { wA = mix(u, v, lisse((t - a) / (b - a))); kA = u === 0.5 && v === 0.5 ? 1 : 0; } }
      const w = wA + kA * PORTE_PAS * ((o[1].q > 0 ? Math.sin(Math.PI * o[1].q) : 0) - (o[0].q > 0 ? Math.sin(Math.PI * o[0].q) : 0));
      Y.push((o[0].y + o[1].y) / 2);
      X.push(mix(o[1].x, o[0].x, w)); Z.push(mix(o[1].z, o[0].z, w));
      let c = M.cap[M.cap.length - 1][1];
      for (let k = 1; k < M.cap.length; k++) if (t < M.cap[k][0]) { c = mix(M.cap[k - 1][1], M.cap[k][1], (t - M.cap[k - 1][0]) / (M.cap[k][0] - M.cap[k - 1][0])); break; }
      C.push(c * RAD);
    }
    const ancre = (V, a, b) => { const ea = a - V[0], eb = b - V[n - 1]; return V.map((v, j) => v + ea * (1 - lisse((j * DT_MAT) / 0.7)) + eb * (1 - lisse(((n - 1 - j) * DT_MAT) / 0.7))); };
    M.y = flou(Y, 0.13); // (hauteur moyenne des pieds)
    M.n = n; M.x = ancre(flou(X, 0.13), M.p0.x, M.p1.x); M.z = ancre(flou(Z, 0.13), M.p0.z, M.p1.z); M.c = ancre(flou(C, 0.2), M.cap[0][1] * RAD, M.cap[M.cap.length - 1][1] * RAD);
    return M;
  }
  MAT_T.pieds = [MAT_D.pas[1].slice(3), MAT_D.pas[0].slice(3)]; // (il part les pieds là où le décrochage les laisse)
  [MAT_D, MAT_T, MAT_A, MAT_R].forEach(preparerPas);
  // P (tube qui pivote sur son bout, posé au plancher) : le tube suit la poitrine. Il passe à COTE_P du milieu du bassin et, à
  // cette hauteur-là de l'axe, à H_P au-dessus du sol où il se tient ; RETARD_P s après lui : quand il change de niveau, le
  // haut du tube descend ou monte avec lui, les mains restent serrées à leur place (avant : tube figé en l'air, gants fermés
  // qui coulissaient de 1,2 à 1,5 m dessus). Aux deux bouts, il rejoint le tube appuyé au mât (W_ECHELLE) et le tube baissé à
  // la hanche (W_BAS). (valeurs non validées)
  const COTE_P = [0.3, 0.35], H_P = [0.96, 1.13], RETARD_P = 0.12;
  const azP = (w) => Math.atan2(w.z, -w.x), penteP = (w) => Math.asin(w.y);
  for (const [M, ta, tb] of [[MAT_A, RC.sol, TM.leve], [MAT_R, TM.pose, RC.vSol]]) {
    const n = Math.round((tb - ta) / DT_MAT) + 1, AZ = [], PE = [], o = {}, va = { p: new THREE.Vector3(), cap: 0 }, aller = M === MAT_A, cote = COTE_P[aller ? 0 : 1], haut = H_P[aller ? 0 : 1];
    const Y = []; // sol sous le pied posé le plus bas (celui qui le porte)
    for (let j = 0; j < n; j++) { const t = ta + j * DT_MAT; const y = [0, 1].map((i) => { pasPose(M, i, t, M.pieds[i], o); return o.q < 0 ? o.y : 9; }); Y.push(Math.min(...y)); }
    const Yf = flou(Y, 0.22);
    for (let j = 0; j < n; j++) {
      const t = ta + j * DT_MAT, fin = lisse(aller ? (t - TM.b1 + 0.1) / (TM.leve - TM.b1) : 1 - (t - TM.pose) / 1.1), pose = lisse(aller ? 1 - (t - RC.sol) / 1.7 : (t - RC.vSol + 2.3) / 2.2); // (5e vague : le haut du tube sous 1 m/s)
      suivreMat(M, Math.max(ta, t - RETARD_P), va);
      const x = va.p.x - F_SOL.x, z = va.p.z - F_SOL.z, rho = Math.hypot(x, z), a = Math.atan2(z, -x) - Math.asin(cote / rho), p = Math.atan((Yf[Math.max(0, j - Math.round(RETARD_P / DT_MAT))] + haut - F_SOL.y) / Math.sqrt(rho * rho - cote * cote));
      AZ.push(mix(mix(a, azP(W_ECHELLE), pose), azP(W_BAS), fin)); PE.push(mix(mix(Math.min(p, penteP(W_ECHELLE) + LEVE_P), penteP(W_ECHELLE), pose), penteP(W_BAS), fin));
    }
    const bouts = (V) => { const G = flou(V, 0.1), ea = V[0] - G[0], eb = V[n - 1] - G[n - 1]; return G.map((v, j) => v + ea * (1 - lisse((j * DT_MAT) / 0.4)) + eb * (1 - lisse(((n - 1 - j) * DT_MAT) / 0.4))); };
    M.tube = { t0: ta, n, a: bouts(AZ), p: bouts(PE) };
  }
  /** Direction w du tube (du bas vers le haut) pendant P, à l'instant T. */
  function tubeP(M, T, w) {
    const { t0, n, a, p } = M.tube, f = Math.max(0, Math.min(n - 1, (T - t0) / DT_MAT)), i = Math.min(n - 2, Math.floor(f)), k = f - i;
    const az = mix(a[i], a[i + 1], k), pe = mix(p[i], p[i + 1], k) + LEVE_P * Math.sin(Math.PI * borne((azP(W_ECHELLE) - az) / A_LEVE)); // (près du mât, il soulève le haut du tube de la plaque, sinon la tête passait dans le rebord)
    return w.set(-Math.cos(az) * Math.cos(pe), Math.sin(pe), Math.sin(az) * Math.cos(pe));
  }
  function suivreMat(M, t, out) {
    const f = borne((t - M.t0) / (M.t1 - M.t0)) * (M.n - 1), i = Math.min(M.n - 2, Math.floor(f)), k = f - i;
    out.p.set(mix(M.x[i], M.x[i + 1], k), 0, mix(M.z[i], M.z[i + 1], k)); out.cap = mix(M.c[i], M.c[i + 1], k);
  }
  const depMat = [[0, 0, 0], [0, 0, 0]], _pm = {};
  const TALON_LEVE = 0.6, PLANTE_P = [0.13, 0.07]; // rad ; m, plante devant la cheville et sous elle (personnage.js, PLANTE et CHEVILLE − H_PLANTE ; arrondis)
  // Jambe arrière qui pousse pour monter une marche (pas dont la 8e colonne vaut 1) : le talon se lève D_POUSSE s avant le départ du
  // pied, sur la plante, orteils à plat, et le pied se remet à plat au début du pas (A_POUSSE, rad ; PL, HP : cheville → plante et
  // hauteur des orteils, personnage.js). Valeurs non validées.
  const D_POUSSE = 0.42, A_POUSSE = 0.62, PL = 0.138, HP = 0.038;
  function talonLeve(M, i, t, yaw) {
    for (const P of M.pas) {
      if (P[2] !== i || !P[7] || t < P[0] - D_POUSSE || t > P[0] + 0.5 * P[1]) continue;
      const a = A_POUSSE * Math.min(lisse((t - P[0] + D_POUSSE) / D_POUSSE), 1 - lisse((t - P[0]) / (0.5 * P[1]))), av = PL * (1 - Math.cos(a)) + (CHEVILLE - HP) * Math.sin(a), p = pasAide.pieds[i];
      p.x += av * Math.sin(yaw); p.z += av * Math.cos(yaw); p.y += HP + PL * Math.sin(a) + (CHEVILLE - HP) * Math.cos(a) - CHEVILLE;
      pasAide.roule[i] = -a; pasAide.orteils[i] = a;
    }
  }
  /** Pieds et bassin de l'aide-foreur pendant M (au lieu d'allure) ; l'état d'allure est tenu à jour, la marche repart de là. */
  function poserPas(M, t) {
    const suite = matPrec !== null ? matPrec === M && t >= tMatPrec && t - tMatPrec < 0.25 : t - M.t0 < 0.25 && t > tMatPrec && t - tMatPrec < 0.25;
    if (!pasAide._pas) allure(_ta.p, _ta.cap, _ta.d, 0, solA, pasAide, null, 0);
    const S = pasAide._pas, neuf = matPrec !== M;
    if (!suite || neuf) for (let i = 0; i < 2; i++) {
      const Q = S.pieds[i];
      if (suite) { depMat[i][0] = Q.x; depMat[i][1] = Q.z; depMat[i][2] = Q.yaw / RAD; depMat[i][2] -= 360 * Math.round((depMat[i][2] - M.pieds[i][2]) / 360); depMat[i].h = pasAide.pieds[i].y; } else { depMat[i][0] = M.pieds[i][0]; depMat[i][1] = M.pieds[i][1]; depMat[i][2] = M.pieds[i][2]; depMat[i].h = null; }
      depMat[i].r = suite ? pasAide.roule[i] : 0;
    }
    const kr = lisse((t - M.t0) / 0.15); // (pied levé ou incliné à l'arrivée : il se pose)
    if (!pasAide.roule) { pasAide.roule = [0, 0]; pasAide.orteils = [0, 0]; }
    for (let i = 0; i < 2; i++) {
      const o = pasPose(M, i, t, depMat[i], _pm), Q = S.pieds[i];
      let y = o.y + CHEVILLE + o.leve, th = 0;
      for (const [p, a, b] of M.talon || []) if (p === i) th = Math.max(th, TALON_LEVE * (t < b ? lisse((t - a) / (b - a)) : 1 - lisse((t - b) / 0.45)));
      if (th > 0) { // (il pousse sur la plante : la cheville monte et avance un peu)
        const df = PLANTE_P[0] * (1 - Math.cos(th)) + PLANTE_P[1] * Math.sin(th);
        y += PLANTE_P[0] * Math.sin(th) - PLANTE_P[1] * (1 - Math.cos(th)); o.x += Math.sin(o.yaw) * df; o.z += Math.cos(o.yaw) * df;
      }
      if (kr < 1 && depMat[i].h !== null) y = mix(depMat[i].h, y, kr);
      pasAide.pieds[i].set(o.x, y, o.z);
      pasAide.roule[i] = depMat[i].r * (1 - kr) - th; pasAide.orteils[i] = th; pasAide.capPieds[i] = o.yaw;
      if (!th) talonLeve(M, i, t, o.yaw); // (tige neuve : colonne 8 des pas ; tube : M.talon)
      if (pasAide.atterrit) { pasAide.atterrit[i].q = -1; pasAide.atterrit[i].s = -1; pasAide.atterrit[i].qa = 0; }
      Object.assign(Q, { x: o.x, z: o.z, yaw: o.yaw, mode: 0, fini: false, desc: false, ox: 0, oz: 0, oyaw: 0, cx: 0, cz: 0, hs: o.y, hy: y, by0: y, bx: undefined, jx: undefined, pA: undefined, niv: undefined, gele: false, th: 0 });
      // (suivi sans à-coup d'allure, personnage.js : tenu à la place et à la vitesse du pied, la marche repart de là ; sinon
      // les pieds revenaient en une image, de 1 m, là où ils étaient avant M)
      const dt = pasAide.t - S.t, cont = S.t !== null && dt > 0 && dt < 0.25;
      if (dt !== 0) for (const [r, x, y1, z] of [[Q.s, o.x, 0, o.z], [Q.h, 0, y, 0], [Q.r, pasAide.roule[i], 0, 0]]) {
        r.v.set(0, 0, 0);
        if (cont && r.ok) r.v.set(x, y1, z).sub(r.x).divideScalar(dt);
        r.x.set(x, y1, z); r.c.copy(r.x); r.ok = true;
      }
    }
    Object.assign(S, { px: _ta.p.x, pz: _ta.p.z, t: pasAide.t, d: _ta.d, cap: _ta.cap, dd: 0, dcap: 0, virage: 0, arret: 0, rejoint: -1, rapport: 1, phi: M.phi, cont: true });
    pasAide.centre.set(_ta.p.x, 0, _ta.p.z);
    Object.assign(pasAide, { bob: 0, kgenou: 0, bascule: 0, marche: 0, lateral: 0, lacet: 0, ampleur: 0, virage: 0, penteVirage: 0, phase: M.phi + 0.2 * Math.PI });
  }
  // Coups d'œil aux marches (3e vague) : un seul par changement de niveau, au milieu des deux places où il va se poser, de
  // D_OEIL s avant le premier pied jusqu'au second posé : [début, fin, x, z] (avant : un par pied, la tête allait et venait
  // de ±60°). Entre deux marches, le regard va droit de l'une à l'autre. Valeurs non validées.
  const D_OEIL = 0.6;
  for (const M of [MAT_A, MAT_R]) {
    const N = M.pas.filter((P) => P[6]);
    M.marches = [N.slice(0, 2), N.slice(2)].map(([A, B]) => [A[0] - D_OEIL, B[0] + B[1], (A[3] + B[3]) / 2, (A[4] + B[4]) / 2]);
    M.marches[0][1] = M.marches[1][0] + 2 * D_OEIL;
  }
  // Totaux de pas au mât gardés (ceux de ce6000a : 3,456 + 0,9 et 3,728 + 0,84) quand les places changent : les pieds
  // en aval (portage, table, vidage) ne bougent pas ; DPAS_A et DPAS_R en sont déduits
  const PAS_MAT = 4.356, PAS_VMAT = 4.568;
  const pasTubes = () => PAS_MAT + PAS_VMAT + L_ALLER + L_RETOUR + D_TABLE;

  // ------------------------------------------------------------ nouvelle tige : pieds, bassin et pente (RT.prise → RT.axe)
  // Avant, elle suivait le tube vide jusque devant la porte et il montait les marches à reculons, face à elle. Le rack est
  // devant les marches : il se met à l'est de la tige, la porte debout (→ F_SOL), puis monte face à l'arrière du mât, la
  // tige à côté de lui, à sa droite. Le bout mâle reste au plancher ; le haut penche vers le mât à mesure qu'il avance, tenu
  // par ses mains (comme une échelle qu'on appuie). Un pied par marche, l'autre le rejoint.
  // Pieds comptés un à un (pasPose), comme au mât avec les tubes. Valeurs réglées sur les distances à la tige, non validées.
  const X_RK = 0.29, Z_AR = -0.94; // à côté de la tige debout au rack (vers l'est), et à 0,37 m devant elle
  // Le bout mâle monte par poussées (4e vague) : pieds plantés, genoux pliés, les jambes poussent et la tige monte d'une
  // quarantaine de centimètres des deux mains ; puis elle attend, appuyée au bord du mât et tenue d'une main, pendant que
  // l'autre descend reprendre plus bas et qu'il avance un pied. [début, fin (s après RT.sol), s à la fin (sortieMat : 1, bout au
  // plancher ; 0,5, à hauteur de poitrine ; 0,25, au-dessus du mât ; 0, dans l'axe)] ; valeurs non validées.
  // (6e vague : quatre poussées au lieu de cinq ; les deux dernières, de la cuisse au ventre, un arrêt debout, puis du ventre à la
  // poitrine, partent genoux pliés et finissent jambes tendues.)
  const LEVEE_RT = [[0.45, 1.75, 0.8], [1.75, 2.85, 0.79], [2.85, 4.35, 0.66], [4.35, 5.4, 0.65], [5.4, 6.7, 0.552], [6.7, 7.5, 0.545], [7.5, 9.55, 0.25], [9.55, 11.2, 0]];
  /** Avancement s de la tige au mât à l'instant T (1 en RT.sol, 0 en RT.axe : sortieMat). */
  function sTige(T) {
    const u = T - RT.sol;
    let s = 0.9999; // (1 : le tube qui pivote vers la porte, sortieMat)
    for (const [a, b, c] of LEVEE_RT) { if (u <= a) return s; if (u < b) return mix(s, c, lisse((u - a) / (b - a))); s = c; }
    return s;
  }
  // place de la tige à hauteur de ses mains, depuis le milieu du bassin : vers sa droite, vers l'avant, au-dessus de ses
  // semelles (m) ; elle suit sa poitrine avec RETARD_RT s de retard (valeurs non validées)
  const TENUE_RT = [0.3, 0.37, 1.05], RETARD_RT = 0.22;
  const D_PAS_RT = 0.027; // m, pas comptés en plus depuis que le chemin a changé, retirés : les pieds, à la sortie, ne bougent pas
  const MT = [];
  /** Pas comptés avec la tige de rang n (faits une fois) : bassin et cap (preparerPas), pas faits d, pentes u de la tige. */
  function pasTige(n) {
    if (MT[n]) return MT[n];
    const xR = B_RK.x + PAS_RK.x * n, x0 = xR + X_RK, tp = (u) => RT.prise + u, tm = (u) => RT.pied + u, ts = (u) => RT.sol + u;
    // du rack au pied des marches : la place des pieds avance d'autant à chaque pas (4e vague : 6 petits pas)
    const D0 = [[xR + 0.36, -0.81], [xR + 0.47, -1.02]], D1 = [[0.86, -0.87], [0.665, -0.99]], N = 6, d1 = D_PETIT, porte = [];
    for (let i = 0; i < N; i++) {
      const p = i % 2 ? 0 : 1, k = (Math.floor(i / 2) + 1) / (N / 2);
      porte.push([tp(1.5) + i * d1, 0.92 * d1, p, mix(D0[p][0], D1[p][0], k), mix(D0[p][1], D1[p][1], k), mix(p ? 262 : 268, p ? 318 : 322, k * k)]);
    }
    const M = { t0: RT.prise, t1: RT.axe, p0: new THREE.Vector3(x0, 0, Z_AR), p1: P_AXE, phi: MAT_R.phi,
      pieds: [[x0 - 0.1, -0.88, 212], [x0 + 0.1, -1, 205]],
      pas: [
        [tp(0.4), 0.45, 1, D0[1][0], D0[1][1], 236], [tp(0.95), 0.45, 0, D0[0][0], D0[0][1], 250], ...porte,
        // (6e vague : pied à plat sur la marche, une demi-seconde des deux pieds pendant que le poids passe dessus, puis la jambe
        // arrière pousse, talon levé (dernière colonne), et le rejoint)
        [tm(0.4), 0.8, 0, 0.6, -0.55, 330, 1], [tm(1.95), 0.8, 1, 0.385, -0.56, 324, 1, 1], // sur la marche
        [tm(3.35), 0.8, 0, 0.375, -0.1, 324, 1], [tm(4.9), 0.8, 1, 0.155, -0.12, 316, 1, 1], // sur le plancher secondaire
        [ts(-2.6), 0.45, 0, 0.06, 0.32, 300], [ts(-1.9), 0.45, 1, -0.12, 0.09, 268], [ts(-1.1), 0.45, 0, -0.17, 0.47, 244], // il appuie la tige au mât, pieds écartés
        // face à la tige, il va de côté vers son bout mâle pendant qu'elle attend (un pas de chaque pied par changement de prises), le
        // laisse passer devant lui, puis un pas pour le suivre vers l'axe
        [ts(1.8), 0.55, 1, 0.19, 0.05, 264], [ts(2.4), 0.5, 0, 0.06, 0.45, 248], [ts(4.4), 0.55, 1, 0.44, 0, 270], [ts(5), 0.5, 0, 0.3, 0.42, 260],
        [ts(6.5), 0.46, 1, 0.66, -0.04, 292], [ts(6.98), 0.48, 0, 0.62, 0.35, 312], [ts(8.45), 0.5, 1, 0.5, 0.14, 344], [ts(9.02), 0.5, 0, 0.82, 0.45, 372], [ts(9.8), 0.52, 1, 0.42, 0.24, 346]], // pieds écartés pour visser, le gauche devant
      cap: [[RT.prise, 210], [tp(0.9), 232], [tp(1.6), 256], [tp(3), 276], [tp(3.8), 298], [RT.pied, 310], [tm(1.2), 318], [tm(3.5), 322], [RT.monte, 314], [ts(-1.9), 290], [ts(-0.9), 264],
        [ts(-0.3), 256], [ts(1.8), 256], [ts(2.8), 262], [ts(4.4), 264], [ts(5.4), 268], [ts(6.5), 278], [ts(7.3), 292], [ts(8.45), 318], [ts(9.25), 345], [ts(10.05), 358], [RT.axe, 360]] };
    preparerPas(M);
    M.d = [0];
    for (let j = 1; j < M.n; j++) M.d.push(M.d[j - 1] + Math.hypot(M.x[j] - M.x[j - 1], M.z[j] - M.z[j - 1]) + TOUR * Math.abs(M.c[j] - M.c[j - 1]));
    M.d = M.d.map((d) => (d * (M.d.at(-1) - D_PAS_RT)) / M.d.at(-1));
    // pente de la tige, bout au plancher : elle passe par la place de ses mains (TENUE_RT) ; droite au départ, appuyée au mât
    // à la fin (W_ECHELLE)
    M.u = [];
    const Q = new THREE.Vector3(), q = new THREE.Vector3(), o = { p: new THREE.Vector3(), cap: 0 }, m = Math.round((RT.sol - RT.pied) / DT_MAT);
    for (let j = 0; j <= m; j++) {
      const t = RT.pied + ((RT.sol - RT.pied) * j) / m;
      suivreMat(M, t, o);
      const sn = Math.sin(o.cap), cs = Math.cos(o.cap);
      const c = corpsCles(CORPS_RT, t, _cR2), dx = 0.8 * c.x - TENUE_RT[0], dz = 0.8 * c.z + TENUE_RT[1]; // (elle suit aussi le bassin qui passe sur le pied avant : CORPS_RT)
      Q.set(o.p.x + dx * cs + dz * sn, suivreTab(M.y, M, t) + TENUE_RT[2], o.p.z - dx * sn + dz * cs);
      if (j) q.lerp(Q, 1 - Math.exp(-DT_MAT / RETARD_RT)); else q.copy(Q);
      const u = q.clone().sub(F_SOL).normalize();
      M.u.push(u.lerp(U_PORT, 1 - lisse((t - RT.pied) / 2.6)).normalize().lerp(W_ECHELLE, lisse((t - RT.monte + 0.4) / (RT.sol - RT.monte + 0.2))).normalize());
    }
    return (MT[n] = M);
  }
  // Vissage. Il engage le filet debout, les pieds sous lui ; il recule le pied droit pour pousser et tirer ; à l'arrêt (ARRET_VIS, s), le
  // droit revient : il se redresse, la gauche tient la tige, le bras droit pend, il regarde l'alignement ; puis il recule le pied
  // gauche : la suite se fait le pied droit devant. (instVis : instant de l'avancement u du coup j ; valeurs non validées)
  const ARRET_VIS = { lache: [0.3, 0.8], avance: 0.3, recule: 1.72, reprend: [1.75, 2.35] };
  const instVis = (j, u) => RT.engage + (RT.visse - RT.engage) * mix(T_COUPS[j], T_COUPS[j + 1], u);
  const MAT_V = { t0: RT.axe, t1: PO.s2, p0: P_AXE, p1: POSTE_T, phi: MAT_R.phi, pieds: [[0.82, 0.45, 12], [0.42, 0.24, -14]],
    pas: [[RT.engage - 0.2, 0.42, 1, 0.45, 0.4, -8], [instVis(1, 0) - 0.12, 0.5, 1, 0.34, 0.12, -26], [instVis(J_ARRET, 0) + ARRET_VIS.avance, 0.52, 1, 0.46, 0.42, 0],
      [instVis(J_ARRET, 0) + ARRET_VIS.recule, 0.52, 0, 0.78, 0.15, 22], [RT.visse + 0.12, 0.6, 0, 0.82, 0.45, 12]],
    talon: [[1, instVis(1, 0.25), instVis(1, 0.85)], [0, instVis(4, 0), instVis(4, 0.28)], [0, instVis(5, 0.2), instVis(6, 0.2)]], // (le pied arrière pousse sur la plante)
    cap: [[RT.axe, 0], [PO.s2, 0]] };
  preparerPas(MAT_V);
  /** Valeur à l'instant t d'une table faite pour M (une par DT_MAT). */
  function suivreTab(V, M, t) {
    const f = borne((t - M.t0) / (M.t1 - M.t0)) * (M.n - 1), i = Math.min(M.n - 2, Math.floor(f));
    return mix(V[i], V[i + 1], f - i);
  }
  const TOUR = 0.25; // pas faits par radian de cap (m)
  // du poste au rack : par le haut du plancher secondaire, puis les deux marches, jusqu'à côté de la tige de rang n
  const CH_RT = [];
  const cheminRT = (n) => (CH_RT[n] ??= courbe([POSTE_T, new THREE.Vector3(POSTE_T.x + 0.03, 0, -0.05), new THREE.Vector3(POSTE_T.x + 0.16, 0, -0.52), new THREE.Vector3(B_RK.x + X_RK + PAS_RK.x * n, 0, Z_AR)]));
  // Prises sur la tige, du rack au train (m du bout mâle ; gauche, droite) : la main tient sa place sur la tige, puis
  // s'ouvre, se décolle et va à la suivante pendant que l'autre tient (avant, les deux mains fermées glissaient ensemble,
  // jusqu'à 1,1 m/s). [main, début, durée, prise d'arrivée]. Instants et prises cherchés pour garder
  // chaque coude vers 95° et chaque poignet sous l'épaule (valeurs non validées).
  // Sur les marches, les deux mains tiennent pendant que les pieds changent de niveau ; elles se replacent entre les deux (5e
  // vague : la droite aussi dès le premier pied monté, sinon son bras se tendait et tirait le bassin de 20 cm vers la tige).
  // (4e vague : mains à 40 cm ou plus l'une de l'autre, de part et d'autre du point d'équilibre quand il la porte)
  const PRISE_RT = [1.21, 0.95]; // (6e vague : main haute à la poitrine, 1,31 avant, à hauteur du menton)
  const REPRISES = [
    [0, RT.pied - 0.05, 0.45, 1.36], [1, RT.pied + 0.4, 0.45, 1.1], [1, RT.pied + 1.45, 0.42, 1.24], [0, RT.pied + 2.5, 0.45, 1.7], [1, RT.pied + 2.95, 0.4, 1.36], [1, RT.pied + 4.4, 0.42, 1.54], [0, RT.pied + 5.05, 0.5, 2.12], [1, RT.pied + 5.65, 0.45, 1.75], // (sur les marches, il ne change la main haute de place qu'une fois debout : jamais devant la visière)
    [1, RT.sol + 1.75, 0.55, 1.2], [0, RT.sol + 2.2, 0.5, 1.56], [1, RT.sol + 4.35, 0.6, 0.54], [0, RT.sol + 4.75, 0.55, 0.93], [0, RT.sol + 6.6, 0.75, 0.1, 1], // (la gauche passe sous la droite et prend le bout)
  ];
  const _pr = { d: 0, k: 0, croise: 0 };
  function priseRT(i, t) {
    _pr.d = PRISE_RT[i]; _pr.k = 0; _pr.croise = 0;
    for (const [m, t0, dt, d, croise] of REPRISES) {
      if (m !== i) continue;
      const k = (t - t0) / dt;
      if (k <= 0) break;
      _pr.d = mix(_pr.d, d, lisse(k));
      if (k < 1) { _pr.k = Math.sin(Math.PI * k); _pr.croise = croise || 0; }
    }
    return _pr;
  }
  /** Place et cap de l'aide-foreur de RT.dep à RT.prise (tige de rang n). */
  function placeRack(t, n, out) {
    // (il se tourne d'abord, en 1,9 s, puis marche : demi-tour sur place capté, 1,8 à 2,4 s, CMU 69_13 et 69_71)
    const p = out.p, k = marche(t, RT.dep + 0.9, RT.arrive, 0.7), ch = cheminRT(n);
    ch.getPointAt(k, p); p.y = 0;
    ch.getTangentAt(Math.min(0.999, Math.max(0.001, k)), _pT);
    out.cap = mix(Math.atan2(_pT.x, _pT.z), 210 * RAD, lisse((t - RT.arrive + 0.9) / 1.1)) * lisse((t - RT.dep) / 1.9);
    return out;
  }
  const TAB_RT = [];
  /** Pas faits de RT.dep à t (longueur du chemin et quarts de tour), par rang de tige. */
  function pasRack(t, n) {
    const N = Math.ceil((RT.prise - RT.dep) * 30);
    let tab = TAB_RT[n];
    if (!tab) {
      tab = TAB_RT[n] = [0];
      const a = { p: new THREE.Vector3(), cap: 0 }, b = { p: new THREE.Vector3(), cap: 0 };
      placeRack(RT.dep, n, a);
      for (let i = 1; i <= N; i++) {
        placeRack(RT.dep + ((RT.prise - RT.dep) * i) / N, n, b);
        tab.push(tab[i - 1] + a.p.distanceTo(b.p) + TOUR * Math.abs(b.cap - a.cap));
        a.p.copy(b.p); a.cap = b.cap;
      }
    }
    const f = borne((t - RT.dep) / (RT.prise - RT.dep)) * N, i = Math.min(N - 1, Math.floor(f));
    return mix(tab[i], tab[i + 1], f - i);
  }
  /** Pas faits pour toute la tige, du départ du poste au retour au poste. */
  const pasRod = (n) => pasRack(RT.prise, n) + pasTige(n).d.at(-1) + 2 * D_VAXE.length();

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
    let r = ROD_R * tigeAxe(e.t); // (nouvelle tige : elle passe toujours au croisement, il s'écarte à mesure qu'elle arrive)
    // (tige ou tube qui arrive au croisement ou qui en sort : le câble s'écarte et revient en quelques centimètres de
    // course, au lieu de sauter de 2,4 à 2,8 cm d'une image à l'autre)
    r = Math.max(r, ROD_R * (1 - lisse((e.tige - X_CROISE - 0.02) / 0.15)));
    for (const x of tubes) if (x !== null) r = Math.max(r, R_TUBE * Math.min(lisse((x - X_CROISE + 0.18) / 0.15), lisse((X_CROISE + 0.18 - (x - TUBE_L)) / 0.15)));
    return r;
  }
  // Tube hors de l'axe, au mât (3e vague) : le haut du tube appuyé sur la plaque croise le brin tendu entre les deux poulies,
  // à 20 cm sous la poulie avant ; le brin s'écarte de ce qu'il faut pour rester contre le tube, du même côté que lorsque
  // le tube est dans l'axe (avant : il traversait la lance). JEU_C : jour entre les deux (m ; valeur non validée).
  const JEU_C = 0.003, _cU = new THREE.Vector3(), _cW = new THREE.Vector3(), _cE = new THREE.Vector3(), _cB = new THREE.Vector3(), _ec = { y: 0, d: 0 };
  /** Écart du brin tendu pour le tube au mât : point de contact (_ec.y, repère du mât), écart _ec.d (m), sens _cE. */
  function ecartTube(tube) {
    const el = tube.matrix.elements;
    _cB.set(el[12], el[13], el[14]); _cW.set(-el[0], -el[1], -el[2]).normalize().multiplyScalar(TUBE_L).add(_cB).applyMatrix4(MMi);
    _cB.applyMatrix4(MMi); _cW.sub(_cB).normalize(); // (du bas vers le haut du tube)
    _cU.set(T_AV.x - T_AR.x, T_AV.y - T_AR.y, 0);
    const L = _cU.length(); _cU.divideScalar(L);
    _cE.crossVectors(_cU, _cW); const n2 = _cE.lengthSq();
    _cB.set(T_AR.x - _cB.x, T_AR.y - _cB.y, -_cB.z); // (du bas du tube au bas du brin)
    const uw = _cU.dot(_cW), a = _cB.dot(_cU), b = _cB.dot(_cW), l = (uw * b - a) / n2, h = b + uw * l; // (points les plus proches : l sur le brin, h sur le tube)
    _cE.divideScalar(Math.sqrt(n2));
    const bord = lisse((TUBE_L + 0.04 - h) / 0.08) * lisse(l / 0.08) * lisse((L - l) / 0.08);
    // (le tube quitte l'axe ou y revient : le brin garde, puis quitte peu à peu, l'écart qu'il avait autour du tube dans l'axe)
    const ks = 1 - lisse(sMat(e.t) / 0.25);
    _ec.y = mix(T_AR.y + l * _cU.y, AXIS_Y, ks); _ec.d = Math.max((R_TUBE + CABLE_R + 0.002) * ks, Math.max(0, R_TUBE + CABLE_R + JEU_C - _cB.dot(_cE)) * bord);
    return _ec;
  }
  function poserCable(finMonde, tubes) {
    _fin.copy(finMonde).applyMatrix4(MMi);
    let n = 0;
    const pt = (x, y, z) => ptsC[n++].set(x, y, z);
    for (const p of fixe) pt(p.x, p.y, p.z);
    if (!fixe.length) pt(T_AR.x, T_AR.y, 0);
    // tangente commune, écartée vers +z (entre l'axe et le flasque du kit) quand une tige ou le tube y passe
    const r = occupe(tubes), T = e.t, horsAxe = e.etape !== 4 ? null : T >= RC.main && T < TM.leve ? tubePlein : T >= TM.pose && T < RC.axe ? tubeVide : null;
    if (horsAxe && r < 1e-3 && ecartTube(horsAxe).d > 0) {
      for (const [dy, k] of [[-0.14, 0.15], [-0.06, 0.85], [0, 1], [0.06, 0.85], [0.14, 0.15]]) {
        const y = Math.max(T_AR.y, Math.min(T_AV.y, _ec.y + dy)), kk = (y - T_AR.y) / (T_AV.y - T_AR.y);
        pt(mix(T_AR.x, T_AV.x, kk), y, 0).addScaledVector(_cE, k * _ec.d);
      }
    } else {
      const dz = r + (CABLE_R + 0.002) * Math.min(1, r / 0.01);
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
    poserTiges(T);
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
    poserTete(0, verrousReplies(T));
    poserTete(1, 0);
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
      if (T < RC.bas) sortieMat(sMat(T), bout, _rc, _rq, false, T);
      else if (T < RC.arr) { const P = portage(T); _rc.copy(P.c); _rq.setFromAxisAngle(HAUT, P.th); } // contre la hanche
      else vidage.table.pose(vidage.table.sPlein(T - RC.arr), _rc, _rq); // basculé, enfilé dans le Y, lance montée sur la caisse
      tubeEn(tubePlein, _rc, _rq);
    }
    if (tubePlein.visible) recupVu.tube = tubePlein;
    if (T < RC.enfile) {
      tubeVide.visible = true;
      if (T < RC.dep) tubeEn(tubeVide, vidage.table.pose(T < RC.arr ? -1 : vidage.table.sVide(T - RC.arr), _rc, _rq), _rq); // sur la caisse, puis soulevé (pose-table.js)
      else if (T < RC.vide) { const P = portage(T); tubeEn(tubeVide, P.c, _rq.setFromAxisAngle(HAUT, P.th)); }
      else if (T < RC.axe) { sortieMat(sMat(T), bout, _rc, _rq, true, T); tubeEn(tubeVide, _rc, _rq); }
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
  const L_TIR = 0.1044; // pas comptés au tirage, gardés (les pieds en aval ne bougent pas)
  const _ad = new THREE.Vector3(), _ac = new THREE.Vector3(), _aq = new THREE.Vector3(), _aa = new THREE.Vector3(), _af = new THREE.Vector3(),
    _ag = new THREE.Vector3(), _ah = new THREE.Vector3(), _ap = new THREE.Vector3(), _ah2 = new THREE.Vector3(), _aL = new THREE.Vector3(),
    _aDir = new THREE.Vector3(), _aR = new THREE.Vector3(), _aOv = new THREE.Vector3(), _aG2 = new THREE.Vector3(),
    _aP = new THREE.Vector3(), _aL2 = new THREE.Vector3();
  const epA = [new THREE.Vector3(), new THREE.Vector3()];
  const pasAide = { pieds: [new THREE.Vector3(), new THREE.Vector3()], centre: new THREE.Vector3(), bob: 0, phase: 0, ampleur: 0 };
  const mainsA = [new THREE.Vector3(), new THREE.Vector3()];
  const regardA = new THREE.Vector3();
  const prisesA = [0, 1].map(() => ({ point: new THREE.Vector3(), axe: new THREE.Vector3() }));
  const COTES_MAT = [-1, 1];
  const prisesT = [0, 1].map(() => ({ point: new THREE.Vector3(), axe: new THREE.Vector3(), doigts: new THREE.Vector3(), biais: 0, part: 0 })); // (à la table : pose-table.js)
  const poseAide = { pieds: pasAide.pieds, centre: pasAide.centre, cap: 0, bob: 0, mains: [null, null], poids: [1, 1], prises: [null, null], serre: [1, 1], regard: regardA, balance: pasAide, souffle: 0, plie: 0, penchePlus: 0 };

  // Passage de l'étape 5 au vidage (comme la STM-1500, e.dVid et PIED_VID) : pas faits (dVid)
  // continués, pied qui part le premier fixé (premierPas) ; sans cela les pieds sautaient au départ (12 à 13 cm)
  // (étape 5 : mêmes pas à chaque cycle, quel que soit le chemin fait avant : PIED_E5)
  const PIED_VID = 1, PIED_DEP = 0, PIED_E5 = 1, PIED_SORT = 0; // (sortie, tige vissée : le pied gauche d'abord, sinon le pied droit entrait de 4,6 cm dans la marche)
  let matPrec = null, tMatPrec = 0;
  let dVid = 0, vidPrec = false, dPrec = null, tDepPrec = null;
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
      if (t < MAT_T.t0) { suivreMat(MAT_D, t, out); out.d = d; } else { suivreMat(MAT_T, t, out); out.d = d + 2 * L_TIR * lisse((t - MAT_T.t0) / 1.2); }
      return out;
    }
    d += 2 * L_TIR;
    if (t < RC.bas) {
      suivreMat(MAT_A, t, out); out.d = d + PAS_MAT * lisse((t - RC.main) / (RC.bas - RC.main));
      return out;
    }
    d += PAS_MAT;
    if (t < RC.arr) { // porte le tube plein contre la hanche droite jusque devant le coffre, face à son chemin
      const P = portage(t); auMat(P, porteur(P.c, p, P.th));
      out.cap = -DEMI + P.th; out.d = d + L_ALLER * P.k;
      return out;
    }
    d += L_ALLER;
    const tab = vidage.table, uT = t - RC.arr;
    if (t < RC.dep) { // à la table : pose par bascule, puis le tube vide, pris et tourné vers la porte (pose-table.js)
      tab.placePlein(uT, POSTE_A, out); out.d = d + tab.pas('plein', uT, D_TABLE);
      out.cap = -Math.PI + Math.atan2(Math.sin(out.cap + Math.PI), Math.cos(out.cap + Math.PI)); // (de −π/2 à −3π/2, sans saut d'un tour)
      return out;
    }
    d += D_TABLE;
    if (t < RC.vide) { // rapporte le tube vide contre la hanche gauche jusqu'au mât, face à son chemin
      const P = portage(t); auMat(P, porteur(P.c, p, P.th));
      out.cap = -3 * DEMI + P.th; out.d = d + L_RETOUR * P.k;
      return out;
    }
    d += L_RETOUR;
    if (t < RC.axe) {
      suivreMat(MAT_R, t, out); out.d = d + (PAS_VMAT + D_VAXE.length()) * lisse((t - RC.vide) / (RC.axe - RC.vide));
      return out;
    }
    d += PAS_VMAT;
    const enAxe = (a, b2) => {
      k = lisse((t - a) / (b2 - a));
      p.copy(POSTE_T).addScaledVector(D_VAXE, 1 - k); out.cap = 0; out.d = d + D_VAXE.length() * (1 + k);
      return out;
    };
    // (tube vide : arrivé près des tiges, il l'engage sans bouger les pieds ; pas comptés gardés, les pieds en aval ne changent pas)
    if (t < RT.dep) { enAxe(RC.axe, RC.enfile); p.copy(POSTE_T); return out; }
    d += 2 * D_VAXE.length();
    const n = rangT();
    if (t < RT.prise) { placeRack(t, n, out); out.d = d + pasRack(t, n); return out; } // nouvelle tige : il descend au rack
    d += pasRack(RT.prise, n);
    if (t < RT.axe) { const M = pasTige(n); suivreMat(M, t, out); out.d = d + suivreTab(M.d, M, t); return out; } // il la porte, monte les marches, la met dans l'axe
    d += pasTige(n).d.at(-1);
    enAxe(RT.axe, RT.engage + 1); suivreMat(MAT_V, t, out); // (pas comptés : ceux d'enAxe)
    return out;
  }
  // Corps appris (corps-appris.js) : il vaut pour un geste fait pieds posés. Pendant un pas, il lisait le pied levé comme un
  // pied posé sur une marche et jetait le bassin de 20 à 30 cm d'un côté puis de l'autre (2,5 m/s ; vraies personnes captées
  // en pas de côté : 0,9 m/s au plus, CMU 83). Sa part s'efface pendant que l'aide-foreur marche ou tourne (pas faits dans
  // les 0,6 s autour de t : PAS_LIBRE m, valeur non validée) ; la marche (allure) mène alors le bassin.
  const PAS_LIBRE = 0.2, _pL = { p: new THREE.Vector3(), cap: 0, d: 0, kv: 0, b: enc.etat() };
  const partApprise = (t) => { const d = trajetAide(t + 0.3, _pL).d; return 1 - lisse((d - trajetAide(Math.max(0, t - 0.3), _pL).d) / PAS_LIBRE); };
  // (4e vague) Levée du bout mâle : pas et poussées s'enchaînent ; la part du corps appris, qui montait et tombait à chaque pas
  // (bassin jusqu'à 1,4 m/s), y reste fixe et CORPS_RT mène le geste (valeur non validée).
  const APPRIS_RT = 0.3;
  // (5e vague : jusqu'au bout du vissage ; et quand il porte la tige debout, jamais plus que cette part : le corps appris le penchait
  // vers sa main basse, le casque contre la tige)
  const partLevee = (t) => {
    const p = partApprise(t);
    return mix(mix(p, Math.min(p, APPRIS_RT), Math.min(lisse((t - RT.arrive + 0.5) / 0.6), 1 - lisse((t - RT.sol) / 1))), APPRIS_RT, Math.min(lisse((t - RT.sol - 0.1) / 0.9), 1 - lisse((t - RT.visse) / 0.8)));
  };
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
    _rO.set(el[12], el[13], el[14]); _rX.set(el[0], el[1], el[2]).normalize().multiplyScalar(-lon(tube));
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
  const PORTEE_VIS = 0.3; // part gardée pendant le vissage : son va-et-vient d'un pied sur l'autre vient de CORPS_RT (valeur non validée)
  function porteeMat(t) {
    if (e.etape !== 4 || !_ta.b.dedans) return 0;
    if (t > RC.main && t < RC.couche) return Math.min(lisse((t - RC.main) / 0.3), 1 - lisse((t - TM.b1) / 0.4));
    if (t > TM.rb1 && t < RT.dep) return Math.min(lisse((t - TM.rb1) / 0.4), 1 - lisse((t - RT.dep + 0.3) / 0.3));
    // (nouvelle tige, de même, sauf quand il monte sur la marche : les pieds bougent, le bassin partait par à-coups)
    if (t > RT.monte && t < PO.s2) return Math.min(lisse((t - RT.monte) / 0.4), 1 - lisse((t - PO.s2 + 0.3) / 0.3), Math.max(1 - lisse((t - RT.sol - 0.5) / 0.6), lisse((t - RT.sol - 7.5) / 0.8) * (1 - (1 - PORTEE_VIS) * lisse((t - RT.axe + 0.2) / 0.6))));
    return 0;
  }
  function pres(tube, q, out) {
    const el = tube.matrix.elements;
    _pA.set(el[12], el[13], el[14]);
    _pF.set(el[0], el[1], el[2]).normalize();
    const s = Math.max(0.1, Math.min(TUBE_L - 0.1, -_pD.subVectors(q, _pA).dot(_pF)));
    return out.copy(_pA).addScaledVector(_pF, -s);
  }
  /** Part des prises du portage au mât : elles sont prises avant de soulever le bout, gardées jusqu'à ce qu'il soit posé. */
  function prisesHanche(t) {
    if (t >= TM.leve - 0.95 && t < RC.bas) return lisse((t - TM.leve + 0.95) / 0.95);
    if (t >= RC.vide && t < TM.rb1) return 1 - lisse((t - TM.pose + 1) / 1.3); // (le bout descend devant lui : la main droite remonte le tube à mesure, sinon son bras se tend)
    return 0;
  }
  /** Part des bras naturels (coudes près du corps) au mât, du décrochage au tube vide engagé. */
  function brasMat(t) {
    if (e.etape !== 4 || !_ta.b.dedans) return 0;
    if (t < RC.bas) return lisse((t - PO.tube) / 0.8);
    if (t >= RC.vide && t < PO.s2) return 1 - lisse((t - RC.enfile + 0.8) / 0.8);
    return 0;
  }
  /** Genoux pliés (0 → 1) au mât : au plus bas quand le bout quitte le plancher (tube plein) ou s'y pose (tube vide). */
  function baisseAide(t) {
    if (e.etape !== 4 || !_ta.b.dedans) return 0;
    if (!((t >= RC.sol && t < RC.bas) || (t >= RC.vide && t < RC.vSol))) return 0;
    // genoux pliés, dos droit : il descend pendant que le tube baisse, puis pousse avec les jambes (à rebours au retour)
    const s = sMat(t);
    const bp = t < RC.bas ? BS_P : 0; // (tube vide : debout entre deux marches)
    if (s <= S_B1) return bp * lisse((s - 1) / 0.2);
    if (s >= 3 && t < RC.bas) { const u = t - TM.leve + 0.1, [A, B] = LEVE_2; return 1 - 0.3 * essaiK(u) - 0.8 * lisse((u - A[0]) / (A[1] - A[0])) - 0.2 * lisse((u - B[0]) / (B[1] - B[0] + 0.1)); } // (les jambes partent 0,1 s avant le tube)
    return s < 3 ? mix(bp, 1, lisse((s - S_B1 - 0.08) / (3 - S_B1 - 0.08))) : 1 - lisse(s - 3); // (0,08 : le tube baisse d'abord, il le suit ; valeur non validée)
  }
  /** Genoux qui plient (m) pendant que le bas du tube plein descend le long de sa hanche (S). Valeurs non validées. */
  // (7e vague : un pli à chaque temps, DESC ; entre les deux, il se redresse)
  const descenteS = (t) => {
    if (e.etape !== 4 || t < RC.main || t > RC.dresse) return 0;
    const u = t - RC.main, D = DESC;
    return 0.12 * Math.min(lisse((u - D.pose - 0.3) / (D.taille - D.pose - 0.3)), 1 - lisse((u - D.taille - 0.1) / 0.85)) + 0.11 * Math.min(lisse((u - D.repart - 0.4) / 2.8), 1 - lisse((u - D.sol - 0.05) / 1.1));
  };
  // tube vide, marches montées de côté : il s'arme (genoux pliés, buste vers le tube) avant chaque marche, puis pousse avec les
  // jambes, le tube monte avec lui. [m de genoux pliés, rad de tronc] ; valeurs non validées.
  const ARME_R = [0.012, 0.08];
  function armeMarche(t) {
    if (e.etape !== 4 || t < RC.vide || t > RC.vSol) return 0;
    let k = 0;
    for (const a of [TM.rb1, TM.ra1]) k = Math.max(k, Math.min(lisse((t - a + 0.4) / 0.4), 1 - lisse((t - a - 0.3) / 0.7)));
    return k;
  }
  // (le tronc se penche avant que les genoux finissent de plier et se redresse en dernier, comme capté en levant une
  // caisse, 115_06 à 08 : 20 à 28° au plus bas, 6° une fois debout ; ici 16° avec le tube plein)
  const PLIE = 0.14, PLIE_A = 0.27, PENCHE = 0.28, PENCHE_V = 0.19, BS_P = 0.15; // (PLIE_A : tube plein, le bassin descend au tube ; valeurs non validées)
  // nouvelle tige : torsion du tronc au plus (rad, 12° ; valeur non validée)
  const TORS_RT = 0.21, PENCHE_RT = 0.3, PENCHE_PORT = 0.08; // (PENCHE_RT : penché du tronc au plus, rad, 17° ; PENCHE_PORT : de même quand il porte la tige debout, sinon le casque touchait la tige)
  // Au mât sous charge, les pas comptés portent déjà le poids d'un pied à l'autre (MAT_A, MAT_R) : le corps appris, appris
  // pieds posés, le refaisait par-dessus et le bassin sautait (accélération 4,7 m/s² contre 2,2 à 2,9 maintenant ; captée en
  // travaillant pieds en mouvement : 1,4 à 3,3). Il n'y garde que APPRIS_PAS de sa part. TOR_MAT : torsion du tronc vers les mains
  // au plus (rad) : il tourne avec les pieds. Valeurs non validées.
  const APPRIS_PAS = 0.4, TOR_MAT = 0.17;
  /** Part des pas comptés au mât sous charge (0 → 1) : sortie du tube plein (MAT_A), remise du tube vide (MAT_R). */
  function auMatPas(t) {
    if (e.etape !== 4 || !_ta.b.dedans) return 0;
    if (t < RC.main) return lisse((t - RC.decr + 0.7) / 0.7); // (tirage : CORPS_T mène le bassin, les pieds se replacent)
    if (t < RC.dep) return 1 - lisse((t - RC.bas + 0.6) / 0.6);
    return Math.min(lisse((t - RC.vide + 0.8) / 0.6), 1 - lisse((t - RC.axe + 0.5) / 0.5)); // (dès le dernier pas de la marche : il arrive sans se balancer)
  }
  // portage à la hanche : prises, corps et balancement du tube dans portage-hanche.js
  const balanceTube = creerBalancement(TUBE_L);
  const _hW = [new THREE.Vector3(), new THREE.Vector3()], _hP = [new THREE.Vector3(), new THREE.Vector3()], _hG = new THREE.Vector3();
  const L_BRAS = 0.267, ANGLE_MAIN = 0.65; // m, bras et avant-bras (mesurés) ; rad, main et ligne poignet → axe tenu (PHI, personnage.js)
  const CENTRE_VIS = [-0.12, -0.32]; // rad, milieu du coup de chaque main (gauche, droite) : le poignet plie autant d'un côté que de l'autre (réglé sur la pose mesurée, non validé)

  const MAIN_MAT = new THREE.Vector3(0.42, 1.768, 0.89), T_POSEE = RC.enfile - 1.05; // main droite posée sur le longeron du mât (dessus relevé : y 1,77 à x 0,42) ; instant où elle y va
  const ENG = [0.22, 0.72]; // m, prises (gauche, droite) derrière le bas du tube vide remis dans les tiges (valeurs non validées)
  // Au mât : une main serrée à la même place du tube pendant que l'autre, desserrée, change de prise ; jamais les deux à la
  // fois. [main (0 gauche, 1 droite), début (s), durée (s), prise (m du bas du tube), 1 si elle passe sous l'autre,
  // 3 si elle glisse sans quitter le tube, 2 si elle revient d'abord vers la poitrine : le tube porté sous le bras gauche passe devant ce bras]. PRISES_A :
  // sortie du tube plein, du bas du tube aux prises de la hanche ; PRISES_R : remise du tube vide, à rebours. Prises choisies
  // sur la portée des bras (coude 80 à 130°, poignet sous l'épaule), non validées.
  // (6e vague : la droite au bas du tube, contre la hanche, la gauche 45 cm plus haut, devant la poitrine ; le bas descend, elles
  // remontent le tube l'une après l'autre, sans se croiser)
  // (7e vague : le bas du tube tenu à deux mains jusqu'à la hanche ; à l'arrêt, puis pendant qu'il le freine, une main après l'autre remonte sans
  // quitter le tube, à peine desserrée, 3 : elle glisse)
  const PRISES_A = [[0, deA(3.78), 0.42, 0.98, 3], [1, deA(4.2), 0.4, 0.66, 3], [0, deA(5.75), 0.45, 1.42, 3], [1, deA(6.25), 0.45, 1.2, 3],
    [0, deA(6.8), 0.45, 2.12, 3], [1, deA(7.3), 0.45, TUBE_L / 2 + PORT.cote.av, 3],
    [0, TM.b0, 0.4, TUBE_L / 2 + PORT.devant.av],
    // au plancher : mains écartées de part et d'autre du point d'équilibre ; après l'essai, la droite recule (62 cm entre les mains) ; debout, les prises du portage
    [1, TM.b1 + 0.62, 0.45, 1.86], [1, TM.leve + 0.95, 0.42, 1.64], [1, RC.bas - 0.44, 0.42, TUBE_L / 2 + PORT.cote.av]];
  const PRISES_R = [[1, RC.vide + 0.02, 0.42, 1.67], [0, TM.pose + 0.2, 0.6, 2.12, 2], [1, TM.pose + 0.85, 0.4, 1.75],
    // (7e vague de gestes : mains à 30 à 45 cm l'une de l'autre pendant les levées (plus loin, le bras ne porte plus) ; elles ne changent de place que tube arrêté, l'une après
    // l'autre : la droite va plus loin sur le tube, qu'elle porte, la gauche vient au bout, qu'elle guide)
    [1, deS(-0.45), 0.42, 1.45], [0, deS(-0.08), 0.4, 1.8], [1, deS(1.5), 0.42, 0.7], [0, deS(1.84), 0.4, 1.2],
    [1, deS(3.3), 0.45, 0.35], [0, deS(3.66), 0.42, 0.68], [1, deS(5.02), 0.42, 0.62], [0, deS(5.36), 0.45, 0.14, 1], [1, deS(6.95), 0.4, ENG[1]], [0, deS(7.28), 0.36, ENG[0]]];
  const _pm2 = { d: 0, k: 0, croise: 0 };
  const TETE_LIBRE = 0.3, TETE_MAX = 0.58; // rad (17 et 33°) : au mât, la tête suit le regard jusqu'à l'un, sans passer l'autre (les yeux font le reste)
  /** Prise de la main i au mât à l'instant t (table P, première prise d0) : d (m du bas du tube), k (0 → 1 → 0 : main
   *  ouverte, en route), croise (elle passe sous l'autre). */
  function priseMat(P, i, t, d0) {
    _pm2.d = d0; _pm2.k = _pm2.croise = 0;
    for (const [m, t0, dt, d, croise] of P) {
      if (m !== i) continue;
      const k = (t - t0) / dt;
      if (k <= 0) break;
      _pm2.d = mix(_pm2.d, d, lisse(k));
      if (k < 1) { _pm2.k = Math.sin(Math.PI * k); _pm2.croise = croise || 0; }
    }
    return _pm2;
  }
  // Tirage (6e vague) : tout le corps tire, dans l'axe du tube. Il se penche vers les tiges, genou gauche plié, et prend le tube loin ; puis
  // le bassin recule de 20 à 33 cm sur la jambe droite, le tronc se renverse à l'opposé (10 à 15° de part et d'autre), l'épaule de la main qui
  // tire recule avec lui ; les bras ne font que suivre. X_TIR : bassin (m, x du monde) à la prise (Q_CORPS[0]) et à la fin de la tirée
  // (Q_CORPS[1]). Bassin sous 45 cm/s (corps.sh). Mêmes colonnes que DECR, sauf x (monde) et z (m vers le tube). Valeurs non validées.
  const X_TIR = [[0.63, 0.45], [0.59, 0.33], [0.6, 0.42], [0.59, 0.3], [0.65, 0.45], [0.6, 0.33], [0.6, 0.42], [0.59, 0.34], [0.61, 0.47]];
  const Q_CORPS = [0.06, 0.66], Z_TIR = 0.45, CORPS_T = [[RC.decr - 0.35, POSTE_T.x, 0, 0.01, 0, 0, 0]], C_TIR = 0.12;
  X_TIR.forEach(([x0, x1], j) => {
    const m = j % 2 ? -1 : 1, dur = [0.9, 1.05, 0.85, 1.2, 1, 1.05, 0.85, 1.05, 0.8][j]; // (m : l'épaule de la main qui tire recule ; dur : ampleur du tronc)
    if (j === J_SOUFFLE) CORPS_T.push([instTir(j, 0) - 2.2, 0.53, -0.02, 0.005, 0, 0, -0.05], [instTir(j, 0) - 1.05, 0.52, 0.0, 0.05, 0.03, 0, 0.14], [instTir(j, 0) - 0.6, 0.53, 0, 0.045, 0.03, 0, 0.12]); // debout sous ses mains, il inspire, puis souffle : genoux relâchés, épaules et tête qui descendent
    CORPS_T.push([instTir(j, Q_CORPS[0]), x0, 0.03, 0.05, 0.2 * dur, -0.1 * m, 0.16 * dur], [instTir(j, 0.4), mix(x0, x1, 0.62), 0, 0.055, -0.04 * dur, 0.1 * m, 0.04], [instTir(j, Q_CORPS[1]), x1, -0.03, 0.03, -0.22 * dur, 0.2 * m, -0.04]);
  });
  CORPS_T.push([RC.main, POSTE_T.x, 0, 0, 0, 0, 0]);
  const _cT = { x: 0, z: 0, plie: 0, lat: 0, tourne: 0, cap: 0, penche: 0, w: 0 };
  /** Corps du tirage à l'instant t ; w : sa part (0 → 1). */
  function corpsTir(t) {
    const w = _cT.w = e.etape !== 4 || t >= RC.main ? 0 : Math.min(lisse((t - RC.decr + 0.7) / 0.7), 1 - lisse((t - RC.main + 0.5) / 0.5));
    if (w <= 0) { _cT.x = _cT.z = _cT.plie = _cT.lat = _cT.tourne = _cT.cap = _cT.penche = 0; return _cT; }
    corpsCles(CORPS_T, t, _cT);
    _cT.cap = w * C_TIR * (2 * borne((_cT.x - 0.36) / 0.24) - 1);
    for (const k of ['z', 'plie', 'lat', 'tourne', 'penche']) _cT[k] *= w;
    return _cT;
  }
  // Décrochage (4e vague : le corps entier pousse). Il s'arme (poids sur le pied droit, derrière, genoux pliés, épaule droite
  // reculée), pousse le manchon en passant sur le pied gauche : le bassin part avant la main et finit avant elle, les jambes se
  // tendent ; il retient le tube qui glisse, monte avec l'overshot, le laisse, puis va écarter les pieds (MAT_T).
  // Corps qui mène le geste, instant par instant : [t, bassin vers sa gauche (m), vers l'avant (m), genoux pliés (m), tronc
  // incliné vers sa gauche, tourné vers sa gauche, penché (rad)] ; entre deux lignes, départ et arrivée doux. Non validées.
  const DECR = [[RC.saisit - 0.75, 0, 0, 0, 0, 0, 0.05], [RC.man0 - 0.06, -0.045, -0.03, 0.065, -0.03, -0.13, 0.17], [RC.man - 0.1, 0.08, 0.035, 0.004, 0.05, 0.13, 0.12],
    [RC.man + 0.12, 0.07, 0.03, 0.008, 0.04, 0.1, 0.12], [RC.deg + 0.02, -0.05, -0.05, 0.06, -0.03, -0.08, 0.22], [RC.deg + 0.75, 0.04, 0.04, 0, 0.03, 0.06, 0.05], [RC.deg + 1.5, 0, 0, 0.02, 0, 0, 0.08], [RC.decr, 0, 0, 0, 0, 0, 0]];
  // Tube vide engagé dans les tiges (6e vague) : il s'arme sur le pied droit, tronc à l'opposé des tiges, puis pousse de tout le corps dans
  // l'axe du tube, du pied droit sur le gauche ; il lâche, se redresse et recule le bassin. Mêmes colonnes que DECR ; valeurs non validées.
  // (7e vague de gestes) avant, les levées du bas du tube : il se baisse sur ses genoux, le tronc un peu penché, prend le tube bas, pousse des
  // jambes et finit debout ; il se penche vers le bout pour le laisser passer, puis le suit et se redresse pour viser.
  const CORPS_E = [[deS(-0.45), 0, 0, 0, 0, 0, 0], [deS(0.3), -0.06, -0.06, 0.1, 0, 0, 0.2], [deS(1.25), 0, 0, 0, 0, 0, 0.02], [deS(2.05), 0, 0.03, 0.13, 0, 0, 0.24], [deS(3.2), 0, 0, 0, 0, 0, 0],
    [deS(3.25), 0, 0, 0, 0, 0, 0.02], [deS(3.75), 0, 0, 0.08, 0, 0, 0.16], [deS(4), 0, 0, 0.09, 0, 0, 0.16], [deS(4.7), 0.02, -0.11, 0.01, 0, 0, 0.08], [deS(5.3), 0.02, -0.11, 0, 0, 0, 0.04], [deS(5.9), 0, 0, 0.03, 0, 0, 0.08], [deS(7), 0, 0, 0, 0, 0, 0], [RC.axe - 0.9, 0, 0, 0, 0, 0, 0.02], [RC.axe + 0.05, -0.13, 0, 0.05, -0.12, -0.14, 0.04], [RC.axe + 1.4, 0.13, 0.03, 0.03, 0.2, 0.14, 0.16],
    [RC.axe + 1.75, 0.11, 0.02, 0.02, 0.14, 0.06, 0.1], [RC.enfile - 0.35, -0.02, -0.05, 0, 0, 0, 0], [RT.dep + 0.5, 0, 0, 0, 0, 0, 0]];
  const _cC = { x: 0, z: 0, plie: 0, lat: 0, tourne: 0, penche: 0 };
  /** Corps à l'instant t d'après les lignes L (comme DECR). */
  function corpsCles(L, t, out) {
    let n = 1;
    while (n < L.length - 1 && t > L[n][0]) n++;
    const A = L[n - 1], B = L[n], k = lisse((t - A[0]) / (B[0] - A[0]));
    out.x = mix(A[1], B[1], k); out.z = mix(A[2], B[2], k); out.plie = mix(A[3], B[3], k); out.lat = mix(A[4], B[4], k); out.tourne = mix(A[5], B[5], k); out.penche = mix(A[6], B[6], k);
    return out;
  }
  // Nouvelle tige (4e vague). Au rack : il s'accroupit un peu, prend la tige, pousse avec les jambes, puis la porte contre lui,
  // tronc à l'opposé. Il la pose en pliant les genoux. Au mât : chaque poussée de LEVEE_RT part des genoux pliés et finit
  // jambes presque tendues, tronc redressé. Vissage : voir VIS_AV. Mêmes colonnes que DECR ; valeurs non validées.
  // (6e vague : dos plus droit devant la tige debout, le visage à plus de 30 cm d'elle ; sur les marches, le bassin passe au-dessus du
  // pied avant avant que la jambe arrière pousse ; au mât, il descend de 13 à 15 cm sur ses genoux et remonte avec la tige.)
  const CORPS_RT = [[RT.arrive - 0.4, 0, 0, 0, 0, 0, 0], [RT.prise - 0.05, 0, -0.04, 0.12, 0.02, 0, 0.02], [RT.prise + 0.2, 0, -0.05, 0.12, 0.03, 0, 0.01], [RT.prise + 1.0, 0.01, -0.05, 0.008, 0.1, 0, -0.02],
    [RT.tire + 0.2, 0.02, -0.04, 0.03, 0.12, 0, -0.02], [RT.pied - 0.75, 0.02, -0.04, 0.025, 0.12, 0, -0.02], [RT.pied - 0.02, 0.02, -0.02, 0.1, 0.1, 0, 0.03], [RT.pied + 0.35, 0, 0, 0.01, 0.06, 0, 0.02]];
  for (const u of [0.4, 3.35]) CORPS_RT.push([RT.pied + u + 0.2, -0.05, -0.02, 0.01, 0.05, 0, 0.02], [RT.pied + u + 0.8, 0, 0.04, 0.02, 0.05, 0, 0.07], // (poids sur la jambe arrière, pied avant posé à plat
    [RT.pied + u + 1.55, 0.03, 0.17, 0.045, 0.05, 0, 0.22], [RT.pied + u + 2.2, 0.02, 0.05, 0, 0.05, 0, 0.05], [RT.pied + u + 2.6, 0, 0, 0.004, 0.04, 0, 0.02]); // puis dessus ; il pousse ; debout)
  for (const [u, x, av, plie, penche] of [[-0.5, 0, 0, 0.015, 0.02], [0.4, -0.06, 0.03, 0.13, 0.19], [1.6, 0.05, -0.03, 0, 0.01], [2.3, 0, 0, 0.03, 0.06], [2.9, -0.05, 0.03, 0.13, 0.19], [4.2, 0.05, -0.03, 0, 0.01], [4.9, 0, 0, 0.03, 0.06],
    [5.5, -0.05, 0.03, 0.13, 0.19], [6.5, 0.05, -0.03, 0, 0], [7, 0.02, -0.02, 0, 0.02], [7.6, -0.02, 0.02, 0.15, 0.15], [9, 0, 0.06, 0, 0.01], [9.9, 0, 0.09, 0.01, 0.03], [10.8, 0, 0.08, 0.015, 0.05]]) CORPS_RT.push([RT.sol + u, x, av, plie, 0, 0, penche]);
  // Vissage (6e vague) : le côté de la tige près de lui monte. La main droite, par-dessous, tire : le corps descend sur ses genoux près
  // de la tige, puis se redresse et recule sur le pied droit, l'épaule droite avec lui ; la main gauche, par-dessus, pousse : il
  // descend sur le pied droit, puis se redresse en avançant sur le gauche. Un va-et-vient lent et large, un arrêt debout au bout de
  // chaque coup. VIS_AV, VIS_AR : bassin [vers sa gauche, vers l'avant (m), tronc de côté, épaules (rad)] sur le pied avant et sur le
  // pied arrière ; VIS_H : genoux pliés (m) ; VIS_P : penché [armé, puis fini] de chaque main (rad). Non validées.
  const VIS_AV = [0.05, 0.13, 0.03, 0.24], VIS_AR = [-0.07, -0.11, -0.04, -0.28], VIS_H = 0.06, VIS_P = [[0.06, 0.2], [0.26, -0.02]];
  {
    CORPS_RT.push([RT.axe + 0.1, -0.05, 0.02, 0.07, -0.03, -0.1, 0.2], [RT.axe + 0.72, 0.06, 0.12, 0.006, 0.04, 0.12, 0.1]); // (il pousse la tige contre le train, d'un pied sur l'autre)
    const ligne = (t, [x, z, i, o], h, p, k = 1) => CORPS_RT.push([t, x * k, z * k, h * k, i * k, o * k, p]);
    COUPS_VIS.forEach(([, , main, part], j) => {
      const a = instVis(j, 0), d = D_VIS[j];
      if (main < 0) { // (debout, les pieds sous lui, l'épaule droite reculée ; il regarde le long de la tige ; il revient)
        CORPS_RT.push([a + 0.35, -0.03, -0.02, 0.01, 0, -0.1, 0], [a + 0.95, 0, -0.1, 0, 0, -0.3, -0.03], [a + 1.6, 0.02, -0.1, 0, 0.02, -0.32, -0.02], [a + 2.3, 0.02, 0.05, 0.01, 0.02, 0.05, 0.06]);
        return;
      }
      ligne(a + 0.2 * d, main ? VIS_AV : VIS_AR, VIS_H, VIS_P[main ? 1 : 0][0], part);
      ligne(a + 0.82 * d, main ? VIS_AR : VIS_AV, 0.002, VIS_P[main ? 1 : 0][1], part);
    });
    CORPS_RT.push([RT.visse + 0.85, 0, 0, 0, 0, 0, 0]);
  }
  const PART_BASSIN = 0.45; // part du tour des épaules faite aussi par le bassin, pieds posés (valeur non validée)
  const _cR2 = { x: 0, z: 0, plie: 0, lat: 0, tourne: 0, penche: 0 };
  /** Corps du décrochage ou de la nouvelle tige à l'instant t (null : aucun). */
  function corpsGeste(t) {
    if (e.etape !== 4 || !_ta.b.dedans) return null;
    if (t > CORPS_RT[0][0]) return corpsCles(CORPS_RT, t, _cR2);
    return t < RC.decr ? corpsCles(DECR, t, _cC) : t > CORPS_E[0][0] && t < CORPS_E.at(-1)[0] ? corpsCles(CORPS_E, t, _cC) : null;
  }
  const AVANCE_T = 0.08; // m, bassin avancé vers le tube au bout des tiges (valeur non validée)
  // Au mât, prise à la hanche (fin de H) et début du portage : le bassin se porte vers le tube (D_PH, 4,6 cm), pieds
  // posés, à la place qu'il aura en marchant (porteur) ; sinon le bras qui passe devant le ventre restait tendu et
  // manquait le tube. Au retour, à rebours. (part de D_PH, 0 → 1 ; plus tôt, le tube passait à moins de 15 cm des cuisses)
  function versHancheMat(t) {
    if (e.etape !== 4 || !_ta.b.dedans) return 0;
    if (t >= RC.couche - 2 && t < RC.bas) return prisesHanche(t);
    if (t >= RC.bas && t < RC.arr) return 1 - lisse(portage(t).k / 0.15);
    if (t >= RC.dep && t < RC.vide) return lisse((portage(t).k - 0.85) / 0.15);
    if (t >= RC.vide && t < TM.rb1) return prisesHanche(t);
    return 0;
  }
  // (bords du dessus vers le tube et vers le front : z 0,52 et x 0,97 relevés au rayon ; solA les adoucit dès z 0,5 et
  // x 0,9, et le pied posé au bord faisait descendre le bassin de 10 à 20 cm)
  const solBout = (x, z) => Math.max(solA(x, z), solA(Math.min(x, 0.9), Math.min(z, POSTE_T.z + 0.08)));
  // Attente dehors pendant l'ajout de tige (R2 → D_AJOUT), porte fermée et verrouillée : debout, mains le long du corps, il
  // suit des yeux ce qui bouge (l'arrière de la tête, qui recule le long de la tige, puis la serre), regarde de temps en temps
  // le foreur, qui travaille, et change de jambe d'appui, pieds en place (valeurs non validées)
  const attend = (t) => (e.etape === 4 && !_ta.b.dedans && t > R2 - 0.6 && t < D_AJOUT ? Math.min(lisse((t - R2 + 0.6) / 0.8), 1 - lisse((t - D_AJOUT + 1.4) / 1.1)) : 0);
  const APPUIS = [[R2 + 0.2, 0.05], [R2 + 4.6, -0.055], [R2 + 9.4, 0.045], [R2 + 13.4, 0]]; // (instant, bassin de côté ; + : vers sa gauche, m)
  const AU_FOREUR = [[R2 + 2, R2 + 4.4], [R2 + 9.8, R2 + 12]]; // (il regarde le foreur : début, fin)
  const TOUR_VUE = 1.2; // rad (69°, dont 21° faits par le bassin ; valeur non validée)
  /** Part (0 → 1) de son regard portée sur le foreur en attendant. */
  const voitForeur = (t) => AU_FOREUR.reduce((w, [a, b]) => Math.max(w, Math.min(lisse((t - a) / 0.6), 1 - lisse((t - b + 0.6) / 0.6))), 0) * attend(t);
  function piedAppui(t) {
    let x = 0;
    for (const [t0, c] of APPUIS) x = mix(x, c, lisse((t - t0) / 1.3));
    return x * attend(t);
  }
  /** Point qu'il regarde en attendant. */
  function regardAttente(out) {
    axe(X_GUET - e.p, out); // arrière de la tête de forage
    out.y -= 0.55 * Math.max(0, out.y - 1.75); // (la tête se lève à demi, les yeux font le reste : pas de cou renversé)
    const w = voitForeur(e.t);
    if (w > 0) { // (le foreur est derrière son épaule : la tête s'arrête à TOUR_VUE, les yeux font le reste)
      const T = foreur.articulations.tete, x = T.x - _ta.p.x, z = T.z - _ta.p.z, a0 = Math.atan2(x, z) - _ta.cap, a = _ta.cap + Math.max(-TOUR_VUE, Math.min(TOUR_VUE, Math.atan2(Math.sin(a0), Math.cos(a0))));
      out.lerp(_aL2.set(_ta.p.x + Math.hypot(x, z) * Math.sin(a), T.y, _ta.p.z + Math.hypot(x, z) * Math.cos(a)), w);
    }
    return out;
  }
  const X_GUET = -0.57; // (le long de l'axe, tête avancée ; relevé)
  // Marches sur son chemin (entrée, sortie, du poste au rack) : [instant où son bassin passe le nez, x, z, hauteur du nez].
  // Il regarde chaque nez avant d'y poser le pied, qui passe environ 0,35 s avant le bassin. Valeurs non validées.
  const NIVEAU = [SOL, 0.46, 0.69], AVANT_NEZ = 1.1;
  function nezDe(place, t0, t1) {
    const niv = (q) => { const y = solA(q.x, q.z); return y < 0.345 ? 0 : y < 0.575 ? 1 : 2; }, L = [];
    let a = niv(place(t0));
    for (let t = t0 + 0.02; t <= t1; t += 0.02) { const q = place(t), b = niv(q); if (b !== a) { L.push([t, q.x, q.z, NIVEAU[Math.max(a, b)]]); a = b; } }
    return L;
  }
  const NEZ_BLOC = new Map(), NEZ_RT = [], _nb = enc.etat(), _nr = { p: new THREE.Vector3(), cap: 0 };
  const nezBloc = (B) => { if (!NEZ_BLOC.has(B)) NEZ_BLOC.set(B, nezDe((u) => (B.pose(u, _nb), _nb.p), 0, B.duree)); return NEZ_BLOC.get(B); };
  const nezRack = (n) => (NEZ_RT[n] ??= nezDe((t) => placeRack(t, n, _nr).p, RT.dep, RT.prise));
  /** Regard porté sur les nez de marche L à l'instant t, le reste du temps sur out (écrit). */
  function regarderMarches(L, t, out) {
    if (!L.length) return out;
    const w = Math.min(lisse((t - L[0][0] + AVANT_NEZ + 0.3) / 0.3), 1 - lisse((t - L[L.length - 1][0] + 0.05) / 0.35));
    if (w <= 0) return out;
    let j = 0;
    while (j < L.length - 1 && t > L[j][0] - 0.3) j++;
    const k = j ? lisse((t - L[j - 1][0] + 0.3) / 0.25) : 1, A = L[j ? j - 1 : 0], B = L[j];
    return out.lerp(_nz.set(mix(A[1], B[1], k), mix(A[3], B[3], k), mix(A[2], B[2], k)), w);
  }
  const _nz = new THREE.Vector3();
  // Avec la tige, ce qu'il regarde tour à tour : [instant, sorte, ...] ; 'tige' : point à d m du bout mâle (d de d0 à d1, de
  // l'instant à t1) ; 'point' : x, y, z. Un seul coup d'œil par marche, de 0,5 s avant le premier pied jusqu'au second posé.
  const REGARD_MAX = 0.5; // rad (29° : la tête ne tourne pas plus loin du corps ; valeur non validée)
  const REGARDS_RT = [
    [RT.arrive - 1.5, 'tige', 1.35, 1.35, 0], [RT.prise + 0.35, 'tige', 1.75, 1.75, 0], [RT.tire - 0.4, 'point', -0.2, 0.46, -0.5], [RT.pied - 0.75, 'point', F_SOL.x, SOL, F_SOL.z], // sa prise ; le haut quitte le rack ; où il va, la tige à côté du visage ; où il pose le bout
    [RT.pied - 0.05, 'point', 0.2, 0.46, -0.42], [RT.pied + 2.7, 'point', 0, 0.69, 0.02], // la marche, puis le plancher secondaire, un peu plus loin que son pied
    [RT.monte - 0.4, 'point', E_APPUI.x, E_APPUI.y, E_APPUI.z], [RT.sol - 1.1, 'tige', 2.9, 1.3, RT.sol + 1.7], [RT.sol + 1.7, 'tige', 1.3, 0.6, RT.sol + 4.7], [RT.sol + 4.7, 'tige', 0.6, 0.05, RT.sol + 6.95], // l'arrière du mât ; puis la tige, du haut au bout mâle, à mesure qu'il se tourne
  ];
  function pointRT([t0, sorte, a, b, c], out, surBas) {
    return sorte === 'tige' ? surBas(tigeM, mix(a, b, c ? lisse((e.t - t0) / (c - t0)) : 0), out) : out.set(a, b, c);
  }
  /** Pose de l'aide-foreur (après poserRecup). */
  function poserAide(temps) {
    const t = e.t, tm = vidEnCours() ? t - 0.12 : Math.max(0, t - 0.12); // (vidage : à cheval sur deux étapes)
    const vid = vidEnCours();
    if (vid && !vidPrec && dPrec !== null && e.tv < 0.5) { // départ du vidage : il continue les pas de l'étape 5
      dVid = 0; dVid = dPrec - trajetAide(t, _tb).d;
      premierPas(pasAide, PIED_VID);
    }
    // départ du retour (RC.dep) : pied qui part fixé, comme au départ du vidage ; la marche au mât ne dépend plus des
    // pas faits à la table (valeur d'aspect)
    if (e.etape === 4 && tDepPrec !== null && tDepPrec < RC.dep && t >= RC.dep && t - tDepPrec < 0.2) premierPas(pasAide, PIED_DEP);
    // étape 5, quand il quitte son poste pour entrer (PO.e2) : même départ quel que soit le chemin fait avant
    if (e.etape === 4 && tDepPrec !== null && tDepPrec < PO.e2 && t >= PO.e2) premierPas(pasAide, PIED_E5);
    if (e.etape === 4 && tDepPrec !== null && tDepPrec < PO.s2 && t >= PO.s2) premierPas(pasAide, PIED_SORT); // il ressort : même départ avec chaque tige
    tDepPrec = e.etape === 4 ? t : null;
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
    // (pied posé qui garde sa place et son orientation d'une image à l'autre, même quand l'étape change et que e.t revient
    // à 0 : horloge continue, comme à la STM-1500 ; les pieds sautaient de 4 à 5 cm au début de l'étape 3)
    pasAide.t = e.hPas;
    // (tube plein porté d'un côté : il marche autrement, comme à la STM-1500 ; pas le tube vide : il arriverait au mât sur
    // l'autre pied, et ses doigts sautaient de 2,5 cm à l'étape 5 + 109 s)
    chargePortage(e.etape === 4 && _ta.b.dedans && t < RC.dep ? t : -1, RC, pasAide);
    if (e.etape === 4 && _ta.b.dedans && t > RT.prise && t < RT.axe) { // nouvelle tige tenue devant lui : il se redresse un peu (part : valeur non validée)
      pasAide.coteCharge = 0; pasAide.charge = 0.6 * Math.min(lisse((t - RT.prise) / 1.0), 1 - lisse((t - RT.sol + 0.6) / 1.0));
    }
    // au bout des tiges (décrochage, tirage ; tube vide remis dans l'axe) : ses pas restent sur le plancher secondaire ;
    // le pied prévu au bord du dessus ne compte pas sa pente adoucie (sinon le bassin descendait de 30 cm pour un pas
    // de 10 cm, comme pour descendre une marche, et les mains passaient au-dessus des épaules)
    // (dès l'arrivée en haut, 2 s avant PO.tube : un pied passait le bord, il descendait de 30 cm puis se relevait)
    // (signe du foreur compris : il s'y tourne au bord du dessus, le pied gauche tombait de 14 cm et le bassin avec)
    // (dès l'arrivée en haut, 2 s avant PO.tube : un pied passait le bord, il descendait de 30 cm puis se relevait)
    const auBout = e.etape === 4 && ((t > PO.tube - 2 && t < PO.tube + 0.1) || (t > PO.tube && (_ta.b.dedans ? t < RC.bas || (t > RC.vide && t < RT.dep + 2.0) || t > RT.axe
      : t > PO.s2 && t < PO.s2 + S_AJOUT.signe[1] + 1.5)));
    // tube vide à la hanche, prises du portage : sens de fermeture des mains (personnage.js, cotes) remis à celui qu'attend
    // la suite au mât (il se garde tant qu'elles ne lâchent pas ; masqué pendant le portage)
    poseAide.cotes = e.etape === 4 && _ta.b.dedans && ((t >= RC.dep - 0.3 && t < RC.dep + 0.7) || t > RT.arrive - 1) ? COTES_MAT : null; // (nouvelle tige : pouces vers le bout femelle, du rack au vissage)
    let pasTable = false;
    { // à la table : vrais pas réglés d'avance (pose-table.js, pieds) ; hors d'eux, pieds écartés, pied du côté où il va le premier
      const nom = e.etape === 4 && _ta.b.dedans && t >= RC.arr && t < RC.dep ? 'plein' : !_ta.b.dedans && vidEnCours() && e.tv >= vidage.V.retour0 && e.tv < vidage.V.lache2 ? 'fin' : null;
      const u = nom === 'plein' ? t - RC.arr : e.tv - vidage.V.retour0, i = nom ? vidage.table.premier(nom, u) : -1;
      pasAide.ecartPlus = nom ? vidage.table.ecart(nom, u) : 0;
      if (i >= 0) premierPas(pasAide, i);
      pasTable = vidage.table.pieds(nom, u, pasAide, _ta.p, _ta.cap, _ta.d, solA);
    }
    // (tube vide rapporté : 0,12 s plus tôt, avant que la marche ne lève le pied gauche pour finir ; il part de là)
    const mt = !_ta.b.dedans || e.etape !== 4 ? null : t < MAT_T.t0 ? MAT_D : t >= RT.axe ? MAT_V : t >= MAT_T.t0 && t < RC.main ? MAT_T : t >= RC.main && t < RC.bas ? MAT_A : t >= RC.vide - 0.12 && t < RC.axe ? MAT_R : t >= RT.prise && t < RT.axe ? pasTige(rangT()) : null;
    if (mt) poserPas(mt, t);
    else if (!pasTable) allure(_ta.p, _ta.cap, _ta.d, vPas, auBout ? solBout : solA, pasAide, _aDir.lengthSq() > 1e-6 ? _aDir.normalize() : null, rho);
    matPrec = mt; tMatPrec = t;
    vidPrec = vid; dPrec = _ta.d;
    if (attend(t) > 0) pasAide.centre.addScaledVector(_ag.set(Math.cos(_ta.cap), 0, -Math.sin(_ta.cap)), piedAppui(t));
    regardSol(t, _ta.p, _aDir, dep / (t + 0.12 - tm), _af.set(Math.sin(_ta.cap), 0, Math.cos(_ta.cap)));
    // tirage et tube vide guidé dans les tiges : le bassin s'avance vers le tube au-dessus de l'avant des pieds (pieds
    // posés, ils ne bougent pas), coudes fléchis au lieu de bras tendus, comme à la STM-1500 (AVANCE_T)
    if (e.etape === 4 && _ta.b.dedans && ((t > PO.tube && t < RC.main) || (t > RC.axe && t < RT.dep) || (t > RT.axe && t < PO.s2))) {
      const kv = t < RC.main ? Math.min(lisse((t - PO.tube) / 0.9), lisse((RC.main - t) / 0.5))
        : t < RT.dep ? Math.min(lisse((t - RC.axe) / 0.25), lisse((RT.dep - t) / 0.5)) : Math.min(lisse((t - RT.axe) / 0.8), lisse((PO.s2 - t) / 0.7));
      pasAide.centre.addScaledVector(_af, AVANCE_T * kv);
      if (t < RC.main) { const c = corpsTir(t); pasAide.centre.x = mix(pasAide.centre.x, c.x, c.w); pasAide.centre.z = mix(pasAide.centre.z, Z_TIR, c.w) + c.z; }
    }
    const cG = corpsGeste(t); // (décrochage, nouvelle tige : le bassin mène)
    if (cG) pasAide.centre.addScaledVector(_af.set(Math.sin(_ta.cap), 0, Math.cos(_ta.cap)), cG.z).addScaledVector(_ag.set(_af.z, 0, -_af.x), cG.x);
    const wH = versHancheMat(t);
    if (wH > 0) pasAide.centre.addScaledVector(D_PH, -wH);
    // épaules à la hauteur du corps : le bassin suit le pied le plus bas (personnage.js), pas le sol sous le centre (sur
    // une marche, les cibles des mains descendraient d'un coup)
    const sol = Math.min(pasAide.pieds[0].y, pasAide.pieds[1].y) - CHEVILLE;
    _af.set(Math.sin(_ta.cap), 0, Math.cos(_ta.cap));
    _ag.set(_af.z, 0, -_af.x);
    for (let i = 0; i < 2; i++) epA[i].copy(_ta.p).addScaledVector(_ag, (i ? -1 : 1) * aide.mesures.demiEpaules).setY(sol + aide.mesures.hauteurEpaule);
    const bs = baisseAide(t);
    for (let i = 0; bs > 0 && i < 2; i++) epA[i].addScaledVector(_af, 0.05 * bs).y -= (t < RC.bas ? PLIE_A : PLIE) * bs;
    poseAide.souffle = temps;
    poseAide.appris = (e.etape === 4 && t > RT.dep) || (!_ta.b.dedans && !vid) ? partLevee(t) * (1 - 0.8 * _ta.b.salut) : 1; // (salut : aucun mouvement capté semblable, il se penchait de 17°)
    poseAide.appris *= 1 - (1 - APPRIS_PAS) * auMatPas(t);
    cibles(t, bs);
    aide.poser(poseAide);
    // (vague 6c) au mât, sous charge : main trop loin de l'épaule (bras tendu à 178°) : le bassin se porte vers elle,
    // pieds posés, jusqu'à PORTEE (au plus 0,1 m) ; les mains travaillent près du tronc (valeurs non validées)
    const wR = porteeMat(t);
    if (wR > 0) {
      const J = aide.articulations, tube = t < RC.bas ? tubePlein : t < RT.dep ? tubeVide : tigeM;
      _rC0.copy(pasAide.centre);
      const dc0 = cuisses(J, tube);
      const appliquer = (v) => { pasAide.centre.copy(_rC0).add(v); aide.poser(poseAide); };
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
    // portage à la hanche : le tube suit le bassin avec un petit retard et balance un peu à chaque pas (portage-hanche.js) ;
    // mains et regard recalculés
    const tP = e.etape !== 4 ? null : t >= RC.bas && t < RC.arr ? tubePlein : t >= RC.dep && t < RC.vide ? tubeVide : null;
    if (tP) {
      const a = tP === tubePlein ? RC.bas : RC.dep, b = tP === tubePlein ? RC.arr : RC.vide;
      balanceTube(tP, temps, Math.min(lisse((t - a) / 0.7), lisse((b - t) / 0.7)), aide.articulations.descente - poseAide.plie, pasAide.lateral, _af);
      cibles(t, bs);
      aide.poser(poseAide);
    }
  }

  // part du portage sous le bras (w : 0 → 1 ; il commence pendant H au mât et finit dans la bascule à la table) et biais du
  // bassin vers le tube (rad ; + : vers la gauche), comme la STM-1500
  const _kN = { w: 0, biais: 0 };
  function portNaturel(t) {
    let w = 0, cote = -1;
    if (e.etape === 4 && _ta.b.dedans) {
      if (t >= RC.couche - 2 && t < RC.bas) w = prisesHanche(t);
      else if (t >= RC.bas && t < RC.arr) w = 1;
      else if (t >= RC.arr && t < RC.dep) { w = 1; cote = -vidage.table.partHanche(t - RC.arr); } // (coude naturel ; biais du portage aux deux bouts)
      else if (t >= RC.dep && t < RC.vide) { w = 1; cote = 1; }
      else if (t >= RC.vide && t < TM.rb1) { w = prisesHanche(t); cote = 1; }
    } else if (!_ta.b.dedans && vidEnCours() && e.tv >= vidage.V.retour0 - 0.7) { cote = 0; w = Math.min(lisse((e.tv - vidage.V.retour0 + 0.7) / 0.7), 1 - lisse((e.tv - vidage.V.lache2 + 0.4) / 0.6)); }
    _kN.w = w; _kN.biais = cote * BIAIS * w;
    return _kN;
  }

  // main à plat sur la porte : [sous la poignée, devant laquelle le battant est (m)] ; signe au foreur : poignet depuis l'épaule [devant,
  // haut, dehors] (m) ; il regarde le foreur, pas sa main qui monte (e.prochain, viserRegard). Valeurs non validées.
  const MAIN_PORTE = [0.2, 0.095], MAIN_SIGNE = [0.25, 0.07, 0.14], VERS_FOREUR = [null, { P: new THREE.Vector3(), k: 1.2 }];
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
    // Nouvelle tige : direction (d'équerre sur l'axe) de l'axe vers le poignet de la main i, pour que la main prolonge
    // l'avant-bras, pouce vers le bout femelle (COTES_MAT ; PHI, personnage.js : angle entre la main et la ligne poignet →
    // axe). Coude estimé : épaule, longueurs du bras, coude bas, un peu en arrière et vers l'extérieur (non validé).
    const versPoignet = (i, pt, axe, out) => {
      _aa.subVectors(pt, epA[i]);
      const L = Math.min(0.52, _aa.length()), h = L / 2, r = Math.sqrt(Math.max(0, L_BRAS * L_BRAS - h * h)), n = _aq.set(0, -1, 0).addScaledVector(_ag, i ? -0.35 : 0.35).addScaledVector(f, -0.3);
      _aa.normalize(); n.addScaledVector(_aa, -n.dot(_aa)).normalize();
      out.copy(epA[i]).addScaledVector(_aa, h).addScaledVector(n, r).sub(pt);
      return out.addScaledVector(axe, -out.dot(axe)).normalize().applyAxisAngle(axe, (i ? -1 : 1) * ANGLE_MAIN);
    };
    // Au mât (sortieMat) : chaque main à sa prise du moment (priseMat), poignet vers la poitrine ; elle s'ouvre et se décolle
    // du tube pour aller à la suivante, l'autre tient. Pendant H, elles prennent la pose du portage à la hanche (comme
    // mainsHanche ; iH : côté du tube, 1 droite, 0 gauche), à la même place du tube.
    const surBas = (tube, d, out) => { const el = tube.matrix.elements; axeTube(tube, out); return out.multiplyScalar(-d).add(_aL.set(el[12], el[13], el[14])); };
    const mainsMat = (tube, iH) => {
      axeTube(tube, _ah2);
      const kw = iH ? lisse((t - RC.main) / 0.95) : 1, kH = prisesHanche(t), gH = _hG.set(f.z, 0, -f.x).multiplyScalar(iH ? -1 : 1); // (gH : vers le tube)
      for (let i = 0; i < 2; i++) {
        // (première prise : à l'aller, celle du dernier coup du tirage ; au retour, celle du portage)
        const d0 = iH ? TIR[i] - DEGAGE - X_TIRE + (i === (N_TIR - 1) % 2 ? partCoup(N_TIR - 1) * (X_SORTI + TUBE_L + DEGAGE - (bout - X_TIRE)) : 0) : TUBE_L / 2 - (i ? PORT.devant : PORT.cote).av;
        const pm = priseMat(iH ? PRISES_A : PRISES_R, i, t, d0), d = pm.d, croise = pm.croise === 3 ? 0 : pm.croise, k = pm.croise === 3 ? 0.25 * pm.k : pm.k, kd = iH ? kw : 1 - lisse((t - RC.axe + 1.5) / 0.9); // (kd : prise par en dessous à la sortie des tiges et pour les y remettre)
        mains[i] = serrer(i, surBas(tube, d, mainsA[i]), _ah2, 0.075 + 0.035 * k);
        serre[i] = 1 - 0.75 * Math.min(1, 1.5 * k); poids[i] = 1 - 0.08 * k;
        if (croise === 1) mains[i].addScaledVector(haut, -0.1 * k).addScaledVector(f, -0.07 * k);
        else if (croise) mains[i].addScaledVector(_ad.copy(poitrine).addScaledVector(haut, -0.12).sub(mains[i]).normalize(), 0.13 * k);
        if (kd < 1) { // (de la prise par en dessous du tirage à celle du mât, et retour)
          _ac.copy(prisesA[i].point).addScaledVector(_ad.copy(poitrine).addScaledVector(haut, -0.3).sub(prisesA[i].point).normalize(), 0.075 + 0.035 * k);
          mains[i].lerpVectors(_ac, mains[i], kd);
        }
        if (kH <= 0) continue;
        const w0 = _hW[i].copy(mains[i]), p0 = _hP[i].copy(prisesA[i].point);
        mainPortage(i === iH, prisesA[i], gH, f, mains[i], 0.075, kH);
        autourDuTube(w0, p0, mains[i], p0, _ah2, gH, kH);
      }
    };
    // son chemin : plus loin, un peu plus bas que l'horizontale (3,5 m devant, 0,5 m sous la poitrine ; valeur non validée)
    const devant = (out) => out.set(_ta.p.x + 3.5 * f.x, poitrine.y - 0.5, _ta.p.z + 3.5 * f.z);
    const regard = regardA;
    // regard au mât : le tube un peu devant ses mains (vers le bas du tube quand il le descend et au retour ; vers le haut quand
    // il s'en va vers la porte) ; aux marches, là où il va poser les pieds (marches) ; à la hanche, la porte (aller) ou le
    // bout qui se pose au plancher (retour). La tête tourne de TETE_MAX au plus par rapport au bassin (valeurs non validées).
    const regardMat = (tube, s, M) => {
      const el = tube.matrix.elements, aller = M === MAT_A, v = _aR;
      axeTube(tube, _ah2);
      const dB = -((_ta.p.x - el[12]) * _ah2.x + (_ta.p.z - el[14]) * _ah2.z) / (_ah2.x * _ah2.x + _ah2.z * _ah2.z); // (au droit de lui, m du bas du tube)
      surBas(tube, Math.max(0, Math.min(TUBE_L, dB + (aller ? mix(-0.35, 0.5, lisse((s - 0.6) / 0.4)) : -0.35))), regard);
      if (aller) regard.lerp(PORTE_M, lisse((t - RC.bas + 1) / 1)); else regard.lerp(sortieBas, 1 - lisse((t - TM.pose - 0.1) / 0.6)).lerp(axe(bout - 0.05, v), lisse((t - RC.axe + 1.7) / 0.6));
      for (const [a, b2, x, z] of M.marches) {
        const w = Math.min(lisse((t - a) / D_OEIL), 1 - lisse((t - b2) / D_OEIL));
        if (w <= 0) continue;
        v.set(x, ctx.solA(x, z), z);
        const av = (v.x - _ta.p.x) * f.x + (v.z - _ta.p.z) * f.z;
        regard.lerp(v.addScaledVector(f, Math.max(0, 0.45 - av)), w); // (à 0,45 m devant lui au moins : arrivé dessus, il regarde ses pieds)
      }
      const dx = regard.x - _ta.p.x, dz = regard.z - _ta.p.z, h = Math.max(0.3, Math.hypot(dx, dz)), an = Math.atan2(dx * f.z - dz * f.x, dx * f.x + dz * f.z), n = Math.abs(an);
      if (n > TETE_LIBRE) {
        const c = Math.sign(an) * (TETE_LIBRE + (TETE_MAX - TETE_LIBRE) * Math.tanh((n - TETE_LIBRE) / (TETE_MAX - TETE_LIBRE)));
        regard.x = _ta.p.x + h * (Math.cos(c) * f.x + Math.sin(c) * f.z); regard.z = _ta.p.z + h * (Math.cos(c) * f.z - Math.sin(c) * f.x);
      }
      return regard;
    };
    // Tube vide lâché : il glisse seul. La main droite se pose à plat sur le longeron du mât, devant lui, le temps que la lance
    // entre dans les tiges ; il la suit des yeux, puis il part (RT.dep). La gauche pend. (Valeurs non validées.)
    const mainPosee = () => {
      const w = Math.min(lisse((t - T_POSEE) / 0.6), 1 - lisse((t - RT.dep - 0.25) / 0.6));
      if (w <= 0) return;
      const pr = prisesA[1];
      if (mains[1]) pr.point.lerp(MAIN_MAT, w); else pr.point.copy(MAIN_MAT);
      pr.axe.copy(AX); prises[1] = pr;
      prendrePar(pr, f, _aa.copy(haut).negate(), 0, _aP, 0.075, w);
      _aP.y += 0.08 * (1 - w); // (elle se pose d'en haut, et se lève de même)
      poids[1] = mains[1] ? Math.max(poids[1], w) : w; serre[1] = 0.12;
      if (mains[1]) mains[1].lerp(_aP, w); else mains[1] = mainsA[1].copy(_aP);
    };
    const suitTube = () => {
      regard.lerp(surLance(tubeVide, 0, _aR), lisse((t - T_POSEE + 0.2) / 0.5));
      tenirRegard(REGARD_MAX);
    };
    // Nouvelle tige : chaque main à sa prise du moment (priseRT), poignet d'équerre sur la tige, du côté de sa poitrine ;
    // elle s'ouvre et se décolle de la tige pour aller à la suivante. Il la prend la droite d'abord.
    const mainsRT = (t) => {
      axeTube(tigeM, _ah2);
      for (let i = 0; i < 2; i++) {
        const w = lisse((t - RT.arrive + (i ? 0.55 : 0.3)) / 1.05), kf = lisse((t - RT.prise + (i ? 0.55 : 0.4)) / 0.4);
        if (w <= 0) continue;
        const { d, k, croise } = priseRT(i, t), pt = surBas(tigeM, d, mainsA[i]);
        prisesA[i].point.copy(pt); prisesA[i].axe.copy(_ah2); prises[i] = prisesA[i];
        versPoignet(i, prisesA[i].point, _ah2, _ad);
        mains[i] = pt.addScaledVector(_ad, 0.17 - 0.095 * kf + (croise ? 0.1 : 0.03) * k);
        poids[i] = w; serre[i] = kf * (1 - 0.65 * k);
      }
    };
    // Ce qu'il regarde, une chose à la fois (REGARDS_RT) ; il passe de l'une à l'autre en 0,3 s, la tête suit (personnage.js)
    const regardTige = () => {
      let i = REGARDS_RT.length - 1;
      while (i > 0 && t < REGARDS_RT[i][0]) i--;
      const k = lisse((t - REGARDS_RT[i][0]) / 0.3);
      if (k < 1 && i > 0) { pointRT(REGARDS_RT[i - 1], regard, surBas); regard.lerp(pointRT(REGARDS_RT[i], _aR, surBas), k); } else pointRT(REGARDS_RT[i], regard, surBas);
      tenirRegard(REGARD_MAX);
    };
    // (la tête ne quitte pas l'avant du corps de plus de max rad : au-delà, ce sont ses pieds qui le tournent)
    const tenirRegard = (max) => {
      const x = regard.x - _ta.p.x, z = regard.z - _ta.p.z, a0 = Math.atan2(x, z) - _ta.cap, a = Math.atan2(Math.sin(a0), Math.cos(a0));
      if (Math.abs(a) <= max) return;
      const r = Math.hypot(x, z), c = _ta.cap + Math.sign(a) * max;
      regard.x = _ta.p.x + r * Math.sin(c); regard.z = _ta.p.z + r * Math.cos(c);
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
    // Regard pendant le portage : de 3,4 m à 1,2 m de la porte de la clôture, entre le bout avant du tube et le montant qu'il
    // doit éviter (du côté du tube) ; ensuite, et ailleurs, son chemin (2,4 m devant, au sol : il voit le seuil et au-delà) ; en arrivant (1,6 s), la bracket (aller) ou le plancher où il posera le bout du tube vide.
    const regardPortage = (t, a, b) => {
      const P = portage(t), ch = P.aller ? ALLER : RETOUR, L = P.aller ? L_ALLER : L_RETOUR;
      porteur(ch.getPointAt(Math.min(1, P.k + 2.4 / L), _aR), regard, P.th).setY(SOL + 0.3);
      const dP = (PORTE_M.x - _ta.p.x) * f.x + (PORTE_M.z - _ta.p.z) * f.z; // distance à la porte, devant lui
      // (avant, il fixait le milieu du vide, PORTE_M, jusqu'à 10 cm de son visage)
      const kP = lisse((3.4 - dP) / 0.6) * lisse((dP - 1.2) / 0.5);
      if (kP > 0) regard.lerp(_aR.copy(P.c).addScaledVector(f, TUBE_L / 2).lerp(MONTANT, 0.5), kP);
      if (P.aller) regard.lerp(PORTE_M, 1 - lisse((t - a) / 0.5)); // (de regardMat, qui finit sur la porte)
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
      const sort = e.etape === 4 && t >= PO.s2; poseAide.prochain = null; // (tige vissée : S_AJOUT)
      if (b.wG > 0 && sort && porte) { // (6e vague) main à plat sur le montant du battant, à hauteur de la poitrine basse : elle pousse, puis tient la porte
        const a = -DEMI * (1 - b.ouvre), pr = prisesA[0];
        _aa.set(Math.sin(a), 0, Math.cos(a)); // (vers lui, d'équerre sur le battant)
        porte.poignee(b.ouvre, b.verrou, pr.point).addScaledVector(_aa, -MAIN_PORTE[1]).y -= MAIN_PORTE[0];
        pr.axe.set(_aa.z, 0, -_aa.x); prises[0] = pr;
        prendrePar(pr, haut, _aa.negate(), 0, mainsA[0], 0.075, 1);
        mains[0] = mainsA[0]; poids[0] = b.wG; serre[0] = 0.15;
      } else if (b.wG > 0) { mains[0] = serrer(0, mainsA[0].copy(b.gauche.point), b.gauche.axe); poids[0] = b.wG; }
      if (b.wD > 0) { mains[1] = serrer(1, mainsA[1].copy(b.droite.point), b.droite.axe); poids[1] = b.wD; }
      if (b.salut > 0) {
        // (coude plié à 75°, main ouverte à hauteur du visage ; plus haut et plus loin, le bras tendu n'y arrivait pas)
        mains[1] = mainsA[1].copy(epA[1]).addScaledVector(f, 0.22).addScaledVector(haut, 0.2).addScaledVector(_ag, -0.14);
        poids[1] = b.salut; prises[1] = null;
        if (sort) { // (6e vague) signe franc : paume vers le foreur, doigts en haut, à côté de l'épaule, coude devant les côtes ; il ne le quitte pas des yeux
          const pr = prisesA[1], w = mains[1].copy(epA[1]).addScaledVector(f, MAIN_SIGNE[0]).addScaledVector(haut, MAIN_SIGNE[1]).addScaledVector(_ag, -MAIN_SIGNE[2]);
          pr.axe.copy(_ag); pr.point.set(0, 0, 0); prendrePar(pr, haut, f, 0, _aP); pr.point.subVectors(w, _aP); // (prise qui met le poignet en w)
          prises[1] = pr; serre[1] = 0.05; poseAide.prochain = VERS_FOREUR; VERS_FOREUR[1].P.copy(foreur.articulations.tete);
        }
      }
      if (b.regard === 'foreur' || (b.phase === 'signe' && e.etape === 4 && t >= PO.s2)) regard.copy(foreur.articulations.tete);
      else if (b.regard === 'poignee' && porte) porte.poignee(b.ouvre, b.verrou, regard);
      else if (b.regard === 'bouton' && porte) porte.bouton(b.ouvre, b.verrou, regard);
      else if (b.regard === 'voyant' && porte) regard.copy(porte.voyant);
      else if (b.bloc && (b.phase === 'sort' || b.phase === 'entre')) regarderMarches(nezBloc(b.bloc), t - (e.etape !== 4 ? 0 : t < PO.tube ? PO.e2 : PO.s2), devant(regard));
      else if (e.etape === 4 && t >= RC.ov0 && t < PO.e2) axe(bout - 0.6, regard); // le treuil : bout des tiges, overshot
      else ctx.teteMonde(regard);
      const wA = e.etape === 4 ? lisse((t - R2 + 0.6) / 0.8) : 0;
      if (wA > 0) regard.lerp(regardAttente(_aq), wA); // (sinon il fixait le voyant de la porte, tête basse)
    } else if (t < RC.decr) { // décroche l'overshot
      poids[0] = poids[1] = lisse((t - PO.tube) / 0.9);
      const kf = lisse((t - RC.saisit + 0.55) / 0.55);
      mains[0] = sousTube(0, axe(bout - TIR_0 + DEGAGE * lisse((t - RC.man) / (RC.deg - RC.man)), mainsA[0]), 0.17 - 0.095 * kf);
      serre[0] = kf;
      if (t < RC.deg) {
        mains[1] = sousTube(1, axe(X_SORTI - 0.07 + COURSE_MAN * lisse((t - RC.man0) / (RC.man - RC.man0)), mainsA[1]), 0.17 - 0.095 * kf);
        serre[1] = kf;
        axe(X_SORTI, regard);
      } else {
        // la main droite accompagne l'overshot tant qu'il est à portée (T_OV), puis le lâche : il reste pendu au câble
        const T_OV = RC.deg + 1.2, tl = Math.min(t, T_OV), el = overshot.matrix.elements;
        poseOvCote({ kA: Math.min(1, (tl - RC.deg) / OV_COTE.duree), kS: borne((tl - RC.deg - OV_COTE.duree) / (RC.ecarte - RC.deg - OV_COTE.duree)), tau: 0 }, _oc.t, _aR, false);
        _aOv.copy(AX).applyQuaternion(_oc.qr);
        const kl = lisse((t - T_OV + 0.1) / 0.3), kr = lisse((t - T_OV - 0.05) / (RC.decr - T_OV - 0.05));
        axe(bout - TIR[1] + DEGAGE, _aq);
        _aR.lerp(_aq, kr);
        _aOv.lerp(AX, kr).normalize();
        // (prise par en dessous, poignet vers le bas de la poitrine : il reste sous l'épaule ; lâché, la main ouverte ne
        // tient plus rien et le bras se détend un peu, comme à la STM-1500)
        prisesA[1].point.copy(_aR); prisesA[1].axe.copy(_aOv); prises[1] = prisesA[1];
        mains[1] = mainsA[1].copy(_aR).addScaledVector(_ad.copy(poitrine).addScaledVector(haut, -0.3).sub(_aR).normalize(), 0.075 + 0.095 * kl);
        serre[1] = 1 - kl; poids[1] = 1 - 0.08 * Math.min(1, 3 * kl);
        axe(bout - 0.3, regard); regard.lerp(_aR.set(el[12], el[13], el[14]), 1 - lisse((t - RC.ecarte + 0.25) / 0.4));
      }
    } else if (t < RC.main) { // tire le tube à la main, une main après l'autre
      const { j, q, ph, repos, glisse: gl } = coupTir(t), tau = j + q, kl = lisse((q - LIBRE_Q[0]) / (LIBRE_Q[1] - LIBRE_Q[0])), course = X_SORTI + TUBE_L + DEGAGE - (bout - X_TIRE);
      const suit = avanceCoup((Math.min(q, LIBRE_Q[0]) - TUBE_Q[0]) / (TUBE_Q[1] - TUBE_Q[0])) * partCoup(j) * course; // (l'autre main tire avec elle au début du coup)
      for (let i = 0; i < 2; i++) {
        let x = bout - TIR[i] + DEGAGE, recul = 0.075;
        if (i === 0 && j < 2) x = j ? mix(bout - TIR_0 + DEGAGE, x, kl) : bout - TIR_0 + DEGAGE; // (de la prise du décrochage)
        if (j % 2 === i) x -= ph * partCoup(j) * course;
        else if (j === 0) recul = 0.17 - 0.095 * lisse((q - 0.7) / 0.28);
        else { x -= (mix(partCoup(j - 1) * course, ECART_R, gl) + suit) * (1 - kl); recul += 0.1 * lisse((q - LIBRE_Q[0] + 0.06) / 0.18) * (1 - lisse((q - 0.82) / 0.17)); } // la main ouverte passe sous l'autre, sans la toucher
        // poignet sous le tube (prise par en dessous, coude bas) : il reste sous l'épaule
        mains[i] = sousTube(i, axe(x, mainsA[i]), recul);
        serre[i] = 1 - borne((recul - 0.075) / 0.06);
        poids[i] = 1 - 0.08 * lisse((recul - 0.08) / 0.03); // (main ouverte, qui ne tire pas : bras un peu détendu)
      }
      if (gl > 0 && gl < 1) serre[1] = Math.min(serre[1], 1 - 0.35 * Math.sin(Math.PI * gl) ** 2); // (il souffle : la gauche tient le tube, la droite y glisse, à peine desserrée)
      // ses mains, la tête qui baisse quand il souffle ; un coup d'œil vers la lance qui recule après un coup dur
      axe(bout - 0.32, regard).lerp(surLance(tubePlein, 0, _aR), 0.35 * Math.max(fondu(tau, 1.5, 2.1, 0.3), fondu(tau, 5.5, 6.1, 0.3))).y -= 0.25 * repos;
    } else if (t < RC.bas) { // au mât : mains sur le tube devant la poitrine, puis à la hanche
      const sm = sMat(t);
      mainsMat(tubePlein, 1);
      regardMat(tubePlein, sm, MAT_A);
    } else if (t < RC.arr) { // tube plein contre la hanche droite : les deux mains du même côté (mainsHanche)
      mainsHanche(tubePlein, 1);
      regardPortage(t, RC.bas, RC.arr);
    } else if (t < RC.dep) { // à la table : pose par bascule, puis le tube vide (mains, regard : pose-table.js)
      const T = vidage.table.plein(t - RC.arr, devant(_aR));
      for (let i = 0; i < 2; i++) {
        const m = T.mains[i];
        const pr = prises[i] = prisesT[i];
        pr.point.copy(m.prise.point); pr.axe.copy(m.prise.axe); pr.doigts.copy(m.prise.doigts); pr.biais = m.prise.biais; pr.part = m.prise.part;
        mains[i] = mainsA[i].copy(m.poignet); poids[i] = m.poids; serre[i] = m.serre;
      }
      regard.copy(T.regard);
    } else if (t < RC.vide) { // tube vide contre la hanche gauche : miroir de l'aller
      mainsHanche(tubeVide, 0);
      regardPortage(t, RC.dep, RC.vide);
    } else if (t < RC.axe) { // au mât, à rebours
      const sm = sMat(t);
      mainsMat(tubeVide, 0);
      regardMat(tubeVide, sm, MAT_R);
    } else if (t < RC.enfile + 0.2) { // le tube vide glisse dans les tiges : les mains le guident, puis le lâchent
      // les deux mains accompagnent le tube ; chacune s'ouvre et le lâche à 0,18 m (gauche) ou 0,33 m (droite) du bout des
      // tiges, doigts loin du bord ; engagé de 0,36 m, le tube glisse seul (valeurs non validées)
      for (let i = 0; i < 2; i++) {
        const dm = ENG[i], xm = glisse(t, bout) - dm, lim = i ? 0.33 : 0.18;
        let tl = RC.axe, th = RC.enfile; // (instant où la main arrive à bout − lim : glisse est croissante)
        for (let n = 0; n < 24; n++) { const tm = (tl + th) / 2; if (glisse(tm, bout) - dm < bout - lim) tl = tm; else th = tm; }
        mains[i] = sousTube(i, axe(Math.min(xm, bout - lim), mainsA[i]), 0.075); // (par en dessous : poignets sous l'épaule)
        const ko = lisse((t - tl + 0.1) / 0.15); // (main ouverte, paume dessous)
        mains[i].addScaledVector(_ad.copy(poitrine).addScaledVector(haut, -0.25).sub(mains[i]).normalize(), 0.06 * ko + 0.1 * lisse((t - tl - 0.05) / 0.35)); // (il lâche franchement)
        poids[i] = Math.min(1 - 0.08 * ko, 1 - lisse((t - tl - 0.15) / 0.75));
        serre[i] = 1 - ko;
      }
      mainPosee();
      axe(bout - 0.15, regard);
      suitTube();
    } else if (t < RT.axe) { // nouvelle tige : au rack, il la prend, la porte debout, monte les marches, l'appuie au mât, la met dans l'axe
      etatTige(t, rangT());
      mainsRT(t);
      if (t < RT.dep + 1) mainPosee();
      if (t < RT.arrive - 1.2) { // il regarde où il va (la tête part avant le corps), puis chaque marche avant d'y poser le pied
        const cR = trajetAide(t + 0.35, _tc).cap;
        regard.set(_ta.p.x + 2.2 * Math.sin(cR), mix(poitrine.y - 0.5, SOL, lisse((t - RT.dep - 0.3) / 0.6)), _ta.p.z + 2.2 * Math.cos(cR));
        regarderMarches(nezRack(rangT()), t, regard);
        regard.lerp(surBas(tigeM, 1.35, _aR), lisse((t - RT.arrive + 1.5) / 0.3));
        if (t < RT.dep + 0.5) { _aL2.copy(regard); axe(bout - 0.15, regard); suitTube(); regard.lerp(_aL2, lisse((t - RT.dep) / 0.45)); } // (le tube est entré : il se tourne)
      } else regardTige();
    } else if (t < PO.s2) { // dans l'axe : il l'engage, la visse une main après l'autre, puis la lâche
      const kt = Math.min(lisse((t - RT.engage + 0.4) / 0.4), 1 - lisse((t - RT.visse) / 0.4));
      etatTige(t, rangT());
      for (let i = 0; i < 2; i++) {
        const { th, d, ouvre: o } = mainVis(i, t), pt = surBas(tigeM, d, mainsA[i]), ouvre = o * kt;
        prisesA[i].point.copy(pt); prisesA[i].axe.copy(AX); prises[i] = prisesA[i];
        versPoignet(i, prisesA[i].point, AX, _ad).applyAxisAngle(AX, (angleMain() * th + CENTRE_VIS[i]) * kt); // la gauche par-dessus, la droite par-dessous
        const tl = t - RT.visse - (i ? 0.2 : 0), lache = lisse(tl / 0.3); // (la gauche lâche d'abord)
        mains[i] = pt.addScaledVector(_ad, 0.075 + 0.09 * ouvre + 0.06 * lache); // (elle quitte la tige, à demi fermée, prête à reprendre)
        serre[i] = (1 - 0.5 * ouvre) * (1 - lache);
        poids[i] = 1 - lisse((tl - 0.1) / 0.58);
        if (i) { // (à l'arrêt, la droite lâche, pend le long du corps, puis reprend : ARRET_VIS)
          const u = t - instVis(J_ARRET, 0), k = ([a, b]) => lisse((u - a) / (b - a)), w = Math.min(k(ARRET_VIS.lache), 1 - k(ARRET_VIS.reprend));
          if (w > 0) { poids[1] *= 1 - w; serre[1] *= 1 - 0.6 * Math.min(1, 4 * w * (1 - w) + w); }
        }
      }
      // le joint ; à l'arrêt, il lève les yeux le long de la tige pour vérifier l'alignement, puis se penche sur le filet ; à la fin, la tête de forage
      axe(bout - 0.05, regard).lerp(surBas(tigeM, 2.3, _aR), fondu(t, instVis(J_ARRET, 0), instVis(J_ARRET, 0.42), 0.3));
      regard.lerp(ctx.teteMonde(_aR), lisse((t - RT.visse - 0.2) / 0.5));
      tenirRegard(0.75);
    } else ctx.teteMonde(regard);
    // avant la porte de la clôture : le sol devant ses pieds (regardSol), sauf s'il tient la porte, regarde le foreur ou
    // porte un tube (regardPortage regarde déjà la porte)
    const porteTube = e.etape === 4 && b.dedans && ((t >= RC.bas && t < RC.arr) || (t >= RC.dep && t < RC.vide));
    if (wSol > 0 && !(b.wG > 0 || b.wD > 0) && b.regard !== 'foreur' && !porteTube) regard.lerp(rSol, wSol);
    const aM = b.dedans ? armeMarche(t) : 0;
    poseAide.plie = (t < RC.bas ? PLIE_A : PLIE) * bs + ARME_R[0] * aM + descenteS(t); poseAide.penchePlus = (t < RC.bas ? PENCHE : PENCHE_V) * bs * (2 - bs) + ARME_R[1] * aM;
    // fin du tirage : le bas du tube sort des tiges, il en prend le poids genoux pliés (revenus à RC.main, où la sortie
    // au mât prend le relais ; valeur non validée)
    if (e.etape === 4 && b.dedans && t > RC.main - 0.8 && t < RC.main) poseAide.plie += 0.05 * Math.min(lisse((t - RC.main + 0.8) / 0.4), 1 - lisse((t - RC.main + 0.17) / 0.17));
    const cT = b.dedans ? corpsTir(t) : null, cD = corpsGeste(t); // (tirage ; décrochage, nouvelle tige)
    if (cT) { poseAide.plie += cT.plie; poseAide.penchePlus += cT.penche; }
    if (cD) { poseAide.plie += cD.plie; poseAide.penchePlus += cD.penche; }
    // portage à la hanche : dos droit, contrepoids, genoux un peu fléchis (portage-hanche.js, corpsPortage), de la prise à la
    // hanche au mât jusqu'à l'arrivée au mât ; à la table, tenue de pose-table.js
    const wH = e.etape !== 4 || !b.dedans ? 0 : (t >= RC.bas && t < RC.arr) || (t >= RC.dep && t < RC.vide) ? 1
      : prisesHanche(t); // (tube vide au mât : la main droite doit l'atteindre)
    poseAide.tournePlus = (cT ? cT.tourne : 0) + (cD ? cD.tourne : 0);
    corpsPortage(poseAide, wH, t < RC.dep ? 1 : -0.5, 1 - lisse((Math.abs(_ta.p.x - PORTE_M.x) - 0.4) / 0.6));
    poseAide.inclineLat += (cT ? cT.lat : 0) + (cD ? cD.lat : 0) - (attend(t) > 0 ? 0.5 * piedAppui(t) : 0); // (en attendant : la hanche sort du côté chargé, les épaules restent au-dessus des pieds)
    // au mât sous charge, torsion du tronc vers les mains d'au plus TOR_MAT : il tourne avec les pieds (MAT_A et MAT_R)
    const wM = auMatPas(t);
    if (wM > 0) poseAide.tourneMax = mix(mix(0.45, TOR_MAT, wM), TORSION, wH);
    else if (wH <= 0 && e.etape === 4 && (t > RT.dep || b.salut > 0)) poseAide.tourneMax = mix(TORS_RT, 0.45, lisse((t - D_AJOUT + 1.3) / 1.2)); // (nouvelle tige, signe, porte : il tourne avec les pieds ; plafond relâché avant l'étape suivante, qui n'en a pas : 0,45 = torsion libre, sinon l'épaule sautait de 3 cm)
    if (e.etape === 4 && b.dedans && t < RC.decr) poseAide.pencheMax = mix(0.6, 0.12 + cD.penche, Math.min(lisse((t - PO.tube) / 0.4), 1 - lisse((t - RC.decr + 0.5) / 0.5))); // (décrochage : de même)
    if (e.etape === 4 && b.dedans && t > RC.vSol - 0.4 && t < RC.axe) poseAide.pencheMax = mix(0.6, 0.32, Math.min(lisse((t - RC.vSol + 0.4) / 0.5), 1 - lisse((t - RC.axe + 0.6) / 0.6))); // (levées du tube vide : dos droit, le bassin s'approche, les bras s'allongent)
    if (e.etape === 4 && b.dedans && t > RT.prise) poseAide.pencheMax = mix(mix(mix(0.6, PENCHE_PORT, lisse((t - RT.prise - 0.2) / 0.7)), PENCHE_RT, lisse((t - RT.monte) / 0.5)), 0.1 + cD.penche, Math.min(lisse((t - RT.axe) / 0.4), 1 - lisse((t - RT.visse) / 0.5))); // (dos droit : le bassin va vers la tige ; vissage : le tronc suit CORPS_RT)
    // à la table et à la fin du vidage : tenue de pose-table.js (dos droit, ce sont les genoux qui plient)
    if (e.etape === 4 && b.dedans && t >= RC.arr && t < RC.dep) vidage.table.tenue(poseAide, 1);
    else if (!b.dedans && vidEnCours() && e.tv >= vidage.V.retour0 - 0.7) vidage.table.tenue(poseAide, portNaturel(t).w);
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
    const nat = Math.max(kN.w, brasMat(t));
    // (tube vide, bout posé : la main gauche passe du dessous du bras à la poitrine ; coude simplement bas et en arrière,
    // le coude naturel sautait par-dessus le tube)
    const kG = e.etape === 4 && _ta.b.dedans ? Math.min(lisse((t - TM.pose + 0.95) / 0.35), 1 - lisse((t - TM.pose - 0.75) / 0.4)) : 0;
    poseAide.brasNaturel = kG > 0 ? [nat * (1 - kG), nat] : nat; poseAide.cap = _ta.cap + kN.biais - 0.12 * attend(t) - 0.25 * voitForeur(t) + (cT ? cT.cap : 0) + (cD && t > RT.arrive ? PART_BASSIN * cD.tourne : 0); // (en attendant : un peu tourné vers la foreuse ; vissage : le bassin commence le tour des épaules)
    poseAide.bob = pasAide.bob;
  }

  // ------------------------------------------------------------ textes
  const TB = vidage.table.P; // instants des gestes à la table, depuis RC.arr
  const PHASES = [
    [LEV[1] + 0.1, 'Fin de passe (end of run) : rotation arrêtée, eau coupée ; la tête lève un peu les tiges (rods) : la carotte (core) casse au fond.'],
    [RC.ov0, 'Le serre-tiges retient les tiges levées, le mandrin (chuck) s\'ouvre.'],
    [RC.ov1, 'L\'overshot pendu côté foreuse revient dans l\'axe, derrière le mandrin.'],
    [RC.desc, 'L\'overshot descend dans le train de tiges (rod string) au bout du câble (wireline), par son poids.'],
    [RC.acc, 'Au fond, il accroche la lance (spearhead) du tube intérieur (inner tube) plein.'],
    [RC.sort, 'Le treuil (winch) remonte le tube plein ; l\'aide-foreur attend dehors, porte fermée et verrouillée.'],
    [PO.e2, 'L\'overshot arrive sous la poulie du mât : la tête du tube sort à l\'arrière du mandrin. Treuil arrêté.'],
    [PO.tube, 'Treuil arrêté : l\'aide-foreur entre et monte sur le plancher secondaire, derrière la tête.'],
    [RC.deg, 'Il pousse le manchon de libération (release sleeve) : les cliquets (lifting dogs) lâchent la lance.'],
    [RC.decr, 'Il accompagne l\'overshot de la main droite, puis le lâche : il reste pendu au câble, côté foreuse.'],
    [RC.main, 'Il tire le tube hors des tiges, une main après l\'autre, du bassin et des jambes, doigts loin du bord : plus de 45 kg (100 lb) plein.'],
    [RC.sol, 'Le tube s\'appuie sur l\'arrière du mât ; il guide le bas (arrache-carotte, core lifter) jusqu\'au plancher.'],
    [TM.a0, 'Mains entre la hanche et la poitrine, il décolle le tube du mât, le bout au plancher.'],
    [TM.a1, 'Bout du tube au plancher, tenu à deux mains : il descend sur la marche, un pied à la fois, en regardant où il pose le pied.'],
    [TM.b0, 'Les pieds sur la marche, il fait pivoter le tube sur son bout vers la porte, sans le redresser.'],
    [TM.b1, 'Le bas du tube reste au plancher, les deux mains dessus : il descend au plancher, un pied à la fois, en regardant où il pose le pied.'],
    [TM.leve, 'Les pieds au plancher, il finit de pivoter le tube vers la porte et l\'abaisse à la hanche, le bout encore au plancher.'],
    [RC.bas, 'Genoux pliés, dos droit, il soulève un peu le bout pour trouver le point d\'équilibre, replace la main, puis lève avec les jambes : tube contre la hanche.'],
    [RC.arr, 'Il porte le tube plein sous le bras droit, contre la hanche, par la porte de la clôture, jusque devant le coffre.'],
    [RC.arr + TB.touche[1], 'Il plie les genoux avec le tube : la lance (spearhead) descend au plancher, tout doucement.'],
    [RC.arr + TB.f1, 'Il se relève en avançant sous le haut du tube, main droite dessous, et l\'amène devant la bracket.'],
    [RC.arr + TB.va[1], 'Il enfile le haut dans le creux du Y : le tube repose sur le plancher et la bracket, ses mains restent dessus.'],
    [RC.arr + TB.bord[1], 'Pieds écartés, genoux pliés, mains dessous, il lève la lance avec les jambes et la pose sur le bord de la caisse.'],
    [RC.arr + TB.lache + 0.6, 'Cuisses contre la table, il pousse la lance en appui sur la caisse et vérifie l\'appui à deux mains avant de lâcher : le tube plein est posé dans la bracket.'],
    [RC.dep, 'Il va au tube vide, couché sur la caisse le long du coffre, et le prend à la hanche, genoux pliés.'],
    [RC.vide, 'Il rapporte le tube vide sous le bras gauche, contre la hanche, par la porte de la clôture, jusqu\'au mât.'],
    [TM.rb1, 'Au mât, genoux pliés, il pose le bout au plancher et fait pivoter le tube vide vers le mât.'],
    [TM.rb0, 'Face au tube, bout au plancher, les deux mains dessus, il monte sur la marche, un pied à la fois, en regardant où il pose le pied.'],
    [TM.ra1, 'Les pieds sur la marche, il fait pivoter le tube vers le mât.'],
    [TM.ra0, 'Le bas du tube reste au plancher, les deux mains serrées dessus : il monte sur le plancher secondaire, un pied à la fois.'],
    [RC.axe, 'Il appuie le tube à l\'arrière du mât, puis le remet dans l\'axe.'],
    [RC.enfile, 'Il engage le bout du tube vide dans les tiges, l\'accompagne des deux mains, puis le lâche : il glisse par son poids (trou descendant).'],
    [RT.arrive + 0.2, 'Tube vide dans les tiges. Porte ouverte, hydraulique bloquée : il descend chercher une nouvelle tige (rod) au rack.'],
    [RT.tire, 'Au rack, il prend la tige debout à deux mains et la dégage, genoux pliés, dos droit.'],
    [RT.pied, 'Il la porte debout, à deux mains contre lui, et pose le bout mâle au plancher, au pied des marches.'],
    [RT.pied + 2.4, 'Face au mât, la tige à côté de lui, bout au plancher : il monte sur la marche, un pied à la fois, en regardant où il pose le pied.'],
    [RT.monte, 'Il monte sur le plancher secondaire ; une main tient toujours la tige, qui penche vers le mât à mesure qu\'il avance.'],
    [RT.sol, 'Il appuie la tige à l\'arrière du mât, le bout mâle encore au plancher.'],
    [RT.axe, 'De côté, main par-dessus main, il lève le bout mâle et met la tige dans l\'axe, derrière le mandrin.'],
    [RT.visse, 'Il engage le filet et la visse à la main sur le train de tiges (rod string), que le serre-tiges retient.'],
    [PO.s2, 'Tige vissée à la main : il la lâche et attend le signe du foreur.'],
  ];
  const AJOUT = [
    [R2 + 5.1, 'Porte fermée et verrouillée, l\'aide-foreur attend dehors et regarde : la tête recule au bout de sa course (stroke), le long de la tige.'],
    [ctx.T_TRAIN + DR, 'Le mandrin se ferme sur la nouvelle tige et la rotation, lente, serre le joint ; le serre-tiges retient le train.'],
    [LEV2[0] - 0.4, 'L\'eau pousse le tube vide jusqu\'au fond, où il se verrouille.'],
    [Infinity, 'Serre-tiges ouvert : la tête redescend les tiges (rods), la couronne (bit) revient au fond. La course suivante peut commencer.'],
  ];
  const MANUT = {
    verrou: 'Avant d\'entrer dans l\'enceinte, tout est arrêté. Dès que le verrou est tiré, le voyant passe au rouge : plus aucune fonction hydraulique ne peut marcher.',
    entre: 'Treuil arrêté et voyant rouge : aucune fonction hydraulique ne marche pendant que l\'aide-foreur est dans l\'enceinte.',
    doigts: 'Mains hors de la bouche de l\'overshot et des cliquets ; l\'overshot décroché reste pendu au câble.',
    tirage: 'Tube plein : plus de 45 kg (100 lb). Coudes pliés, mains sous les épaules, une prise courte à la fois.',
    remise: 'Tube vide dans l\'axe : mains sous les épaules, doigts hors du bout des tiges.',
    tige: 'Tige (rod) : un bout toujours sur un appui, dos droit, genoux pliés, mains sous les épaules ; jamais au-dessus de la tête.',
    visse: 'Tige dans l\'axe : mains sous les épaules, doigts hors du joint. Porte ouverte : le mandrin et la rotation sont bloqués.',
    dos: 'Tube plein : plus de 45 kg (100 lb). Bout au plancher et deux mains sur le tube pour changer de niveau ; il tourne avec ses pieds ; genoux pliés, dos droit ; jamais au-dessus de la tête.',
    dosVide: 'Tube vide : bout au plancher et les deux mains sur le tube pour changer de niveau ; dos droit, genoux pliés, jamais au-dessus de la tête.',
    videTable: 'Tube vide : dos droit, genoux pliés, mains sous les épaules ; il se tourne avec ses pieds, à petits pas.',
    port: 'Tube plein : plus de 45 kg (100 lb). Sous le bras, contre la hanche : une main dessous, l\'autre devant ; dos droit, coudes près du corps.',
    portVide: 'Tube vide sous le bras, une main dessous, l\'autre devant : regarde ton chemin et le cadre de la porte.',
    carotte: 'Doigts jamais devant la bouche du tube, ni entre la carotte (core) et la caisse.',
    bascule: 'Pieds placés d\'abord : la lance descend au plancher sans choc, puis le haut va au Y ; mains sous les épaules.',
    leve: 'Tube plein : plus de 45 kg (100 lb). Pieds écartés et fixes, genoux pliés, dos droit, mains dessous : ce sont les jambes qui lèvent.',
    pousse: 'La lance sur le bord de la caisse, puis poussée en appui : cuisses contre la table, doigts hors du bord.',
  };
  /** Ligne « en ce moment » de l'étape 5 (null hors de l'étape 5 : phaseVidage). */
  function phase(t) {
    const b = ctx.enceinteA(4, t, _bP);
    if (b.bloc && t >= PO.e2 && t < PO.tube) return 'Treuil arrêté : l\'aide-foreur tire le verrou, entre et monte sur le plancher secondaire.';
    if (b.bloc && b.phase === 'vert' && t >= PO.s2) return 'Voyant vert : porte fermée et verrouillée, personne dans l\'enceinte.';
    if (b.bloc && t >= PO.s2) return b.signe !== null && b.signe < 2 ? 'Le foreur fait signe à l\'aide-foreur de sortir avant de reculer la tête.' : 'L\'aide-foreur sort, ferme la porte et pousse le verrou (voyant vert).';
    if (t < PO.s2) return PHASES.find(([x]) => t < x)?.[1] ?? null;
    return AJOUT.find(([x]) => t < x)?.[1] ?? null;
  }
  const _bP = enc.etat();
  function consigne(t) {
    // (le voyant reste vert tant que le verrou n'est pas tiré : le bandeau disait « voyant rouge » 0,9 s trop tôt)
    if (t >= PO.e2 && t < PO.tube) return ctx.enceinteA(4, t, _bP).phase === 'deverrouille' ? MANUT.verrou : MANUT.entre;
    if (t >= PO.tube && t < RC.decr) return MANUT.doigts;
    if (t >= RC.decr && t < RC.main) return MANUT.tirage;
    if (t >= RC.axe && t < RC.enfile) return MANUT.remise;
    if (t >= RT.arrive && t < RT.axe) return MANUT.tige;
    if (t >= RT.axe && t < PO.s2) return MANUT.visse;
    if (t >= RC.bas && t < RC.arr) return MANUT.port; // portage à la hanche
    if (t >= RC.dep && t < RC.vide) return MANUT.portVide;
    if (t >= RC.arr && t < RC.arr + TB.va[1]) return MANUT.bascule; // devant le coffre : le haut monte au creux du Y (2 m)
    if (t >= RC.arr && t < RC.arr + TB.bord[0]) return MANUT.leve;
    if (t >= RC.arr && t < RC.arr + TB.lache + 0.6) return MANUT.pousse;
    if (t >= RC.main && t < RC.arr) return MANUT.dos; // tube plein : au mât, puis à la table
    if (t >= RC.arr && t < RC.vide) return MANUT.videTable;
    if (t >= RC.vide && t < RC.axe) return MANUT.dosVide; // tube vide : pris à la table, remis au mât
    return null;
  }
  // Vidage, de la porte aux clés raccrochées (avant V.retour0) : textes plus courts que ceux de vidage-carotte.js,
  // reconnus par leur début (le bloc porte la profondeur)
  const VID_COURT = [
    ['L\'aide-foreur (helper) va vider', 'L\'aide-foreur (helper) va à la table vider le tube plein posé sur la bracket du coffre.'],
    ['Il décroche les deux clés', 'Il décroche les deux clés à tube (tube wrenches) et les porte basses.'],
    ['Il pose les clés au joint :', 'Clés au joint : la gauche sur la tête (backend), la droite sur le tube.'],
    ['La clé de la tête (backend) retient', 'La clé de la tête (backend) retient ; il tire celle du tube vers le bas : la tête décolle.'],
    ['Il reprend les deux clés', 'Il reprend les deux clés à tube et les porte basses.'],
    ['Cette fois la clé du tube retient', 'La clé du tube retient ; il tire celle de la tête (backend) vers le bas : la tête est serrée.'],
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
    if (vidage.surChemin(tv) || (tv >= V.retour0 && tv < V.revisse)) return MANUT.videTable;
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
    RC, PO, RT, R2, DR, POMPE, LEV, LEV2, leveTiges, D_AJOUT, tA, T0_AJOUT, ARRET, tigeM, tigesRack, rangT, N_RACK, rackVide: () => prises() >= N_RACK,
    enceinte4, vidage, vidEnCours, poserRecup, poserAide, phase, consigne, phaseVidage, consigneVidage, treuil,
    recupVu, overshot, tubePlein, tubeVide, cable, TUBE_L, OV_L, L_TETE, R_TUBE, X_CROISE, P_COIN, F_SOL, C_HANCHE,
    posteT: POSTE_T, sortieAide: S_AJOUT, entreeAide: E_TUBE,
    essai: { bout: () => e.tige, axe, pas: () => [PAS_MAT, PAS_VMAT, PAS_MAT, PAS_VMAT, E_TUBE.dTotal],
      trajet: (t) => { const o = trajetAide(t, { p: new THREE.Vector3(), cap: 0, d: 0, kv: 0, b: enc.etat() }); return [o.p.x, o.p.z, o.cap, o.d]; } }, // essais : bout arrière des tiges, point de l'axe (repère du mât → monde)
  };
}
