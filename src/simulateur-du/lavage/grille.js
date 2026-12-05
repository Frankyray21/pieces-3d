// grille.js — petits calculs sur la grille de la zone lavée (aucune dépendance) : cases que couvre un triangle,
// poches fermées par un obstacle. Essais : scripts/check-lavage.mjs.

/** Cases d'une grille { x0, z0, pas, nx, nz } dont le centre tombe dans le triangle vu de dessus : f(case, w0, w1, w2). */
export function casesDuTriangle(G, ax, az, bx, bz, cx, cz, f) {
  const { x0, z0, pas, nx, nz } = G;
  let i0 = Math.ceil((Math.min(ax, bx, cx) - x0) / pas - 0.5), i1 = Math.floor((Math.max(ax, bx, cx) - x0) / pas - 0.5);
  let j0 = Math.ceil((Math.min(az, bz, cz) - z0) / pas - 0.5), j1 = Math.floor((Math.max(az, bz, cz) - z0) / pas - 0.5);
  if (i0 < 0) i0 = 0; if (j0 < 0) j0 = 0; if (i1 > nx - 1) i1 = nx - 1; if (j1 > nz - 1) j1 = nz - 1;
  if (i0 > i1 || j0 > j1) return;
  const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(d) < 1e-12) return;
  const inv = 1 / d;
  for (let j = j0; j <= j1; j++) { const pz = z0 + (j + 0.5) * pas;
    for (let i = i0; i <= i1; i++) { const px = x0 + (i + 0.5) * pas;
      const w0 = ((bz - cz) * (px - cx) + (cx - bx) * (pz - cz)) * inv, w1 = ((cz - az) * (px - cx) + (ax - cx) * (pz - cz)) * inv, w2 = 1 - w0 - w1;
      if (w0 < -1e-4 || w1 < -1e-4 || w2 < -1e-4) continue;
      f(j * nx + i, w0, w1, w2);
    } }
}

/**
 * Poches fermées. m : masque des obstacles (1 : occupé), une valeur par case. Les cases libres qu'aucun chemin ne relie
 * au bord de la zone (le dedans d'une pièce posée au sol, comme l'entonnoir du pied du mât) deviennent des obstacles :
 * les cuttings du forage retombent alors autour, là où on les voit. Le tour de la zone est toujours un mur.
 */
export function fermePoches(m, nx, nz) {
  const pile = new Int32Array(nx * nz); let n = 0;
  const pousse = (k) => { if (m[k] === 0) { m[k] = 2; pile[n++] = k; } };
  for (let i = 1; i < nx - 1; i++) { pousse(nx + i); pousse((nz - 2) * nx + i); }
  for (let j = 1; j < nz - 1; j++) { pousse(j * nx + 1); pousse(j * nx + nx - 2); }
  while (n) {
    const k = pile[--n], i = k % nx, j = (k - i) / nx;
    if (i > 1) pousse(k - 1); if (i < nx - 2) pousse(k + 1); if (j > 1) pousse(k - nx); if (j < nz - 2) pousse(k + nx);
  }
  for (let k = 0; k < m.length; k++) m[k] = m[k] === 2 ? 0 : 1;
  return m;
}
