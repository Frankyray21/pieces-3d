// P159 — Modification du filtre de retour 216-0223 (manuel 2011076, pages 134 et 135).
// Filtre de retour immergé, monté sur le dessus du réservoir 628-3848 (P157) : tête ronde peinte au-dessus
// du couvercle, cuve et élément filtrant dans l'huile, tige de retour 216-0330 tenue par un collier, coupée en
// sifflet au bout (dessin), manomètre de colmatage vissé sur le couvercle de la tête.
// Repère : origine au centre de la face d'appui de la bride (dessous de la bride, posée sur la tôle du dessus du
// réservoir), y vers le haut, orifice d'entrée latéral vers +x.
// Cotes : échelle du dessin, bride Ø 200 mm d'après la vue de dessus de 628-3848 (cuve de 0,74 m de long) :
// tête Ø 164 × 100 mm, cuve Ø 130 × 165 mm, tige Ø 62 × 220 mm, hauteur hors tout ≈ 0,52 m. Tout est estimé
// à l'échelle du dessin (aucune cote imprimée).

/** Tube creux coupé en biseau au bout bas (pente dy/dx), axe y, haut à y = 0. */
export function tubeBiseau(api, rO, rI, L, pente, mat) {
  const { THREE, S } = api;
  const fais = (r, inv) => {
    const g = new THREE.CylinderGeometry(r, r, L, 32, 4, true);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) - L / 2; // de 0 à -L
      // Le bas est relevé côté +x : coupe oblique.
      const t = (-y) / L;
      p.setY(i, y + t * (p.getX(i) + r) * pente * 0.5);
    }
    g.computeVertexNormals();
    if (inv) {
      const idx = g.index.array;
      for (let i = 0; i < idx.length; i += 3) { const k = idx[i]; idx[i] = idx[i + 2]; idx[i + 2] = k; }
      const n = g.attributes.normal.array;
      for (let i = 0; i < n.length; i++) n[i] = -n[i];
    }
    return g;
  };
  const ext = S.cyl(rO, L, mat, { open: true });
  ext.children[0].geometry = fais(rO, false);
  const int = S.cyl(rI, L, mat, { open: true });
  int.children[0].geometry = fais(rI, true);
  const g = S.group(ext, int);
  g.userData.hasInterior = true;
  return g;
}

/** Filtre de retour complet (forme de secours pour les parents) : tête, cuve, tige. */
export function filtreRetourSimple(api) {
  const { S } = api;
  return S.group(
    S.at(S.cyl(0.08, 0.09, 'red', { axis: 'y' }), [0, 0.055, 0]),
    S.at(S.cyl(0.1, 0.012, 'red', { axis: 'y' }), [0, 0.006, 0]),
    S.at(S.cyl(0.065, 0.165, 'black', { axis: 'y' }), [0, -0.09, 0]),
    S.at(S.cyl(0.031, 0.22, 'steel', { axis: 'y' }), [0, -0.28, 0]),
  );
}

export default function P159(api) {
  const { S } = api;
  const { at, group, box, cyl, ring, lathe, merged } = S;

  // 1 — filtre hydraulique 1006353 : bride ronde (4 trous de fixation), tête moulée à bossage d'entrée,
  // couvercle vissé (4 vis), cuve noire immergée sous la bride.
  {
    const g = group();
    // Bride Ø 200 × 12 avec 4 trous Ø 10 sur Ø 170 (vis 3/8 de 628-3848).
    const trous = [0, 1, 2, 3].map((k) => { const a = Math.PI / 4 + (k * Math.PI) / 2; return [Math.cos(a) * 0.085, Math.sin(a) * 0.085, 0.0055]; });
    g.add(at(S.extrude(S_cercle(0.1, 40), 0.012, 'red', { holes: trous, bevel: 0.0015 }), [0, 0.006, 0], [Math.PI / 2, 0, 0]));
    // Corps de la tête : fût moulé rond (vue de dessus de 628-3848 et photo : tête ronde peinte en rouge comme le
    // réservoir), bossage d'entrée Ø 70 vers +x (orifice SAE 1-1/2), couvercle à collerette tenu par 6 vis.
    g.add(at(lathe([[0, 0.012], [0.078, 0.012], [0.078, 0.02], [0.07, 0.026], [0.07, 0.07], [0.082, 0.072], [0.082, 0.082], [0, 0.082]], 'red', { seg: 40 }), [0, 0, 0]));
    g.add(at(lathe([[0, 0], [0.036, 0], [0.036, 0.05], [0.032, 0.056], [0.024, 0.056], [0.024, 0.04], [0, 0.04]], 'red', { axis: 'x', seg: 28 }), [0.045, 0.045, 0]));
    for (let k = 0; k < 4; k++) {
      const a = Math.PI / 4 + (k * Math.PI) / 2;
      g.add(at(box(0.012, 0.05, 0.03, 'red', { r: 0.004 }), [Math.cos(a) * 0.072, 0.045, Math.sin(a) * 0.072], [0, -a, 0]));
    }
    g.add(at(lathe([[0, 0.082], [0.08, 0.082], [0.08, 0.094], [0.06, 0.1], [0, 0.1]], 'red', { seg: 40 }), [0, 0, 0]));
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3 + Math.PI / 6;
      g.add(S.bolt(0.008, 0.03, 'zinc', { pos: [Math.cos(a) * 0.072, 0.094, Math.sin(a) * 0.072] }));
    }
    // Bossage du manomètre au centre du couvercle.
    g.add(at(cyl(0.016, 0.01, 'red'), [0, 0.104, 0]));
    // Cuve immergée (tube noir, collerette, fond embouti percé pour la tige).
    g.add(at(S.shell(0.065, 0.061, 0.16, 'black', { seg: 36 }), [0, -0.085, 0]));
    g.add(at(ring(0.07, 0.06, 0.01, 'black'), [0, -0.005, 0]));
    g.add(at(lathe([[0.035, -0.003], [0.058, -0.003], [0.065, 0.006], [0.061, 0.006], [0.056, 0.002], [0.035, 0.002]], 'black', { seg: 36 }), [0, -0.168, 0]));
    g.add(at(cyl(0.036, 0.02, 'black'), [0, -0.178, 0]));
    api.part('1', g, [0, 0.12, 0]);
  }

  // 4 — élément filtrant 1006355 (REF) : plissé crème entre deux flasques, dans la cuve.
  {
    const g = group();
    const pl = [];
    for (let k = 0; k < 40; k++) {
      const a = (k / 40) * Math.PI * 2;
      pl.push(at(box(0.012, 0.13, 0.0025, 'cream'), [Math.cos(a) * 0.046, 0, Math.sin(a) * 0.046], [0, -a, 0]));
    }
    g.add(merged(pl, 'cream'));
    g.add(at(S.shell(0.04, 0.036, 0.13, 'zinc', { seg: 24 }), [0, 0, 0]));
    for (const y of [-0.068, 0.068]) g.add(at(ring(0.057, 0.03, 0.006, 'zinc'), [0, y, 0]));
    api.part('4', at(g, [0, -0.088, 0]), [0.25, 0.05, 0], { labelAt: [0.05, 0, 0] });
  }

  // 2 — tige de retour 216-0330 : tube Ø 62 emmanché sous la cuve, coupé en sifflet à 45° (dessin).
  {
    const L = 0.22;
    const t = tubeBiseau(api, 0.031, 0.027, L, 1.6, 'steel');
    api.part('2', at(t, [0, -0.17, 0]), [0, -0.25, 0]);
  }

  // 3 — collier de serrage 1001139 : bande inox à fentes, vis sans fin sur le côté (dessin).
  {
    const g = group(at(ring(0.0345, 0.031, 0.013, 'chrome', { seg: 36 }), [0, 0, 0]));
    const fentes = [];
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 1.7 + 0.5;
      fentes.push(at(box(0.0012, 0.008, 0.003, 'darkSteel'), [Math.cos(a) * 0.0347, 0, Math.sin(a) * 0.0347], [0, -a, 0]));
    }
    g.add(merged(fentes, 'darkSteel'));
    g.add(box(0.014, 0.016, 0.016, 'chrome', { r: 0.002, pos: [0.04, 0, 0] }));
    g.add(at(S.nut(0.008, 0.006, 'chrome', { axis: 'z' }), [0.04, 0, 0.011]));
    api.part('3', at(g, [0, -0.197, 0]), [0.15, -0.1, 0]);
  }

  // 5 — manomètre de colmatage 1003056 (REF), vissé au centre du couvercle, cadran vers +x (dessin).
  api.part('5', at(S.gauge(0.025, { axis: 'x' }), [0, 0.109 + 0.025 * 1.4, 0]), [0, 0.15, 0]);

  return { view: { dir: [1, 0.35, 0.9] } };
}

/** Contour circulaire [x, y] (n points). */
function S_cercle(r, n) {
  const out = [];
  for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; out.push([Math.cos(a) * r, Math.sin(a) * r]); }
  return out;
}
