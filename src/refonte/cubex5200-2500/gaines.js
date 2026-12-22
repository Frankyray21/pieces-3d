// Boyaux de l'unité 2500 : gaine de caoutchouc gris de poussière à bande imprimée, faisceaux, gaine spiralée, tés.
// Les bouts sont ceux de _commun/raccords.js (adaptateur, écrou tournant, douille), posés sur de vrais orifices.
import * as THREE from 'three';
import { mat } from '../../viewer/materials.js';
import { S, G, T, M } from '../cubex-mri-5200/outils.js';
import { corde, prise } from '../_commun/raccords.js';
import { raccord } from '../cubex-mri-5200/embouts.js';

const V = (p) => (p.isVector3 ? p.clone() : new THREE.Vector3(...p));
const alea = (g) => { let s = (g * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
const TX = 0.7;                               // longueur de boyau couverte par une largeur de texture (m)

// ---------------------------------------------------------------- matières
// Le mot « boyau » dans le nom fait reconnaître la gaine par l'audit des raccords. Texture : déjà poussiéreuse (usure.js la laisse).
const SORTES = {
  vert: { fond: [84, 85, 82], bande: '#2f8f6a', mots: ['448 BAR (6500 PSI)   1/2"  12,7 mm', '100R16S   1/2"   EN 857 2SC'], encre: '#dfe9e2' },
  jaune: { fond: [58, 59, 58], bande: null, mots: ['4SH   1.00"  DN 25   MAX WP 38 MPa', '4SH   DN 25'], encre: '#d8b73a' },
  noir: { fond: [74, 74, 72], bande: null, mots: ['', ''], encre: '#8d8d88' },
  blanc: { fond: [168, 166, 158], bande: null, mots: ['', ''], encre: '#777', blanchi: true },
  bleu: { fond: [58, 98, 134], bande: null, mots: ['300 PSI   WP 20 BAR', '300 PSI'], encre: '#dfe8ee' },
  creme: { fond: [186, 180, 152], bande: '#b9a52c', mots: ['', ''], encre: '#333', spire: true },
};
const faites = new Map();
export function caoutchouc(sorte) {
  if (faites.has(sorte)) return faites.get(sorte);
  const k = SORTES[sorte], m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88, metalness: 0, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  m.name = `boyau-${sorte}`;
  if (typeof document === 'undefined') { m.color.setRGB(...k.fond.map((v) => v / 255), THREE.SRGBColorSpace); faites.set(sorte, m); return m; }
  const W = 1024, H = 128, cv = document.createElement('canvas'), r = alea(sorte.length * 7 + sorte.charCodeAt(0));
  cv.width = W; cv.height = H;
  const c = cv.getContext('2d'), [a, b, d] = k.fond;
  c.fillStyle = `rgb(${a},${b},${d})`; c.fillRect(0, 0, W, H);
  // Trame de la toile de vulcanisation, à peine visible.
  // (pas entier sur la largeur et la hauteur : aucune couture d'un tour de texture au suivant)
  for (let i = -26, p = W / 146, x = i * p; i < 146; i++, x = i * p) { c.strokeStyle = 'rgba(0,0,0,0.07)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + (4 * W) / 146, H); c.stroke(); }
  if (k.spire) for (let x = 0; x < W; x += 32) { const g = c.createLinearGradient(x, 0, x + 32, 0); g.addColorStop(0, 'rgba(60,58,50,0.42)'); g.addColorStop(0.16, 'rgba(60,58,50,0)'); g.addColorStop(0.8, 'rgba(255,255,250,0.14)'); g.addColorStop(1, 'rgba(60,58,50,0.3)'); c.fillStyle = g; c.fillRect(x, 0, 32, H); }
  // Caoutchouc noir blanchi par la roche : il reparaît par plaques et par éraflures en biais, sans aucun pas régulier.
  if (k.blanchi) for (let i = 0; i < 150; i++) { const x = r() * W, y = r() * H, l = 5 + r() * r() * 60, h = 2 + r() * 16, s = (r() - 0.5) * 14; c.fillStyle = r() < 0.62 ? `rgba(52,51,48,${0.05 + r() * 0.2})` : `rgba(226,224,214,${0.08 + r() * 0.24})`; for (const dx of [-W, 0]) for (const dy of [-H, 0]) { c.beginPath(); c.moveTo(x + dx, y + dy); c.lineTo(x + dx + l, y + dy + s); c.lineTo(x + dx + l * 0.8, y + dy + s + h); c.lineTo(x + dx - l * 0.15, y + dy + h * 0.8); c.fill(); } }
  if (k.bande) { const y = H * 0.44; c.fillStyle = k.bande; if (k.spire) { c.globalAlpha = 0.55; c.fillRect(0, y, W, H * 0.2); c.globalAlpha = 1; } else for (const [x0, l] of [[20, 420], [540, 400]]) c.fillRect(x0, y, l, H * 0.13); }
  c.fillStyle = k.encre; c.font = `700 ${H * (k.bande ? 0.115 : 0.17)}px Arial`; c.textBaseline = 'middle';
  k.mots.forEach((t, i) => t && c.fillText(t, i ? 560 : 40, H * 0.507));
  // Poussière de roc : nuages pâles, traînées dans le sens du boyau, éraflures, taches d'huile.
  for (let i = 0; i < 120; i++) { const x = r() * W, y = r() * H, R = 20 + r() * 90; const f = r() < 0.72, a0 = f ? `rgba(176,174,166,${0.05 + r() * 0.17})` : `rgba(24,23,21,${0.05 + r() * 0.2})`; for (const dx of [-W, 0, W]) for (const dy of [-H, 0, H]) { const X = x + dx, Y = y + dy; if (X + R < 0 || X - R > W || Y + R < 0 || Y - R > H) continue; const g = c.createRadialGradient(X, Y, 1, X, Y, R); g.addColorStop(0, a0); g.addColorStop(1, 'rgba(128,126,120,0)'); c.fillStyle = g; c.fillRect(X - R, Y - R, 2 * R, 2 * R); } }
  for (let i = 0; i < 260; i++) { c.fillStyle = r() < 0.7 ? `rgba(196,194,186,${0.06 + r() * 0.22})` : `rgba(18,18,17,${0.1 + r() * 0.25})`; c.fillRect(r() * W, r() * H, 4 + r() * 46, 0.6 + r() * 1.5); }
  for (let i = 0; i < 700; i++) { c.fillStyle = r() < 0.6 ? 'rgba(206,204,196,0.35)' : 'rgba(20,20,19,0.3)'; c.fillRect(r() * W, r() * H, 1 + r() * 1.6, 1 + r() * 1.4); }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace;
  m.map = t; m.bumpMap = t; m.bumpScale = 0.5;
  faites.set(sorte, m);
  return m;
}
const spiraleMat = () => { if (!faites.has('spirale')) { const m = mat('rubber').clone(); m.name = 'spirale-grise'; m.color.setHex(0x54534f); m.roughness = 0.9; faites.set('spirale', m); } return faites.get('spirale'); };

let rang = 0;
/** Remet le tirage au départ : même faisceau à chaque construction. */
export const departBoyaux = () => { rang = 0; };
/** Texture à la bonne échelle le long de la gaine, tournée au hasard autour d'elle. */
export function habiller(m) {
  const L = m.geometry.parameters.path.getLength(), uv = m.geometry.attributes.uv, r = alea(++rang * 31 + 5), a = r(), b = r();
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * L) / TX + a, uv.getY(i) + b);
  m.userData.noEdges = true;
  return m;
}
/** Adoucit une ligne brisée : points à pas régulier, lissés, bouts tenus dans l'axe des douilles. */
function adoucir(pts, r, { tours = 60, tenue = 0.05, onde = 0.0035 } = {}) {
  const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), L = c.getLength(), n = Math.max(10, Math.min(130, Math.round(L / Math.max(0.018, r * 1.9))));
  const p = c.getSpacedPoints(n), o = p.map((v) => v.clone()), k = Math.max(1, Math.round((3.2 * r * n) / L)), t = alea(++rang * 17 + 3), f = [t() * 6, t() * 6, 5 + t() * 4], q = new THREE.Vector3();
  // Ondulation propre à chaque boyau : jamais deux boyaux parallèles à la règle.
  if (L > 0.35) o.forEach((v, i) => { const u = i / n, e = onde * Math.sin(Math.PI * u); v.x += e * Math.sin(f[2] * u * L * 3 + f[0]); v.z += e * Math.sin(f[2] * u * L * 2.3 + f[1]); v.y += e * 0.6 * Math.cos(f[2] * u * L * 2.7 + f[0]); });
  for (let j = 0; j < tours; j++) for (let i = k + 1; i < n - k; i++) { q.copy(p[i - 1]).add(p[i + 1]).multiplyScalar(0.5); p[i].lerp(q, 0.6).lerp(o[i], tenue); }
  // Rayon de courbure : là où la gaine plie sous 4,8 fois son rayon, on la détend comme une lame élastique tenue à ses
  // deux bouts, sur une longueur qui grandit tant que le pli reste trop serré.
  const e = Math.max(1, Math.round((1.6 * r * n) / L)), A = new THREE.Vector3(), B = new THREE.Vector3();
  for (let j = 0; j < 60; j++) {
    const lo = new Uint8Array(n + 1); let nb = 0;
    for (let i = k; i <= n - k; i++) { A.copy(p[i]).sub(p[Math.max(0, i - e)]); B.copy(p[Math.min(n, i + e)]).sub(p[i]); const a = A.angleTo(B); if (a > 1e-4 && (A.length() + B.length()) / 2 / a < 4.8 * r) { nb++; const w = Math.round(e * (3 + j / 6)); for (let v = Math.max(k + 1, i - w); v <= Math.min(n - k - 1, i + w); v++) lo[v] = 1; } }
    if (!nb) break;
    for (let t2 = 0; t2 < 30; t2++) for (let v = 2; v < n - 1; v++) if (lo[v]) p[v].lerp(q.copy(p[v - 1]).add(p[v + 1]).multiplyScalar(4).sub(p[v - 2]).sub(p[v + 2]).divideScalar(6), 0.9);
  }
  return p;
}
/** Saute jusqu'à trois anneaux là où la gaine file presque droit (moins de 4,3° d'un anneau gardé au suivant) : même forme, moins de facettes. */
function alleger(g) {
  const { radialSegments: R, tubularSegments: N } = g.parameters, T = g.tangents, ix = [], w = R + 1;
  for (let i = 0; i < N;) {
    let k = i + 1; while (k < N && k - i < 4 && T[i].angleTo(T[k + 1]) < 0.075) k++;
    for (let j = 0; j < R; j++) { const a = i * w + j, b = k * w + j; ix.push(a, b, a + 1, b, b + 1, a + 1); }
    i = k;
  }
  g.setIndex(ix); return g;
}
function tube(p, r, m, radial) {
  const c = new THREE.CatmullRomCurve3(p, false, 'centripetal');
  return habiller(new THREE.Mesh(alleger(new THREE.TubeGeometry(c, p.length - 1, r, radial ?? (r > 0.02 ? 16 : r > 0.0125 ? 12 : 8), false)), typeof m === 'string' ? caoutchouc(m) : m));
}
/** Boyau mené par des points de passage entre deux orifices ; bouts : longueur droite à la sortie (en rayons). */
export function mener(A, B, r, via, { sorte = 'vert', versA = null, versB = null, matR = 'zinc', droit = 7, radial, tenue, tours, onde, circuit = null } = {}) {
  const a = raccord(A, r, { vers: versA, mat: matR }), b = raccord(B, r, { vers: versB, mat: matR }), g = new THREE.Group();
  const bout = (q) => [q.p, q.p.clone().addScaledVector(q.d, 3.2 * r), q.p.clone().addScaledVector(q.d, droit * r)];
  const m = tube(adoucir([...bout(a), ...via.map(V), ...bout(b).reverse()], r, { tenue, tours, onde }), r, sorte, radial);
  if (circuit) { const [id, nom, de, a2] = circuit; Object.assign(m.userData, { circuit: id, circuitLabel: nom, circuitFrom: de, circuitTo: a2 }); }
  g.add(m, a.objet, b.objet);
  return g;
}
/** Boyau lourd posé par simulation (brancher), avec la même gaine. */
export function pendre(A, B, r, o = {}) {
  const a = raccord(A, r, { vers: o.versA }), b = raccord(B, r, { vers: o.versB }), p = corde(a, b, r, o), g = new THREE.Group();
  g.add(tube(p, r, o.sorte === 'tresse' ? M.tresse : o.sorte || 'vert', o.radial), a.objet, b.objet);
  return g;
}
/** Sangle serrée autour d'un boyau (ou d'un faisceau) en p, dans l'axe d ; patte : point de la pièce qui la tient. */
export function sangle(p, d, R, patte = null) {
  const P = V(p), D = V(d).normalize(), g = new THREE.Group(), Y = new THREE.Vector3(0, 1, 0), o = S.ring(R + 0.003, R - 0.001, 0.02, 'darkSteel', { seg: 24 });
  o.position.copy(P); o.quaternion.setFromUnitVectors(Y, D); g.add(o);
  if (patte) { const Q = V(patte), e = Q.clone().sub(P), l = e.length(), t = S.box(0.018, l - R, 0.005, 'darkSteel'); t.position.copy(P).addScaledVector(e, (R + (l - R) / 2) / l); t.quaternion.setFromUnitVectors(Y, e.normalize()); g.add(t); }
  return g;
}
/** Passages d'un faisceau de n boyaux le long d'un chemin : [points du boyau 0, du boyau 1, …], torsadés lentement. */
export function faisceau(chemin, rayons, { tour = 0.5, serre = 1.06, pas = 0.11 } = {}) {
  const c = new THREE.CatmullRomCurve3(chemin.map(V), false, 'centripetal'), K = Math.max(3, Math.round(c.getLength() / pas)), n = rayons.length, r = Math.max(...rayons), out = rayons.map(() => []);
  // Places : couronnes de 1, 6 puis 12 boyaux.
  const places = n <= 5 ? Array.from({ length: n }, (_, i) => [n === 1 ? 0 : (r * serre) / Math.sin(Math.PI / n), i / n, 1])
    : Array.from({ length: n }, (_, i) => (i === 0 ? [0, 0, 0] : i <= 6 ? [2 * r * serre, (i - 1) / 6, 1] : [3.8 * r * serre, (i - 7) / Math.max(n - 7, 9), 1]));
  let ref = new THREE.Vector3(0, 1, 0);
  for (let k = 0; k <= K; k++) {
    const t = c.getTangentAt(k / K), q = c.getPointAt(k / K);
    ref = ref.clone().addScaledVector(t, -ref.dot(t)); if (ref.length() < 0.05) ref.set(1, 0, 0).addScaledVector(t, -t.x); ref.normalize();
    const w = new THREE.Vector3().crossVectors(t, ref);
    places.forEach(([R, u], i) => { const a = (u + (k / K) * tour) * 2 * Math.PI; out[i].push(q.clone().addScaledVector(ref, Math.cos(a) * R).addScaledVector(w, Math.sin(a) * R)); });
  }
  return out;
}
/** Gaine de protection en spirale de plastique autour d'un faisceau (photos : col de la tête, pied du mât, faisceau du châssis). */
export function spirale(chemin, R, { pas = 0.024, radial = 9, creux = 0.075, jeu = 1 } = {}) {
  const c = new THREE.CatmullRomCurve3(chemin.map(V), false, 'centripetal'), L = c.getLength(), n = Math.round((L / pas) * 5), g = new THREE.TubeGeometry(c, n, R, radial, false), P = g.attributes.position, N = g.attributes.normal;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= radial; j++) {
    const v = i * (radial + 1) + j, s = (i / n) * L, d = s / pas + jeu * (0.55 * Math.sin(s * 13 + L * 9) + 0.22 * Math.sin(s * 41 + 1)) + j / radial, f = d - Math.floor(d), t = Math.sin(Math.floor(d) * 12.9898 + L * 7) * 0.5 + 0.5, c1 = creux * (1 + jeu * 0.8 * (t - 0.4)), h = f < 0.14 ? -c1 : f > 0.86 ? -c1 * 0.4 : c1 * 0.25 * Math.sin(f * Math.PI) + jeu * 0.03 * (t - 0.5), u = 1 + 0.1 * Math.sin(s * 23 + j);
    P.setXYZ(v, P.getX(v) + N.getX(v) * R * h * u, P.getY(v) + N.getY(v) * R * h * u, P.getZ(v) + N.getZ(v) * R * h * u);
  }
  g.computeVertexNormals();
  // Couture : mêmes normales à la première et à la dernière génératrice.
  const Q = g.attributes.normal; for (let i = 0; i <= n; i++) { const a = i * (radial + 1), b = a + radial; const x = Q.getX(a) + Q.getX(b), y = Q.getY(a) + Q.getY(b), z = Q.getZ(a) + Q.getZ(b), l = Math.hypot(x, y, z) || 1; for (const v of [a, b]) Q.setXYZ(v, x / l, y / l, z / l); }
  const m = new THREE.Mesh(g, spiraleMat()); m.userData.noEdges = true;
  return m;
}
/** Ruban noir enroulé autour d'un faisceau. */
export const ruban = (chemin, R) => spirale(chemin, R, { pas: 0.02, creux: 0.03 });
/** Habillage d'un boyau posé (retour de mener), au centre de sa courbe : rubans [u0, u1] (m depuis un bout), colliers à vis [u]. */
export function habillage(boyau, r, { rubans = [], colliers = [] } = {}) {
  const c = boyau.children[0].geometry.parameters.path, L = c.getLength(), g = new THREE.Group(), en = (d) => (d < 0 ? L + d : d) / L;
  for (const [a, b] of rubans) { const n = 6; g.add(ruban(Array.from({ length: n + 1 }, (_, i) => c.getPointAt(en(a) + ((en(b) - en(a)) * i) / n)), r + 0.0022)); }
  for (const d of colliers) {   // bande crantée et boîtier de vis tangent
    const o = G(S.ring(r + 0.0026, r - 0.001, 0.013, 'zinc', { seg: 28 }), T(S.box(0.024, 0.014, 0.011, 'zinc', { r: 0.002 }), [0, 0, r + 0.007]), T(S.nut(0.0085, 0.006, 'zinc', { axis: 'x' }), [0.0145, 0, r + 0.008]));
    o.position.copy(c.getPointAt(en(d))); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), c.getTangentAt(en(d))); g.add(o);
  }
  return g;
}
/** Écrou à six pans, chanfreins compris, en peu de facettes. */
const six = (s, h) => S.lathe([[0, -h / 2], [s * 0.5, -h / 2], [s * 0.577, -h * 0.36], [s * 0.577, h * 0.36], [s * 0.5, h / 2], [0, h / 2]], 'zinc', { seg: 6 });
/** Té posé sur un orifice : { objet, droit, cote } ; e : direction de la sortie de côté. */
export function te(q0, e, r, haut = 0) {
  const g = new THREE.Group(), d = V(q0.d).normalize(), E = V(e).normalize(), poser = (o, p, dir) => { const w = new THREE.Group(); w.add(o); w.position.copy(p); w.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); g.add(w); };
  E.addScaledVector(d, -E.dot(d)).normalize();
  // rallonge droite sous le té, quand une pièce voisine gêne la sortie de côté
  const q = { p: q0.p.clone().addScaledVector(d, haut) };
  if (haut) poser(G(T(S.cyl(0.85 * r, haut, 'zinc', { seg: 14 }), [0, haut / 2, 0]), T(six(2.35 * r, 0.8 * r), [0, 0.4 * r, 0])), q0.p, d);
  const c = q.p.clone().addScaledVector(d, 2.3 * r);
  poser(T(six(2.35 * r, 0.9 * r), [0, 0.45 * r, 0]), q.p, d);
  poser(T(S.cyl(0.85 * r, 3.5 * r, 'zinc', { seg: 14 }), [0, 1.75 * r, 0]), q.p, d);
  poser(S.cyl(1.15 * r, 1.9 * r, 'zinc', { seg: 14 }), c, d);
  poser(T(S.cyl(0.85 * r, 1.6 * r, 'zinc', { seg: 14 }), [0, 0.8 * r, 0]), c, E);
  return { objet: g, droit: prise(q.p.clone().addScaledVector(d, 3.45 * r), d), cote: prise(c.clone().addScaledVector(E, 1.55 * r), E) };
}
/** Bouchon posé sur un orifice non utilisé. */
export function bouchon(q, r) {
  const g = G(T(six(2.35 * r, 0.9 * r), [0, 0.45 * r, 0]), T(S.cyl(0.95 * r, 0.7 * r, 'zinc', { seg: 14 }), [0, 1.2 * r, 0]), T(six(1.3 * r, 0.8 * r), [0, 1.9 * r, 0]));
  g.position.copy(q.p); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), V(q.d).normalize());
  return g;
}
