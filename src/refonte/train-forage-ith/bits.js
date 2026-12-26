// Bits à boutons (photos F04, F08, F09) : face de coupe en bas, bouts des boutons à x = 0, queue vers le haut.
// Tête : couronne de calibre biseautée à 35°, encoches entre les boutons, rainures d'évacuation, canaux et trous de
// soufflage sous la face. Queue : cannelures, cou des anneaux de retenue, collet, tube de pied.
import { THREE, relief, plan, angles, Sac, piece, M, tour, PI, TAU } from './commun.js';
import { MARTEAUX, CREUX, cannelure, anglesCannelure, driver } from './marteaux.js';

// d, H (tête), p (saillie des boutons) ; enc : encoches autour ; princ : une encoche sur princ est une rainure principale
export const BITS = [
  { d: 92.1, m: 3, H: 89, p: 4, dg: 11, df: 10, enc: 8, princ: 4, souffle: 2, jauge: 1 },
  { d: 114.3, m: 4, H: 98, p: 5, dg: 14, df: 12, enc: 8, princ: 4, souffle: 2, jauge: 1 },
  { d: 130.2, m: 4, H: 105, p: 5, dg: 16, df: 14, enc: 8, princ: 2, souffle: 2, jauge: 1 },
  { d: 152.4, m: 6, H: 114, p: 6, dg: 18, df: 16, enc: 8, princ: 2, souffle: 2, jauge: 1 },
  { d: 165.1, m: 6, H: 119, p: 7, dg: 19, df: 17, enc: 8, princ: 2, souffle: 2, jauge: 1 },
  { d: 203.2, m: 6, H: 135, p: 7, dg: 19, df: 17, enc: 8, princ: 1, souffle: 4, jauge: 2, couronne: true },
  { d: 254, m: 6, H: 157, p: 6, dg: 19, df: 17, enc: 12, princ: 1, souffle: 4, jauge: 2, couronne: true },
];
/** Rainures : [angle, rayon du fond à la face, sinus de la demi-largeur, principale ?]. Sert aussi aux ergots du casse-bit. */
export function rainures(b) {
  const R = b.d / 2 - 0.8;
  return Array.from({ length: b.enc }, (_, k) => {
    const pr = k % b.princ === 0;
    if (b.couronne) return { a: (k * TAU) / b.enc, fond: R * 0.775, k: b.enc === 12 ? 0.112 : 0.14, pr };
    return { a: (k * TAU) / b.enc, fond: pr ? R * 0.77 : R * 0.835, k: pr ? 0.175 : 0.2, pr };
  });
}
const smin = (a, b, k) => { const e = Math.max(0, k - Math.abs(a - b)); return Math.min(a, b) - (e * e) / (4 * k); };
const mix = (x, x0, x1) => { const t = Math.min(1, Math.max(0, (x - x0) / (x1 - x0))); return t * t * (3 - 2 * t); };

function tete(b) {
  const q = MARTEAUX[b.m], R = b.d / 2 - 0.8, xf = b.p, H = b.H, rs = rainures(b), out = [];
  const T35 = Math.tan((35 * PI) / 180), bw = b.dg * 0.92 * Math.cos((35 * PI) / 180), Rf = R - bw, x1 = xf + bw * T35;
  const Rs = Math.min(R - 1.5, Math.max(q.Rc, R * (b.couronne ? 0.9 : 0.84)));
  const t2 = b.couronne ? 0.5 : 0.3, t3 = b.couronne ? 0.72 : 0.6;
  const prof = (x) => (x <= x1 ? Rf + (x - xf) / T35 : R + (Rs - R) * mix(x, xf + H * t2, xf + H * t3));
  const fondDe = (r, x) => { // rayon du fond de la rainure à la hauteur x : elle remonte et sort en sifflet
    const u = (x - xf) / H;
    if (b.couronne) return r.fond + (R * 1.06 - r.fond) * Math.max(0, (u - 0.42) / 0.4) ** 2;
    return r.pr ? r.fond + (R * 1.05 - r.fond) * Math.max(0, (u - 0.5) / 0.42) ** 2 : r.fond + (R * 1.03 - r.fond) * Math.max(0, (u - 0.12) / 0.46) ** 1.7;
  };
  const coupe = (x) => (a) => {
    let r = prof(x);
    for (const g of rs) {
      const d = Math.abs(((a - g.a + 3 * PI) % TAU) - PI), s = Math.sin(d);
      if (d > 1 || s >= g.k) continue;
      const f = fondDe(g, x), c = f / (1 - g.k);
      r = smin(r, c * Math.cos(d) - c * Math.sqrt(g.k * g.k - s * s), b.d * 0.022);
    }
    return r;
  };
  // canaux de soufflage : du trou vers la rainure principale, sous la face
  const ch = 4, lc = b.d * 0.052, canaux = rs.filter((g, i) => g.pr && i % (b.enc / b.souffle) === 0).map((g) => ({ a: g.a, rt: Rf * 0.42 }));
  const c0 = coupe(xf), c1 = coupe(xf + ch);
  canaux.forEach((c) => { let d = 0.05; for (let i = 0; i < 12; i++) d = Math.asin(lc / c0(c.a + d)); c.d = d; });
  const dans = (a, e = 0) => canaux.find((c) => Math.abs(((a - c.a + 3 * PI) % TAU) - PI) < c.d + e);
  const A = angles(b.couronne ? 48 : 64, [
    ...rs.flatMap((g) => { const t = Math.asin(g.k); return [-1.002, -0.998, -0.95, -0.85, -0.7, -0.5, -0.25, 0, 0.25, 0.5, 0.7, 0.85, 0.95, 0.998, 1.002].map((f) => g.a + f * t); }),
    ...canaux.flatMap((c) => [c.a - c.d, c.a + c.d]),
  ]);
  const niv = [xf, xf + ch, ...(x1 > xf + ch + 0.5 ? [x1] : [])];
  for (let i = 1; i <= 16; i++) niv.push(x1 + ((xf + H - 3 - x1) * i) / 16);
  const rq = q.rq;
  out.push(relief([...niv.map((x) => [x, coupe(x)]), [xf + H - 1, (a) => Math.min(coupe(xf + H - 3)(a), Rs - 0.9)], [xf + H, (a) => Math.min(coupe(xf + H - 3)(a), Rs - 3)], [xf + H, rq + 4], [xf + H, rq * 0.9 + 3]], A, 'tete', { saute: (i, a) => i === 0 && !!dans(a) }));
  // face de coupe découpée aux canaux
  const pol = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
  const loc = (c, u, v) => [u * Math.cos(c.a) - v * Math.sin(c.a), u * Math.sin(c.a) + v * Math.cos(c.a)]; // u : radial, v : travers
  const bord = [], faits = new Set();
  const cles = (c) => { const m = Math.sqrt(c0(c.a + c.d) ** 2 - lc * lc), l = [[m, -lc]]; for (let i = 0; i <= 12; i++) { const t = -PI / 2 - (i * PI) / 12; l.push([c.rt + lc * Math.cos(t), lc * Math.sin(t)]); } l.push([m, lc]); return l; };
  const depart = A.findIndex((a) => !dans(a, 1e-4));
  for (let j = 0; j < A.length; j++) {
    const a = A[(j + depart) % A.length], c = dans(a, 1e-4);
    if (!c) bord.push(pol(c0(a), a));
    else if (!faits.has(c)) { faits.add(c); bord.push(...cles(c).map(([u, v]) => loc(c, u, v))); }
  }
  out.push(plan(bord, [], xf, -1, 'tete'));
  for (const c of canaux) {
    const l = cles(c).map(([u, v]) => loc(c, u, v)), s = new Sac();
    for (let i = 0; i + 1 < l.length; i++) { // flancs du canal
      const [p, r] = [l[i], l[i + 1]], n = [0, r[1] - p[1], -(r[0] - p[0])], w = Math.hypot(...n), cen = loc(c, i < 2 || i > l.length - 3 ? (c.rt + Rf) / 2 : c.rt + 1, 0);
      const sg = ((cen[0] - p[0]) * n[1] + (cen[1] - p[1]) * n[2]) > 0 ? 1 : -1, N = [0, (sg * n[1]) / w, (sg * n[2]) / w];
      const P = [[xf, ...p], [xf, ...r], [xf + ch, ...r], [xf + ch, ...p]];
      const o = new THREE.Vector3().subVectors(new THREE.Vector3(...P[1]), new THREE.Vector3(...P[0])).cross(new THREE.Vector3().subVectors(new THREE.Vector3(...P[2]), new THREE.Vector3(...P[0]))).dot(new THREE.Vector3(...N)) > 0;
      if (o) { s.tri(P[0], P[1], P[2], N); s.tri(P[0], P[2], P[3], N); } else { s.tri(P[0], P[2], P[1], N); s.tri(P[0], P[3], P[2], N); }
    }
    out.push(s.mesh('tete'));
    const rt = lc * 0.84, trou = Array.from({ length: 24 }, (_, i) => loc(c, c.rt + rt * Math.cos((i * TAU) / 24), rt * Math.sin((i * TAU) / 24)));
    const fond = [...l, ...A.filter((a) => dans(a, -1e-4) === c).map((a) => ((a - c.a + 3 * PI) % TAU) - PI).sort((x, y) => y - x).map((d) => pol(c1(c.a + d), c.a + d))];
    out.push(plan(fond, [trou], xf + ch, -1, 'tete'));
    const t = relief([[xf + ch + 60, 0], [xf + ch + 60, rt], [xf + ch, rt]], angles(24), 'alesage'), y = loc(c, c.rt, 0); t.position.set(0, y[0], y[1]); out.push(t);
  }
  // boutons de calibre, inclinés à 35° vers la paroi, un ou deux par dent
  const pas = TAU / b.enc, rg = R - bw / 2 - 0.2, xg = xf + ((rg - Rf) * T35);
  for (let k = 0; k < b.enc; k++) for (const e of b.jauge === 2 ? [-1, 1] : [0]) out.push(bouton(b.dg, b.p, xg, rg, (k + 0.5) * pas + (e * b.dg * 0.63) / rg, 35));
  // boutons de face : rangées concentriques, là où il reste du métal
  const mis = [], df = b.df;
  for (const [f, decal] of [[Rf - df * 0.72, 0.5], [Rf - df * 2.05, 0], [Rf - df * 3.4, 0.5], [Rf - df * 4.75, 0], [Rf - df * 6.1, 0.5]]) {
    if (f < df * 0.35) break;
    const n = Math.max(1, b.enc * Math.max(1, Math.floor((TAU * f) / (df * 1.75) / b.enc)) * (TAU * f < df * 1.5 * b.enc ? 0.5 : 1));
    for (let i = 0; i < n; i++) {
      const a = ((i + decal) * TAU) / n + (n < b.enc ? pas * 0.5 : 0), y = f * Math.cos(a), z = f * Math.sin(a);
      if ([-0.09, 0, 0.09].some((d) => c0(a + d) < f + df * 0.56)) continue;
      if (canaux.some((c) => { const u = y * Math.cos(c.a) + z * Math.sin(c.a), v = -y * Math.sin(c.a) + z * Math.cos(c.a); return Math.hypot(Math.min(0, u - c.rt), v) < lc + df * 0.58 && u > c.rt - lc - df * 0.6; })) continue;
      if (mis.some(([p, r]) => Math.hypot(p - y, r - z) < df * 1.25)) continue;
      mis.push([y, z]); out.push(bouton(df, b.p, xf, f, a, 0));
    }
  }
  return out;
}
/** Bouton hémisphérique serti : dôme de carbure, collerette sombre du logement. Base en (x, r, a), incliné de inc degrés. */
function bouton(d, p, x, r, a, inc) {
  const g = new THREE.Group(), R = d / 2, pr = [[-1.5, R]];
  for (let i = 0; i <= 6; i++) { const t = (i * PI) / 12; pr.push([0.5 + (p - 0.5) * Math.sin(t), R * Math.cos(t)]); }
  g.add(tour(pr, M('carbure'), { seg: 18 }), tour([[-1, R + 1.1], [0.25, R + 0.8], [0.35, R - 0.2]], M('sertissage'), { seg: 18 }));
  g.rotation.z = PI - (inc * PI) / 180; // axe vers le bas, penché vers la paroi
  const h = new THREE.Group(), k = new THREE.Group(); g.position.set(x, r, 0); h.add(g); h.rotation.x = a; k.add(h);
  return k;
}
// Collet du haut de la queue et hauteur des anneaux (F08) : les anneaux se logent juste sous le collet, bien au-dessus du chuck.
// Mesuré sur F08 : col d'acier dégagé entre le chuck et l'anneau, 0,28 à 0,35 fois le Ø du chuck ; collet à peine visible.
// Bits du marteau de 6 po : F04 (étape 12) montre une bague haute et épaisse au bout de la queue ; elle prend toute la
// place que laissent le chuck et l'anneau. Petits bits : lèvre mince de F08.
const COLLET = { 3: 6, 4: 7.5, 6: 34 }, HA = { 3: 11.5, 4: 14, 6: 19 }, COU = 0.84;
export const TUBE = 1.9; // saillie du tube de pied, en diamètres du tube : mesuré sur F08, étapes 7 et 8
function queue(b) {
  const q = MARTEAUX[b.m], X = b.p + b.H, { rq, Lq, n, Lt } = q, hb = rq * TUBE; // hb : saillie du tube de pied (Ø du tube = rq)
  const cou = rq * COU, col = rq * 0.965, xc = X + Lq - COLLET[b.m], x0 = X + Lq * 0.06, x1 = X + Lq * 0.55, rt = rq * 0.5, fin = X + Lq;
  const dent = (t) => cannelure(n, rq, rq - rq * (1 - CREUX) * t);
  return [
    relief([[X, rq + 4], [X + 1.2, rq + 1.4], [X + 3.5, rq], [x0, rq], [x0 + Lq * 0.02, dent(0.45)], [x0 + Lq * 0.045, dent(0.8)], [x0 + Lq * 0.08, dent(1)], [x1 - 1, dent(1)], [x1, (a) => Math.min(rq - 1.2, dent(1)(a))], [x1 + 1.5, rq * CREUX]], angles(8, anglesCannelure(n)), 'queue'),
    relief([[x1, rq * CREUX], [x1 + 1.5, rq * CREUX], [x1 + rq * 0.2, cou], [xc - 1, cou], [xc, cou + 0.5], [xc, col - 1.2], [xc + 1.2, col], [fin - 2.5, col], [fin, col - 2.5], [fin, rt + 1.5], [fin - 1.5, rt + 0.2], [fin - 14, rt + 0.2]], angles(56), 'queue'),
    relief([[fin - 14, rt], [fin + hb - 1, rt], [fin + hb, rt - 1], [fin + hb, rt - 4], [fin + hb - 1, rt - 5]], angles(40), 'plastique'),
    relief([[fin + hb - 1, rt - 5], [fin - 60, rt - 5], [fin - 60, 0]], angles(32), 'plastique'),
  ];
}
// acier gris satiné en service (F08) ; un seul rouillé, après un séjour dehors (F04, marteau de 6 po)
const ROUILLE = [0.03, 0.06, 0.04, 0.34, 0.08, 0.12, 0.08];
export const bit = (i) => piece(`bit|${i}`, () => [tete(BITS[i]), queue(BITS[i])], { rouille: ROUILLE[i] });

/** Demi-anneau de retenue crénelé (F08) : cote = -1 | 1. */
export function demiAnneau(t, cote) {
  const q = MARTEAUX[t], R = { 3: 31.5, 4: 37.5, 6: 52 }[t], r = q.rq * COU + 0.4, h = HA[t], N = t === 6 ? 6 : 5;
  return piece(`anneau|${t}|${cote}`, () => {
    const jeu = 0.35, tranche = (x0, x1, ro, m) => { // demi-couronne ; ro(f) : rayon extérieur le long du demi-tour
      const s = [], n = 8 * N, B = (f, k) => { const a = (cote > 0 ? 0 : -PI) + f * PI, d = Math.asin(jeu / k); return [k * Math.cos(a), k * Math.sin(a), d]; };
      const e = [], in_ = [];
      for (let i = 0; i <= n; i++) { const f = i / n; e.push(...ro(f).map((k) => B(f, k).slice(0, 2))); in_.push(B(f, r).slice(0, 2)); }
      // jeu entre les deux moitiés
      [e, in_].forEach((l) => l.forEach((p) => { p[1] += cote > 0 ? jeu : -jeu; }));
      const c = [...e, ...in_.reverse()], sa = new Sac();
      let ai = 0; c.forEach((p, i) => { const w = c[(i + 1) % c.length]; ai += p[0] * w[1] - w[0] * p[1]; });
      if (ai < 0) c.reverse();
      c.forEach((p, i) => { const w = c[(i + 1) % c.length], dy = w[0] - p[0], dz = w[1] - p[1], l = Math.hypot(dy, dz); if (l < 1e-6) return; const nn = [0, dz / l, -dy / l];
        const P = [[x0, ...p], [x0, ...w], [x1, ...w], [x1, ...p]]; sa.tri(P[0], P[1], P[2], nn); sa.tri(P[0], P[2], P[3], nn); });
      s.push(sa.mesh(m), plan(c, [], x0, -1, m), plan(c, [], x1, 1, m)); s.forEach((o) => { o.geometry.userData.lisse = true; });
      return s;
    };
    // F08 : créneaux d'acier nu en saillie, peinture jaune dans les creux et sur le dessus
    const Rj = R * 0.925, dents = [], M1 = Math.round(8 * 0.5);
    for (let k = 0; k < N; k++) {
      const s = new Sac(), P = (x, i, q) => { const a = (cote > 0 ? 0 : -PI) + ((k + 0.23 + (0.54 * i) / M1) / N) * PI; return [x, q * Math.cos(a), q * Math.sin(a) + (cote > 0 ? jeu : -jeu)]; };
      const quad = (a, b, c, d, n) => { const u = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).cross(new THREE.Vector3(...c).sub(new THREE.Vector3(...a))); if (u.dot(new THREE.Vector3(...n)) > 0) { s.tri(a, b, c, n); s.tri(a, c, d, n); } else { s.tri(a, c, b, n); s.tri(a, d, c, n); } };
      const x0 = 0.4, x1 = h * 0.66, x2 = h * 0.74, Ri = Rj - 0.6;
      for (let i = 0; i < M1; i++) {
        const m = P(0, i + 0.5, 1), n = [0, m[1], m[2] - (cote > 0 ? jeu : -jeu)];
        quad(P(x0, i, R), P(x0, i + 1, R), P(x1, i + 1, R), P(x1, i, R), n); // face
        quad(P(x1, i, R), P(x1, i + 1, R), P(x2, i + 1, Ri), P(x2, i, Ri), [0.8, n[1] * 0.6, n[2] * 0.6]); // biseau du dessus
        quad(P(x0, i, Ri), P(x0, i + 1, Ri), P(x0, i + 1, R), P(x0, i, R), [-1, 0, 0]);
      }
      for (const [i, sg] of [[0, -1], [M1, 1]]) { const p = P(0, i, 1), y = p[1], z = p[2] - (cote > 0 ? jeu : -jeu), n = [0, -z * sg, y * sg]; quad(P(x0, i, Ri), P(x0, i, R), P(x1, i, R), P(x2, i, Ri), n); }
      const o = s.mesh('chuck'); o.geometry.userData.lisse = true; dents.push(o);
    }
    return [tranche(0, h - 1, () => [Rj], 'anneau'), tranche(h - 1, h, () => [Rj - 1], 'anneau'), dents];
  });
}
/** Bit, chuck et anneaux tels qu'on les manipule : le chuck s'appuie sur la tête, les anneaux tiennent plus haut, sous le collet. */
export function bitAvecChuck(i) {
  const b = BITS[i], q = MARTEAUX[b.m], g = new THREE.Group(), X = (b.p + b.H) / 1000;
  const c = driver(b.m, true, i); c.position.y = X + 0.0004; g.add(bit(i), c);
  for (const s of [-1, 1]) { const o = demiAnneau(b.m, s); o.position.y = X + (q.Lq - COLLET[b.m] - HA[b.m] - 0.4) / 1000; g.add(o); }
  return g;
}
