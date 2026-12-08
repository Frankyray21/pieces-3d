// P107 — Section d'entrée du distributeur 157B5301 (couvercle d'entrée PVP, manuel 2011076, pages 82 et 83),
// en bout d'empilage côté +x du distributeur de commande 1007088 (P101).
// Repère du distributeur (voir P109.js) : la section occupe x = 0,024 à 0,073 (49 mm à l'échelle de la page 76),
// y = ±0,055, z = ±0,054 ; le parent l'insère sans déplacement.
// Dessin de la page 82 : corps (5) à face extérieure marquée « T », « P », « LS » en relief ; orifices P et T
// sur la face +z, fermés par deux bouchons (8) ; limiteur de pression pilote dans un alésage de la face +z :
// filtre (14), siège (15), poussoir (16), ressort (17), joint (18), vis de réglage (19, six-pans de 6) et
// bouchon plastique (20) ; flancs ±y : deux bouchons six-pans de 6 (3, 3,5 daNm) sur leurs bagues (4), et
// gicleur M6 (6, six-pans de 2,5) sous le bouchon du flanc −y ; compensateur d'entrée (1 : ressort, tiroir,
// vis, joint, bouchon, et douille de passage dessinée avec le même repère) sous le capuchon plastique (2) du
// flanc +y. Non dessinés à la page 82 et posés par estimation : limiteur de pression principal (26) dans le
// flanc −y, vis-bouchon (23) et sa bague à lèvre (22) sur la face extérieure.
// Cotes : orifices P / T 1 1/16-12 UN (Ø 27, SAE n° 12) à ±36 mm ; le reste est estimé à l'échelle du dessin.
// Hors tout ≈ 0,05 × 0,15 × 0,13 m (bouchons et limiteur compris).
import { PVG, corps, bouchon, bouchonPlastique, joint, ressortY } from './P109.js';

export default function P107(api) {
  const { S } = api;
  const { at, group, box, cyl, lathe, ring, merged } = S;
  const { L, D, ti, xi } = PVG;
  const yP = 0.036, rP = 0.0135; // orifices P (+y) et T (−y)
  const xr = xi + 0.012, yr = 0.0, rr = 0.0045; // alésage du limiteur pilote (face +z)
  const zPl = 0.02, zC = -0.03; // bouchons 3 et compensateur / limiteur principal (flancs ±y)
  const xo = xi + ti / 2; // face extérieure

  // 5 — corps : orifices et alésages, portée d'étanchéité côté empilage, panneaux et lettres en relief.
  {
    const g = group(at(corps(api, {
      t: ti,
      faces: [-1],
      trousZ: [{ x: 0, y: yP, r: rP, prof: 0.021 }, { x: 0, y: -yP, r: rP, prof: 0.021 }, { x: xr - xi, y: yr, r: rr, prof: 0.021 }],
      trousYp: [{ x: 0, z: zPl, r: 0.0062, prof: 0.014 }, { x: 0, z: zC, r: 0.0095, prof: 0.0155 }],
      trousYm: [{ x: 0, z: zPl, r: 0.0062, prof: 0.0155 }, { x: 0, z: zC, r: 0.0095, prof: 0.0155 }],
    }), [xi, 0, 0]));
    const relief = [];
    const trait = (y0, z0, y1, z1, w = 0.0013) => {
      const len = Math.hypot(y1 - y0, z1 - z0);
      relief.push(at(box(0.0008, w, len + w, PVG.fonte), [xo + 0.0004, (y0 + y1) / 2, (z0 + z1) / 2], [Math.atan2(-(y1 - y0), z1 - z0), 0, 0]));
    };
    // Panneaux en relief (cadres) : haut avec biseau côté P, bas avec biseau côté LS.
    const cadre = (pts) => pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; trait(p[0], p[1], q[0], q[1], 0.0022); });
    cadre([[-0.046, 0.046], [0.046, 0.046], [0.046, 0.016], [0.03, 0.002], [-0.046, 0.002]]);
    cadre([[-0.046, -0.004], [0.03, -0.004], [0.046, -0.018], [0.046, -0.046], [-0.046, -0.046]]);
    // Lettres (traits de 1,3 mm, hauteur 9 mm).
    const lettre = (segs, y, z) => segs.forEach(([a, b, c, d]) => trait(y + a, z + b, y + c, z + d));
    lettre([[-0.0035, 0.0045, 0.0035, 0.0045], [0, 0.0045, 0, -0.0045]], -0.034, 0.034); // T
    lettre([[-0.003, -0.0045, -0.003, 0.0045], [-0.003, 0.0045, 0.0025, 0.0045], [0.0025, 0.0045, 0.0025, 0], [-0.003, 0, 0.0025, 0]], 0.034, 0.024); // P
    lettre([[-0.003, 0.0045, -0.003, -0.0045], [-0.003, -0.0045, 0.002, -0.0045]], -0.04, -0.034); // L
    lettre([[0.0025, 0.0045, -0.0025, 0.0045], [-0.0025, 0.0045, -0.0025, 0], [-0.0025, 0, 0.0025, 0], [0.0025, 0, 0.0025, -0.0045], [0.0025, -0.0045, -0.0025, -0.0045]], -0.032, -0.034); // S
    g.add(merged(relief, PVG.fonte));
    // Lamages des orifices P / T.
    for (const y of [yP, -yP]) g.add(ring(rP + 0.003, rP, 0.0006, 'darkSteel', { axis: 'z', seg: 28, pos: [xi, y, D / 2 + 0.0003] }));
    api.part('5', g, [0, 0, 0]);
  }

  // 8 — bouchons des orifices P et T (×2).
  for (const y of [yP, -yP]) api.part('8', at(bouchonPlastique(api, rP * 0.97), [xi, y, D / 2], [Math.PI / 2, 0, 0]), [0, 0, 0.08]);

  // Limiteur pilote, de bas en haut dans l'alésage (face +z, z = D/2) : 14 à 20.
  {
    const z0 = D / 2;
    const P = (o) => at(o, [xr, yr, 0], [Math.PI / 2, 0, 0]); // construit selon +y = +z du corps
    // 14 — filtre : cartouche à tamis (anneaux d'acier et toile sombre).
    api.part('14', P(group(
      cyl(0.0034, 0.0075, 'darkSteel', { seg: 16, pos: [0, z0 - 0.0175, 0] }),
      ring(0.0038, 0.0022, 0.001, 'steel', { seg: 16, pos: [0, z0 - 0.0215, 0] }),
      ring(0.0038, 0.0022, 0.001, 'steel', { seg: 16, pos: [0, z0 - 0.0135, 0] }),
    )), [0, 0, 0.05]);
    // 15 — siège : douille à collerette, six-pans creux de 6.
    api.part('15', P(lathe([[0.0012, z0 - 0.013], [0.0042, z0 - 0.013], [0.0042, z0 - 0.0105], [0.0034, z0 - 0.0105], [0.0034, z0 - 0.009], [0.0012, z0 - 0.009], [0.0012, z0 - 0.013]], 'steel', { seg: 18 })), [0, 0, 0.065]);
    // 16 — poussoir à pointe conique.
    api.part('16', P(lathe([[0, z0 - 0.0094], [0.0012, z0 - 0.0094], [0.0026, z0 - 0.0082], [0.0026, z0 - 0.0072], [0, z0 - 0.0072]], 'chrome', { seg: 16 })), [0, 0, 0.078]);
    // 17 — ressort de tarage.
    api.part('17', P(ressortY(api, 0.0022, 0.0004, z0 - 0.0072, z0 - 0.0032, 6, 'steel')), [0, 0, 0.091]);
    // 19 — vis de réglage (six-pans creux de 6) ; 18 — son joint torique.
    api.part('19', P(group(
      lathe([[0, z0 - 0.0032], ...S.thread(rr * 0.98, z0 - 0.0032, z0 - 0.0006, { maxTurns: 3 }), [rr * 0.6, z0 - 0.0006], [0, z0 - 0.0006]], 'steel', { seg: 18 }),
      cyl(0.0017, 0.0003, 'blackOxide', { seg: 6, pos: [0, z0 - 0.0007, 0] }),
    )), [0, 0, 0.106]);
    api.part('18', P(joint(api, rr * 0.92, 0.0008, [0, z0 - 0.0026, 0])), [0, 0, 0.099]);
    // 20 — bouchon plastique qui coiffe la vis.
    api.part('20', P(lathe([[0, z0 - 0.002], [rr * 0.96, z0 - 0.002], [rr * 0.96, z0], [rr * 1.25, z0], [rr * 1.25, z0 + 0.0015], [rr * 1.1, z0 + 0.0022], [0, z0 + 0.0022]], 'plastic', { seg: 20 })), [0, 0, 0.12]);
  }

  // 3 — bouchons six-pans creux (×2) des flancs ±y ; 4 — leurs bagues d'étanchéité (×2).
  for (const s of [1, -1]) {
    const yf = s * L / 2;
    const rot = s > 0 ? null : [Math.PI, 0, 0];
    api.part('4', at(ring(0.0085, 0.0062, 0.0014, 'rubber', { seg: 24 }), [xi, yf + s * 0.0007, zPl]), [0, s * 0.03, 0]);
    api.part('3', at(bouchon(api, 0.0062, 0.0095, { h: 0.0045, rt: 0.0086, hex: 0.006 }), [xi, yf + s * 0.0014, zPl], rot), [0, s * 0.05, 0]);
  }
  // 6 — gicleur M6 (six-pans creux de 2,5) au fond de l'alésage du flanc −y.
  api.part('6', at(group(
    lathe([[0.0005, -0.006], [0.0028, -0.006], ...S.thread(0.003, -0.0055, 0, { maxTurns: 4 }).slice(1), [0.0005, 0], [0.0005, -0.006]], 'brass', { seg: 14 }),
    cyl(0.0012, 0.0003, 'blackOxide', { seg: 6, pos: [0, 0.0001, 0] }),
  ), [xi, -L / 2 + 0.014, zPl], [Math.PI, 0, 0]), [0, -0.075, 0]);

  // 1 — compensateur d'entrée (flanc +y, z = −0,030) : bouchon fendu, joint, vis d'orifice, tiroir à deux
  // portées, ressort ; douille de passage (même repère au dessin) dans la face d'empilage.
  {
    const y0 = L / 2;
    const g = group(
      at(bouchon(api, 0.0095, 0.008, { h: 0.004, rt: 0.0112, hex: 0.007 }), [xi, y0, zC]),
      joint(api, 0.0088, 0.0016, [xi, y0 - 0.0009, zC]),
      at(lathe([[0, -0.006], ...S.thread(0.0028, -0.006, 0, { maxTurns: 4 }), [0, 0]], 'steel', { seg: 12 }), [xi, y0 - 0.009, zC]),
      at(lathe([[0, -0.034], [0.0062, -0.034], [0.0068, -0.033], [0.0068, -0.024], [0.0052, -0.023], [0.0052, -0.019], [0.0068, -0.018], [0.0068, -0.012], [0.0058, -0.011], [0.0058, -0.009], [0, -0.009]], 'chrome', { seg: 20 }), [xi, y0, zC]),
      ressortY(api, 0.0058, 0.0009, y0 - 0.058, y0 - 0.034, 8, 'steel', [xi, 0, zC]),
      at(lathe([[0.0024, -0.011], [0.0034, -0.011], [0.0038, -0.0102], [0.0038, 0.0102], [0.0034, 0.011], [0.0024, 0.011], [0.0024, -0.011]], 'steel', { seg: 18, axis: 'x' }), [0.024, 0.028, -0.012]),
    );
    api.part('1', g, [0, 0.06, -0.03], { labelAt: [xi, y0 - 0.03, zC] });
  }
  // 2 — capuchon plastique à croisillon sur le bouchon du compensateur.
  api.part('2', at(group(
    lathe([[0, 0], [0.0118, 0], [0.0118, 0.0035], [0.0105, 0.0045], [0, 0.0045]], 'plastic', { seg: 28 }),
    ...[0, Math.PI / 2].map((a) => at(box(0.016, 0.0008, 0.0018, 'rubber'), [0, 0.0046, 0], [0, a, 0])),
  ), [xi, L / 2 + 0.004, zC]), [0, 0.1, -0.03]);

  // 26 — limiteur de pression principal (cartouche six-pans, vis de tarage et contre-écrou) dans le flanc −y.
  {
    const g = group(
      lathe([[0, -0.014], ...S.thread(0.0095, -0.014, 0, { maxTurns: 6 }), [0.0115, 0], [0.0115, 0.002], [0, 0.002]], 'steel', { seg: 24 }),
      cyl(0.0127, 0.011, 'steel', { seg: 6, pos: [0, 0.0075, 0] }),
      lathe([[0, 0.013], ...S.thread(0.004, 0.013, 0.024, { maxTurns: 6, chamferBottom: false }), [0, 0.024]], 'zinc', { seg: 14 }),
      at(S.nut(0.01, 0.004, 'zinc'), [0, 0.016, 0]),
      cyl(0.0012, 0.0003, 'blackOxide', { seg: 6, pos: [0, 0.0241, 0] }),
    );
    api.part('26', at(g, [xi, -L / 2, zC], [Math.PI, 0, 0]), [0, -0.07, -0.02]);
  }

  // 23 — vis-bouchon de la face extérieure ; 22 — sa bague à lèvre (rondelle acier et lèvre caoutchouc).
  {
    const y = 0.022, z = -0.036;
    api.part('22', group(
      at(ring(0.0072, 0.0044, 0.0012, 'steel', { axis: 'x', seg: 24 }), [xo + 0.0006, y, z]),
      at(ring(0.0047, 0.0039, 0.0013, 'rubber', { axis: 'x', seg: 20 }), [xo + 0.0006, y, z]),
    ), [0.03, 0, 0]);
    api.part('23', at(bouchon(api, 0.004, 0.007, { h: 0.004, rt: 0.006, hex: 0.004 }), [xo + 0.0012, y, z], [0, 0, -Math.PI / 2]), [0.05, 0, 0]);
  }

  return { view: { dir: [1, 0.8, 0.9] } };
}
