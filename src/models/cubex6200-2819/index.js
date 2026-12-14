// Cubex 6200, unité MRI 2819 — unité réelle du registre, modélisée d'après les photos de la machine elle-même
// (visite de François du 2026-12-14 ; docs/unites/cubex6200-2819.md : ce qui vient des photos, écarts, limites).
//
// Base : le modèle cubex-mri-6200 (sans compresseur dans la foreuse, contrairement à la 5200). Ce qui change ici,
// d'après les photos :
//   - mât Orion (« le mât plus gros et robuste », François) : il n'y a pas de dessin du mât Orion ; le mât de la
//     5200 du modèle de base est allongé à la hauteur de mât de la fiche Orion du fabricant (4 402 mm avec tiges de
//     6 pi) et grossi de 15 % ; la tête de rotation et les tables gardent leurs proportions ;
//   - pas de toit au-dessus du moteur (photos 7, 9, 10, 11 et 12 : la paroi se voit au-dessus du moteur) ;
//   - moteur électrique gris pâle, boîte de jonction « J » beige, vérins stabilisateurs rouges ;
//   - tige de forage brune et rouillée dans le trou, sous la tête de rotation (photos 1 et 13) ;
//   - hors du modèle de base : réservoir d'huile du marteau (« ROCK DRILL OIL ») sur le réservoir, côté droit,
//     extincteur dans la cage arrière, rouleau de boyau blanc et de câble gris pendu au flanc gauche de la cage,
//     cadre vitré en tête du mât, madrier sous le vérin stabilisateur arrière gauche.
// Le chantier (grillage, tiges posées au sol, caillebotis autour du trou, boyaux au sol) n'est pas modélisé.
import * as THREE from 'three';
import base from '../cubex-mri-6200/index.js';
import { KIT } from '../cubex-mri-5200/tank.js';

const { V3, xf, aim, box, cyl, revolve, bag, hose, cable } = KIT;

// Mât Orion : hauteur de la fiche du fabricant (4,402 m) sur celle du mât de la 5200 dans le modèle (3,37 m).
export const ORION = { long: 4.402 / 3.37, gros: 1.15, recul: 0.04 };

/** Peintures propres à l'unité (clones : les matières communes ne changent pas). */
const MATS = {};
function m(nom, couleur, p = {}) {
  if (!MATS[nom]) {
    MATS[nom] = new THREE.MeshStandardMaterial({ color: couleur, metalness: 0.2, roughness: 0.7, ...p });
    MATS[nom].name = nom;
  }
  return MATS[nom];
}
const gris = () => m('moteur-2819', 0xc9cbcc, { metalness: 0.25, roughness: 0.55 });
const beige = () => m('boite-j-2819', 0xc8c3ae, { metalness: 0.1, roughness: 0.6 });
const rouge = () => m('rouge-2819', 0x9b2a24, { metalness: 0.25, roughness: 0.68 });
const rouille2 = () => m('mat-2819', 0x6e3428, { metalness: 0.3, roughness: 0.78 });
const rouille = () => m('tige-2819', 0x6b4630, { metalness: 0.35, roughness: 0.8 });
const blanc = () => m('boyau-blanc-2819', 0xd9d6cc, { metalness: 0, roughness: 0.85 });
const cableGris = () => m('cable-gris-2819', 0x7d8389, { metalness: 0, roughness: 0.8 });
const vitre = () => m('vitre-2819', 0xb9c8cc, { metalness: 0.1, roughness: 0.15, transparent: true, opacity: 0.35 });

const repeindre = (obj, cible, garder = () => false) => obj.traverse((o) => {
  if (o.isMesh && !garder(o.material)) o.material = cible;
});
const boite = (o) => new THREE.Box3().setFromObject(o);

function P01(api) {
  const pris = {};
  const unite = {
    ...api,
    part(ref, obj, ...reste) {
      if (ref === '3' || ref === '13') return obj; // pas de toit ; tige refaite plus bas
      if (ref === 'F14') {
        // Mât Orion : local X = long du mât (vertical), Y et Z = section. Tête, joint et tables gardent leur forme.
        obj.scale.set(ORION.long, ORION.gros, ORION.gros);
        obj.position.x += ORION.recul;
        // Pied du mât remis au sol (l'allongement se fait autour de l'origine du mât, 0,42 m au-dessus du sol).
        obj.updateMatrixWorld(true);
        obj.position.y -= boite(obj).min.y;
        for (const c of obj.children) {
          if (['1', '2', 'F16'].includes(c.userData.partRef)) c.scale.x *= ORION.gros / ORION.long;
          // Bâti du mât, avance d'extension, vérins d'avance et tables : rouge terni et rouillé (photos 1 et 13) ;
          // tête de rotation rouge. Pièces usinées (chrome, acier) gardées.
          if (['3', '4', '5', '6', 'F16'].includes(c.userData.partRef)) repeindre(c, rouille2(), (mt) => /chrome|steel|zinc|rubber|hose|glass|lamp/i.test(mt.name || ''));
        }
      }
      if (ref === 'F10') repeindre(obj, gris(), (mt) => !/blue|bleu/i.test(mt.name || ''));
      if (ref === 'F09.10' || ref === 'F09.9') repeindre(obj, beige(), (mt) => !/grey|gris/i.test(mt.name || ''));
      if (ref === '10') repeindre(obj, rouge(), (mt) => !/orange/i.test(mt.name || ''));
      const o = api.part(ref, obj, ...reste);
      (pris[ref] ||= []).push(obj);
      return o;
    },
  };
  const vue = base.P01(unite);

  // ---- Tige de forage : de la broche de la tête de rotation jusqu'au fond du trou (photos 1 et 13) ----
  const mat = pris.F14[0];
  mat.updateMatrixWorld(true);
  const tete = mat.children.find((c) => c.userData.partRef === '1');
  const bt = boite(tete);
  const xt = (bt.min.x + bt.max.x) / 2 + 0.06, yH = bt.min.y;
  const T = bag();
  T.add(rouille(), xf(cyl(0.057, yH + 0.4, { seg: 28 }), [xt, (yH - 0.4) / 2 + 0.02, 0]));
  for (const y of [0.1, yH - 0.08]) T.add('darkSteel', xf(cyl(0.062, 0.12, { seg: 28 }), [xt, y, 0]));
  api.part('13', T.group(), [0.6, 0, 0]);

  // ---- 20 : cadre vitré en tête du mât (photos 6, 8, 11 et 12) ----
  const bm = boite(mat);
  const C = bag();
  const xc = bm.min.x + 0.05, yc = bm.max.y + 0.32, L = 0.55, H = 0.55, e = 0.04;
  for (const [a, b] of [
    [[xc, yc - H / 2, -L / 2], [xc, yc - H / 2, L / 2]], [[xc, yc + H / 2, -L / 2], [xc, yc + H / 2, L / 2]],
    [[xc, yc - H / 2, -L / 2], [xc, yc + H / 2, -L / 2]], [[xc, yc - H / 2, L / 2], [xc, yc + H / 2, L / 2]],
    [[xc, bm.max.y - 0.02, -L / 2], [xc, yc - H / 2, -L / 2]], [[xc, bm.max.y - 0.02, L / 2], [xc, yc - H / 2, L / 2]],
  ]) {
    const A = V3(a), B2 = V3(b);
    C.add('black', aim(box(e, A.distanceTo(B2) + e, e, 0.004), A.clone().add(B2).multiplyScalar(0.5), B2.clone().sub(A)));
  }
  C.add(vitre(), xf(box(0.008, H - e, L - e), [xc, yc, 0]));
  api.part('20', C.group(), [0, 0.6, 0]);

  // ---- Arrière (plateforme : x −0,82 à 0,10 ; dessus du caillebotis 0,36 ; grilles à z = ±0,72) ----
  // 21 : réservoir d'huile du marteau sur le haut du réservoir, côté droit (photo 3 : bidon rouge, bouchon noir).
  const H2 = bag();
  const ph = [0.35, 1.53, 0.45];
  H2.add(rouge(), xf(box(0.22, 0.42, 0.28, 0.02), [ph[0], ph[1] + 0.21, ph[2]]));
  H2.add('black', xf(cyl(0.055, 0.06, { seg: 20 }), [ph[0] - 0.02, ph[1] + 0.45, ph[2]]));
  H2.add('chrome', xf(cyl(0.045, 0.32, { seg: 20 }), [ph[0] + 0.08, ph[1] + 0.58, ph[2] + 0.08]));
  H2.add('white', xf(box(0.004, 0.09, 0.09), [ph[0] - 0.112, ph[1] + 0.32, ph[2] + 0.05]));
  api.part('21', H2.group(), [0, 0.5, 0.3]);

  // 22 : extincteur dans la cage arrière, côté droit (photo 2).
  const X = bag();
  const pe = [-0.15, 0.36, 0.55];
  X.add('red', xf(revolve([[0, 0], [0.085, 0], [0.085, 0.46], [0.05, 0.52], [0, 0.53]], 24), pe));
  X.add('black', xf(cyl(0.02, 0.06), [pe[0], pe[1] + 0.56, pe[2]]));
  X.add('white', xf(revolve([[0.0855, 0], [0.086, 0], [0.086, 0.16], [0.0855, 0.16]], 24, true), [pe[0], pe[1] + 0.2, pe[2]]));
  hose(X, [pe[0], pe[1] + 0.57, pe[2]], [0, 1, 0], [pe[0] + 0.06, pe[1] + 0.25, pe[2] - 0.07], [0, -1, 0], [[pe[0] + 0.1, pe[1] + 0.55, pe[2] - 0.06]], 0.01);
  api.part('22', X.group(), [-0.3, 0, 0.3]);

  // 23 : rouleau de boyau blanc et de câble gris pendus au crochet du flanc gauche de la cage (photos 2, 11, 12 ; repère : X vers l'avant, +Z à droite).
  const R = bag();
  const zr = -0.80, xr = -0.35, yr = 1.42;
  R.add('red', xf(box(0.04, 0.04, 0.1), [xr, yr, zr + 0.06]));
  for (let i = 0; i < 6; i++) {
    const rx = 0.2 + i * 0.006, ry = 0.42 + i * 0.008, dz = -0.02 * i;
    const pts = [];
    for (let k = 0; k <= 32; k++) {
      const a = (k / 32) * Math.PI * 2;
      pts.push(new THREE.Vector3(xr + Math.sin(a) * rx, yr - ry - Math.cos(a) * ry, zr + dz - 0.03));
    }
    R.add(blanc(), new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 64, 0.025, 10, true));
  }
  for (let i = 0; i < 5; i++) {
    const rx = 0.13 + i * 0.008, ry = 0.3 + i * 0.01, dz = -0.13 - 0.012 * i;
    const pts = [];
    for (let k = 0; k <= 32; k++) {
      const a = (k / 32) * Math.PI * 2;
      pts.push(new THREE.Vector3(xr + 0.04 + Math.sin(a) * rx, yr - 0.05 - ry - Math.cos(a) * ry, zr + dz));
    }
    R.add(cableGris(), new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 64, 0.012, 8, true));
  }
  api.part('23', R.group(), [0, 0, -0.5]);

  // 24 : madrier sous le patin du vérin stabilisateur arrière gauche (photos 11 et 12).
  const W = bag();
  W.add('woodGrey', xf(box(1.2, 0.04, 0.2, 0.004), [0.39, -0.02, -0.64]));
  api.part('24', W.group(), [0, -0.2, -0.3]);

  // 25 : câble d'alimentation du moteur jusqu'au sol, le long du flanc gauche (photo 11 : câble noir qui pend).
  const K = bag();
  cable(K, [[0.9, 0.8, -0.86], [1.0, 0.55, -1.0], [1.2, 0.03, -1.15], [2.2, 0.02, -1.3]], 0.014);
  api.part('25', K.group(), [0, 0, -0.3]);

  return { ...vue, view: { dir: vue.view.dir, cadre: { min: [-0.9, 0, -1.2], max: [4.6, bm.max.y + 0.7, 1.2] } } };
}

export default { ...base, P01 };
