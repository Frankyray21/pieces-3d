// P117 — Tuyauterie hydraulique 628-2443 « Hydraulic Plumbing » (manuel 2011076, pages 92 à 97 ; feuilles P117 à
// P122) : circuit fermé de translation (« LP12 MPV closed loop tram circuit », schéma 628-2441, feuille P232).
// Montage posé sur le porteur : REPÈRE DU PORTEUR (dim.js : origine au sol sous l'axe d'articulation, x vers l'avant,
// y vers le haut, z vers la droite) ; posé à l'identité par P081 (et, par lui, par la ligne 7 de P028).
//
// SOURCES ET LIMITES. Les trois pages de dessin (92, 94, 96) ne portent que « Please see full size drawing at end of
// section » : le dessin grand format N'EST PAS dans le PDF (les grandes feuilles de la fin sont les schémas 628-2440,
// 628-2441 et le schéma électrique). Places des composants et tracés des boyaux sont donc ESTIMÉS, d'après le schéma
// 628-2441 (qui relie quoi), les tailles et longueurs codées dans les numéros de boyaux (H606-MMM-033 : boyau -20 de
// 33 po), les photos ph26 (côté gauche : filtre de gavage « HYDRAULIC CHARGE PRESSURE FILTER » devant le capot,
// groupe de filtration et lance sur le garde-boue, coupleurs au-dessus du caisson du réservoir) et les passages
// prévus dans les modèles voisins (ouverture basse de la tôle avant du capot de transmission P047, trous de boyaux du
// cadre avant P003 : traverse à 40 po, cloison à 62 po, flancs à 70 po).
//
// Implantation retenue :
// - pompe d'avancement à pistons 1012935 (1) sur la cloche de P051 (face x = −1,30), sa bride arrière SAE C à
//   x = −1,00 (face de la pompe de P083, montée en tandem par les 4 vis 3/4 × 1-3/4 et rondelles 14 / 15) ;
// - sous le capot de transmission, côté gauche, sur la console (4) : blocs de translation arrière (8) et avant (7)
//   côte à côte, bloc de retournement (10) au-dessus, valve de balayage (6) sur lui, valve de contrôle de traction
//   (5) sur le flanc intérieur du bloc avant ;
// - sur le couvercle du caisson du réservoir gauche (628-2444, P143) : bloc des électrovalves (9 : desserrage des
//   freins, changement de cylindrée) et bloc de remorquage (13) ; tôle de traversée (83) accrochée au bout avant du
//   garde-boue gauche : manomètre de gavage (90), coupleurs de remorquage et de remplissage (91 à 94), deux
//   traversées (84) ; filtre de gavage 1013412 (11, P137) pendu devant le capot moteur à gauche (photo) ;
// - groupe de filtration portatif (111, P139) sur la tablette du garde-boue gauche, lance rangée (113, P141).
// Boyaux (une ligne par boyau) : pompe ↔ bloc de retournement ↔ blocs de translation ; bloc avant → moteurs avant
// par l'ouverture du capot de transmission, par-dessus l'articulation, dans le V du cadre avant, par les trous des
// traverses et des flancs ; bloc arrière → moteurs arrière par-dessous le capot moteur, le long du flanc du cadre,
// par des traversées (84) dans le dessus du caisson de l'essieu oscillant ; aspiration et retours au réservoir
// gauche par l'avant du caisson ; drains des moteurs avant par-dessous l'articulation.
// Pièces de situation (REF) : moteurs de roue arrière (2, P123, ×2 dans un objet, aux places de P181) et avant (3,
// P133, ×2, places de P183), filtre (11, P137 sans son élément) et son élément (12), groupe de filtration (16, P139
// ligne 2), blocs et valves (5 à 10, 13), raccords 23 et 32.
// Cotes : tailles des raccords et des boyaux d'après les désignations (n° de taille en 1/16 po : -6, -8, -10, -12,
// -16, -20), vis M10 × 40 et 3/4 × 1-3/4 (liste), brides 4 vis des orifices des moteurs (P131) ; dimensions des
// blocs, de la pompe (Ø 0,20 × 0,30 m) et du manomètre estimées. Hors tout ≈ x −2,1 → 2,8, y 0,3 → 1,9,
// z −1,0 → 0,7 m (sans les moteurs).
import * as THREE from 'three';
import { inch, ROUE, RAIL, ESSIEU_AV } from '../dim.js';
import { AR } from './P028.js';
import { ESSIEU_CORPS as ESSIEU_AR, recalerSiSeul } from '../recalage.js'; // essieu arrière en cotes du corps (recalage : voir recalage.js)
import { sousOu, sansRefs, sansAjouts } from '../outils.js';
import { assouplir, tubeSouple, emboutCoude } from '../cassette/souple.js';
import { MOT } from './P127.js';
import { ZM, poseMoteur, moteurSecours } from './P181.js';
import { POSE2444 } from './P143.js';
import { RES2444 } from './P145.js';
import { fitStraight, fitElbow, fitTee, fitReducer, fitPlug, placeFit, bolt as vis, washer as rondelle } from '../../du311-std/parts/_engine.js';

const I = inch;
/** Tôle de traversée 628-3807 : dessus horizontal (y), bord arrière contre le garde-boue, étendue en z. */
export const PLAQUE = { x0: -1.114, x1: -1.0, y: 1.4, z0: -0.965, z1: -0.745, t: 0.006 };
const COL = [-1.085, -1.035];
const RANG = [-0.945, -0.9, -0.855, -0.81, -0.765];
/** Bout du coupleur de remplissage de la tôle de traversée (repère du porteur). */
export const COUPLEUR_REMPLISSAGE = [COL[1], PLAQUE.y + 0.045, RANG[4]];

// Rayon extérieur des boyaux selon la taille (2 nappes ; 4 nappes pour -20).
const RB = { 6: 0.0105, 8: 0.0125, 10: 0.0145, 12: 0.0165, 16: 0.0205, 20: 0.025 };

export default function P117(api) {
  const { S } = api;
  const { at, group, box, cyl, lathe, merged } = S;
  const V = (a) => new THREE.Vector3(...a);
  const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
  const unit = (d) => { const n = Math.hypot(...d); return d.map((v) => v / n); };
  /** Objet construit le long de +y local, amené sur dir, posé en p ; spin autour de dir. */
  const poser = (obj, p, dir, spin = 0) => {
    const inner = new THREE.Group();
    inner.add(obj);
    inner.rotation.y = spin;
    const g = new THREE.Group();
    g.add(inner);
    g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), V(dir).normalize());
    g.position.set(...p);
    return g;
  };

  // ------------------------------------------------------------------ raccords
  // Type de chaque ligne de raccord (d'après sa désignation) : [genre, taille orifice, taille de sortie].
  const TYPE = {
    18: ['coude', 8, 8], 19: ['droit', 12, 8], 24: ['te', 12], 25: ['coude', 10, 12], 26: ['droit', 20, 20], 27: ['coude', 12, 12],
    28: ['droit', 6, 6], 29: ['coude45', 6, 6], 30: ['coude', 20, 16], 31: ['reduc', 16, 12], 33: ['coude', 16, 12], 35: ['coude', 6, 6],
    36: ['te', 6], 37: ['coude45', 12, 12], 38: ['droit', 10, 10], 39: ['coude', 10, 6], 40: ['te', 12], 41: ['reduc', 12, 6],
    43: ['droit', 32, 20], 44: ['reduc', 16, 12], 45: ['droit', 6, 6], 46: ['droit', 20, 16], 47: ['bouchon', 6], 48: ['bouchon', 12],
    49: ['bouchon', 20], 82: ['te', 10], 85: ['droit', 12, 12], 86: ['te', 12], 87: ['droit', 8, 8], 89: ['droit', 12, 8],
    96: ['droit', 4, 6], 97: ['droit', 8, 8], 98: ['droit', 12, 12], 99: ['droit', 8, 8], 109: ['droit', 12, 8], 114: ['droit', 6, 6],
    23: ['long', 16, 16], 32: ['bouchon', 6],
  };
  const TAILLE = { 4: 7 / 16, 6: 9 / 16, 8: 0.75, 10: 0.875, 12: 1.0625, 16: 1.3125, 20: 1.625 };
  void fitPlug;
  const faire = (ref) => {
    const [g, a, b] = TYPE[ref];
    if (g === 'droit') return fitStraight(S, a, b);
    if (g === 'coude') return fitElbow(S, a, b);
    if (g === 'coude45') return fitElbow(S, a, b, { angle: 45 });
    if (g === 'te') return fitTee(S, a);
    if (g === 'reduc') return fitReducer(S, a, b);
    if (g === 'bouchon') {
      // Bouchon ORB : six-pans à collerette (joint torique non représenté).
      const t = I(TAILLE[a] || 0.75) / 2;
      const o = lathe([[0, -t * 1.2], [t, -t * 1.2], [t, 0], [t * 1.75, 0], [t * 1.75, t * 0.15], [t * 1.6, t * 0.25], [t * 1.6, t * 0.95], [t * 1.4, t * 1.05], [0, t * 1.05]], 'zinc', { seg: 6 });
      return { obj: o, tip: [0, t * 1.05, 0], dir: [0, 1, 0] };
    }
    // Mamelon long 3 po (S4962-DS16-16-3.00) : six-pans et deux bouts mâles.
    const f = fitStraight(S, a, b);
    const L = I(3);
    const obj = group(f.obj, at(cyl(I(0.5), L - 0.04, 'zinc', { seg: 12 }), [0, f.tip[1] + (L - 0.04) / 2 - 0.01, 0]));
    return { obj, tip: [0, f.tip[1] + L - 0.04, 0], dir: [0, 1, 0] };
  };
  const ecl = (n, k = 0.12) => unit(n).map((v) => v * k);
  /** Raccord de la ligne ref posé sur l'orifice (face p, normale n), sortie vers want ; renvoie le bout mâle. */
  const raccord = (ref, p, n, want = null, e = null) => {
    const r = placeFit(THREE, faire(ref), p, n, want);
    api.part(String(ref), r.obj, e || ecl(n));
    return { tip: r.tip, dir: r.dir, branch: null };
  };
  /** Té : renvoie la sortie droite et la branche (en repère porteur). */
  const te = (ref, p, n, want) => {
    const f = faire(ref);
    const r = placeFit(THREE, f, p, n, want);
    const m = new THREE.Matrix4();
    const inner = r.obj.children[0];
    // Branche tournée au plus près de want.
    let best = -2, spin = 0;
    for (let k = 0; k < 8; k++) {
      inner.rotation.y = (k * Math.PI) / 4;
      r.obj.updateMatrixWorld(true);
      const d = V([0, 0, 1]).transformDirection(inner.matrixWorld);
      const sc = want ? d.dot(V(want).normalize()) : 0;
      if (sc > best) { best = sc; spin = inner.rotation.y; }
    }
    inner.rotation.y = spin;
    r.obj.updateMatrixWorld(true);
    m.copy(inner.matrixWorld);
    const br = V(f.branch).applyMatrix4(m).toArray();
    const bd = V([0, 0, 1]).transformDirection(m).toArray();
    api.part(String(ref), r.obj, ecl(n));
    return { tip: r.tip, dir: r.dir, branch: { tip: br, dir: bd } };
  };
  /** Bouchon JIC (FF2138) sur un bout mâle. */
  const capuchon = (ref, B) => {
    const o = group(lathe([[0, 0], [0.012, 0], [0.012, 0.012], [0.009, 0.016], [0, 0.016]], 'zinc', { seg: 6 }));
    api.part(String(ref), poser(o, add(B.tip, B.dir, -0.012), B.dir), ecl(B.dir, 0.1));
  };

  // ------------------------------------------------------------------ boyaux
  const longueurs = [], rang = {};
  /** Boyau ref de taille dash, du bout A au bout B (chacun { tip, dir } sortant de l'orifice), par les points via. */
  // (vers dans A ou B : embout coudé à 90° tourné de ce côté, là où la place manque devant l'orifice ; objet : tête de bride)
  const boyau = (ref, dash, A, B, via = [], e = [0, 0.15, 0]) => {
    const r = RB[dash], extras = [];
    [A, B] = [A, B].map((Q) => { if (Q.objet) extras.push(Q.objet); if (!Q.vers) return Q; const c = emboutCoude(S, Q.tip, Q.dir, Q.vers, r); extras.push(c.objet); return { tip: c.p, dir: c.d }; });
    const k = r * 5.2, douille = Math.min(r * 4.3, 0.062);
    // (droit dans la douille à chaque bout, puis courbe d'au moins huit rayons : voir cassette/souple.js)
    rang[ref] = (rang[ref] || 0) + 1;
    const pts = assouplir([A.tip, add(A.tip, A.dir, A.k ?? k), ...via, add(B.tip, B.dir, B.k ?? k), B.tip], r, { tete: douille, cle: `P117 ${ref}.${rang[ref]}` });
    const { geo, courbe: c, L: lg } = tubeSouple(pts, r, { radial: 9 });
    longueurs.push([ref, Math.round(lg / 0.0254)]);
    // Flexible allégé (une soixantaine de boyaux) : tube à 9 pans, embouts sertis simplifiés (écrou six-pans, douille).
    const h = S.tube([[0, 0, 0], [0, 0.1, 0]], r, 'hose', { ends: 'none', seg: 2, radial: 10 });
    h.geometry.dispose();
    h.geometry = geo;
    h.userData.trace = { cle: pts.infos.cle, pts, r, infos: pts.infos };
    const emb = [];
    for (const [t, sg] of [[0, 1], [1, -1]]) {
      const d = c.getTangentAt(t).multiplyScalar(sg).toArray();
      const R = r * 1.3;
      const L = Math.min(douille, lg * 0.28);
      emb.push(poser(lathe([[0, 0], [r * 1.25, 0], [r * 1.25, r * 1.1], [r * 0.9, r * 1.1], [r * 0.9, r * 1.4], [R, r * 1.5], [R, L - r * 0.4], [r * 1.02, L], [0, L]], 'steel', { seg: 10 }), c.getPointAt(t).toArray(), d));
      emb.push(poser(S.nut(r * 2.4, r * 1.1, 'steel'), c.getPointAt(t).toArray(), d));
    }
    h.add(merged(emb, 'steel'), ...extras);
    api.part(String(ref), h, e);
    return h;
  };
  const bout = (p, n) => ({ tip: p, dir: unit(n) });

  // ------------------------------------------------------------------ composants : formes
  /** Bloc foré (fonte d'aluminium ou acier zingué) à arêtes adoucies, lamages d'orifices sur les faces données. */
  const bloc = (c, s, mat, lamages = []) => {
    const g = group(box(s[0], s[1], s[2], mat, { r: 0.006, pos: c }));
    for (const [p, n, rl] of lamages) g.add(poser(cyl(rl, 0.002, 'darkSteel', { seg: 18 }), add(p, n, 0.0005), n));
    // Trous de fixation (dessus) et bouchons de perçage.
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(at(cyl(0.0055, 0.002, 'darkSteel', { seg: 10 }), [c[0] + sx * (s[0] / 2 - 0.012), c[1] + s[1] / 2 + 0.0005, c[2] + sz * (s[2] / 2 - 0.012)]));
    return g;
  };
  /** Cartouche à visser (six-pans) et bobine noire à connecteur, le long de dir depuis la face p. */
  const electrovalve = (p, dir, { bobine = true, r = 0.019 } = {}) => {
    const o = group(
      at(S.nut(0.03, 0.012, 'zinc'), [0, 0.006, 0]),
      at(cyl(0.008, 0.02, 'steel', { seg: 14 }), [0, 0.022, 0]),
    );
    if (bobine) {
      o.add(at(lathe([[0.008, 0], [r, 0], [r, 0.045], [0.008, 0.045]], 'black', { seg: 20 }), [0, 0.014, 0]));
      o.add(box(0.022, 0.028, 0.02, 'black', { r: 0.003, pos: [r + 0.006, 0.037, 0] }));
      o.add(at(S.nut(0.014, 0.008, 'zinc'), [0, 0.06, 0]));
    } else {
      o.add(at(S.nut(0.022, 0.016, 'zinc'), [0, 0.03, 0]));
      o.add(at(cyl(0.005, 0.012, 'steel', { seg: 10 }), [0, 0.045, 0]));
    }
    return poser(o, p, dir);
  };
  /** Bride 4 vis d'un orifice (demi-brides et collet) le long de n ; vis selon t ; renvoie le bout du collet. */
  const bride = (refKit, p, n, t, dash, { refVis = null, refFrein = null, a = 0.022, b = 0.019 } = {}) => {
    const rb = I(dash / 32);
    const T = 0.012 + rb * 0.25;
    const tz = new THREE.Vector3().crossVectors(V(n), V(t)).normalize().toArray();
    const g = group();
    const kit = group();
    for (const s of [-1, 1]) kit.add(poser(box(2 * a + 0.02, T, b + 0.01, 'zinc', { r: 0.002 }), add(add(p, n, 0.004 + T / 2 - T / 2), tz, s * (b + 0.01) / 2 + s * 0.0005), n));
    kit.add(poser(lathe([[rb, 0], [rb + 0.008, 0], [rb + 0.008, 0.006], [rb + 0.004, 0.006], [rb + 0.004, T + 0.02], [rb, T + 0.02], [rb, 0]], 'steel', { seg: 20 }), p, n));
    // L'orientation des demi-brides suit n ; on les tourne pour que leur long côté suive t.
    g.add(kit);
    api.part(refKit, g, ecl(n, 0.1));
    if (refVis) {
      for (const su of [-1, 1]) for (const sv of [-1, 1]) {
        const q = add(add(p, t, su * a), tz, sv * b);
        api.part(refFrein, poser(S.ring(0.0085, 0.0052, 0.0025, 'zinc', { seg: 12 }), add(q, n, T + 0.004), n), ecl(n, 0.16));
        api.part(refVis, poser(group(vis(S, 0.394, 1.575)), add(q, n, T + 0.0065), n), ecl(n, 0.22));
      }
    }
    return { tip: add(p, n, T + 0.02), dir: unit(n) };
  };

  /**
   * Tête de bride coudée d'un boyau (bloc à 90° serré sous les demi-brides) : posée en p (normale n, dessus des demi-brides à
   * T), elle tourne avant serrage et sort du côté vers. Rend le bout où commence le boyau.
   */
  const teteCoudee = (p, n, vers, dash, T = 0.012 + I(dash / 32) * 0.25) => {
    const rb = I(dash / 32), c = 2 * (rb + 0.0065), nn = V(n).normalize(), d = V(vers);
    d.addScaledVector(nn, -d.dot(nn)).normalize();
    const o = V(p).addScaledVector(nn, T + c / 2 - 0.0015), bl = box(c, c, c, 'steel', { r: 0.005 });
    bl.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(d.clone().cross(nn), d, nn)); bl.position.copy(o);
    const g = group(bl, poser(cyl(rb + 0.004, c / 2 + 0.014, 'steel', { seg: 18, pos: [0, (c / 2 + 0.014) / 2, 0] }), o.toArray(), d.toArray()));
    return { tip: o.clone().addScaledVector(d, c / 2 + 0.013).toArray(), dir: d.toArray(), objet: g };
  };

  // ================================================================== 1 — pompe d'avancement 1012935
  const P = { x0: -1.3, x1: -1.0, y: 1.38 };
  const pompe = {};
  {
    const g = group();
    const { x0, x1, y } = P;
    // Bride de montage SAE (carré à oreilles) contre la cloche.
    g.add(box(0.022, 0.2, 0.2, 'blackCast', { r: 0.02, pos: [x0 + 0.011, y, 0] }));
    // Corps (carter du barillet) et embase de la commande.
    g.add(at(lathe([[0, 0], [0.085, 0], [0.098, 0.012], [0.098, 0.15], [0.092, 0.16], [0, 0.16]], 'blackCast', { axis: 'x', seg: 40 }), [x0 + 0.022, y, 0]));
    // Couvercle arrière (pompe de gavage, orifices A et B sur les flancs), pilote SAE C et sa face.
    g.add(box(0.095, 0.19, 0.2, 'blackCast', { r: 0.012, pos: [x1 - 0.025 - 0.0475, y - 0.01, 0] }));
    g.add(at(cyl(0.0635, 0.025, 'blackCast', { axis: 'x', seg: 36 }), [x1 - 0.0125, y, 0]));
    g.add(at(cyl(0.05, 0.002, 'darkSteel', { axis: 'x', seg: 32 }), [x1 - 0.001, y, 0]));
    // Commande électrique de cylindrée (côté gauche) : boîtier, deux bobines, connecteurs.
    g.add(box(0.11, 0.08, 0.05, 'blackCast', { r: 0.006, pos: [x0 + 0.1, y - 0.005, -0.12] }));
    for (const dx of [-0.03, 0.03]) {
      g.add(at(cyl(0.017, 0.035, 'black', { axis: 'z', seg: 18 }), [x0 + 0.1 + dx, y - 0.005, -0.162]));
      g.add(box(0.02, 0.022, 0.016, 'black', { r: 0.002, pos: [x0 + 0.1 + dx, y + 0.022, -0.17] }));
    }
    // Plaque signalétique.
    g.add(at(box(0.05, 0.03, 0.001, 'lightGrey'), [x0 + 0.11, y + 0.04, 0.099]));
    api.part('1', g, [0, 0.35, 0], { labelAt: [x0 + 0.1, y + 0.1, 0] });
    pompe.A = [-1.065, y, -0.1];
    pompe.B = [-1.065, y, 0.1];
    pompe.S = [-1.065, y - 0.105, 0.02];
    pompe.L1 = [x0 + 0.2, y + 0.05, 0.088];
    pompe.L2 = [x0 + 0.17, y + 0.05, -0.088];
    pompe.E = [x0 + 0.05, y + 0.097, -0.03];
    pompe.G = [x0 + 0.1, y + 0.097, -0.03];
    pompe.M = [x1 - 0.04, y + 0.085, 0.05];
    pompe.M2 = [x1 - 0.04, y + 0.085, -0.05];
    pompe.X = [x0 + 0.1, y - 0.045, -0.12];
  }
  // 14 / 15 — vis 3/4 × 1-3/4 et rondelles trempées de la bride de la pompe en tandem (sur la face SAE C).
  for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const q = [P.x1 + 0.018, P.y + u * I(2.25), v * I(2.25)];
    api.part('15', at(rondelle(S, 0.75), q, [0, 0, -Math.PI / 2]), [0.25, 0, 0]);
    api.part('14', at(vis(S, 0.75, 1.75), add(q, [1, 0, 0], I(0.1)), [0, 0, -Math.PI / 2]), [0.4, 0, 0]);
  }

  // ================================================================== 4 — console des blocs (628-2449) et support du filtre
  const ST = { z0: -0.345, z1: -0.175, yb: 1.008 }; // console : dessus à yb
  const B8 = { c: [-1.0625, ST.yb + 0.045, -0.26], s: [0.145, 0.09, 0.17] };
  const B7 = { c: [-0.9075, ST.yb + 0.045, -0.26], s: [0.135, 0.09, 0.17] };
  const yb2 = ST.yb + 0.16; // dessus de la tablette haute
  const B10 = { c: [-0.995, yb2 + 0.045, -0.26], s: [0.21, 0.09, 0.17] };
  const FIL = { pos: [-1.055, 1.735, -0.66] }; // dessus de la tête du filtre de gavage (P137), orifices selon z
  {
    const g = group();
    // Tablette basse sur quatre pieds (sur le dessus du cadre motorisé), tablette haute sur quatre montants.
    g.add(box(0.33, 0.008, 0.17, 'red', { r: 0.002, pos: [-0.985, ST.yb - 0.004, -0.26] }));
    // (pieds sur le dessus du cadre : à l'avant sur la tôle de dessus du caisson, à l'arrière sur une barre soudée à la
    //  fourrure gauche du capot de transmission ; le dessous reste libre pour le couloir du faisceau P077)
    for (const x of [-1.135, -0.95]) for (const z of [-0.325, -0.195]) g.add(box(0.02, ST.yb - 0.008 - 1.0, 0.02, 'red', { pos: [x, (ST.yb - 0.008 + 1.0) / 2, z] }));
    g.add(box(0.04, 0.008, 0.19, 'red', { pos: [-1.135, 0.996, -0.275] }));
    g.add(box(0.23, 0.008, 0.17, 'red', { r: 0.002, pos: [B10.c[0], yb2 - 0.004, -0.26] }));
    for (const x of [-1.1, -0.89]) for (const z of [-0.339, -0.181]) g.add(box(0.012, yb2 - ST.yb, 0.012, 'red', { pos: [x, (yb2 + ST.yb) / 2 - 0.004, z] }));
    // Équerre du filtre : patte verticale sur la face avant du capot moteur, bras horizontal au-dessus de la tête.
    const xf = AR.capot.x1 + 0.008;
    g.add(box(0.006, 0.17, 0.09, 'red', { r: 0.002, pos: [xf, 1.68, -0.49] }));
    g.add(box(0.12, 0.008, 0.25, 'red', { r: 0.002, pos: [xf + 0.06, FIL.pos[1] + 0.016, -0.58] }));
    g.add(S.weld([[xf + 0.003, FIL.pos[1] + 0.012, -0.535], [xf + 0.003, FIL.pos[1] + 0.012, -0.445]], 0.005, 'red'));
    for (const z of [-0.52, -0.46]) g.add(at(S.bolt(0.008, 0.02, 'zinc', { axis: 'x' }), [xf + 0.004, 1.63, z]));
    api.part('4', g, [0, -0.2, -0.2], { labelAt: [-1.13, 0.98, -0.34] });
  }

  // ================================================================== blocs et valves (REF)
  const ports = {};
  // 8 — bloc de translation arrière (sorties vers l'arrière, entrées par la face gauche).
  api.part('8', bloc(B8.c, B8.s, 'castAlu', []), [-0.1, 0.12, -0.15], { labelAt: [B8.c[0], B8.c[1] + 0.05, B8.c[2] - 0.09] });
  // 7 — bloc de translation avant (sorties vers l'avant, entrées par la face gauche).
  api.part('7', bloc(B7.c, B7.s, 'castAlu', []), [0.1, 0.12, -0.15], { labelAt: [B7.c[0], B7.c[1] + 0.05, B7.c[2] - 0.09] });
  // 10 — bloc de retournement (tablette haute) : entrées A / B de la pompe à droite, départs vers 7 et 8 à gauche.
  api.part('10', bloc(B10.c, B10.s, 'castAlu', []), [0, 0.25, -0.12], { labelAt: [B10.c[0], B10.c[1] + 0.05, B10.c[2] - 0.09] });
  // 6 — valve de balayage 1012937 sur le dessus du bloc de retournement : corps, tiroir navette, clapet de tarage.
  {
    const c = [B10.c[0] - 0.03, yb2 + 0.09 + 0.03, -0.26];
    const g = group(box(0.09, 0.06, 0.08, 'steel', { r: 0.005, pos: c }));
    for (const s of [-1, 1]) g.add(at(S.nut(0.026, 0.014, 'zinc', { axis: 'z' }), [c[0], c[1], c[2] + s * 0.047]));
    g.add(electrovalve([c[0] + 0.045, c[1], c[2]], [1, 0, 0], { bobine: false }));
    api.part('6', g, [0, 0.3, 0]);
    ports.f6A = [c[0] - 0.025, c[1] + 0.03, c[2] + 0.02];
    ports.f6B = [c[0] - 0.025, c[1] + 0.03, c[2] - 0.02];
    ports.f6T = [c[0] + 0.02, c[1] + 0.03, c[2]];
  }
  // 5 — valve de contrôle de traction 1012950 sur le flanc intérieur du bloc avant : deux électrovalves.
  {
    const zf = B7.c[2] + B7.s[2] / 2;
    const g = group(box(0.1, 0.07, 0.03, 'steel', { r: 0.004, pos: [B7.c[0], B7.c[1], zf + 0.015] }));
    for (const dx of [-0.028, 0.028]) g.add(electrovalve([B7.c[0] + dx, B7.c[1], zf + 0.03], [0, 0, 1], { r: 0.016 }));
    api.part('5', g, [0, 0, 0.25]);
    ports.tcv = [B7.c[0], B7.c[1] + 0.035, zf + 0.02];
  }

  // 9 — bloc des électrovalves (freins, cylindrée) et 13 — bloc de remorquage, sur le couvercle du caisson gauche.
  const yC = 1.24; // dessus du couvercle du caisson avant gauche (P028)
  const B9 = { c: [-0.93, yC + 0.03, -0.91], s: [0.14, 0.06, 0.08] };
  const B13 = { c: [-0.61, yC + 0.035, -0.905], s: [0.13, 0.07, 0.09] }; // (à 18,5 cm du bloc 9 : la place des boyaux 69 et 70 entre les deux)
  // Corps des blocs 9 et 13 : 4 mm devant la tôle du coffre (P047) qu'ils traversent, sinon les deux faces papillotent.
  const saillie = ({ c, s }) => [[c[0], c[1], c[2] - 0.002], [s[0], s[1], s[2] + 0.004]];
  {
    const g = group(bloc(...saillie(B9), 'castAlu', []));
    for (let k = 0; k < 4; k++) g.add(electrovalve([B9.c[0] - 0.051 + k * 0.034, B9.c[1] + 0.03, B9.c[2]], [0, 1, 0], { r: 0.0155 }));
    api.part('9', g, [0, 0.25, -0.1]);
  }
  {
    const g = group(bloc(...saillie(B13), 'castAlu', []));
    // Clapets et limiteur (cartouches sans bobine), étiquette.
    for (const dx of [-0.035, 0, 0.035]) g.add(electrovalve([B13.c[0] + dx, B13.c[1] + 0.035, B13.c[2] + 0.015], [0, 1, 0], { bobine: false }));
    api.part('13', g, [0, 0.25, -0.1]);
  }

  // ================================================================== 11 / 12 — filtre de gavage P137 et son élément
  {
    const f = group(sousOu(api, 'P137', () => group(
      box(0.12, 0.11, 0.12, 'blackCast', { r: 0.012, pos: [0, -0.055, 0] }),
      lathe([[0, -0.45], [0.06, -0.45], [0.064, -0.115], [0, -0.115]], 'blackCast', { seg: 32 }),
    )));
    sansRefs(f.children[0], ['2']);
    api.part('11', at(f, FIL.pos, [0, Math.PI / 2, 0]), [0.3, 0, 0]);
    const yT = -0.115, y0 = yT - 0.27, y1 = yT - 0.03;
    const el = group(
      at(S.gear(0.036, 0.045, 64, y1 - y0 - 0.02, 'lightGrey', { axis: 'y', hole: 0.03 }), [0, (y0 + y1) / 2, 0]),
      at(S.ring(0.046, 0.018, 0.01, 'zinc'), [0, y0 + 0.005, 0]),
      at(S.ring(0.046, 0.018, 0.01, 'zinc'), [0, y1 - 0.005, 0]),
    );
    api.part('12', at(el, FIL.pos), [0.45, -0.3, 0], { labelAt: [0.046, (y0 + y1) / 2, 0] });
  }
  // Orifices du filtre (P137 tourné d'un quart de tour : son x local → −z) : entrée côté intérieur, sortie dehors.
  const filE = [FIL.pos[0], FIL.pos[1] - 0.055, FIL.pos[2] + 0.1125];
  const filS = [FIL.pos[0], FIL.pos[1] - 0.055, FIL.pos[2] - 0.1125];

  // ================================================================== 2 / 3 — moteurs de roue (situation)
  api.part('2', group(...[-1, 1].map((s) => poseMoteur(api, 'P123', ESSIEU_AR, ROUE.r, s, moteurSecours(api)))), [0, -0.3, 0]);
  api.part('3', group(...[-1, 1].map((s) => poseMoteur(api, 'P133', ESSIEU_AV, ROUE.r, s, moteurSecours(api)))), [0, -0.3, 0]);
  /** Orifices d'un moteur posé (s = côté) : A (50°), B (130°), frein (dessus), drain (0°). */
  const orif = (X, s) => {
    const c = MOT.couvercle, zc = (c.z0 + c.z1 - 0.025) / 2, rf = c.r - 0.004 + 0.015;
    const pt = (a, r) => [X + s * Math.cos(a) * r, ROUE.r + Math.sin(a) * r, s * (ZM + zc)];
    const nd = (a) => [s * Math.cos(a), Math.sin(a), 0];
    const tg = (a) => [-s * Math.sin(a), Math.cos(a), 0];
    const f = MOT.frein;
    return {
      A: { p: pt((50 * Math.PI) / 180, rf), n: nd((50 * Math.PI) / 180), t: tg((50 * Math.PI) / 180) },
      B: { p: pt((130 * Math.PI) / 180, rf), n: nd((130 * Math.PI) / 180), t: tg((130 * Math.PI) / 180) },
      L: { p: pt(0, c.r + 0.031), n: [s, 0, 0] },
      F: { p: [X, ROUE.r + 0.123, s * (ZM + (f.z0 + f.z1) / 2 - 0.01)], n: [0, 1, 0] },
    };
  };
  const MAV = { 1: orif(ESSIEU_AV, 1), '-1': orif(ESSIEU_AV, -1) };
  const MAR = { 1: orif(ESSIEU_AR, 1), '-1': orif(ESSIEU_AR, -1) };

  // ================================================================== raccords des orifices
  // Pompe.
  bride('22', pompe.A, [0, 0, -1], [1, 0, 0], 20);
  const pB = bride('22', pompe.B, [0, 0, 1], [1, 0, 0], 20);
  const pS = raccord(26, pompe.S, [0, -1, 0]);
  const pL1 = raccord(30, pompe.L1, [0, 0.35, 1], [0, -1, 0]);
  raccord(49, pompe.L2, [0, 0.35, -1]);
  const pE = raccord(33, pompe.E, [0, 1, 0], [-0.3, 0, -1]);
  const pG = raccord(33, pompe.G, [0, 1, 0], [-0.3, 0, -1]);
  raccord(47, pompe.M, [0, 1, 0]);
  raccord(32, pompe.M2, [0, 1, 0]);
  const pX = raccord(45, pompe.X, [0, -1, 0]);

  // Bloc de retournement 10 : entrées A / B (face droite), départs vers 7 et 8 (face gauche), prises de balayage.
  const zR = B10.c[2] + B10.s[2] / 2, zL = B10.c[2] - B10.s[2] / 2, y10 = B10.c[1];
  bride('22', [B10.c[0] - 0.06, y10, zR], [0, 0, 1], [1, 0, 0], 20);
  const r10B = bride('22', [B10.c[0] + 0.06, y10, zR], [0, 0, 1], [1, 0, 0], 20);
  // (face gauche : le flanc du capot est à 8 cm, un boyau -20 n'a pas la place de tourner devant les orifices ; chaque boyau
  //  court vers le bloc du dessous part et arrive donc par une tête coudée à 90°, les deux têtes tournées l'une vers l'autre)
  const face = [0, 0, -1], P10 = { a: [B10.c[0] + 0.07, y10 + 0.012, zL], b: [B10.c[0] + 0.004, y10 + 0.012, zL], c: [B10.c[0] - 0.062, y10 + 0.012, zL], d: [B10.c[0] - 0.093, y10 - 0.024, zL] };
  for (const k of ['a', 'b', 'c']) bride('22', P10[k], face, [1, 0, 0], 20);
  raccord(46, add(P10.d, face, -0.036), face); // (vissé au fond de son lamage)
  const r10f1 = raccord(27, [B10.c[0] + 0.06, yb2 + 0.09, B10.c[2] + 0.05], [0, 1, 0], [1, 0, 0]);
  const r10f2 = raccord(27, [B10.c[0] + 0.07, yb2 + 0.09, B10.c[2] - 0.05], [0, 1, 0], [1, 0, 0]);
  const r10g = raccord(85, [B10.c[0] + 0.105, y10 + 0.02, B10.c[2] + 0.04], [1, 0, 0], [0, 1, 0]);
  const c8 = raccord(44, [B10.c[0] + 0.105, y10 + 0.02, B10.c[2] - 0.04], [1, 0, 0], [0, 1, 0]);
  const r10e = raccord(26, [B10.c[0] + 0.105, y10 - 0.02, B10.c[2]], [1, 0, 0]);
  // Valve de balayage 6.
  const f6A = raccord(85, ports.f6A, [0, 1, 0], [1, 0, 0]);
  const f6B = raccord(85, ports.f6B, [0, 1, 0], [1, 0, 0]);
  const f6T = raccord(30, ports.f6T, [0, 1, 0], [1, 0, -1]);
  // Bloc avant 7 : entrées (face gauche), quatre sorties -12 (face avant), bouchons.
  const zL7 = B7.c[2] - B7.s[2] / 2;
  const P7 = { A: [B7.c[0] + 0.035, B7.c[1] - 0.015, zL7], B: [B7.c[0] - 0.034, B7.c[1] - 0.015, zL7] };
  for (const k of ['A', 'B']) bride('22', P7[k], face, [1, 0, 0], 20);
  const xF7 = B7.c[0] + B7.s[0] / 2;
  const s7 = [[-0.06, 0.02], [-0.02, -0.02], [0.02, 0.02], [0.06, -0.02]].map(([dz, dy]) => raccord(25, [xF7, B7.c[1] + dy, B7.c[2] + dz], [1, 0, 0], [0, 1, 0]));
  raccord(48, [B7.c[0] - 0.02, B7.c[1] + 0.045, B7.c[2] - 0.05], [0, 1, 0]);
  raccord(48, [B7.c[0] - 0.05, B7.c[1] + 0.045, B7.c[2] + 0.03], [0, 1, 0]);
  const t7 = raccord(29, ports.tcv, [0, 1, 0], [0, 0, 1]);
  const r7t = raccord(31, [B7.c[0] + 0.045, B7.c[1] + 0.045, B7.c[2] - 0.02], [0, 1, 0]);
  // Bloc arrière 8 : entrées (face gauche), quatre sorties -12 (face arrière).
  const zL8 = B8.c[2] - B8.s[2] / 2;
  const P8 = { A: [B8.c[0] + 0.037, B8.c[1] - 0.015, zL8], B: [B8.c[0] - 0.036, B8.c[1] - 0.015, zL8] };
  bride('22', P8.A, face, [1, 0, 0], 20);
  raccord(44, add(P8.B, face, -0.03), face); // (réduction vissée au fond, sous la bride -16 de la ligne 21)
  const xR8 = B8.c[0] - B8.s[0] / 2;
  const s8 = [[-0.06, 0.02], [-0.02, -0.02], [0.02, 0.02], [0.06, -0.02]].map(([dz, dy], k) => raccord(k < 3 ? 25 : 27, [xR8, B8.c[1] + dy, B8.c[2] + dz], [-1, 0, 0], [0, 0, dz < 0 ? -1 : 1]));
  raccord(48, [B8.c[0], B8.c[1] + 0.045, B8.c[2] - 0.05], [0, 1, 0]);
  raccord(48, [B8.c[0] - 0.04, B8.c[1] + 0.045, B8.c[2] - 0.05], [0, 1, 0]);
  raccord(48, [B8.c[0] + 0.03, B8.c[1] + 0.045, B8.c[2] + 0.04], [0, 1, 0]);

  // Bloc 9 (électrovalves) : arrivée, retour, freins avant et arrière, pilote de traction, commande de pompe.
  const zO9 = B9.c[2] + B9.s[2] / 2, y9 = B9.c[1];
  const e9 = {};
  [['P', -0.055], ['T', -0.02], ['Fav1', 0.015], ['Fav2', 0.05]].forEach(([k, dx]) => { e9[k] = raccord(45, [B9.c[0] + dx, y9, zO9], [0, 0, 1], [1, 0, 0]); });
  const xR9 = B9.c[0] - B9.s[0] / 2;
  [['Far1', -0.02], ['Far2', 0.02]].forEach(([k, dz]) => { e9[k] = raccord(45, [xR9, y9, B9.c[2] + dz], [-1, 0, 0], [0, 1, 0]); });
  e9.TCV = raccord(45, [B9.c[0] - 0.035, y9, B9.c[2] - B9.s[2] / 2], [0, 0, -1], [0, 1, 0]);
  e9.X = raccord(45, [B9.c[0] + 0.035, y9, B9.c[2] - B9.s[2] / 2], [0, 0, -1], [0, 1, 0]);
  e9.D = raccord(38, [B9.c[0] + B9.s[0] / 2, yC + 0.017, B13.c[2]], [1, 0, 0], [0, 1, 0]); // (juste en face du té du bloc 13)
  e9.D2 = raccord(45, [B9.c[0] + B9.s[0] / 2, y9 + 0.012, B9.c[2] + 0.028], [1, 0, 0], [0, 1, 0]);
  // Bloc 13 (remorquage) : P (gavage), D1 / D2 vers 9, T, PGP (manomètre), A / B (coupleurs), H, TGP, B2.
  const zO13 = B13.c[2] + B13.s[2] / 2, zI13 = B13.c[2] - B13.s[2] / 2, y13 = B13.c[1];
  const e13 = {};
  e13.P = raccord(37, [B13.c[0] + 0.045, y13, zO13], [0, 0, 1], [1, 0, 0]);
  e13.D1 = raccord(45, [B13.c[0] - B13.s[0] / 2, y13 + 0.015, B13.c[2] - 0.02], [-1, 0, 0], [0, 1, 0]);
  e13.D2 = raccord(45, [B13.c[0] - B13.s[0] / 2, y13 + 0.015, B13.c[2] + 0.025], [-1, 0, 0], [0, 1, 0]);
  const t13 = te(82, [B13.c[0] - B13.s[0] / 2, y13 - 0.018, B13.c[2]], [-1, 0, 0], [0, 0, 1]);
  e13.T = te(36, [B13.c[0] - 0.04, y13, zO13], [0, 0, 1], [0, 1, 0]);
  e13.PGP = raccord(35, [B13.c[0] - 0.005, y13, zO13], [0, 0, 1], [0, 1, 0]);
  e13.A = raccord(85, [B13.c[0] + 0.03, y13 + 0.035, B13.c[2] - 0.03], [0, 1, 0], [-1, 0, 0]);
  e13.B = te(36, [B13.c[0] - 0.045, y13 + 0.035, B13.c[2] - 0.03], [0, 1, 0], [-1, 0, 0]);
  e13.H = raccord(18, [B13.c[0] + B13.s[0] / 2, y13, B13.c[2] - 0.02], [1, 0, 0], [0, 1, 0]);
  e13.TGP = raccord(38, [B13.c[0] + B13.s[0] / 2, y13, B13.c[2] + 0.02], [1, 0, 0], [0, 1, 0]);
  e13.B2 = te(86, [B13.c[0] + 0.01, y13, zI13], [0, 0, -1], [1, 0, 0]);
  e13.Q = raccord(19, [B13.c[0] + 0.05, y13, zI13], [0, 0, -1], [-1, 0, 0]);
  e13.R = raccord(114, [B13.c[0] - 0.05, y13, zI13], [0, 0, -1], [-1, 0, 0]);
  raccord(48, [B13.c[0] + 0.05, y13 + 0.035, B13.c[2] + 0.03], [0, 1, 0]);
  raccord(48, [B13.c[0] + 0.05, y13 + 0.035, B13.c[2] - 0.0], [0, 1, 0]);
  capuchon(88, raccord(23, [B13.c[0] - 0.015, y13 + 0.035, B13.c[2] + 0.03], [0, 1, 0]));
  capuchon(88, e13.R);

  // ================================================================== 83 — tôle de traversée et ses appareils
  {
    const { x0, x1, y, z0, z1, t } = PLAQUE;
    const g = group();
    const trous = [];
    for (const x of COL) for (const z of RANG) trous.push([x, z, 0.0115]);
    g.add(at(S.plate(x1 - x0, z1 - z0, t, 'red', { holes: trous.map(([x, z, r]) => [x - (x0 + x1) / 2, z - (z0 + z1) / 2, r]), r: 0.004 }), [(x0 + x1) / 2, y - t / 2, (z0 + z1) / 2]));
    // Rebord vertical contre la face avant du garde-boue (deux trous M10).
    g.add(box(t, 0.1, z1 - z0, 'red', { r: 0.002, pos: [x0 - t / 2, y - 0.05, (z0 + z1) / 2] }));
    g.add(S.weld([[x0, y - t, z0], [x0, y - t, z1]], 0.005, 'red'));
    api.part('83', g, [0.25, 0.1, 0]);
    // 42 / 34 — vis M10 × 40 et rondelles frein du rebord (2).
    for (const z of [z0 + 0.04, z1 - 0.04]) {
      api.part('34', poser(S.washer(0.0085, 0.0052, 0.0025, 'zinc'), [x0, y - 0.06, z], [1, 0, 0]), [0.15, 0, 0]);
      api.part('42', poser(group(vis(S, 0.394, 1.575)), [x0 + 0.0025, y - 0.06, z], [1, 0, 0]), [0.22, 0, 0]);
    }
  }
  /** Coupleur à face plane FD89 traversant la tôle : écrou de blocage, corps, manchon (femelle) ou nez (mâle). */
  const coupleur = (ref, x, z, male) => {
    const y = PLAQUE.y;
    const g = group(
      at(S.nut(0.032, 0.008, 'zinc'), [x, y + 0.004, z]),
      at(S.nut(0.032, 0.008, 'zinc'), [x, y - PLAQUE.t - 0.004, z]),
      at(lathe(male
        ? [[0, -0.035], [0.011, -0.035], [0.011, 0.012], [0.0135, 0.014], [0.0135, 0.04], [0.009, 0.045], [0, 0.045]]
        : [[0, -0.035], [0.011, -0.035], [0.011, 0.01], [0.017, 0.012], [0.017, 0.042], [0.0145, 0.045], [0.0085, 0.045], [0.0085, 0.04], [0, 0.04]], 'steel', { seg: 20 }), [x, y, z]),
    );
    api.part(String(ref), g, [0.2, 0.15, 0]);
    return { tip: [x, y - 0.035, z], dir: [0, -1, 0] };
  };
  const capBouchon = (ref, x, z, male) => {
    const y = PLAQUE.y + 0.045;
    const o = male
      ? lathe([[0, 0], [0.0155, 0], [0.0155, 0.024], [0.012, 0.03], [0, 0.03]], 'red', { seg: 18 })
      : lathe([[0, -0.006], [0.008, -0.006], [0.008, 0], [0.0175, 0], [0.0175, 0.012], [0.014, 0.016], [0, 0.016]], 'red', { seg: 18 });
    api.part(String(ref), at(group(o), [x, y - (male ? 0.028 : 0), z]), [0, 0.25, 0]);
  };
  const cpl = {};
  cpl.f1 = coupleur(91, COL[0], RANG[0], false); capBouchon(92, COL[0], RANG[0], false);
  cpl.f2 = coupleur(91, COL[0], RANG[1], false); capBouchon(92, COL[0], RANG[1], false);
  cpl.m1 = coupleur(93, COL[0], RANG[2], true); capBouchon(94, COL[0], RANG[2], true);
  cpl.m2 = coupleur(93, COL[0], RANG[3], true); capBouchon(94, COL[0], RANG[3], true);
  cpl.f3 = coupleur(91, COL[1], RANG[0], false); capBouchon(92, COL[1], RANG[0], false);
  cpl.fill = coupleur(91, COL[1], RANG[4], false);
  // Bouchon du coupleur de remplissage pendu à sa chaînette (le groupe de filtration y est branché).
  api.part('92', at(group(lathe([[0, -0.006], [0.008, -0.006], [0.008, 0], [0.0175, 0], [0.0175, 0.012], [0.014, 0.016], [0, 0.016]], 'red', { seg: 18 })), [COL[0] - 0.005, PLAQUE.y + 0.012, RANG[4] + 0.005], [Math.PI / 2, 0, 0.4]), [0, 0.25, 0]);
  // 84 — traversées (×2) : manomètre et retour de gavage.
  const traversee = (x, y, z, n) => {
    const g = group(
      at(fitStraight(S, 12, 12).obj, [0, 0.003, 0]),
      at(S.nut(I(1.25), 0.008, 'zinc'), [0, -0.004, 0]),
      at(group(fitStraight(S, 12, 12).obj), [0, -PLAQUE.t, 0], [Math.PI, 0, 0]),
    );
    const o = poser(g, [x, y, z], n);
    api.part('84', o, ecl(n, 0.12));
    const L = I(1.0625 / 2) * 2.5 + I(1.25) * 0.42;
    return { haut: { tip: add([x, y, z], n, L), dir: unit(n) }, bas: { tip: add([x, y, z], n, -L - PLAQUE.t), dir: unit(n).map((v) => -v) } };
  };
  const tvG = traversee(COL[1], PLAQUE.y, RANG[1], [0, 1, 0]);
  const tvR = traversee(COL[0], PLAQUE.y, RANG[4], [0, 1, 0]);
  // 96 / 90 — adaptateur et manomètre de gavage sur la traversée, cadran vers l'extérieur gauche.
  {
    const r96 = raccord(96, tvG.haut.tip, [0, 1, 0]);
    api.part('90', at(group(S.gauge(0.032, { axis: '-z' })), [COL[1], r96.tip[1] + 0.045, RANG[1]]), [0, 0.3, -0.1]);
  }
  capuchon(88, tvR.haut);
  // Raccords sous la tôle (coupleurs) : 87, 97, 99, 109 et 89.
  const k1 = raccord(87, cpl.f1.tip, [0, -1, 0]);
  const k2 = raccord(109, cpl.f2.tip, [0, -1, 0]);
  const km1 = raccord(97, cpl.m1.tip, [0, -1, 0]);
  const km2 = raccord(99, cpl.m2.tip, [0, -1, 0]);
  const kf3 = raccord(89, cpl.f3.tip, [0, -1, 0]);

  // ================================================================== réservoir gauche (P143) : orifices de la face côté cadre
  const zFac = POSE2444.pos[2] + RES2444.zMil; // face de la cuve côté cadre
  const resPort = (xl, yl, rr) => ({ tip: [POSE2444.pos[0] + xl, POSE2444.pos[1] + yl, zFac + 0.02 + rr * 3 * 0.795], dir: [0, 0, 1] });
  const tAsp = raccord(43, resPort(0.2, 0.13, 0.011).tip, [0, 0, 1]);
  const tRet = te(40, resPort(0.24, 0.15, 0.011).tip, [0, 0, 1], [0, 1, 0]);
  const tDr = te(86, resPort(0.24, 0.11, 0.011).tip, [0, 0, 1], [0, -1, 0]);
  capuchon(88, resPort(0.15, 0.15, 0.016));

  // ================================================================== moteurs : brides, freins, drains
  // Brides 4 vis M10 des orifices A / B (kits 20, vis 42, rondelles frein 34).
  const mot = {};
  for (const [nom, O] of [['av', MAV], ['ar', MAR]]) for (const s of [-1, 1]) {
    const o = O[s];
    mot[`${nom}${s}A`] = bride('20', o.A.p, o.A.n, o.A.t, 12, { refVis: '42', refFrein: '34' });
    mot[`${nom}${s}B`] = bride('20', o.B.p, o.B.n, o.B.t, 12, { refVis: '42', refFrein: '34' });
    const f = raccord(28, o.F.p, [0, 1, 0], null, [0, 0.12, 0]);
    mot[`${nom}${s}F`] = f;
  }
  // Coudes des freins avant (sortie vers l'arrière).
  mot.av1Fc = raccord(39, mot.av1F.tip, [0, 1, 0], [-1, 0, 0]);
  mot['av-1Fc'] = raccord(39, mot['av-1F'].tip, [0, 1, 0], [-1, 0, 0]);
  // Drains des moteurs avant (raccords droits sur l'orifice de drain).
  mot.av1L = raccord(38, MAV[1].L.p, MAV[1].L.n);
  mot['av-1L'] = raccord(38, MAV[-1].L.p, MAV[-1].L.n);

  // 84 — traversées (×6) dans le dessus du caisson de l'essieu oscillant (A, B, frein de chaque moteur), hors de
  // l'aplomb des moteurs (x = ±0,175 de l'axe de l'essieu) et des trappes de visite.
  const yCs = ROUE.r + 0.19; // dessus du caisson (P181)
  const zTv = 0.585, zTf = 0.5;
  const trv = {};
  for (const s of [-1, 1]) {
    trv[`${s}A`] = traversee(ESSIEU_AR + s * 0.175, yCs, s * zTv, [0, 1, 0]);
    trv[`${s}B`] = traversee(ESSIEU_AR - s * 0.175, yCs, s * zTv, [0, 1, 0]);
    trv[`${s}F`] = traversee(ESSIEU_AR - s * 0.175, yCs, s * zTf, [0, 1, 0]);
  }
  // Raccords des freins arrière sous les traversées : réductions -12 → -6 (41) et -16 / -12 (44).
  const rfr = { 1: raccord(41, trv['1F'].bas.tip, [0, -1, 0]), '-1': raccord(44, trv['-1F'].bas.tip, [0, -1, 0]) };
  const court = (B, k) => ({ ...B, k });

  // ================================================================== boyaux
  const yO = 1.165; // rangée de passage dans l'ouverture du capot de transmission (x = −0,45)
  const xO = AR.capot.x1 + 0.7; // −0,45
  // Pompe ↔ bloc de retournement.
  // (50 : l'orifice A de la pompe et l'entrée A du bloc se font face à 7 cm ; têtes coudées vers l'avant, boucle entre les deux)
  boyau(50, 20, teteCoudee(pompe.A, [0, 0, -1], [1, 0.45, 0], 20), teteCoudee([B10.c[0] - 0.06, y10, zR], [0, 0, 1], [1, -0.45, 0], 20), [[-0.93, 1.42, -0.137], [-0.86, 1.3, -0.137], [-0.93, 1.17, -0.137]]);
  boyau(51, 20, pB, r10B, [[-1.0, 1.32, 0.16], [-0.93, 1.22, 0.06], [-0.9, 1.24, -0.08]]);
  // Bloc de retournement → blocs avant et arrière (boucles le long du flanc gauche du capot).
  const direct = (ref, dash, a, b, Ta, Tb) => { const u = [b[0] - a[0], b[1] - a[1], 0]; boyau(ref, dash, teteCoudee(a, face, u, dash, Ta), teteCoudee(b, face, u.map((v) => -v), dash, Tb)); };
  direct(101, 20, P10.a, P7.A);
  direct(102, 20, P10.b, P7.B);
  direct(52, 20, P10.c, P8.A);
  direct(108, 16, P10.d, P8.B, 0.0165, 0.0165);
  // Bloc de retournement ↔ valve de balayage.
  boyau(77, 12, r10f1, f6A, [[-0.92, 1.36, -0.2]]);
  boyau(112, 12, r10f2, f6B, [[-0.9, 1.37, -0.32]]);
  // Couloir avant gauche : sous le bord du capot de transmission, entre la tôle d'articulation du cadre motorisé et
  // la tôle avant du capot, à côté du vérin de direction, jusqu'aux orifices de la face de la cuve côté cadre.
  const cg = (x, ya) => [[x, ya, -0.32], [x, 0.96, -0.325], [x, 0.89, -0.38], [x, 0.6, -0.38]]; // couloir le long du flanc gauche (face intérieure à −0,414)
  boyau(56, 16, f6T, court(tRet, 0.03), [[-0.85, 1.36, -0.33], [-0.6, 1.24, -0.34], ...cg(-0.52, 1.1), [-0.5, 0.53, -0.36]]);
  boyau(78, 16, pL1, court(tDr, 0.03), [[-1.08, 1.3, 0.15], [-1.05, 1.16, 0.13], [-0.8, 1.13, 0.06], [-0.6, 1.1, -0.2], ...cg(-0.478, 1.06), [-0.47, 0.5, -0.36]]);
  // Aspiration : réservoir → pompe (par le même couloir, en remontant).
  // (passage bas devant la console, sous le Y du faisceau P077 qui dessert la valve de contrôle de traction)
  boyau(55, 20, court(tAsp, 0.03), pS, [[-0.555, 0.58, -0.3], ...cg(-0.563, 1.07).reverse(), [-0.62, 1.12, -0.24], [-0.76, 1.07, -0.11], [-0.92, 1.07, -0.03]]);
  // Gavage : pompe → filtre (entrée) ; filtre (sortie, té 24) → pompe et bloc de remorquage, par l'ouverture du capot moteur.
  const tFs = te(24, filS, [0, 0, -1], [0, -1, 0]);
  const fE = raccord(98, filE, [0, 0, 1], [0, 1, 0]);
  boyau(53, 12, pE, fE, [[-1.2, 1.58, -0.08], [-1.16, 1.6, -0.25], [-1.1, 1.62, -0.45]]);
  // (57 : montée dans la fente entre la face avant du capot moteur et le bout du capot de transmission, à côté de 53,
  //  puis par-dessus le capot de transmission, en avant de 53, et devant la tête du filtre, sans toucher le Y du faisceau P077)
  boyau(57, 12, court(pG, 0.025), tFs, [[-1.17, 1.53, -0.05], [-1.17, 1.62, -0.07], [-1.12, 1.66, -0.15], [-0.98, 1.665, -0.25], [-0.962, 1.67, -0.45], [-0.962, 1.675, -0.75], [-1.0, 1.68, -0.87]]);
  boyau(54, 12, tFs.branch, e13.P, [[-1.0, 1.52, -0.84], [-0.93, 1.45, -0.815], [-0.85, 1.4, -0.82], [B13.c[0] + 0.045, 1.35, -0.84]]);
  // Bloc avant → moteurs avant : ouverture du capot de transmission, articulation, V du cadre avant, traverse 40 po,
  // cloison 62 po, trous des flancs à 70 po, logement des moteurs.
  const Xf = (v) => I(v);
  const avant = (s, zo, zv, dy) => [
    [xF7 + 0.08, 1.1, B7.c[2] + zo * 0.4], [-0.6, 1.15, zo], [xO, yO, zo], [-0.2, yO, zo], [0.05, yO, zv], [0.165, 1.07, zv], [0.18, 0.86, zv],
    [0.4, 0.73, s * 0.2], [Xf(40), RAIL - Xf(8.75), s * Xf(8) + dy], [1.3, 0.67, s * 0.23 + dy], [Xf(62), RAIL - Xf(6), s * Xf(10) + dy],
    [1.69, 0.672 + dy, s * 0.4], [Xf(70), RAIL - Xf(7) + dy, s * 0.478], [1.86, 0.69 + dy, s * 0.55], [2.15, 0.72, s * 0.575],
  ];
  for (const s of [1, -1]) {
    const o = MAV[s];
    const [rA, rB] = s > 0 ? [59, 62] : [63, 64];
    const [sa, sb] = s > 0 ? [s7[3], s7[2]] : [s7[0], s7[1]];
    const zo = s > 0 ? [0.03, 0.07] : [-0.07, -0.03];
    const zv = s > 0 ? [0.16, 0.21] : [-0.21, -0.16];
    const dyA = s > 0 ? 0.018 : -0.018, dyB = -dyA;
    // Orifice avant du moteur (A à droite, B à gauche) : boucle au-dessus du couvercle, sous la tôle du caisson.
    const fin = (avantMot) => avantMot
      ? [[2.32, 0.718, s * 0.598], [o.A.p[0] - s * 0.04, 0.708, s * 0.6], [o.A.p[0] + s * 0.06, 0.708, s * 0.565], ...(s < 0 ? [[2.655, 0.707, -0.545]] : [])] // (sous le câble du capteur de vitesse, y = 0,73)
      : [[2.32, 0.725, s * 0.55]];
    boyau(rA, 12, sa, court(mot[`av${s}A`], 0.04), [...avant(s, zo[0], zv[0], dyA), ...fin(s > 0)]);
    // (62 et 64, référence H611 au lieu de H609 : bout serti coudé à 90° vers l'avant, il n'y a pas 6 cm au-dessus de l'orifice)
    boyau(rB, 12, { ...sb, vers: [1, 0, 0] }, court(mot[`av${s}B`], 0.04), [...avant(s, zo[1], zv[1], dyB), ...fin(s < 0)]);
  }
  // Allées du coffre gauche du capot de transmission (P047, ligne 4) vers l'ouverture basse de sa tôle avant : les boyaux
  // partis des blocs 9 et 13 (couvercle du caisson) et de la tôle de traversée montent sous le dessus du coffre, le
  // traversent vers l'intérieur en allées parallèles (y = 1,40 pour 73 / 100, 1,445 pour 75 et 106, devant le
  // faisceau P077 et derrière le reniflard de la cuve), descendent contre la face intérieure du flanc gauche du cadre
  // (z = −0,405, x = AV[ref]) jusqu'à 1,30, passent au-dessus du boyau 56, puis : 73 et 100 rejoignent la console,
  // 75 et 106 descendent dans l'ouverture basse (rangée basse y = 1,045, sous les boyaux des moteurs avant et le faisceau)
  // et, devant la traverse avant du cadre, longent la joue gauche du nez d'articulation (z ≈ −0,27) vers le bas.
  // (rien ne passe plus devant le coffre, où est le boîtier électrique arrière de P065)
  const AV = { 106: -0.48, '75+': -0.51, '75-': -0.533, 100: -0.566, 73: -0.597 }; // descente le long du flanc
  const AT = { 106: -0.515, '75+': -0.545, '75-': -0.568, 100: -0.598, 73: -0.635 }; // traversée du coffre
  const AY = { 106: 1.445, '75+': 1.445, '75-': 1.445, 100: 1.4, 73: 1.4 };
  /** Traversée du coffre (de z = −0,62 à −0,46), décalage vers l'avant et descente jusqu'à y = 1,30. */
  const coffre = (k) => [[AT[k], AY[k], -0.62], [AT[k], AY[k], -0.47], [AV[k], AY[k] - 0.01, -0.418], [AV[k], 1.36, -0.405], [AV[k], 1.3, -0.38]];
  /** Rangée basse de l'ouverture du capot de transmission (z de l'allée) et sortie vers la joue du nez. */
  const ouvB = (k, zO) => [[AV[k], 1.3, -0.3], [AV[k], 1.25, zO - 0.03], [AV[k] + 0.005, 1.13, zO], [-0.45, 1.045, zO]];
  // Freins avant : bloc 9 → coffre → ouverture basse → devant la traverse → sous l'articulation → V du cadre avant →
  // traverse, cloison → flanc.
  for (const s of [1, -1]) {
    const zv = s > 0 ? 0.15 : -0.15;
    const F = mot[`av${s}Fc`];
    const A = s > 0 ? e9.Fav2 : e9.Fav1, k = s > 0 ? '75+' : '75-';
    const xd = s > 0 ? -0.14 : -0.23; // descente devant la traverse avant
    boyau(75, 6, court(A, 0.03), court(F, 0.025), [
      [A.tip[0], 1.31, -0.8], ...(s > 0 ? [[-0.84, 1.36, -0.76], [-0.75, 1.39, -0.73], [-0.66, AY[k], -0.715], [AT[k], AY[k], -0.7]]
        : [[-0.89, 1.4, -0.765], [-0.8, 1.42, -0.75], [-0.7, AY[k], -0.74], [AT[k], AY[k], -0.725]]), ...coffre(k), ...ouvB(k, s > 0 ? -0.11 : -0.135),
      [-0.37, 1.045, s > 0 ? -0.19 : -0.215], [-0.3, 1.045, s > 0 ? -0.22 : -0.25], [xd, 1.04, -0.268], [xd, 0.95, -0.27], [xd, 0.6, -0.275], [-0.15, 0.42, -0.29],
      [-0.15, 0.36, -0.3], ...(s > 0 ? [[-0.13, 0.285, -0.08], [-0.05, 0.285, 0.13]] : [[-0.12, 0.335, -0.17]]), [0.15, 0.335, zv], [0.3, 0.5, zv],
      [0.6, 0.66, s * 0.22], [Xf(40), RAIL - Xf(8.75) + 0.04, s * Xf(8)], [Xf(62), RAIL - Xf(6), s * Xf(4)], [1.9, 0.73, s * 0.3], [2.3, 0.72, s * 0.44],
    ]);
  }
  // Bloc arrière → moteurs arrière : sous le capot moteur, le long du flanc du cadre, traversées du caisson.
  for (const s of [1, -1]) {
    const [rA, rB] = s > 0 ? [66, 67] : [71, 68];
    const [sa, sb] = s > 0 ? [s8[3], s8[2]] : [s8[0], s8[1]];
    const z0 = s > 0 ? 0.47 : -0.47;
    const pre = (dy, zx) => s > 0
      ? [[-1.2, 1.03 + dy * 0.5, zx], [-1.25, 1.035 + dy * 0.5, 0.2], [-1.3, 1.0 + dy * 0.5, 0.465], [-1.34, 0.9 + dy, 0.475], [-1.42, 0.88 + dy, s * 0.585]]
      // (à gauche : par-dessus le flanc, puis à l'extérieur du rebord du pont avant de passer dessous)
      : [[-1.2, 1.03 + dy * 0.5, zx], [-1.36, 1.03 + dy * 0.5, -0.5], [-1.42, 1.0 + dy * 0.5, -0.655 - dy * 1.1], [-1.47, 0.9 + dy, -0.66 - dy * 1.1], [-1.52, 0.88 + dy, s * 0.585]];
    const xa = ESSIEU_AR + s * 0.175, xb = ESSIEU_AR - s * 0.175;
    boyau(rA, 12, court(sa, 0.02), trv[`${s}A`].haut, [...pre(0, s > 0 ? -0.2 : -0.32), [Math.max(xa, xb) + 0.04 + (xa > xb ? 0.06 : 0), 0.86, s * zTv], [xa + 0.03, 0.85, s * zTv]]);
    boyau(rB, 12, court(sb, 0.02), trv[`${s}B`].haut, [...pre(0.032, s > 0 ? -0.24 : -0.28), [Math.max(xa, xb) + 0.08, 0.9, s * zTv], [xb + 0.05, 0.89, s * zTv]]);
  }
  // Dans le caisson : traversées → orifices A / B (kits 20) des moteurs arrière. L'orifice est à 8 cm de la traversée : tête de
  // bride coudée vers le milieu de l'essieu, et boucle (21 et 27 po au manuel) entre le moteur et le milieu du caisson.
  for (const s of [1, -1]) {
    const o = MAR[s];
    const boucle = (x, xo) => [[x, 0.6, s * 0.585], [x, 0.535, s * 0.5], [(x + xo) / 2, 0.58, s * 0.4], [xo, 0.67, s * 0.41]], xa = ESSIEU_AR + s * 0.175, xb = ESSIEU_AR - s * 0.175;
    boyau(58, 12, court(trv[`${s}A`].bas, 0.03), teteCoudee(o.A.p, o.A.n, [0, 0, -s], 12), boucle(xa, o.A.p[0]), [0, 0, s * 0.3]);
    boyau(65, 12, court(trv[`${s}B`].bas, 0.03), teteCoudee(o.B.p, o.B.n, [0, 0, -s], 12), boucle(xb, o.B.p[0]), [0, 0, s * 0.3]);
  }
  // Freins arrière : bloc 9 → devant la cuve du filtre → fente derrière le caisson → sous le garde-boue gauche
  // (et sous le compartiment moteur pour le droit) → traversées.
  for (const s of [1, -1]) {
    const xf = ESSIEU_AR - s * 0.175;
    const pre = [[-0.97, 1.32, -0.86], [-0.96, 1.32, -0.585], [-1.14, 1.3, -0.585], [-1.14, 1.08, -0.585]];
    const suite = s > 0
      ? [[-1.24, 1.075, -0.45], [-1.27, 1.075, 0.2], [-1.31, 1.03, 0.47], [-1.35, 0.915, 0.48], [-1.44, 0.912, zTf + 0.06], [xf + 0.12, 0.915, zTf]]
      : [[-1.3, 1.0, -0.71], [-1.45, 0.93, -0.71], [-1.52, 0.905, -0.6], [xf + 0.05, 0.905, -zTf - 0.04], [xf + 0.03, 0.88, -zTf]];
    boyau(75, 6, s > 0 ? e9.Far2 : e9.Far1, trv[`${s}F`].haut, [...pre, ...suite]);
    boyau(69, 6, court(rfr[s], 0.02), { ...mot[`ar${s}F`], vers: [0, 0, -s] }, [[xf, 0.56, s * 0.49], [xf + s * 0.02, 0.53, s * 0.42], [ESSIEU_AR - s * 0.1, 0.58, s * 0.33], [ESSIEU_AR - s * 0.03, 0.69, s * 0.36]], [0, 0, s * 0.3]);
  }
  // Liaisons du couvercle du caisson vers la console sous le capot de transmission : devant la cuve du filtre, fente
  // entre la face avant du capot moteur et le caisson, ouverture de la face avant du capot moteur, descente dans le
  // compartiment moteur, entrée sous le capot de transmission (sous la face du capot moteur et sous le longeron gauche
  // du capot), remontée devant la console.
  const PS = (z) => [[z < -0.9 ? -0.99 : -0.97, z < -0.9 ? 1.35 : 1.37, z < -0.9 ? -0.94 : z], [-0.98, 1.36, -0.585], [-1.1, 1.33, -0.52]]; // (derrière la rangée des bobines du bloc 9)
  const capotM = (zl, yl) => [[-1.135, 1.4, -0.49], [-1.135, 1.56, -0.45], [-1.13, 1.62, -0.31], [-1.2, 1.62, -0.3], [-1.225, 1.45, zl], [-1.225, 1.06, zl], [-1.18, yl, zl], [-0.84, yl, zl]];
  // Allées le long de la face intérieure du flanc gauche (z ≥ −0,414), sous la fourrure du capot de transmission et la
  // tôle de dessus de l'avant du caisson (P028 : dessous à 0,99 et 0,984) ; montée de chacun par la lumière de cette
  // tôle réservée aux boyaux (x réel −0,545 à −0,47, z −0,412 à −0,36).
  const lane = { 74: [-0.383, 0.966], 105: [-0.404, 0.966], 103: [-0.393, 0.944] };
  const monte = (x, z) => [[x - 0.02, 0.962, z], [x, 0.975, z], [x, 1.07, z + 0.01]];
  boyau(74, 6, e9.TCV, t7, [...PS(-0.95), ...capotM(...lane[74]), ...monte(-0.776, lane[74][0]), [-0.79, 1.16, -0.14], [-0.85, 1.19, -0.1]]);
  boyau(105, 6, e13.Q, r10g, [[-0.62, 1.31, -0.75], ...PS(-0.75).slice(1), ...capotM(...lane[105]), ...monte(-0.738, lane[105][0]), [-0.77, 1.2, -0.3]]);
  boyau(103, 6, e13.T, c8, [[-0.7, 1.33, -0.78], ...PS(-0.78).slice(1), ...capotM(...lane[103]), ...monte(-0.757, lane[103][0]), [-0.78, 1.24, -0.32]]);
  // 73 et 100 : bloc 13 → coffre du capot de transmission (allées ci-dessus) → console (bloc avant 7, bloc de
  // retournement 10). (100 part du té 86 de la face extérieure du bloc 13 et remonte aussitôt dans le coffre.)
  boyau(73, 6, e13.T.branch, r7t, [[-0.69, 1.38, -0.83], [-0.66, 1.4, -0.76], ...coffre(73), [AV[73], 1.3, -0.33], [-0.62, 1.25, -0.24], [-0.7, 1.22, -0.2], [-0.86, 1.22, -0.28]]);
  boyau(100, 12, court(e13.B2, 0.02), r10e, [[-0.61, 1.3, -1.0], [-0.595, 1.33, -0.96], [-0.59, 1.38, -0.9], [AT[100], 1.4, -0.8], ...coffre(100), [AV[100], 1.3, -0.33], [-0.6, 1.22, -0.2], [-0.7, 1.19, -0.17], [-0.79, 1.19, -0.24]]);
  boyau(76, 6, e9.X, pX, [...PS(-0.95), ...capotM(-0.3, 1.0).slice(0, 4), [-1.22, 1.46, -0.2], [-1.21, 1.3, -0.12]]);
  // 69 / 70 — liaisons courtes 13 ↔ 9.
  boyau(69, 6, e13.D1, e9.P, [[-0.76, 1.33, -0.92], [-0.8, 1.35, -0.83], [-0.92, 1.33, -0.8]]);
  boyau(69, 6, e13.D2, e9.T, [[-0.75, 1.37, -0.88], [-0.82, 1.39, -0.82], [-0.94, 1.36, -0.81]]);
  boyau(70, 10, t13, e9.D);
  boyau(70, 10, t13.branch, { ...e9.D2, vers: [0, 0, 1] }, [[-0.72, 1.262, -0.78], [-0.79, 1.27, -0.78]]);
  // 104, 110 — manomètre et retour de gavage (traversées de la tôle) ; 79 / 80 — coupleurs de remorquage ; 81, 95, 107.
  // (104 : par-dessus le bloc 13, le long du bloc 9 côté intérieur, puis sous la tôle arrière du coffre, avec 79 à 81)
  boyau(104, 6, e13.PGP, tvG.bas, [[-0.66, 1.4, -0.848], [-0.72, 1.385, -0.848], [-0.8, 1.3, -0.84], [-0.86, 1.24, -0.835], [-0.92, 1.225, -0.85], [-0.975, 1.224, -0.862], [-1.005, 1.228, -0.878], [-1.028, 1.25, -0.893]]);
  boyau(110, 10, { ...e13.TGP, vers: [0, 0, 1] }, tvR.bas, [[-0.52, 1.29, -0.78], [-0.62, 1.32, -0.74], [-0.95, 1.33, -0.75], [COL[0], 1.32, RANG[4]]]);
  // (79, 80, 81 le long du bloc 9, côté intérieur de la rangée des bobines et de leurs fiches DIN du faisceau P077)
  boyau(79, 6, e13.A, km1, [[-0.72, 1.36, -0.88], [-0.95, 1.345, -0.876], [COL[0], 1.32, RANG[2]]]);
  boyau(80, 6, e13.B, km2, [[-0.74, 1.385, -0.862], [-0.97, 1.37, -0.86], [COL[0], 1.32, RANG[3]]]);
  boyau(81, 8, e13.H, k1, [[-0.5, 1.31, -0.91], [-0.62, 1.37, -0.885], [-0.95, 1.37, -0.885], [COL[0], 1.32, RANG[0]]]);
  boyau(95, 8, k2, e13.B2.branch, [[COL[0], 1.32, RANG[1] + 0.01], [-0.9, 1.31, -0.84], [-0.7, 1.3, -0.8]]);
  boyau(107, 8, kf3, e13.B.branch, [[COL[1], 1.32, RANG[0]], [-0.88, 1.31, -0.91], [-0.7, 1.36, -0.91]]);
  // 106 — remplissage : coupleur de la tôle → coffre (allée haute) → ouverture basse → devant la traverse avant, contre la
  // joue gauche du nez → par la lumière centrale de la traverse avant, sous l'allée basse du faisceau P077 → retour (té 40).
  boyau(106, 12, court({ tip: cpl.fill.tip, dir: [0, -1, 0] }, 0.012), court(tRet.branch, 0.03), [[-1.0, 1.39, -0.735], [-0.96, 1.45, -0.7], [-0.85, 1.48, -0.68],
    [-0.6, 1.48, -0.68], [AT[106], 1.465, -0.66], // (au-dessus des allées de 75, 73 et 100)
    ...coffre(106), ...ouvB(106, -0.165), [-0.37, 1.045, -0.25], [-0.31, 1.045, -0.29], [-0.3, 0.97, -0.288], [-0.3, 0.62, -0.285],
    [-0.2, 0.55, -0.3], [-0.3, 0.53, -0.1], [-0.45, 0.53, -0.12], [-0.47, 0.6, -0.3]]);
  // Drains des moteurs avant : sous le moteur, sous le flanc, sous la traverse, sous l'articulation → té 82 → retour (té 86).
  const pD = [-0.24, 0.34, -0.1];
  const tD = te(82, pD, [-1, 0, 0], [0, 0, -1]);
  for (const s of [1, -1]) {
    const L = mot[`av${s}L`];
    boyau(s > 0 ? 60 : 61, s > 0 ? 10 : 8, L, s > 0 ? { tip: pD, dir: [1, 0, 0] } : tD.branch, [
      [ESSIEU_AV + s * 0.24, 0.47, s * 0.56], [ESSIEU_AV, 0.42, s * 0.58], [2.0, 0.4, s * 0.55], [1.9, 0.41, s * 0.3], [1.0, 0.385, s * 0.18], [0.3, 0.345, s * 0.1], ...(s > 0 ? [[0.05, 0.3, 0.12], [-0.05, 0.28, 0.07], [-0.13, 0.315, -0.09]] : [[-0.05, 0.335, -0.2]]),
    ]);
  }
  // (61 : son raccord 38 est bien vissé sur l'orifice de drain du moteur gauche, comme 60 à droite)
  boyau(72, 10, tD, court(tDr.branch, 0.03), [[-0.4, 0.4, -0.25]]);
  // Filtration portative (16) et élément (17) : groupe 1013413 de P139 (sans le doublon) et élément de rechange dans la cuve.
  {
    const p139 = sousOu(api, 'P139', () => group());
    const p2 = p139.userData.parts ? p139.userData.parts.find((q) => q.userData.partRef === '2') : null;
    if (p2) {
      sansRefs(p139, ['2']);
      api.part('16', p2, [0, 0.3, 0]);
    } else api.part('16', group(box(0.33, 0.1, 0.1, 'castAlu', { pos: [-1.5, 1.56, -0.89] })), [0, 0.3, 0]);
    api.part('111', p139, [0, 0.25, -0.2]);
    api.part('17', at(group(S.gear(0.03, 0.036, 40, 0.11, 'lightGrey', { axis: 'y', hole: 0.016 })), [-1.6, 1.561 + 0.045 + 0.075, -0.89]), [0, 0.4, 0]);
  }
  // Rangement de la lance (113).
  api.part('113', sansAjouts(sousOu(api, 'P141', () => group())), [-0.2, 0, -0.2]);
  // Bride FF595-16 (21, REF) : sur le bloc 8 (entrée B, -16), sous la tête coudée du boyau 108.
  bride('21', P8.B, face, [1, 0, 0], 16, { a: 0.02, b: 0.017 });
  P117.longueurs = longueurs;
  // Page propre (ou parent affiché seul) : recalage du corps arrière sur l'essieu réel ; dans le porteur, c'est P028
  // qui recale (recalage.js).
  recalerSiSeul(api, api.add(new api.THREE.Group()));
  return { view: { dir: [0.6, 0.55, -1] } };
}
