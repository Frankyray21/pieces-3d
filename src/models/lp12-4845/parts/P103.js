// P103 — Levier du distributeur 157B3171 (embase de commande manuelle PVM, manuel 2011076, pages 78 et 79),
// vissé sur le flanc +y du corps PVB, au bout du tiroir côté ressort.
// Repère du distributeur (voir P109.js) : flanc du corps en y = 0,055, axe du tiroir en z = 0,004 ; le parent
// (P101) l'insère sans déplacement.
// Dessin de la page 78 (coupe et vue de face) : boîtier (6) à semelle, quatre vis (3) dans le corps avec deux
// petits joints toriques (4) et le grand joint (5) de la semelle ; deux butées de course (2) à écrous
// d'étanchéité (1) sur la face du boîtier ; base du levier (8) montée sur l'axe de pivot avec sa bague (12)
// et sa graisse (11), doigt d'entraînement (10) engagé dans la chape du tirant du tiroir (P111, 6), bloqué par
// la vis (9) ; levier (7) vissé dans la base, pommeau noir.
// Cotes à l'échelle de la page 76 (section de 48 mm) : semelle 44 × 14 mm, boîtier 24 mm de large et 65 mm de
// haut au-dessus du corps, base du levier 10 mm × 42 mm, levier Ø 7, pommeau Ø 23 × 45, sommet du pommeau à
// 168 mm du corps ; vis CHC M5 × 30 (même vis 681X1864 que le couvercle PVMD) ; le reste est estimé.
// Hors tout ≈ 0,05 × 0,17 × 0,07 m. Levier au neutre (vertical).
import { PVG, joint, visCHC } from './P109.js';

export default function P103(api) {
  const { S, THREE } = api;
  const { at, group, box, cyl, lathe, extrude, ring } = S;
  const y0 = PVG.L / 2, zs = PVG.zs;
  const yp = y0 + 0.0395, zp = zs + 0.014; // axe de pivot (selon x)
  const xb = 0.0205; // plan moyen de la base et du levier

  // 6 — boîtier en fonte d'aluminium : semelle, corps à sommet arrondi (profil y-z extrudé selon x), bossage
  // de l'axe de pivot côté +x, bossages des butées côté −z.
  {
    const semelle = box(0.044, 0.014, 0.07, 'castAlu', { r: 0.002, pos: [0, y0 + 0.007, 0.004] });
    const prof = [[-0.016, 0], [0.024, 0], [0.024, 0.042], [0.016, 0.051], [-0.008, 0.051], [-0.016, 0.044]];
    const corps = at(extrude(prof.map(([z, y]) => [-z, y]), 0.024, 'castAlu', { bevel: 0.0015 }), [0, y0 + 0.014, 0], [0, Math.PI / 2, 0]);
    const g = group(semelle, corps,
      cyl(0.0095, 0.003, 'castAlu', { axis: 'x', seg: 24, pos: [0.0135, yp, zp] }),
    );
    for (const y of [y0 + 0.022, y0 + 0.034]) g.add(cyl(0.0055, 0.003, 'castAlu', { axis: 'z', seg: 18, pos: [-0.004, y, -0.0175] }));
    for (const [x, z] of PVG.visPVM) g.add(ring(0.0045, 0.0028, 0.0006, 'darkSteel', { seg: 16, pos: [x, y0 + 0.0143, z] }));
    api.part('6', g, [0, 0.06, 0]);
  }

  // 3 — vis CHC M5 × 30 (×4) de la semelle dans le corps.
  for (const [x, z] of PVG.visPVM) api.part('3', at(visCHC(api, 0.005, 0.03), [x, y0 + 0.014, z]), [0, 0.11, 0]);
  // 5 — grand joint torique de la semelle autour de l'alésage du tiroir ; 4 — petits joints (×2) des canaux.
  api.part('5', joint(api, 0.0125, 0.0018, [0, y0 + 0.0009, zs], 'y'), [0, 0.03, 0]);
  for (const [x, z] of [[-0.011, 0.026], [0.011, -0.016]]) api.part('4', joint(api, 0.003, 0.0015, [x, y0 + 0.0008, z], 'y'), [0, 0.022, 0]);

  // 2 — butées de course (×2) : tige filetée à bout plat sur la face −z ; 1 — écrous d'étanchéité (×2).
  for (const y of [y0 + 0.022, y0 + 0.034]) {
    const tige = lathe([[0, 0], [0.0024, 0], [0.003, 0.0006], ...S.thread(0.003, 0.0006, 0.022, { maxTurns: 10, chamferBottom: false }), [0.0026, 0.0225], [0, 0.0225]], 'zinc', { seg: 12, axis: '-z' });
    api.part('2', at(group(tige, cyl(0.0012, 0.0004, 'blackOxide', { axis: 'z', seg: 6, pos: [0, 0, -0.0226] })), [-0.004, y, -0.003]), [0, 0, -0.05]);
    const ecrou = group(S.nut(0.008, 0.0045, 'zinc', { axis: 'z' }), ring(0.0038, 0.003, 0.001, 'rubber', { axis: 'z', seg: 14, pos: [0, 0, 0.0027] }));
    api.part('1', at(ecrou, [-0.004, y, -0.0215]), [0, 0, -0.032]);
  }

  // 8 — base du levier : moyeu sur l'axe de pivot (axe et moyeu d'une pièce), bras plat montant le long du
  // boîtier côté +x, collet six-pans taraudé en haut pour le levier.
  {
    const g = group(
      cyl(0.0048, 0.032, 'steel', { axis: 'x', seg: 20, pos: [0.0045, yp, zp] }), // axe de pivot
      cyl(0.0085, 0.009, 'steel', { axis: 'x', seg: 24, pos: [xb, yp, zp] }), // moyeu
      box(0.009, 0.034, 0.013, 'steel', { r: 0.0012, pos: [xb, yp + 0.018, zp] }), // bras
      cyl(0.0081, 0.008, 'steel', { seg: 6, pos: [xb, y0 + 0.074, zp] }), // collet six-pans
    );
    api.part('8', g, [0.03, 0.055, 0]);
  }
  // 12 — bague de l'axe dans le bossage du boîtier ; 11 — graisse (film d'ambre sur l'axe).
  api.part('12', ring(0.0072, 0.0049, 0.012, 'brass', { axis: 'x', seg: 24, pos: [0.006, yp, zp] }), [0.05, 0.06, 0]);
  {
    const graisse = new THREE.MeshStandardMaterial({ color: 0xc8962a, metalness: 0, roughness: 0.25, transparent: true, opacity: 0.8 });
    graisse.name = 'graisse';
    api.part('11', ring(0.0053, 0.0049, 0.018, graisse, { axis: 'x', seg: 24, pos: [-0.003, yp, zp] }), [-0.04, 0.06, 0]);
  }

  // 10 — doigt d'entraînement : bras claveté sur l'axe, doigt rond engagé dans la chape du tirant (z = zs).
  {
    const g = group(
      box(0.008, 0.009, 0.02, 'steel', { r: 0.001, pos: [-0.006, yp, (zs + zp) / 2 + 0.002] }),
      cyl(0.0034, 0.014, 'steel', { axis: 'x', seg: 16, pos: [0.0, yp, zs] }),
    );
    api.part('10', g, [0, 0.085, 0.02]);
  }
  // 9 — vis de blocage du doigt sur l'axe.
  api.part('9', at(visCHC(api, 0.004, 0.009, 'blackOxide'), [-0.006, yp + 0.0045, zp - 0.001]), [0, 0.1, 0.02]);

  // 7 — levier : tige filetée dans le collet, contre-écrou, pommeau noir conique (dessin).
  {
    const ya = y0 + 0.078;
    const g = group(
      cyl(0.0035, 0.05, 'chrome', { seg: 16, pos: [xb, ya + 0.025, zp] }),
      S.nut(0.01, 0.005, 'steel', { pos: [xb, ya + 0.0025, zp] }),
      lathe([[0, 0], [0.0065, 0], [0.0072, 0.003], [0.0105, 0.03], [0.0118, 0.04], [0.0112, 0.0445], [0.008, 0.0465], [0, 0.0468]], 'plastic', { seg: 28, pos: [xb, ya + 0.045, zp] }),
    );
    api.part('7', g, [0.03, 0.09, 0]);
  }

  return { view: { dir: [1, 0.4, 1.1] } };
}
