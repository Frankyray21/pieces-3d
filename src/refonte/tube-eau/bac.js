// Tôlerie du tube à l'eau (plan 1524010812) et flotte (plan 152042600). Formes en pouces, repère du bac.
import * as THREE from 'three';
import * as S from '../../viewer/shapes.js';
import { mat, withFinish } from '../../viewer/materials.js';
import { arrondi, rect, enveloppe, geoCoulee as C, geoTour as To, geoPans, geoVis, filet, piece, po, IN } from '../_eau/outils.js';
import { T, RI, L, D, PIED, HAUT, REBORD, TRAV, AJOUR, BARRE, MANCHON, BRIDE, FLOTTE as F, EMBASE, POSE_POMPE, TROUS_POMPE } from './cotes.js';

/** Peinture noire (demande du client), satinée, assez claire pour lire plis et cordons. */
export const NOIR = withFinish(mat('black').clone(), 'paintDark', { fine: 0.02, wave: 0.012, cs: 1.1, rough: 0.28, tint: 0.12, env: 2 });
NOIR.name = 'tube-eau-noir'; NOIR.color.set(0x2f3135); NOIR.roughness = 0.46; NOIR.clearcoat = 1; NOIR.clearcoatRoughness = 0.2; NOIR.userData.patine = { vernis: 0.2, usure: 0.3, grain: 0.03 };
/** Grandes tôles du bac : rares coulures sous le rebord, poussière au pied. */
export const NOIR_BAC = withFinish(NOIR.clone(), 'paintDark', { fine: 0.003, wave: 0, cs: 0.8, rough: 0.02, tint: 0.02, env: 1.9, craie: 0, tache: 0.3 });
// Sans grain : il décalait le reflet par plaques, dont le bord s'effilochait comme une fumée sur le noir.
NOIR_BAC.name = 'tube-eau-noir-tole'; NOIR_BAC.userData.patine = { vernis: 0.27, usure: 0.3, tole: 33.9375 * 0.0254 };
/** Cordons des angles du bac : même noir, film plus mince et plus mat sur les vagues ; ils se lisent à côté des tôles lisses. */
const NOIR_CORDON = withFinish(NOIR.clone(), 'paintDark', { fine: 0.03, wave: 0, cs: 1.1, rough: 0.2, tint: 0.1, env: 2.2 });
NOIR_CORDON.name = 'tube-eau-noir-cordon'; NOIR_CORDON.color.set(0x5b5e63); NOIR_CORDON.roughness = 0.5; NOIR_CORDON.userData.patine = { vernis: 0.4, usure: 0.3, grain: 0.03 };

const RE = RI + T; // rayon extérieur
/** Contour d'une tôle pliée : ligne de sa face, épaisseur vers la gauche (g = 1) ou la droite (−1) du parcours. */
export function pliee(l, g = 1) {
  const n = l.length, dir = (i) => { const u = [l[i + 1][0] - l[i][0], l[i + 1][1] - l[i][1]], k = Math.hypot(...u); return [u[0] / k, u[1] / k]; };
  const A = [], B = [];
  for (let i = 0; i < n; i++) {
    const a = dir(Math.max(0, i - 1)), b = dir(Math.min(n - 2, i)), na = [-a[1] * g, a[0] * g], nb = [-b[1] * g, b[0] * g];
    const bout = i === 0 || i === n - 1, m = bout ? (i ? na : nb) : [na[0] + nb[0], na[1] + nb[1]];
    const dedans = !bout && (a[0] * b[1] - a[1] * b[0]) * g > 0; // l'épaisseur est du côté intérieur du pli
    A.push([...l[i], bout ? 0 : dedans ? RE : RI]); B.push([l[i][0] + m[0] * T, l[i][1] + m[1] * T, bout ? 0 : dedans ? RI : RE]);
  }
  return arrondi([...A, ...B.reverse()], 0, 5);
}
/** Cordon fait à la main : largeur, hauteur et pas des vagues inégaux, reprises d'arc tous les 15 à 25 cm. */
function cordon(pts, l, matiere, graine) {
  const o = S.weld(pts, l, matiere), g = o.geometry || o.children[0].geometry, p = g.attributes.position, R = 7, n = p.count / R;
  const h = (k) => { const v = Math.sin(k * 127.1 + graine * 311.7) * 43758.5453; return v - Math.floor(v); };
  const lent = (i, pas) => { const a = Math.floor(i / pas), t = i / pas - a, u = t * t * (3 - 2 * t); return h(a + pas * 7) * (1 - u) + h(a + 1 + pas * 7) * u; };
  let reprise = 60 + 40 * h(3), depuis = 0;
  for (let i = 0; i < n; i++) {
    const c = [0, 0, 0]; for (let j = 0; j < R - 1; j++) { c[0] += p.getX(i * R + j) / (R - 1); c[1] += p.getY(i * R + j) / (R - 1); c[2] += p.getZ(i * R + j) / (R - 1); }
    if (depuis++ > reprise) { depuis = 0; reprise = 55 + 60 * h(i); }
    const k = (0.86 + 0.26 * lent(i, 9) + 0.12 * (h(i) - 0.5)) * (depuis < 3 && i > 3 && i < n - 3 ? 1.2 : 1);
    for (let j = 0; j < R; j++) { const q = i * R + j; p.setXYZ(q, c[0] + (p.getX(q) - c[0]) * k, c[1] + (p.getY(q) - c[1]) * k, c[2] + (p.getZ(q) - c[2]) * k); }
  }
  g.computeVertexNormals(); return o;
}
/** Long cordon d'angle : vagues serrées, plates et en croissant, largeur et avance inégales, reprises d'arc fondues. r : rayon (pouces). */
function vagues(lignes, matiere, r, graine, pas = 0.055) {
  const P = [], X = [], N = 7, v = (q) => new THREE.Vector3(...q), h = (k) => { const w = Math.sin(k * 127.1 + graine * 311.7) * 43758.5453; return w - Math.floor(w); };
  const lent = (u) => { const a = Math.floor(u), t = u - a, w = t * t * (3 - 2 * t); return h(a) * (1 - w) + h(a + 1) * w; };
  for (const l of lignes) {
    const pts = l.map(v), base = P.length / 3; let n = 0, dir = null, U = null;
    const anneau = (c, i) => {
      const V = new THREE.Vector3().crossVectors(dir, U).normalize(), m = i % 2; // creux, puis dos de la vague
      const k = r * (0.93 + 0.1 * lent(i / 21) + 0.035 * h(i) + (m ? 0.05 : -0.045)), av = pas * 0.9 * (0.6 + 0.6 * h(i + 0.5));
      for (let j = 0; j < N; j++) { const a = (j / N) * 2 * Math.PI, q = c.clone().addScaledVector(U, Math.cos(a) * k).addScaledVector(V, Math.sin(a) * k).addScaledVector(dir, (j % 2 ? av : -av) * 0.5 * m); P.push(q.x * IN, q.y * IN, q.z * IN); }
      n++;
    };
    for (let i = 0; i < pts.length - 1; i++) {
      dir = pts[i + 1].clone().sub(pts[i]); const L1 = dir.length(), k = Math.max(1, Math.round(L1 / pas / 2)); dir.normalize();
      U = U ? U.addScaledVector(dir, -U.dot(dir)).normalize() : new THREE.Vector3(1, 0, 0);
      for (let j = i ? 1 : 0; j <= k; j++) anneau(pts[i].clone().addScaledVector(dir, (L1 * j) / k), n);
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < N; j++) { const a = base + i * N + j, b = base + i * N + ((j + 1) % N); X.push(a, b, a + N, b, b + N, a + N); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(X); g.computeVertexNormals();
  const m = new THREE.Mesh(g, matiere); m.userData.soudure = true; m.userData.noEdges = true; return S.group(m);
}
/** Cordon de soudure (hors cotes et hors masse) : lignes brisées en pouces, largeur 3/16 po. */
export function cordons(lignes, matiere = NOIR, w = 0.2) {
  const m = S.merged(lignes.map((l, i) => cordon(l.map((p) => po(...p)), w * 0.0254, matiere, i)), matiere);
  m.userData.soudure = true; m.userData.noEdges = true; return m;
}
const rond = (R, axe, c, n = 26) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * 2 * Math.PI, u = R * Math.cos(a), v = R * Math.sin(a); return axe === 'x' ? [c[0], c[1] + u, c[2] + v] : [c[0] + u, c[1] + v, c[2]]; });
const Y0 = PIED.h, H = HAUT;

/** Plaque 1 : fond et grandes faces d'un seul pli, rebords repliés. */
export function plaque1() {
  const w = REBORD.w, h = H - REBORD.h;
  return piece(NOIR_BAC, C(pliee([[w, h], [w, H], [0, H], [0, Y0], [D, Y0], [D, H], [D - w, H], [D - w, h]]), T, L - T, { axe: 'x', r: 0.018, seg: 1 }));
}
/** Bout (plaques 2 et 3) : panneau à oreilles, rebord plié entre les retombées de la plaque 1. x : face extérieure ; s : vers l'intérieur. */
export function bout(s, trous) {
  const x0 = s > 0 ? 0 : L, w = REBORD.w, X = (a, b) => (s > 0 ? [a, b] : [L - b, L - a]), g = [];
  const yp = H - 0.6, pan = arrondi([[T, Y0 + T, RI], [D - T, Y0 + T, RI], [D - T, H - T, RI], [D - w + 0.02, H - T], [D - w + 0.02, yp], [w - 0.02, yp], [w - 0.02, H - T], [T, H - T, RI]]);
  g.push(C(pan, ...X(0, T), { axe: 'x', trous, r: 0 }));
  g.push(C(pliee([[x0, yp - 0.012], [x0, H], [x0 + s * w, H], [x0 + s * w, H - REBORD.h]], -s), w, D - w, { r: 0 }));
  // Joint d'angle ouvert avec la plaque 1 (3/16 po), rempli de part en part : le cordon ressort des deux côtés.
  const xc = x0 + s * T * 0.95, e = T * 0.95, k = 0.1;
  const angle = [[xc, H - 0.3, e], [xc, Y0 + e + k, e], [xc, Y0 + e + k * 0.3, e + k * 0.3], [xc, Y0 + e, e + k], [xc, Y0 + e, D - e - k], [xc, Y0 + e + k * 0.3, D - e - k * 0.3], [xc, Y0 + e + k, D - e], [xc, H - 0.3, D - e]];
  // Coins du haut : joint rempli d'un bord à l'autre, tournant avec le pli du rebord.
  const coins = [w, D - w].map((z) => [[x0 + s * 0.02, H - 0.42, z], [x0 + s * 0.1, H - 0.16, z], [x0 + s * 0.3, H - 0.1, z], [x0 + s * (w - 0.32), H - 0.1, z], [x0 + s * (w - 0.1), H - 0.2, z], [x0 + s * (w - 0.07), H - REBORD.h, z]]);
  return S.group(piece(NOIR_BAC, g), vagues([angle], NOIR_CORDON, 0.28, s + 2), cordons(coins, NOIR_CORDON, 0.32));
}
/** Traverse 4 : oméga ouvert vers le haut, fond ajouré, flancs prolongés en pattes sous les rebords. */
export function traverse() {
  const { x0, x1, xc } = TRAV, bas = H - TRAV.creux, w = REBORD.w, g = [], xf = TRAV.aile + T + RE;
  for (const s of [1, -1]) {
    const o = s > 0 ? x0 : x1, X = (d) => o + s * d;
    g.push(C(pliee([[X(0), H], [X(TRAV.aile + T), H], [X(TRAV.aile + T), bas + T], [X(xf), bas + T]], -s), w, D - w, { r: 0 }));
    for (const [a, b, c] of [[T, w, 1], [D - w, D - T, -1]]) {
      g.push(C(pliee([[X(TRAV.aile + T), H - REBORD.h], [X(TRAV.aile + T), bas + T], [X(xf), bas + T]], -s), a, b, { r: 0 }));
      const z = c > 0 ? (v) => T + v : (v) => D - T - v, e = s > 0 ? [X(TRAV.aile), X(TRAV.aile + T)] : [X(TRAV.aile + T), X(TRAV.aile)];
      g.push(C(arrondi([[z(0), H - REBORD.h], [z(w - 2 * T), H - REBORD.h], [z(w - 2 * T), H - T, 0.1], [z(0), H - T, RI]]), ...e, { axe: 'x', r: 0 }));
    }
  }
  // Fond : croix de bandes de 1 po, six ajours, six trous de Ø 2 po (relevés sur le plan).
  const { a, b, r } = AJOUR, N = Math.hypot(a, b) / 2, zc = D / 2, tr = [];
  for (const s of [-1, 1]) {
    tr.push(arrondi([[xc - a + N / b, zc + s * b], [xc + a - N / b, zc + s * b], [xc, zc + (s * N) / a]], r));
    for (const t of [-1, 1]) tr.push(arrondi([[xc + t * a, zc + s * 0.5], [xc + (t * (a * 0.5 + N)) / b, zc + s * 0.5], [xc + t * a, zc + s * (b - N / a)]], r));
    for (const k of [-1, 0, 1]) tr.push([xc + k * AJOUR.trou.pas, s < 0 ? AJOUR.trou.bord : D - AJOUR.trou.bord, 1]);
  }
  g.push(C(rect(x0 + xf, x1 - xf, T, D - T), bas, bas + T, { axe: 'y', trous: tr, r: 0 }));
  const l = [];
  for (const z of [w + 0.05, D - w - 0.05]) for (const [p, q] of [[x0, x0 + 0.95], [x1 - 0.95, x1]]) l.push([[p, H - 0.02, z], [q, H - 0.02, z]]);
  for (const z of [T + 0.05, D - T - 0.05]) l.push([[x0 + 1.4, bas + T + 0.04, z], [x1 - 1.4, bas + T + 0.04, z]]);
  return S.group(piece(NOIR, g), cordons(l));
}
export function barre(z) {
  const h = BARRE.len / 2, c = TRAV.xc, pts = enveloppe([[c - h + 0.5, z, 0.5], [c + h - 0.5, z, 0.5]], 40);
  return piece(NOIR, C(pts, H, H + T, { axe: 'y', trous: [-1, 1].map((s) => [c + s * (h - BARRE.trou.bout), z, BARRE.trou.d / 2]), r: 0.02, seg: 1 }));
}
export function pied(x) {
  const c = [];
  for (const [xx, s] of [[x, -1], [x + PIED.w, 1]]) c.push([[xx + s * 0.05, Y0 - 0.05, 0.1], [xx + s * 0.05, Y0 - 0.05, D - 0.1]]);
  return S.group(piece(NOIR_BAC, C(pliee([[x, Y0], [x, 0], [x + PIED.w, 0], [x + PIED.w, Y0]], 1), 0, D, { r: 0.018, seg: 1 })), cordons(c, NOIR, 0.27));
}
/** Demi-manchon inox 1 po NPT femelle, soudé au bout gauche. */
export function manchon(z) {
  const p = { axe: 'x', pos: [0, MANCHON.y, z], seg: 32 }, R = MANCHON.od / 2;
  return S.group(piece('inox', To([[0.6, -MANCHON.len], [R - 0.05, -MANCHON.len], [R, -MANCHON.len + 0.04], [R, 0], [0.6, 0], ...filet(0.61, 0, MANCHON.len, 1 / 11.5).slice(1, -1).map(([r, y]) => [r + 0.02, -y])], p)), cordons([rond(R + 0.05, 'x', [-0.05, MANCHON.y, z])], 'steel', 0.17));
}
/** Bride à souder 2 po NPT, une au bas de chaque bout. */
export function bride(s) {
  const x = s < 0 ? 0 : L, p = { axe: s < 0 ? '-x' : 'x', pos: [x, BRIDE.y, BRIDE.z], seg: 40 }, R = BRIDE.od / 2, e = BRIDE.len;
  return S.group(piece(NOIR, To([[1.14, -T], [BRIDE.trou / 2 - 0.01, -T], [BRIDE.trou / 2 - 0.01, 0.002], [R, 0.002], [R, e * 0.45], [R - 0.12, e * 0.8], [R - 0.28, e], [1.2, e], ...filet(1.14, 0, e + T - 0.04, 1 / 11.5).slice(1, -1).map(([r, y]) => [r + 0.03, e - 0.03 - y]), [1.14, -T]], p)), cordons([rond(R + 0.04, 'x', [x + s * 0.05, BRIDE.y, BRIDE.z], 40).filter(([, y]) => y > Y0 + 0.06)], NOIR, 0.17));
}
/** Embase de la pompe : cadre en tube de 2 × 1 × 1/8 po, plaque de 3/8 po percée au gabarit de la pompe. */
export function embase(matiere) {
  const y0 = POSE_POMPE.fond, { w, h, t } = EMBASE.tube, x0 = TRAV.xc - EMBASE.large / 2, x1 = x0 + EMBASE.large, y1 = y0 + h, g = [];
  const tube = (a0, a1) => ({ pts: rect(a0, a1, y0, y1, 0.18, 4), trous: [rect(a0 + t, a1 - t, y0 + t, y1 - t, 0.08, 3)] });
  const zz = BARRE.z.map((z) => [z - w / 2, z + w / 2]);
  for (const [a, b] of zz) { const q = tube(a, b); g.push(piece(matiere, C(q.pts, x0, x1, { axe: 'x', trous: q.trous, r: 0.01, seg: 1 }))); }
  for (const s of [-1, 1]) { const c = TRAV.xc + s * EMBASE.longeron, q = tube(c - w / 2, c + w / 2); g.push(piece(matiere, C(q.pts, zz[0][1], zz[1][0], { trous: q.trous, r: 0.01, seg: 1 }))); }
  const pz = [BARRE.z[0] + 0.5 + EMBASE.jeu, BARRE.z[1] - 0.5 - EMBASE.jeu];
  g.push(piece(matiere, C(rect(x0, x1, ...pz, 0.1), y1, y1 + EMBASE.plaque, { axe: 'y', trous: TROUS_POMPE.map(([x, z]) => [x, z, EMBASE.boulon.trou / 2]), r: 0.03, seg: 2 })));
  g.push(cordons(pz.map((z, i) => [[x0 + 0.3, y1 + 0.02, z + (i ? 0.03 : -0.03)], [x1 - 0.3, y1 + 0.02, z + (i ? 0.03 : -0.03)]]), matiere, 0.12));
  return S.group(g);
}

/** Corps soudé de la flotte ; l'ordre cylindre, joue avant, joue arrière, bras est lu par le contrôle. */
export function corpsFlotte() {
  const j = F.joue, b = F.bras, zA = -j.t, zB = -j.t - F.len, R = F.d / 2;
  const goutte = enveloppe([[0, 0, j.d / 2], [b.x, b.y, j.r]], 72), carre = (o, r) => rect(b.x - o, b.x + o, b.y - o, b.y + o, r, 4);
  const joue = (z) => piece(NOIR, C(goutte, z - j.t, z, { trous: [carre(b.w / 2 + 0.01, 0.12)], r: 0.018, seg: 1 }));
  return S.group(
    piece(NOIR, To([[R - F.t, zB], [R, zB], [R, zA], [R - F.t, zA], [R - F.t, zB]], { axe: 'z', seg: 64 })),
    joue(0), joue(zB),
    piece(NOIR, C(carre(b.w / 2, 0.14), b.avant - b.len, b.avant, { trous: [carre(b.w / 2 - b.t, 0.05)], r: 0.012, seg: 1 })),
    // Raccord évasé soudé au centre de la joue avant, sous le capuchon.
    piece('zinc', geoPans(0.5625, 0, 0.26, { axe: 'z' }), To([[0, 0.2], [0.2, 0.2], [0.2, 0.42], [0, 0.42]], { axe: 'z', seg: 18 })),
    cordons([rond(R + 0.04, 'z', [0, 0, zA - 0.04], 60), rond(R + 0.04, 'z', [0, 0, zB + 0.04], 60)], NOIR, 0.13),
    cordons([0.04, -j.t - 0.04, zB + 0.04, zB - j.t - 0.04].map((z) => { const o = 0.53, q = [[-o, -o], [o, -o], [o, o], [-o, o], [-o, -o]]; return q.map(([u, v]) => [b.x + u, b.y + v, z]); }), NOIR, 0.12),
  );
}
export const boulonFlotte = (i) => piece('zinc', geoVis(0.375, 1.25, 'y', [F.bras.x, F.bras.y + F.bras.w / 2, F.bras.avant - F.bras.len + F.bout[i]]));
export const capuchon = () => piece('zinc', geoPans(0.5625, 0.3, 0.68, { axe: 'z' }), To([[0, 0.66], [0.25, 0.66], [0.245, 0.73], [0.2, 0.82], [0.11, 0.885], [0, 0.9]], { axe: 'z', seg: 24, pli: 0.8 }));
export const boulonBarre = (x, z) => piece('zinc', geoVis(0.25, 0.5, 'y', [x, HAUT + T, z]));
export const boulonPompe = (x, z) => piece('zinc', geoVis(EMBASE.boulon.d, EMBASE.boulon.len, '-y', [x, POSE_POMPE.fond + EMBASE.tube.h, z], true));
