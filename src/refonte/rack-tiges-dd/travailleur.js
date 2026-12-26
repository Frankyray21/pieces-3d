// Travailleur, refait une seconde fois (photo de l'étape 14 : vareuse rouge orangé à bandes argent lisérées de jaune, gants
// bleus enduits à poignet tricoté clair ; casque et lunettes : équipement de base sous terre). Pieds à l'origine, regard vers
// −Z, 1,80 m casqué. L'étoffe est une vraie surface : une gaine continue de l'épaule au poignet et de la hanche à la cheville,
// recalculée à chaque pose, qui plisse au creux du coude, du genou et sur la botte ; les bandes suivent la même surface.
// Contrat : userData.pose({ bassin, penche, tourne, regard, pieds, mains, coudes, prises }) ; mains (repère du parent) et
// pieds (repère du travailleur) tenus par cinématique inverse ; prises[i] : axe de ce que la main serre (repère du parent) ;
// gants et bottes repérés par userData.gant et userData.botte (contrôle check-rack).
import * as THREE from 'three';
import { withFinish } from '../../viewer/materials.js';

const HANCHE = 0.94, CHEVILLE = 0.09, CUISSE = 0.45, TIBIA = 0.4, ECART = 0.095, EPAULE = [0.186, 0.487], BRAS = 0.3, AVANT = 0.31;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const cache = new Map();
const etoffe = (nom, params, fin = 'rubber', reg = { tint: 0.2 }) => {
  if (!cache.has(nom)) { const m = withFinish(new THREE.MeshStandardMaterial({ roughness: 0.9, ...params }), fin, reg); m.name = nom; cache.set(nom, m); }
  return cache.get(nom);
};
const orange = () => etoffe('rackn-tissu', { color: 0xb23a1e, roughness: 1, vertexColors: true }, 'rubber', { tint: 0.24, fine: 0.22, fs: 60, env: 0.55 });
const jaune = () => etoffe('rackn-bande', { color: 0xbcc73c, roughness: 0.7, vertexColors: true, side: THREE.DoubleSide });
const argent = () => etoffe('rackn-argent', { color: 0xc3c8ca, roughness: 0.42, metalness: 0.25, vertexColors: true, side: THREE.DoubleSide }, 'galva');
const gant = () => etoffe('rackn-gant', { color: 0x1a3f6e, roughness: 0.5 }), tricot = () => etoffe('rackn-poignet', { color: 0xbdb29a, roughness: 0.95 });
const cuir = () => etoffe('rackn-botte', { color: 0x25231f, roughness: 0.62 }, 'rubber', { tint: 0.3 }), semelle = () => etoffe('rackn-semelle', { color: 0x3b3227, roughness: 0.85 });
const coque = () => etoffe('rackn-casque', { color: 0xd9d9d2, roughness: 0.36 }, 'plastic', { tint: 0.1 });
const peau = () => etoffe('rackn-peau', { color: 0xb98d72, roughness: 0.62 }, 'rubber', { tint: 0.08, fine: 0.04 }), poil = () => etoffe('rackn-cheveux', { color: 0x32271f, roughness: 0.95, side: THREE.DoubleSide });
const verre = () => etoffe('rackn-lunettes', { color: 0x39434a, roughness: 0.12, transparent: true, opacity: 0.6, side: THREE.DoubleSide }, 'plastic', { env: 2 });

const doux = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const cloche = (x, c, l) => Math.exp(-(((x - c) / l) ** 2));
/** Bourrelet d'étoffe : dos arrondi, creux serré entre deux. */
const bourrelet = (x) => 1 - 2 * (1 - Math.abs(Math.sin(x))) ** 2.2;
const interp = (L, x, k) => { // table [x, a, b, …], passage adouci d'une ligne à l'autre
  if (x <= L[0][0]) return L[0][k];
  for (let i = 1; i < L.length; i++) if (x <= L[i][0]) {
    const [p, q] = [L[i - 1], L[i]], d = q[0] - p[0], u = (x - p[0]) / d;
    const m0 = i > 1 ? (q[k] - L[i - 2][k]) / (q[0] - L[i - 2][0]) * d : q[k] - p[k], m1 = i < L.length - 1 ? (L[i + 1][k] - p[k]) / (L[i + 1][0] - p[0]) * d : q[k] - p[k];
    const u2 = u * u, u3 = u2 * u;
    return p[k] * (2 * u3 - 3 * u2 + 1) + m0 * (u3 - 2 * u2 + u) + q[k] * (-2 * u3 + 3 * u2) + m1 * (u3 - u2);
  }
  return L.at(-1)[k];
};

/** Nappe réglée nu × nv ; f(u, v, p, c) écrit la position dans p et retourne la clarté de l'étoffe. ferme : u fait le tour. */
class Nappe {
  constructor(nu, nv, m, { ferme = true, couleurs = false } = {}) {
    Object.assign(this, { nu, nv, ferme, couleurs });
    const c = ferme ? nu : nu + 1, idx = [];
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * c + i, b = j * c + ((i + 1) % c), d = a + c, e = b + c; idx.push(a, b, d, b, e, d); }
    const g = this.g = new THREE.BufferGeometry(), n = c * (nv + 1);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    if (couleurs) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setIndex(idx); g.userData.edgeAngle = 180;
    this.c = c; this.mesh = new THREE.Mesh(g, m);
  }
  poser(f) {
    const P = this.g.attributes.position, C = this.g.attributes.color, p = V(0, 0, 0);
    for (let j = 0, k = 0; j <= this.nv; j++) for (let i = 0; i < this.c; i++, k++) { const t = f(i / this.nu, j / this.nv, p) ?? 1; P.setXYZ(k, p.x, p.y, p.z); C?.setXYZ(k, t, t, t); }
    P.needsUpdate = true; if (C) C.needsUpdate = true;
    if (!this.sens) { // faces tournées vers l'extérieur : signe du flux autour du centre
      const I = this.g.index.array, c = V(0, 0, 0), a = V(0, 0, 0), b = V(0, 0, 0), d = V(0, 0, 0); let s = 0;
      for (let i = 0; i < P.count; i++) c.add(a.fromBufferAttribute(P, i)); c.divideScalar(P.count);
      for (let i = 0; i < I.length; i += 3) { a.fromBufferAttribute(P, I[i]).sub(c); b.fromBufferAttribute(P, I[i + 1]).sub(c); d.fromBufferAttribute(P, I[i + 2]).sub(c); s += a.dot(b.cross(d)); }
      if (s < 0) for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]];
      this.sens = 1;
    }
    this.g.computeVertexNormals(); this.g.computeBoundingSphere(); this.g.computeBoundingBox();
    return this;
  }
}
const nappe = (nu, nv, m, f, o) => new Nappe(nu, nv, m, o).poser(f).mesh;

// ------------------------------------------------------------------ gaines (manches et jambes)
/**
 * Gaine le long de points reliés par des coudes arrondis. rayons : table [longueur, travers, profondeur] ; plis(l, a) :
 * déplacement (m) à la distance l et à l'angle a (0 = extérieur du pli de l'articulation) ; clair(l) : salissure.
 */
class Gaine {
  constructor(long, rayons, plis, clair, bandes) {
    Object.assign(this, { long, rayons, plis, clair });
    this.etoffe = new Nappe(26, 80, orange(), { couleurs: true });
    this.bandes = bandes.flatMap((y) => [[y, 0.027, 0.0036, jaune()], [y, 0.0145, 0.0062, argent()]].map(([c, d, e, m]) => ({ c, d, e, n: new Nappe(26, 4, m, { couleurs: true }) })));
    this.objets = [this.etoffe.mesh, ...this.bandes.map((b) => b.n.mesh)];
  }
  /** pts : points de passage ; genre : rang du point de l'articulation (coude, genou) ; vers : côté où elle pointe. */
  poser(pts, arrondis, genre, vers) {
    const N = 96, C = [];
    // Tracé : segments droits et congés paraboliques, puis pas régulier sur la longueur.
    const brut = [pts[0].clone()];
    for (let i = 1; i < pts.length - 1; i++) {
      const a = pts[i - 1], b = pts[i], c = pts[i + 1], r = arrondis[i - 1], p = b.clone().add(a.clone().sub(b).setLength(Math.min(r, a.distanceTo(b) * 0.49))), q = b.clone().add(c.clone().sub(b).setLength(Math.min(r, c.distanceTo(b) * 0.49)));
      for (let k = 0; k <= 12; k++) { const t = k / 12; brut.push(p.clone().multiplyScalar((1 - t) ** 2).addScaledVector(b, 2 * t * (1 - t)).addScaledVector(q, t * t)); }
    }
    brut.push(pts.at(-1).clone());
    const cum = [0]; for (let i = 1; i < brut.length; i++) cum.push(cum[i - 1] + brut[i].distanceTo(brut[i - 1]));
    const L = cum.at(-1), sur = (l) => { let i = 1; while (i < cum.length - 1 && cum[i] < l) i++; const d = cum[i] - cum[i - 1] || 1; return brut[i - 1].clone().lerp(brut[i], (l - cum[i - 1]) / d); };
    for (let i = 0; i <= N; i++) C.push(sur((i / N) * L));
    const T = C.map((_, i) => C[Math.min(N, i + 1)].clone().sub(C[Math.max(0, i - 1)]).normalize());
    const J = pts[genre], u1 = J.clone().sub(pts[genre - 1]).normalize(), u2 = pts[genre + 1].clone().sub(J).normalize(), plie = Math.acos(Math.min(1, Math.max(-1, u1.dot(u2))));
    // Repère transporté depuis l'articulation : X = côté extérieur du pli.
    let i0 = 0; for (let i = 1; i <= N; i++) if (C[i].distanceTo(J) < C[i0].distanceTo(J)) i0 = i;
    const X = [], ax = (v, t) => v.clone().addScaledVector(t, -v.dot(t)).normalize();
    X[i0] = ax(plie > 0.06 ? u1.clone().sub(u2) : vers, T[i0]);
    for (let i = i0 + 1; i <= N; i++) X[i] = ax(X[i - 1], T[i]);
    for (let i = i0 - 1; i >= 0; i--) X[i] = ax(X[i + 1], T[i]);
    const lj = (i0 / N) * L, p = V(0, 0, 0), Y = V(0, 0, 0);
    const point = (l, a, plus, out) => {
      const s = Math.min(N - 1e-6, Math.max(0, (l / L) * N)), i = Math.floor(s), f = s - i, t = p.copy(T[i]).lerp(T[i + 1], f).normalize();
      const nx = X[i].clone().lerp(X[i + 1], f).normalize(); Y.crossVectors(t, nx).normalize();
      const lt = l * (this.long / L), ca = Math.cos(a), sa = Math.sin(a), dansPli = Math.max(0, -ca);
      const w = cloche(l, lj, 0.075) * plie; // pli d'articulation : étoffe tassée dedans, tendue dehors
      const d = this.plis(lt, a) + w * (dansPli * 0.011 * bourrelet((l - lj) * 95) - 0.004 * dansPli + 0.004 * Math.max(0, ca));
      const ra = interp(this.rayons, lt, 1) + d + plus, rb = interp(this.rayons, lt, 2) + d + plus;
      out.copy(C[i]).lerp(C[i + 1], f).addScaledVector(nx, ca * rb).addScaledVector(Y, sa * ra);
      return Math.min(1.12, 1 - 0.05 + d * 42) * this.clair(lt);
    };
    this.etoffe.poser((u, v, o) => point(v * L, u * 2 * Math.PI, 0, o));
    for (const b of this.bandes) b.n.poser((u, v, o) => { const e = v === 0 || v === 1 ? b.e - 0.0022 : b.e; return Math.min(1.05, point(b.c * (L / this.long) + (2 * v - 1) * b.d, u * 2 * Math.PI, e, o) * 0.6 + 0.42); });
  }
}
const manche = (g) => new Gaine(0.68, [[0, 0.035, 0.045], [0.035, 0.054, 0.062], [0.09, 0.067, 0.075], [0.15, 0.069, 0.076], [0.25, 0.064, 0.069], [0.38, 0.056, 0.06], [0.5, 0.052, 0.054], [0.575, 0.053, 0.051], [0.64, 0.052, 0.05], [0.652, 0.047, 0.045], [0.656, 0.03, 0.03], [0.672, 0.03, 0.03], [0.68, 0.001, 0.001]], // bout fermé, dans le poignet tricoté
  (l, a) => { const m = 1 - doux(0.57, 0.6, l);
    return m * (0.0045 * cloche(l, 0.53, 0.07) * bourrelet(l * 105 + Math.sin(a + g)) + 0.0052 * bourrelet(l * 34 + 2.2 * Math.sin(a + g * 2) + g) * (0.5 + 0.5 * Math.sin(a * 2 + l * 9 + g)) + 0.0025 * Math.sin(a * 3 + l * 14 + g)); },
  (l) => 1 - 0.28 * doux(0.4, 0.62, l), [0.475]);
const jambe = (g) => new Gaine(0.96, [[0, 0.05, 0.06], [0.06, 0.08, 0.098], [0.14, 0.096, 0.11], [0.21, 0.095, 0.107], [0.3, 0.086, 0.094], [0.45, 0.076, 0.082], [0.52, 0.073, 0.08], [0.66, 0.071, 0.079], [0.82, 0.069, 0.077], [0.9, 0.074, 0.084], [0.93, 0.076, 0.087], [0.937, 0.066, 0.077], [0.94, 0.05, 0.06], [0.952, 0.046, 0.055], [0.96, 0.001, 0.001]], // bout fermé, dans la botte
  (l, a) => { const m = doux(0.05, 0.16, l) * (1 - doux(0.925, 0.938, l));
    return m * (0.0075 * cloche(l, 0.85, 0.08) * bourrelet(l * 78 + 1.1 * Math.sin(a + g)) + 0.0068 * bourrelet(l * 25 + 2.6 * Math.sin(a + g) + g) * (0.5 + 0.5 * Math.sin(a * 2 + l * 7 + g)) + 0.0034 * Math.sin(a * 3 + l * 9 + g * 3)); },
  (l) => (1 - 0.14 * cloche(l, 0.5, 0.09)) * (1 - 0.46 * doux(0.66, 0.95, l)), [0.72]);

const plier = (racine, cible, a, b, vers) => {
  const d = cible.clone().sub(racine), L = Math.min(Math.max(d.length(), Math.abs(a - b) + 1e-3), a + b - 1e-3);
  d.normalize();
  const x = (a * a - b * b + L * L) / (2 * L), c = vers.clone().addScaledVector(d, -vers.dot(d));
  if (c.lengthSq() < 1e-8) c.set(1, 0, 0).addScaledVector(d, -d.x);
  c.normalize();
  return { pli: racine.clone().addScaledVector(d, x).addScaledVector(c, Math.sqrt(Math.max(0, a * a - x * x))), bout: racine.clone().addScaledVector(d, L) };
};

// ------------------------------------------------------------------ tronc
const TRONC = [[-0.115, 0.03, 0.03, 0.012], [-0.105, 0.07, 0.05, 0.012], [-0.07, 0.112, 0.078, 0.01], [-0.02, 0.152, 0.104, 0.007], [0.05, 0.174, 0.12, 0.002], [0.13, 0.173, 0.118, -0.002], [0.22, 0.18, 0.121, -0.003], [0.32, 0.19, 0.127, -0.003], [0.4, 0.195, 0.127, 0.002], [0.46, 0.192, 0.117, 0.009], [0.505, 0.168, 0.098, 0.014], [0.54, 0.118, 0.08, 0.014], [0.565, 0.077, 0.073, 0.012], [0.6, 0.071, 0.071, 0.008], [0.616, 0.07, 0.07, 0.006], [0.618, 0.062, 0.062, 0.006], [0.6, 0.056, 0.056, 0.006]];
/** Surface du tronc : h (0 à 1 le long de la table) ou hauteur y, angle a (0 = +X, π/2 = dos). */
const Y_TRONC = TRONC.map((r, i) => [i, ...r]);
const rangDe = (y) => { for (let i = 1; i < TRONC.length - 2; i++) if (y <= TRONC[i][0]) return i - 1 + (y - TRONC[i - 1][0]) / (TRONC[i][0] - TRONC[i - 1][0]); return TRONC.length - 3; };
function tronc(rang, a, plus, o) {
  const y = interp(Y_TRONC, rang, 1), ca = Math.cos(a), sa = Math.sin(a), n = 2.45, k = (Math.abs(ca) ** n + Math.abs(sa) ** n) ** (-1 / n), dos = Math.max(0, sa), vtr = Math.max(0, -sa);
  const m = doux(-0.1, -0.03, y) * (1 - doux(0.5, 0.56, y));
  const d = m * (0.0085 * cloche(y, 0.09, 0.085) * bourrelet(y * 62 + 1.3 * Math.sin(a * 2 + 0.6)) * (0.55 + 0.45 * Math.sin(a * 3 + 1)) // blouse à la taille
    + 0.0085 * bourrelet(y * 23 + 2.4 * Math.sin(a * 1.0 + 1) + a * 2) * (0.35 + 0.65 * dos) * cloche(y, 0.28, 0.17) + 0.004 * Math.sin(a * 5 + y * 17)
    + 0.0045 * bourrelet(a * 6 + y * 9) * cloche(y, 0.45, 0.07) + 0.004 * vtr * cloche(Math.abs(ca), 0.5, 0.28) * cloche(y, 0.36, 0.08));
  o.set(ca * k * (interp(Y_TRONC, rang, 2) + d + plus), y, sa * k * (interp(Y_TRONC, rang, 3) + d + plus) + interp(Y_TRONC, rang, 4));
  return Math.min(1.12, 1 - 0.05 + d * 34) * (1 - 0.12 * cloche(y, -0.03, 0.08));
}
/** Bandes cousues sur le tronc : ceintures (y) et bretelles (x, face). */
function bandesTronc() {
  const L = [], de = [[0.027, 0.0044, jaune()], [0.0145, 0.0068, argent()]];
  for (const y of [0.13, 0.325]) for (const [d, e, m] of de) L.push(nappe(84, 4, m, (u, v, o) => tronc(rangDe(y + (2 * v - 1) * d), u * 2 * Math.PI, v === 0 || v === 1 ? e - 0.0022 : e, o) * 0.6 + 0.4, { couleurs: true }));
  for (const s of [-1, 1]) for (const f of [-1, 1]) for (const [d, e, m] of de) {
    const t = V(0, 0, 0), angle = (r, x) => { let a = 0.02, b = Math.PI - 0.02; for (let i = 0; i < 26; i++) { const c = (a + b) / 2; tronc(r, f * c, 0, t); if (t.x > x) a = c; else b = c; } return f * a; };
    L.push(nappe(4, 32, m, (u, v, o) => { const y = 0.35 + 0.162 * v, r = rangDe(y), b = u === 0 || u === 1; return tronc(r, angle(r, s * (0.105 - 0.012 * v) + (2 * u - 1) * d), b ? e - 0.0022 : e, o) * 0.6 + 0.4; }, { ferme: false, couleurs: true }));
  }
  return L;
}

// ------------------------------------------------------------------ tête, casque, lunettes
const TETE = [[-0.03, 0.056, 0.058, 0.012], [0.02, 0.055, 0.057, 0.006], [0.045, 0.058, 0.066, -0.004], [0.062, 0.062, 0.08, -0.011], [0.085, 0.067, 0.089, -0.009], [0.115, 0.072, 0.094, -0.004], [0.15, 0.076, 0.098, 0], [0.19, 0.074, 0.095, 0.002]];
function visage(y, a, plus, o) { // a : 0 = +X, −π/2 = devant
  const ca = Math.cos(a), sa = Math.sin(a), av = Math.max(0, -sa), k = (Math.abs(ca) ** 2.15 + Math.abs(sa) ** 2.15) ** (-1 / 2.15), x = Math.abs(ca);
  const d = av * (0.021 * cloche(ca, 0, 0.13) * (y < 0.093 ? cloche(y, 0.093, 0.012) : cloche(y, 0.093, 0.034)) // nez
    + 0.007 * cloche(ca, 0, 0.3) * cloche(y, 0.052, 0.014) - 0.004 * cloche(ca, 0, 0.35) * cloche(y, 0.065, 0.006) + 0.0035 * cloche(ca, 0, 0.26) * (cloche(y, 0.0725, 0.004) + cloche(y, 0.0795, 0.0035)) // menton, bouche
    - 0.0085 * cloche(x, 0.36, 0.17) * cloche(y, 0.122, 0.012) + 0.004 * cloche(y, 0.141, 0.009) * cloche(x, 0.2, 0.4) + 0.004 * cloche(x, 0.55, 0.2) * cloche(y, 0.1, 0.014)); // orbites, arcades, pommettes
  o.set(ca * k * (interp(TETE, y, 1) + plus) * (1 + d * 2), y, sa * k * (interp(TETE, y, 2) + d + plus) + interp(TETE, y, 3));
}
function tete(S) {
  const p = V(0, 0, 0), monture = (y, a0, a1, m, plus) => { const L = []; for (let i = 0; i <= 14; i++) { const a = a0 + ((a1 - a0) * i) / 14; visage(0.128, a, 0, p); const r = Math.hypot(p.x, p.z); visage(0.128, a, plus + 0.004, p); L.push([p.x, y, Math.min(p.z, -Math.sqrt(Math.max(0, (r * 0.86) ** 2 - p.x ** 2)) * 0.2 + p.z * 0.8)]); } return L; };
  const yeux = -Math.PI / 2, D = 1.12, lunette = (v, a, o) => { visage(0.128, a, 0.0125 + 0.004 * cloche(a, yeux, 0.5), o); o.z = Math.min(o.z, 0.02); o.y = 0.1285 + (v - 0.5) * (0.043 - 0.016 * Math.abs((a - yeux) / D) ** 2) - (v < 0.5 ? -0.013 * cloche(a, yeux, 0.14) * (1 - 2 * v) : 0); };
  // Casque : jugulaire de bord, calotte ovale à trois nervures, visière en pente.
  const A = 0.104, B = 0.126, H = 0.118, Y0 = 0.153;
  const casque = nappe(72, 30, coque(), (u, v, o) => {
    const a = u * 2 * Math.PI, ca = Math.cos(a), sa = Math.sin(a), av = Math.max(0, -sa), bord = 0.011 + 0.034 * doux(0.45, 1, av);
    const jupe = [[-bord * 0.05, 0.002], [bord - 0.002, 0], [bord, 0.0025], [bord - 0.002, 0.0048], [0.004, 0.0085], [0.0008, 0.013]];
    const j = Math.round(v * 30);
    if (j < 6) { const [e, y] = jupe[j]; o.set(ca * (A + e), Y0 + y - 0.36 * Math.max(0, e - 0.01), sa * (B + e)); return; }
    const f = ((j - 6) / 24) * (Math.PI / 2), c = Math.cos(f) ** 0.78, x = ca * A * c, z = sa * B * c;
    const nerv = doux(0.35, 0.75, Math.sin(f)) * [0, 0.031, -0.031].reduce((s, x0) => Math.max(s, cloche(x, x0, 0.0062)), 0) * (1 - doux(0.075, 0.1, Math.abs(z)));
    o.set(x, Y0 + 0.013 + (H - 0.013) * Math.sin(f) ** 0.95 + 0.0052 * nerv, z);
  });
  const oreille = (s) => { const g = S.group(S.tube([[0, 0.022, 0.006], [0.004, 0.024, 0.016], [0.007, 0.012, 0.023], [0.006, -0.006, 0.019], [0.003, -0.02, 0.008]], 0.0048, peau(), { seg: 16, radial: 8 }), nappe(14, 6, peau(), (u, v, o) => { const a = u * 2 * Math.PI, r = Math.sin(v * Math.PI); o.set(s * 0.004 * Math.cos(v * Math.PI), Math.cos(a) * r * 0.02, 0.01 + Math.sin(a) * r * 0.012); })); g.scale.x = s; return S.at(g, [s * 0.071, 0.113, 0.002]); };
  const bord = Array.from({ length: 17 }, (_, i) => { lunette(1, yeux + (i / 8 - 1) * D, p); return [p.x, p.y, p.z]; }); // haut de la monture, ses deux bouts arrondis
  const temple = (s) => { lunette(0.62, s > 0 ? yeux + D : yeux - D, p); return S.tube([[p.x, p.y, p.z], [s * 0.0835, 0.133, -0.015], [s * 0.081, 0.13, 0.014], [s * 0.076, 0.116, 0.026]], 0.0024, 'black', { seg: 14, radial: 6 }); };
  const g = S.group(
    nappe(48, 46, peau(), (u, v, o) => visage(-0.03 + 0.22 * v, u * 2 * Math.PI, 0, o)),
    nappe(30, 14, poil(), (u, v, o) => { const a = -0.12 + u * (Math.PI + 0.24), y = 0.075 + 0.1 * v + 0.028 * (1 - v) * Math.abs(Math.cos(a)) ** 3; visage(y, a, v === 0 || u === 0 || u === 1 ? -0.002 : 0.0045, o); }, { ferme: false }),
    oreille(-1), oreille(1), casque,
    nappe(32, 8, verre(), (u, v, o) => lunette(v, yeux + (2 * u - 1) * D, o), { ferme: false }),
    S.tube(bord, 0.0027, 'black', { seg: 40, radial: 8 }), S.ball(0.0027, 'black', { pos: bord[0] }), S.ball(0.0027, 'black', { pos: bord[16] }), temple(-1), temple(1),
    // Lampe à pince : boîtier, réflecteur, support rivé.
    S.box(0.03, 0.03, 0.012, 'black', { r: 0.003, pos: [0, 0.2, -0.1235] }), S.cyl(0.0215, 0.022, 'black', { axis: 'z', pos: [0, 0.203, -0.138], seg: 28 }), S.torus(0.0195, 0.0024, 'black', { axis: 'z', pos: [0, 0.203, -0.149] }), S.cyl(0.0165, 0.003, 'lamp', { axis: 'z', pos: [0, 0.203, -0.149], seg: 24 }),
  );
  return S.at(g, [0, 0.572, 0]);
}

// ------------------------------------------------------------------ gants et bottes
/** Gant refermé sur une barre d'axe X, centre de la prise à l'origine ; avant-bras vers +Y, dos de la main vers +Z. */
function main(S, s) {
  const axe = new THREE.CatmullRomCurve3([[0, 0.082, 0.004], [0, 0.045, 0.012], [0, 0.0, 0.021], [0, -0.03, 0.014], [0, -0.041, -0.006], [0, -0.03, -0.026], [0, -0.008, -0.031]].map((p) => V(...p)), false, 'centripetal');
  const T = [[0, 0.031, 0.021], [0.25, 0.041, 0.018], [0.5, 0.044, 0.0165], [0.68, 0.043, 0.0145], [0.85, 0.041, 0.0135], [0.96, 0.038, 0.0115], [1, 0.02, 0.003]];
  const paume = nappe(44, 29, gant(), (u, v0, o) => { // dernier rang : bout des doigts fermé
    const v = Math.min(1, (v0 * 29) / 28), a = u * 2 * Math.PI, ca = Math.cos(a), sa = Math.sin(a), c = axe.getPoint(v), t = axe.getTangent(v), n = V(0, -t.z, t.y), w = interp(T, v, 1), e = interp(T, v, 2), k = (Math.abs(ca) ** 3 + Math.abs(sa) ** 3) ** (-1 / 3);
    const x = ca * k * w, doigt = doux(0.44, 0.6, v) * Math.min(1, Math.abs((((x / w + 1) * 2) % 1) - 0.5) * 2) ** 5 * (Math.abs(x) < w * 0.9 ? 1 : 0);
    const jointure = 0.0024 * cloche(v, 0.5, 0.05) * Math.cos(((x / w + 1) * 2 - 0.5) * 2 * Math.PI) * Math.max(0, -sa), bout = v > 0.8 ? 0.004 * Math.abs(x / w - 0.15) : 0;
    o.set(x, 0, 0).add(c).addScaledVector(n, v0 === 1 ? 0 : sa * k * (e * (1 - 0.42 * doigt) + jointure)).addScaledVector(t, -bout * 3 * doux(0.8, 1, v));
  });
  const pouce = new THREE.CatmullRomCurve3([[-s * 0.026, 0.05, 0.008], [-s * 0.045, 0.024, -0.004], [-s * 0.043, 0.0, -0.022], [-s * 0.024, -0.012, -0.034]].map((p) => V(...p)));
  const P = nappe(18, 18, gant(), (u, v, o) => { const a = u * 2 * Math.PI, c = pouce.getPoint(v), t = pouce.getTangent(v), x = V(0, 1, 0).addScaledVector(t, -t.y).normalize(), y = t.clone().cross(x), r = 0.0155 * (1 - 0.18 * v + 0.05 * cloche(v, 0.55, 0.1)) * Math.sqrt(Math.max(0.0001, 1 - doux(0.86, 1, v) ** 2)); o.copy(c).addScaledVector(x, Math.cos(a) * r).addScaledVector(y, Math.sin(a) * r); });
  const poignet = nappe(40, 16, tricot(), (u, v0, o) => { // les deux premiers rangs ferment le bout, jusque dans le gant
    const v = Math.max(0, v0 * 16 - 2) / 14, a = u * 2 * Math.PI, r = v0 ? 1 + 0.035 * Math.cos(a * 20) : 0.5, l = [[0, 0.037, 0.03], [0.1, 0.0395, 0.0325], [0.5, 0.037, 0.031], [1, 0.036, 0.031]], b = 0.0012 * bourrelet(v * 14);
    o.set(Math.cos(a) * (interp(l, v, 1) + b) * r, 0.062 + 0.062 * v, 0.006 + Math.sin(a) * (interp(l, v, 2) + b) * r);
  });
  const prise = S.group(paume, P);
  prise.userData.gant = true;
  return S.group(S.at(S.group(prise, poignet), [0, -0.012, 0]));
}
/** Botte de sécurité : tige, embout coqué, semelle à talon et crampons. */
function botte(S) {
  const demi = (z) => interp([[-0.2, 0.02], [-0.192, 0.034], [-0.165, 0.046], [-0.11, 0.0525], [-0.03, 0.044], [0.04, 0.038], [0.075, 0.034], [0.088, 0.02]].map(([a, b]) => [a, b]), z, 1);
  const haut = (z) => interp([[-0.2, 0.036], [-0.18, 0.066], [-0.14, 0.079], [-0.1, 0.088], [-0.05, 0.112], [-0.01, 0.142], [0.05, 0.15], [0.088, 0.14]], z, 1);
  const pied = nappe(26, 34, cuir(), (u, v, o) => { // sections le long du pied, du bout au talon
    const z = -0.2 + 0.288 * (0.5 - 0.5 * Math.cos(Math.PI * v)), a = u * 2 * Math.PI, ca = Math.cos(a), sa = Math.sin(a), h = haut(z), w = demi(z) * (v === 0 || v === 1 ? 0.05 : 1), y0 = 0.02;
    const embout = 0.0022 * doux(-0.128, -0.134, z), pl = 0.0018 * bourrelet(z * 190) * cloche(z, -0.09, 0.03) * Math.max(0, sa);
    o.set(Math.sign(ca) * Math.abs(ca) ** 0.8 * (w + embout), y0 + (h - y0) * (0.5 + 0.5 * Math.sign(sa) * Math.abs(sa) ** (sa > 0 ? 0.9 : 0.35)) * (v === 0 ? 0.5 : 1) + pl + embout * Math.max(0, sa), z);
  });
  const tige = nappe(28, 15, cuir(), (u, v, o) => { // col ouvert, bord et paroi du dedans : il dépasse derrière le pantalon quand la jambe plie
    const a = u * 2 * Math.PI, j = Math.round(v * 15), y = j < 13 ? 0.095 + (0.11 * j) / 12 : [0.205, 0.165, 0.12][j - 13], l = [[0.095, 0.04, 0.062, 0.022], [0.14, 0.044, 0.056, 0.022], [0.205, 0.052, 0.062, 0.016]];
    const p = 0.0016 * bourrelet(y * 120 + Math.sin(a)) - (j < 13 ? 0 : 0.0035); o.set(Math.cos(a) * (interp(l, y, 1) + p), y, interp(l, y, 3) + Math.sin(a) * (interp(l, y, 2) + p));
  });
  const contour = (y0, y1, e, z0, z1) => nappe(42, 5, semelle(), (u, v, o) => { // galette suivant le contour du pied
    const a = u * 2 * Math.PI, z = z0 + (z1 - z0) * (0.5 - 0.5 * Math.cos(a)), j = Math.round(v * 5), w = (demi(Math.min(0.086, Math.max(-0.198, z))) + e) * Math.min(1, Math.abs(Math.sin(a)) ** 0.35);
    const [k, y] = [[0, y0], [0.97, y0], [1, y0 + 0.002], [1, y1 - 0.0015], [0.97, y1], [0, y1]][j]; o.set(Math.sign(Math.sin(a)) * w * k, y, (z0 + z1) / 2 + (z - (z0 + z1) / 2) * (k ? k : 0));
  });
  const crampons = [-0.17, -0.145, -0.12, -0.095, -0.07].map((z) => S.box(demi(z) * 2 - 0.004, 0.007, 0.013, semelle(), { pos: [0, 0.0035, z] }));
  return S.group(pied, tige, contour(0.006, 0.026, 0.004, -0.206, 0.094), contour(0, 0.02, 0.003, 0.018, 0.092), ...crampons);
}

// ------------------------------------------------------------------ assemblage et pose
export function travailleur(S, pose = {}) {
  const g = S.group(), t = tete(S);
  const buste = S.group(nappe(80, 84, orange(), (u, v, o) => tronc(v * (TRONC.length - 1), u * 2 * Math.PI, 0, o), { couleurs: true }), ...bandesTronc(),
    nappe(4, 96, etoffe('rackn-zip', { color: 0x3a3532, roughness: 0.6, side: THREE.DoubleSide }), (u, v, o) => { const r = rangDe(-0.02 + 0.6 * v); tronc(r, -Math.PI / 2 + (u - 0.5) * 0.075, u === 0 || u === 1 ? 0.0026 : 0.0042, o); }, { ferme: false }), t);
  g.add(buste);
  const bras = [-1, 1].map((s) => { const m = manche(s * 1.7 + 2), gt = main(S, s); g.add(...m.objets, gt); return { m, gt }; });
  const jambes = [-1, 1].map((s) => { const j = jambe(s * 1.3 + 4), b = botte(S); b.userData.botte = true; b.rotation.y = -s * 0.12; g.add(...j.objets, b); return { j, b }; });
  g.userData.pose = (P = {}) => {
    g.updateMatrix();
    const inv = g.matrix.clone().invert(), [dx, dy, dz] = P.bassin || [0, 0, 0];
    buste.rotation.set(-(P.penche || 0), P.tourne || 0, 0, 'YXZ');
    t.rotation.set((P.penche || 0) * 0.6, P.regard || 0, 0, 'YXZ');
    buste.position.set(dx, HANCHE + dy, dz);
    buste.updateMatrix();
    const sur = (x, y, z = 0) => V(x, y, z).applyMatrix4(buste.matrix);
    const pieds = [-1, 1].map((s, i) => (P.pieds?.[i] ? V(P.pieds[i][0], 0, P.pieds[i][1]) : V(s * ECART, 0, 0)));
    pieds.forEach((p, i) => { // hanches abaissées si une jambe ne peut pas atteindre son pied
      const h = sur((i ? 1 : -1) * ECART, 0), d2 = (p.x - h.x) ** 2 + (p.z - h.z) ** 2;
      buste.position.y = Math.min(buste.position.y, CHEVILLE + Math.sqrt(Math.max(0.01, (CUISSE + TIBIA - 0.004) ** 2 - d2)));
    });
    buste.updateMatrix();
    jambes.forEach((j, i) => {
      const s = i ? 1 : -1, hanche = sur(s * ECART, -0.01, 0.006), cheville = pieds[i].clone().add(V(0, CHEVILLE, 0.018));
      const { pli } = plier(hanche, cheville, CUISSE, TIBIA, V(s * 0.12, 0, -1));
      j.j.poser([sur(s * 0.075, 0.075, 0.006), hanche, pli, cheville], [0.06, 0.1], 2, V(0, 0, -1));
      j.b.position.copy(pieds[i]);
    });
    bras.forEach((b, i) => {
      const s = i ? 1 : -1, epaule = sur(s * EPAULE[0], EPAULE[1] - 0.045, 0.008);
      const but = P.mains?.[i] ? V(...P.mains[i]).applyMatrix4(inv) : epaule.clone().add(V(s * 0.05, 0.03 - BRAS - AVANT, -0.07));
      const { pli, bout } = plier(epaule, but, BRAS, AVANT, P.coudes?.[i] ? V(...P.coudes[i]) : V(s * 0.3, -0.6, 0.7));
      const poignet = bout.clone().add(pli.clone().sub(bout).setLength(0.078));
      b.m.poser([sur(s * 0.13, EPAULE[1] - 0.05, 0.01), epaule, pli, poignet], [0.055, 0.085], 2, V(s * 0.3, -0.6, 0.7));
      // Main : Y vers l'avant-bras, X le long de ce qu'elle serre, sans tordre le poignet à l'envers.
      const y = pli.clone().sub(bout).normalize(), ax = (P.prises?.[i] ? V(...P.prises[i]).transformDirection(inv) : V(1, 0, 0)), x = ax.addScaledVector(y, -ax.dot(y));
      if (x.lengthSq() < 0.02) x.set(1, 0, 0).addScaledVector(y, -y.x);
      x.normalize();
      let z = x.clone().cross(y);
      const dos = P.dos?.[i] ? V(...P.dos[i]).transformDirection(inv) : V(s * 0.5, 0.4, 0.4); // le dos de la main regarde dehors
      if (z.dot(dos) < 0) { x.negate(); z.negate(); }
      b.gt.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
      b.gt.position.copy(bout);
    });
    return g;
  };
  return g.userData.pose(pose);
}
