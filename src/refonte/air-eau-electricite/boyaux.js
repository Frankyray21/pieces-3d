// Air comprimé (P01) et eau (P02) : boyaux couchés au sol, raccords à joint sphérique, whip checks. Un raccord se
// construit dans son repère : origine au bout du boyau, +Y vers le joint, Z à l'horizontale (oreilles, boulons couchés).
import { S, THREE, V, M, grp, boite, tour, souple, feuillard, torons, auSol } from './outils.js';
import { lignes } from './pose.js';
import { sol } from './paroi.js';

const IN = 0.0254;
export const R_BOYAU = { jaune: 1.42 * IN, hp: 1.5 * IN, tresse: 1.3 * IN, eau: 0.75 * IN };
/** Écart entre les deux bouts de boyau d'un raccord monté (taille 2 po ; le 1 po est à l'échelle 0,6). */
const JOINT = 0.112, K1 = 0.6;

/** Pose un raccord : bout du boyau p, sortie d (horizontale), roulis autour de l'axe. */
function cadre(o, p, d, roulis = 0) {
  const Yy = V(d).normalize(), Z = Math.abs(Yy.y) > 0.95 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0).cross(Yy).normalize(), X = Yy.clone().cross(Z).normalize(); Z.crossVectors(X, Yy);
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Yy, Z)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), roulis));
  o.position.copy(V(p));
  return o;
}
/** Profil plan (z, x) épaissi le long de l'axe Y du raccord. */
function traverse(pts, ep, y, m, opt = {}) {
  const e = S.extrude(pts, ep, M(m), opt);
  e.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)));
  e.position.y = y;
  return e;
}
const arc = (R, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const t = a + ((b - a) * i) / n; return [R * Math.cos(t), R * Math.sin(t)]; });

/** Tige à boyau et son collier à deux boulons, serré sur le bout du boyau (rayon r), taille k. */
function tige(r, k) {
  const g = new THREE.Group(), Ri = r - 0.0008 * k, Re = r + 0.0085 * k, E = 0.024 * k, t = 0.011 * k, j = 0.0022 * k;
  // Tige : bout visible entre le boyau et le raccord, collet où s'accrochent les doigts du collier.
  g.add(tour([[0, -0.012 * k], [0.026 * k, -0.012 * k], [0.026 * k, 0.001 * k], [0.0345 * k, 0.002 * k], [0.036 * k, 0.0035 * k], [0.036 * k, 0.0085 * k], [0.0345 * k, 0.01 * k], [0.0285 * k, 0.011 * k], [0.0285 * k, 0.03 * k], [0, 0.03 * k]], 'acierZinc', null, 'y', 40));
  // Deux coquilles de fonte.
  const b0 = Math.asin((j + t) / Re), bi = Math.asin(j / Ri);
  const demi = [[Re + E - 0.004 * k, j], [Re + E, j + 0.003 * k], [Re + E, j + t - 0.004 * k], [Re + E - 0.004 * k, j + t], ...arc(Re, b0, Math.PI - b0, 22), [-Re - E + 0.004 * k, j + t], [-Re - E, j + t - 0.004 * k], [-Re - E, j + 0.003 * k], [-Re - E + 0.004 * k, j], ...arc(Ri, Math.PI - bi, bi, 22)];
  for (const s of [1, -1]) {
    const c = grp(traverse(demi, 0.054 * k, -0.034 * k, 'fonteZinc'));
    // Nervures de la coquille et doigt qui coiffe le collet de la tige.
    for (const y of [-0.052, -0.034, -0.016]) c.add(traverse([...arc(Re + 0.0028 * k, 0.42, Math.PI - 0.42, 18), ...arc(Re - 0.001 * k, Math.PI - 0.42, 0.42, 18)], 0.006 * k, y * k, 'fonteZinc'));
    c.add(traverse([...arc(Re, 1.2, Math.PI - 1.2, 8), ...arc(0.0368 * k, Math.PI - 1.2, 1.2, 8)], 0.022 * k, 0.002 * k, 'fonteZinc'));
    c.add(traverse([...arc(Re, 1.2, Math.PI - 1.2, 8), ...arc(0.0292 * k, Math.PI - 1.2, 1.2, 8)], 0.0045 * k, 0.0128 * k, 'fonteZinc'));
    if (s < 0) c.rotation.y = Math.PI;
    g.add(c);
  }
  // Boulons, couchés de part et d'autre : tête d'un côté, écrou et bout fileté de l'autre.
  for (const s of [1, -1]) {
    const b = grp(S.bolt(0.0095 * k, 0.046 * k, M('boulon'), { axis: 'x', washer: true, pos: [j + t, 0, 0] }), S.nut(0.0165 * k, 0.0085 * k, M('boulon'), { axis: 'x', pos: [-(j + t + 0.0045 * k), 0, 0] }));
    b.position.set(0, -0.034 * k, s * (Re + E * 0.5)); if (s < 0) b.rotation.z = Math.PI;
    g.add(b);
  }
  return g;
}
/** Écrou à oreilles (stem nut), bout femelle. */
function ecrou(k) {
  const g = new THREE.Group();
  g.add(tour([[0.0288, 0.0165], [0.036, 0.0165], [0.0405, 0.019], [0.0425, 0.024], [0.0465, 0.027], [0.0475, 0.031], [0.0475, 0.058], [0.0465, 0.061], [0.0485, 0.063], [0.0485, 0.070], [0.047, 0.072], [0.0405, 0.072], [0.0385, 0.070], [0.0385, 0.034], [0.0288, 0.026], [0.0288, 0.0165]].map(([a, b]) => [a * k, b * k]), 'fonteZinc', null, 'y', 48));
  for (const s of [1, -1]) {
    // Oreille à frapper : pied large, bout arrondi.
    const o = traverse([[0.043, -0.019], [0.052, -0.0145], [0.071, -0.0125], [0.0765, -0.0105], [0.079, -0.005], [0.079, 0.005], [0.0765, 0.0105], [0.071, 0.0125], [0.052, 0.0145], [0.043, 0.019]].map(([a, b]) => [a * k, b * k]), 0.026 * k, 0.0445 * k, 'fonteZinc', { bevel: 0.003 * k });
    const c = grp(o); if (s < 0) c.rotation.y = Math.PI; g.add(c);
  }
  return g;
}
/** Embout mâle (spud) : six-pans et filet qui entre dans l'écrou. */
function embout(k) {
  const g = new THREE.Group(), p = [[0, 0.036], [0.0355, 0.036]];
  for (let y = 0.037; y < 0.0665; y += 0.0042) p.push([0.0355, y], [0.0378, y + 0.0012], [0.0378, y + 0.0024], [0.0355, y + 0.0036]);
  p.push([0.0345, 0.0685], [0.028, 0.0685], [0.026, 0.0665], [0.026, 0.05], [0, 0.05]);
  g.add(S.cyl(0.0445 * k, 0.022 * k, M('fonteZinc'), { seg: 6, pos: [0, 0.025 * k, 0] }));
  g.add(tour([[0.0288, 0.0115], [0.038, 0.0115], [0.039, 0.0145], [0.0288, 0.0145], [0.0288, 0.0115]].map(([a, b]) => [a * k, b * k]), 'fonteZinc'));
  g.add(tour(p.map(([a, b]) => [a * k, b * k]), 'acierZinc', null, 'y', 40));
  return g;
}
/** Bouchon vissé dans un écrou libre ; capuchon vissé sur un embout libre (bouts débranchés). */
const bouchon = (k) => grp(
  tour([[0, 0.045], [0.0375, 0.045], [0.0382, 0.047], [0.0382, 0.0722], [0.0455, 0.0722], [0.0465, 0.0735], [0.0465, 0.079], [0.0455, 0.0803], [0.022, 0.0805], [0, 0.0805]].map(([a, b]) => [a * k, b * k]), 'bouchon', null, 'y', 40),
  boite(0.026 * k, 0.017 * k, 0.026 * k, 'bouchon', [0, 0.0885 * k, 0], 0.002 * k));
const capuchon = (k) => {
  const g = grp(tour([[0.0382, 0.0375], [0.0425, 0.0375], [0.0435, 0.039], [0.0435, 0.071], [0.0415, 0.0745], [0.036, 0.0765], [0, 0.0765], [0, 0.0715], [0.0382, 0.0715], [0.0382, 0.0375]].map(([a, b]) => [a * k, b * k]), 'bouchon', null, 'y', 40));
  const s = []; for (let i = 0; i < 24; i++) { const a = (i * Math.PI) / 12, b = S.box(0.003 * k, 0.026 * k, 0.0042 * k, M('bouchon'), { r: 0.001 * k }); b.position.set(0.0437 * k * Math.cos(a), 0.0555 * k, 0.0437 * k * Math.sin(a)); b.rotation.y = -a; s.push(b); }
  g.add(S.merged(s, M('bouchon')));
  return g;
};

/** Whip check par-dessus un raccord : boucles serrées sur les deux boyaux, ressorts sur les jambes, manchons sertis. */
function whipCheck(A, B, r, k, cote = 1) {
  // A, B : { p, d } centre du boyau sous la boucle, direction vers le raccord.
  const g = new THREE.Group(), rc = 0.0048 * k, R = [r + rc * 1.02, r + rc * 1.02], U = new THREE.Vector3(0, 1, 0), F = [];
  [A, B].forEach(({ p, d }, q) => {
    const T = d.clone().normalize(), up = U.clone().addScaledVector(T, -U.dot(T)).normalize(), W = T.clone().cross(up), Rq = R[q];
    const pt = (t, a, f = 1) => p.clone().addScaledVector(T, t * k).addScaledVector(up, Math.cos(a) * Rq * f).addScaledVector(W, Math.sin(a) * Rq * f);
    const f = pt(0.165, 0, 1.1).addScaledVector(U, 0.004 * k), jambe = (s) => { const a = pt(0.055, 0.62 * s, 1.03), b = f.clone().addScaledVector(W, s * rc * 1.05); return [b, b.clone().lerp(a, 0.33), b.clone().lerp(a, 0.66), a]; };
    const boucle = [];
    for (let i = 1; i <= 15; i++) { const a = 0.62 + ((2 * Math.PI - 1.24) * i) / 16; boucle.push(pt(0.055 * Math.max(0, Math.abs(i / 8 - 1) - 0.45) * 1.25, a)); }
    const j1 = jambe(1), j2 = jambe(-1);
    g.add(souple([...j1, ...boucle, ...[...j2].reverse()], rc, 'toron', { pas: 0.0045 * k, radial: 12, relief: torons(rc, 0.055 * k) }));
    for (const j of [j1, j2]) {
      const a = j[0].clone().lerp(j[3], 0.2), b = j[0].clone().lerp(j[3], 0.86), l = a.distanceTo(b);
      const c = S.spring(rc * 1.75, 0.0011 * k, l, 15, M('acierZinc'), { perTurn: 12, radial: 5 });
      const w = grp(c); new THREE.Box3().setFromObject(c); w.position.copy(a).lerp(b, 0.5); w.quaternion.setFromUnitVectors(U, b.clone().sub(a).normalize()); g.add(w);
    }
    // Manchon serti, écrasé.
    const mch = grp(tour([[0, -0.019 * k], [0.0088 * k, -0.019 * k], [0.0096 * k, -0.0175 * k], [0.0096 * k, 0.0175 * k], [0.0088 * k, 0.019 * k], [0, 0.019 * k]], 'acierZinc', null, 'y', 24));
    mch.scale.set(0.78, 1, 1.25);
    const dir = T.clone().addScaledVector(up, 0.12).normalize(), X = up.clone().addScaledVector(dir, -up.dot(dir)).normalize();
    mch.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, dir, X.clone().cross(dir))); mch.position.copy(f);
    g.add(mch);
    F.push({ f, dir });
  });
  // Brin principal : il passe par-dessus l'écrou, un peu de côté.
  const mil = F[0].f.clone().lerp(F[1].f, 0.5), ax = F[1].f.clone().sub(F[0].f).normalize(), W = ax.clone().cross(U).normalize();
  const haut = (A.p.y + B.p.y) / 2 + 0.0475 * k + rc;
  const som = mil.clone().setY(haut + 0.022 * k).addScaledVector(W, cote * 0.014 * k);
  const L = F[0].f.distanceTo(F[1].f);
  g.add(souple([F[0].f, F[0].f.clone().addScaledVector(F[0].dir, 0.03 * k), som.clone().addScaledVector(ax, -L * 0.24).setY(haut + 0.013 * k), som, som.clone().addScaledVector(ax, L * 0.24).setY(haut + 0.013 * k), F[1].f.clone().addScaledVector(F[1].dir, 0.03 * k), F[1].f], rc, 'toron', { pas: 0.0045 * k, radial: 12, relief: torons(rc, 0.055 * k) }));
  return g;
}

/** Virage doux de `amp` (1/m) centré en s0, demi-largeur l. */
const vir = (s0, l, amp) => (s) => (Math.abs(s - s0) < l ? amp * 0.5 * (1 + Math.cos((Math.PI * (s - s0)) / l)) : 0);
/** Ondulations de pose, irrégulières : trois longueurs sans commune mesure, plages plus ou moins droites. */
const onde = (g, a = 1) => (s) => a * (0.55 + 0.45 * Math.sin(0.83 * s + g * 2.3)) * (0.75 * Math.sin(3.9 * s + g * 1.7) + 0.55 * Math.sin(6.7 * s + g * 4.1) + 0.3 * Math.sin(10.3 * s + g * 0.6));
const somme = (...f) => (s) => f.reduce((t, g) => t + g(s), 0);

/**
 * Ligne de deux tronçons autour d'un raccord posé en c = [x, z], cap a. G, D : { r, m, L, kappa, base, tuile, bosses } à
 * gauche (−cap) et à droite. trait : tracés déjà faits { G, D } (pose.js), au lieu du sol plat. Rend les pièces, sans repère.
 */
function ligne(c, a, k, G, D, { cote = 1, trait = null } = {}) {
  const yA = 0.0492 * k, ax = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), O = new THREE.Vector3(c[0], yA, c[1]);
  const pG = O.clone().addScaledVector(ax, -(JOINT * k) / 2), pD = O.clone().addScaledVector(ax, (JOINT * k) / 2);
  const rc = 0.0048 * k, sB = 0.31 * k - (JOINT * k) / 2;
  const poseB = (q, p, cap) => auSol(p.toArray(), cap, q.L, q.r, q.kappa, { yBout: yA, droit: 0.075 * k + 0.02, bosses: [[sB, q.r + 2.1 * rc, 0.012], ...(q.bosses || [])] });
  const lG = trait ? trait.G : poseB(G, pG, a + Math.PI), lD = trait ? trait.D : poseB(D, pD, a);
  // Longueur engagée dans le collier comprise ; le tube va de gauche à droite, l'inscription vers l'avant.
  const bG = souple([...lG].reverse(), G.r, G.m, { tuile: G.tuile || 2, boue: [G.base, G.r * 1.7], graine: G.graine || 1, torsion: G.torsion ?? 1, film: G.film ?? 1, radial: G.radial || 28, pas: 0.022 }), bD = souple(lD, D.r, D.m, { tuile: D.tuile || 2, boue: [D.base, D.r * 1.7], graine: D.graine || 2, torsion: D.torsion ?? 1, film: D.film ?? 1, radial: D.radial || 28, pas: 0.022 });
  const fin = (l) => { const d = l.at(-1).clone().sub(l.at(-4)).normalize(); return { p: l.at(-1), d: Math.abs(d.y) < 0.4 ? d.setY(0).normalize() : d }; };
  const fG = fin(lG), fD = fin(lD), sous = (l) => { const i = Math.round(sB / (l[1].distanceTo(l[0]) || 0.02)); return { p: l[i], d: l[i - 1].clone().sub(l[i + 1]).normalize() }; };
  return {
    lG, lD, bG, bD, ax,
    tiges: [cadre(tige(G.r, k), fG.p, fG.d, 0.12), cadre(tige(G.r, k), pG, ax, -0.07), cadre(tige(D.r, k), pD, ax.clone().negate(), 0.05), cadre(tige(D.r, k), fD.p, fD.d, -0.1)],
    ecrous: [cadre(ecrou(k), pG, ax, 0.1), cadre(grp(ecrou(k), bouchon(k)), fD.p, fD.d, 0.16)],
    embouts: [cadre(embout(k), pD, ax.clone().negate(), 0.2), cadre(grp(embout(k), capuchon(k)), fG.p, fG.d, 0.3)],
    whip: whipCheck(sous(lG), sous(lD), Math.max(G.r, D.r), k, cote), sens: { G: fG.d, D: fD.d },
  };
}
const ec = (v, l, h = 0.05) => [v.x * l, h, v.z * l];
/** Boue de galerie sous les boyaux d'une page (décor, P01) : l'emprise des tracés et 35 cm autour. */
function solDes(L) {
  const b = new THREE.Box3().setFromPoints(L.flatMap(([p]) => p)), m = 0.42;
  return sol([b.min.x - m, b.max.x + m], [b.min.z - m, b.max.z + m], { talus: [], lignes: L, cailloux: 160, pas: 0.026, ep: 0.12, bords: 0.13 });
}

/** Air comprimé : ligne basse pression jaune, ligne haute pression après le boyau tressé 800 °F. */
export function P01(api, { mur = false } = {}) {
  const { jaune, hp, tresse } = R_BOYAU, T = mur ? lignes(R_BOYAU) : {}, pose = (n, c, a) => (mur ? [T[n].c, T[n].a] : [c, a]);
  const J = { r: jaune, m: 'boyau-jaune', L: 4, base: 0xc9a126, film: 0.8 };
  const l1 = ligne(...pose('jaune', [0.27, -0.1], 0.16), 1, { ...J, graine: 1, kappa: somme(onde(1, 0.7), vir(0.75, 0.4, 0.5), vir(1.75, 0.8, -0.95), vir(2.8, 0.6, 2.1)) }, { ...J, graine: 6, kappa: somme(onde(2, 0.7), vir(1.0, 0.6, -0.95), vir(2.35, 0.65, 2.7), vir(3.45, 0.4, -1.0)) }, { trait: T.jaune });
  api.part('1', l1.bG, ec(l1.ax, -0.14, 0)); api.part('1', l1.bD, ec(l1.ax, 0.14, 0));
  // Gaine spiralée : du whip check au premier mètre ; elle porte le boyau à 8 mm du sol.
  const rs = hp + 0.0095, s0 = 0.33, s1 = 1.33;
  const l2 = ligne(...pose('hp', [-1.35, 0.72], -0.12), 1,
    { r: tresse, m: 'tresse-inox', L: 1.5, base: 0x8f8b83, tuile: 0.17, torsion: 0, graine: 3, kappa: somme(onde(5, 0.45), vir(0.95, 0.5, -1.2)) },
    { r: hp, m: 'boyau-hp', L: 4, film: 0.34, base: 0x2d2c2b, graine: 4, kappa: somme(onde(3, 0.75), vir(1.75, 0.5, 1.0), vir(3.0, 0.85, -2.1)), bosses: [[(s0 + s1) / 2, rs, (s1 - s0) / 2]] }, { cote: -1, trait: T.hp });
  api.part('4', l2.bG, ec(l2.ax, -0.14, 0)); api.part('2', l2.bD, ec(l2.ax, 0.14, 0));
  const c = new THREE.CatmullRomCurve3(l2.lD, false, 'centripetal'), Lt = c.getLength(), pts = [];
  for (let i = 0; i <= 40; i++) pts.push(c.getPointAt((s0 + ((s1 - s0) * i) / 40) / Lt));
  const g3 = grp(souple(pts, rs, 'spirale', { pas: 0.0042, radial: 28, relief: feuillard(rs, 0.0065, 0.0265, 0.42) }));
  // Bouts coupés de la gaine : épaisseur du plastique.
  for (const i of [0, 40]) { const t = pts[i ? 40 : 1].clone().sub(pts[i ? 39 : 0]).normalize(); const b = grp(tour([[hp + 0.0008, -0.0015], [rs - 0.001, -0.0015], [rs - 0.001, 0.0015], [hp + 0.0008, 0.0015], [hp + 0.0008, -0.0015]], 'spirale')); b.position.copy(pts[i]); b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), t); g3.add(b); }
  api.part('3', g3, ec(l2.ax, 0.45, 0.18));
  if (!mur) api.add(solDes([[l1.lG, jaune], [l1.lD, jaune], [l2.lG, tresse], [l2.lD, hp]]));
  for (const l of [l1, l2]) {
    const e = (v, d) => ec(v, d, 0);
    l.tiges.forEach((o, i) => api.part('5', o, i === 0 ? e(l.sens.G, 0.08) : i === 1 ? e(l.ax, -0.05) : i === 2 ? e(l.ax, 0.05) : e(l.sens.D, 0.08)));
    api.part('6', l.ecrous[0], e(l.ax, -0.0)); api.part('6', l.ecrous[1], e(l.sens.D, 0.2));
    api.part('7', l.embouts[0], e(l.ax, 0.03)); api.part('7', l.embouts[1], e(l.sens.G, 0.2));
    api.part('8', l.whip, [0, 0.22, 0]);
  }
  return { view: { dir: [0.28, 0.62, 0.73] } };
}

/** Eau : deux tronçons de 1 po ; posés en lacets irréguliers. */
export function P02(api, { mur = false } = {}) {
  const E = { r: R_BOYAU.eau, m: 'boyau-eau', L: 4, base: 0x3f6c9c, film: 0.7, radial: 22 }, T = mur ? lignes(R_BOYAU).eau : null;
  const l = ligne(...(T ? [T.c, T.a] : [[-0.1, 0], 0.1]), K1, { ...E, graine: 5, kappa: somme(onde(7, 1.3), vir(1.2, 0.5, -0.55), vir(2.7, 0.6, -4.3)) }, { ...E, graine: 8, kappa: somme(onde(4, 1.3), vir(0.7, 0.45, 0.75), vir(1.6, 0.5, -0.9), vir(2.6, 0.5, -3.7), vir(3.6, 0.3, 1.4)) }, { trait: T });
  if (!mur) api.add(solDes([[l.lG, E.r], [l.lD, E.r]]));
  api.part('1', l.bG, ec(l.ax, -0.1, 0)); api.part('1', l.bD, ec(l.ax, 0.1, 0));
  const e = (v, d) => ec(v, d, 0);
  l.tiges.forEach((o, i) => api.part('2', o, i === 0 ? e(l.sens.G, 0.05) : i === 1 ? e(l.ax, -0.04) : i === 2 ? e(l.ax, 0.04) : e(l.sens.D, 0.05)));
  api.part('3', l.ecrous[0], [0, 0, 0]); api.part('3', l.ecrous[1], e(l.sens.D, 0.13));
  api.part('4', l.embouts[0], e(l.ax, 0.02)); api.part('4', l.embouts[1], e(l.sens.G, 0.13));
  api.part('5', l.whip, [0, 0.15, 0]);
  return { view: { dir: [0.28, 0.62, 0.73] } };
}
