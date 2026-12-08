// P105 — Clapet antichoc et anticavitation PVLP 157B2265 (manuel 2011076, pages 80 et 81), vissé dans la face
// des orifices du corps PVB, de part et d'autre des orifices A / B (deux par distributeur, P101).
// Repère propre : origine au centre du lamage de l'orifice, sur la face du corps ; +z = axe du clapet vers
// l'extérieur (tête), le clapet plonge vers −z dans le corps. Le parent le pose en (0, ±0,044, 0,054) du repère
// du distributeur, sans rotation.
// Dessin de la page 80 (cadre « PVLP ») : bouchon six-pans à embase (couple 40 ± 3 N·m, six-pans de 13 coté),
// joint torique (19), ressort conique, cartouche de clapet à vis de tarage fendue (« pressure setting »), ressort
// et nez de clapet. La liste ne donne qu'une ligne pour l'ensemble (18, PVLP) et son joint (19).
// Cotes : six-pans de 13 (coté) ; filet M20 × 1,5, embase Ø 23, cartouche Ø 10 × 26 (estimés à l'échelle du
// dessin). Hors tout ≈ Ø 0,023 × 0,064 m.
import { joint } from './P109.js';

export default function P105(api) {
  const { S } = api;
  const { at, group, lathe, cyl } = S;
  const X = [Math.PI / 2, 0, 0]; // construit selon +y, posé selon +z

  // 18 — PVLP : bouchon, ressort conique, cartouche de tarage (vis fendue, ressort, corps six-pans, nez).
  {
    const R = 0.0095;
    const hexR = 0.013 / 2 / Math.cos(Math.PI / 6);
    const bouchon = group(
      lathe([[0, -0.016], [0.0075, -0.016], ...S.thread(R, -0.0155, -0.002, { maxTurns: 7, chamferBottom: true }), [R * 0.92, -0.0015], [R * 0.92, 0], [0.0115, 0], [0.0115, 0.0028], [0.0105, 0.0034], [0, 0.0034]], 'steel', { seg: 28 }),
      cyl(hexR, 0.0072, 'steel', { seg: 6, pos: [0, 0.0034 + 0.0036, 0] }),
      cyl(hexR * 0.86, 0.0008, 'steel', { seg: 24, pos: [0, 0.0108 + 0.0004, 0] }),
    );
    // Ressort conique entre le fond du bouchon et la cartouche.
    const pts = [];
    const n = 7 * 14;
    for (let i = 0; i <= n; i++) {
      const u = i / n, a = u * 7 * Math.PI * 2, r = 0.0058 - 0.0022 * u;
      pts.push([Math.cos(a) * r, -0.016 - 0.012 * u, Math.sin(a) * r]);
    }
    const conique = S.tube(pts, 0.0006, 'steel', { ends: 'none', seg: n * 2, radial: 6, tension: 0 });
    // Cartouche de tarage : tête fendue, ressort, corps six-pans, nez du clapet et siège.
    const yc = -0.03;
    const cartouche = group(
      lathe([[0, yc + 0.001], [0.0042, yc + 0.001], [0.0042, yc - 0.002], [0, yc - 0.002]], 'steel', { seg: 18 }),
      S.box(0.0085, 0.0012, 0.0011, 'blackOxide', { pos: [0, yc + 0.0012, 0] }),
      S.spring(0.0036, 0.0006, 0.009, 6, 'steel', { pos: [0, yc - 0.0065, 0], perTurn: 12, radial: 5 }),
      cyl(0.0052, 0.004, 'steel', { seg: 6, pos: [0, yc - 0.013, 0] }),
      lathe([[0, yc - 0.026], [0.0018, yc - 0.026], [0.0034, yc - 0.0235], [0.0034, yc - 0.019], [0.0045, yc - 0.0185], [0.0045, yc - 0.015], [0, yc - 0.015]], 'chrome', { seg: 18 }),
    );
    api.part('18', at(group(bouchon, conique, cartouche), [0, 0, 0], X), [0, 0, 0.07], { labelAt: [0, 0.008, 0] });
  }

  // 19 — joint torique sous l'embase du bouchon.
  api.part('19', at(joint(api, 0.0094, 0.0016, [0, -0.0009, 0]), [0, 0, 0], X), [0, 0, 0.035]);

  return { view: { dir: [1, 0.5, 0.8] } };
}
