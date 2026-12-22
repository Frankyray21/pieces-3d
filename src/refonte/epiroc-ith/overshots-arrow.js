// Overshots Arrow 3S (repêcheurs au câble) : surface P016, P030, P047, P051 ; souterrain P070, P079, P089, P091.
// Bouche (nez) à x = 0, câble vers +X. Les cliquets jouent dans le plan XY ; leurs axes sont selon Z. Cotes : RELEVE-arrow.md.
import {
  THREE, S, M, MM, PO, PI, TAU, adoucir, trou, lumiere, perce, filet, brin, ressort, goupille, tourner, bille, sixpans, ecrou, radial, maille, pose, fondre, eclate, VUE,
} from '../_ith/outils.js';
import { withFinish } from '../../viewer/materials.js';

const mm = (l) => l.map((p) => p.map((v) => v * MM));
const PIN = { P14: 0.25 * PO / 2, P516: (5 / 16) * PO / 2, P716: (7 / 16) * PO / 2, P316: (3 / 16) * PO / 2 };

// Bruni noir des planches 30 à 51 et 79, un peu éclairci pour que les méplats restent lisibles.
const NUIT = withFinish(Object.assign(new THREE.MeshStandardMaterial({ color: 0x64666b, metalness: 0.8, roughness: 0.42 }), { name: 'bruniNuit', polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }), 'oxide', { tint: 0.14, rough: 0.28, wave: 0.001, fine: 0.015, env: 2.4 });
const OMBRE = withFinish(Object.assign(new THREE.MeshStandardMaterial({ color: 0x4b4d50, metalness: 0.75, roughness: 0.42 }), { name: 'noirArrow', polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }), 'oxide', { tint: 0.14, rough: 0.28, wave: 0.001, fine: 0.015, env: 2.3 });

// Planche 16 : corps olive satinés, crochets gris clair, barre, tube et tige d'aciers un peu différents (brut étiré, huilé, rectifié).
const teinte = (n, color, metalness, roughness, fin, o) => withFinish(Object.assign(new THREE.MeshStandardMaterial({ color, metalness, roughness }), { name: n, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }), fin, o);
const OLIVE = teinte('oliveSatin', 0x5f5f58, 0.72, 0.5, 'oxide', { tint: 0.2, rough: 0.3, wave: 0.001, fine: 0.015, env: 2.2, large: 0.25 });
const CROCHET = teinte('crochetClair', 0xe2e2de, 0.35, 0.5, 'machined', { tint: 0.08, rough: 0.2, wave: 0.001 });
const BARRE = teinte('barreEtiree', 0xe6e7e4, 0.78, 0.36, 'machined', { tint: 0.1, rough: 0.22, wave: 0.0006, fine: 0.012, large: 0.2, tache: 0.5, env: 2.7 });
const TUBE = teinte('tubeHuile', 0xdcdddb, 0.78, 0.38, 'machined', { tint: 0.13, rough: 0.24, wave: 0.0006, fine: 0.012, large: 0.24, tache: 0.5, env: 2.6 });
const CUIVRE = teinte('cuivreRouge', 0x642d1c, 0.8, 0.42, 'machined', { tint: 0.14, rough: 0.24, wave: 0.001 }); // manchons brun-rouge de la p. 16
const TIGEC = teinte('tigeRectifiee', 0xb9bab8, 0.92, 0.3, 'machined', { tint: 0.06, rough: 0.16, wave: 0.001 });

// ------------------------------------------------------------------ pièces tournées
/** Pièce tournée : contour [[x, r], …] par l'extérieur vers +X ; creux : refermé par l'alésage. Normales tirées des faces. */
function tour(contour, m = 'acier', { seg = 64, creux = false, arc = TAU, a0 = 0 } = {}) {
  const pr = creux ? [...contour, contour[0]] : contour, p = [];
  const pt = ([x, r], k) => { const a = a0 + (k * arc) / seg; return [x, r * Math.cos(a), r * Math.sin(a)]; };
  for (let i = 0; i + 1 < pr.length; i++) {
    const [u, v] = [pr[i], pr[i + 1]];
    if (Math.abs(u[0] - v[0]) + Math.abs(u[1] - v[1]) < 1e-9) continue;
    for (let k = 0; k < seg; k++) {
      const a = pt(u, k), b = pt(v, k), c = pt(v, k + 1), d = pt(u, k + 1);
      if (v[1] > 1e-9) p.push(...a, ...c, ...b);
      if (u[1] > 1e-9) p.push(...a, ...d, ...c);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals();
  return maille(S.creaseNormals(g, 0.42), m, creux);
}
const tube = (x0, x1, ro, ri, m, { c = 0.0006, seg = 64 } = {}) => tour([[x0, ro - c], [x0 + c, ro], [x1 - c, ro], [x1, ro - c], [x1, ri + c], [x1 - c, ri], [x0 + c, ri], [x0, ri + c]], m, { creux: true, seg });
const barre = (x0, x1, r, m, { c = 0.0006, seg = 48 } = {}) => tour([[x0, 0], [x0, r - c], [x0 + c, r], [x1 - c, r], [x1, r - c], [x1, 0]], m, { seg });
/** Butée à billes : deux bagues, cage de laiton, douze billes. */
function butee(x0, x1, ro, ri) {
  const L = x1 - x0, rm = (ro + ri) / 2, e = L * 0.3, g = [tube(x0, x0 + e, ro, ri, 'inox', { c: L * 0.05, seg: 48 }), tube(x1 - e, x1, ro, ri, 'inox', { c: L * 0.05, seg: 48 }), tube((x0 + x1) / 2 - L * 0.1, (x0 + x1) / 2 + L * 0.1, rm + L * 0.2, rm - L * 0.2, 'laiton', { c: L * 0.02, seg: 40 })];
  for (let i = 0; i < 12; i++) { const a = (i * TAU) / 12, b = maille(new THREE.SphereGeometry(L * 0.27, 14, 9), 'poli'); b.position.set((x0 + x1) / 2, rm * Math.cos(a), rm * Math.sin(a)); g.push(b); }
  return fondre(g);
}
/** Graisseur en laiton, pied au rayon r, sortant à l'angle a. */
const graisseur = (x, r, a, k) => radial(S.group(sixpans(0, 0.003 * k, 0.0072 * k, 0, 'laiton'), tour([[0.003 * k, 0], [0.003 * k, 0.003 * k], [0.0055 * k, 0.0021 * k], [0.007 * k, 0.0021 * k], [0.0085 * k, 0.0031 * k], [0.0098 * k, 0.0026 * k], [0.0108 * k, 0.0012 * k], [0.0108 * k, 0]], 'laiton', { seg: 24 })), x, r, a);

// ------------------------------------------------------------------ pièces à méplats, fendues ou percées de part en part
const interp = (pr, x) => {
  if (x <= pr[0][0]) return pr[0][1];
  for (let i = 0; i + 1 < pr.length; i++) if (x <= pr[i + 1][0]) return pr[i][1] + ((pr[i + 1][1] - pr[i][1]) * (x - pr[i][0])) / (pr[i + 1][0] - pr[i][0] || 1);
  return pr[pr.length - 1][1];
};
/** Rayon extérieur en (x, a) d'un profil coupé de méplats { a, k (× rayon) ou d (m), x0, x1 }. */
const coupe = (pr, plats) => (x, a) => {
  const R = interp(pr, x); let r = R;
  for (const p of plats) if (x >= (p.x0 ?? -9) - 1e-6 && x <= (p.x1 ?? 9) + 1e-6) { const c = Math.cos(a - p.a); if (c > 0.05) r = Math.min(r, (p.d ?? p.k * R) / c); }
  return r;
};
/** Ôte les triangles sans aire et remplace les normales nulles (elles s'allument en points blancs au rendu). */
function sain(g) {
  const p = g.attributes.position, n = g.attributes.normal, P2 = [], N2 = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); b.cross(c);
    if (!(b.length() > 1e-13)) continue;
    b.normalize();
    for (let k = i; k < i + 3; k++) { v.fromBufferAttribute(n, k); if (!(v.length() > 0.5)) v.copy(b); P2.push(p.getX(k), p.getY(k), p.getZ(k)); N2.push(v.x, v.y, v.z); }
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N2, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P2.length / 3) * 2), 2));
  return o;
}
const refaire = (g, f) => { // déplace les sommets, puis normales neuves (arêtes vives au-delà de 20°)
  const geo = g.children[0].geometry, p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...f(p.getX(i), p.getY(i), p.getZ(i)));
  geo.computeVertexNormals();
  const n = sain(S.creaseNormals(geo, 0.36)); n.userData.edgeAngle = 40; g.children[0].geometry = n;
  return g;
};
/** Corps percé (outil commun) dont l'extérieur est coupé de méplats. */
const percePlat = (ext, int, trous, plats, m) => { const ro = coupe(ext, plats); return refaire(perce(ext, int, trous, m), (x, y, z) => { const a = Math.atan2(z, y), r = Math.hypot(y, z), n = Math.min(r, ro(x, a)); return [x, n * Math.cos(a), n * Math.sin(a)]; }); };
const dicho = (f, a, b) => { for (let i = 0; i < 40; i++) { const c = (a + b) / 2; if (f(c) > 0) a = c; else b = c; } return (a + b) / 2; };
/**
 * Corps massif de profil [[x, r]] (x strictement croissant) à méplats, fendu de part en part selon Y (fente : { x0, x1, h } demi-épaisseur h)
 * et percé selon Z (trous : { x, y, rx, ry, un }) ; un : perçage d'un seul côté (+1 devant). Les parois sont de vrais perçages droits.
 */
function masse(prof, { plats = [], fente = null, trous = [] } = {}, m = 'olive') {
  const d = 0.0004, xs = new Set(prof.map((p) => p[0])); let pr = prof;
  if (fente) {
    for (const x of [fente.x0 - d, fente.x0, fente.x1, fente.x1 + d]) if (x > prof[0][0] && x < prof[prof.length - 1][0]) xs.add(x);
    pr = [...xs].sort((a, b) => a - b).map((x) => [x, interp(prof, x)]);
  }
  // droit d'un nœud du profil à l'autre, comme les facettes : un méplat qui commence entre deux nœuds ne creuse pas la joue de la fente
  const net = coupe(pr, plats), ro = (x, a) => { let i = 0; while (i + 2 < pr.length && x > pr[i + 1][0]) i++; const [u, v] = [pr[i][0], pr[i + 1][0]], t = Math.min(1, Math.max(0, (x - u) / (v - u))); return net(u, a) * (1 - t) + net(v, a) * t; };
  const cont = [], E = 0.0002;
  const h = (x) => (fente && x > fente.x0 - d / 2 && x < fente.x1 + d / 2 ? fente.h : 0);
  if (fente) {
    const X = pr.map((p) => p[0]).filter((x) => x > fente.x0 - d / 2 && x < fente.x1 + d / 2);
    const XX = X.flatMap((x, i) => (i ? [(X[i - 1] + x) / 2, x] : [x]));
    const b = XX.map((x) => [x, dicho((a) => fente.h - ro(x, a) * Math.sin(a), 0, PI / 2)]);
    if (fente.x1 >= prof[prof.length - 1][0]) b.push([fente.x1 + 0.01, b[b.length - 1][1]]);
    if (fente.x0 <= prof[0][0]) b.unshift([fente.x0 - 0.01, b[0][1]]);
    cont.push([...b, ...b.map(([x, a]) => [x, -a]).reverse()], [...b.map(([x, a]) => [x, PI - a]), ...b.map(([x, a]) => [x, PI + a]).reverse()]);
  }
  for (const t of trous) {
    const n = 36, c = t.contour ?? Array.from({ length: n }, (_, i) => [t.x + t.rx * Math.cos((i * TAU) / n + 0.02), t.y + (t.ry ?? t.rx) * Math.sin((i * TAU) / n + 0.02)]);
    const f = c.map(([x, y]) => [x, dicho((a) => ro(x, a) * Math.cos(a) - y, 0, PI)]);
    if (t.un !== -1) cont.push(f);
    if (t.un !== 1) cont.push(f.map(([x, a]) => [x, TAU - a]));
  }
  const g = refaire(perce(pr, pr.map(([x]) => [x, E]), cont, m), (x, y, z) => {
    const a = Math.atan2(z, y), r = Math.hypot(y, z), R = ro(x, a);
    if (r > E * 1.6) { // bord de la fente posé sur la joue : entre deux points du contour, il s'en écarte d'un dixième sur les cônes
      const n = Math.min(r, R), z1 = n * Math.sin(a), f = h(x); return [x, n * Math.cos(a), f && Math.abs(Math.abs(z1) - f) < 0.0002 ? Math.sign(z1) * f : z1];
    }
    const q = R * Math.sin(a); return [x, R * Math.cos(a), Math.sign(q) * Math.min(h(x), Math.abs(q))];
  });
  g.userData.hasInterior = true;
  return g;
}
const CARRE = [0, PI / 2, PI, -PI / 2].map((a) => ({ a, k: 0.866 })); // carré à angles ronds du corps (méplats de 60°)

// ------------------------------------------------------------------ câble et émerillon (mêmes numéros sur les huit planches)
const EM = { r: 15.9, collier: 14, tete: 38 }; // mm
/** Manchon Nicopress ovale : deux conduits, flancs creusés. xc : milieu. */
function nicopress(xc, m = 'cuivre') {
  const L = 25, e = 2.65, R = 4.5, demi = [];
  for (let i = 0; i <= 20; i++) { const a = -PI / 2 + (i * PI) / 20; demi.push([e + R * Math.cos(a), R * Math.sin(a)]); }
  const creux = Array.from({ length: 7 }, (_, i) => { const x = e - (2 * e * (i + 1)) / 8; return [x, R - 0.75 * Math.cos((x / e) * (PI / 2)) ** 2]; }); // taille entre les deux conduits
  const f = new THREE.Shape([...demi, ...creux, ...demi.map(([x, y]) => [-x, -y]), ...creux.map(([x, y]) => [-x, -y])].map(([x, y]) => new THREE.Vector2(x, y)));
  for (const s of [1, -1]) { const h = new THREE.Path(); h.absarc(s * e, 0, 2.45, 0, TAU, true); f.holes.push(h); }
  const n = 5, g = new THREE.ExtrudeGeometry(f, { depth: L, bevelEnabled: false, steps: 2 * n, curveSegments: 14 }), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { // arêtes des bouts tombées, sans toucher aux conduits
    const k = Math.round((p.getZ(i) / L) * 2 * n), b = Math.min(k, 2 * n - k), x = p.getX(i), y = p.getY(i), d = Math.hypot(Math.max(0, Math.abs(x) - e), y);
    if (b < 2) p.setZ(i, k <= n ? b * 0.6 : L - b * 0.6);
    if (!b && d > 3.2) p.setXY(i, x * (1 - 0.5 / Math.hypot(x, y)), y * (1 - 0.5 / Math.hypot(x, y)));
  }
  g.scale(MM, MM, MM); g.translate(0, 0, (-L / 2) * MM); g.rotateY(PI / 2); g.computeVertexNormals();
  const o = new THREE.Group(); o.add(maille(sain(S.creaseNormals(g, 0.5)), m, true)); o.position.x = xc * MM; return o; // conduits de part et d'autre selon Z
}
/** Câble de 3/16 po : boucle dans l'œil, deux brins dans les manchons, coupés au ras du second (le câble du treuil n'est pas dans la liste). */
function cable(xo, x1, x2) {
  const r = 2.38, e = 2.65, X = xo, pts = [[x2 + 12, -e], [x1 + 14, -e], [x1 - 14, -e], [X + 27, -7.5], [X + 12, -15.5], [X + 3, -17.6], [X - 1.2, -14], [X, -9], [X, 0], [X, 9], [X - 1.2, 14], [X + 3, 17.6], [X + 12, 15.5], [X + 27, 7.5], [x1 - 14, e], [x1 + 14, e], [x2 + 12, e], [x2 + 16, e]];
  const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x * MM, 0, z * MM)), false, 'centripetal');
  const n = 200, f = c.computeFrenetFrames(n, false), l = c.getLength(), out = [];
  for (let s = 0; s < 6; s++) {
    const p = [];
    for (let i = 0; i <= n; i++) { const o = c.getPointAt(i / n), a = (s * TAU) / 6 + (i / n) * (l / 0.032) * TAU; o.addScaledVector(f.normals[i], 1.5 * MM * Math.cos(a)).addScaledVector(f.binormals[i], 1.5 * MM * Math.sin(a)); p.push(o); }
    out.push(brin(new THREE.CatmullRomCurve3(p), n, 0.86 * MM, 'inox'));
  }
  out.push(brin(c, n, 0.9 * MM, 'acierFonce'));
  return out;
}
/** Émerillon : dessus du corps (barre ou corps d'émerillon) à X (mm). Renvoie les pièces à leur place et le bout. */
function emerillon(X, { oeil = 'olive', collier = oeil, ecrous = 'acier', manchon = CUIVRE } = {}) {
  const { r } = EM, hx = X + EM.collier + 0.4, sommet = hx + EM.tete, xo = hx + 19, xt = hx - 68;
  const dome = Array.from({ length: 12 }, (_, i) => { const a = (i / 11) * (PI / 2) * 0.985; return [hx + 22 + 16 * Math.sin(a), r * Math.cos(a)]; });
  const bolt = fondre(
    masse(mm([[hx, r - 0.8], [hx + 0.8, r], ...dome]), { trous: [{ x: xo * MM, y: 0, rx: 4.4 * MM }] }, oeil),
    barre((xt) * MM, (hx + 0.5) * MM, 5.75 * MM, oeil), tour(mm([[hx - 34, 5.7], [hx - 33, 6.3], [hx + 0.4, 6.3], [hx + 0.4, 5.7]]), oeil, { creux: true, seg: 40 }),
    filet((xt + 1) * MM, (hx - 33) * MM, 6.35 * MM, { pas: 1.27 * MM, prof: 0.62 * MM, forme: 'v', m: 'filetHuile', seg: 36 }));
  const bas = X - 20, col = fondre(
    percePlat(mm([[X, 14.4], [X + 0.9, r], [X + 12.4, r], [X + 14, r - 1.6]]), mm([[X, 6.7], [X + 14, 6.7]]), [], [0, 1, 2, 3, 4, 5].map((i) => ({ a: (i * PI) / 3, d: 15.9 * Math.cos((5 * PI) / 36) * MM })), collier),
    tour(mm([[bas, 11.4], [bas + 1.2, 12.5], [X - 3.4, 12.5], [X - 2.4, 11.6], [X + 0.1, 11.6], [X + 0.1, 6.7], [bas, 6.7]]), collier, { creux: true }),
    filet((bas + 1) * MM, (X - 3) * MM, 13.3 * MM, { pas: 2 * MM, prof: 0.85 * MM, forme: 'v' }));
  const roul = butee((bas - 9.2) * MM, (bas - 0.2) * MM, 11.4 * MM, 6.6 * MM);
  const e1 = bas - 9.4, ec = [e1 - 11.1, e1 - 22.4].map((x) => fondre(ecrou(x * MM, (x + 11) * MM, 0.75 * PO, 12.7 * MM, ecrous)));
  const n1 = sommet + 32, n2 = n1 + 31;
  return { manchons: [fondre(nicopress(n1, manchon), cable(xo, n1, n2)), fondre(nicopress(n2, manchon))], bolt, col, roul, ec, bout: sommet, haut: n2 + 12.5 };
}
/** Alésage qui reçoit l'émerillon, sous la face X : [x, r] croissants, de l'épaulement du fond à la face. */
const logement = (X) => [[X - 68, 0], [X - 64, 12.2], [X - 22, 12.2], [X - 21.8, 13.35], [X - 1, 13.35], [X, 14.3]];

// ------------------------------------------------------------------ corps d'overshot et cliquets (cotes de la taille NH, × k pour B)
const PIVOT = [151, 17.5], TIGE = 20.7;
/** Cliquet de levage du côté +Y : crochet vers l'extérieur, branche croisée vers -Y, demi-épaisseur au croisement. */
function cliquet(k, rp, m = 'acier') {
  const [px, py] = PIVOT, j = (rp / MM + 0.15) / k, ep = 10 * k * MM, u = (l) => l.map(([x, y]) => [x * k * MM, y * k * MM]);
  const arc = Array.from({ length: 13 }, (_, i) => { const a = PI + (i * PI) / 12; return [px + j * Math.cos(a), py + j * Math.sin(a)]; });
  const lame = [...adoucir([[53, 1.2], [49, 6], [49.4, 11], [57.5, 20.2], [62.5, 20.4], [63.6, 16.2]], 0.8), [65, 13.6], [67.5, 12.2], [71, 12.1], [75, 13.4], [89, 23.4],
    [px - j - 0.8, 23.8], [px - j, 23], ...arc, [px + j, 23], [px + j + 0.8, 23.8], [187.5, 23.8], [191, 21], [187.2, 10.8], [174.6, 0.6], [171, 0.6]];
  const croix = [[197, -22], [189.6, -10.4], [177, 0.6], [171, 0.6], [171, 14], [197.5, 14], [201.5, 11], ...adoucir([[219.6, 11], [221.4, 9.6], [221.4, 5.4], [219.8, 4.4]], 0.7), [207.4, 4.4], [205, 2.4], [204.4, -1], [204.4, -8.4], [207.2, -11.8], [207.2, -23], [199, -23]];
  const dents = []; for (let i = 0; i < 9; i++) { const x = 234.5 - i * 3; dents.push([x, -23.1], [x - 0.35, -22.1], [x - 1.5, -22.1], [x - 1.85, -23.1]); }
  const branche = [[207, -23.1], [207, -11.6], [209, -12.2], [238.6, -12.2], [240, -13.6], [240, -19.4], [236.6, -23.1], ...dents];
  const b = 0.35 * MM;
  // branche crantée : arêtes cassées de b seulement ; le chanfrein de série, plus large que les crans, s'y replie
  const crans = S.facesPlanes(new THREE.ExtrudeGeometry(new THREE.Shape(u(branche).map(([x, y]) => new THREE.Vector2(x, y))), { depth: ep - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1 })).translate(0, 0, b - ep / 2);
  const g = new THREE.Group();
  g.add(S.extrude(u(lame), ep - 2 * b, M(m), { bevel: b }), pose(S.extrude(u(croix), ep / 2 - 0.15 * MM, M(m)), [0, 0, ep / 4]), maille(S.creaseNormals(crans), m));
  g.add(pose(tourner(tour(mm([[-1, 0], [-1, 2.6 * k], [2.2, 2.6 * k], [3, 1.8 * k], [3, 0]]), m, { seg: 28 }), 'y'), [231 * k * MM, -12 * k * MM, 0]));
  return fondre(g);
}
/** Les deux cliquets (l'autre est tourné d'un demi-tour autour de l'axe), leur ressort et leurs axes. */
function mecanisme(k, { rp, Lp, rb, Lb, m, mp = 'usine' }) {
  const b = new THREE.Group(); b.add(cliquet(k, rp, m)); b.rotation.x = PI;
  const L = 24.2 * k * MM, x = 231 * k * MM;
  return {
    cliquets: [cliquet(k, rp, m), b],
    ressort: fondre(pose(tourner(ressort(-L / 2, L / 2, 3.55 * k * MM, 0.5 * MM, 9, 'inox', { rad: 8, tour: 22 }), 'y'), [x, 0, 0])),
    axes: [1, -1].map((s) => fondre(pose(goupille(rp, Lp, mp, { spirale: true }), [PIVOT[0] * k * MM, s * PIVOT[1] * k * MM, 0]))),
    butee: fondre(pose(goupille(rb, Lb, mp), [209 * k * MM, 0, 0])),
  };
}
const NEZ = [[0, 1.6], [1, 2.8], [29.4, 16.4], [31, 17], [35, 17], [36, 15.7], [38.4, 15.7], [39.4, 17], [75.8, 17], [86.8, 28], [194.6, 28], [203, TIGE]];
/** Partie commune : nez, col fendu, carré à angles ronds, départ de tige ; de 0 à xf. */
function basCorps(k, xf, { rp, rb, m }) {
  const q = k * MM, [px, py] = PIVOT;
  const ame = tour([[244.3 * q, 6.6 * q], [244.3 * q, 17 * q], [(xf + 4) * q, 17 * q], [(xf + 4) * q, 6.6 * q]], m, { creux: true, seg: 24 }); // âme cachée : pas de jour aux raccords de facettes
  return fondre(ame, masse([...NEZ, [xf - 0.04, TIGE], [xf + 0.02, TIGE - 0.2], [xf + 3, TIGE - 0.2]].map(([x, r]) => [x * q, r * q]), {
    plats: CARRE.map((p) => ({ ...p, x0: 76.5 * q })), fente: { x0: 47 * q, x1: 244 * q, h: 5.35 * q },
    trous: [{ x: 177 * q, y: 0, rx: 15.5 * q, ry: 12 * q }, { x: px * q, y: py * q, rx: rp * 1.02 }, { x: px * q, y: -py * q, rx: rp * 1.02 }, { x: 209 * q, y: 0, rx: rb * 1.02 }],
  }, m));
}
/** Corps de surface : tige qui finit en chape autour du corps de pivot (axe de chape selon Y, cran de verrouillage au fond). */
function corpsSurface(k, { rp, rb, rc, m }) {
  const q = k * MM, xc = 302 * q, R = 19.4 * q, t = TIGE * q;
  const arr = [1, -1].map((s) => ({ contour: [...Array.from({ length: 15 }, (_, i) => { const a = (i / 14) * (PI / 2); return [xc + R * Math.cos(a), s * R * Math.sin(a)]; }), [xc, s * t * 1.0001], [xc + 0.05, s * t * 1.0001], [xc + 0.05, 0]] })); // bouts arrondis des joues
  const haut = masse([[250 * q, t], [320.6 * q, t], [321.4 * q, t - 0.8 * q]], { plats: CARRE, fente: { x0: 279 * q, x1: 330 * q, h: 8.3 * q }, trous: [{ x: xc, y: 0, rx: rc * 1.02 }, ...arr] }, m);
  haut.rotation.x = PI / 2;
  return fondre(basCorps(k, 250, { rp, rb, m }), haut, tour([[252 * q, 6.6 * q], [252 * q, 17 * q], [278.8 * q, 17 * q], [278.8 * q, 6.6 * q]], m, { creux: true, seg: 24 }), tour([[278.6 * q, 7.2 * q], [279.6 * q, 7.2 * q], [279.6 * q, 6.4 * q], [278.6 * q, 6.4 * q]], m, { creux: true, seg: 32 }));
}
/** Corps souterrain : coupelle taraudée au bout de la tige, quatre lumières d'eau sous la coupelle. */
function corpsSouterrain(k, { rp, rb, m, siege, filetR }) {
  const q = k * MM, t = TIGE * q, e = 0.00005;
  const ext = [[250 * q, t], [268 * q, t], [279 * q, 28 * q], [307 * q, 28 * q], [308 * q, 27 * q]];
  const int = [[250 * q, 9.6 * q], [276 * q, 9.6 * q], [276 * q + e, siege], [287 * q, siege], [287 * q + e, filetR], [307 * q, filetR], [308 * q, filetR + q]];
  return fondre(basCorps(k, 250, { rp, rb, m }),
    percePlat(ext, int, [0, 1, 2, 3].map((i) => trou(260 * q, (i * PI) / 2 + PI / 2, 6.6 * q, 18 * q)), CARRE.map((p) => ({ a: p.a, d: 0.866 * t, x1: 268 * q })), m),
    filet(288 * q, 307 * q, filetR - 0.75 * MM, { pas: 1.6 * MM, prof: 0.75 * MM, interne: true, forme: 'v', m }));
}

// ------------------------------------------------------------------ surface
/** Adaptateur P / centreur : tube carré à coins coupés enfilé sur le corps, quatre ailes en bas, tenu par les deux axes de cliquet. */
function centreur(m, { coin = true } = {}) {
  const di = 24.6, de = 32, x0 = 74, x1 = 160, [px, py] = PIVOT, r = PIN.P516 / MM + 0.15, g = [];
  // contours [y, z] d'un quart à l'autre : coins coupés dehors, arrondis au rayon du corps dedans
  const dehors = []; for (const [a, b] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { const p = [[a * de, b * 22], [a * 22, b * de]]; dehors.push(...(a * b > 0 ? p : p.reverse())); }
  const dedans = []; for (let c = 0; c < 4; c++) for (let i = 0; i <= 6; i++) { const a = c * PI / 2 + PI / 4 + ((i / 6 - 0.5) * PI) / 6; const k = 1; dedans.push([(di / Math.cos(PI / 6)) * k * Math.cos(a), (di / Math.cos(PI / 6)) * k * Math.sin(a)]); }
  const lisse = (geo) => { const n = S.creaseNormals(geo, 0.3); return maille(n, m, true); };
  const forme = (l, trous = []) => { const f = new THREE.Shape(l.map(([a, b]) => new THREE.Vector2(a * MM, b * MM))); trous.forEach((t) => f.holes.push(new THREE.Path(t.map(([a, b]) => new THREE.Vector2(a * MM, b * MM))))); return f; };
  const cadre = (xa, xb, l, trous) => lisse(new THREE.ExtrudeGeometry(forme(l.map(([y, z]) => [-z, y]), trous?.map((t) => t.map(([y, z]) => [-z, y]))), { depth: (xb - xa) * MM, bevelEnabled: false }).rotateY(PI / 2).translate(xa * MM, 0, 0));
  g.push(cadre(x0, px - 6, dehors, [dedans]), cadre(px + 6, x1, dehors, [dedans]));
  const yb = (di / Math.cos(PI / 6)) * Math.cos(PI / 3), cer = (y) => Array.from({ length: 28 }, (_, i) => [px + r * Math.cos((i * TAU) / 28), y + r * Math.sin((i * TAU) / 28)]);
  for (const s of [1, -1]) { // bande des deux perçages : faces ±Z percées droit, côtés ±Y pleins
    g.push(lisse(new THREE.ExtrudeGeometry(forme([[px - 6, -22], [px + 6, -22], [px + 6, 22], [px - 6, 22]], [cer(py), cer(-py)]), { depth: (de - di) * MM, bevelEnabled: false }).translate(0, 0, (s > 0 ? di : -de) * MM)));
    g.push(cadre(px - 6, px + 6, [[s * di, -yb], [s * di, yb], [s * 22, di], [s * 22, de], [s * de, 22], [s * de, -22], [s * 22, -de], [s * 22, -di]]));
  }
  const aile = coin ? [[74, 31], [74, 49], [88, 49], [122, 31.6], [122, 28.4]] : [[74, 31], [74, 49], [98, 49], [98, 42], [103, 37], [126, 37], [126, 31]];
  for (let i = 0; i < 4; i++) { const h = new THREE.Group(); h.add(S.extrude(mm(aile), (coin ? 15 : 17) * MM, M(m))); h.rotation.x = (i * PI) / 2; g.push(h); }
  const o = fondre(g); o.userData.hasInterior = true; return o;
}
/** Outil de libération : lame plate, butée, tige et poignée moulée en T à quatre creux de doigts. Lame vers -X, centrée en X. */
function outilT() {
  const m = OMBRE, po = [];
  const cote = [[-46, 12.5], [-40, 11.5], [-33, 6.5], [-25, 6.5], [-19, 11], [-12, 13], [12, 13], [19, 11], [25, 6.5], [33, 6.5], [40, 11.5], [46, 12.5]];
  const poignee = S.extrude(mm(adoucir([...cote.map(([y, x]) => [-x, y]), [-7, 58], [8, 58], [10, 0], [8, -58], [-7, -58]], 7, 8)), 11 * MM, M(m), { bevel: 1.6 * MM, holes: [mm(Array.from({ length: 20 }, (_, i) => [-1 + 4.5 * Math.cos((-i * TAU) / 20), 7 * Math.sin((-i * TAU) / 20)]))] });
  po.push(pose(poignee, [95 * MM, 0, 0]), pose(S.extrude(mm(adoucir([[-122, -7], [-122, 4], [-119, 7], [-78, 7], [-78, -7]], 0.8)), 4.6 * MM, M(m)), [0, 0, 0]));
  po.push(barre(-80 * MM, 84 * MM, 4.6 * MM, m), pose(S.extrude(mm(adoucir([[-5.5, -11], [-5.5, 11], [5.5, 11], [5.5, -11]], 3.4)), 12 * MM, M(m)), [-76 * MM, 0, 0]));
  return fondre(po);
}
function surface(api, C) {
  const { k, s, mt } = C, q = k * MM, E = eclate(api), R = C.barre, t = TIGE * k; // R : rayon barre et tube
  const rf = C.refs, P = (n, o, op) => E.part(rf[n], o, op);
  // --- tête
  const meca = mecanisme(k, { rp: C.rp, Lp: C.Lp, rb: C.rb, Lb: C.Lb, m: mt.cliquet });
  P('corps', corpsSurface(k, { rp: C.rp, rb: C.rb, rc: C.rc, m: mt.corps }), { rang: 'A' });
  meca.cliquets.forEach((o) => P('cliquet', o, { rang: 'D' }));
  meca.axes.forEach((o) => P('axe', o, { rang: 'P' }));
  P('butee', meca.butee, { rang: 'P' });
  P('rcliquet', meca.ressort, { rang: 'P' });
  P('axePivot', fondre(pose(tourner(goupille(C.rc, C.Lc, 'usine', { spirale: true }), 'x'), [0, 0, 0])).rotateX(PI / 2).translateX(302 * q), { rang: 'P' });
  // --- cran : ressort dans la tige, poussoir creux à bout biseauté engagé dans l'encoche du pivot
  const rd = 6.2 * q;
  P('rcran', fondre(ressort(243.5 * q + 0.002, 283 * q, 4.1 * q, 0.6 * MM, 11, 'inox', { rad: 8, tour: 20 })), { rang: 'A' });
  P('cran', fondre(refaire(tour([[267 * q, rd * 0.9], [268 * q, rd], [293 * q, rd], [293 * q, 0], [291 * q, 0], [289 * q, rd * 0.75], [267 * q, rd * 0.75]], mt.cran, { creux: true, seg: 40 }), (x, y, z) => [x - (x > 285 * q ? (y / rd + 1) * 0.5 * 8 * q : 0), y, z])), { rang: 'A' });
  // --- corps de pivot : cylindre taraudé et languette arrondie
  const x0 = 322.4 * q, x1 = (322.4 + C.pivotL) * q, st = C.tige;
  const lang = []; for (let i = 0; i <= 18; i++) { const a = PI / 2 + (i * PI) / 18; lang.push([302 * q + 17.5 * q * Math.cos(a), 17.5 * q * Math.sin(a)]); }
  // encoche où entre le poussoir (bas de la languette)
  const enc = lang.flatMap((p, i) => (i === 7 ? [p, [290.5 * q, 7 * q]] : i > 7 && i < 11 ? [] : i === 11 ? [[290.5 * q, -7 * q], p] : [p]));
  const langue = S.extrude([[x0 + 0.004, 17.5 * q], ...enc, [x0 + 0.004, -17.5 * q]], 16 * q, M(mt.corps), { holes: [[302 * q, 0, C.rc * 1.02]] });
  const lg = new THREE.Group(); lg.add(langue); lg.rotation.x = PI / 2;
  const xv = x0 + (x1 - x0) * 0.62, rv = 4.1 * MM;
  P('pivot', fondre(lg, perce([[x0, t * MM - 0.0016], [x0 + 0.0016, t * MM], [x1 - 0.0016, t * MM], [x1, t * MM - 0.0016]], [[x0, 0.002], [x1 - 0.0335, 0.002], [x1 - 0.0334, st * MM + 0.0002], [x1, st * MM + 0.0002]], [trou(xv, C.vis, rv, t * MM)], mt.corps)), { rang: 'A' });
  const vs = fondre(filet(-0.0055, 0.0045, 4 * MM, { pas: 1.25 * MM, prof: 0.6 * MM, forme: 'v', m: 'noir', seg: 28 }), tour(mm([[-6.4, 0], [-6.4, 2.4], [-5.4, 3.4], [4.4, 3.4], [5, 2.8], [5, 2.05], [1.6, 2.05], [1.6, 0]]), 'noir', { seg: 28 }));
  P('vis', radial(vs, xv, t * MM - 0.0066, C.vis), { rang: 'P' });
  // --- coulisse : contre-écrou, tige à tête, tube, barre de charge
  const xe = x1 + 0.0003, He = C.ecrou[1] * MM;
  P('ecrou', fondre(ecrou(xe, xe + He, C.ecrou[0] * MM, st * 2 * MM, 'acier')), { rang: 'A' });
  const xs = x1 - 0.031, xh = xs + C.staff * MM, ht = 12 * MM, rh = R * 0.66 * MM;
  const xfil = xs + 0.031 + C.ecrou[1] * MM + (0.02 * k);
  P('tige', fondre(tour([[xs, 0], [xs, st * MM - 0.0022], [xs + 0.0014, st * MM - 0.0009], [xfil, st * MM - 0.0009], [xfil + 0.001, st * MM], [xh - ht - 0.002, st * MM], [xh - ht - 0.0004, st * MM + 0.0012], [xh - ht, rh - 0.0008], [xh - ht + 0.0008, rh], [xh - 0.0012, rh], [xh, rh - 0.0012], [xh, 0]], mt.tige),
    filet(xs + 0.0014, xfil, st * MM, { pas: 1.8 * MM, prof: 0.85 * MM, forme: 'v', seg: 48 })), { rang: 'A' });
  const fond = 22 * MM, bT = xh - ht - fond - 0.0004, hT = bT + C.tube * MM, rb = R * MM, ra = rh + 0.0006, rm = R * 0.74 * MM; // coulisse ouverte : tête de tige au fond du tube
  P('tube', fondre(perce([[bT, rb - 0.0016], [bT + 0.0016, rb], [hT - 0.0007, rb], [hT, rb - 0.0007]],
    [[bT, st * MM + 0.0004], [bT + fond, st * MM + 0.0004], [bT + fond + 0.00001, ra], [hT - 0.052, ra], [hT - 0.0519, rm], [hT, rm]],
    C.trousTube.map(([d, r, bas]) => trou(bas ? bT + d * MM : hT - d * MM, PI * 0.36, r * MM, rb)), mt.tube ?? mt.barre),
  filet(hT - 0.048, hT - 0.002, rm - 0.0023, { pas: 9 * MM, prof: 2.3 * MM, interne: true, m: mt.tube ?? mt.barre })), { rang: 'S' });
  const hB = hT + C.long * MM, X = hB / MM, xg = hB - C.gr * MM, L = logement(X);
  const B = hB - 0.069;
  P('barre', fondre(
    tour([[hT - 0.046, 0], [hT - 0.046, rm - 0.0052], [hT - 0.043, rm - 0.0024], [hT - 0.004, rm - 0.0024], [hT - 0.002, rm - 0.003], [hT + 0.0002, rm - 0.003], [hT + 0.0002, rb - 0.0017], [hT + 0.0012, rb - 0.0017], [hT + 0.0012, rb - 0.0007], [hT + 0.0019, rb], [B, rb], [B, 0]], mt.barre),
    filet(hT - 0.0435, hT - 0.004, rm - 0.0001, { pas: 9 * MM, prof: 2.25 * MM, m: mt.barre }),
    perce([[B, rb], [hB - C.chanf[0] * MM, rb], [hB, rb - C.chanf[1] * MM]], mm([[X - 69, 0.5], ...L.slice(1, -1), [X, 13.35]]), [trou(xg, PI * 0.42, 6 * MM, rb)], mt.barre),
    filet(hB - 0.0205, hB - 0.0012, 12.6 * MM, { pas: 2 * MM, prof: 0.75 * MM, interne: true, forme: 'v', m: mt.barre })), { rang: 'S' });
  P('graisseur', fondre(graisseur(xg, rb - 0.0068, PI * 0.42, 0.72)), { suit: rf.barre, dec: [0, 0.035, 0.02] });
  // --- manchon de libération : fendu en haut (pince le tube), porté par le bas du tube
  const rs = C.manchon, xm = bT - 0.155 * k / 1, Lm = rs[2] * MM, ri = rs[1] * MM, f = rs[3] * MM;
  const trs = [lumiere(xm + Lm - f, xm + Lm + 0.02, PI * 0.42, 5 * MM, rs[0] * MM, 0.4 * MM)];
  if (C.fenteBas) trs.push(lumiere(xm + 0.024, xm + 0.04, PI * 0.6, 4 * MM, rs[0] * MM));
  P('manchon', fondre(perce([[xm, rs[0] * MM - 0.0012], [xm + 0.0012, rs[0] * MM], [xm + Lm - 0.0012, rs[0] * MM], [xm + Lm, rs[0] * MM - 0.0012]], [[xm, ri + 0.0014], [xm + 0.003, ri], [xm + Lm, ri]], trs, mt.manchon)), { rang: 'A', ordre: 90 });
  // --- émerillon
  const em = emerillon(X, C.em);
  em.manchons.forEach((o) => P('nico', o, { rang: 'S' })); P('oeil', em.bolt, { rang: 'S' }); P('collier', em.col, { rang: 'S' }); P('roulement', em.roul, { rang: 'S' });
  em.ec.forEach((o) => P('ecrouEm', o, { rang: 'S' }));
  // --- posés à côté : outil de libération, adaptateur P
  // outil sans place montée (la planche est éclatée) : couché à côté de la tête, parallèle, à 45 mm du corps
  const o = outilT(); o.position.set(0.122 + 40 * q, -((C.monte ? 49 : 28 * k) + 45 + 58) * MM, 0); const oo = new THREE.Group(); oo.add(o); P('outil', oo, { rang: 'D', ordre: 80 });
  if (rf.adapt) {
    const c = centreur('olive', { coin: false });
    if (C.monte) P('adapt', c, { rang: 'D', ordre: -1 }); else { const w = new THREE.Group(); w.add(c); w.position.set(0.32, -0.105, 0.02); P('adapt', w, { rang: 'D', ordre: -1 }); }
  }
  E.poser(['S', 'P', 'A', 'D'], { ecart: 0.022 });
  return { view: { ...VUE, anchors: { mouth: 0, top: em.bout * MM } } };
}

const RS = { nico: 1, oeil: 2, collier: 3, roulement: 4, ecrouEm: 5, graisseur: 6, barre: 7, tube: 8, manchon: 9, tige: 10, ecrou: 11, vis: 12, pivot: 13, rcran: 14, cran: 15 };
const P016 = (api) => surface(api, {
  k: 0.765, barre: 16.85, rp: PIN.P14, Lp: 28.6 * MM, rb: PIN.P14, Lb: 28.6 * MM, rc: 4.6 * MM, Lc: 30 * MM, pivotL: 48, tige: 7.14, staff: 300, ecrou: [22.2, 12.3], tube: 425, long: 718,
  manchon: [20.9, 17.3, 250, 34], fenteBas: true, trousTube: [[53, 3.5], [71, 3.4, 1], [30, 5, 1]], gr: 56, chanf: [1.5, 1.5], vis: PI * 0.62,
  refs: { ...RS, axePivot: 16, axe: 17, butee: 17, rcliquet: 18, cliquet: 19, corps: 20, outil: 21 },
  mt: { corps: OLIVE, cliquet: CROCHET, cran: 'inox', tige: TIGEC, barre: BARRE, tube: TUBE, manchon: OMBRE }, em: { oeil: OLIVE, collier: BARRE, ecrous: 'zingueJaune' },
});
// Pièces 1 à 23 identiques sur les planches 30, 47 et 51 (mêmes numéros) ; l'adaptateur P n'est monté que pour la série P.
const NH = (api, monte) => surface(api, {
  k: 1, monte, barre: 20.35, rp: PIN.P516, Lp: (monte ? 50.8 : 38.1) * MM, rb: PIN.P14, Lb: 31.75 * MM, rc: PIN.P716, Lc: 38.1 * MM, pivotL: 50, tige: 9.5, staff: 480, ecrou: [28.6, 13], tube: 480, long: 660.6,
  manchon: [25.4, 21, 345, 58], trousTube: [[70, 3.6], [73, 3.6, 1], [38, 5, 1]], gr: 58, chanf: [9, 6.2], vis: PI * 0.62,
  refs: { ...RS, axePivot: 16, butee: 17, axe: 18, rcliquet: 19, cliquet: 20, corps: 21, outil: 22, adapt: 23 },
  mt: { corps: NUIT, cliquet: NUIT, cran: 'acierFonce', tige: 'grisBleu', barre: 'grisBleu', manchon: OMBRE }, em: { oeil: 'grisBleu', ecrous: 'acier' },
});

// ------------------------------------------------------------------ souterrain
/** Joint de propulsion supérieur (cylindrique, gorge près du haut, lèvre) ou inférieur (bombé) entre x0 et x1. */
const joint = (x0, x1, R, r, bombe, m) => {
  const L = x1 - x0, c = bombe
    ? [[x0, r + 0.8], ...Array.from({ length: 17 }, (_, i) => { const t = i / 16; return [x0 + L * 0.76 * t, R - 4.4 * Math.pow(Math.abs(t < 0.6 ? (0.6 - t) / 0.6 : (t - 0.6) / 0.8), 2.3)]; }), [x0 + L * 0.79, R - 2], [x0 + L * 0.84, R - 2], [x1 - 1.4, R - 3.4], [x1, R - 4.8], [x1, r + 0.8], [x1 - 0.8, r], [x0 + 0.8, r]]
    : [[x0, r + 0.8], [x0, R - 1.6], [x0 + 1.4, R - 0.2], [x0 + L * 0.6, R], [x0 + L * 0.63, R - 0.7], [x0 + L * 0.67, R - 0.7], [x0 + L * 0.7, R], [x1 - 1.6, R - 0.3], [x1, R - 1.8], [x1, r + 0.8], [x1 - 0.8, r], [x0 + 0.8, r]];
  return fondre(tour(mm(c), m, { creux: true, seg: 96 }));
};
function souterrain(api, C) {
  const { k, mt, refs: rf } = C, q = k * MM, E = eclate(api), P = (n, o, op) => E.part(rf[n], o, op);
  const cup = 308 * k, rfi = C.filetR; // dessus de la coupelle, rayon du filet (mm)
  const meca = mecanisme(k, { rp: C.rp, Lp: C.Lp, rb: C.rb, Lb: C.Lb, m: mt.cliquet });
  P('corps', corpsSouterrain(k, { rp: C.rp, rb: C.rb, m: mt.corps, siege: C.siege * MM, filetR: rfi * MM }), { rang: 'A' });
  meca.cliquets.forEach((o) => P('cliquet', o, { rang: 'D' }));
  meca.axes.forEach((o) => P('axe', o, { rang: 'P', ordre: -2 }));
  P('butee', meca.butee, { rang: 'P', ordre: -1 }); P('rcliquet', meca.ressort, { rang: 'P', ordre: 0 });
  // bague d'indicateur au fond de la coupelle ; bille de 22 mm posée dessus
  const b0 = 276 * k + 0.1, bl = 11 * k - 0.4, rbg = C.siege - 0.15, ro = [9.9, 0.2];
  const bg = tour(mm([[b0, rbg - 0.8], [b0 + 0.8, rbg], [b0 + bl * 0.6, rbg], [b0 + bl * 0.64, rbg - 0.6], [b0 + bl * 0.72, rbg - 0.6], [b0 + bl * 0.76, rbg], [b0 + bl - 0.6, rbg], [b0 + bl, rbg - 0.6], [b0 + bl, 11.6], [b0 + bl - 2.4, 10.3], [b0 + 1, 10.3], [b0, 11.2]]), mt.bague, { creux: true });
  P('bague', fondre(bg), { rang: 'A', ordre: C.ordreBague ?? null });
  P('bille', bille(11 * MM, 'poli', [(b0 + bl + 2.6) * MM, 0, 0]), { rang: 'A', ordre: C.ordreBille ?? null });
  // --- corps de clapet (et corps intermédiaire de la taille B)
  const s0 = cup + 0.2 + (C.rondelle ?? 0), [La, Lb] = C.joints, s1 = s0 + La, s2 = s1 + 0.3 + Lb, rs = C.portee, Rj = C.jointR;
  const sock = 11.1, haut = s2 + C.haut; // dessus du corps de clapet
  const pf = [[haut - 26, sock], [haut, sock]];
  const portR = C.port, alB = C.alesage;
  if (C.milieu) { // B : corps intermédiaire fileté aux deux bouts, corps de clapet taraudé par-dessous
    const h6 = 6.5, y0 = s0 + 0.1; // collet à pans, entre la coupelle et le joint inférieur
    const j0 = y0 + h6;
    P('milieu', fondre(
      tour(mm([[cup - 15.6, rfi - 1.8], [cup - 14.6, rfi - 0.85], [y0 + 0.1, rfi - 0.85], [y0 + 0.1, alB], [cup - 6, alB], [cup - 6.2, 12.2], [cup - 15.6, 12.2]]), mt.valve, { creux: true }),
      filet((cup - 14.8) * MM, (y0 - 0.6) * MM, (rfi - 0.1) * MM, { pas: 1.6 * MM, prof: 0.72 * MM, forme: 'v' }),
      percePlat(mm([[y0, 20], [y0 + 1.2, 21.4], [y0 + h6 - 1.2, 21.4], [y0 + h6, 20]]), mm([[y0, alB], [y0 + h6, alB]]), [], [0, 1, 2, 3, 4, 5].map((i) => ({ a: (i * PI) / 3, d: 21.4 * Math.cos(PI / 9) * MM })), mt.valve),
      tour(mm([[j0 - 0.1, rs - 0.15], [j0 + La + Lb + 0.8, rs - 0.15], [j0 + La + Lb + 1.4, rs - 1], [j0 + La + Lb + 17, rs - 1], [j0 + La + Lb + 18, rs - 2], [j0 + La + Lb + 18, alB], [j0 - 0.1, alB]]), mt.valve, { creux: true }),
      filet((j0 + La + Lb + 1.6) * MM, (j0 + La + Lb + 17) * MM, (rs - 0.25) * MM, { pas: 1.6 * MM, prof: 0.72 * MM, forme: 'v' })), { rang: 'A', ordre: 0.238 });
    P('jointBas', joint(j0 + 0.15, j0 + 0.15 + La, Rj, rs, true, mt.jointBas), { rang: 'A' });
    P('jointHaut', joint(j0 + La + 0.35, j0 + La + 0.35 + Lb, Rj, rs, false, mt.jointHaut), { rang: 'A' });
    const v0 = j0 + La + Lb + 0.75, v1 = v0 + C.haut; C._v1 = v1;
    P('valve', fondre(percePlat(mm([[v0, C.hautR - 0.8], [v0 + 0.8, C.hautR], [v1 - 1.4, C.hautR], [v1, C.hautR - 1.4]]), mm([[v0, rs - 0.1], [v0 + 19, rs - 0.1], [v0 + 19.1, alB], [v1 - 26, alB], [v1 - 25.9, sock], [v1, sock]]),
      [...[0, 1, 2, 3].map((i) => trou((v1 - 33) * MM, (i * PI) / 2 + PI / 4, portR * MM, C.hautR * MM)), trou((v1 - 11) * MM, PI / 2, PIN.P316 * 1.03, C.hautR * MM, 20), trou((v1 - 11) * MM, -PI / 2, PIN.P316 * 1.03, C.hautR * MM, 20)], [], mt.valve),
    filet((v0 + 0.8) * MM, (v0 + 17.4) * MM, (rs - 0.9) * MM, { pas: 1.6 * MM, prof: 0.72 * MM, interne: true, forme: 'v', m: mt.valve })), { rang: 'A' });
  } else {
    const cr = C.collet, h6 = 8, c0 = s2 + 0.2 + (C.douille ? C.douille.fond : 0), v1 = c0 + h6 + C.haut; C._v1 = v1; // collet
    const rv = C.douille ? C.douille.int : rs;
    const ext = [[cup + 0.02, rfi - 0.9], [cup + 0.3 + (C.rondelle ?? 0) * 0, rfi - 0.9], [cup + 0.8, rv - 0.15], [c0, rv - 0.15], [c0 + 0.05, cr - 1], [c0 + 1, cr], [c0 + h6 - 1, cr], [c0 + h6, cr - 1], [c0 + h6 + 0.05, C.hautR], [v1 - C.platL - 0.2, C.hautR], [v1 - C.platL, C.hautR], [v1 - 1.6, C.hautR], [v1, C.hautR - 1.6]];
    if (C.rondelle && !C.douille) { ext[1] = [cup + C.rondelle, rfi - 0.9]; ext[2] = [cup + C.rondelle + 0.3, rv - 0.15]; }
    const int = [[cup + 0.02, alB], [v1 - 26, alB], [v1 - 25.9, sock], [v1, sock]];
    P('valve', fondre(
      tour(mm([[cup - 17, rfi - 1.8], [cup - 16, rfi - 0.85], [cup + 0.1, rfi - 0.85], [cup + 0.1, alB], [cup - 6, alB], [cup - 6.2, 12.4], [cup - 17, 12.4]]), mt.valve, { creux: true }),
      filet((cup - 16) * MM, (cup - 0.8) * MM, (rfi - 0.1) * MM, { pas: 1.6 * MM, prof: 0.72 * MM, forme: 'v' }),
      percePlat(mm(ext), mm(int), [...[0, 1, 2, 3].map((i) => trou((c0 + h6 + portR + 1.5) * MM, (i * PI) / 2 + PI / 4, portR * MM, C.hautR * MM)), trou((v1 - 11) * MM, PI / 2, PIN.P316 * 1.03, C.hautR * MM, 20), trou((v1 - 11) * MM, -PI / 2, PIN.P316 * 1.03, C.hautR * MM, 20)],
        C.platsHaut.map((a) => ({ a, d: C.platD * MM, x0: (v1 - C.platL) * MM })), mt.valve)), { rang: 'A' });
    if (C.douille) { // P : douille porte-joints, épaulée sous le collet du corps de clapet
      const D = C.douille, d0 = s0 + 0.1, d1 = c0 + h6 + 4;
      P('douille', fondre(tour(mm([[d0, rs - 1.4], [d0 + 1, rs - 0.2], [s2 - 0.1, rs - 0.2], [s2 - 0.05, D.col - 1], [s2 + 1, D.col], [d1 - 1.2, D.col], [d1, D.col - 1.2], [d1, cr + 0.4], [c0 - 0.05, cr + 0.4], [c0 - 0.05, D.int], [d0, D.int]]), mt.douille, { creux: true, seg: 96 })), { rang: 'A' });
    }
    P('jointBas', joint(s0 + 0.1, s1, Rj, rs, true, mt.jointBas), { rang: 'A' });
    P('jointHaut', joint(s1 + 0.3, s2, Rj, rs, false, mt.jointHaut), { rang: 'A' });
    if (C.rondelle) {
      const w = C.rondR, a = cup + 0.1, b = cup + C.rondelle;
      const enc = C.rondEnc ? [0, 1, 2].map((i) => lumiere((a - 1) * MM, (a + (b - a) * 0.55) * MM, (i * TAU) / 3 + 0.6, 9 * MM, w[0] * MM, 0.1 * MM)) : [];
      P('rondelle', fondre(perce(mm([[a, w[0] - 0.4], [a + 0.4, w[0]], [b - 0.4, w[0]], [b, w[0] - 0.4]]), mm([[a, w[1]], [b, w[1]]]), enc, mt.rondelle)), { rang: 'A', ordre: C.ordreRondelle ?? null });
    }
  }
  const v = C._v1;
  P('cisaille', fondre(pose(barre(-1.6875 * PO / 2, 1.6875 * PO / 2, PIN.P316, 'usine', { seg: 24 }), [(v - 11) * MM, 0, 0], [0, PI / 2, 0])), { rang: 'P' });
  // --- corps d'émerillon : tourillon goupillé dans le corps de clapet, graisseur, émerillon de câble
  const X = v + 0.2 + C.em.L, r = EM.r, l = logement(X);
  P('barreEm', fondre(
    masse(mm([[v - 22, 8.6], [v - 20.8, 10.9], [v + 0.15, 10.9], [v + 0.2, r - 1.4], [v + 1.6, r], [X - 69, r]]), { trous: [{ x: (v - 11) * MM, y: 0, rx: PIN.P316 * 1.03 }] }, mt.emCorps),
    perce(mm([[X - 69, r], [X - 1, r], [X, r - 0.6]]), mm([[X - 69, 0.5], ...l.slice(1, -1), [X, 13.35]]), [trou((v + 32) * MM, PI * 0.42, 5 * MM, r * MM)], mt.emCorps),
    filet((X - 20.5) * MM, (X - 1.2) * MM, 12.6 * MM, { pas: 2 * MM, prof: 0.75 * MM, interne: true, forme: 'v', m: mt.emCorps })), { rang: 'A' });
  P('graisseur', fondre(graisseur((v + 32) * MM, 11.2 * MM, PI * 0.42, 0.72)), { suit: rf.barreEm, dec: [0, 0.03, 0.02] });
  const em = emerillon(X, C.em);
  em.manchons.forEach((o) => P('nico', o, { rang: 'A' })); P('oeil', em.bolt, { rang: 'A' }); P('collier', em.col, { rang: 'A' }); P('roulement', em.roul, { rang: 'A' });
  em.ec.forEach((o) => P('ecrouEm', o, { rang: 'A' }));
  if (rf.centreur) P('centreur', centreur('acier', { coin: true }), { rang: 'A', ordre: -1 });
  E.poser(['P', 'A', 'D'], { ecart: 0.016 });
  return { view: { ...VUE, anchors: { mouth: 0, top: em.bout * MM } } };
}
const RU = { nico: 1, oeil: 2, collier: 3, roulement: 4, ecrouEm: 5, barreEm: 6, graisseur: 7 };
const P070 = (api) => souterrain(api, {
  k: 0.765, milieu: true, rp: PIN.P14, Lp: 28.6 * MM, rb: PIN.P14, Lb: 28.6 * MM, siege: 13.4, filetR: 17, joints: [19, 17], portee: 16.6, jointR: 23.1, hautR: 20.8, haut: 68, port: 5.6, alesage: 11.4,
  refs: { ...RU, valve: 8, cisaille: 9, jointHaut: 10, jointBas: 11, milieu: 12, bille: 13, bague: 14, corps: 15, axe: 16, butee: 16, rcliquet: 17, cliquet: 18 },
  mt: { corps: 'olive', cliquet: 'usine', valve: 'olive', emCorps: 'olive', bague: 'usine', jointHaut: 'bleuJoint', jointBas: 'bleuJoint' }, em: { L: 89, oeil: 'olive', ecrous: 'zingueJaune' },
});
const NHU = { k: 1, rp: PIN.P516, Lp: 38.1 * MM, rb: PIN.P14, siege: 16.4, filetR: 20.5, alesage: 12.2 };
const P079 = (api) => souterrain(api, {
  ...NHU, Lb: 31.75 * MM, joints: [25, 22], portee: 24, jointR: 30.3, collet: 28.5, hautR: 24.6, haut: 64.7, port: 7.4, platsHaut: [PI / 4, -PI / 4, (3 * PI) / 4, (-3 * PI) / 4], platD: 24.6 * Math.cos(PI / 6), platL: 48,
  refs: { ...RU, cisaille: 8, valve: 9, jointHaut: 10, jointBas: 11, bague: 12, bille: 13, butee: 14, axe: 15, rcliquet: 16, cliquet: 17, corps: 18 },
  mt: { corps: NUIT, cliquet: 'acier', valve: NUIT, emCorps: 'olive', bague: 'noir', jointHaut: 'bleuJoint', jointBas: 'bleuJoint' }, em: { L: 89, oeil: 'olive', ecrous: 'acier', manchon: 'laiton' }, ordreBague: 0.31, ordreBille: 0.309,
});
const P089 = (api) => souterrain(api, {
  ...NHU, Lb: 38.1 * MM, joints: [27, 23], portee: 27, jointR: 39.1, rondelle: 3.2, rondR: [36, 27.2], rondEnc: true, ordreRondelle: 0.3085, collet: 32.5, hautR: 21.8, haut: 52, port: 6.6, platsHaut: [0, PI], platD: 21.8 * Math.cos(PI / 6), platL: 30,
  refs: { ...RU, cisaille: 8, valve: 9, jointHaut: 10, jointBas: 11, rondelle: 12, bague: 13, bille: 14, butee: 15, axe: 16, rcliquet: 17, cliquet: 18, corps: 19 },
  mt: { corps: 'olive', cliquet: 'acier', valve: NUIT, emCorps: 'olive', bague: 'noir', rondelle: 'usine', jointHaut: 'bleuJoint', jointBas: 'bleuJoint' }, em: { L: 89, oeil: 'bruni', collier: 'acier', ecrous: 'acier' }, ordreBague: 0.307, ordreBille: 0.305,
});
const P091 = (api) => souterrain(api, {
  ...NHU, Lp: 50.8 * MM, Lb: 38.1 * MM, joints: [32, 28], portee: 36, jointR: 51.7, rondelle: 6, rondR: [47, 25], collet: 30, hautR: 21.8, haut: 52, port: 6.6, platsHaut: [0, PI], platD: 21.8 * Math.cos(PI / 6), platL: 30, douille: { int: 25, col: 42, fond: 4 },
  refs: { corps: 1, cliquet: 2, centreur: 3, axe: 4, butee: 5, rcliquet: 6, bague: 7, bille: 8, rondelle: 9, jointBas: 10, jointHaut: 11, douille: 12, cisaille: 13, valve: 14, graisseur: 15, barreEm: 16, nico: 18, oeil: 19, collier: 20, roulement: 21, ecrouEm: 22 },
  mt: { corps: 'olive', cliquet: 'acier', valve: NUIT, emCorps: 'olive', bague: 'noir', rondelle: 'acier', douille: 'usine', jointHaut: M('bleuJoint'), jointBas: M('bleuJoint') }, em: { L: 89, oeil: 'acier', ecrous: 'acier' },
});

export default { P016, P030: (api) => NH(api, false), P047: (api) => NH(api, false), P051: (api) => NH(api, true), P070, P079, P089, P091 };
