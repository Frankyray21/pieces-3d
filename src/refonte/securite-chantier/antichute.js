// Protection contre les chutes. Le harnais est montré porté, sans le corps : chaque sangle est un ruban tendu par calcul
// sur une forme de buste et de cuisses (jamais dessinée), puis cousu. Longe et câble pendent sous leur poids.
import * as THREE from 'three';
import { Lot, M, RAD, V, arc, arrondi, bande, boite, bruit, crasse, cyl, face, fbm, hexa, imprime, lignes, lisse, matiere, metal, peint, plast, rampe, rect, rond, surface, texte, tole, tour, tuyau } from '../_racks/securite.js';

// ------------------------------------------------------------------ forme du porteur (pouces, sol à y = 0)
const BUSTE = [[31, 6.7, 4.9], [35, 7.0, 5.1], [38, 6.7, 4.8], [42, 5.9, 4.3], [47, 6.4, 4.6], [52, 7.3, 5.0], [55.5, 7.6, 4.6], [57.4, 6.9, 3.8], [58.7, 5.4, 3.0], [59.6, 3.6, 2.5], [60.5, 2.5, 2.35], [64, 2.4, 2.4]];
function coupe(y) { let i = 0; while (i < BUSTE.length - 2 && y > BUSTE[i + 1][0]) i++; const a = BUSTE[i], b = BUSTE[i + 1], t = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0]))); return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
function F(p) {
  const [a, b] = coupe(p.y); let d = (Math.hypot(p.x / a, p.z / b) - 1) * Math.min(a, b); if (p.y < 32.5) d = Math.max(d, 32.5 - p.y);
  for (const s of [-1, 1]) { const t = Math.min(1, Math.max(0, (35 - p.y) / 15)), r = 3.75 - 0.75 * t, q = Math.hypot(p.x - s * (3.75 + 0.4 * t), p.z - 0.3 * t) - r, k = 1.0, h = Math.max(k - Math.abs(d - (p.y > 35 ? 9 : q)), 0) / k; d = Math.min(d, p.y > 35 ? 9 : q) - h * h * k * 0.25; }
  return d;
}
function grad(p) { const e = 0.25, g = V(0, 0, 0); for (const k of ['x', 'y', 'z']) { const q = p.clone(); q[k] += e; const a = F(q); q[k] -= 2 * e; g[k] = (a - F(q)) / (2 * e); } return g; }
function pousse(p, off, plaque = false) { for (let i = 0; i < 5; i++) { const d = F(p) - off; if (!plaque && d >= 0) return p; if (Math.abs(d) < 1e-3) return p; const g = grad(p), l = g.length() || 1; p.addScaledVector(g, -d / (l * l)); } return p; }
/** Sangle tendue : passe par les repères, puis se tend sans entrer dans le corps. */
function tendre(guides, off, { n = 90, tours = 14, ferme = false } = {}) {
  const c = new THREE.CatmullRomCurve3(guides.map((g) => pousse(V(g), off, true)), ferme, 'centripetal'); let p = c.getSpacedPoints(n);
  for (const q of p) pousse(q, off, true);
  for (let k = 0; k < tours; k++) { const q = p.map((x) => x.clone()); for (let i = 0; i <= n; i++) { if (!ferme && (i === 0 || i === n)) continue; const a = q[(i - 1 + (ferme && i === 0 ? n : 0))], b = q[ferme && i === n ? 1 : i + 1]; p[i].lerp(a.clone().add(b).multiplyScalar(0.5), 0.6); pousse(p[i], off); } }
  let nn = p.map((q) => grad(q).normalize()); for (let k = 0; k < 4; k++) nn = nn.map((v, i) => v.clone().add(nn[Math.max(0, i - 1)]).add(nn[Math.min(n, i + 1)]).normalize());
  return { p, n: nn };
}

// ------------------------------------------------------------------ tissu
const tissage = (nom, fond, raie, demi) => surface(nom, fond, 256, (u, v) => {
  const a = u * 16, b = v * 26, k = Math.floor(b), s = Math.abs(((a + (k % 4) * 0.5 + (k % 2) * 0.12) % 1) - 0.5) * 2, f = Math.sin(Math.PI * (b - k)), g = bruit(u * 90, v * 90), noir = Math.abs(v - 0.5) < demi;
  const h = 0.35 + 0.45 * f * (0.45 + 0.55 * s), lis = Math.min(v, 1 - v) < 0.05 ? 1 : 0, c = noir ? raie : [(fond >> 16) & 255, (fond >> 8) & 255, fond & 255], l = (0.68 + 0.42 * h + 0.08 * (g - 0.5)) * (lis ? 0.9 : 1);
  return [Math.min(255, c[0] * l * 1.06), Math.min(255, c[1] * l * 1.06), Math.min(255, c[2] * l * 1.06 + 4), h, 0.86];
}, { vertexColors: true, side: THREE.DoubleSide, bumpScale: 0.7 });
const jaune = () => tissage('sangle-harnais', 0xe6ac12, [34, 34, 36], 0.17);
const noire = () => tissage('sangle-noire', 0x2c2d30, [44, 45, 48], 0.1);
/** Renfort cousu : piqûre en rectangle croisé, fil noir ou jaune ; image à fond transparent sur l'épaisseur du dessous. */
const piqure = (fil) => imprime(`piqure-${fil}`, fil === 'noir' ? 0x26262a : 0xd9a21a, [256, 256], (x, W) => {
  x.clearRect(0, 0, W, W); x.strokeStyle = fil === 'noir' ? '#17171a' : '#f0c437'; x.lineWidth = 7; x.setLineDash([15, 6]); x.lineCap = 'butt';
  const l = (...p) => { x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a * W, b * W) : x.moveTo(a * W, b * W))); x.stroke(); };
  l([0.07, 0.1], [0.93, 0.1], [0.93, 0.9], [0.07, 0.9], [0.07, 0.1]); l([0.07, 0.1], [0.93, 0.9]); l([0.07, 0.9], [0.93, 0.1]); l([0.12, 0.15], [0.12, 0.85]); l([0.88, 0.15], [0.88, 0.85]);
}, { roughness: 0.8, alphaTest: 0.4, side: THREE.DoubleSide });
/** Pièce doublée et cousue sur une sangle, centrée au rang i. */
function couture(o, S, i, l, { w = 1.75, mat = jaune, fil = 'noir', dz = 0.08 } = {}) {
  let a = i, b = i, d = 0; const n = S.p.length - 1; while (d < l && (a > 0 || b < n)) { if (a > 0) { d += S.p[a].distanceTo(S.p[a - 1]); a--; } if (b < n && d < l) { d += S.p[b].distanceTo(S.p[b + 1]); b++; } }
  const N = S.n.slice(a, b + 1), ou = (h) => S.p.slice(a, b + 1).map((p, k) => p.clone().addScaledVector(N[k], h));
  o.a(mat(), bande(ou(dz), N, w * 0.97, 0.075, { sale: 0.4, graine: i })); const g = bande(ou(dz + 0.045), N, w * 0.9, 0.004, { nv: 2 }), uv = g.attributes.uv; let m = 0; for (let k = 0; k < uv.count; k++) m = Math.max(m, uv.getX(k)); for (let k = 0; k < uv.count; k++) uv.setX(k, uv.getX(k) / m); o.a(piqure(fil), g);
}
const W = 1.75, E = 0.075;
const pose = (o, S, mat = jaune, w = W, g = 0) => o.a(mat(), bande(S.p, S.n, w, E, { sale: 0.55, graine: g }));

// ------------------------------------------------------------------ harnais
const HB = 0.27;   // hauteur du plan de la boucle au-dessus de la sangle
/** Boucle à passant de tôle emboutie, plan XY, passage selon Y : cadre, deux fentes, barre centrale. */
function boucle(o) {
  const a = M.forge;
  o.a(a, tole(rect(2.5, 1.96, 0.3), 0.13, [rect(1.92, 0.42, 0.08, 0, 0.52), rect(1.92, 0.42, 0.08, 0, -0.52)], 0.045, 3));
  for (const s of [-1, 1]) o.a(a, tuyau([[-1.0, s * 0.86, 0.02], [1.0, s * 0.86, 0.02]], 0.1, { seg: 1, radial: 14 }));
}
/** Sangle enfilée dans la boucle posée au rang i : sous le bord du cadre, dans la fente, par-dessus la barre du milieu, et
 *  retour par l'autre fente. sup : couche de plus (bout libre) ; de, a : étendue en pouces de part et d'autre du rang. */
function enfile(S, i, { sup = 0, de = null, a = null } = {}) {
  const l = [0]; for (let k = 1; k < S.p.length; k++) l.push(l[k - 1] + S.p[k].distanceTo(S.p[k - 1]));
  const L = l[l.length - 1], x0 = de == null ? 0 : l[i] + de, x1 = a == null ? L : l[i] + a, pas = 0.09, n = Math.round((x1 - x0) / pas), P = [], N = []; let j = 0;
  for (let k = 0; k <= n; k++) {
    const x = x0 + (x1 - x0) * k / n; while (j < l.length - 2 && x > l[j + 1]) j++; const t = Math.min(1, Math.max(0, (x - l[j]) / (l[j + 1] - l[j]))), nn = S.n[j].clone().lerp(S.n[j + 1], t).normalize(), h = (HB + 0.112) * (1 - rampe(0.22, 0.8, Math.abs(x - l[i]))) + sup * 0.085;
    P.push(S.p[j].clone().lerp(S.p[j + 1], t).addScaledVector(nn, h)); N.push(nn);
  }
  return { p: P, n: N };
}
/** Oriente un objet à la place du rang i d'une sangle : Y local = sangle, Z = dehors. */
function surSangle(o, S, i, h, fn) {
  const T = S.p[Math.min(S.p.length - 1, i + 1)].clone().sub(S.p[Math.max(0, i - 1)]).normalize(), N = S.n[i].clone().addScaledVector(T, -S.n[i].dot(T)).normalize(), X = T.clone().cross(N), m = new THREE.Matrix4().makeBasis(X, T, N).setPosition(S.p[i].clone().addScaledVector(N, h));
  o.pile.push(o.pile[o.pile.length - 1].clone().multiply(m)); fn(); o.pile.pop();
}
/** Passant élastique noir autour d'une sangle. */
function passant(s, S, i, h) { surSangle(s, S, i, h, () => s.a(noire(), bande(arc(0, 0, 1, 0, 360, 40).map(([x, y]) => V(x * 0.98, 0, y * (0.12 + h * 0.8))), arc(0, 0, 1, 0, 360, 40).map(([x, y]) => V(x * 0.15, 0, y).normalize()), 0.55, 0.05, { nv: 3, sale: 0.3 }))); }
export function harnais() {
  const s = new Lot(), b = new Lot(), pl = new Lot(), d = new Lot(), yD = 53;
  for (const c of [-1, 1]) {
    // Bretelle : de la plaque dorsale par-dessus l'épaule, devant la poitrine, jusqu'à la hanche.
    const br = tendre([[c * 0.75, yD + 0.6, -5], [c * 2.3, 56, -4.4], [c * 3.9, 58.6, -1.5], [c * 4.1, 58.7, 1.2], [c * 4.2, 55, 4.6], [c * 4.2, 50, 5], [c * 4.7, 44, 4.4], [c * 6.0, 38.5, 2.4], [c * 6.75, 34.95, 0.5]], 0.03, { n: 130 }); pose(s, br, jaune, W, 3 + c);
    // Dos : les sangles se croisent sous la plaque et vont à la hanche opposée.
    const ds = tendre([[-c * 0.8, yD + 1, -5], [c * 0.4, yD - 2.2, -5], [c * 2.4, 47.5, -4.6], [c * 4.8, 42, -3.4], [c * 6.2, 38, -1.4], [c * 7, 34.7, 0]], c > 0 ? 0.2 : 0.285, { n: 100 }); pose(s, ds, jaune, W, 8 + c);
    // Tour de cuisse : haut dehors, bas dedans, derrière sous la fesse.
    const cu = tendre([[c * 7.3, 34.6, 0], [c * 6.3, 33.2, 3.2], [c * 3.6, 31.6, 4.2], [c * 1.2, 30.2, 2.4], [c * 0.55, 29.4, 0], [c * 1.2, 30, -2.4], [c * 3.6, 31.4, -4.1], [c * 6.3, 33.2, -3]], 0.12, { n: 110, ferme: true, tours: 6 }); const ib = 16; pose(s, enfile(cu, ib), jaune, W, 15 + c);
    // Pièces cousues : hanche, haut de bretelle ; passant élastique noir ; bout libre de la sangle de cuisse.
    couture(s, br, 116, 3); couture(s, ds, 98, 3); couture(s, br, 84, 2.4); couture(s, cu, 3, 2.6, { dz: 0.1 });
    for (const i of [72, 102]) passant(s, br, i, 0.02);
    surSangle(b, cu, ib, HB, () => boucle(b)); couture(s, cu, 42, 1.6);
    // Bout libre : ressort de la boucle et suit la sangle de cuisse, tenu par un passant élastique.
    const bl = enfile(cu, ib, { sup: 1, de: -0.05, a: 3.9 }); pose(s, bl, jaune, W, 30 + c); couture(s, bl, bl.p.length - 5, 0.6, { dz: 0.05 }); passant(s, cu, ib + 8, 0.05);
  }
  // Sangle de poitrine et sangle sous-fessière.
  const po = tendre([[-4.3, 50.4, 4.8], [-2.2, 50.2, 5.1], [0, 50.1, 5.3], [2.2, 50.2, 5.1], [4.3, 50.4, 4.8]], 0.24, { n: 70 }); pose(s, enfile(po, 35), jaune, W, 40); couture(s, po, 6, 2.2, { dz: 0.06 }); surSangle(b, po, 35, HB, () => boucle(b));
  { const bl = enfile(po, 35, { sup: 1, de: -0.05, a: 2.7 }); pose(s, bl, jaune, W, 44); couture(s, bl, bl.p.length - 5, 0.6, { dz: 0.05 }); passant(s, po, 50, 0.05); }
  const sf = tendre([[-6.9, 35.6, -0.6], [-5.2, 33.6, -3.9], [-2.4, 32.7, -5], [0, 32.5, -4.7], [2.4, 32.7, -5], [5.2, 33.6, -3.9], [6.9, 35.6, -0.6]], 0.37, { n: 100, tours: 10 }); sf.n.forEach((v, i) => { const [a, b] = coupe(sf.p[i].y); v.set(sf.p[i].x / (a * a), 0, sf.p[i].z / (b * b)).normalize(); }); pose(s, sf, jaune, W, 50); couture(s, sf, 5, 2.4); couture(s, sf, 95, 2.4);
  // Plaque dorsale moulée, à quatre fentes, épousant le dos.
  const zd = (x, y, off) => { const p = V(x, y, -6); for (let i = 0; i < 12; i++) p.z += (F(p) - off) * 0.7; return p.z; };
  const z0 = zd(0, yD, 0.45), ct = arrondi([[-1.9, -2.7], [1.9, -2.7], [2.9, 0.2], [2.3, 2.6], [-2.3, 2.6], [-2.9, 0.2]], 0.7, 8), g = tole(ct, 0.2, [arrondi([[-1.75, 0.35], [-0.75, 0.75], [-0.75, 1.9], [-1.75, 1.9]], 0.2, 4), arrondi([[1.75, 0.35], [1.75, 1.9], [0.75, 1.9], [0.75, 0.75]], 0.2, 4), arrondi([[-1.3, -1.9], [-0.45, -1.9], [-0.45, -0.7], [-1.6, -0.7]], 0.2, 4), arrondi([[1.3, -1.9], [1.6, -0.7], [0.45, -0.7], [0.45, -1.9]], 0.2, 4)], 0.07, 3);
  { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - 0.035 * p.getX(i) ** 2); } pl.a(M.noir, g, [0, yD, z0], [0, 180, 0]);
  pl.a(M.noir, boite(1.9, 0.5, 0.3, 0.1, 3), [0, yD + 0.05, z0 - 0.14]);
  // Anneau en D forgé : barre dans la bride de la plaque, boucle qui retombe vers l'arrière sous le poids de la longe.
  const an = [], R = 1.13, rf = 0.17; an.push([-R, 0, 0], [-R, -0.5, 0], ...arc(0, -0.75, R, 180, 360, 24).slice(0), [R, -0.5, 0], [R, 0, 0], [0.6, 0.02, 0], [-0.6, 0.02, 0]);
  const pD = [0, yD + 0.05, z0 - 0.34], inc = 38; d.a(M.forge, tuyau(an, rf, { ferme: true, seg: 90, radial: 18 }), pD, [inc, 0, 0]);
  const pt = V(0, -0.75 - R, 0).applyEuler(new THREE.Euler(inc * RAD, 0, 0)).add(V(pD));
  return { sangles: s.fin(), boucles: b.fin(), plaque: pl.fin(), anneau: d.fin(), pointe: [pt.x, pt.y, pt.z], rf };
}

// ------------------------------------------------------------------ mousquetons
/** Mousqueton à double verrouillage, plan XY, œil centré à l'origine, crochet vers +Y ; rend la hauteur intérieure du sommet. */
export function mousqueton(o, { k = 1, large = 1, long = 1 } = {}) {
  const a = M.forge, X = (x) => x * large * k, Y = (y) => y * long * k, c = Y(3.3), R = X(0.86);
  const corps = [[0, 0.55 * k, 0], [X(-0.42), Y(1.05), 0], [X(-0.82), Y(1.75), 0], [-R, Y(2.6), 0], ...arc(0, c, R, 180, 20, 14), [X(0.84), c - 0.1 * k, 0]];
  o.a(a, tuyau(corps, (t) => k * (0.2 + 0.07 * Math.sin(Math.PI * Math.min(1, t * 1.15)) - 0.05 * rampe(0.9, 1, t)), { seg: 70, radial: 18, plat: 0.8 }));
  // Œil forgé, nez inférieur qui porte l'axe du doigt.
  o.a(a, tuyau(arc(0, 0, 0.5 * k, 0, 360, 40).slice(0, -1), 0.17 * k, { ferme: true, brut: true, radial: 14 }));
  o.a(a, tuyau([[0, 0.5 * k, 0], [X(0.35), Y(0.85), 0], [X(0.62), Y(1.12), 0]], (t) => k * (0.23 - 0.02 * t), { seg: 14, radial: 14, plat: 0.85 }));
  // Doigt en tôle pliée, axe, rivet du bec ; levier de sûreté au dos.
  const p = [X(0.6), Y(1.05)], q = [X(0.84), c - 0.02 * k], L = Math.hypot(q[0] - p[0], q[1] - p[1]), an = Math.atan2(q[1] - p[1], q[0] - p[0]) / RAD - 90;
  o.dans([p[0], p[1], 0], [0, 0, an], () => { for (const s of [-1, 1]) o.a(M.zinc, tole(arrondi([[-0.2 * k, -0.2 * k], [0.2 * k, -0.2 * k], [0.16 * k, L + 0.12 * k], [-0.14 * k, L + 0.12 * k]], 0.12 * k), 0.06 * k, [], 0.012), [0, 0, s * 0.26 * k]); o.a(M.zinc, boite(0.07 * k, L - 0.25 * k, 0.5 * k, 0.03), [0.17 * k, L / 2, 0]); o.a(M.acier, cyl(0.09 * k, 0.68 * k, 16), [0, 0, 0], [90, 0, 0]); });
  const m = [[X(-0.5) - 0.18 * k, Y(1.0)], [X(-0.86) - 0.3 * k, Y(1.75)], [-R - 0.33 * k, Y(2.5)]];
  o.a(M.zinc, tuyau(m.map(([x, y]) => [x, y, 0]), 0.055 * k, { seg: 20, radial: 10, plat: 4.2 })).a(M.acier, cyl(0.08 * k, 0.62 * k, 16), [X(-0.45), Y(1.12), 0], [90, 0, 0]);
  return c + R - 0.26 * k;
}

// ------------------------------------------------------------------ longe de 6 pi
const Z = (o, p, n, w, mat, g) => o.a(mat(), bande(p, n, w, 0.09, { nv: 5, sale: 0.6, graine: g }));
/** sens = −1 : la sangle s'étale au sol vers l'arrière du harnais ; +1 : vers l'avant (harnais accroché dos à la paroi). */
export function longe({ pointe: [px, py, pz], rf }, sens = -1) {
  const o = new Lot(); let top = 0;
  const t = new Lot(), hi = mousqueton(t, {}); top = py + rf - hi;
  o.dans([px, top, pz], [0, 90, 0], () => mousqueton(o, {}));
  // Boucle de sangle dans l'œil, cousue ; absorbeur dans sa housse, étiquette ; sangle jusqu'au sol.
  const bz = (y, h) => { const p = lisse([[px, y - 2.1, pz + 0.09], [px, y - 0.6, pz + 0.16], [px, y + 0.18, pz + 0.2], [px, y + 0.34, pz], [px, y + 0.18, pz - 0.2], [px, y - 0.6, pz - 0.16], [px, y - 2.1, pz - 0.09]], 40), c = V(px, y - 0.4, pz); Z(o, p, p.map((q) => q.clone().sub(c).setX(0).setY(q.y > y ? q.y - y : 0).normalize()), h, noire, 60); };
  const y0 = top - 0.02; bz(y0 - 0.05 - 0.17, 0.95);
  const ya = y0 - 1.9, h = 6.4, w = 2.1;
  const hs = matiere('housse-absorbeur', { color: 0x26282b, roughness: 0.72 }, 'rubber', { fine: 0.05, wave: 0.05 });
  o.a(hs, tole(rect(w, h, 0.4), 1.25, [], 0.32, 5), [px, ya - h / 2, pz]);
  for (const y of [ya - 0.28, ya - h + 0.28]) o.a(hs, boite(w + 0.08, 0.34, 1.32, 0.14, 3), [px, y, pz]);
  o.a(imprime('absorbeur-etiquette', 0xe9e7df, [420, 900], (x, W, H) => { x.fillStyle = '#f2f0e8'; x.fillRect(0, 0, W, H); x.fillStyle = '#e8ab0e'; x.fillRect(0, 0, W, H * 0.2); texte(x, 'ABSORBEUR', W / 2, H * 0.07, H * 0.05, W * 0.86); texte(x, "D'ÉNERGIE", W / 2, H * 0.145, H * 0.045, W * 0.8); texte(x, 'LONGE DE 6 pi', W / 2, H * 0.27, H * 0.045, W * 0.86); texte(x, 'INSPECTEZ AVANT', W / 2, H * 0.8, H * 0.036, W * 0.86, { couleur: '#c4171d' }); texte(x, 'CHAQUE USAGE', W / 2, H * 0.855, H * 0.036, W * 0.86, { couleur: '#c4171d' }); lignes(x, W * 0.08, H * 0.36, W * 0.84, 12, H * 0.032, H * 0.011, '#444', 7); crasse(x, W, H, { seed: 33, voile: 0.12, bas: 0.22, points: 40, traits: 8 }); }, { roughness: 0.5 }), face(rect(1.6, 3.5, 0.12)), [px, ya - h / 2 - 0.1, pz - 0.632], [0, 180, 0]);
  // Longueur hors tout de 72 po, du sommet du mousqueton au bout du crochet à armature (8,4 po).
  const yb = ya - h + 0.1, reste = 72 - (top + hi - yb) - 8.4, sol = 0.05, rr = 1.6, P = [], N = [], chute = yb - sol - rr, arcL = rr * Math.PI / 2, fin = reste - chute - arcL;
  for (let i = 0; i <= 60; i++) { const q = i / 60; P.push(V(px + 0.35 * Math.sin(q * 3.1), yb - chute * q, pz + 0.55 * Math.sin(q * Math.PI) )); N.push(V(0.12 * Math.sin(q * 3), 0, sens).normalize()); }
  for (let i = 1; i <= 14; i++) { const a = (i / 14) * Math.PI / 2; P.push(V(P[60].x + 0.06 * Math.sin(a), sol + rr - rr * Math.sin(a), pz + sens * rr * (1 - Math.cos(a)))); N.push(V(0, Math.sin(a), sens * Math.cos(a))); }
  const e = P[P.length - 1].clone(); for (let i = 1; i <= 34; i++) { const q = i / 34; P.push(V(e.x + 1.4 * q * q, sol + 0.22 * Math.sin(q * Math.PI) ** 2 + (q > 0.9 ? 0.25 * (q - 0.9) * 10 * 0.6 : 0), e.z + sens * fin * q)); N.push(V(0, 1, 0)); }
  Z(o, P, N, 1, noire, 70);
  const S = { p: P, n: N }; couture(o, S, 4, 2.4, { w: 1, mat: noire, fil: 'jaune', dz: 0.09 }); couture(o, S, P.length - 5, 2.4, { w: 1, mat: noire, fil: 'jaune', dz: 0.1 });
  // Crochet à armature couché au sol.
  const b = P[P.length - 1]; o.dans([b.x + 0.12, 0.42, b.z + sens * 0.45], [sens * 90, 0, -4], () => { mousqueton(o, { k: 1.3, large: 1.42, long: 1.3 }); });
  return o.fin();
}

// ------------------------------------------------------------------ bloc rétractable
/** Origine au centre du carter ; ancrage en haut, câble sorti de 17,7 po. */
export function blocRetractable() {
  const o = new Lot(), R = 4.5, e = 1.8, n = peint('carter-noir', 0x2a2c2f, { roughness: 0.5, clearcoat: 0.2 }, { env: 1.5, fine: 0.06 }), j = peint('carter-jaune', 0xe0a312, { clearcoat: 0.3 });
  // Deux coquilles moulées, joint, nervures en rayons, couronne de vis.
  for (const s of [-1, 1]) o.dans([0, 0, 0], [s * 90, 0, 0], () => {
    o.a(n, tour([[0, 1.28], [2.3, 1.28], [2.45, 1.2], [2.6, 1.02], [3.4, 0.98], [3.75, 1.25], [4.0, 1.3], [4.3, 1.12], [4.44, 0.8], [R, 0.4], [R, 0.05], [R - 0.06, 0.02], [0, 0.02]].reverse(), 72, 0.45));
    o.a(j, tour([[0, 1.62], [1.95, 1.62], [2.12, 1.55], [2.2, 1.4], [2.2, 1.2], [0, 1.2]].reverse(), 56, 0.45));
    for (let i = 0; i < 12; i++) { const a = i * 30 + 15; o.a(n, boite(1.25, 0.34, 0.2, 0.08), [3.05 * Math.cos(a * RAD), 1.06, 3.05 * Math.sin(a * RAD)], [0, -a, 0]); }
    for (let i = 0; i < 6; i++) { const a = i * 60 + 30; o.a(M.zinc, cyl(0.2, 0.14, 20), [3.98 * Math.cos(a * RAD), 1.34, 3.98 * Math.sin(a * RAD)]).a(M.creux, hexa(0.18, 0.02), [3.98 * Math.cos(a * RAD), 1.411, 3.98 * Math.sin(a * RAD)]); }
  });
  o.a(M.gomme, tour([[R - 0.1, -0.05], [R + 0.05, -0.05], [R + 0.05, 0.05], [R - 0.1, 0.05]], 72), [0, 0, 0], [90, 0, 0]);
  const im = imprime('bloc-etiquette', 0xeceae0, [640, 640], (x, W, H) => {
    x.fillStyle = '#f2f0e8'; x.fillRect(0, 0, W, H); x.fillStyle = '#17181a'; x.fillRect(0, H * 0.3, W, H * 0.24); texte(x, 'BLOC', W / 2, H * 0.19, H * 0.1, W * 0.5); texte(x, 'RÉTRACTABLE', W / 2, H * 0.42, H * 0.12, W * 0.86, { couleur: '#f2b81c' });
    texte(x, 'CÂBLE D\'ACIER  1/8 po', W / 2, H * 0.61, H * 0.045, W * 0.78); texte(x, 'INSPECTEZ AVANT', W / 2, H * 0.71, H * 0.045, W * 0.66, { couleur: '#c4171d' }); texte(x, 'CHAQUE USAGE', W / 2, H * 0.78, H * 0.045, W * 0.6, { couleur: '#c4171d' }); lignes(x, W * 0.33, H * 0.86, W * 0.34, 2, H * 0.035, H * 0.013, '#444', 3); crasse(x, W, H, { seed: 19, voile: 0.1, bas: 0.14, points: 60, traits: 14, coul: 1 });
  }, { roughness: 0.42 });
  for (const s of [1, -1]) o.a(im, face(rond(0, 0, 1.86, 56)), [0, 0, s * 1.635], [0, s > 0 ? 0 : 180, 0]);
  // Tête d'ancrage : chape moulée, émerillon, anneau, mousqueton.
  o.a(n, tole(arrondi([[-1.5, 3.9], [1.5, 3.9], [0.95, 5.35], [-0.95, 5.35]], [0, 0, 0.4, 0.4]), 1.3, [], 0.16, 3));
  o.a(M.forge, tour([[0, 5.2], [0.6, 5.2], [0.62, 5.26], [0.62, 5.5], [0.52, 5.62], [0.32, 5.68], [0.3, 5.95], [0, 5.95]], 28));
  o.a(M.forge, tuyau(arc(0, 6.55, 0.62, 0, 360, 40).slice(0, -1), 0.17, { ferme: true, brut: true, radial: 16 }));
  // Le mousqueton pend d'un ancrage non montré : son œil n'est pas chargé, le crochet tient l'anneau, tête en bas.
  const t = new Lot(), hi = mousqueton(t, {}); o.dans([0, 6.55 + 0.62 - 0.17 + hi, 0], [0, 90, 180], () => mousqueton(o, {}));
  // Sortie de câble : guide, butée de caoutchouc, manchons, cosse, émerillon et mousqueton.
  o.a(n, tole(arrondi([[-0.95, -5.0], [0.95, -5.0], [1.4, -3.9], [-1.4, -3.9]], [0.3, 0.3, 0, 0]), 1.2, [], 0.16, 3)).a(M.zinc, tour([[0.1, -5.25], [0.36, -5.25], [0.46, -5.05], [0.46, -4.9], [0.1, -4.9]], 28));
  const yF = -5.1 - 17.7, x0 = 0.03; const tor = surface('cable-torons', 0x9a9c9c, 128, (u, v) => { const a = (v * 7 + u * 7) % 1, h = Math.sin(Math.PI * a), k = 0.45 + 0.55 * h; return [186 * k, 188 * k, 186 * k, h, 0.45]; }, { metalness: 0.55, bumpScale: 1 });
  o.a(tor, tuyau([[0, -5, 0], [x0, -12, 0.03], [0, yF + 3.2, 0]], 0.0625, { seg: 24, radial: 14 }));
  o.a(M.gomme, tour([[0, 0], [0.42, 0.02], [0.5, 0.12], [0.5, 1.0], [0.42, 1.15], [0.2, 1.35], [0, 1.35]], 28), [0, yF + 3.1, 0]);
  const boucleC = [[0.02, yF + 3.1, 0], [0.12, yF + 2.2, 0], [0.42, yF + 1.35, 0], [0.38, yF + 0.72, 0], [0, yF + 0.5, 0], [-0.38, yF + 0.72, 0], [-0.42, yF + 1.35, 0], [-0.12, yF + 2.2, 0], [-0.05, yF + 2.9, 0]];
  o.a(tor, tuyau(boucleC, 0.0625, { seg: 60, radial: 12 })).a(M.zinc, tuyau(boucleC.slice(2, 7).map(([x, y, z]) => [x * 0.86, y + 0.04, z]), 0.1, { seg: 30, radial: 10, plat: 1.5 }));
  for (const y of [2.35, 2.85]) o.a(M.alu, boite(0.36, 0.42, 0.22, 0.09, 3), [0, yF + y, 0]);
  // L'œil passe dans la cosse et porte dans son creux (rayon intérieur 0,33 sous une cosse qui monte à 0,64).
  o.dans([0, yF + 0.31, 0], [180, 90, 0], () => { mousqueton(o, {}); });
  return o.fin();
}
