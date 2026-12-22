// Cubex 6200, unité MRI 2819 — unité réelle du registre, modélisée d'après les photos de la machine elle-même
// (visite de François du 2026-12-14 ; docs/unites/cubex6200-2819.md : ce qui vient des photos, écarts, limites).
//
// Base : le modèle cubex-mri-6200 (sans compresseur dans la foreuse, contrairement à la 5200). Ce qui change ici,
// d'après les photos :
//   - mât Orion (« le mât plus gros et robuste », François) : il n'y a pas de dessin du mât Orion ; le mât de la
//     5200 du modèle de base est allongé à la hauteur de mât de la fiche Orion du fabricant (4 402 mm avec tiges de
//     6 pi) et grossi de 15 % ; la tête de rotation et les tables gardent leurs proportions ;
//   - pas de toit au-dessus du moteur (photos 7, 9, 10, 11 et 12 : la paroi se voit au-dessus du moteur) ;
//   - moteur électrique bleu-gris sous la poussière, en travers comme au type (grille à gauche, pompes à droite),
//     boîte de jonction « J » beige sous le capot rouge de la banque de réglage, vérins stabilisateurs rouges ;
//   - tige de forage brune et rouillée dans le trou, sous la tête de rotation (photos 1 et 13) ;
//   - hors du modèle de base : réservoir d'huile du marteau (« ROCK DRILL OIL ») sur le réservoir, côté droit,
//     extincteur dans la cage arrière, rouleau de boyau blanc et de câble gris pendu au flanc gauche de la cage,
//     madrier sous le vérin stabilisateur arrière gauche.
// Le chantier (grillage, tiges posées au sol, caillebotis autour du trou, boyaux au sol) n'est pas modélisé.
import * as THREE from 'three';
import base from '../cubex-mri-6200/index.js';
import { KIT } from '../cubex-mri-5200/tank.js';
import { attache, boyau, collier, coudeLisse, gaineSpirale, presseEtoupe } from '../cubex-mri-6200/boyaux.js';
import { ASPIRATIONS, ATTACHES } from '../cubex-mri-6200/implantation.js';
import { TRAJETS } from './boyaux-trajets.js';
import { ARRIVEE, BANQUE, BLOC, BOITE_J, CLOISON, COFFRET, CONDUITE, RETOURS, traversee, EXTINCTEUR, extincteur } from './orifices.js';
import { etiquetteExtincteur } from '../da201/marquage.js';
import { withFinish } from '../../viewer/materials.js';

const { V3, xf, aim, box, cyl, ring, revolve, bag, shapeGeo, roundPoly, hex, bolt } = KIT;

// Mât Orion : hauteur de la fiche du fabricant (4,402 m) sur celle du mât de la 5200 dans le modèle (3,37 m).
// Hauteur du dessous de la table du bas du mât, posée sur deux madriers empilés (photo 1).
const HAUT_MADRIERS = 0.25;

export const ORION = { long: 4.402 / 3.37, gros: 1.15, recul: 0.04 };

/** Peintures propres à l'unité (clones : les matières communes ne changent pas). */
const MATS = {};
function m(nom, couleur, { fin = null, ...p } = {}) {
  if (!MATS[nom]) {
    MATS[nom] = new THREE.MeshStandardMaterial({ color: couleur, metalness: 0.2, roughness: 0.7, ...p });
    MATS[nom].name = nom;
    if (fin) withFinish(MATS[nom], ...[].concat(fin));
  }
  return MATS[nom];
}
const grisBleu = () => m('moteur-bleu-2819', 0x9caabf, { metalness: 0.15, roughness: 0.62 }); // bleu du moteur, qui perce sous la poussière (photo 10)
const bobine = () => m('bobine-2819', 0x55565a, { metalness: 0.15, roughness: 0.8 });
const beige = () => m('boite-j-2819', 0xc8c3ae, { metalness: 0.1, roughness: 0.6 });
const rouge = () => m('rouge-2819', 0xa81d1c, { metalness: 0.05, roughness: 0.55 });
// Mât (photos 1, 7, 8 et 13) : bâti rouge sombre, bruni ; tables et avance d'extension en acier brun de rouille terne.
const rouille2 = () => m('mat-2819', 0x702a25, { metalness: 0.15, roughness: 0.74 });
const brun = () => m('tables-2819', 0x65483a, { metalness: 0.3, roughness: 0.82, fin: 'cast' });
const patin = () => m('patins-2819', 0xb9b19c, { metalness: 0, roughness: 0.8 });
const rouille = () => m('tige-2819', 0x614b3d, { metalness: 0.35, roughness: 0.8 });
// Noms en « hose » et « plastic » : usure.js y reconnaît du caoutchouc (sinon il y met des éclats de rouille).
const blanc = () => m('hose-blanc-2819', 0xcfcbbd, { metalness: 0, roughness: 0.85, fin: ['rubber', { tint: 0.3, cs: 2.4 }] });
const cableGris = () => m('plastic-gris-2819', 0x7d8389, { metalness: 0, roughness: 0.8 });

/** Peinture de l'unité : le rouge vif du modèle de base devient le rouge terni et poussiéreux des photos ; jaunes
 *  des chenilles salis. */
const TERNI = { red: () => m('rouge-terni-2819', 0xa31c1d, { metalness: 0.05, roughness: 0.66 }),
  redDark: () => m('rouge-sombre-2819', 0x74181a, { metalness: 0.2, roughness: 0.85 }),
  yellow: () => m('jaune-sale-2819', 0x8f8240, { metalness: 0.1, roughness: 0.9 }),
  lightGrey: () => m('gris-sale-2819', 0x9a9c98, { metalness: 0.2, roughness: 0.8 }) };
function salir(obj) {
  obj.traverse((o) => {
    if (!o.isMesh) return;
    const f = TERNI[o.material?.name];
    if (f) o.material = f();
  });
}

const repeindre = (obj, cible, garder = () => false) => obj.traverse((o) => {
  if (o.isMesh && !garder(o.material)) o.material = cible;
});
const boite = (o) => new THREE.Box3().setFromObject(o);

function P01(api) {
  const pris = {};
  const unite = {
    ...api,
    part(ref, obj, ...reste) {
      // Pas de toit ; tige refaite plus bas ; plateforme arrière refaite (cage à grandes fentes, photo 2) ;
      // banque de valves de forage refaite en grand (photos 4 à 6) ; boyaux du mât retracés pour ce mât (12) ; boîte de jonction du flanc droit non vue.
      if (['3', '13', '7', 'F09.9', 'F09.14', 'F09.16', '16', '12'].includes(ref)) return obj;
      if (ref === 'F09.10') boiteJ(obj); // boîte « J » contre la banque de réglage, flanc gauche (photos 9 à 11)
      // Électrovalves : le support F09.14 qui les portait n'est pas monté ici ; posées sur la tête de la banque de forage,
      // deux prises et leurs câbles qui descendent le long de la colonne (photos 4 et 5).
      if (ref === 'F09.18') obj.position.y += CAPOT; // bobines posées sur le capot rouge de la banque de réglage
      if (ref === 'F09.19') capotReglage(obj);
      if (ref === 'F09.13') repeindre(obj, bobine(), (mt) => mt.name !== 'zinc'); // bobines grises de poussière, pas de zingué jaune
      if (['F09.11', 'F09.12', 'F09.13'].includes(ref)) obj.position.y += BANQUE.y0 + BANQUE.h * BANQUE.n + 0.074 - 1.333;
      if (ref === 'F14') {
        // Mât Orion : local X = long du mât (vertical), Y et Z = section. Tête, joint et tables gardent leur forme.
        obj.scale.set(ORION.long, ORION.gros, ORION.gros);
        obj.position.x += ORION.recul;
        // Pied du mât remis au sol (l'allongement se fait autour de l'origine du mât, 0,42 m au-dessus du sol).
        obj.updateMatrixWorld(true);
        // Pied du mât posé sur des madriers (photo 1) : tables du bas à HAUT_MADRIERS du sol.
        obj.position.y += HAUT_MADRIERS - boite(obj).min.y;
        for (const c of obj.children) {
          if (['1', '2', 'F16'].includes(c.userData.partRef)) c.scale.x *= ORION.gros / ORION.long;
          // Bâti du mât, avance d'extension, vérins d'avance et tables : rouge terni et rouillé (photos 1 et 13) ;
          // tête de rotation rouge. Pièces usinées (chrome, acier) gardées.
const ref14 = c.userData.partRef, usine = (mt) => /chrome|steel|zinc|rubber|hose|glass|lamp|safety/i.test(mt.name || '');
          // Vérin d'avance et vérin de bascule rouge vif, bâti rouge sombre à bandes de glissement beiges, tables brunes (photo 1).
          if (ref14 === '4') c.traverse((o) => { if (o.isMesh && /^(white|lightGrey)$/.test(o.material.name)) o.material = patin(); });
          if (['3', '6'].includes(ref14)) repeindre(c, rouge(), usine);
          else if (ref14 === '4') repeindre(c, rouille2(), (mt) => usine(mt) || mt === patin());
          else if (['5', 'F16'].includes(ref14)) repeindre(c, brun(), usine);
        }
      }
      if (ref === 'F10') {
        repeindre(obj, grisBleu(), (mt) => !/blue|moteurGris/i.test(mt.name || ''));
      }
      if (ref === 'F09.10') repeindre(obj, beige(), (mt) => !/grey|gris/i.test(mt.name || ''));
      if (ref === '10') repeindre(obj, rouge(), (mt) => !/orange/i.test(mt.name || ''));
      salir(obj);
      const o = api.part(ref, obj, ...reste);
      (pris[ref] ||= []).push(obj);
      return o;
    },
  };
  const vue = base.P01(unite);
  const poser = (ref, obj, ...reste) => { salir(obj); return api.part(ref, obj, ...reste); };

  // ---- Tige de forage : de la broche de la tête de rotation jusqu'au fond du trou (photos 1 et 13) ----
  const mat = pris.F14[0];
  mat.updateMatrixWorld(true);
  const tete = mat.children.find((c) => c.userData.partRef === '1');
  const bt = boite(tete);
  const xt = (bt.min.x + bt.max.x) / 2 + 0.06, yH = bt.min.y;
  const T = bag();
  T.add(rouille(), xf(cyl(0.057, yH + 0.4, { seg: 28 }), [xt, (yH - 0.4) / 2 + 0.02, 0]));
  for (const y of [0.1, yH - 0.08]) T.add('darkSteel', xf(cyl(0.062, 0.12, { seg: 28 }), [xt, y, 0]));
  poser('13', T.group(), [0.6, 0, 0]);

  const bm = boite(mat);

  // ---- Arrière (plateforme : x −0,82 à 0,10 ; dessus du caillebotis 0,36 ; grilles à z = ±0,72) ----
  // 21 : réservoir d'huile du marteau sur le haut du réservoir, côté droit (photo 3 : bidon rouge, bouchon noir).
  const H2 = bag();
  const ph = [0.35, 1.53, 0.45];
  H2.add(rouge(), xf(box(0.22, 0.42, 0.28, 0.02), [ph[0], ph[1] + 0.21, ph[2]]));
  H2.add('black', xf(cyl(0.055, 0.06, { seg: 20 }), [ph[0] - 0.02, ph[1] + 0.45, ph[2]]));
  H2.add('chrome', xf(cyl(0.045, 0.32, { seg: 20 }), [ph[0] + 0.08, ph[1] + 0.58, ph[2] + 0.08]));
  // Goulot, pli du dessus et étiquette « ROCK DRILL OIL » sur le flanc et sur l'arrière (photo 3).
  H2.add('black', xf(ring(0.062, 0.05, 0.012, 24), [ph[0] - 0.02, ph[1] + 0.426, ph[2]]));
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; H2.add('black', xf(box(0.008, 0.05, 0.008, 0.002), [ph[0] - 0.02 + Math.cos(a) * 0.055, ph[1] + 0.452, ph[2] + Math.sin(a) * 0.055])); }
  const bidon = H2.group();
  bidon.add(etiquetteHuile([ph[0] - 0.113, ph[1] + 0.33, ph[2] + 0.06], -Math.PI / 2), etiquetteHuile([ph[0] - 0.03, ph[1] + 0.33, ph[2] + 0.1435], 0));
  poser('21', bidon, [0, 0.5, 0.3]);

  // 22 : extincteur dans la cage arrière, côté droit (photo 2).
  const X = bag();
  const pe = EXTINCTEUR.pied;
  X.add('red', xf(revolve([[0, 0], [0.085, 0], [0.085, 0.46], [0.05, 0.52], [0, 0.53]], 24), pe));
  X.add('black', xf(cyl(0.02, 0.06), [pe[0], pe[1] + 0.56, pe[2]]));
  // Valve à poignée, boyau en boucle jusqu'à la buse accrochée au corps.
  X.add('black', xf(box(0.05, 0.05, 0.034, 0.006), [pe[0], pe[1] + 0.555, pe[2]]));
  X.add('black', xf(box(0.11, 0.012, 0.022, 0.004), [pe[0] + 0.02, pe[1] + 0.6, pe[2]], [0, 0, 0.18]));
  for (const t of tires('extincteur')) boyau(X, t, { cover: 'rubber', fit: 'black' });
  X.add('black', xf(revolve([[0, 0], [0.024, 0], [0.013, 0.1], [0.012, 0.13], [0, 0.13]], 18), extincteur(0.112, 0.13)));
  X.add('black', xf(box(0.05, 0.02, 0.03, 0.004), extincteur(0.096, 0.2), [0, EXTINCTEUR.tour, 0]));
  const ext = X.group();
  ext.add(etiquetteExtincteur(0.0862, 0.16, [pe[0], pe[1] + 0.3, pe[2]]));
  poser('22', ext, [-0.3, 0, 0.3]);

  // 23 : rouleau de boyau blanc et de câble gris pendus au crochet du flanc gauche de la cage (photos 2, 11, 12 ; repère : X vers l'avant, +Z à droite).
  const R = bag();
  const zr = -0.78, xr = -0.35, yr = 1.48;
    // Boucles pendues au crochet (haut des boucles au crochet), affaissées vers le bas, chacune un peu décalée.
  const boucle = (cx, haut, bas, larg, z, r, matiere) => {
    const yc = (haut + bas) / 2, ry = (haut - bas) / 2, pts = [];
    for (let k = 0; k < 40; k++) {
      const a = (k / 40) * Math.PI * 2; // a = 0 en haut
      const w = larg * (0.55 + 0.45 * (1 - Math.cos(a)) / 2); // plus large en bas
      pts.push(new THREE.Vector3(cx + Math.sin(a) * w, yc + Math.cos(a) * ry, z + Math.sin(a * 2) * 0.01));
    }
    R.add(matiere, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 80, r, 10, true));
  };
  // Photo 2 : une douzaine de tours de gros boyau, inégaux, serrés au crochet et étalés en bas ; le câble gris par-dessus.
  const h = (i) => { const x = Math.sin(i * 127.1 + 31.7) * 43758.5453; return x - Math.floor(x); };
  for (let i = 0; i < 11; i++) boucle(xr + (h(i) - 0.5) * 0.1, yr - 0.015 - 0.02 * (i % 3), 0.3 + 0.24 * h(i + 20), 0.16 + 0.12 * h(i + 40), zr - 0.03 - (i % 6) * 0.036 - 0.01 * h(i + 60), 0.024, blanc());
  for (let i = 0; i < 9; i++) boucle(xr + 0.03 + (h(i + 80) - 0.5) * 0.06, yr - 0.005, 0.72 + 0.17 * h(i + 90), 0.1 + 0.08 * h(i + 100), zr - 0.255 - (i % 4) * 0.018, 0.0105, cableGris());
  poser('23', R.group(), [0, 0, -0.5]);

  // 24 : madrier sous le patin du vérin stabilisateur arrière gauche (photos 11 et 12).
  const W = bag();
  W.add('woodGrey', xf(box(1.2, 0.04, 0.2, 0.004), [0.39, -0.02, -0.64]));
  poser('24', W.group(), [0, -0.2, -0.3]);

  // 25 : coffret gris du flanc gauche du réservoir (photo 10) et câble d'alimentation noir qui en descend jusqu'au sol
  // (photo 11), sa prise posée par terre.
  const K = bag(), cf = COFFRET;
  K.add('grey', xf(box(cf.w, cf.h, cf.e, 0.012), [cf.x, cf.y, cf.z - cf.e / 2]));
  K.add('grey', xf(box(cf.w + 0.012, cf.h + 0.012, 0.012, 0.01), [cf.x, cf.y, cf.z - cf.e - 0.004]));
  for (const dx of [-0.08, 0.08]) for (const dy of [-0.06, 0.06]) K.add('steel', aim(hex(0.012, 0.006), [cf.x + dx, cf.y + dy, cf.z - cf.e - 0.013], [0, 0, -1]));
  for (const t of tires('câble sol')) {
    boyau(K, t, { cover: 'rubber' });
    const q = V3(t.b.p), d = V3(t.b.d); // fiche industrielle fermée par son capuchon, couchée sur le sol
    K.add('black', aim(revolve([[0, -0.03], [0.015, -0.03], [0.018, 0], [0.026, 0.03], [0.026, 0.11], [0, 0.11]], 20), q.clone().addScaledVector(d, 0.02), d.clone().negate()));
    K.add('darkSteel', aim(ring(0.0285, 0.025, 0.02, 24), q.clone().addScaledVector(d, -0.05), d));
  }
  poser('25', K.group(), [0, 0, -0.3]);

  poser('7', plateformeArriere(), [-1.3, 0, 0]);
  poser('F09.16', banqueForage(), [0, 0.9, 0.5]);
  poser('26', filtreEtRetours(), [0.3, 0.4, 0.4]);
  poser('27', ratelier(), [-0.3, 0.6, 0]);
  poser('28', boyauxTete(), [0.5, 0.5, -0.5]);
  poser('12', boyauxMat(), [0.9, 0.6, 0]);
  poser('29', conduiteGauche(), [0, 0, -0.5]);
  poser('32', faisceaux(), [0.3, 0.3, 0]);

  // 30 : madriers sous le pied du mât (photo 1 : trois blocs de bois sous la table du bas, de part et d'autre du trou).
  const Md = bag();
  const xm = (bm.min.x + bm.max.x) / 2;
  // Deux madriers en long de part et d'autre du trou, deux en travers par-dessus, larges sous la table (photo 1).
  for (const dz of [-0.3, 0.3]) Md.add('woodGrey', xf(box(0.9, 0.15, 0.22, 0.006), [xm - 0.05, 0.075, dz]));
  for (const dx of [-0.32, 0.3]) Md.add('woodGrey', xf(box(0.22, 0.1, 1.3, 0.006), [xm + dx, 0.2, 0]));
  poser('30', Md.group(), [0.6, -0.3, 0]);

  // 31 : plaques crème du fabricant, sur le flanc gauche du réservoir (photos 2 et 11) et sur le flanc droit du réservoir
  // d'huile du marteau, sous « ROCK DRILL OIL » (photo 3).
  const L2 = bag(), marques = [];
  const plaque = (pos, n, k) => { // k : largeur
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), V3(n));
    const c = [[-0.16, -0.055], [-0.108, -0.055], [-0.108, -0.09], [0.108, -0.09], [0.108, -0.055], [0.16, -0.055], [0.16, 0.055], [0.108, 0.055], [0.108, 0.09], [-0.108, 0.09], [-0.108, 0.055], [-0.16, 0.055]].map((v) => v.map((x) => (x * k) / 0.32));
    const g = shapeGeo(c, 0.003); g.applyQuaternion(q); g.translate(...pos); L2.add('cream', g);
    marques.push(marquage('plaque', k * 0.94, k * 0.517, V3(n).multiplyScalar(0.0035).add(V3(pos)).toArray(), Math.atan2(n[0], n[2])));
  };
  plaque([0.147, 1.282, -0.4955], [0, 0, -1], 0.22);
  plaque([ph[0] + 0.005, ph[1] + 0.165, ph[2] + 0.1402], [0, 0, 1], 0.19);
  const plaques = L2.group(); plaques.add(...marques);
  poser('31', plaques, [0, 0.3, -0.3]);

  return { ...vue, view: { dir: vue.view.dir, cadre: { min: [-0.9, 0, -1.2], max: [4.6, bm.max.y + 0.2, 1.2] } } };
}


/** Étiquette blanche « ROCK DRILL OIL » du réservoir d'huile du marteau (photo 3), face vers +Z tournée de ry. */
function etiquetteHuile(pos, ry) {
  if (!MATS.huile) {
    let map = null;
    if (typeof document !== 'undefined') {
      const c = document.createElement('canvas'); c.width = c.height = 256;
      const g = c.getContext('2d');
      g.fillStyle = '#d9d7cc'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#1a1a1a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 46px Arial';
      g.fillText('ROCK DRILL', 128, 96, 236); g.fillText('OIL', 128, 156);
      map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    }
    MATS.huile = new THREE.MeshStandardMaterial({ map, color: map ? 0xffffff : 0xd9d7cc, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    MATS.huile.name = 'etiquette-huile-2819';
  }
  const o = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.1), MATS.huile);
  o.position.set(...pos); o.rotation.y = ry;
  return o;
}

/** Boîte de jonction « J » : contre la banque de réglage, un peu relevée pour la conduite grise qui passe dessous
 *  (photo 9) ; cales sous ses deux pattes. */
function boiteJ(obj) {
  const courts = obj.children.find((c) => c.name === 'câbles'); // câbles du type, trop courts pour la boîte relevée
  if (courts) obj.remove(courts);
  obj.position.y += BOITE_J.dy;
  obj.updateMatrix();
  const B = bag();
  for (const t of tires('boîte J')) boyau(B, t, { cover: 'rubber' });
  for (const x of [1.835, 2.065]) B.add('black', xf(box(0.06, BOITE_J.dy, 0.085, 0.003), [x, 0.78 + BOITE_J.dy / 2, -0.642]));
  const g = B.group();
  g.add(marquage('boite', 0.27, 0.324, [1.95, 1.1, -0.7695], Math.PI));
  g.applyMatrix4(obj.matrix.clone().invert());
  obj.add(g);
}

/** Capot rouge boulonné sur la banque de réglage, au-dessus de la boîte « J » ; il porte les deux bobines (photos 9 et 10). */
const CAPOT = 0.07; // hausse des bobines
function capotReglage(obj) {
  obj.updateMatrix();
  const B = bag(), y = 1.333 + CAPOT;
  B.add('red', xf(box(0.36, 0.2, 0.008, 0.003), [1.955, y - 0.1, -0.613]));
  B.add('red', xf(box(0.36, 0.008, 0.317, 0.003), [1.955, y - 0.004, -0.4585]));
  for (const x of [1.855, 2.055]) B.add('black', xf(box(0.03, CAPOT - 0.008, 0.03, 0.002), [x, 1.333 + (CAPOT - 0.008) / 2, -0.33]));
  for (const x of [1.89, 2.02]) B.add('steel', aim(hex(0.022, 0.012), [x, y - 0.055, -0.617], [0, 0, -1]));
  for (const x of [1.795, 2.115]) B.add('steel', aim(hex(0.019, 0.011), [x, y, -0.585], [0, 1, 0]));
  const g = B.group();
  g.applyMatrix4(obj.matrix.clone().invert());
  obj.add(g);
}

/** Marquage du fabricant (photos 2, 9 et 11), encre sans fond : 'plaque' (réservoir) ou 'boite' (boîte « J » : la lettre
 *  cerclée au-dessus, roue dentée et clé au-dessous). Plan w × h centré en pos, tourné de ry. */
function marquage(genre, w, h, pos, ry) {
  if (typeof document === 'undefined') return new THREE.Group();
  const cle = `marque-${genre}`;
  if (!MATS[cle]) {
    const W = 640, H = Math.round((W * h) / w), c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'), noir = '#1b1a19', clair = '#d8d3c2', yc = genre === 'boite' ? H * 0.53 : H / 2, L = genre === 'boite' ? W * 0.84 : W;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const [t, y, ht, k] of [['MACHINES', -0.215, 0.085, 0.076], ['INTERNATIONAL', 0.215, 0.085, 0.062]]) {
      g.fillStyle = noir; g.fillRect(W / 2 - 0.31 * L, yc + (y - ht / 2) * L, 0.62 * L, ht * L);
      g.fillStyle = clair; g.font = `700 ${k * L}px Arial, sans-serif`; g.fillText(t, W / 2, yc + (y + 0.004) * L, 0.56 * L);
    }
    g.fillStyle = noir; g.font = `900 ${0.29 * L}px "Arial Black", Arial, sans-serif`;
    const lR = g.measureText('R').width, lG = g.measureText('GER').width, d = 0.2 * L, tot = lR + d + lG, e = Math.min(1, (0.94 * L) / tot);
    g.save(); g.translate(W / 2, yc + 0.012 * L); g.scale(e, 1); g.textAlign = 'left';
    g.fillText('R', -tot / 2, 0); g.fillText('GER', -tot / 2 + lR + d, 0); g.restore();
    const xo = W / 2 + (-tot / 2 + lR + d / 2) * e;
    g.fillStyle = '#a8231c'; g.beginPath(); g.arc(xo, yc, 0.098 * L, 0, 7); g.fill();
    g.fillStyle = clair; for (const k of [-1, 0, 1]) { g.beginPath(); g.arc(xo + k * 0.047 * L, yc - k * 0.02 * L, 0.017 * L, 0, 7); g.fill(); }
    if (genre === 'boite') {
      g.strokeStyle = g.fillStyle = noir; g.lineWidth = 11;
      g.beginPath(); g.arc(W / 2, H * 0.17, 56, 0, 7); g.stroke(); g.font = '800 72px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('J', W / 2, H * 0.173);
      const x = W / 2 - 8, y = H * 0.85; // roue dentée et clé
      for (let k = 0; k < 8; k++) { g.save(); g.translate(x, y); g.rotate((k / 8) * Math.PI * 2); g.fillRect(-10, -62, 20, 26); g.restore(); }
      g.lineWidth = 20; g.beginPath(); g.arc(x, y, 38, 0, 7); g.stroke();
      g.lineCap = 'round'; g.lineWidth = 22; g.beginPath(); g.moveTo(x + 8, y + 8); g.lineTo(x + 70, y + 62); g.stroke();
    }
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    MATS[cle] = new THREE.MeshStandardMaterial({ map, transparent: true, opacity: 0.9, depthWrite: false, roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    MATS[cle].name = `${cle}-2819`;
  }
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), MATS[cle]);
  o.position.set(...pos); o.rotation.y = ry;
  return o;
}

const PLY = 0.36; // dessus du caillebotis arrière (modèle de base)

/** Tôle à fentes oblongues verticales (deux colonnes), plan XY, à z ; ouverture de poignée facultative. */
function toleFendue(B, x0, x1, y0, y1, z, { poignee = null, mat = 'red' } = {}) {
  const polys = [];
  const slot = (cx, cy, w, h) => {
    const r = w / 2, pts = [];
    for (let k = 0; k <= 6; k++) { const a = (k / 6) * Math.PI; pts.push([cx + Math.cos(a) * r, cy + h / 2 - r + Math.sin(a) * r]); }
    for (let k = 0; k <= 6; k++) { const a = Math.PI + (k / 6) * Math.PI; pts.push([cx + Math.cos(a) * r, cy - h / 2 + r + Math.sin(a) * r]); }
    polys.push(pts.reverse());
  };
  const xMax = poignee ? poignee[0] - 0.06 : x1 - 0.05;
  const nCol = Math.max(1, Math.floor((xMax - x0 - 0.05) / 0.13));
  for (let c = 0; c < nCol; c++) {
    const cx = x0 + 0.1 + c * 0.13;
    for (let cy = y0 + 0.08; cy < y1 - 0.06; cy += 0.075) slot(cx + (Math.round((cy - y0) / 0.075) % 2 ? 0.03 : -0.03), cy, 0.02, 0.05);
  }
  if (poignee) {
    const [px0, px1, py0, py1] = poignee;
    polys.push(roundPoly([[px0, py0], [px1, py0], [px1, py1], [px0, py1]], 0.03, 3).slice().reverse());
  }
  B.add(mat, xf(shapeGeo([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], 0.006, { polys }), [0, 0, z - 0.003]));
}

/** 7 — Plateforme arrière de l'unité (photo 2) : caillebotis, portillon gauche à grandes fentes et poignée
 *  découpée (bord grisé par l'usure), portillon droit à fentes, main courante arrière. Tubes 2 po rouges. */
function plateformeArriere() {
  const B = bag();
  const x0 = -0.75, x1 = 0.0, Z = 0.72, H = 1.12;
  const t = (a, b, m2 = 'red', s2 = 0.05) => { const A = V3(a), C = V3(b); B.add(m2, aim(box(s2, A.distanceTo(C) + s2, s2, 0.004), A.clone().add(C).multiplyScalar(0.5), C.clone().sub(A))); };
  for (const x of [x0 + 0.03, (x0 + x1) / 2, x1 - 0.03]) t([x, PLY - 0.04, -Z], [x, PLY - 0.04, Z]);
  for (const z of [-0.4, 0.4]) { t([x0, PLY - 0.06, z], [x1 + 0.05, PLY - 0.06, z]); t([x1 + 0.02, PLY - 0.06, z], [x1 + 0.02, 0.45, z]); }
  for (let z = -Z + 0.04; z <= Z - 0.03; z += 0.035) B.add('darkSteel', xf(box(x1 - x0 - 0.04, 0.03, 0.004), [(x0 + x1) / 2, PLY - 0.015, z]));
  for (let x = x0 + 0.06; x < x1 - 0.03; x += 0.1) B.add('darkSteel', xf(box(0.005, 0.006, 2 * Z - 0.06), [x, PLY - 0.004, 0]));
  for (const z of [-Z, Z]) {
    // Cadre du portillon
    t([x0, PLY, z], [x0, PLY + H, z]); t([x1, PLY, z], [x1, PLY + H, z]);
    t([x0, PLY + H, z], [x1, PLY + H, z]); t([x0, PLY + 0.03, z], [x1, PLY + 0.03, z]);
    if (z < 0) {
      // Portillon gauche : poignée découpée près du bout arrière, son montant arrière usé jusqu'au gris
      toleFendue(B, x0 + 0.025, x1 - 0.025, PLY + 0.06, PLY + H - 0.025, z, { poignee: [x0 + 0.08, x0 + 0.26, PLY + 0.35, PLY + H - 0.12] });
      t([x0, PLY + 0.3, z - 0.002], [x0, PLY + H, z - 0.002], 'steel', 0.052);
    } else toleFendue(B, x0 + 0.025, x1 - 0.025, PLY + 0.06, PLY + H - 0.025, z);
    for (const y of [PLY + 0.2, PLY + 0.85]) B.add('steel', aim(cyl(0.012, 0.07), [x1, y, z + Math.sign(z) * 0.03], [0, 1, 0]));
  }
  // Crochet du rouleau de boyau sur le portillon gauche (photo 2)
  B.add('red', xf(box(0.04, 0.2, 0.04), [-0.35, 1.5, -Z - 0.03]));
  B.add('red', xf(box(0.04, 0.04, 0.12), [-0.35, 1.47, -Z - 0.07]));
  // Main courante arrière, bleu-vert terni (photo 2)
  const curve = new THREE.CatmullRomCurve3([[x0, PLY + H, Z], [x0 - 0.02, PLY + H + 0.01, 0], [x0, PLY + H, -Z]].map(V3));
  B.soft('umBlue', new THREE.TubeGeometry(curve, 30, 0.022, 10, false));
  // Seau d'huile sur le caillebotis (comme au modèle de base)
  B.add('black', xf(revolve([[0, 0], [0.13, 0], [0.145, 0.34], [0, 0.34]], 24), [x0 + 0.25, PLY, 0.35]));
  return B.group();
}

/** Boyaux de l'unité dont le nom commence par n (tracés de cordes lourdes : scripts/cordes-cubex6200.mjs). */
const tires = (n) => TRAJETS.filter((t) => !t.axe && t.nom.startsWith(n));
const axes = (n) => TRAJETS.filter((t) => t.axe && t.nom === n).map((t) => ({ r: t.r, p: t.p, c: new THREE.CatmullRomCurve3(t.p.map(V3), false, 'centripetal') }));

/** F09.16 — Banque de valves de forage (photos 4 à 6) : colonne de neuf sections noires à leviers vers l'extérieur
 *  (+Z), entre un bloc d'entrée et un bloc de retour, posée sur les plots rouges du plateau comme sur la photo 5 ; ses
 *  boyaux partent du côté gauche, en arcs vers l'avant. */
function banqueForage() {
  const B = bag();
  const { x, z, y0, n, h } = BANQUE, yt = y0 + n * h;
  // Semelle sur les plots (dessus à y = 0,863), boulonnée ; montant en cornière et flasque haut.
  B.add('black', xf(box(0.36, 0.012, 0.28, 0.003), [1.905, 0.869, 0.52]));
  for (const [px, pz] of [[1.76, 0.51], [1.79, 0.61], [2.01, 0.42], [2.04, 0.51]]) B.add('steel', bolt([px, 0.875, pz], [0, 1, 0], 0.014));
  B.add('black', xf(box(0.012, yt - 0.875 + 0.06, 0.2, 0.002), [x + 0.135, (yt + 0.06 + 0.875) / 2, z]));
  B.add('black', xf(box(0.05, yt - 0.875 + 0.06, 0.01, 0.002), [x + 0.112, (yt + 0.06 + 0.875) / 2, z + 0.095]));
  // Bloc de retour (bas) et bloc d'entrée (haut), orifices vers l'arrière ; bossage usiné autour de chacun.
  B.add('blackCast', xf(box(0.2, 0.058, 0.15, 0.004), [x, y0 - 0.031, z]));
  B.add('blackCast', xf(box(0.2, 0.058, 0.15, 0.004), [x, yt + 0.03, z]));
  for (let i = 0; i < n; i++) {
    const y = y0 + h / 2 + i * h;
    // Corps de section : bloc fondu, chapeaux de tiroir aux deux bouts, clapet et bossage de réglage.
    B.add('blackCast', xf(box(0.2, h - 0.005, 0.15, 0.006), [x, y, z]));
    B.add('blackCast', xf(box(0.09, h - 0.018, 0.035, 0.006), [x + 0.02, y, z + 0.09]));
    for (const dx of [-0.015, 0.055]) B.add('darkSteel', aim(hex(0.013, 0.006), [x + dx, y - 0.014, z + 0.1085], [0, 0, 1]));
    B.add('steel', aim(hex(0.02, 0.012), [x - 0.06, y, z + 0.081], [0, 0, 1]));
    B.add('rubber', aim(revolve([[0, 0], [0.017, 0], [0.013, 0.01], [0.016, 0.018], [0.011, 0.028], [0.013, 0.036], [0.007, 0.046], [0, 0.046]], 16), [x + 0.02, y + 0.006, z + 0.1075], [0, 0, 1]));
    B.add('steel', aim(cyl(0.0055, 0.11), [x + 0.02, y + 0.011, z + 0.205], [0, 0.08, 1])); // levier
    B.add('black', aim(revolve([[0, 0], [0.008, 0.002], [0.0095, 0.02], [0.0085, 0.05], [0, 0.056]], 12), [x + 0.02, y + 0.0145, z + 0.252], [0, 0.08, 1]));
    for (const dx of [-0.045, 0.045]) B.add('blackCast', aim(cyl(0.0185, 0.006, { seg: 18 }), [x + dx, y, z - 0.0755], [0, 0, 1])); // bossages des orifices
  }
  B.add('black', xf(box(0.29, 0.014, 0.2, 0.003), [x, yt + 0.067, z]));
  // Tirants de la banque, écrous sur le flasque haut.
  for (const dx of [-0.085, 0.085]) for (const dz of [-0.06, 0.06]) B.add('steel', aim(hex(0.017, 0.011), [x + dx, yt + 0.0795, z + dz], [0, 1, 0]));
  for (const t of tires('banque ')) boyau(B, t, { cover: poudreux(TRAJETS.indexOf(t)) });
  return B.group();
}

/** Trois teintes de caoutchouc plus ou moins couvert de poussière de roc (photos 4 et 5). */
const poudreux = (i) => m(`hose-2819-${i % 3}`, [0x33322f, 0x45433e, 0x26262a][i % 3], { metalness: 0, roughness: 0.88 });

/** 32 — Faisceaux noirs : pompes, retours et bloc de décharge au pied de la banque (photos 4 à 6) ; banque de réglage à la
 *  cloison du cadre avant ; flanc gauche du mât pendu jusqu'au sol (photos 1, 8 et 11) ; câbles de la boîte « J ». */
function faisceaux() {
  const B = bag();
  for (const [q, vers, rt, o] of Object.values(ASPIRATIONS)) B.add(null, coudeLisse(q, vers, rt, o).objet);
  for (const n of ['aspiration ', 'refoulement ', 'décharge', 'retour ', 'réglage ', 'flanc ']) for (const t of tires(n)) boyau(B, t, { cover: poudreux(n === 'aspiration ' ? 2 : TRAJETS.indexOf(t)) });
  for (const t of tires('blanc drain')) boyau(B, t, { cover: blanc() });
  // Embases des boyaux au dos et au flanc du mât (plats soudés).
  for (const t of [...tires('banque '), ...tires('flanc ')]) { const q = t.nom.startsWith('flanc') ? t.a : t.b; if (q.p[0] > 3) B.add('steel', aim(cyl(0.02, 0.01, { seg: 18 }), V3(q.p).addScaledVector(V3(q.d), -0.004), q.d)); }
  for (const { c, r } of axes('flanc')) for (const u of [0.1, 0.75]) collier(B, c.getPointAt(u), c.getTangentAt(u), r + 0.0005);
  // Bloc de décharge couché sur le plateau, bouchon de réglage noir moleté vers l'avant.
  const { x, y, z } = BLOC;
  B.add('blackCast', xf(box(0.2, 0.085, 0.075, 0.008), [x, y, z]));
  B.add('blackCast', aim(cyl(0.033, 0.09, { seg: 20 }), [x + 0.14, y, z], [1, 0, 0]));
  B.add('black', aim(cyl(0.022, 0.05, { seg: 14 }), [x + 0.205, y, z], [1, 0, 0]));
  for (const dx of [-0.07, 0.07]) for (const dz of [-0.022, 0.022]) B.add('darkSteel', aim(hex(0.012, 0.007), [x + dx, y + 0.046, z + dz], [0, 1, 0]));
  // Câbles de la boîte « J » aux bobines, à la vanne de la conduite et à la console arrière.
  for (const t of tires('câble ')) if (t.nom !== 'câble sol') boyau(B, t, { cover: t.nom === 'câble J' ? 'rubber' : cableGris() });
  for (const q of ATTACHES) attache(B, q, 0.011);
  return B.group();
}

/** 26 — Filtre à cartouche et bloc des retours à l'avant du réservoir, côté droit (photo 6) : tête du filtre branchée au
 *  réservoir, bloc noir dans son axe ; les boyaux de retour, sertis, pendent sous le bloc (faisceaux, 32). */
function filtreEtRetours() {
  const B = bag(), { x0, x1, y0, y1, z, filtre: [xF, zF] } = RETOURS, ym = (y0 + y1) / 2;
  // Tuyau et bride au réservoir, tête du filtre boulonnée au bloc.
  B.add('steel', aim(cyl(0.028, 0.16, { seg: 22 }), [xF - 0.13, ym, zF], [1, 0, 0]));
  B.add('steel', aim(cyl(0.05, 0.014, { seg: 26 }), [xF - 0.166, ym, zF], [1, 0, 0]));
  B.add('blackCast', xf(cyl(0.066, 0.075, { seg: 28 }), [xF, y0 + 0.0245, zF]));
  B.add('blackCast', xf(box(0.14, 0.045, 0.1, 0.008), [xF, y1 - 0.022, zF]));
  for (const dx of [-0.055, -0.018, 0.018, 0.055]) B.add('steel', aim(hex(0.02, 0.012), [xF + dx, y1 + 0.006, zF], [0, 1, 0]));
  B.add('blackCast', aim(cyl(0.032, 0.03, { seg: 22 }), [xF + 0.078, ym, zF], [1, 0, 0]));
  // Cartouche vissée : joint, corps crème, fond bombé.
  B.add('black', xf(cyl(0.064, 0.012, { seg: 30 }), [xF, y0 - 0.019, zF]));
  B.add('cream', xf(revolve([[0, 0], [0.03, 0.001], [0.054, 0.008, true], [0.0635, 0.024, true], [0.0635, 0.232], [0.061, 0.238], [0, 0.238]], 34), [xF, y0 - 0.263, zF]));
  // Bloc des retours, bossages dessous, robinet à croisillon au bout (photo 6).
  B.add('blackCast', xf(box(x1 - x0, y1 - y0, 0.1, 0.006), [(x0 + x1) / 2, ym, z]));
  B.add('steel', aim(hex(0.026, 0.016), [0.597, y0 - 0.008, z], [0, -1, 0])); // orifice arrière bouchonné
  B.add('steel', aim(cyl(0.013, 0.05, { seg: 14 }), [x1 + 0.02, ym, z], [1, 0, 0]));
  B.add('steel', aim(hex(0.03, 0.016), [x1 + 0.012, ym, z], [1, 0, 0]));
  for (const d of [[0, 1, 0], [0, 0, 1]]) B.add('steel', aim(cyl(0.007, 0.085, { seg: 10 }), [x1 + 0.042, ym, z], d));
  return B.group();
}

/** 27 — Râtelier noir à cloisons sur le haut du réservoir, à l'arrière (photos 2 et 12). */
function ratelier() {
  const B = bag();
  const xa = -0.3, xb = 0.0, z0 = -0.5, z1 = 0.1, y0 = 1.832, y1 = 2.15; // posé sur le capot du réservoir (dessus sondé à 1,827 m)
  B.add('black', xf(box(xb - xa, 0.01, z1 - z0), [(xa + xb) / 2, y0 + 0.005, (z0 + z1) / 2]));
  // Bac ouvert : flancs pleins, avant et arrière bas, cloisons inclinées qui dépassent (clés et barres rangées).
  for (const z of [z0, z1]) B.add('black', xf(box(xb - xa, y1 - y0, 0.008), [(xa + xb) / 2, (y0 + y1) / 2, z]));
  for (const x of [xa, xb]) B.add('black', xf(box(0.008, 0.12, z1 - z0), [x, y0 + 0.06, (z0 + z1) / 2]));
  for (let z = z0 + 0.045; z < z1 - 0.02; z += 0.045) {
    B.add('black', xf(box(xb - xa - 0.01, y1 - y0 - 0.02, 0.005), [(xa + xb) / 2, (y0 + y1) / 2, z], [0.25, 0, 0]));
    B.add('darkSteel', xf(box(0.03, 0.32, 0.025), [(xa + xb) / 2 + 0.06, y1 - 0.05, z + 0.02], [0.2, 0, 0.1]));
  }
  // Étiquette jaune sur le flanc (photo 2)
  B.add('safety', xf(box(0.08, 0.12, 0.004), [xb - 0.06, y1 - 0.1, z1 + 0.006]));
  return B.group();
}

/** 28 — Six boyaux noirs de la tête de rotation : quatre des moteurs, deux drains, rabattus à gauche du mât, pendus jusqu'à
 *  la cloison du cadre avant (photo 1) ; bridés ensemble le long du mât. */
function boyauxTete() {
  const B = bag();
  tires('tête ').forEach((t, i) => boyau(B, t, { cover: poudreux(i) }));
  for (const { c, r } of axes('tête')) for (const u of [0.06, 0.32, 0.58, 0.84]) collier(B, c.getPointAt(u), c.getTangentAt(u), r + 0.0005);
  return B.group();
}

/** 12 — Boyaux du mât : boyau d'air gris du joint tournant, gros faisceau en gaine spirale jusqu'au sol (photo 1), cloison à
 *  deux rangées de traversées debout sur la poutre du cadre avant (fiche 6200, page 1). */
function boyauxMat() {
  const B = bag();
  for (const t of tires('air tête')) boyau(B, t, { cover: m('hoseGris-2819', 0x8b897f, { metalness: 0, roughness: 0.85 }) });
  for (const t of tires('platine ')) boyau(B, t, { cover: poudreux(TRAJETS.indexOf(t)) });
  for (const { p, r } of axes('gaine')) gaineSpirale(B, p, r + 0.001, m('spiralenoire-2819', 0x34332f, { metalness: 0, roughness: 0.85 }), { s0: 0.14, pas: 0.05, large: 0.042 });
  const { x, e, y0, y1, z0, z1 } = CLOISON;
  B.add('red', xf(box(e, y1 - y0, z1 - z0, 0.003), [x, (y0 + y1) / 2, (z0 + z1) / 2]));
  for (const z of [z0 + 0.01, z1 - 0.01]) B.add('red', xf(shapeGeo([[0, 0], [-0.05, 0], [0, 0.09]], 0.008), [x - e / 2, y0 - 0.01, z]));
  for (let j = 0; j < 9; j++) for (const l of [0, 1]) for (const av of [false, true]) { const q = traversee(j, l, av); B.add('zinc', aim(hex(0.036, 0.007), V3(q.p).addScaledVector(V3(q.d), 0.001), q.d)); }
  return B.group();
}

/** 29 — Conduite d'air grise le long du flanc gauche, au ras du plateau (photos 9 à 11) : tuyau de 3 po bridé sur les paires
 *  de plots du bord de la plaque, vanne à bobine carrée devant la boîte « J », réduction et mamelon à l'avant ; boyau blanc
 *  du réseau à l'arrière, qui descend au sol. */
function conduiteGauche() {
  const B = bag(), { y, z, x0, x1, r, brides, vanne } = CONDUITE;
  const tuyau = (a, b, rr = r, mt = 'lightGrey') => B.add(mt, aim(cyl(rr, b - a, { seg: 26 }), [(a + b) / 2, y, z], [1, 0, 0]));
  tuyau(x0, x1);
  // Brides : deux demi-blocs autour du tuyau, vissés aux plots soudés de la plaque.
  for (const x of brides) {
    B.add('lightGrey', xf(box(0.045, 0.1, 0.13, 0.004), [x, y + 0.002, z]));
    B.add('darkSteel', xf(box(0.047, 0.003, 0.132, 0.001), [x, y + 0.002, z]));
    for (const s of [-1, 1]) B.add('steel', bolt([x, y + 0.052, z + s * 0.053], [0, 1, 0], 0.012));
  }
  // Vanne : corps à brides boulonnées, bobine carrée dessus.
  B.add('lightGrey', aim(cyl(0.056, 0.09, { seg: 26 }), [vanne, y, z], [1, 0, 0]));
  for (const s of [-1, 1]) {
    B.add('lightGrey', aim(cyl(0.064, 0.016, { seg: 28 }), [vanne + s * 0.053, y, z], [1, 0, 0]));
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.5; B.add('steel', aim(hex(0.012, 0.008), [vanne + s * 0.065, y + Math.cos(a) * 0.053, z + Math.sin(a) * 0.053], [s, 0, 0])); }
  }
  B.add('lightGrey', xf(cyl(0.026, 0.03, { seg: 20 }), [vanne, y + 0.062, z]));
  B.add('grey', xf(box(0.088, 0.105, 0.088, 0.005), [vanne, y + 0.128, z]));
  // Avant : manchon, réduction, six-pans et mamelon (photo 9) jusqu'au boyau du joint tournant.
  B.add('lightGrey', aim(revolve([[0, 0], [0.05, 0], [0.05, 0.042], [0.034, 0.062], [0, 0.062]], 28), [x1 - 0.004, y, z], [1, 0, 0]));
  B.add('steel', aim(hex(0.066, 0.02), [x1 + 0.067, y, z], [1, 0, 0]));
  B.add('steel', aim(cyl(0.027, 0.03, { seg: 22 }), [x1 + 0.08, y, z], [1, 0, 0]));
  // Arrière : bouchon à bride et piquage tourné vers l'extérieur, boyau blanc du réseau ; bouchon au bout qui repose au sol.
  B.add('lightGrey', aim(cyl(0.05, 0.03, { seg: 26 }), [x0 - 0.01, y, z], [1, 0, 0]));
  B.add('lightGrey', aim(cyl(0.031, 0.06, { seg: 22 }), V3(ARRIVEE.p).add(new THREE.Vector3(0, 0, 0.03)), [0, 0, 1]));
  for (const t of tires('blanc arrivée')) {
    boyau(B, t, { cover: blanc() });
    const q = V3(t.b.p), d = V3(t.b.d); // bout libre : embout serti et bouchon vissé, couchés sur le sol
    B.add('steel', aim(revolve([[0.024, -0.09], [t.r * 1.16, -0.088], [t.r * 1.2, -0.08], [t.r * 1.2, -0.012], [t.r * 1.05, 0], [0, 0]], 24), q.clone(), d.clone().negate()));
    B.add('steel', aim(hex(t.r * 2.1, 0.03), q.clone().addScaledVector(d, -0.014), d));
  }
  return B.group();
}

export default { ...base, P01 };
