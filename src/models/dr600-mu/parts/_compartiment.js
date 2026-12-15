// Assistants du compartiment moteur (P003), de la pompe à eau (P004) et du pied d'écran (P027) de la DR600-MU.
// Tout est en mètres ; les fonctions reçoivent api.S (bibliothèque de formes).

/** Boîte donnée par deux coins opposés [x, y, z]. */
export function bx(S, a, b, mat = 'yellow', r = 0) {
  return S.box(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), Math.abs(b[2] - a[2]), mat, {
    r, pos: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
  });
}

/** Rectangle [x0, y0, x1, y1] en polygone. */
export const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/** Tôle dans un plan z = cste : contour [[x, y]…], épaisseur t centrée sur z ; trous ronds ou polygones. */
export function toleZ(S, outline, t, z, mat = 'yellow', holes = []) {
  return S.at(S.extrude(outline, t, mat, { holes }), [0, 0, z]);
}

/** Tôle dans un plan x = cste : contour [[z, y]…], épaisseur t centrée sur x. */
export function toleX(S, outline, t, x, mat = 'yellow', holes = []) {
  const m = ([z, y]) => [-z, y];
  return S.at(S.extrude(outline.map(m), t, mat, { holes: holes.map((h) => (Array.isArray(h[0]) ? h.map(m) : [-h[0], h[1], h[2]])) }), [x, 0, 0], [0, Math.PI / 2, 0]);
}

/** Tôle horizontale : contour [[x, z]…], dessus à y, épaisseur t vers le bas. */
export function toleY(S, outline, t, y, mat = 'yellow', holes = []) {
  return S.at(S.extrude(outline, t, mat, { holes }), [0, y - t / 2, 0], [Math.PI / 2, 0, 0]);
}

/**
 * Grillage à mailles carrées dans le plan z = cste (fils de section e), zone [x0, y0, x1, y1], pas p.
 * Un seul maillage : le pas du dessin (≈ 25 mm) est élargi pour rester léger [estimé].
 */
export function grillage(S, [x0, y0, x1, y1], p, z, mat = 'black', e = 0.004) {
  const bars = [];
  const nx = Math.max(1, Math.round((x1 - x0) / p)), ny = Math.max(1, Math.round((y1 - y0) / p));
  for (let i = 1; i < nx; i++) bars.push(S.box(e, y1 - y0, e, mat, { pos: [x0 + ((x1 - x0) * i) / nx, (y0 + y1) / 2, z] }));
  for (let j = 1; j < ny; j++) bars.push(S.box(x1 - x0, e, e, mat, { pos: [(x0 + x1) / 2, y0 + ((y1 - y0) * j) / ny, z] }));
  return S.merged(bars, mat);
}

/** Panneau de côté : cadre de tôle (contour, ouverture en retrait de `bord`) dans le plan z, grillagé ou non. */
export function panneauCote(S, outline, z, { bord = 0.045, t = 0.004, grille = true, pas = 0.04, plein = false } = {}) {
  const xs = outline.map((p) => p[0]), ys = outline.map((p) => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  // Ouverture : contour rétréci vers son centre (suffisant pour des contours convexes).
  const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
  const inner = outline.map(([x, y]) => [cx + (x - cx) * (1 - (2 * bord) / w), cy + (y - cy) * (1 - (2 * bord) / h)]);
  const g = S.group(toleZ(S, outline, t, z, 'yellow', plein ? [] : [inner]));
  if (grille && !plein) {
    // Grillage sur le rectangle englobant de l'ouverture, coupé aux coins par le cadre (léger débord caché derrière).
    const ix = inner.map((p) => p[0]), iy = inner.map((p) => p[1]);
    g.add(grillage(S, [Math.min(...ix), Math.min(...iy), Math.max(...ix), Math.max(...iy)], pas, z - Math.sign(z) * 0.004));
  }
  return g;
}
