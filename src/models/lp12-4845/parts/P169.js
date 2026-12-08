// P169 — Pompe à graisse, section B 1011156-B (manuel 2011076, pages 144 à 147) : éclaté de la pompe de
// graissage centralisé électrique 24 V à réservoir de 8 L (type Lincoln QuickLub 203).
// Repère du composant (commun à P165 et P167) : origine au centre de la face de fixation (dos de la bride du
// carter 16, plan z = 0), y vers le haut = axe du réservoir, z vers l'avant de la pompe (face du dessin), x vers
// la droite du dessin (côté de l'élément de pompage). Axe du réservoir à z = 0,147 m.
// Cotes hors tout (pompe seule) : 0,26 × 0,57 × 0,26 m (x × y × z), du bas du flexible 30 au couvercle 38.
// Estimé à l'échelle des vues de face des pages 140 à 144 (réservoir Ø 230 mm ≈ 370 points) : réservoir
// Ø 230 × 240 mm (8 L), couvercle Ø 208, carter 220 × 145 mm, bride 230 × 150 × 12 mm à quatre trous,
// moteur Ø 60 × 75 mm couché dans le carter, arbre vertical Ø 12. Visserie et joints : proportions du dessin.
// Les lignes « part of Kit » sont dessinées à leur place ; 46 (élément de pompage, ensemble) est le corps
// vissé dans le carter, 32 son piston et son ressort, 31 le clapet de sortie, 33 le joint.
import * as THREE from 'three';

/** Cotes de la pompe (m) dans son repère, pour P167, P165 et P163. */
export const POMPE = {
  Zc: 0.147, // axe du réservoir
  yB: -0.072, // dessous du carter
  yH: 0.072, // dessus du carter
  yE: 0.045, // axe de l'élément de pompage (sortie à droite)
  xT: 0.146, // té du manomètre (P167)
  xS: 0.19, // colonne de sortie : clapet de surpression 34, union 6, filtre 7
  ySortie: -0.102, // bout du filtre en ligne 7 (raccord 9 de P163)
};

// Réservoir en plastique transparent (on voit la palette et la pile de l'arbre au travers).
export const CRISTAL = new THREE.MeshPhysicalMaterial({
  color: 0xeef4f6, metalness: 0, roughness: 0.12, transparent: true, opacity: 0.28, depthWrite: false,
  clearcoat: 1, clearcoatRoughness: 0.05, side: THREE.DoubleSide,
});
CRISTAL.name = 'lp12-cristal';

/** Décalage vers l'intérieur d'un contour convexe [[x, y]...] de la distance d. */
export function retrait(pts, d) {
  const n = pts.length;
  const cx = pts.reduce((s, p) => s + p[0], 0) / n, cy = pts.reduce((s, p) => s + p[1], 0) / n;
  const lignes = pts.map((a, i) => {
    const b = pts[(i + 1) % n];
    let nx = b[1] - a[1], ny = a[0] - b[0];
    const l = Math.hypot(nx, ny);
    nx /= l; ny /= l;
    if ((cx - a[0]) * nx + (cy - a[1]) * ny < 0) { nx = -nx; ny = -ny; }
    return { p: [a[0] + nx * d, a[1] + ny * d], u: [b[0] - a[0], b[1] - a[1]] };
  });
  return lignes.map((L, i) => {
    const M = lignes[(i - 1 + n) % n];
    // Intersection de M et L.
    const det = M.u[0] * -L.u[1] - M.u[1] * -L.u[0];
    const t = ((L.p[0] - M.p[0]) * -L.u[1] - (L.p[1] - M.p[1]) * -L.u[0]) / det;
    return [M.p[0] + M.u[0] * t, M.p[1] + M.u[1] * t];
  });
}

/** Cercle polygonal [[x, y]...] de rayon r centré en (cx, cy). */
export const cercle = (cx, cy, r, n = 40) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos((i / n) * Math.PI * 2), cy + r * Math.sin((i / n) * Math.PI * 2)]);

/** Dalle horizontale : contour en plan [[x, z]...], de y0 à y1 (trous ronds [x, z, r] ou contours). */
export function dalle(api, pts, y0, y1, mat, holes = []) {
  const { S } = api;
  return S.at(S.extrude(pts, y1 - y0, mat, { holes }), [0, (y0 + y1) / 2, 0], [Math.PI / 2, 0, 0]);
}

/** Graisseur droit 1/8 NPT (zerk) le long de +y, filet sous y = 0. */
export function graisseur(api, mat = 'zinc') {
  const { S } = api;
  return S.group(
    S.lathe([[0, -0.007], ...S.thread(0.0042, -0.007, 0, { maxTurns: 3 }), [0, 0]], mat, { seg: 12 }),
    S.at(S.nut(0.011, 0.006, mat), [0, 0.003, 0]),
    S.lathe([[0, 0.006], [0.0028, 0.006], [0.0028, 0.011], [0.0034, 0.012], [0.0036, 0.0145], [0.0026, 0.0165], [0, 0.0168]], mat, { seg: 14 }),
  );
}

/** Bouchon six-pans à collerette (af surplat) le long de +y, filet sous y = 0. */
export function bouchon(api, af, mat = 'zinc') {
  const { S } = api;
  return S.group(
    S.lathe([[0, -af * 0.5], ...S.thread(af * 0.36, -af * 0.5, 0, { maxTurns: 4 }), [0, 0]], mat, { seg: 14 }),
    S.lathe([[0, 0], [af * 0.6, 0], [af * 0.6, af * 0.1], [0, af * 0.1]], mat, { seg: 20 }),
    S.at(S.cyl(af / 2 / Math.cos(Math.PI / 6), af * 0.4, mat, { seg: 6 }), [0, af * 0.3, 0]),
  );
}

/** Orientation d'un objet construit le long de +y vers la direction d [x, y, z]. */
export function vers(api, obj, d, pos) {
  const g = api.S.group(obj);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...d).normalize());
  if (pos) g.position.set(...pos);
  return g;
}

export default function P169(api) {
  const { S } = api;
  const { at, group, box, cyl, ring, lathe, torus, merged } = S;
  const { Zc, yB, yH, yE, xS } = POMPE;
  const PI = Math.PI;
  const C = (x, y, z = 0) => [x, y, Zc + z]; // point relatif à l'axe du réservoir

  // ---------------------------------------------------------------- 16 — carter de pompe
  // Contour en plan (x, z) : corps à pans coupés vers l'avant, prolongé vers la bride de fixation (dos, z = 0).
  const contour = [[-0.11, 0.012], [0.11, 0.012], [0.11, Zc + 0.03], [0.075, Zc + 0.1], [-0.075, Zc + 0.1], [-0.11, Zc + 0.03]];
  const yDeck = 0.06;
  {
    const g = group();
    // Parois (carter creux, ouvert par-dessous, fermé par le couvercle 29) et pont supérieur percé au centre.
    g.add(dalle(api, contour, yB, yDeck, 'blackCast', [retrait(contour, 0.007)]));
    g.add(dalle(api, contour, yDeck, yH, 'blackCast', [[0, Zc, 0.03]]));
    // Bride de fixation : 230 × 150 × 12 mm, quatre trous Ø 9 (face de fixation à z = 0).
    const bride = S.extrude([[-0.115, -0.075], [0.115, -0.075], [0.115, 0.075], [-0.115, 0.075]], 0.012, 'blackCast',
      { holes: [[-0.095, -0.055, 0.0045], [0.095, -0.055, 0.0045], [-0.095, 0.055, 0.0045], [0.095, 0.055, 0.0045]], bevel: 0.001 });
    g.add(at(bride, [0, 0, 0.007]));
    // Goussets entre la bride et le corps (côtés du prolongement arrière).
    for (const s of [-1, 1]) g.add(at(S.extrude([[0, -0.06], [0.05, -0.06], [0, 0.06]], 0.008, 'blackCast'), [s * 0.08, 0, 0.012], [0, -PI / 2, 0]));
    // Cuvette supérieure (filet du raccord 41), nervures inclinées et moyeu de l'arbre.
    g.add(at(S.shell(0.1, 0.09, 0.024, 'blackCast'), C(0, yH + 0.0)));
    const nerv = [];
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * PI * 2;
      nerv.push(at(box(0.05, 0.012, 0.004, 'blackCast'), C(Math.cos(a) * 0.06, yH + 0.006, -Math.sin(a) * 0.06), [0.35, a, 0]));
    }
    nerv.push(at(S.shell(0.03, 0.02, 0.016, 'blackCast'), C(0, yH + 0.008)));
    g.add(merged(nerv, 'blackCast'));
    // Façade : cadre de la trappe de la carte (bouchon 21), bossages des orifices.
    for (const s of [-1, 1]) g.add(box(0.008, 0.09, 0.008, 'blackCast', { pos: C(s * 0.042, -0.02, 0.102) }));
    g.add(box(0.092, 0.008, 0.008, 'blackCast', { pos: C(0, -0.069, 0.102) }));
    g.add(at(cyl(0.016, 0.006, 'blackCast', { axis: 'z' }), C(-0.03, yE, 0.102)));
    g.add(at(cyl(0.012, 0.006, 'blackCast', { axis: 'z' }), C(0.03, yE, 0.102)));
    g.add(at(cyl(0.018, 0.006, 'blackCast', { axis: 'x' }), C(-0.112, yE, 0.01)));
    g.add(at(cyl(0.02, 0.008, 'blackCast', { axis: 'x' }), C(0.113, yE, 0)));
    g.add(at(cyl(0.022, 0.006, 'blackCast', { axis: 'x' }), C(-0.112, -0.02, -0.03)));
    api.part('16', g, [0, 0, 0]);
  }

  // ---------------------------------------------------------------- 29 — couvercle du carter (fond nervuré) et pieds
  const contourFond = retrait(contour, -0.004);
  {
    const g = group();
    g.add(dalle(api, contourFond, yB - 0.012, yB - 0.008, 'blackCast', [[0, Zc, 0.006]]));
    g.add(dalle(api, contourFond, yB - 0.008, yB, 'blackCast', [retrait(contourFond, 0.005)]));
    const nerv = [];
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * PI * 2 + 0.3;
      nerv.push(at(box(0.09, 0.007, 0.004, 'blackCast'), C(Math.cos(a) * 0.05, yB - 0.0045, -Math.sin(a) * 0.05), [0, a, 0]));
    }
    nerv.push(at(S.shell(0.014, 0.006, 0.008, 'blackCast'), C(0, yB - 0.0045)));
    // Pieds (vue de face : deux pieds sous l'avant, deux sous l'arrière).
    for (const [x, z] of [[-0.075, 0.06], [0.075, 0.06], [-0.075, -0.09], [0.075, -0.09]]) {
      nerv.push(box(0.024, 0.016, 0.022, 'blackCast', { pos: C(x, yB - 0.02, z) }));
    }
    g.add(merged(nerv, 'blackCast'));
    api.part('29', g, [0, -0.2, 0]);
  }
  // 23 — vis du couvercle (×10), têtes cylindriques par-dessous.
  {
    const pts = [];
    const o = retrait(contourFond, 0.0078);
    for (let i = 0; i < o.length; i++) {
      const a = o[i], b = o[(i + 1) % o.length];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n = L > 0.15 ? 3 : L > 0.06 ? 2 : 1;
      for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    }
    pts.slice(0, 10).forEach(([x, z]) => {
      api.part('23', at(S.bolt(0.005, 0.03, 'zinc', { axis: '-y', head: 'button' }), [x, yB - 0.012, z]), [0, -0.3, 0]);
    });
  }
  // 30 — flexible sous le couvercle (non vendu seul) : embout conique et petit tube.
  api.part('30', group(
    lathe([[0, -0.014], [0.0055, -0.014], [0.0055, -0.004], [0.008, 0], [0, 0]], 'plastic', { seg: 16, pos: C(0, yB - 0.012) }),
    at(cyl(0.0035, 0.075, 'plastic', { seg: 14 }), C(0, yB - 0.012 - 0.014 - 0.0375)),
  ), [0, -0.36, 0]);

  // ---------------------------------------------------------------- 28 — moteur 24 V et réducteur, arbre vertical
  {
    const g = group();
    const yR = -0.045;
    // Réducteur : boîtier rond sous l'axe, carter de la vis sans fin vers l'arrière.
    g.add(lathe([[0, -0.014], [0.042, -0.014], [0.045, -0.01], [0.045, 0.01], [0.04, 0.014], [0.012, 0.016], [0.012, 0.022], [0, 0.022]], 'castAlu', { seg: 32, pos: C(0, yR) }));
    g.add(at(cyl(0.016, 0.06, 'castAlu', { axis: 'z' }), C(0.03, yR - 0.004, -0.05)));
    // Moteur : carcasse Ø 60 couchée vers la bride, flasque et vis de fermeture.
    g.add(at(cyl(0.03, 0.075, 'darkSteel', { axis: 'z', seg: 32 }), C(0.03, yR - 0.004, -0.1)));
    g.add(at(cyl(0.031, 0.006, 'blackCast', { axis: 'z', seg: 32 }), C(0.03, yR - 0.004, -0.06)));
    g.add(at(cyl(0.012, 0.006, 'blackCast', { axis: 'z' }), C(0.03, yR - 0.004, -0.14)));
    // Arbre de sortie Ø 12 (pile des paliers, excentrique et palette) avec méplat.
    g.add(at(cyl(0.006, 0.2, 'steel', { seg: 16 }), C(0, yR + 0.022 + 0.1)));
    // Fils vers la fiche 35.
    g.add(S.tube([C(-0.035, yR, 0.02), C(-0.045, yR - 0.01, 0.04), C(-0.04, yR - 0.012, 0.06)], 0.0016, 'red'));
    g.add(S.tube([C(-0.035, yR + 0.004, 0.02), C(-0.047, yR - 0.006, 0.04), C(-0.042, yR - 0.008, 0.06)], 0.0016, 'black'));
    api.part('28', g, [0.05, -0.12, 0.12], { labelAt: C(0.03, -0.05, -0.1) });
  }
  // 35 — fiche du moteur ; 26 — clavette disque ; 27 — joint radial de l'arbre.
  api.part('35', box(0.012, 0.01, 0.014, 'white', { r: 0.002, pos: C(-0.041, -0.058, 0.064) }), [0, -0.12, 0.15]);
  {
    const demi = Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * PI; return [0.007 * Math.cos(a), -0.0055 * Math.sin(a)]; });
    api.part('26', at(S.extrude([[-0.007, 0.0015], [0.007, 0.0015], ...demi], 0.003, 'steel'), C(0.0055, 0.004), [0, PI / 2, 0]), [-0.08, 0, 0]);
  }
  api.part('27', ring(0.014, 0.006, 0.005, 'rubber', { pos: C(0, -0.02) }), [0, -0.02, 0.1]);

  // ---------------------------------------------------------------- pile de l'arbre (4 à 12) : paliers, plaque, excentrique
  const pile = (ref, obj, y) => api.part(ref, obj, [-0.32, (y - 0.08) * 3.2, 0]);
  pile('4', ring(0.012, 0.0065, 0.002, 'zinc', { pos: C(0, 0.122) }), 0.122);
  pile('5', ring(0.016, 0.0065, 0.003, 'steel', { pos: C(0, 0.117) }), 0.117);
  pile('6', S.bearing(0.019, 0.0065, 0.008, 'steel', { pos: C(0, 0.108) }), 0.108);
  pile('7', torus(0.097, 0.0022, 'rubber', { pos: C(0, 0.1) }), 0.1);
  {
    // 8 — plaque intermédiaire perforée (passage de la graisse) au fond du réservoir.
    const trous = [];
    for (const [r, n] of [[0.045, 12], [0.062, 16], [0.079, 20]]) for (let k = 0; k < n; k++) {
      const a = ((k + (n % 2 ? 0.5 : 0)) / n) * PI * 2;
      trous.push([Math.cos(a) * r, Zc + Math.sin(a) * r, 0.0055]);
    }
    trous.push([0, Zc, 0.0105]);
    const pl = group(dalle(api, cercle(0, Zc, 0.097, 48), 0.089, 0.097, 'darkSteel', trous));
    pl.add(at(S.shell(0.028, 0.0105, 0.012, 'darkSteel'), C(0, 0.093)));
    pile('8', pl, 0.093);
  }
  pile('7', torus(0.097, 0.0022, 'rubber', { pos: C(0, 0.0865) }), 0.0865);
  pile('9', ring(0.014, 0.0065, 0.001, 'steel', { pos: C(0, 0.081) }), 0.081);
  const circlip = (y) => {
    const g = group(S.at(S.lathe([[0.0105, -0.00075], [0.015, -0.00075], [0.015, 0.00075], [0.0105, 0.00075], [0.0105, -0.00075]], 'blackOxide', { seg: 24 }), C(0, y)));
    for (const s of [-1, 1]) g.add(at(ring(0.0022, 0.001, 0.0015, 'blackOxide'), C(s * 0.004, y, 0.016)));
    return g;
  };
  pile('10', circlip(0.0775), 0.0775);
  pile('11', ring(0.016, 0.0065, 0.009, 'steel', { pos: C(0, 0.069) }), 0.069);
  pile('10', circlip(0.0605), 0.0605);
  {
    // 12 — excentrique (came des pistons) : disque décalé de 4 mm sur l'arbre.
    const ex = group(at(cyl(0.02, 0.014, 'steel', { seg: 32 }), C(0.004, yE)));
    ex.add(at(cyl(0.011, 0.018, 'steel', { seg: 24 }), C(0, yE + 0.002)));
    pile('12', ex, yE);
  }
  pile('5', ring(0.016, 0.0065, 0.003, 'steel', { pos: C(0, 0.034) }), 0.034);

  // 13, 14, 15 — vis de la plaque intermédiaire (×3) avec rondelles et joints toriques.
  for (let k = 0; k < 3; k++) {
    const a = PI / 2 + (k / 3) * PI * 2;
    const x = Math.cos(a) * 0.07, z = Math.sin(a) * 0.07;
    api.part('13', at(S.bolt(0.005, 0.03, 'zinc', { head: 'button' }), C(x, 0.0995, z)), [0, 0.32, 0]);
    api.part('14', ring(0.0052, 0.0028, 0.001, 'zinc', { pos: C(x, 0.099, z) }), [0, 0.27, 0]);
    api.part('15', torus(0.0034, 0.0009, 'rubber', { pos: C(x, 0.0978, z) }), [0, 0.23, 0]);
  }

  // ---------------------------------------------------------------- réservoir, couvercle, palettes
  // 41 — raccord fileté du réservoir sur le carter ; 40 — joint torique.
  {
    const prof = [[0.101, yH], [0.12, yH], ...S.thread(0.122, yH + 0.003, yH + 0.03, { maxTurns: 7 }), [0.122, yH + 0.044], [0.101, yH + 0.044], [0.101, yH]];
    api.part('41', lathe(prof, 'plastic', { seg: 48, pos: C(0, 0) }), [0, 0.12, 0]);
    api.part('40', torus(0.114, 0.0028, 'rubber', { pos: C(0, yH + 0.045) }), [0, 0.17, 0]);
  }
  // 1 — réservoir transparent 8 L : bague inférieure, paroi Ø 230, épaulement et goulot fileté du couvercle.
  {
    const y0 = yH + 0.044;
    const prof = [[0.111, y0], [0.118, y0], [0.118, y0 + 0.018], [0.115, y0 + 0.022], [0.115, 0.33], [0.106, 0.341], [0.1, 0.343],
      ...S.thread(0.1, 0.344, 0.356, { maxTurns: 3 }), [0.096, 0.356], [0.096, 0.343], [0.111, 0.329], [0.111, y0]];
    const g = group(lathe(prof, CRISTAL, { seg: 64, pos: C(0, 0) }));
    // Repères de niveau mini / maxi gravés (traits sur la paroi avant).
    for (const y of [0.15, 0.31]) g.add(box(0.03, 0.002, 0.001, 'plastic', { pos: C(0, y, 0.1155) }));
    api.part('1', g, [0, 0.3, 0]);
  }
  // 2 — flexible (vertical, le long de la paroi avant gauche du réservoir).
  api.part('2', group(
    box(0.014, 0.11, 0.004, 'plastic', { r: 0.0015, pos: [0, 0, 0] }),
  ).translateX(-0.07).translateY(0.24).translateZ(Zc + 0.093).rotateY(-0.65), [-0.12, 0.2, 0.1]);
  // 3 — palette d'agitation : moyeu sur l'arbre, bras et raclette remontant le long de la paroi.
  {
    const g = group(at(cyl(0.012, 0.016, 'steel', { seg: 20 }), C(0, 0.132)));
    g.add(box(0.098, 0.005, 0.014, 'steel', { pos: C(0.055, 0.132) }));
    g.add(at(box(0.004, 0.17, 0.024, 'steel'), C(0.105, 0.215, 0.004), [0, 0.5, 0]));
    g.add(at(box(0.004, 0.06, 0.016, 'steel'), C(0.07, 0.16), [0, 0, -0.9]));
    api.part('3', g, [0, 0.18, 0]);
  }
  // 39 — palette fixe : lame suspendue sous le couvercle, coudée vers le bas.
  {
    const g = group(at(box(0.003, 0.15, 0.022, 'steel'), C(-0.04, 0.27, 0.01), [0, 0.4, 0]));
    g.add(at(box(0.003, 0.05, 0.022, 'steel'), C(-0.032, 0.18, 0.012), [0, 0.4, 0.25]));
    g.add(box(0.03, 0.003, 0.022, 'steel', { pos: C(-0.03, 0.345, 0.01) }));
    api.part('39', g, [0, 0.4, 0]);
  }
  // 38 — couvercle : jupe nervurée vissée sur le goulot, dessus à gorges concentriques et bouchon central.
  {
    const g = group(lathe([[0, 0.354], [0.104, 0.354], [0.104, 0.384], [0.1, 0.388], [0.07, 0.388], [0.068, 0.385], [0.05, 0.385], [0.048, 0.388],
      [0.016, 0.388], [0.016, 0.392], [0, 0.392]], 'plastic', { seg: 56, pos: C(0, 0) }));
    const n = [];
    for (let k = 0; k < 12; k++) { const a = (k / 12) * PI * 2; n.push(at(box(0.006, 0.028, 0.006, 'plastic'), C(Math.cos(a) * 0.106, 0.37, Math.sin(a) * 0.106), [0, -a, 0])); }
    g.add(merged(n, 'plastic'));
    api.part('38', g, [0, 0.5, 0]);
  }

  // ---------------------------------------------------------------- orifices du carter
  // 17 — bouchons de fermeture (×2) des orifices d'éléments inutilisés : façade et flanc gauche.
  api.part('17', vers(api, bouchon(api, 0.022, 'zinc'), [0, 0, 1], C(-0.03, yE, 0.105)), [0, 0, 0.12]);
  api.part('17', vers(api, bouchon(api, 0.022, 'zinc'), [-1, 0, 0], C(-0.115, yE, 0.01)), [-0.12, 0, 0]);
  // 24 — graisseur de remplissage en façade.
  api.part('24', vers(api, graisseur(api, 'zinc'), [0, 0, 1], C(0.03, yE, 0.105)), [0, 0, 0.14]);
  // 21 — bouchon d'étanchéité de la trappe de la carte (empreinte en croix) ; 42 — son joint torique.
  {
    const g = group(lathe([[0, 0], [0.021, 0], [0.023, 0.002], [0.023, 0.007], [0.02, 0.009], [0, 0.009]], 'plastic', { seg: 32, axis: 'z' }));
    for (const r of [0, PI / 2]) g.add(at(box(0.026, 0.004, 0.003, 'black'), [0, 0, 0.0095], [0, 0, r]));
    g.add(lathe([[0, -0.012], ...S.thread(0.018, -0.012, 0, { maxTurns: 4 }), [0, 0]], 'plastic', { seg: 24, axis: 'z' }));
    api.part('21', at(g, C(0, -0.025, 0.1)), [0, 0, 0.18]);
    api.part('42', torus(0.019, 0.0018, 'rubber', { axis: 'z', pos: C(0, -0.025, 0.1) }), [0, 0, 0.13]);
  }
  // 25 — carte de commande derrière la trappe : circuit vert, relais, composants, connecteur.
  {
    const g = group(box(0.075, 0.06, 0.0016, 'green', { pos: C(0, -0.02, 0.085) }));
    const c = [];
    for (const [x, y, w, h] of [[-0.024, 0.0, 0.012, 0.018], [-0.008, 0.0, 0.012, 0.018], [0.014, 0.005, 0.016, 0.01], [0.022, -0.02, 0.01, 0.01], [-0.02, -0.03, 0.02, 0.008]]) {
      c.push(box(w, h, 0.006, 'black', { pos: C(x, -0.02 + y, 0.088) }));
    }
    g.add(merged(c, 'black'));
    g.add(at(cyl(0.004, 0.008, 'lightGrey', { axis: 'z' }), C(0.02, -0.005, 0.089)));
    g.add(box(0.03, 0.008, 0.008, 'white', { pos: C(0.0, -0.047, 0.089) }));
    api.part('25', g, [-0.1, 0, 0.3]);
  }
  // 18 — cordon d'alimentation 3 fils : fiche coudée sur l'embase du flanc gauche, écrou moleté, câble vers le bas.
  {
    const p = C(-0.118, -0.02, -0.03);
    const g = group(at(cyl(0.014, 0.016, 'black', { axis: 'x', seg: 18 }), [p[0] - 0.008, p[1], p[2]]));
    const k = [];
    for (let i = 0; i < 14; i++) { const a = (i / 14) * PI * 2; k.push(box(0.014, 0.002, 0.002, 'black', { pos: [p[0] - 0.008, p[1] + Math.cos(a) * 0.0145, p[2] + Math.sin(a) * 0.0145] })); }
    g.add(merged(k, 'black'));
    g.add(box(0.022, 0.05, 0.024, 'black', { r: 0.004, pos: [p[0] - 0.027, p[1] - 0.012, p[2]] }));
    g.add(S.cable([[p[0] - 0.027, p[1] - 0.037, p[2]], [p[0] - 0.028, p[1] - 0.08, p[2]], [p[0] - 0.026, p[1] - 0.1, p[2] + 0.004]], 0.0035));
    for (const [dz, c] of [[-0.004, 'red'], [0, 'white'], [0.004, 'green']]) {
      g.add(S.tube([[p[0] - 0.026, p[1] - 0.104, p[2] + 0.004], [p[0] - 0.026, p[1] - 0.115, p[2] + 0.004 + dz * 0.6], [p[0] - 0.026, p[1] - 0.13, p[2] + 0.004 + dz * 1.8]], 0.0011, c));
    }
    api.part('18', g, [-0.2, 0, 0]);
  }

  // ---------------------------------------------------------------- élément de pompage et sortie (flanc droit)
  const xP = 0.113; // face de l'orifice d'élément
  // 33 — joint de l'élément.
  api.part('33', ring(0.012, 0.0075, 0.002, 'rubber', { axis: 'x', pos: C(xP + 0.001, yE) }), [0.12, 0, 0]);
  // 46 — élément de pompage (ensemble 1011156-28) : corps fileté, six-pans et douille vers l'excentrique.
  {
    const prof = [[0.004, 0.03], [0.0075, 0.03], [0.0075, xP - 0.006], [0.0092, xP - 0.005], [0.0092, xP], [0.0095, xP],
      [0.0095, 0.134], [0.006, 0.134], [0.006, 0.036], [0.004, 0.03]];
    const g = group(lathe(prof, 'steel', { axis: 'x', seg: 20, pos: C(0, yE) }));
    g.add(at(cyl(0.0138, 0.012, 'steel', { axis: 'x', seg: 6 }), C(xP + 0.009, yE)));
    g.add(at(cyl(0.0105, 0.006, 'steel', { axis: 'x', seg: 6 }), C(0.131, yE)));
    api.part('46', g, [0.16, 0, 0], { labelAt: C(xP + 0.009, yE + 0.012) });
  }
  // 32 — élément de pompage : piston poussé par l'excentrique et ressort de rappel.
  api.part('32', group(
    at(cyl(0.0035, 0.05, 'chrome', { axis: 'x', seg: 14 }), C(0.049, yE)),
    S.spring(0.0055, 0.0008, 0.04, 9, 'steel', { axis: 'x', pos: C(0.09, yE) }),
  ), [0.1, 0.05, 0]);
  // 31 — clapet de sortie : bille, ressort et siège dans la douille de l'élément.
  api.part('31', group(
    S.ball(0.0028, 'chrome', { pos: C(0.122, yE) }),
    S.spring(0.003, 0.0005, 0.008, 4, 'steel', { axis: 'x', pos: C(0.128, yE) }),
    ring(0.0055, 0.002, 0.002, 'brass', { axis: 'x', pos: C(0.1185, yE) }),
  ), [0.26, -0.06, 0]);
  // 22 — mamelon de sortie vers le té du manomètre (P167).
  api.part('22', group(
    at(cyl(0.008, 0.006, 'zinc', { axis: 'x', seg: 6 }), C(0.137, yE)),
    lathe([[0, 0.134], ...S.thread(0.0042, 0.134, 0.146, { maxTurns: 3 }), [0, 0.146]], 'zinc', { axis: 'x', seg: 12, pos: C(0, yE) }),
  ), [0.24, 0, 0]);
  // 34 — clapet de surpression : corps vertical, orifice latéral, chapeau de réglage coudé à levier.
  {
    const x = xS;
    const g = group(lathe([[0, 0.022], [0.0095, 0.022], [0.0105, 0.025], [0.0105, 0.064], [0.0095, 0.067], [0, 0.067]], 'brass', { seg: 20, pos: C(x, 0) }));
    g.add(at(cyl(0.0075, 0.018, 'brass', { axis: 'x', seg: 16 }), C(x - 0.014, yE)));
    g.add(at(cyl(0.012, 0.012, 'brass', { seg: 6 }), C(x, 0.074)));
    g.add(at(cyl(0.0105, 0.016, 'black', { seg: 18 }), C(x, 0.088)));
    g.add(at(box(0.032, 0.007, 0.012, 'red', { r: 0.003 }), C(x + 0.018, 0.09), [0, 0, -0.25]));
    api.part('34', g, [0.3, 0.04, 0]);
  }
  // 36 — capuchon de graisse sur l'orifice de contrôle du clapet (avant).
  api.part('36', group(
    at(cyl(0.006, 0.008, 'red', { axis: 'z', seg: 16 }), C(xS, 0.035, 0.014)),
    at(torus(0.0055, 0.0012, 'red', { axis: 'z' }), C(xS, 0.035, 0.0105)),
  ), [0.3, 0, 0.08]);
  // 37 — adaptateur du clapet : six-pans et queue filetée vers le bas (union 6 de P167).
  api.part('37', group(
    at(cyl(0.011, 0.01, 'zinc', { seg: 6 }), C(xS, 0.016)),
    lathe([[0, -0.004], ...S.thread(0.0055, -0.004, 0.011, { maxTurns: 3 }), [0, 0.011]], 'zinc', { seg: 12, pos: C(xS, 0) }),
  ), [0.3, -0.1, 0]);

  return { view: { dir: [0.75, 0.55, 1] } };
}
