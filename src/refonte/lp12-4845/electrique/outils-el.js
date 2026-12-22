// Petites formes électriques communes : gaine annelée, manchons, bornes sur rail, disjoncteurs, raccords de coffret.
import * as THREE from 'three';
import { S as S0, G, T, C, tx, tz, conge, rr, fondre, soud, vis, tourne, versAxe, V, prise } from '../commun.js';

/** Formes allégées : le groupe compte des centaines de petites pièces dans la machine entière. */
const matDe = new Map(), matiere = (m) => { if (typeof m !== 'string') return m; if (!matDe.has(m)) { let q; S0.box(0.01, 0.01, 0.01, m).traverse((o) => { q ??= o.material; }); matDe.set(m, q); } return matDe.get(m); };
const mailler = (geo, m, axis, pos) => { if (axis === 'x') geo.rotateZ(-Math.PI / 2); else if (axis === 'z') geo.rotateX(Math.PI / 2); geo.userData.edgeAngle = 40; const o = new THREE.Mesh(geo, matiere(m)), g = new THREE.Group(); g.add(o); if (pos) g.position.set(...pos); return g; };
export const S = {
  ...S0,
  /** Six-pans plein, arêtes du dessus et du dessous abattues ; centré comme S.nut. */
  nut(f, h, m = 'steel', { axis = 'y', pos } = {}) {
    const R = f / Math.sqrt(3), c = Math.min(h * 0.16, R * 0.12), k = [[0, -h / 2], [R - c, -h / 2], [R, -h / 2 + c], [R, h / 2 - c], [R - c, h / 2], [0, h / 2]].map(([x, y]) => new THREE.Vector2(x, y));
    const g = new THREE.LatheGeometry(k, 6).toNonIndexed(); g.computeVertexNormals(); return mailler(g, m, axis, pos);
  },
  torus: (R, r, m = 'rubber', { axis = 'y', pos } = {}) => mailler(new THREE.TorusGeometry(R, r, qualite() < 1 ? 5 : 6, nq(24)).rotateX(Math.PI / 2), m, axis, pos),
  weldRing: (R, r, m = 'red', { axis = 'y', pos } = {}) => mailler(new THREE.TorusGeometry(R, r, qualite() < 1 ? 4 : 6, nq(36)).rotateX(Math.PI / 2), m, axis, pos),
  ring(R, r, h, m = 'steel', { axis = 'y', seg: seg0 = 24, pos } = {}) {
    const seg = nq(seg0, 10);
    const k = [[r, -h / 2], [R, -h / 2], [R, h / 2], [r, h / 2], [r, -h / 2]].map(([x, y]) => new THREE.Vector2(x, y)), g = new THREE.BufferGeometry(), P = [], N = [], I = [];
    for (let i = 0; i < 4; i++) { const a = k[i], b = k[i + 1], nx = Math.sign(b.y - a.y), ny = Math.sign(a.x - b.x), q = P.length / 3; for (let j = 0; j <= seg; j++) { const t = (2 * Math.PI * j) / seg, c = Math.cos(t), d = Math.sin(t); P.push(a.x * c, a.y, a.x * d, b.x * c, b.y, b.x * d); N.push(nx * c, ny, nx * d, nx * c, ny, nx * d); if (j < seg) { const z = q + 2 * j; I.push(z, z + 1, z + 2, z + 1, z + 3, z + 2); } } }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((P.length / 3) * 2).fill(0), 2)); g.setIndex(I); return mailler(g, m, axis, pos);
  },
  spring: (r, w, L, n, m, o = {}) => S0.spring(r, w, L, n, m, { perTurn: 12, radial: 5, ...o }),
};
/** Bloc droit, comme dans commun.js, sans congé quand il est petit. */
export const bloc = (x0, x1, y0, y1, z0, z1, m = 'red', r) => T(S0.box(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), m, r != null ? { r } : {}), [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]);

const PI = Math.PI, faits = new Map();
/** Matière simple propre au groupe. */
export const matE = (nom, p) => { const k = `m:${nom}`; if (!faits.has(k)) { const m = new THREE.MeshStandardMaterial({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, metalness: 0, roughness: 0.55, ...p }); m.name = nom; faits.set(k, m); } return faits.get(k); };
export const E = {
  get beige() { return matE('borneBeige', { color: 0xb9b8ae }); },
  get gris() { return matE('borneGrise', { color: 0x8f9593 }); },
  get vertJ() { return matE('borneTerre', { color: 0x5f9a3c }); },
  get bleu() { return matE('borneBleue', { color: 0x3b6fa3 }); },
  get blanc() { return matE('plastiqueBlanc', { color: 0xdedfda }); },
  get noir() { return matE('plastiqueNoir', { color: 0x1b1c1e, roughness: 0.48 }); },
  get rougeP() { return matE('plastiqueRouge', { color: 0xb81a1c, roughness: 0.42 }); },
  get orange() { return matE('pontOrange', { color: 0xd4622a }); },
  get trou() { return matE('trouSombre', { color: 0x0b0b0c, roughness: 0.9 }); },
  get lentilleR() { return matE('lentilleRouge', { color: 0xc01018, roughness: 0.18, emissive: 0x3a0204 }); },
  get lentilleA() { return matE('lentilleAmbre', { color: 0xf08a14, roughness: 0.16, emissive: 0x4a1f00 }); },
  get verre() { return matE('verrePhare', { color: 0xe9eef0, roughness: 0.1, metalness: 0.25 }); },
  get led() { return matE('puceLed', { color: 0xf5efc4, roughness: 0.3, emissive: 0x2e2a14 }); },
  get cableR() { return matE('gaineCableRouge', { color: 0x9e1a1c, roughness: 0.6 }); },
  get cableN() { return matE('gaineCableNoire', { color: 0x202122, roughness: 0.62 }); },
  /** Gaine fendue annelée : anneaux donnés par une image d'un pixel de large, répétée le long du tube. */
  get anneaux() {
    if (!faits.has('ann')) {
      const n = 16, d = new Uint8Array(n * 4);
      for (let i = 0; i < n; i++) { const c = 0.5 - 0.5 * Math.cos((2 * PI * i) / n), g = Math.round(14 + 46 * Math.pow(c, 0.7)); d.set([g, g, g + 1, 255], i * 4); }
      const t = new THREE.DataTexture(d, n, 1); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true;
      t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true;
      const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, metalness: 0 }); m.name = 'conduitAnnele'; faits.set('ann', m);
    }
    return faits.get('ann');
  },
};
/** Modèle construit une fois, puis copié (géométries partagées). */
/** Facettes demandées (1 : feuille vue seule ; moins : machine entière). */
export const qualite = () => { const q = S0.setQuality(1); S0.setQuality(q); return q; };
export const nq = (n, min = 8) => Math.max(Math.min(n, min), Math.round(n * qualite()));
export function modele(cle, f) { const k = `${cle}@${qualite()}`; if (!faits.has(k)) faits.set(k, f()); return faits.get(k).clone(); }

/** Chemin arrondi : points de passage, rayon de coude rc ; p[3] = rayon propre au point. */
export function chemin(pts, rc = 0.05, pas = 4) {
  const v = pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])), out = [v[0]];
  for (let i = 1; i < v.length - 1; i++) {
    const u = v[i - 1].clone().sub(v[i]), w = v[i + 1].clone().sub(v[i]), an = u.angleTo(w);
    if (an > 3.1) { out.push(v[i]); continue; }
    const r = pts[i][3] ?? rc, e = Math.min(r / Math.tan(an / 2), u.length() * 0.49, w.length() * 0.49);
    const a = v[i].clone().addScaledVector(u.normalize(), e), b = v[i].clone().addScaledVector(w.normalize(), e), n = Math.max(2, Math.round((pas * (PI - an)) / 1.5));
    for (let k = 0; k <= n; k++) { const t = k / n; out.push(new THREE.Vector3().addScaledVector(a, (1 - t) * (1 - t)).addScaledVector(v[i], 2 * t * (1 - t)).addScaledVector(b, t * t)); }
  }
  out.push(v[v.length - 1]); return out;
}
/** Tube le long d'un chemin ; uv le long de l'axe (un anneau tous les « anneau » mètres). */
export function tubeGeo(pts, r, radial0 = 8, anneau = 0.0032) {
  const radial = qualite() < 1 ? Math.min(radial0, r > 0.012 ? 8 : r > 0.005 ? 6 : 5) : radial0;
  const P = [], N = [], U = [], I = []; let L = 0, nx = null;
  pts.forEach((q, i) => {
    const t = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize();
    if (!nx) nx = Math.abs(t.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    if (i) L += q.distanceTo(pts[i - 1]);
    nx = nx.clone().addScaledVector(t, -nx.dot(t)).normalize(); const ny = new THREE.Vector3().crossVectors(t, nx);
    for (let j = 0; j <= radial; j++) { const a = (j / radial) * 2 * PI, k = nx.clone().multiplyScalar(Math.cos(a)).addScaledVector(ny, Math.sin(a)); P.push(q.x + k.x * r, q.y + k.y * r, q.z + k.z * r); N.push(k.x, k.y, k.z); U.push(L / anneau, j / radial); }
    if (i) for (let j = 0; j < radial; j++) { const a = (i - 1) * (radial + 1) + j, b = a + radial + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  g.userData.edgeAngle = 70; return g;
}
export function tubeE(pts, r, m, { rc = r * 5, radial = 8, anneau } = {}) { const o = new THREE.Mesh(tubeGeo(chemin(pts, rc, qualite() < 1 ? 5 : 8), r, radial, anneau), m); o.userData.noEdges = true; return o; }
export const longueur = (pts) => pts.slice(1).reduce((s, p, i) => s + p.distanceTo(pts[i]), 0);

/** Pose un objet dessiné le long de +Y : origine en p, axe selon d. */
export const poser = (o, p, d) => { const g = G(o); versAxe(p, d).decompose(g.position, g.quaternion, g.scale); return g; };

// ---------------------------------------------------------------- manchons et raccords de gaine
/** Manchon annelé court centré sur l'origine, le long de +Y. */
const manch = (r, L) => S.lathe([[r * 1.02, -L / 2], [r * 1.3, -L / 2], [r * 1.36, -L / 2 + r * 0.25], [r * 1.36, -L / 2 + r * 0.6], [r * 1.24, -L / 2 + r * 0.7], [r * 1.24, L / 2 - r * 0.7], [r * 1.36, L / 2 - r * 0.6], [r * 1.36, L / 2 - r * 0.25], [r * 1.3, L / 2], [r * 1.02, L / 2]], E.noir, { seg: 9 });
/** T : passage selon d, sortie selon s. */
export function te(p, d, s, r, rs = r) {
  const D = V(d).normalize(), Q = V(s).normalize();
  return fondre(poser(manch(r, r * 6), p, D), poser(T(manch(rs, r * 2.6), [0, r * 2.2, 0]), p, Q));
}
/** Y : entrée selon -d, deux sorties parallèles selon d, écartées selon e. */
export function ygrec(p, d, e, r, rs) {
  const D = V(d).normalize(), Q = V(e).addScaledVector(D, -V(e).dot(D)).normalize(), P0 = V(p), M = new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(D, Q), D, Q), w = rs * 1.45;
  const corps = tx(conge([[-r * 1.25, -r * 1.2], [r * 1.25, -r * 1.2], [w + rs * 1.25, r * 1.4], [w + rs * 1.25, r * 2.2], [-w - rs * 1.25, r * 2.2], [-w - rs * 1.25, r * 1.4]].map(([z, y]) => [z, y]), r * 0.35, 3), r * 2.2, E.noir);
  const g = G(corps, T(manch(r, r * 2.4), [0, -r * 2, 0]), T(manch(rs, r * 2.2), [0, r * 3, w]), T(manch(rs, r * 2.2), [0, r * 3, -w]));
  M.decompose(g.position, g.quaternion, g.scale); g.position.copy(P0);
  return { objet: fondre(g), a: P0.clone().addScaledVector(D, r * 3.6).addScaledVector(Q, w).toArray(), b: P0.clone().addScaledVector(D, r * 3.6).addScaledVector(Q, -w).toArray(), entree: P0.clone().addScaledVector(D, -r * 2.8).toArray() };
}
export const reducteur = (p, d, r, rs) => fondre(poser(S.lathe([[rs, -r * 1.6], [r * 1.36, -r * 1.6], [r * 1.36, -r * 1.1], [r * 1.22, -r], [r * 1.22, 0], [rs * 1.5, r * 0.8], [rs * 1.3, r * 1.9], [rs * 0.9, r * 1.9]], E.noir, { seg: 12 }), p, d));

/** Presse-gaine de coffret : filet NPT vers -Y (à l'intérieur), six-pans contre la tôle en y = 0, corps vers +Y puis gaine. */
export function presse(r, { coude = 0, seg = 14 } = {}) {
  const nu = r * 1.75;
  const droit = (y) => [T(S.nut(nu * 2, r * 0.9, E.noir), [0, y + r * 0.45, 0]), T(S.lathe([[nu * 0.92, 0], [nu * 0.92, r * 0.5], [nu * 1.02, r * 0.6], [nu * 1.02, r * 2.6], [nu * 0.9, r * 2.9], [r * 1.05, r * 2.9]], E.noir, { seg }), [0, y + r * 0.9, 0]), ...[0, 1, 2, 3, 4, 5].map((i) => { const a = (i * PI) / 3; return T(S.box(r * 0.22, r * 1.7, r * 0.5, E.noir), [Math.cos(a) * nu * 1.03, y + r * 2.5, Math.sin(a) * nu * 1.03], [0, -a, 0]); })];
  const filet = S.lathe([[r * 1.0, -0.013], [r * 1.22, -0.013], [r * 1.28, -0.011], [r * 1.28, 0]], E.noir, { seg });
  if (!coude) return fondre(filet, ...droit(0));
  const a = (coude * PI) / 180, R = r * 1.9, k = [0, 1, 2, 3, 4].map((i) => { const t = (a * i) / 4; return new THREE.Vector3(0, r * 0.9 + R * Math.sin(t), R - R * Math.cos(t)); });
  const fin = k[4], tour = G(...droit(0)); tour.position.copy(fin); tour.rotation.x = a;
  return fondre(filet, T(S.nut(nu * 2, r * 0.9, E.noir), [0, r * 0.45, 0]), new THREE.Mesh(tubeGeo(k, r * 1.45, seg), E.noir), tour);
}
/** Sortie de la gaine d'un presse-gaine droit (longueur hors tôle). */
export const SORTIE = (r) => r * 3.8;
export const contreEcrou = (r) => modele(`ce${r}`, () => fondre(tz(conge(Array.from({ length: 12 }, (_, i) => { const a = (i * PI) / 6; return [Math.cos(a) * r * (i % 2 ? 1.75 : 2.0), Math.sin(a) * r * (i % 2 ? 1.75 : 2.0)]; }), 0), 0.0036, 'zinc', { trous: [circ(r * 1.3)] })));
export const circ = (r, x = 0, y = 0, n = 20) => Array.from({ length: n }, (_, i) => [x + r * Math.cos((2 * PI * i) / n), y + r * Math.sin((2 * PI * i) / n)]);
export const joint = (r) => modele(`jt${r}`, () => fondre(S.ring(r * 1.85, r * 1.2, 0.002, 'rubber', { axis: 'y', seg: 18 })));

/** Fiche DIN 43650 : corps carré, vis centrale, presse-étoupe ; sort selon +Y, corps sous y = 0. */
export const ficheDIN = () => modele('din', () => fondre(bloc(-0.0135, 0.0135, -0.029, 0, -0.0135, 0.0135, E.noir, 0.0025), bloc(-0.011, 0.011, -0.033, -0.028, -0.011, 0.011, E.gris), T(S.cyl(0.0035, 0.002, 'zinc', { axis: 'z', seg: 10 }), [0, -0.016, 0.0142])));
export const presseDIN = () => modele('pdin', () => fondre(T(S.nut(0.017, 0.006, E.noir), [0, 0.003, 0]), S.lathe([[0.0082, 0.005], [0.0092, 0.007], [0.0092, 0.016], [0.0068, 0.018], [0.0062, 0.018]], E.noir, { seg: 14 })));
/** Fiche Deutsch DT n broches, le long de +Y (les fils sortent vers +Y). */
export const deutsch = (n = 4, w = 0.02) => modele(`dt${n}`, () => fondre(bloc(-w / 2, w / 2, -0.022, 0.012, -0.0095, 0.0095, E.gris, 0.0025), bloc(-w / 2 + 0.002, w / 2 - 0.002, -0.026, -0.02, -0.0075, 0.0075, E.orange), bloc(-0.004, 0.004, -0.018, 0.006, 0.009, 0.0125, E.gris), S.lathe([[0.0085, 0.011], [0.0085, 0.017], [0.0065, 0.024], [0.0064, 0.026]], E.noir, { seg: 12 })));
/** Prise M12 coudée du cordon : écrou moleté vers -Y, câble vers +X. */
export const m12 = () => modele('m12', () => fondre(S.lathe([[0, -0.026], [0.0072, -0.026], [0.0074, -0.024], [0.0074, -0.013], [0.006, -0.012], [0.006, 0.004], [0, 0.007]], E.noir, { seg: 16 }), T(S.cyl(0.0058, 0.026, E.noir, { axis: 'x', seg: 12 }), [0.013, -0.002, 0]), T(S.cyl(0.0045, 0.014, E.noir, { axis: 'x', seg: 10 }), [0.032, -0.002, 0])));

// ---------------------------------------------------------------- collier et passe-cloison
/** Collier P caoutchouté : la gaine passe selon d à p ; vissé dans la direction n (vers la tôle). */
export function collier(p, d, n, r, { ep = 0.0016, l = 0.012 } = {}) {
  const D = V(d).normalize(), Nn = V(n).addScaledVector(D, -V(n).dot(D)).normalize(), X = new THREE.Vector3().crossVectors(D, Nn);
  const pat = G(S.ring(r + ep * 2.2, r - 0.0002, l * 1.15, 'rubber', { axis: 'y', seg: 9 }), S.ring(r + ep * 3.2, r + ep * 1.8, l, 'zinc', { axis: 'y', seg: 9 }),
    bloc(r * 0.2, r + 0.02, -l / 2, l / 2, r + ep * 1.6, r + ep * 3.4, 'zinc'), T(S.nut(0.0105, 0.005, 'zinc', { axis: 'z' }), [r + 0.012, 0, r - 0.0012]));
  const g = G(pat); new THREE.Matrix4().makeBasis(X, D, Nn).decompose(g.position, g.quaternion, g.scale); g.position.copy(V(p)); return fondre(g);
}
export const passe = (p, d, r) => poser(S.lathe([[r * 1.02, -0.009], [r * 1.5, -0.009], [r * 1.5, -0.004], [r * 1.25, -0.0035], [r * 1.25, 0.0035], [r * 1.5, 0.004], [r * 1.5, 0.009], [r * 1.02, 0.009]], 'rubber', { seg: 14 }), p, d);

// ---------------------------------------------------------------- rail DIN et bornes. Repère : X le long du rail, Y vertical, Z hors du rail.
export function rail(L) {
  const p = conge([[-0.0175, 0.0075], [-0.0125, 0.0075], [-0.0125, 0], [0.0125, 0], [0.0125, 0.0075], [0.0175, 0.0075], [0.0175, 0.0062], [0.0137, 0.0062], [0.0137, -0.0012], [-0.0137, -0.0012], [-0.0137, 0.0062], [-0.0175, 0.0062]], 0);
  return T(G(tx(p.map(([y, z]) => [z, y]), L, 'zinc')), [0, 0, 0.0012]);
}
/** Borne : n étages, longueur L (Y), hauteur h (Z), largeur w (X) ; origine au fond du rail. */
export function borne({ w = 0.0051, L = 0.056, h = 0.058, n = 2, m = 'beige', diode = false, vert = false, cle }) {
  return modele(`b:${cle ?? [w, L, h, n, m, diode, vert]}`, () => {
    const pas = (L / 2 - 0.006) / (n + 0.35), haut = [], o = [];
    for (let i = 0; i < n; i++) { const y = L / 2 - i * pas, z = h - (n - i) * h * 0.17; haut.push([z, y], [z, y - pas]); }
    const c = [[0.004, L / 2 - 0.004], [h - (n + 0.4) * h * 0.17, L / 2], ...haut, [h, L / 2 - n * pas], [h, 0]];
    const p = [...c, ...c.slice(0, -1).reverse().map(([z, y]) => [z, -y])];
    o.push(tx(p, w * 0.93, E[m]));
    for (const s of [-1, 1]) {
      for (let i = 0; i < n; i++) {
        const y = s * (L / 2 - (i + 0.5) * pas), z = h - (n - i) * h * 0.17;
        o.push(T(S.box(w * 0.62, pas * 0.42, 0.0012, E.trou), [0, y + s * pas * 0.22, z]), T(S.cyl(w * 0.34, 0.0014, diode ? 'darkSteel' : 'steel', { axis: 'z', seg: 8 }), [0, y - s * pas * 0.24, z]));
      }
      o.push(T(S.box(w * 0.86, 0.004, 0.0012, E.blanc), [0, s * (L / 2 - n * pas - 0.0022), h]));
    }
    if (vert) o.push(T(S.box(w * 0.95, L * 0.16, 0.002, E.vertJ), [0, -L * 0.42, h * 0.55]));
    if (diode) o.push(T(S.box(w * 0.7, 0.012, 0.003, E.noir), [0, 0, h + 0.001]));
    return fondre(...o);
  });
}
export const flasque = (L, h, n, w = 0.0018, m = 'gris') => modele(`f:${L}:${h}:${n}`, () => { const pas = (L / 2 - 0.006) / (n + 0.35), c = [[0.004, L / 2 - 0.003], [h - (n + 0.3) * h * 0.17, L / 2 + 0.0006]]; for (let i = 0; i < n; i++) c.push([h - (n - i) * h * 0.17 + 0.0008, L / 2 - i * pas], [h - (n - i) * h * 0.17 + 0.0008, L / 2 - (i + 1) * pas]); c.push([h + 0.0008, L / 2 - n * pas], [h + 0.0008, 0]); return fondre(tx([...c, ...c.slice(0, -1).reverse().map(([z, y]) => [z, -y])], w, E[m])); });
/** Pont enfichable à k broches, au pas p. */
export const pont = (k, p, m = 'orange') => modele(`p:${k}:${p}`, () => fondre(bloc(-(k * p) / 2 + 0.0006, (k * p) / 2 - 0.0006, -0.0021, 0.0021, 0, 0.0055, E[m], 0.0008), ...Array.from({ length: k }, (_, i) => bloc(-(k * p) / 2 + (i + 0.35) * p, -(k * p) / 2 + (i + 0.65) * p, -0.0008, 0.0008, -0.006, 0.0005, 'brass'))));
export const butee = () => modele('butee', () => fondre(tx([[0.001, -0.022], [0.012, -0.022], [0.012, -0.016], [0.033, -0.013], [0.033, 0.013], [0.012, 0.016], [0.012, 0.022], [0.001, 0.022]], 0.0092, E.gris), T(S.cyl(0.003, 0.002, 'steel', { axis: 'z', seg: 12 }), [0, 0, 0.0335]), T(S.box(0.006, 0.009, 0.001, E.blanc), [0, 0.018, 0.0125]), T(S.box(0.006, 0.009, 0.001, E.blanc), [0, -0.018, 0.0125])));
/** Disjoncteur modulaire à manette (w selon X). */
export function disjoncteur(w, texteCB, L = 0.082, h = 0.076) {
  return modele(`cb:${w}:${texteCB}:${L}`, () => {
    const o = [tx([[0.002, -L / 2], [h * 0.58, -L / 2], [h * 0.58, -L * 0.27], [h * 0.86, -L * 0.27], [h * 0.86, L * 0.27], [h * 0.58, L * 0.27], [h * 0.58, L / 2], [0.002, L / 2]], w * 0.96, E.blanc)];
    for (const s of [-1, 1]) o.push(T(S.cyl(Math.min(0.0036, w * 0.3), 0.0016, 'steel', { axis: 'z', seg: 12 }), [0, s * L * 0.39, h * 0.58]), T(S.box(Math.min(0.0052, w * 0.45), 0.0009, 0.0006, E.trou), [0, s * L * 0.39, h * 0.58 + 0.001]), T(S.box(w * 0.5, 0.0012, 0.008, E.trou), [0, s * L * 0.5, h * 0.3]));
    if (w > 0.015) o.push(T(S.box(w * 0.52, L * 0.24, 0.001, E.trou), [0, 0, h * 0.86]), T(S.box(w * 0.42, 0.007, 0.014, E.noir, { r: 0.0012 }), [0, L * 0.035, h * 0.9], [0.45, 0, 0]));
    else o.push(T(S.cyl(w * 0.34, 0.008, E.noir, { axis: 'z', seg: 14 }), [0, L * 0.08, h * 0.89]), T(S.cyl(w * 0.18, 0.004, E.rougeP, { axis: 'z', seg: 12 }), [0, -L * 0.08, h * 0.87]));
    return fondre(...o);
  });
}
/** Embase adhésive de collier de serrage. */
export const embase = (axe = 'y') => modele(`emb${axe}`, () => fondre(G(T(G(bloc(-0.0095, 0.0095, -0.0095, 0.0095, 0, 0.0022, E.blanc, 0.0008), bloc(-0.0055, -0.003, -0.0065, 0.0065, 0.002, 0.005, E.blanc), bloc(0.003, 0.0055, -0.0065, 0.0065, 0.002, 0.005, E.blanc), bloc(-0.0055, 0.0055, -0.0025, 0.0025, 0.004, 0.0055, E.blanc)), null, axe === 'y' ? [-PI / 2, 0, 0] : null))));

// ---------------------------------------------------------------- raccords mâles JIC : bout du mâle donné comme prise (adapt: false)
const corpsMale = (r) => modele(`male${r}`, () => fondre(S.lathe([[0.95 * r, -0.4 * r], [0.95 * r, 0.1 * r], [1.15 * r, 0.12 * r]], 'zinc', { seg: 9 }), T(S.nut(2.35 * r, 0.95 * r, 'zinc'), [0, 0.6 * r, 0]), S.lathe([[0.86 * r, 1.05 * r], [0.86 * r, 1.4 * r], [0.76 * r, 1.45 * r], [0.76 * r, 1.95 * r], [0, 1.95 * r]], 'zinc', { seg: 9 })));
/** Raccord droit posé en p selon d ; prise : là où vient l'écrou du boyau. */
export function raccordMale(r, p, d, { ecrou = false } = {}) {
  const D = V(d).normalize(), o = poser(corpsMale(r), p, d); if (ecrou) o.add(poser(T(S.nut(2.9 * r, 0.8 * r, 'zinc'), [0, -0.2 * r, 0]), [0, 0, 0], [0, 1, 0]));
  return { objet: o, prise: prise(V(p).addScaledVector(D, 1.5 * r), D) };
}
/** Coude mâle : entre en p par -« vient » (le filet va vers « vient »), sort selon d. */
export function coudeMale(r, p, d, vient, { nu = false } = {}) {
  const D = V(d).normalize(), Q = V(vient).normalize(), c = V(p), b = c.clone().addScaledVector(D, 1.2 * r);
  const m = raccordMale(r, b.toArray(), d);
  return { objet: fondre(poser(T(S.box(2.3 * r, 2.3 * r, 2.3 * r, 'zinc', { r: 0.35 * r }), [0, 0, 0]), p, d), ...(nu ? [] : [poser(T(S.cyl(0.95 * r, 2 * r, 'zinc', { seg: 14 }), [0, 1.6 * r, 0]), p, Q)]), m.objet), prise: m.prise };
}
/** Té : passage selon d (a du côté +d, b du côté -d), dérivation c selon s. */
export function teMale(r, p, d, s) {
  const c = V(p), D = V(d).normalize(), Q = V(s).normalize(), f = (u) => raccordMale(r, c.clone().addScaledVector(u, 1.2 * r).toArray(), u.toArray());
  const a = f(D), b = f(D.clone().negate()), k = f(Q);
  return { objet: fondre(poser(S.box(2.3 * r, 2.4 * r, 2.3 * r, 'zinc', { r: 0.3 * r }), p, d), a.objet, b.objet, k.objet), a: a.prise, b: b.prise, c: k.prise };
}

// ---------------------------------------------------------------- bouts de fils et de câbles
/** Manchon thermorétractable au bout d'un fil : p = bout du fil, d = direction de sortie du fil. */
export const manchonFil = (p, d, r, L = 5 * r, m = E.noir) => poser(S.lathe([[r * 0.98, -L], [r * 1.3, -L], [r * 1.38, -L + r * 0.4], [r * 1.38, r * 0.7], [r * 1.1, r * 1.2], [0, r * 1.2]], m, { seg: 8 }), p, d);
/**
 * Cosse sertie sur une borne : p = centre de l'œil (face d'appui), u = axe de la borne, d = départ du câble. e : trou de l'œil.
 * Rend { objet, bout } : le câble commence dans le fût, au point bout.p, et part selon bout.d.
 */
export function cosse(p, u, d, r, e = 0.0048, m = E.noir) {
  const U = V(u).normalize(), D = V(d).addScaledVector(U, -V(d).dot(U)).normalize(), P0 = V(p), W = Math.max(e * 1.95, r * 1.25), t = Math.max(0.0012, r * 0.22), x0 = W + r * 0.4, h = r * 1.22;
  const patte = [...Array.from({ length: 9 }, (_, i) => { const a = Math.PI / 2 + (Math.PI * i) / 8; return [W * Math.cos(a), W * Math.sin(a)]; }), [x0 + r, -W * 0.86], [x0 + r, W * 0.86]];
  const plat = S.extrude(patte, t, 'copper', { holes: [Array.from({ length: 12 }, (_, i) => [e * Math.cos((i * Math.PI) / 6), e * Math.sin((i * Math.PI) / 6)])] });
  const g = new THREE.Group(); g.add(T(plat, [0, 0, t / 2])); new THREE.Matrix4().makeBasis(D, new THREE.Vector3().crossVectors(U, D), U).decompose(g.position, g.quaternion, g.scale); g.position.copy(P0);
  const c = P0.clone().addScaledVector(D, x0).addScaledVector(U, h), b = c.clone().addScaledVector(D, 1.2 * r);
  const fut = poser(S.lathe([[0, 0], [r * 1.24, 0], [r * 1.24, r * 2.6], [r * 0.99, r * 2.6]], 'copper', { seg: 12 }), c, D), gn = poser(S.lathe([[r * 1.25, r * 1.7], [r * 1.42, r * 1.75], [r * 1.42, r * 4.4], [r * 0.99, r * 4.7]], m, { seg: 10 }), c, D);
  return { objet: fondre(G(g), fut, gn), bout: { p: b, d: D } };
}
/** Morceau d'un tracé entre deux fractions de sa longueur. */
export const morceau = (pts, a, b, n = 0) => { const c = new THREE.CatmullRomCurve3(pts.map(V), false, 'centripetal'), k = n || Math.max(6, Math.round((c.getLength() * (b - a)) / 0.03)); return Array.from({ length: k + 1 }, (_, i) => c.getPointAt(a + ((b - a) * i) / k)); };

/** Allège la gaine rendue par brancher() : même tracé, moins de facettes dans les parties droites. */
export function alleger(g, r, radial = r < 0.008 ? 6 : 8, pas = r < 0.008 ? 5 : 4) {
  const m = g.children[0], c = m.geometry.parameters.path;
  m.geometry = new THREE.TubeGeometry(c, Math.max(14, Math.round(c.getLength() / (r * pas))), r, radial, false); m.geometry.userData.edgeAngle = 70; return g;
}
