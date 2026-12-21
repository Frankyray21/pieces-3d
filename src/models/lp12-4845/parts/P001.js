// P001 — Foreuse BTI LP12 MRI 4845 complète, en position de transport (regroupement du site).
// Porteur 2011076 (P028) à l'origine ; bras GA035 (P004) sur l'avant du cadre ; glissière DR-0119 (P014) couchée
// le long du côté droit, table tournée vers la droite, avant penché vers le bas.
// Lignes 5 à 11 : équipement de la cassette de forage, placé d'après les photos de la MRI 4845 :
//   - caissons rouges à écusson de chaque côté, plancher gris foncé à bandes réfléchissantes, garde-boue gris ;
//   - moteur électrique bleu monté en travers (capot du ventilateur à gauche, cloche et pompes noires à droite) ;
//   - refroidisseur surélevé sur une potence grise, grille à droite, deux ventilateurs vers l'intérieur ;
//   - à gauche : panneau inox UNI-DRILL sous son toit, récepteur de la télécommande ;
//   - à droite : pompe triplex en aluminium, réservoir hydraulique rouge à deux têtes de filtre, boîte du
//     chargeur ; distributeurs sur la dalle du bras ; faisceaux de boyaux sous gaine spiralée vers la tête.
// Le treuil de câble (ligne 4) est absent de la machine photographiée : il reste en document, sans 3D.
import { rougir, salirTransport } from '../etat.js';
import { inch, RAIL, ROUE, ESSIEU_AV, PIONS, CASSETTE, BRAS, MAT, ESSIEU_AR } from '../dim.js';
import { MAST, TABLE_X } from './P014.js';
// Équipement de la cassette détaillé d'après les photos : un module par groupe ; tant qu'une fonction n'existe pas,
// le bloc simplifié écrit plus bas la remplace.
import * as CM from '../cassette/moteur-pompes.js';
import * as CR from '../cassette/refroidisseur.js';
import * as CP from '../cassette/panneau.js';
import * as CB from '../cassette/boyaux.js';
import { ventilateur, faisceau, perforee, rrect, rect, slab, treillis, cadreFenetre, bande, decal, gaine, toleXZ, M } from '../outils.js';

const QUALITY = 0.5;

// Option additive opts.chaine (vue F001, position de forage : forage.js) : le bras est inséré avec la chaîne de ses
// articulations, le mât est posé par la matrice du dernier maillon, les faisceaux de transport vers la tête ne sont
// pas posés (ils sont refaits pour la pose dans forage.js). Sans elle, la vue de transport est inchangée.
export default function P001(apiVue, opts = {}) {
  const K = opts.chaine || null;
  // Rouge terni de l'unité sur tout ce qui est posé ; saleté de la vue de transport une fois tout en place (etat.js).
  const poses = [];
  const poser = (o) => { poses.push(o); return o; };
  const api = { ...apiVue, part: (ref, o, ...a) => poser(apiVue.part(ref, rougir(o), ...a)), add: (o) => poser(apiVue.add(rougir(o))) };
  const { S } = api;
  const { at, group, box, cyl, ring, rod, tube, lathe } = S;
  const I = inch;
  const sub = (id) => api.sub(id, { quality: QUALITY });
  const YD = CASSETTE.y;        // dessus du plancher gris
  const ZE = CASSETTE.z;        // flanc extérieur des caissons
  const cp = Math.cos(MAT.pente), sp = Math.sin(MAT.pente);
  // Point du repère du mât (P014) → repère de la machine (mât couché : y du mât vers la droite, z vers le bas).
  const mat3 = (x, y, z) => [MAT.x + x * cp - z * sp, MAT.y - x * sp - z * cp, MAT.z + y];

  api.part('1', sub('P028'), [0, -0.6, 0]);
  if (!K) {
    api.part('2', at(sub('P004'), [BRAS.x, BRAS.y, 0]), [0.6, 0.3, -0.4]);
    api.part('3', at(group(at(sub('P014'), [0, 0, 0], [Math.PI / 2, 0, 0])), [MAT.x, MAT.y, MAT.z], [0, 0, -MAT.pente]), [0.3, 0.6, 0.9]);
  } else {
    api.part('2', at(api.sub('P004', { quality: QUALITY, chaine: K }), [BRAS.x, BRAS.y, 0]), [0.6, 0.3, -0.4]);
    // (repère du mât couché en transport, puis matrice du dernier maillon de la chaîne : forage.js, repereMat)
    const m = group(sub('P014'));
    new api.THREE.Matrix4().makeTranslation(MAT.x, MAT.y, MAT.z).premultiply(K.mat)
      .multiply(new api.THREE.Matrix4().makeRotationZ(-MAT.pente)).multiply(new api.THREE.Matrix4().makeRotationX(Math.PI / 2))
      .decompose(m.position, m.quaternion, m.scale);
    api.part('3', m, [0.3, 0.6, -0.9]);
  }

  // ---------------------------------------------------------------- 5 — cassette de forage
  {
    const g = group();
    const { x0, x1 } = CASSETTE;
    // Longerons posés sur les pions de centrage du cadre, traverses.
    for (const s of [-1, 1]) {
      // (percés à l'aplomb des pions de centrage du cadre avant, P003 repère 7, qui s'y logent)
      // (encoche sur le chant extérieur au droit de la butée du cadre avant, P003 repère 8 : x 1,197 à 1,216,
      // z ±0,44 à ±0,516 ; la cassette vient en appui contre elle)
      const zi = s * (PIONS.z - 0.05), ze = s * (PIONS.z + 0.05), zn = s * 0.435;
      const lon = [[0.625, zi], [3.075, zi], [3.075, ze], [1.222, ze], [1.222, zn], [1.19, zn], [1.19, ze], [0.625, ze]];
      g.add(toleXZ(api, s > 0 ? lon : lon.slice().reverse(), YD - 0.07 - RAIL, (RAIL + YD - 0.07) / 2, M.gris, PIONS.x.filter((x) => x < 3.07).map((x) => [x, s * PIONS.z, 0.044])));
      // (bagues des longerons aux pions arrière seulement : les pions avant sont sous le socle du bras, P004)
      for (const x of PIONS.x.filter((x) => x < 3.07)) g.add(at(ring(0.05, 0.034, 0.03, M.gris, { axis: 'y' }), [x, RAIL + 0.015, s * (PIONS.z + 0.085)]));
    }
    // (la traverse arrière-milieu, 6 cm, se loge entre la butée du cadre, x ≤ 1,216, et les pions, x ≥ 1,29)
    for (const [x, w] of [[0.7, 0.08], [1.252, 0.06], [1.95, 0.08], [2.9, 0.08]]) g.add(box(w, 0.06, 2 * PIONS.z + 0.1, M.gris, { pos: [x, YD - 0.1, 0] }));
    // Plancher gris foncé (tôle épaisse, coins arrondis) et bandes rouges et blanches sur ses chants ; deux trous à
    // passe-tôle pour le refoulement de la pompe 44 et le pilotage LS qui remontent du dessous (cassette/boyaux.js) ;
    // trous à passe-tôle du câble W71 du moteur (cassette/moteur-pompes.js) et du toron des câbles de l'armoire
    // (cassette/panneau.js, TORON) ; logements des pointes des pions de centrage arrière (P003 repère 7), qui dépassent des longerons.
    g.add(toleXZ(api, rrect(x0, -ZE - 0.02, x1, ZE + 0.02, 0.05), 0.07, YD - 0.035, M.gris, [[1.7, 0.52, 0.04], [1.42, 0.55, 0.021], [1.45, -0.33, 0.03], [1.8, -0.3, 0.054], ...PIONS.x.filter((x) => x < 3.07).flatMap((x) => [[x, PIONS.z, 0.044], [x, -PIONS.z, 0.044]])]));
    for (const s of [-1, 1]) {
      g.add(at(bande(api, 1.2, 0.05, 'rbrbrb'), [1.3, YD - 0.035, s * (ZE + 0.021)], s > 0 ? null : [0, Math.PI, 0]));
      // Caisson rouge : écusson Machines Roger, ouïes, bride de la tuyauterie.
      const xc = (0.66 + 2.0) / 2, yc = (0.31 + YD - 0.07) / 2, hc = YD - 0.07 - 0.31;
      g.add(box(1.34, hc, ZE - 0.62, 'red', { r: 0.012, pos: [xc, yc, s * (ZE + 0.62) / 2] }));
      g.add(at(decal(api, 'roger', 0.52), [1.52, yc - 0.02, s * (ZE + 0.001)], s > 0 ? null : [0, Math.PI, 0]));
      for (const dx of [0, 0.09, 0.18, 0.27]) g.add(box(0.06, 0.008, 0.004, 'blackCast', { pos: [0.82 + dx, 0.84, s * (ZE + 0.001)] }));
      g.add(at(cyl(0.06, 0.02, 'red', { axis: 'z' }), [0.84, 0.45, s * (ZE + 0.01)]));
      g.add(at(S.boltCircle(6, 0.045, I(0.375), I(0.5), 'brass', { axis: s > 0 ? 'z' : '-z', washer: false }), [0.84, 0.45, s * (ZE + 0.02)]));
      // Garde-boue gris foncé : tablette au-dessus de la roue, retombée avant arrondie, bande réfléchissante.
      const xa = x1, xb = ESSIEU_AV + ROUE.r + 0.02, yf = 1.14, zi = 0.62, zo = ZE + 0.02;
      g.add(box(xb - xa - 0.06, 0.014, zo - zi, M.gris, { pos: [(xa + xb - 0.06) / 2, yf, s * (zo + zi) / 2] }));
      g.add(at(cyl(0.07, zo - zi, M.gris, { axis: 'z', seg: 24 }), [xb - 0.07, yf - 0.063, s * (zo + zi) / 2]));
      g.add(box(0.014, 0.14, zo - zi, M.gris, { pos: [xb - 0.007, yf - 0.13, s * (zo + zi) / 2] }));
      g.add(box(0.014, yf - YD + 0.07, zo - zi, M.gris, { pos: [xa + 0.007, (yf + YD - 0.07) / 2, s * (zo + zi) / 2] }));
      g.add(box(xb - xa, 0.035, 0.03, M.gris, { pos: [(xa + xb) / 2, yf - 0.012, s * (zo - 0.015)] }));
      g.add(box(xb - xa, yf - YD + 0.2, 0.012, M.gris, { pos: [(xa + xb) / 2, (yf + YD - 0.2) / 2, s * zi] }));
      g.add(at(bande(api, 0.3, 0.05, 'rbr'), [xb + 0.001, yf - 0.12, s * (zo + zi) / 2], [0, Math.PI / 2, 0]));
    }
    // Seconde bouteille de l'extinction automatique (photos, entre le moteur et le panneau, côté gauche).
    // (à 1 cm devant la plaque noire du socle du moteur, qui finit en x = 1,07)
    const xe = 1.175, ze = -0.78;
    g.add(at(lathe([[0, 0], [0.085, 0], [0.09, 0.01], [0.09, 0.42], [0.06, 0.47], [0.03, 0.48], [0, 0.48]], 'red', { axis: 'y', seg: 28 }), [xe, YD, ze]));
    g.add(at(cyl(0.028, 0.07, 'brass', { axis: 'y' }), [xe, YD + 0.51, ze]));
    g.add(at(S.gauge(0.022, { axis: 'z' }), [xe, YD + 0.52, ze - 0.03], [0, Math.PI, 0]));
    for (const y of [0.14, 0.34]) g.add(at(ring(0.094, 0.088, 0.025, 'red', { axis: 'y' }), [xe, YD + y, ze]));
    // Pompe à main rouge de remplissage (Fill-Rite) sur le montant avant du panneau, côté gauche.
    g.add(box(0.04, 0.5, 0.04, M.gris, { pos: [2.66, YD + 0.39, -0.84] }));
    g.add(at(cyl(0.085, 0.07, 'red', { axis: 'z', seg: 28 }), [2.66, YD + 0.42, -0.9]));
    g.add(at(cyl(0.03, 0.05, 'red', { axis: 'y' }), [2.66, YD + 0.53, -0.9]));
    g.add(rod([2.66, YD + 0.42, -0.94], [2.7, YD + 0.72, -0.96], 0.008, 'zinc'));
    g.add(at(cyl(0.016, 0.1, 'orange', { axis: 'z' }), [2.7, YD + 0.72, -0.99]));
    // (son boyau de refoulement vers la tête de filtre arrière du réservoir est tracé dans cassette/boyaux.js)
    api.part('5', g, [0, -0.25, 0]);
  }

  // ---------------------------------------------------------------- 6 — moteur électrique en travers et pompes en tandem
  {
    const g = group();
    const x = 0.77, y = YD + 0.33;
    const bleu = M.bleuMoteur;
    // Socle, carcasse à ailettes, flasques, capot du ventilateur (côté gauche), boîte à bornes vers l'arrière.
    g.add(box(0.46, 0.06, 0.52, M.gris, { pos: [x, YD + 0.03, -0.17] }));
    for (const dx of [-0.17, 0.17]) g.add(box(0.07, 0.07, 0.5, bleu, { pos: [x + dx, YD + 0.095, -0.17] }));
    g.add(at(cyl(0.2, 0.5, bleu, { axis: 'z', seg: 40 }), [x, y, -0.17]));
    const ailettes = [];
    for (let k = 0; k < 28; k++) {
      const q = (k / 28) * Math.PI * 2;
      if (Math.abs(q - Math.PI * 1.5) < 0.5) continue;
      ailettes.push(at(box(0.03, 0.006, 0.44, bleu), [x + Math.cos(q) * 0.208, y + Math.sin(q) * 0.208, -0.17], [0, 0, q]));
    }
    g.add(S.merged(ailettes, bleu));
    for (const z of [-0.43, 0.09]) g.add(at(cyl(0.215, 0.04, bleu, { axis: 'z', seg: 40 }), [x, y, z]));
    g.add(at(lathe([[0, 0], [0.19, 0], [0.235, 0.035], [0.235, 0.21], [0, 0.21]], bleu, { axis: 'z', seg: 44 }), [x, y, -0.45], [0, Math.PI, 0]));
    g.add(at(perforee(api, rrect(-0.13, -0.13, 0.13, 0.13, 0.12), [-0.11, -0.11, 0.11, 0.11], 0.022, 0.012, 0.003, 'blackCast'), [x, y, -0.6615], [0, Math.PI, 0]));
    g.add(box(0.2, 0.2, 0.2, bleu, { r: 0.012, pos: [x - 0.31, y + 0.03, -0.3] }));
    g.add(box(0.012, 0.21, 0.21, bleu, { pos: [x - 0.415, y + 0.03, -0.3] }));
    g.add(at(cyl(0.022, 0.06, 'zinc', { axis: 'y' }), [x - 0.31, y - 0.1, -0.3]));
    g.add(S.cable([[x - 0.31, y - 0.13, -0.3], [x - 0.34, y - 0.3, -0.36], [x + 0.2, YD + 0.03, -0.55], [1.5, YD + 0.2, -0.7], [1.62, YD + 0.36, -0.78]], 0.018, { material: 'black' }));
    g.add(at(S.torus(0.03, 0.008, 'zinc', { axis: 'z' }), [x, y + 0.235, -0.17]));
    g.add(at(S.nameplate(0.11, 0.07), [x + 0.14, y + 0.15, -0.02], [0, 0, 0]));
    // Cloche d'accouplement (fonte d'alu) et pompes noires en tandem vers la droite, boyaux d'aspiration.
    g.add(at(cyl(0.2, 0.05, M.alu, { axis: 'z', seg: 36 }), [x, y, 0.135]));
    g.add(at(lathe([[0, 0], [0.19, 0], [0.19, 0.06], [0.13, 0.2], [0, 0.2]], M.alu, { axis: 'z', seg: 36 }), [x, y, 0.16]));
    g.add(box(0.1, 0.07, 0.07, M.alu, { pos: [x, y + 0.17, 0.25] }));
    g.add(box(0.27, 0.27, 0.24, 'blackCast', { r: 0.03, pos: [x, y, 0.48] }));
    g.add(box(0.16, 0.14, 0.14, 'blackCast', { r: 0.02, pos: [x + 0.02, y + 0.19, 0.5] }));
    g.add(box(0.2, 0.2, 0.2, 'blackCast', { r: 0.025, pos: [x, y - 0.01, 0.7] }));
    g.add(at(cyl(0.07, 0.07, 'blackCast', { axis: 'z' }), [x, y - 0.01, 0.83]));
    g.add(S.hose([[x, y - 0.14, 0.5], [x + 0.04, y - 0.27, 0.56], [x + 0.3, YD + 0.06, 0.62], [1.5, YD + 0.06, 0.6], [1.8, YD + 0.12, 0.62]], 0.034));
    g.add(S.hose([[x, y - 0.11, 0.7], [x + 0.1, y - 0.24, 0.76], [x + 0.4, YD + 0.05, 0.74], [1.6, YD + 0.05, 0.7]], 0.026));
    for (const [z, r] of [[0.48, 0.02], [0.52, 0.018], [0.7, 0.016]]) {
      g.add(S.hose([[x + 0.1, y + 0.1, z], [x + 0.3, y + 0.22, z - 0.1], [x + 0.6, y + 0.15, 0.2], [1.6, y + 0.2, 0.08]], r));
    }
    api.part('6', CM.moteurPompes?.(api) || g, [-0.3, 0.5, 0]);
  }

  // ---------------------------------------------------------------- 8 — refroidisseur surélevé à deux ventilateurs
  {
    const g = group();
    const xa = 0.4, xb = 1.4, ya = YD + 0.58, yb = YD + 1.12, zc = 0.8, w = xb - xa, h = yb - ya;
    // Potence grise : quatre montants, cadre du haut, contreventement.
    for (const x of [xa + 0.04, xb - 0.04]) for (const z of [0.66, 0.94]) g.add(box(0.05, ya - YD, 0.05, M.gris, { pos: [x, (ya + YD) / 2, z] }));
    for (const z of [0.66, 0.94]) g.add(box(w, 0.05, 0.05, M.gris, { pos: [(xa + xb) / 2, ya - 0.025, z] }));
    for (const x of [xa + 0.04, xb - 0.04]) g.add(box(0.05, 0.05, 0.33, M.gris, { pos: [x, ya - 0.025, 0.8] }));
    g.add(rod([xa + 0.04, YD + 0.02, 0.94], [xa + 0.4, ya - 0.05, 0.94], 0.012, M.gris));
    // Faisceau, caisson gris, grille côté droit.
    g.add(at(faisceau(api, w - 0.06, h - 0.04, 0.1, 'blackCast'), [(xa + xb) / 2, (ya + yb) / 2, zc]));
    g.add(box(w - 0.1, h - 0.1, 0.08, M.cuivre, { pos: [(xa + xb) / 2, (ya + yb) / 2, zc] }));
    g.add(at(cadreFenetre(api, w, h, [0.06, 0.055, w - 0.2, h - 0.055], 0.012, 0.012, M.gris), [xa, ya, zc + 0.062]));
    g.add(at(treillis(api, w - 0.26, h - 0.11, { pas: 0.032, d: 0.004, mat: 'blackCast' }), [xa + 0.06, ya + 0.055, zc + 0.055]));
    for (const y of [ya + 0.006, yb - 0.006]) g.add(box(w, 0.012, 0.13, M.gris, { pos: [(xa + xb) / 2, y, zc] }));
    for (const x of [xa + 0.006, xb - 0.006]) g.add(box(0.012, h, 0.13, M.gris, { pos: [x, (ya + yb) / 2, zc] }));
    for (const [dx, dy] of [[0.03, 0.03], [w - 0.03, 0.03], [0.03, h - 0.03], [w - 0.03, h - 0.03]]) g.add(S.bolt(I(0.375), I(0.5), 'zinc', { axis: 'z', pos: [xa + dx, ya + dy, zc + 0.068] }));
    // Deux ventilateurs vers l'intérieur : buses, hélices, grilles en anneaux, moteurs.
    const rv = 0.215;
    g.add(at(slab(api, rect(w / 2, h / 2, w, h), [[0.26, h / 2, rv], [0.74, h / 2, rv]], 0.012, 'blackCast'), [xa, ya, zc - 0.062]));
    for (const dx of [0.26, 0.74]) {
      const xv = xa + dx, yv = (ya + yb) / 2, zv = zc - 0.075;
      g.add(at(ring(rv + 0.012, rv, 0.05, 'blackCast', { axis: 'z', seg: 40 }), [xv, yv, zv - 0.01]));
      g.add(at(ventilateur(api, 2 * rv - 0.02, 'blackCast'), [xv, yv, zv], [0, Math.PI, 0]));
      for (const r of [0.06, 0.11, 0.16, 0.205]) g.add(at(S.torus(r, 0.003, 'blackCast', { axis: 'z' }), [xv, yv, zv - 0.04]));
      for (let k = 0; k < 4; k++) g.add(at(box(2 * rv, 0.006, 0.004, 'blackCast'), [xv, yv, zv - 0.042], [0, 0, (k * Math.PI) / 4]));
      g.add(at(cyl(0.05, 0.06, 'blackCast', { axis: 'z' }), [xv, yv, zv - 0.03]));
    }
    // Collecteurs et boyaux vers les têtes de filtre du réservoir.
    for (const [y, r] of [[yb - 0.08, 0.026], [yb - 0.2, 0.026]]) {
      g.add(at(cyl(0.03, 0.05, 'zinc', { axis: 'x' }), [xb + 0.02, y, zc]));
      g.add(S.hose([[xb + 0.04, y, zc], [xb + 0.3, y + 0.05, zc - 0.02], [1.98 + (yb - y) * 0.5, y - 0.1, 0.72], [1.93 + (yb - y) * 0.9, YD + 0.62, 0.72]], r));
    }
    api.part('8', CR.refroidisseur?.(api) || g, [-0.2, 0.7, 0.4]);
  }

  // ---------------------------------------------------------------- 7 — pompe à eau triplex (aluminium) et son moteur
  {
    const g = group();
    const x = 1.38, z = 0.82;
    g.add(box(0.38, 0.03, 0.34, M.gris, { pos: [x, YD + 0.015, z - 0.02] }));
    for (const dx of [-0.15, 0.15]) g.add(box(0.03, 0.07, 0.3, M.gris, { pos: [x + dx, YD + 0.06, z - 0.02] }));
    g.add(box(0.36, 0.015, 0.3, M.gris, { pos: [x, YD + 0.1, z - 0.02] }));
    // Corps de pompe : culasse à trois cylindres, bouchons hexagonaux, collecteurs.
    g.add(box(0.27, 0.19, 0.16, M.alu, { r: 0.015, pos: [x, YD + 0.21, z + 0.05] }));
    g.add(box(0.24, 0.15, 0.1, M.alu, { r: 0.012, pos: [x, YD + 0.21, z - 0.08] }));
    for (const dx of [-0.085, 0, 0.085]) for (const dy of [-0.05, 0.05]) g.add(S.nut(0.04, 0.014, 'zinc', { axis: 'z', pos: [x + dx, YD + 0.21 + dy, z + 0.137] }));
    for (const dx of [-0.085, 0, 0.085]) g.add(S.nut(0.045, 0.016, 'zinc', { axis: 'y', pos: [x + dx, YD + 0.313, z + 0.05] }));
    g.add(at(cyl(0.022, 0.06, 'zinc', { axis: 'x' }), [x + 0.165, YD + 0.25, z + 0.05]));
    g.add(at(S.gauge(0.028, { axis: 'z' }), [x + 0.2, YD + 0.3, z + 0.06]));
    g.add(at(cyl(0.012, 0.06, 'brass', { axis: 'y' }), [x + 0.2, YD + 0.25, z + 0.05]));
    // Garde rouge perforé de l'accouplement et moteur hydraulique gris vers l'intérieur.
    g.add(box(0.2, 0.17, 0.16, 'red', { r: 0.008, pos: [x, YD + 0.21, z - 0.21] }));
    g.add(at(perforee(api, rrect(0, 0, 0.16, 0.1, 0.005), [0.01, 0.01, 0.15, 0.09], 0.014, 0.007, 0.003, 'blackCast'), [x - 0.08, YD + 0.14, z - 0.2], [0, -Math.PI / 2, 0]));
    g.add(at(cyl(0.085, 0.2, M.alu, { axis: 'z', seg: 28 }), [x, YD + 0.21, z - 0.39]));
    g.add(at(cyl(0.095, 0.03, M.alu, { axis: 'z', seg: 28 }), [x, YD + 0.21, z - 0.3]));
    for (const dx of [-0.04, 0.04]) g.add(S.hose([[x + dx, YD + 0.3, z - 0.42], [x + dx + 0.05, YD + 0.5, z - 0.5], [1.62, YD + 0.55, 0.15]], 0.014));
    g.add(S.hose([[x - 0.14, YD + 0.21, z + 0.05], [x - 0.3, YD + 0.12, z], [x - 0.36, YD + 0.06, z - 0.25]], 0.02, { material: 'bleuRoi' }));
    api.part('7', CM.triplex?.(api) || g, [0, 0.3, 0.5]);
  }

  // ---------------------------------------------------------------- 10 — réservoir hydraulique de forage, filtres, chargeur
  {
    const g = group();
    const xa = 1.8, xb = 2.3, za = 0.5, zb = 0.9, H = 0.45;
    g.add(box(xb - xa, H, zb - za, 'red', { r: 0.015, pos: [(xa + xb) / 2, YD + H / 2, (za + zb) / 2] }));
    g.add(box(xb - xa + 0.02, 0.012, zb - za + 0.02, 'red', { pos: [(xa + xb) / 2, YD + H, (za + zb) / 2] }));
    // Deux têtes de filtre de retour en fonte grise (couvercle rond boulonné vers la droite).
    for (const x of [xa + 0.14, xb - 0.14]) {
      g.add(box(0.17, 0.13, 0.17, M.alu, { r: 0.012, pos: [x, YD + H + 0.075, 0.72] }));
      g.add(at(cyl(0.062, 0.02, M.alu, { axis: 'z', seg: 24 }), [x, YD + H + 0.08, 0.815]));
      g.add(at(cyl(0.035, 0.012, M.alu, { axis: 'z', seg: 24 }), [x, YD + H + 0.08, 0.83]));
      g.add(at(S.boltCircle(4, 0.07, I(0.3125), I(0.4), 'zinc', { axis: 'z', washer: false, phase: Math.PI / 4 }), [x, YD + H + 0.08, 0.806]));
      g.add(at(cyl(0.03, 0.05, 'zinc', { axis: 'y' }), [x, YD + H + 0.165, 0.72]));
    }
    g.add(at(cyl(0.035, 0.05, 'blackCast', { axis: 'y' }), [xa + 0.08, YD + H + 0.03, 0.58]));
    g.add(box(0.004, 0.22, 0.045, 'glass', { pos: [xb + 0.002, YD + 0.24, 0.58] }));
    g.add(box(0.008, 0.26, 0.06, 'blackCast', { pos: [xb + 0.001, YD + 0.24, 0.58] }));
    g.add(at(decal(api, 'roger', 0.24), [xb + 0.002, YD + 0.25, 0.76], [0, Math.PI / 2, 0]));
    // Boîte grise du chargeur de batterie de la télécommande, sur la face droite.
    g.add(box(0.3, 0.36, 0.13, 'lightGrey', { r: 0.008, pos: [xb - 0.19, YD + 0.2, zb + 0.065] }));
    g.add(box(0.28, 0.34, 0.006, 'lightGrey', { pos: [xb - 0.19, YD + 0.2, zb + 0.133] }));
    g.add(box(0.02, 0.03, 0.012, 'zinc', { pos: [xb - 0.06, YD + 0.2, zb + 0.138] }));
    for (const dy of [-0.12, 0.12]) g.add(box(0.012, 0.04, 0.012, 'zinc', { pos: [xb - 0.335, YD + 0.2 + dy, zb + 0.13] }));
    g.add(S.cable([[xb - 0.19, YD + 0.02, zb + 0.06], [xb - 0.3, YD + 0.03, zb + 0.02], [xa - 0.05, YD + 0.04, 0.75]], 0.008, { material: 'black' }));
    api.part('10', CR.reservoir?.(api) || g, [0.2, 0.3, 0.5]);
  }

  // ---------------------------------------------------------------- 9 — panneau électrique inox UNI-DRILL (côté gauche)
  {
    const g = group();
    const xa = 1.5, xb = 2.52, ya = YD + 0.34, yb = YD + 1.01, zf = -ZE, zr = -0.62;
    const W = xb - xa, H = yb - ya, xm = (xa + xb) / 2, zm = (zf + zr) / 2;
    // Châssis gris, coffret inox à deux portes, toit débordant.
    for (const x of [xa + 0.05, xb - 0.05]) for (const z of [zf + 0.04, zr - 0.04]) g.add(box(0.05, ya - YD, 0.05, M.gris, { pos: [x, (ya + YD) / 2, z] }));
    g.add(box(W, 0.04, zr - zf, M.gris, { pos: [xm, ya - 0.02, zm] }));
    g.add(box(W, H, zr - zf, M.inox, { r: 0.006, pos: [xm, (ya + yb) / 2, zm] }));
    const face = (o, x, y, d = 0) => g.add(at(o, [x, y, zf - d], [0, Math.PI, 0]));
    face(box(0.62, H - 0.04, 0.006, M.inox), 2.19, (ya + yb) / 2, 0.003);
    face(box(0.4, H - 0.04, 0.006, M.inox), 1.72, (ya + yb) / 2, 0.003);
    for (const [x, y] of [[1.94, ya + 0.15], [1.94, yb - 0.15], [2.495, ya + 0.15], [2.495, yb - 0.15]]) face(cyl(0.012, 0.06, M.inox, { axis: 'y' }), x, y, 0.012);
    for (const [x, y] of [[1.53, ya + 0.2], [1.53, yb - 0.2], [1.9, ya + 0.33]]) face(box(0.025, 0.05, 0.012, M.inox), x, y, 0.01);
    g.add(at(box(W + 0.2, 0.016, zr - zf + 0.12, M.gris), [xm + 0.02, yb + 0.05, zm - 0.01], [0.05, 0, 0]));
    for (const x of [xa + 0.1, xb - 0.1]) g.add(box(0.03, 0.05, zr - zf, M.gris, { pos: [x, yb + 0.022, zm] }));
    // Porte avant : clavier du variateur, sectionneur, boutons, arrêt d'urgence.
    face(box(0.065, 0.12, 0.012, 'lightGrey', { r: 0.004 }), 2.31, YD + 0.87, 0.01);
    face(box(0.045, 0.03, 0.003, 'black'), 2.31, YD + 0.9, 0.017);
    for (const [dx, dy, m] of [[-0.015, -0.02, 'green'], [0.015, -0.02, 'red'], [-0.015, -0.04, 'bleuRoi'], [0.015, -0.04, 'lightGrey']]) face(cyl(0.006, 0.004, m, { axis: 'z' }), 2.31 + dx, YD + 0.87 + dy, 0.017);
    face(box(0.075, 0.075, 0.012, 'black', { r: 0.006 }), 2.16, YD + 0.77, 0.01);
    face(box(0.09, 0.024, 0.03, 'black', { r: 0.006 }), 2.16, YD + 0.77, 0.03);
    face(cyl(0.017, 0.018, 'green', { axis: 'z' }), 2.27, YD + 0.61, 0.012);
    face(cyl(0.015, 0.02, 'black', { axis: 'z' }), 2.21, YD + 0.61, 0.012);
    face(cyl(0.04, 0.004, 'safety', { axis: 'z' }), 2.41, YD + 0.52, 0.006);
    face(cyl(0.024, 0.035, 'red', { axis: 'z' }), 2.41, YD + 0.52, 0.02);
    for (const [x, m] of [[2.34, 'red'], [2.28, 'red'], [2.13, 'red'], [2.07, 'green']]) {
      face(cyl(0.015, 0.016, m, { axis: 'z' }), x, YD + 0.45, 0.011);
      face(ring(0.02, 0.014, 0.006, 'zinc', { axis: 'z' }), x, YD + 0.45, 0.006);
    }
    // Porte arrière : fenêtre, plaque UNI-DRILL, étiquettes des disjoncteurs.
    face(box(0.085, 0.145, 0.008, M.inox), 1.92, YD + 0.86, 0.008);
    face(box(0.065, 0.125, 0.004, 'glass'), 1.92, YD + 0.86, 0.013);
    g.add(at(decal(api, 'unidrill', 0.13), [1.87, YD + 0.45, zf - 0.008], [0, Math.PI, 0]));
    for (const dx of [-0.045, 0, 0.045]) {
      face(box(0.038, 0.12, 0.004, 'black'), 1.7 + dx, YD + 0.44, 0.008);
      for (let k = 0; k < 5; k++) face(box(0.028, 0.006, 0.002, 'white'), 1.7 + dx, YD + 0.4 + k * 0.02, 0.011);
    }
    // Prise de puissance inclinée au bout avant, presse-étoupes dessous.
    g.add(at(box(0.16, 0.2, 0.2, M.inox, { r: 0.006 }), [xb + 0.05, YD + 0.78, zf + 0.14], [0, 0, -0.6]));
    g.add(at(cyl(0.055, 0.14, 'blackCast', { axis: 'y', seg: 24 }), [xb + 0.13, YD + 0.68, zf + 0.14], [0, 0, 0.95]));
    g.add(at(cyl(0.065, 0.03, 'blackCast', { axis: 'y', seg: 24 }), [xb + 0.185, YD + 0.64, zf + 0.14], [0, 0, 0.95]));
    for (const dx of [0.1, 0.2, 0.3, 0.75, 0.85]) {
      g.add(at(cyl(0.02, 0.04, 'zinc', { axis: 'y' }), [xa + dx, ya - 0.05, zm - 0.06]));
      g.add(S.cable([[xa + dx, ya - 0.07, zm - 0.06], [xa + dx - 0.02, YD + 0.12, zm + 0.02], [xa + dx - 0.1, YD + 0.03, zm + 0.2]], 0.012, { material: 'black' }));
    }
    // Récepteur de la télécommande : boîte inox sur potence, derrière la tour du bras.
    g.add(box(0.31, 0.34, 0.18, M.inox, { r: 0.006, pos: [2.835, 1.82, -0.42] }));
    g.add(box(0.29, 0.32, 0.006, M.inox, { pos: [2.835, 1.82, -0.513] }));
    g.add(box(0.02, 0.035, 0.012, 'zinc', { pos: [2.955, 1.82, -0.518] }));
    g.add(box(0.05, 1.65 - RAIL - 0.08, 0.05, M.gris, { pos: [2.84, (1.65 + RAIL + 0.08) / 2, -0.4] }));
    g.add(at(cyl(0.006, 0.12, 'black', { axis: 'y' }), [2.75, 2.05, -0.42]));
    api.part('9', CP.panneau?.(api) || g, [0, 0.3, -0.6]);
  }

  // ---------------------------------------------------------------- 11 — blocs de distributeurs de la foreuse
  {
    const g = group();
    const ys = RAIL + 0.385; // dessus de la dalle du bras
    // Distributeur à sept tiroirs sur la dalle, côté droit, et ses conduites bleues de pilotage.
    g.add(box(0.44, 0.02, 0.14, 'zinc', { pos: [3.42, ys + 0.01, 0.5] }));
    g.add(box(0.4, 0.07, 0.1, 'zinc', { r: 0.004, pos: [3.42, ys + 0.055, 0.5] }));
    for (let k = 0; k < 7; k++) {
      const x = 3.27 + k * 0.05;
      g.add(at(cyl(0.017, 0.05, 'blackCast', { axis: 'z' }), [x, ys + 0.055, 0.57]));
      g.add(at(cyl(0.012, 0.04, 'zinc', { axis: 'y' }), [x, ys + 0.11, 0.5]));
      g.add(S.hose([[x, ys + 0.13, 0.5], [x + 0.02, ys + 0.3, 0.46], [x + 0.2 + k * 0.03, ys + 0.34 - k * 0.02, 0.3], [3.95 + k * 0.02, ys + 0.2, 0.22]], 0.011));
    }
    for (let k = 0; k < 3; k++) g.add(tube([[3.64, ys + 0.05 + k * 0.012, 0.52], [3.9, ys + 0.03 + k * 0.02, 0.5], [4.12, ys + 0.06, 0.38 - k * 0.04]], 0.005, 'bleuRoi'));
    // Bloc collecteur noir au centre de la cassette, derrière le panneau, et ses raccords.
    g.add(box(0.1, 0.56, 0.34, 'blackCast', { r: 0.006, pos: [1.62, YD + 0.5, -0.05] }));
    for (let k = 0; k < 6; k++) for (const dz of [-0.1, 0.02]) {
      g.add(at(cyl(0.014, 0.04, 'zinc', { axis: 'x' }), [1.69, YD + 0.28 + k * 0.085, -0.05 + dz]));
      g.add(at(cyl(0.012, 0.012, 'bleuRoi', { axis: 'x' }), [1.715, YD + 0.28 + k * 0.085, -0.05 + dz]));
    }
    for (const z of [-0.2, 0.1]) g.add(box(0.05, 0.25, 0.05, M.gris, { pos: [1.62, YD + 0.125, z] }));
    g.add(gaine(api, [[1.68, YD + 0.3, 0.08], [1.85, YD + 0.12, 0.12], [2.4, YD + 0.0, 0.1], [3.0, YD + 0.02, 0.05]], 0.04));
    g.add(gaine(api, [[1.68, YD + 0.6, 0.08], [1.9, YD + 0.5, 0.2], [2.5, YD + 0.3, 0.2], [3.05, YD + 0.3, 0.22]], 0.035));
    api.part('11', CP.distributeurs?.(api) || g, [0, 0.3, 0.3]);
  }

  // ---------------------------------------------------------------- 12 — vérins stabilisateurs arrière (×2), 13 — numéro d'unité (×2)
  for (const s of [-1, 1]) {
    // Vérin noir debout devant le montant avant de la cabine (photos des trois-quarts arrière et du profil gauche) :
    // corps du haut du capot jusqu'au pied posé près du sol, bride à la hauteur de la plate-forme de la cabine.
    const g = group();
    // (x suit le corps arrière du porteur, calé sur l'essieu arrière : cotes relevées avec l'essieu à -1,88)
    const xt = -2.70 + (ESSIEU_AR + 1.88), zt = s * 1.02, y0 = 0.12, y1 = 1.80;
    g.add(at(cyl(0.085, y1 - y0, 'black', { axis: 'y', seg: 36 }), [xt, (y0 + y1) / 2, zt]));
    g.add(at(cyl(0.092, 0.03, 'black', { axis: 'y', seg: 36 }), [xt, y1 + 0.015, zt]));
    g.add(at(cyl(0.11, 0.025, 'black', { axis: 'y', seg: 36 }), [xt, y0 - 0.0125, zt]));
    g.add(at(S.ring(0.1, 0.085, 0.06, 'black', { axis: 'y', seg: 36 }), [xt, 0.6, zt]));
    g.add(box(0.2, 0.012, 0.16, M.gris, { pos: [xt - 0.02, 0.655, s * 0.94] }));
    g.add(box(0.014, 0.22, 0.16, M.gris, { pos: [xt - 0.11, 0.55, s * 0.94] }));
    for (const dz of [-0.05, 0.05]) g.add(S.bolt(0.016, 0.03, 'zinc', { pos: [xt - 0.06, 0.661, s * 0.94 + dz] }));
    api.part('12', g, [0, 0.3, s * 0.4]);
    // « MRI4845 » sur le flanc en V du cadre avant (628-2450 : flancs de 3/4 po convergeant vers l'articulation).
    const av = Math.atan2(I(19.19 - 0.375 - 12.5), I(35));
    const zf = (x) => s * (I(12.5) + (x - I(5)) * Math.tan(av) + I(0.375) + 0.002);
    // (fond rouge très mince sous le lettrage : la pièce garde une boîte même sans texture)
    api.part('13', at(group(box(0.46, 0.1, 0.0004, 'red', { pos: [0, 0, -0.0006] }), decal(api, 'mri4845', 0.46)), [0.37, RAIL - 0.09, zf(0.37)], [0, s > 0 ? -av : Math.PI + av, 0]), [0, 0, s * 0.3]);
  }

  // ---------------------------------------------------------------- faisceaux de boyaux vers la tête (hors liste)
  {
    const b = group();
    const ys = RAIL + 0.385;
    // Côté droit : gros faisceau sous gaine spiralée, du boîtier de rotation vers l'avant, bouclant sous la tête.
    const hs = MAST.broche;
    b.add(gaine(api, [mat3(TABLE_X - 0.05, hs - 0.05, 0.46), mat3(TABLE_X + 0.45, hs + 0.02, 0.56), [5.12, 1.02, 0.78], [5.3, 0.86, 0.55], [5.12, 0.72, 0.3], [4.6, 0.8, 0.22], [4.22, ys - 0.12, 0.26]], 0.05));
    // Boyaux A / B du boîtier : du dessus du carter vers le faisceau.
    for (const [dx, dz] of [[-0.06, 0.02], [0.0, 0.1], [0.05, 0.2], [0.02, 0.3]]) {
      b.add(S.hose([mat3(TABLE_X + dx, hs + 0.2, dz - 0.1), mat3(TABLE_X + dx - 0.12, hs + 0.3, dz + 0.1), mat3(TABLE_X - 0.2, hs + 0.2, 0.42), mat3(TABLE_X - 0.08, hs, 0.47)], 0.014));
    }
    // Boyaux du serre-tiges, le long du mandrin.
    b.add(S.hose([mat3(-0.3, hs + 0.1, 0.16), mat3(-0.5, hs + 0.22, 0.3), mat3(TABLE_X + 0.3, hs + 0.1, 0.5), mat3(TABLE_X + 0.2, hs + 0.02, 0.54)], 0.012));
    // Côté gauche : nappe de boyaux nus pendant sous le bras, puis remontant vers la couronne.
    for (let k = 0; k < 6; k++) {
      const dz = -0.2 - k * 0.035, dy = (k % 3) * 0.03;
      b.add(S.hose([[4.2, ys - 0.1, dz], [4.42, 0.9 + dy, dz - 0.05], [4.72, 0.72 + dy, dz - 0.12], [5.0, 0.88 + dy, dz - 0.2], [5.02, 1.12, -0.62]], 0.017));
    }
    // Gaine spiralée sortant du centre de la plaque avant, retombant devant la tête.
    b.add(gaine(api, [[5.13, 1.51, -0.31], [5.27, 1.42, -0.33], [5.3, 1.12, -0.3], [5.2, 0.86, -0.18], [4.95, 0.78, 0.0], [4.6, 0.86, 0.1]], 0.045));
    // Gaine passant par-dessus la tête, de la tour vers la couronne.
    b.add(gaine(api, [[4.35, 1.68, -0.12], [4.6, 1.9, -0.2], [4.82, 1.98, -0.3], [4.98, 1.86, -0.36], [5.02, 1.72, -0.34]], 0.04));
    // Chaînes de retenue des faisceaux.
    b.add(tube([[5.02, 1.22, 0.3], [5.04, 1.0, 0.32], [5.06, 0.76, 0.3]], 0.006, 'darkSteel'));
    b.add(tube([[5.08, 1.2, -0.5], [5.1, 1.0, -0.48], [5.14, 0.88, -0.4]], 0.006, 'darkSteel'));
    // Faisceaux détaillés (cassette/boyaux.js) s'ils existent, sinon les faisceaux simplifiés ci-dessus ; en position
    // de forage, ceux que la vue fournit (opts.boyauxTete), sinon aucun.
    if (!K) api.add(CB.boyauxTete?.(api) || b);
    else if (opts.boyauxTete) api.add(opts.boyauxTete(api));
    const entre = CB.boyauxCassette?.(api);
    if (entre) api.add(entre);
  }

  // Position de forage : lignes propres à la vue (tige en place…) et son cadrage.
  if (K && opts.ajouts) opts.ajouts(api);
  if (!K) salirTransport(poses);
  return { view: K && opts.view ? opts.view : { dir: [0.75, 0.4, -1.0] } };
}
