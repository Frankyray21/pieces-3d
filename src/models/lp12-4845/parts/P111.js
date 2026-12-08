// P111 — Tiroir principal PVBS 157B7004 (manuel 2011076, pages 86 et 87) du distributeur de commande 1007088.
// Repère du distributeur (voir P109.js) : origine au centre du corps PVB, y le long du tiroir (levier vers +y,
// couvercle PVMD vers −y), axe du tiroir en z = 0,004 ; le parent (P101) l'insère sans déplacement.
// Dessin de la page 86 : le tiroir (1) sort du flanc du corps côté levier ; bouchon (2) vissé dans le bout côté
// PVMD avec son joint (3) ; coupelle (4), ressort de centrage (5), coupelle (4), joint (3) et tirant (6) à chape
// vissé dans le bout côté levier (couple 0,8 daNm, six-pans de 11 indiqué pour le bouchon).
// Cotes : tiroir Ø 16 × 108 (estimé, corps de 110) ; six-pans du bouchon 11 mm (coté) ; ressort Ø 19 × 21,
// tirant M6, chape 12 × 16 (estimés à l'échelle du dessin). Hors tout ≈ 0,02 × 0,15 × 0,02 m.
import { PVG, joint, ressortY } from './P109.js';

export default function P111(api) {
  const { S } = api;
  const { at, group, lathe, cyl, box, merged } = S;
  const z = PVG.zs;
  const ya = -0.051, yb = 0.057; // bouts du tiroir
  const surAxe = (o) => at(group(o), [0, 0, z]); // pose sur l'axe du tiroir

  // 1 — tiroir : portées rectifiées, trois gorges, encoches de dosage en V au bord des portées, perçages radiaux
  // des deux bouts (dessin), taraudages des bouts.
  {
    const r = 0.008, rg = 0.0058;
    const gorges = [-0.021, 0.0, 0.021];
    const prof = [[0.0028, ya + 0.008], [0.0028, ya], [r * 0.9, ya], [r, ya + 0.0008]];
    for (const gy of gorges) prof.push([r, gy - 0.0042], [rg, gy - 0.0032], [rg, gy + 0.0032], [r, gy + 0.0042]);
    prof.push([r, yb - 0.0008], [r * 0.9, yb], [0.0028, yb], [0.0028, yb - 0.01], [0, yb - 0.01]);
    const tige = lathe([[0, ya + 0.008], ...prof], 'chrome', { seg: 32 });
    const sombres = [];
    // Encoches de dosage (deux par bord de gorge centrale) et perçages radiaux.
    for (const gy of [-0.0042, 0.0042]) {
      for (const a of [Math.PI / 2, -Math.PI / 2]) {
        sombres.push(at(box(0.0018, 0.004, 0.001, 'blackOxide'), [Math.cos(a) * r * 0.97, gy + Math.sign(gy) * 0.002, Math.sin(a) * r * 0.97], [0, -a, 0]));
      }
    }
    for (const yy of [ya + 0.008, ya + 0.016, yb - 0.016, yb - 0.008]) {
      for (const a of [0, Math.PI]) sombres.push(at(cyl(0.0011, 0.0006, 'blackOxide', { axis: 'x', seg: 10 }), [Math.cos(a) * (r - 0.0002), yy, Math.sin(a) * (r - 0.0002)]));
    }
    api.part('1', surAxe(group(tige, merged(sombres, 'blackOxide'))), [0, 0.05, 0]);
  }

  // 2 — bouchon du bout PVMD : six-pans de 11, embase, filet M6 dans le tiroir.
  {
    const hexR = 0.011 / 2 / Math.cos(Math.PI / 6);
    const g = group(
      lathe([[0, ya], ...S.thread(0.0028, ya, ya + 0.007, { maxTurns: 5, chamferBottom: false }), [0, ya + 0.007]], 'steel', { seg: 18 }),
      cyl(0.0045, 0.0012, 'steel', { seg: 18, pos: [0, ya - 0.0006, 0] }),
      cyl(hexR, 0.005, 'steel', { seg: 6, pos: [0, ya - 0.0037, 0] }),
    );
    api.part('2', surAxe(g), [0, -0.04, 0]);
  }
  // 3 — joints toriques (×2) : sous le bouchon et sous la coupelle extérieure.
  api.part('3', surAxe(joint(api, 0.0036, 0.0012, [0, ya - 0.0008, 0])), [0, -0.028, 0]);
  api.part('3', surAxe(joint(api, 0.0036, 0.0012, [0, yb + 0.0262, 0])), [0, 0.16, 0]);

  // 4 — coupelles d'appui du ressort (×2) : collerette et douille, la seconde retournée.
  api.part('4', surAxe(lathe([[0.0042, yb], [0.0078, yb], [0.0078, yb + 0.0046], [0.0108, yb + 0.0046], [0.0108, yb + 0.0062], [0.0042, yb + 0.0062], [0.0042, yb]], 'steel', { seg: 28 })), [0, 0.09, 0]);
  api.part('4', surAxe(lathe([[0.0042, yb + 0.0198], [0.0108, yb + 0.0198], [0.0108, yb + 0.0214], [0.0078, yb + 0.0214], [0.0078, yb + 0.026], [0.0042, yb + 0.026], [0.0042, yb + 0.0198]], 'steel', { seg: 28 })), [0, 0.14, 0]);

  // 5 — ressort de centrage entre les collerettes.
  api.part('5', surAxe(ressortY(api, 0.0094, 0.0013, yb + 0.0062, yb + 0.0198, 7, 'steel')), [0, 0.115, 0]);

  // 6 — tirant : tige M6 vissée dans le tiroir au travers des coupelles et du ressort, embase, chape en U qui
  // reçoit le doigt d'entraînement du levier.
  {
    const y1 = yb + 0.027;
    const g = group(
      lathe([[0, yb - 0.009], ...S.thread(0.0028, yb - 0.009, yb - 0.001, { maxTurns: 5 }), [0.0035, yb], [0.0035, y1 - 0.001], [0.0052, y1], [0.0052, y1 + 0.002], [0, y1 + 0.002]], 'steel', { seg: 18 }),
      box(0.012, 0.004, 0.016, 'steel', { r: 0.0008, pos: [0, y1 + 0.004, 0] }),
      box(0.012, 0.009, 0.004, 'steel', { r: 0.0008, pos: [0, y1 + 0.0105, 0.006] }),
      box(0.012, 0.009, 0.004, 'steel', { r: 0.0008, pos: [0, y1 + 0.0105, -0.006] }),
    );
    api.part('6', surAxe(g), [0, 0.185, 0]);
  }

  return { view: { dir: [1, 0.5, 1.2] } };
}
