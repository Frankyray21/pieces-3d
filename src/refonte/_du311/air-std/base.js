// Outils et cotes du pont arrière (air-std). Raccords de tuyauterie : ceux du groupe surpresseur (../air-tvk/fer.js).
import { S, THREE, M, G, T, V, PI, fondre, bague, vers, plus, hexa, cylY, maleJic, tube, malleable, reduction, droit, coudeJic, teJic, RT, RJ, FM, Z, ETAT, nez, prise, mat } from '../air-tvk/fer.js';
export * from '../air-tvk/fer.js';
export const X1 = [1, 0, 0], X_ = [-1, 0, 0], Y1 = [0, 1, 0], Y_ = [0, -1, 0], Z1 = [0, 0, 1], Z_ = [0, 0, -1], Q = Math.SQRT1_2;
/** Rayon extérieur des boyaux selon la grosseur JIC (seizièmes). */
export const RB = { 4: 0.007, 6: 0.009, 16: 0.019, 20: 0.024, 24: 0.028 };
/** Facettes : pleine finesse sur la feuille, réduites dans la machine. */
export const fa = (n) => (ETAT.leger ? Math.max(10, Math.round(n * 0.4)) : n);
/** Coude NPT forgé : entrée en p (sortie d de l'orifice), sortie s. Rend le bout (face, direction). */
export function coudeNpt(p, d, s, n, { a, b, m = Z, male = false } = {}) {
  const r = RT[n], A = a ?? r * 1.75 + 0.004, B = b ?? r * 1.75 + 0.004, c = plus(p, d, A), e = plus(c, s, B);
  const k = new THREE.QuadraticBezierCurve3(V(plus(p, d, r * 0.4)), V(c), V(plus(c, s, B * 0.7)));
  return { o: fondre(vers(p, d, cylY(r, -r * 0.8, r * 0.3, m, 18), hexa(r * 2.55, 0.0005, r * 0.85, m)), new THREE.Mesh(new THREE.TubeGeometry(k, ETAT.leger ? 4 : 9, r * 1.2, fa(20), false), mat(m)), vers(e, s, male ? cylY(r, -r * 1.2, 0, m, 18) : hexa(r * 2.65, -r * 1.05, 0, m))), p: e, d: s };
}
/** Mamelon hexagonal NPT : face p, sortie d ; L : longueur visible. */
export const mamelonHex = (p, d, n, n2 = n, m = Z) => { const r = RT[n], h = r * 1.15; return { o: fondre(vers(p, d, cylY(r, -r * 0.8, 0.002, m, 18), hexa(r * 2.5, 0.001, h, m), cylY(RT[n2], h, h + RT[n2] * 0.8, m, 18))), p: plus(p, d, h) }; };
/** Té mâle-femelle NPT en ligne : entrée en p, passage selon d, branche s. */
export function teNpt(p, d, s, n, m = Z) {
  const r = RT[n], c = plus(p, d, r * 2.3), e1 = plus(c, d, r * 2.1), e2 = plus(c, s, r * 2.1);
  return { o: fondre(vers(p, d, cylY(r, -r * 0.8, r * 1.2, m, 18)), S.rod(plus(p, d, r * 0.5), plus(c, d, r * 1.1), r * 1.22, m, fa(20)), S.rod(c, plus(c, s, r * 1.2), r * 1.22, m, fa(20)), vers(e1, d, hexa(r * 2.65, -r * 1.15, 0, m)), vers(e2, s, hexa(r * 2.65, -r * 1.15, 0, m))), p1: e1, p2: e2, c };
}
/** Coude tournant JIC : écrou femelle en p, bout mâle selon s. */
export function coudeTournant(p, d, s, n, { a, m = Z } = {}) {
  const r = RJ[n], A = a ?? r * 3.3, c = plus(p, d, A), e = plus(c, s, r * 2.1);
  const k = new THREE.QuadraticBezierCurve3(V(plus(p, d, r * 1.5)), V(c), V(plus(c, s, r * 1.5)));
  return { o: fondre(vers(p, d, hexa(r * 2.6, r * 0.1, r * 1.7, m)), new THREE.Mesh(new THREE.TubeGeometry(k, ETAT.leger ? 4 : 8, r * 1.05, fa(16), false), mat(m)), vers(e, s, hexa(r * 2.35, -r * 0.8, -r * 0.1, m), maleJic(r, 0, m))), q: nez(prise(e, s)) };
}
/** Sonde de température à tête d'aluminium : filet en p, tige selon d ; w : direction du presse-étoupe. */
export function sonde(p, d, w) {
  const h = 0.105, c = plus(p, d, h);
  const n = V(d).cross(V(w)).normalize().toArray();
  return fondre(vers(p, d, cylY(RT[8], -0.012, 0.004, Z, 18), hexa(0.026, 0.002, 0.018, Z), cylY(0.0105, 0.017, 0.034, Z, 18), S.lathe([[0.012, 0.033], [0.022, 0.036], [0.022, 0.05], [0.027, 0.054], [0.028, 0.066]], 'castAlu', { seg: fa(30) })),
    // tête ronde inclinée à couvercle vissé
    vers(plus(c, n, -0.02), n, S.lathe([[0, 0], [0.036, 0], [0.041, 0.004], [0.041, 0.024], [0.044, 0.026], [0.044, 0.04], [0.041, 0.044], [0, 0.045]], 'castAlu', { seg: fa(44) }), S.at(S.box(0.036, 0.004, 0.007, 'castAlu', { r: 0.001 }), [0, 0.046, 0.007]), S.at(S.box(0.036, 0.004, 0.007, 'castAlu', { r: 0.001 }), [0, 0.046, -0.007])),
    vers(plus(c, w, 0.036), w, cylY(0.0115, 0, 0.012, 'castAlu', 18), hexa(0.024, 0.011, 0.02, Z), cylY(0.009, 0.019, 0.027, Z, 16)), S.at(S.box(0.024, 0.024, 0.024, 'castAlu'), c));
}
/** Demi-colliers à boulons (type lourd) autour d'un tube : centre c, axe du tube a, hauteur u. */
export function collierBloc(c, a, u, r, { L = r * 3.1, h = r * 2.6, w = 0.032, m = 'polymereNoir', boulon = 0.0095 } = {}) {
  const x = V(a).cross(V(u)).normalize(), g = new THREE.Group(), e = 0.0012, demi = (s) => {
    const p = [[-L / 2, s * e], [-r, s * e]]; for (let i = 0; i <= 14; i++) { const t = PI - (i * PI) / 14; p.push([Math.cos(t) * r, s * (Math.sin(t) * r + e)]); } p.push([L / 2, s * e], [L / 2, s * h / 2], [-L / 2, s * h / 2]);
    return S.extrude(s > 0 ? p.reverse() : p, w, m === 'polymereNoir' ? M.polymere : m, { bevel: 0.0008 });
  };
  g.add(demi(1), demi(-1));
  for (const s of [-1, 1]) g.add(S.at(S.box(boulon * 2.4, 0.004, w * 0.98, 'zinc', { r: 0.001 }), [s * (L / 2 - boulon * 1.25), h / 2 + 0.002, 0]), S.at(S.bolt(boulon, 0.004, 'zinc'), [s * (L / 2 - boulon * 1.25), h / 2 + 0.004, 0]));
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, V(u), new THREE.Vector3().crossVectors(x, V(u)))); g.position.copy(V(c));
  return fondre(G(g));
}
export const vide = (n) => ({ noLabel: n > 0 });
