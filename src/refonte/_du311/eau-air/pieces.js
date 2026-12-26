// Petites pièces communes de l'eau et de l'air : raccords NPT et JIC, tuyauterie de 2 po, vannes, clapets, brides, vérin rotatif.
// Convention : p = centre de la face d'appui, d = sens de sortie. Rayons des filets (m) : N (NPT), J (JIC mâle).
import { S, THREE, M, V, G, T, PI, rad, fondre, tz, ty, tx, bloc as bloc0, conge as conge0, rr, versAxe, tuyau, soud } from '../outils.js';
import { prise } from '../../_commun/raccords.js';

export { S, THREE, M, V, G, T, PI, rad, fondre, tz, ty, tx, bloc, conge, rr, tuyau, prise, soud };
/** Vue de la machine entière : vrai pendant la construction en mode « ensemble » (posé par index.js). */
export const etat = { l: false };
// En vue de machine : arêtes vives et congés à deux facettes, pour tenir le budget de triangles.
const bloc = (x0, x1, y0, y1, z0, z1, m, r) => bloc0(x0, x1, y0, y1, z0, z1, m, etat.l ? 0 : r);
const conge = (p, r, n) => conge0(p, r, etat.l ? 2 : n);
export const N = { 4: 0.0068, 6: 0.0085, 8: 0.0106, 12: 0.0133, 16: 0.0167, 24: 0.0241, 32: 0.0302 };
export const J = { 4: 0.0056, 6: 0.00714, 8: 0.0095, 12: 0.0135, 16: 0.0167, 24: 0.0238, 32: 0.0318 };
const F = 'darkSteel', Z = 'zinc'; // forgé noirci, zingué
const sg = (n) => n; // facettes : réglées d'un coup par S.setQuality dans index.js

export const unit = (d) => { const v = V(d).normalize(); return [v.x, v.y, v.z]; };
export const plus = (p, d, k) => { const a = V(p), b = V(d).normalize(); return [a.x + b.x * k, a.y + b.y * k, a.z + b.z * k]; };
/** Objet bâti le long de +Y, posé en p selon d. */
export function vers(p, d, ...o) { const g = G(...o); versAxe(p, d).decompose(g.position, g.quaternion, g.scale); return G(g); }
/** Objet bâti avec Y le long de dy et X le long de dx. */
export function base(p, dy, dx, ...o) {
  const y = V(dy).normalize(), x = V(dx).addScaledVector(y, -V(dx).dot(y)).normalize(), z = new THREE.Vector3().crossVectors(x, y), g = G(...o);
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); g.position.copy(V(p)); return G(g);
}
export const cyl = (r, y0, y1, m = Z, seg = 20) => { const c = Math.min(r * 0.09, (y1 - y0) * 0.25); return S.lathe([[0, y0], [r - c, y0], [r, y0 + c], [r, y1 - c], [r - c, y1], [0, y1]], m, { seg: sg(seg) }); };
export const tube = (r, ri, y0, y1, m = Z, seg = 28) => { const c = Math.min((r - ri) * 0.25, (y1 - y0) * 0.2, 0.002); return S.lathe([[ri, y0], [r - c, y0], [r, y0 + c], [r, y1 - c], [r - c, y1], [ri, y1], [ri, y0]], m, { seg: sg(seg) }); };
/** Six-pans chanfreiné ; surplat s. */
export const hexa = (s, y0, y1, m = Z) => { const h = y1 - y0, c = Math.min(s * 0.06, h * 0.25), R = s / Math.sqrt(3); return S.lathe([[0, y0], [R - c, y0], [R, y0 + c * 0.7], [R, y1 - c * 0.7], [R - c, y1], [0, y1]], m, { seg: 6 }); };
/** Filet mâle, dents visibles (vue de la feuille seulement). */
export const filet = (r, y0, y1, m = Z) => {
  if (etat.l) return cyl(r, y0, y1, m, 16);
  const n = Math.max(4, Math.round((y1 - y0) / 0.0021)), e = (y1 - y0) / n, p = [[0, y0]];
  for (let i = 0; i < n; i++) p.push([r * 0.93, y0 + i * e], [r, y0 + (i + 0.5) * e]);
  p.push([r * 0.93, y1], [0, y1]); return S.lathe(p, m, { seg: 20 });
};
/** Nez mâle JIC 37° percé, portée en y. */
export const nez = (r, y, m = Z) => S.lathe([[0, y], [r * 0.9, y], [r, y + r * 0.18], [r, y + r * 1.15], [r * 0.86, y + r * 1.25], [r * 0.52, y + r * 1.9], [r * 0.38, y + r * 1.9], [r * 0.38, y + r * 1.2], [0, y + r * 1.2]], m, { seg: sg(20) });
/** Fond noir d'un orifice ouvert. */
export const fondNoir = (r, y) => S.lathe([[0, y - 0.001], [r, y - 0.001], [r, y], [0, y]], 'black', { seg: sg(18) });

/** Adaptateur droit : filet NPT (ou ORB) dans l'orifice, six-pans, nez JIC. Rend { o, q }. */
export function droit(p, d, rn, rj, m = Z) {
  const s = Math.max(rj * 2.3, rn * 2.3), h = Math.max(rj * 1.0, 0.0065);
  return { o: vers(p, d, filet(rn, -0.009, 0.0035, m), hexa(s, 0.003, 0.003 + h, m), nez(rj, 0.003 + h, m)), q: { ...prise(plus(p, d, 0.0032 + h), d), male: true } };
}
/** Coude forgé (45 ou 90 degrés selon s) : filet mâle dans l'orifice, corps, nez JIC. */
export function coude(p, d, s, rn, rj, { a, b, m = Z, ecrou = false } = {}) {
  const r = Math.max(rn, rj); a ??= r * 2.35; b ??= r * 1.95;
  const c = plus(p, d, a), e = plus(c, s, b);
  const o = G(vers(p, d, ecrou ? hexa(rn * 2.75, 0, rn * 1.7, m) : filet(rn, -0.009, a * 0.35, m), hexa(r * 2.1, a * 0.26, a * 0.62, m)),
    tuyau([plus(p, d, a * 0.4), c, e], r * 1.06, m, { rc: r * 1.15, radial: sg(16) }), vers(e, s, cyl(rj * 1.13, -rj * 0.55, 0.0002, m), nez(rj, 0, m)));
  return { o, q: { ...prise(e, s), male: true } };
}
/** Raccord à écrou tournant femelle JIC (posé sur un nez dont la portée est p), sortie mâle NPT. Rend la portée du taraudage suivant. */
export function pivot(p, d, rj, rn, m = Z) {
  const h = rj * 2.0, k = h + rj * 0.9, t = k + rn * 1.35;
  return { o: vers(p, d, hexa(rj * 2.5, 0.0003, h, m), S.lathe([[0, h], [rj * 1.18, h], [rn * 0.95, k], [0, k]], m, { seg: sg(20) }), hexa(rn * 2.35, k, t, m), filet(rn, t, t + 0.011, m)), e: plus(p, d, t + 0.003) };
}
/** Clapet en barre six-pans taraudée aux deux bouts. */
export const clapetHex = (p, d, s, L, rn) => ({ o: vers(p, d, S.lathe([[rn, 0.0004], [s * 0.47, 0.0004], [s / Math.sqrt(3), s * 0.12], [s / Math.sqrt(3), L - s * 0.12], [s * 0.47, L], [rn, L]], Z, { seg: 6 }), fondNoir(rn, 0.004)), e: plus(p, d, L) });
/** Té à écrou tournant (bout femelle sur un nez), nez JIC en bout et en dérivation (sens b). */
export function teJ(p, d, b, rj, m = Z, { run = true } = {}) {
  const c = rj * 4.0, e = c + rj * 2.3, w = plus(p, d, c), f = plus(w, b, rj * 2.3);
  return {
    o: G(vers(p, d, hexa(rj * 2.5, 0.0003, rj * 2, m), S.lathe([[0, rj * 2], [rj * 1.2, rj * 2], [rj, rj * 2.6], [0, rj * 2.6]], m, { seg: sg(18) }), cyl(rj * 1.12, rj * 2.4, e, m, 18), hexa(rj * 2.25, c - rj * 1.3, c + rj * 1.3, m), nez(rj, e, m)),
      vers(w, b, cyl(rj * 1.12, 0, rj * 2.3, m, 18), nez(rj, rj * 2.3, m))),
    q: { ...prise(plus(p, d, e), d), male: true }, b: { ...prise(f, b), male: true },
  };
}
/** Bouchon six-pans (tête) ou à six-pans creux. */
export const bouchon = (p, d, rn, { m = Z, h = rn * 0.9, s = rn * 2.3 } = {}) => vers(p, d, filet(rn, -0.009, 0.004, m), hexa(s, 0.0035, 0.0035 + h, m), cyl(s * 0.36, 0.002 + h, 0.0045 + h, m));
export const bouchonCreux = (p, d, rn, m = 'gunmetal') => vers(p, d, S.lathe([[0, -0.006], [rn, -0.006], [rn, 0.0015], [rn * 0.9, 0.002], [rn * 0.55, 0.002], [rn * 0.55, -0.004], [0, -0.004]], m, { seg: sg(20) }));

// ------------------------------------------------------------ tuyauterie forgée (classe 3000)
/** [demi-longueur A, rayon du bourrelet, largeur du bourrelet, rayon du corps, engagement du filet] */
export const TF = { 32: [0.0605, 0.042, 0.019, 0.0365, 0.019], 16: [0.041, 0.0262, 0.0135, 0.0222, 0.0165], 24: [0.051, 0.035, 0.0165, 0.03, 0.017], 12: [0.033, 0.0205, 0.011, 0.0172, 0.014], 8: [0.028, 0.0168, 0.0095, 0.014, 0.0125] };
const bourrelet = (R, b, rn, m) => S.lathe([[0, b * 0.35], [rn * 0.9, b * 0.35], [rn * 0.94, b - rn * 0.1], [rn * 1.06, b], [R - 0.0025, b], [R, b - 0.0025], [R, 0.0025], [R - 0.003, 0], [R * 0.8, -0.001], [0, -0.001]], m, { seg: sg(40) });
const bouche = (c, d, t, m) => { const [A, R, b, , ] = TF[t], q = plus(c, d, A - b); return vers(q, d, bourrelet(R, b, N[t], m), fondNoir(N[t] * 0.9, b * 0.38)); };
/** Coude femelle : centre c, bouches vers d1 et d2 ; k : longueur relative (coude à 45 degrés). */
export function coudeF(c, d1, d2, t = 32, m = F, k = 1) {
  const [A, , b, rc] = TF[t], q1 = plus(c, d1, A * k), q2 = plus(c, d2, A * k), c1 = plus(c, d1, A * (k - 1)), c2 = plus(c, d2, A * (k - 1));
  return { o: G(tuyau([plus(q1, d1, -b * 0.8), c, plus(q2, d2, -b * 0.8)], rc, m, { rc: A * 0.62 * k, radial: sg(28) }), bouche(c1, d1, t, m), bouche(c2, d2, t, m)), e1: q1, e2: q2 };
}
/** Té femelle : collecteur selon d, dérivation selon b (t : grosseur). */
export function teF(c, d, b, t = 32, m = F) {
  const [A, , w, rc] = TF[t], n = d.map((x) => -x);
  return { o: G(vers(c, d, cyl(rc, -(A - w * 0.8), A - w * 0.8, m, 36)), vers(c, b, cyl(rc, 0, A - w * 0.8, m, 36)), bouche(c, d, t, m), bouche(c, n, t, m), bouche(c, b, t, m)), e: plus(c, d, A), e0: plus(c, n, A), b: plus(c, b, A) };
}
/** Mamelon entre deux bouches distantes de L (partie visible), bouts filetés engagés. */
export const mamelon = (p, d, L, t = 32, m = Z) => { const g = TF[t][4] * 0.8, r = N[t], f = Math.min(0.006, L * 0.3); return vers(p, d, cyl(r, -g, L + g, m, 32), ...(etat.l ? [] : [filet(r * 1.012, 0.0005, f, m), filet(r * 1.012, L - f, L - 0.0005, m)])); };
/** Bouchon plein à tête carrée. */
export const bouchonCarre = (p, d, t = 32, m = F) => vers(p, d, filet(N[t], -0.01, 0.004, m), cyl(N[t], 0.003, 0.012, m, 30), bloc(-N[t] * 0.62, N[t] * 0.62, 0.011, 0.034, -N[t] * 0.62, N[t] * 0.62, m, 0.002));

/** Vanne à bille en acier inoxydable de 2 po : axe d, tige vers t ; L = longueur entre les bouches. levier : sens du levier. */
export function vanneBille(c, d, t, { L = 0.134, k = 1, levier = null, m = 'inox' } = {}) {
  const h = L / 2, r = 0.047 * k;
  const o = base(c, d, t, hexaCreux(0.078 * k, -h, -h + 0.03 * k, N[32] * k, m), hexaCreux(0.078 * k, h - 0.03 * k, h, N[32] * k, m),
    S.lathe([[0, -h + 0.028 * k], [r * 0.86, -h + 0.028 * k], [r * 0.98, -h + 0.034 * k], [r * 1.06, -h + 0.036 * k], [r * 1.06, -h + 0.046 * k], [r, -h + 0.047 * k], [r, h * 0.35], [r * 1.12, h * 0.36], [r * 1.12, h * 0.36 + 0.012 * k], [r * 0.95, h * 0.38 + 0.012 * k], [r * 0.86, h - 0.029 * k], [0, h - 0.029 * k]], m, { seg: sg(44) }),
    // cou et platine carrée de la tige
    T(G(bloc(r * 0.82, r + 0.008 * k, -0.021 * k, 0.021 * k, -0.021 * k, 0.021 * k, m, 0.003)), [0, -0.006 * k, 0]),
    vers([r + 0.007 * k, -0.006 * k, 0], [1, 0, 0], cyl(0.0125 * k, 0, 0.007 * k, m), cyl(0.0075 * k, 0.006 * k, 0.022 * k, 'steel'), hexa(0.017 * k, 0.012 * k, 0.018 * k, Z)));
  const g = G(o);
  if (levier) {
    const x = r + 0.0195 * k, lp = V(levier).dot(V(d)) > 0 ? 1 : -1, z0 = -0.006 * k;
    const lame = tz(lev([[0, -0.013], [0, 0.02], [0.022, 0.042], [0.022, 0.15]], 0.003).map(([a, b]) => [x + a * k, z0 + lp * b * k]), 0.021 * k, 'zinc');
    const grip = tz(lev([[0, 0.02 + 0.012], [0.022, 0.048], [0.022, 0.158]], 0.0085).map(([a, b]) => [x + a * k, z0 + lp * b * k]), 0.026 * k, 'safety', { bevel: 0.0015 });
    g.add(base(c, d, t, fondre(lame, grip)));
  }
  return { o: g, e0: plus(c, d, -h), e: plus(c, d, h), tige: plus(plus(c, t, r + 0.008 * k), d, -0.006 * k) };
}
/** Bande pliée d'épaisseur t le long d'une ligne (contour direct ou non : extrude s'en arrange). */
export function lev(l, t) { const g = [], d = []; l.forEach((p, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], n = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / n) * t / 2, ny = ((b[0] - a[0]) / n) * t / 2; g.push([p[0] + nx, p[1] + ny]); d.push([p[0] - nx, p[1] - ny]); }); return [...g, ...d.reverse()]; }
/** Six-pans percé (bouche taraudée visible). */
export const hexaCreux = (s, y0, y1, r, m) => { const R = s / Math.sqrt(3), c = s * 0.05, haut = y1 > 0; const b = haut ? [[R - c, y0], [R, y0 + c], [R, y1 - c], [R - c, y1]] : [[R - c, y0], [R, y0 + c], [R, y1 - c], [R - c, y1]]; return G(S.lathe([[r, y0], ...b, [r, y1], [r, y0]], m, { seg: 6 }), S.lathe([[0, (y0 + y1) / 2 - 0.001], [r * 1.12, (y0 + y1) / 2 - 0.001], [r * 1.12, (y0 + y1) / 2 + 0.001], [0, (y0 + y1) / 2 + 0.001]], 'black', { seg: sg(20) }), ...[y0, y1].map((y) => tube(r * 1.16, r * 0.94, Math.min(y, y - Math.sign(y) * 0.012), Math.max(y, y - Math.sign(y) * 0.012), m, 24))); };
/** Clapet à ressort en ligne de 2 po : écoulement selon d ; flèche sur le côté f. */
export function clapetLigne(c, d, f, L = 0.135) {
  const h = L / 2, r = 0.056, m = 'inox';
  const fl = tz([[-0.013, -0.004], [0.002, -0.004], [0.002, -0.0105], [0.015, 0], [0.002, 0.0105], [0.002, 0.004], [-0.013, 0.004]], 0.0016, 'black');
  return { o: G(base(c, d, f, hexaCreux(0.08, -h, -h + 0.034, N[32], m), hexaCreux(0.08, h - 0.034, h, N[32], m),
    S.lathe([[0, -h + 0.032], [r * 0.82, -h + 0.032], [r * 0.98, -h + 0.043], [r, -h + 0.047], [r, -0.006], [r * 0.965, -0.005], [r * 0.965, -0.002], [r * 1.05, -0.001], [r * 1.05, 0.02], [r, 0.022], [r * 0.96, 0.026], [r * 0.82, h - 0.032], [0, h - 0.032]], m, { seg: sg(48) }),
    etat.l ? null : T(fl, [r + 0.0004, -0.018, 0], [0, PI / 2, PI / 2]))), e0: plus(c, d, -h), e: plus(c, d, h) };
}
/** Adaptateur NPT - bride code 61 de 2 po : moyeu en p, face plane à e. nn : grand entraxe (77,8 mm). */
export function brideAdapt(p, d, nn, ep = 0.038) {
  const g = base(p, d, nn, S.lathe([[0, 0], [0.036, 0], [0.041, 0.003], [0.041, 0.013], [0, 0.013]], F, { seg: sg(36) }),
    ty(conge([[-0.056, -0.0225], [-0.03, -0.047], [0.03, -0.047], [0.056, -0.0225], [0.056, 0.0225], [0.03, 0.047], [-0.03, 0.047], [-0.056, 0.0225]], 0.008).reverse(), ep - 0.012, F, { y: 0.012 + (ep - 0.012) / 2, trous: [[0, 0, 0.024], ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [a * 0.0389, b * 0.02145, 0.0064])], bevel: 0.001 }),
    fondNoir(0.026, 0.006), etat.l ? null : S.torus(0.0318, 0.0022, 'rubber', { pos: [0, ep, 0] }));
  return { o: g, e: plus(p, d, ep) };
}
/** Jeu de bride fendue code 61 de 2 po (deux demi-brides, quatre vis) posé sur la face p. */
export function brideFendue(p, d, nn, ouvert = 0.0357) {
  const A = 0.0778, B = 0.0429, v = 0.0127, t = 0.019, w = B / 2 + 0.0125, l = A / 2 + 0.013, j = 0.001;
  const demi = (s) => {
    const c = [[-l, s * j], [-ouvert, s * j]];
    for (let i = 1; i < 14; i++) { const a = PI - (PI * i) / 14; c.push([Math.cos(a) * ouvert, s * Math.max(j, Math.sin(a) * ouvert)]); }
    c.push([ouvert, s * j], [l, s * j], [l, s * (w - 0.009)], [l - 0.009, s * w], [0.034, s * (w + 0.002)], [0.018, s * 0.0475], [-0.018, s * 0.0475], [-0.034, s * (w + 0.002)], [-l + 0.009, s * w], [-l, s * (w - 0.009)]);
    return ty(s > 0 ? c : c.reverse(), t, F, { y: 0.004 + t / 2 });
  };
  return base(p, d, nn, demi(1), demi(-1), S.boltSet([[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [a * A / 2, 0.004 + t, b * B / 2]), v, etat.l ? 0.002 : 0.045, Z, { axis: 'y' }));
}
/** Tête de bride d'un boyau de 2 po : collet et col. */
export const teteBride = (r = 0.0254) => S.lathe([[r * 0.78, 0.0005], [0.0345, 0.0005], [0.0355, 0.002], [0.0355, 0.0125], [0.0345, 0.0135], [r * 1.16, 0.0145], [r * 1.05, 0.021], [r, 0.034], [r * 0.78, 0.034], [r * 0.78, 0.0005]], Z, { seg: sg(34) });
/** Douille sertie lisse d'un boyau de rayon r, de y = 0 (col) à L (boyau). */
export const douille = (r, L = 0.066) => S.lathe([[r * 0.72, 0], [r * 0.94, 0.0015], [r * 1.12, 0.005], [r * 1.14, 0.012], [r * 1.07, 0.0135], [r * 1.07, 0.0165], [r * 1.14, 0.018], [r * 1.14, L * 0.5], [r * 1.08, L * 0.52], [r * 1.08, L * 0.56], [r * 1.14, L * 0.58], [r * 1.14, L - 0.004], [r * 1.09, L], [r, L]], Z, { seg: sg(32) });

/** Plaque du câble de retenue (« whip check ») : trou de 2 po, deux oreilles, deux manilles ; plan perpendiculaire à d, oreilles vers u. */
export function whip(p, d, u) {
  const e = 0.0095, c = [];
  for (let i = 0; i <= 16; i++) { const a = rad(200 + (140 * i) / 16); c.push([Math.cos(a) * 0.05, Math.sin(a) * 0.05]); }
  c.push([0.062, 0.05], [0.066, 0.078], [0.06, 0.094], [0.044, 0.095], [0.036, 0.083], [0.02, 0.066], [0, 0.0605], [-0.02, 0.066], [-0.036, 0.083], [-0.044, 0.095], [-0.06, 0.094], [-0.066, 0.078], [-0.062, 0.05]);
  const pl = ty(c.map(([a, b]) => [a, -b]).reverse(), e, F, { y: e / 2, trous: [[0, 0, 0.0308], [-0.051, -0.08, 0.0085], [0.051, -0.08, 0.0085]], bevel: 0.0008 });
  const man = (x) => { const g = G(S.tube([[0, 0.014, 0.004], [0, 0.0155, -0.012], [0, 0.0125, -0.028], [0, 0, -0.037], [0, -0.0125, -0.028], [0, -0.0155, -0.012], [0, -0.014, 0.004]], 0.0045, 'galva', { seg: etat.l ? 14 : 36, ends: 'none', radial: etat.l ? 6 : 10 }), S.cyl(0.0078, 0.009, 'galva', { axis: 'y', seg: 14, pos: [0, 0.014, 0.006] }), S.cyl(0.0078, 0.009, 'galva', { axis: 'y', seg: 14, pos: [0, -0.014, 0.006] }), S.cyl(0.0048, 0.042, 'zinc', { axis: 'y', seg: 12, pos: [0, 0.002, 0.006] }), T(S.nut(0.0125, 0.007, 'zinc'), [0, 0.021, 0.006])); return T(g, [x, e / 2, -0.0805], [0, 0, x > 0 ? 0.25 : -0.25]); };
  return base(p, d, V(u).cross(V(d)).toArray(), pl, man(-0.051), man(0.051));
}

/**
 * Commande de la vanne : équerre (rép. 2), accouplement (3), vérin rotatif (6), vis (1, 24/29, 22/27, 23/28).
 * Repère local : +Y sort de la vanne le long de la tige, X vers l'écoulement. Rend les objets et les prises ouvrir, fermer.
 */
export function commande() {
  const H = 0.098, m = 'rougeMRI', E = {};
  const pied = ty(conge([[-0.05, -0.042], [0.05, -0.042], [0.05, 0.042], [-0.05, 0.042]], 0.004).reverse(), 0.006, m, { y: H - 0.003, trous: [[0, 0, 0.018]] });
  const tete = ty(conge([[-0.026, -0.027], [0.026, -0.027], [0.026, 0.027], [-0.026, 0.027]], 0.004).reverse(), 0.006, m, { y: 0.003, trous: [[0, 0, 0.0125]] });
  const joue = (s) => tz(conge([[-0.026, 0.0005], [0.026, 0.0005], [0.05, H - 0.001], [-0.05, H - 0.001]], 0.003).map(([a, b]) => [a, b]), 0.005, m, { z: s * 0.0295 });
  E.equerre = fondre(pied, tete, joue(-1), ...(etat.l ? [] : [soud([[-0.045, H - 0.006, -0.0325], [0.045, H - 0.006, -0.0325]], 0.005), soud([[-0.024, 0.006, -0.0325], [0.024, 0.006, -0.0325]], 0.005)]), tz(conge([[-0.026, 0.0005], [-0.012, 0.0005], [-0.034, H - 0.001], [-0.05, H - 0.001]], 0.002), 0.005, m, { z: 0.0295 }), tz(conge([[0.012, 0.0005], [0.026, 0.0005], [0.05, H - 0.001], [0.034, H - 0.001]], 0.002), 0.005, m, { z: 0.0295 }));
  E.arbre = fondre(cyl(0.0125, 0.012, 0.05, 'steel', 24), cyl(0.0095, 0.049, 0.062, 'steel'), bloc(-0.0126, 0.0126, 0.044, 0.0502, -0.003, 0.003, 'black'));
  // vérin : corps extrudé, couvercle, blocs d'air aux deux bouts, plaque
  const y0 = H, y1 = H + 0.074, b = G(cyl(0.0095, 0.058, y0 + 0.004, 'steel'), cyl(0.0165, y0 - 0.003, y0 + 0.004, 'steel'), bloc(-0.0425, 0.0425, y0 + 0.0002, y1, -0.0385, 0.0385, M.alu, 0.003), bloc(-0.0425, 0.0425, y1 + 0.0006, y1 + 0.006, -0.0385, 0.0385, M.alu, 0.0015));
  b.add(S.boltSet([[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, c]) => [a * 0.034, y1 + 0.006, c * 0.03]), 0.005, 0.003, Z, { axis: 'y', head: 'socket', washer: false }));
  const pr = {};
  for (const [s, n] of [[1, 'ouvrir'], [-1, 'fermer']]) {
    b.add(bloc(s * 0.043, s * 0.0585, y0 + 0.016, y0 + 0.056, -0.021, 0.021, M.alu, 0.002), bloc(s * 0.0586, s * 0.071, y0 + 0.022, y0 + 0.05, -0.0125, 0.0125, 'steel', 0.0015));
    b.add(S.boltSet([[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, c]) => [s * 0.0585, y0 + 0.036 + a * 0.0145, c * 0.0155]), 0.005, 0.003, Z, { axis: s > 0 ? 'x' : '-x', head: 'socket', washer: false }));
    pr[n] = prise([s * 0.071, y0 + 0.036, 0], [s, 0, 0]);
  }
  b.add(tz(conge([[-0.03, y0 + 0.012], [0.03, y0 + 0.012], [0.03, y0 + 0.058], [-0.03, y0 + 0.058]], 0.002), 0.0008, 'white', { z: 0.0389 }));
  if (!etat.l) for (let i = 0; i < 5; i++) b.add(bloc(-0.025, 0.025 - i * 0.006, y0 + 0.0205 + i * 0.008, y0 + 0.022 + i * 0.008, 0.0392, 0.0396, 'black'));
  E.verin = fondre(b);
  E.M8 = [-1, 1].map((s) => [T(S.bolt(0.008, 0.013, Z), [0, 0.0077, s * 0.0175]), tube(0.0082, 0.0042, 0.006, 0.0077, Z, 16), [0, 0, s * 0.0175]]);
  E.M516 = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, c]) => [T(S.bolt(0.0079, 0.018, Z, { axis: '-y' }), [a * 0.037, H - 0.0085, c * 0.034]), tube(0.0088, 0.0042, H - 0.0083, H - 0.0062, Z, 16), [a * 0.037, 0, c * 0.034]]);
  return { ...E, pr, H };
}
/** Applique une base (p, dy, dx) à une prise. */
export function prB(q, p, dy, dx) { const y = V(dy).normalize(), x = V(dx).normalize(), z = new THREE.Vector3().crossVectors(x, y), k = (v) => new THREE.Vector3().addScaledVector(x, v.x).addScaledVector(y, v.y).addScaledVector(z, v.z); return { ...prise(k(q.p).add(V(p)), k(q.d)), ...(q.male ? { male: true } : {}) }; }
/** Embout tournant de 2 po (écrou JIC femelle) au bout d'un boyau : p = face de l'écrou, d = sens vers la pièce ; le col est derrière. */
export const ecrouTournant = (p, d, r, creux = true) => vers(p, d.map((x) => -x), hexaCreux(0.074, 0.0002, 0.032, 0.0318, Z), cyl(0.036, 0.031, 0.036, Z, 30), hexa(0.062, 0.036, 0.052, Z), cyl(r * 0.95, 0.05, 0.062, Z, 28), T(douille(r), [0, 0.058, 0]));
/** Bouchon protecteur en plastique au bout d'un boyau que la feuille montre débranché. */
export const capuchon = (p, d, r) => vers(p, d, S.lathe([[0, -0.012], [r * 0.93, -0.012], [r * 0.95, 0.0002], [r * 1.14, 0.0002], [r * 1.14, 0.004], [r * 1.05, 0.006], [0, 0.006]], M.polymere, { seg: 32 }));
