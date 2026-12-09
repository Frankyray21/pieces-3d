// Refroidisseur d'huile surélevé (repère 8 de P001) et réservoir hydraulique de forage (repère 10 de P001)
// de la cassette de la LP12 MRI 4845, côté droit, modélisés d'après les photos de la machine.
//
// Repère : celui de la machine (origine au sol sous l'axe d'articulation, x vers l'avant côté foreuse, y vers le
// haut, z vers la droite de l'opérateur, mètres). Dessus du plancher gris de la cassette à y = 1,00 (CASSETTE.y).
//
// Sources et cotes :
//   - plan hydraulique DR600-MU-HYD-114 (feuille P001) : refroidisseur 39 à ventilateur 24 V c.c., filtres de retour
//     40A et 40B sur le réservoir, filtre 48 sur la ligne P1, niveau 43, reniflard 27 ; aucun modèle du commerce
//     n'y est nommé, les proportions viennent donc des photos ;
//   - boîte du chargeur : Rittal EB 1552.500 (lu sur l'étiquette de la porte, photo ph11), cote du catalogue
//     200 × 300 × 120 mm ; elle sert d'étalon pour le réservoir et les têtes de filtre (ph07, ph11) ;
//   - refroidisseur : caisson x 0,58 à 1,90, y 1,80 à 2,44 (rehaussé de 0,25 m, voir REFR ; ph07 mesurée avec le plancher gris pour règle,
//     x = 0,50 à 2,03 ; la roue avant, centre x = 2,59, confirme l'échelle ; dessus vérifié sur ph33, dont le
//     bout avant est caché par le toit de l'armoire inox) ; plan moyen z = 0,80 ; fenêtre, grille, vis et orifices
//     du collecteur aux proportions de la façade sur ph07 ; ventilateurs et buses d'après ph24 et ph25, leur
//     place en x estimée (symétrique) ; profondeur du caisson et des buses estimée ;
//   - potence : montants à x = 1,02 et 1,80 (ph07), tube carré 50 mm (ph07, ph09, ph10), traverses et goussets
//     (ph06, ph10, ph25) ; sa face intérieure n'est vue que de loin : estimée ;
//   - réservoir : posé sur la tablette du garde-boue (dessus y = 1,147), x 2,04 à 2,46, caisson 0,42 × 0,44 m
//     (ph07 et ph11, rapport à la boîte Rittal), juste devant le bout du refroidisseur, le filtre noir entre les
//     deux (ph06, ph07, ph10) ; profondeur 0,40 m reprise de P001 ; faces avant et intérieure non
//     photographiées : niveau, écusson et piquages d'aspiration estimés.
import * as THREE from 'three';
import { CASSETTE } from '../dim.js';
import { M, slab, rrect, rect, decal, gaine } from '../outils.js';
import { withFinish } from '../../../viewer/materials.js';

const YD = CASSETTE.y;
// Plastique noir des ventilateurs, terni de poussière brune (photos ph24, ph25).
const POUSSIERE = withFinish(new THREE.MeshStandardMaterial({ color: 0x4b433c, metalness: 0.1, roughness: 0.85 }), 'plastic');
POUSSIERE.name = 'lp12-ventilateur';
const PALES = withFinish(new THREE.MeshStandardMaterial({ color: 0x1c1c1e, metalness: 0.05, roughness: 0.6 }), 'plastic');
PALES.name = 'lp12-pales';
/** Refroidisseur : façade extérieure à z = 0,885, face des ventilateurs à z = 0,72. */
// Hauteur : +0,25 m par rapport au premier relevé (ph07 et ph33 relus avec la perspective : caméra reconstituée sur
// le plancher gris et la roue avant, le caisson va de y ≈ 1,8 à 2,45 ; il ne repose plus sur le haut des pompes).
export const REFR = { xa: 0.58, xb: 1.9, ya: 1.8, yb: 2.44, zo: 0.885, zi: 0.72 };
/** Tablette du garde-boue sous le réservoir (dessus), d'après P001 (y = 1,14, tôle de 14 mm). */
const YTAB = 1.147;
/** Réservoir : caisson rouge (sans le couvercle), posé sur deux semelles plates sur la tablette. */
export const RES = { xa: 2.04, xb: 2.46, za: 0.5, zb: 0.9, ya: 1.16, yb: 1.592 };
const YCOUV = RES.yb + 0.008;                    // dessus du couvercle boulonné (y = 1,60)
const TETES = [2.16, 2.35];                      // axes des deux têtes de filtre de retour (x, ph07)
const ZTETE = 0.79;                              // axe des têtes (z)
const YENT = YCOUV + 0.145;                      // bout de l'orifice d'entrée sur le dessus des têtes
const FILTRE = { x: 1.975, y: 1.57, z: 0.8 };    // tête du filtre noir à cartouche (face arrière du réservoir)
const XFAN = [0.92, 1.56];                       // axes des deux ventilateurs (x)
const YFAN = 2.12;
const BUSE = 0.56, VIROLE = 0.25;                // buse carrée et rayon de la virole des ventilateurs
const XP = [1.02, 1.8];                          // montants de la potence (ph07)

/** Points de raccordement, coordonnées machine. */
export const PORTS = {
  // Refroidisseur : orifices du collecteur avant (côté ventilateurs) vers les têtes de filtre, orifice bas
  // (entrée, vers le circuit de retour T7) et bout du boyau qui en part.
  refroidisseurSortieHaut: [1.88, REFR.yb - 0.095, REFR.zi],
  refroidisseurSortieBas: [1.88, REFR.yb - 0.195, REFR.zi],
  refroidisseurEntree: [REFR.xb, REFR.ya + 0.04, 0.8],
  refroidisseurEntreeBoyau: [1.95, 1.42, 0.58],
  // Têtes de filtre de retour (entrée sur le dessus ; orifices latéraux bouchés).
  teteFiltreArriereEntree: [TETES[0], YENT, ZTETE],
  teteFiltreAvantEntree: [TETES[1], YENT, ZTETE],
  teteFiltreArriereCote: [TETES[0] - 0.087, YCOUV + 0.055, ZTETE],
  teteFiltreAvantCote: [TETES[1] + 0.087, YCOUV + 0.055, ZTETE],
  // Réservoir : aspirations sur la face arrière en bas, retour sur le dessus.
  aspiration1: [RES.xa - 0.035, RES.ya + 0.07, 0.6],
  aspiration2: [RES.xa - 0.035, RES.ya + 0.07, 0.72],
  retour: [2.4, YCOUV + 0.05, 0.56],
  // Filtre noir à cartouche : entrée (bout du boyau, vers les pompes) et sortie (bout du boyau).
  // (bout tourné vers le bas et l'intérieur, au-dessus de la platine du montant avant de la potence)
  filtreLateralEntree: [1.88, 1.17, 0.7],
  filtreLateralSortie: [1.99, 1.3, 0.66],
};

// ------------------------------------------------------------------------------------------- outils locaux
const Y = new THREE.Vector3(0, 1, 0);
const add = (a, b) => a.map((v, i) => v + b[i]);
const mul = (a, k) => a.map((v) => v * k);

/** Pose un objet construit selon +Y au point p, orienté selon dir. */
function oriente(obj, p, dir) {
  const g = new THREE.Group();
  g.add(obj);
  g.position.set(...p);
  g.quaternion.setFromUnitVectors(Y, new THREE.Vector3(...dir).normalize());
  return g;
}

/** Raccord droit (six-pans puis corps fileté) de p sur la longueur L selon dir ; renvoie [objet, bout]. */
function raccord(api, p, dir, r, L, m = 'zinc') {
  const { S } = api;
  const o = S.group(
    S.at(S.nut(r * 2.6, L * 0.35, m), [0, L * 0.175, 0]),
    S.at(S.cyl(r * 1.02, L * 0.5, m, { seg: 14 }), [0, L * 0.6, 0]),
    S.at(S.nut(r * 2.3, L * 0.2, m), [0, L * 0.9, 0]),
  );
  return [oriente(o, p, dir), add(p, mul(dir, L))];
}

/** Coude à 90° (tube rond) de p, d'abord selon d1 puis selon d2, rayon de cintrage R ; renvoie [objet, bout]. */
function coude(api, p, d1, d2, R, r, m = 'zinc') {
  const { S } = api;
  const c = add(p, mul(d2, R));
  const pts = [];
  for (let i = 0; i <= 8; i++) {
    const t = (i / 8) * (Math.PI / 2);
    pts.push(add(c, add(mul(d2, -R * Math.cos(t)), mul(d1, R * Math.sin(t)))));
  }
  const fin = add(c, mul(d1, R));
  const g = S.group(S.tube(pts, r, m, { seg: 10, radial: 12 }));
  g.add(oriente(S.nut(r * 2.5, r * 1.3, m), add(p, mul(d1, r * 0.65)), d1));
  g.add(oriente(S.nut(r * 2.5, r * 1.3, m), add(fin, mul(d2, -r * 0.65)), d2));
  return [g, fin];
}

/** Repère jaune de câble (« W16 ») : toile 2D, face vers +Z, largeur w. */
const etiquettes = new Map();
function marqueCable(api, texte, w) {
  const h = w * 0.42;
  if (typeof document === 'undefined') return api.S.box(w, h, 0.0006, 'safety');
  let m = etiquettes.get(texte);
  if (!m) {
    const cv = document.createElement('canvas');
    cv.width = 256; cv.height = 108;
    const c = cv.getContext('2d');
    c.fillStyle = '#f2d21a'; c.fillRect(0, 0, 256, 108);
    c.fillStyle = '#111'; c.font = "900 78px 'Arial Black', Arial, sans-serif";
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(texte, 128, 58);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    m.name = `etiquette-${texte}`;
    etiquettes.set(texte, m);
  }
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  p.userData.decal = true;
  return p;
}

// ------------------------------------------------------------------------------- ventilateur électrique
/**
 * Ventilateur 24 V du refroidisseur, repère local : centre de l'hélice, axe selon z, buse carrée posée sur la
 * face z = 0, le tout vers −z (côté intérieur de la machine). Buse carrée 0,45 m à coins arrondis et bord
 * tombé, virole Ø 0,41 m, hélice à cinq pales, moteur au centre, grille à anneaux et rayons courbes (ph24).
 */
function ventilo(api, C = BUSE, rv = VIROLE) {
  const { S } = api;
  const { at, group, cyl, ring, box, torus, merged } = S;
  const g = group();
  const n = POUSSIERE;
  const k = rv / 0.206;
  // Buse carrée : platine découpée, bord tombé, quatre vis.
  g.add(at(slab(api, rrect(-C / 2, -C / 2, C / 2, C / 2, 0.035), [[0, 0, rv]], 0.005, n), [0, 0, -0.0025]));
  for (const s of [-1, 1]) {
    g.add(at(box(C - 0.07, 0.004, 0.025, n), [0, s * (C / 2 - 0.002), -0.0125]));
    g.add(at(box(0.004, C - 0.07, 0.025, n), [s * (C / 2 - 0.002), 0, -0.0125]));
  }
  const vis = [];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) vis.push([sx * (C / 2 - 0.025), sy * (C / 2 - 0.025), -0.005]);
  g.add(S.boltSet(vis, 0.008, 0.02, 'zinc', { axis: '-z', washer: true }));
  // Virole (venturi) et lèvre roulée.
  g.add(at(ring(rv + 0.006, rv, 0.07, n, { axis: 'z', seg: 48 }), [0, 0, -0.04]));
  g.add(at(torus(rv + 0.006, 0.004, n, { axis: 'z' }), [0, 0, -0.075]));
  // Hélice : moyeu et cinq pales vrillées.
  // Pales : transformation calculée et appliquée à la géométrie (une seule matrice par pale).
  const geos = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const m = new THREE.Matrix4().makeRotationZ(a)
      .multiply(new THREE.Matrix4().makeTranslation(0.12 * k, 0, -0.03))
      .multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.55, 0, 0.12)));
    geos.push(new THREE.BoxGeometry(0.15 * k, 0.085 * k, 0.003).applyMatrix4(m));
  }
  const pg = new THREE.BufferGeometry();
  {
    const pos = [], nor = [];
    for (const q of geos) {
      const ng = q.toNonIndexed();
      pos.push(...ng.attributes.position.array);
      nor.push(...ng.attributes.normal.array);
    }
    pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    pg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  }
  g.add(new THREE.Mesh(pg, PALES));
  g.add(at(cyl(0.045, 0.03, 'black', { axis: 'z', seg: 24 }), [0, 0, -0.025]));
  // Moteur électrique au centre (carcasse, flasque, plaque).
  g.add(at(cyl(0.062, 0.05, n, { axis: 'z', seg: 28 }), [0, 0, -0.06]));
  g.add(at(cyl(0.066, 0.008, n, { axis: 'z', seg: 28 }), [0, 0, -0.087]));
  g.add(at(S.nut(0.03, 0.01, n, { axis: 'z' }), [0, 0, -0.094]));
  g.add(at(box(0.04, 0.025, 0.002, 'lightGrey'), [0.035, 0.02, -0.0915]));
  // Grille : anneaux concentriques, rayons courbes, quatre pattes vers la virole.
  const fils = [];
  for (const r of [0.08, 0.105, 0.13, 0.155, 0.18, 0.203, 0.226, 0.247].filter((r) => r < rv)) fils.push(at(torus(r, 0.0018, n, { axis: 'z' }), [0, 0, -0.085]));
  for (let k = 0; k < 16; k++) {
    const a0 = (k / 16) * Math.PI * 2;
    const pts = [0.066, 0.066 + (rv - 0.064) * 0.25, 0.066 + (rv - 0.064) * 0.5, 0.066 + (rv - 0.064) * 0.75, rv + 0.002].map((r, i) => {
      const a = a0 + i * 0.09;
      return [Math.cos(a) * r, Math.sin(a) * r, -0.085 + (i === 4 ? 0.006 : 0)];
    });
    fils.push(S.tube(pts, 0.0018, n, { seg: 8, radial: 4 }));
  }
  g.add(merged(fils, n));
  return g;
}

// ------------------------------------------------------------------------------------------ refroidisseur
export function refroidisseur(api) {
  const { S } = api;
  const { at, group, box, cyl, merged } = S;
  const g = group();
  const { xa, xb, ya, yb, zo, zi } = REFR;
  const W = xb - xa, H = yb - ya, xm = (xa + xb) / 2, ym = (ya + yb) / 2;
  const zm = (zo + zi) / 2, D = zo - zi;

  // Caisson en tôle gris foncé : dessus, dessous, joues, face intérieure percée pour les ventilateurs.
  g.add(box(W, 0.004, D, M.gris, { pos: [xm, yb - 0.002, zm] }));
  g.add(box(W, 0.004, D, M.gris, { pos: [xm, ya + 0.002, zm] }));
  for (const x of [xa + 0.002, xb - 0.002]) g.add(box(0.004, H, D, M.gris, { pos: [x, ym, zm] }));
  for (const y of [yb - 0.012, ya + 0.012]) g.add(box(W - 0.01, 0.02, 0.004, M.gris, { pos: [xm, y, zi + 0.002] }));
  g.add(at(slab(api, rect(W / 2, H / 2, W, H), XFAN.map((x) => [x - xa, YFAN - ya, VIROLE + 0.002]), 0.004, M.gris), [xa, ya, zi + 0.002]));
  // Façade boulonnée : tôle à fenêtre, six vis à rondelle, quatre vis de la grille aux coins de la fenêtre.
  const f = [0.155, 0.073, W - 0.143, H - 0.087];
  g.add(at(slab(api, rrect(0, 0, W, H, 0.006), [rrect(f[0], f[1], f[2], f[3], 0.008)], 0.006, M.gris), [xa, ya, zo - 0.003]));
  const vis = [];
  for (const dx of [0.045, W - 0.04]) for (const dy of [0.075, 0.33, H - 0.055]) vis.push([xa + dx, ya + dy, zo]);
  g.add(S.boltSet(vis, 0.0095, 0.025, 'zinc', { axis: 'z', washer: true }));
  const vg = [[f[0] - 0.013, f[3] - 0.02], [f[2] + 0.013, f[3] - 0.02], [f[0] - 0.006, f[1] + 0.02], [f[2] + 0.006, f[1] + 0.02]];
  g.add(S.boltSet(vg.map(([x, y]) => [xa + x, ya + y, zo]), 0.006, 0.015, 'zinc', { axis: 'z', head: 'button', washer: false }));
  // Faisceau cuivré : bloc, ailettes fines verticales, tubes plats horizontaux.
  const fx0 = xa + f[0] - 0.01, fx1 = xa + f[2] + 0.01, fy0 = ya + f[1] - 0.01, fy1 = ya + f[3] + 0.01;
  const fw = fx1 - fx0, fh = fy1 - fy0, fxm = (fx0 + fx1) / 2, fym = (fy0 + fy1) / 2;
  g.add(box(fw, fh, 0.06, M.cuivre, { pos: [fxm, fym, 0.8] }));
  const ail = [];
  for (let x = fx0 + 0.002; x < fx1; x += 0.0042) ail.push(at(box(0.0007, fh, 0.008), [x, fym, 0.834]));
  g.add(merged(ail, M.cuivre));
  const tubes = [];
  for (let y = fy0 + 0.008; y < fy1; y += 0.0115) tubes.push(at(box(fw, 0.0022, 0.004), [fxm, y, 0.836]));
  g.add(merged(tubes, 'darkSteel'));
  // Grille de protection en fil : fils horizontaux devant, fils verticaux derrière, maille de 43 mm.
  const fils = [];
  const gx0 = xa + f[0] - 0.008, gx1 = xa + f[2] + 0.008, gy0 = ya + f[1] - 0.008, gy1 = ya + f[3] + 0.008;
  for (let j = 1; j < 10; j++) fils.push(at(cyl(0.0024, gx1 - gx0, 'blackCast', { axis: 'x', seg: 6 }), [(gx0 + gx1) / 2, ya + f[1] + ((f[3] - f[1]) * j) / 10, 0.875]));
  for (let i = 1; i < 20; i++) fils.push(at(cyl(0.002, gy1 - gy0, 'blackCast', { axis: 'y', seg: 6 }), [xa + f[0] + ((f[2] - f[0]) * i) / 20, (gy0 + gy1) / 2, 0.8705]));
  g.add(merged(fils, 'blackCast'));
  // Collecteurs latéraux (boîtes à eau) aux deux bouts du faisceau, bouchons de vidange.
  for (const x of [xa + 0.028, xb - 0.028]) {
    g.add(box(0.045, H - 0.03, D - 0.012, 'blackCast', { r: 0.006, pos: [x, ym, zm] }));
    g.add(at(S.nut(0.024, 0.012, 'zinc', { axis: '-y' }), [x, ya - 0.004, zm]));
  }
  // Deux ventilateurs côté intérieur.
  for (const x of XFAN) g.add(at(ventilo(api), [x, YFAN, zi]));
  // Câbles des moteurs : le long d'un rayon de grille, sur la buse, fiche, puis le long de la potence.
  for (const x of XFAN) {
    const zc = zi - 0.086;
    g.add(S.tube([[x + 0.06, YFAN, zc], [x + 0.14, YFAN - 0.01, zc], [x + BUSE / 2 - 0.02, YFAN - 0.03, zc + 0.004], [x + BUSE / 2 - 0.01, YFAN - 0.15, zi - 0.02], [x + BUSE / 2 - 0.013, ya + 0.06, zi - 0.012]], 0.0035, 'black', { seg: 20, radial: 6 }));
    g.add(box(0.018, 0.045, 0.018, 'darkSteel', { r: 0.003, pos: [x + BUSE / 2 - 0.013, ya + 0.035, zi - 0.012] }));
  }
  g.add(gaine(api, [[XFAN[0] + BUSE / 2 - 0.013, ya + 0.012, zi - 0.012], [XFAN[0] + BUSE / 2 + 0.04, ya - 0.035, zi - 0.03], [1.24, ya - 0.035, zi - 0.03], [XFAN[1] + BUSE / 2 - 0.013, ya - 0.035, zi - 0.03], [xb + 0.02, ya - 0.04, zi - 0.03], [xb + 0.05, ya - 0.1, zi - 0.03]], 0.008));
  g.add(at(box(0.018, 0.03, 0.018, 'darkSteel', { r: 0.003 }), [XFAN[1] + BUSE / 2 - 0.013, ya + 0.01, zi - 0.012]));

  // Orifices du collecteur avant vers les têtes de filtre : raccord, coude à 90°, boyau qui descend en courbe.
  const sorties = [[PORTS.refroidisseurSortieHaut, 1], [PORTS.refroidisseurSortieBas, 0]];
  for (const [p, k] of sorties) {
    const [r1, b1] = raccord(api, p, [0, 0, -1], 0.016, 0.035);
    const [c1, b2] = coude(api, b1, [0, 0, -1], [1, 0, 0], 0.035, 0.016);
    const [r2, b3] = raccord(api, b2, [1, 0, 0], 0.016, 0.03);
    g.add(r1, c1, r2);
    const xt = TETES[k], z = ZTETE;
    const pts = k === 1
      ? [b3, [2.14, 2.33, 0.69], [2.33, 2.26, 0.75], [2.43, 2.1, 0.78], [2.38, 1.9, z], [xt, YENT + 0.06, z], [xt, YENT, z]]
      : [b3, [2.04, 2.23, 0.7], [2.17, 2.15, 0.75], [2.23, 1.98, 0.78], [xt + 0.01, YENT + 0.08, z], [xt, YENT, z]];
    g.add(S.hose(pts, 0.017));
  }
  // Orifice bas (entrée) : raccord, coude vers l'intérieur, boyau arrêté au-dessus du réservoir.
  {
    const [r1, b1] = raccord(api, PORTS.refroidisseurEntree, [1, 0, 0], 0.014, 0.04);
    const [c1, b2] = coude(api, b1, [1, 0, 0], [0, 0, -1], 0.03, 0.014);
    g.add(r1, c1);
    g.add(S.hose([b2, [b2[0], REFR.ya - 0.02, 0.68], [1.97, 1.6, 0.62], [1.96, 1.5, 0.6], PORTS.refroidisseurEntreeBoyau], 0.014));
  }

  // Potence en tube carré 50 mm gris foncé : deux longerons sous le caisson, traverses en bout et sur les
  // montants, quatre montants, goussets, platines boulonnées au plancher, équerres de fixation du caisson.
  const t = 0.05, yl = ya - t / 2;
  const P = M.gris;
  const zl = [0.735, 0.865];
  for (const z of zl) g.add(box(W, t, t, P, { r: 0.004, pos: [xm, yl, z] }));
  for (const x of [xa + 0.03, xb - 0.03]) g.add(box(t, t, 0.36, P, { r: 0.004, pos: [x, yl, 0.785] }));
  const xp = XP;
  for (const x of xp) {
    g.add(box(t, t, zl[1] - zl[0] - t, P, { r: 0.004, pos: [x, yl - t, 0.8] }));
    for (const z of zl) {
      const h = yl - t / 2 - YD - 0.012;
      g.add(box(t, h, t, P, { r: 0.004, pos: [x, YD + 0.012 + h / 2, z] }));
      // Goussets triangulaires de part et d'autre du montant, sous le longeron.
      for (const s of [-1, 1]) {
        const tri = [[0, 0], [s * 0.09, 0], [0, -0.09]];
        g.add(at(slab(api, tri, [], 0.008, P), [x + s * t / 2, yl - t / 2, z]));
      }
      // Platine et quatre boulons.
      g.add(box(0.12, 0.012, 0.11, P, { pos: [x, YD + 0.006, z] }));
      const pb = [];
      for (const dx of [-0.042, 0.042]) for (const dz of [-0.038, 0.038]) pb.push([x + dx, YD + 0.012, z + dz]);
      g.add(S.boltSet(pb, 0.0127, 0.03, 'zinc', { axis: 'y', washer: true }));
      g.add(S.weld([[x - t / 2, YD + 0.014, z - t / 2], [x + t / 2, YD + 0.014, z - t / 2], [x + t / 2, YD + 0.014, z + t / 2], [x - t / 2, YD + 0.014, z + t / 2]], 0.006, P, { closed: true }));
    }
  }
  for (const x of [xa + 0.12, xb - 0.12]) for (const z of zl) {
    g.add(at(slab(api, [[0, 0], [0.05, 0], [0.05, 0.004], [0.004, 0.004], [0.004, 0.05], [0, 0.05]], [], 0.04, P), [x - 0.02, ya, z + (z < 0.8 ? -t / 2 - 0.004 : t / 2)], [0, Math.PI / 2, 0]));
    g.add(S.bolt(0.01, 0.025, 'zinc', { axis: z < 0.8 ? '-z' : 'z', washer: true, pos: [x, ya + 0.025, z + (z < 0.8 ? -t / 2 - 0.004 : t / 2 + 0.004)] }));
  }
  return g;
}

// ------------------------------------------------------------------------------------------- réservoir
/** Tête de filtre de retour en fonte d'aluminium : origine au centre du dessous de l'embase, couvercle vers +z. */
function teteFiltre(api) {
  const { S } = api;
  const { at, group, box, cyl, lathe } = S;
  const a = M.alu;
  const g = group();
  g.add(box(0.16, 0.012, 0.15, a, { r: 0.003, pos: [0, 0.006, 0] }));
  g.add(box(0.15, 0.085, 0.13, a, { r: 0.012, pos: [0, 0.0545, 0] }));
  g.add(box(0.156, 0.014, 0.136, a, { r: 0.004, pos: [0, 0.098, 0] }));
  // Couvercle rond boulonné sur la face extérieure.
  g.add(at(lathe([[0, 0], [0.05, 0], [0.05, 0.008], [0.044, 0.011], [0.044, 0.021], [0.037, 0.023], [0.034, 0.018], [0, 0.018]], a, { axis: 'z', seg: 36 }), [0, 0.054, 0.065]));
  g.add(S.boltCircle(4, 0.056, 0.007, 0.015, 'zinc', { axis: 'z', pos: [0, 0.054, 0.073], phase: Math.PI / 4, washer: false }));
  // Vis des coins (dessus et embase).
  const v = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) v.push([sx * 0.066, 0.105, sz * 0.056]);
  g.add(S.boltSet(v, 0.008, 0.02, 'zinc', { axis: 'y', washer: true }));
  const e = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) e.push([sx * 0.072, 0.012, sz * 0.066]);
  g.add(S.boltSet(e, 0.008, 0.02, 'zinc', { axis: 'y', washer: true }));
  // Orifices latéraux bouchés (bossage et bouchon six-pans).
  for (const s of [-1, 1]) {
    g.add(at(cyl(0.022, 0.01, a, { axis: 'x', seg: 20 }), [s * 0.08, 0.055, 0]));
    g.add(at(S.nut(0.026, 0.01, 'zinc', { axis: 'x' }), [s * 0.09, 0.055, 0]));
  }
  // Orifice d'entrée sur le dessus : bossage et adaptateur ; indicateur de colmatage à l'arrière.
  g.add(at(cyl(0.03, 0.02, a, { axis: 'y', seg: 24 }), [0, 0.115, 0]));
  g.add(at(S.nut(0.04, 0.012, 'zinc'), [0, 0.131, 0]));
  g.add(at(cyl(0.015, 0.008, 'zinc', { seg: 14 }), [0, 0.141, 0]));
  g.add(at(cyl(0.011, 0.025, 'zinc', { seg: 14 }), [0.045, 0.117, -0.045]));
  g.add(at(cyl(0.013, 0.012, 'black', { seg: 14 }), [0.045, 0.135, -0.045]));
  return g;
}

/** Filtre noir à cartouche (ligne de pression) : origine au centre de la tête. */
function filtreLateral(api) {
  const { S } = api;
  const { at, group, box, cyl, lathe } = S;
  const n = 'blackCast';
  const g = group();
  g.add(box(0.1, 0.08, 0.11, n, { r: 0.008 }));
  g.add(at(box(0.012, 0.07, 0.15, n, { r: 0.004 }), [0.059, 0, 0]));
  for (const dz of [-0.06, 0.06]) g.add(S.bolt(0.01, 0.02, 'zinc', { axis: '-x', washer: true, pos: [0.053, 0, dz] }));
  g.add(at(box(0.04, 0.012, 0.001, 'chrome'), [-0.02, 0.022, 0.0555]));
  // Cuve : bague de serrage, cuve, six-pans de vidange.
  g.add(at(lathe([[0, 0], [0.046, 0], [0.046, 0.014], [0.049, 0.016], [0.049, 0.03], [0, 0.03]], n, { axis: 'y', seg: 32 }), [0, -0.07, 0]));
  g.add(at(lathe([[0, 0], [0.036, 0], [0.044, 0.008], [0.044, 0.155], [0, 0.155]], n, { axis: 'y', seg: 32 }), [0, -0.225, 0]));
  g.add(at(S.nut(0.027, 0.012, 'zinc'), [0, -0.231, 0]));
  // Prise de pression sur le dessus, capuchon.
  g.add(at(cyl(0.008, 0.02, 'zinc', { seg: 12 }), [0.02, 0.05, 0.03]));
  g.add(at(cyl(0.011, 0.012, 'zinc', { seg: 6 }), [0.02, 0.064, 0.03]));
  return g;
}

export function reservoir(api) {
  const { S } = api;
  const { at, group, box, cyl, lathe } = S;
  const g = group();
  const { xa, xb, za, zb, ya, yb } = RES;
  const xm = (xa + xb) / 2, zm = (za + zb) / 2;

  // Semelles grises boulonnées au plancher.
  for (const x of [xa + 0.05, xb - 0.05]) {
    g.add(box(0.06, ya - YTAB, zb - za + 0.06, M.gris, { r: 0.002, pos: [x, (YTAB + ya) / 2, zm] }));
    g.add(S.boltSet([[x, ya, za - 0.016], [x, ya, zb + 0.016]], 0.0127, 0.03, 'zinc', { axis: 'y' }));
  }
  // Caisson rouge en tôle pliée (arêtes avant arrondies, angles arrière soudés).
  const h = yb - ya;
  g.add(at(slab(api, rrect(xa, za, xb, zb, [0, 0.016, 0.016, 0]), [], h, 'red'), [0, (ya + yb) / 2, 0], [Math.PI / 2, 0, 0]));
  for (const z of [za, zb]) g.add(S.weld([[xa, ya + 0.004, z], [xa, yb - 0.004, z]], 0.006, 'red'));
  g.add(S.weld([[xa, ya + 0.003, za], [xb - 0.016, ya + 0.003, za], [xb, ya + 0.003, za + 0.016], [xb, ya + 0.003, zb - 0.016], [xb - 0.016, ya + 0.003, zb], [xa, ya + 0.003, zb], [xa, ya + 0.003, za]], 0.006, 'red'));
  // Couvercle boulonné : tôle, joint, vis sur le pourtour.
  g.add(at(slab(api, rrect(xa - 0.008, za - 0.008, xb + 0.008, zb + 0.008, [0.004, 0.02, 0.02, 0.004]), [], 0.008, 'red'), [0, yb + 0.004, 0], [Math.PI / 2, 0, 0]));
  g.add(box(xb - xa, 0.002, zb - za, 'rubber', { pos: [xm, yb - 0.001, zm] }));
  const vc = [];
  for (let i = 0; i < 5; i++) {
    const x = xa + 0.02 + ((xb - xa - 0.04) * i) / 4;
    vc.push([x, YCOUV, za + 0.016], [x, YCOUV, zb - 0.016]);
  }
  for (let i = 1; i < 4; i++) {
    const z = za + 0.016 + ((zb - za - 0.032) * i) / 4;
    vc.push([xa + 0.016, YCOUV, z], [xb - 0.016, YCOUV, z]);
  }
  g.add(S.boltSet(vc, 0.008, 0.02, 'zinc', { axis: 'y', washer: true }));
  // Deux têtes de filtre de retour.
  for (const x of TETES) g.add(at(teteFiltre(api), [x, YCOUV, ZTETE]));
  // Bouchon six-pans entre les têtes (face avant), reniflard / bouchon de remplissage à l'arrière.
  g.add(at(S.nut(0.032, 0.014, 'zinc'), [(TETES[0] + TETES[1]) / 2, YCOUV + 0.007, zb - 0.035]));
  g.add(at(cyl(0.024, 0.02, 'zinc', { seg: 20 }), [xa + 0.07, YCOUV + 0.01, za + 0.08]));
  const cap = [[0, 0], [0.04, 0], [0.042, 0.006]];
  for (let k = 0; k < 6; k++) cap.push([0.042, 0.01 + k * 0.007], [0.039, 0.013 + k * 0.007]);
  cap.push([0.042, 0.052], [0.03, 0.058], [0, 0.058]);
  g.add(at(lathe(cap, 'blackCast', { axis: 'y', seg: 28 }), [xa + 0.07, YCOUV + 0.02, za + 0.08]));
  // Piquage de retour sur le dessus (bossage soudé, adaptateur).
  g.add(at(cyl(0.022, 0.02, 'zinc', { seg: 18 }), [PORTS.retour[0], YCOUV + 0.01, PORTS.retour[2]]));
  g.add(at(S.nut(0.032, 0.015, 'zinc'), [PORTS.retour[0], YCOUV + 0.027, PORTS.retour[2]]));
  g.add(at(cyl(0.012, 0.016, 'zinc', { seg: 14 }), [PORTS.retour[0], YCOUV + 0.042, PORTS.retour[2]]));
  // Aspirations : manchons soudés sur la face arrière, en bas.
  for (const [p, r] of [[PORTS.aspiration1, 0.03], [PORTS.aspiration2, 0.024]]) {
    g.add(at(cyl(r, 0.035, 'zinc', { axis: 'x', seg: 20 }), [xa - 0.0175, p[1], p[2]]));
    g.add(at(S.weldRing(r + 0.002, 0.005, 'red', { axis: 'x' }), [xa - 0.002, p[1], p[2]]));
  }
  // Niveau visible sur la face avant : cadre, verre, huile, deux vis.
  const zn = 0.835, yn = ya + 0.2;
  g.add(box(0.01, 0.26, 0.036, 'blackCast', { r: 0.003, pos: [xb + 0.005, yn, zn] }));
  g.add(box(0.004, 0.2, 0.02, 'glass', { pos: [xb + 0.011, yn, zn] }));
  g.add(box(0.003, 0.12, 0.014, 'brass', { pos: [xb + 0.0095, yn - 0.035, zn] }));
  for (const dy of [-0.115, 0.115]) g.add(S.bolt(0.008, 0.02, 'zinc', { axis: 'x', washer: true, pos: [xb + 0.01, yn + dy, zn] }));
  // Écusson Machines Roger sur la face avant.
  g.add(at(decal(api, 'roger', 0.2), [xb + 0.001, ya + 0.22, 0.64], [0, Math.PI / 2, 0]));

  // Filtre noir à cartouche suspendu à la face arrière, boyaux d'entrée et de sortie.
  const F = FILTRE;
  g.add(at(filtreLateral(api), [F.x, F.y, F.z]));
  {
    const [r1, b1] = raccord(api, [F.x - 0.05, F.y, F.z], [-1, 0, 0], 0.016, 0.03);
    const [c1, b2] = coude(api, b1, [-1, 0, 0], [0, -1, 0], 0.04, 0.016);
    g.add(r1, c1);
    g.add(S.hose([b2, [b2[0], b2[1] - 0.12, F.z], [1.875, 1.28, 0.77], PORTS.filtreLateralEntree], 0.017));
    const [r2, b3] = raccord(api, [F.x, F.y, F.z - 0.055], [0, 0, -1], 0.013, 0.03);
    const [c2, b4] = coude(api, b3, [0, 0, -1], [0, -1, 0], 0.03, 0.013);
    g.add(r2, c2);
    g.add(S.hose([b4, [b4[0], b4[1] - 0.1, b4[2]], [1.985, 1.38, 0.68], PORTS.filtreLateralSortie], 0.014));
  }

  // Boîte du chargeur de la télécommande (Rittal EB 1552.500, 200 × 300 × 120) sur la face extérieure.
  const bx0 = 2.25, bx1 = 2.45, by0 = 1.26, by1 = 1.56, bz0 = zb + 0.004;
  const bxm = (bx0 + bx1) / 2, bym = (by0 + by1) / 2;
  g.add(box(0.2, 0.3, 0.108, 'lightGrey', { r: 0.005, pos: [bxm, bym, bz0 + 0.054] }));
  g.add(box(0.2, 0.3, 0.012, 'lightGrey', { r: 0.004, pos: [bxm, bym, bz0 + 0.114] }));
  g.add(box(0.19, 0.29, 0.001, 'rubber', { pos: [bxm, bym, bz0 + 0.1085] }));
  for (const dy of [-0.1, 0.1]) {
    g.add(at(cyl(0.005, 0.035, 'zinc', { seg: 12 }), [bx0 - 0.002, bym + dy, bz0 + 0.112]));
    g.add(box(0.012, 0.035, 0.002, 'zinc', { pos: [bx0 + 0.004, bym + dy, bz0 + 0.121] }));
  }
  g.add(box(0.022, 0.026, 0.006, 'zinc', { r: 0.002, pos: [bx1 - 0.022, bym + 0.02, bz0 + 0.123] }));
  g.add(at(cyl(0.006, 0.004, 'darkSteel', { axis: 'z', seg: 12 }), [bx1 - 0.022, bym + 0.02, bz0 + 0.1275]));
  g.add(box(0.004, 0.006, 0.001, 'black', { pos: [bx1 - 0.022, bym + 0.02, bz0 + 0.1295] }));
  // Pieds gris et platine boulonnée au plancher.
  for (const x of [bx0 + 0.045, bx1 - 0.045]) g.add(box(0.035, by0 - YTAB - 0.008, 0.07, M.gris, { pos: [x, (by0 + YTAB + 0.008) / 2, bz0 + 0.06] }));
  g.add(box(0.2, 0.008, 0.08, M.gris, { pos: [bxm, YTAB + 0.004, bz0 + 0.06] }));
  g.add(S.boltSet([[bx0 + 0.025, YTAB + 0.008, bz0 + 0.06], [bx1 - 0.025, YTAB + 0.008, bz0 + 0.06]], 0.01, 0.02, 'zinc', { axis: 'y' }));
  // Câble W16 : presse-étoupe sous la boîte, gaine annelée le long du plancher, repère jaune.
  const gl = [bxm, by0, bz0 + 0.06];
  g.add(at(S.nut(0.024, 0.008, 'darkSteel'), [gl[0], by0 - 0.004, gl[2]]));
  g.add(at(lathe([[0, 0], [0.01, 0], [0.009, 0.008], [0.007, 0.014], [0, 0.014]], 'black', { axis: '-y', seg: 16 }), [gl[0], by0 - 0.008, gl[2]]));
  const cab = [[gl[0], by0 - 0.022, gl[2]], [gl[0], YTAB + 0.05, gl[2] + 0.005], [gl[0] - 0.06, YTAB + 0.009, bz0 + 0.075], [2.15, YTAB + 0.009, bz0 + 0.08], [xa + 0.03, YTAB + 0.009, bz0 + 0.07]];
  g.add(gaine(api, cab, 0.008));
  g.add(at(cyl(0.0105, 0.03, 'safety', { axis: 'x', seg: 14 }), [2.2, YTAB + 0.009, bz0 + 0.08]));
  g.add(at(marqueCable(api, 'W16', 0.028), [2.2, YTAB + 0.0095, bz0 + 0.091]));
  return g;
}
