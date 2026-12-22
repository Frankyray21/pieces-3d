// Pince-monseigneur Garant CB60PC, 60 po, pointe en biseau, refaite à neuf d'après la photo du produit (P01) et le
// relevé des cotes (P02). Relevé : RELEVE.md. Demandes de François gardées : pas d'étiquette ; une barre qui a servi
// (peinture partie aux arêtes, au bout de la poignée et près de la pointe, un peu de rouille).
//
// Barre forgée d'une seule pièce ; les repères 1 à 4 sont ses zones. s (mm) va du bout de la poignée au tranchant, u et
// v en travers ; la face v = +h file à plat jusqu'au tranchant. Barre couchée, pointe vers −X, face plate en haut.
import * as THREE from 'three';
import { MM, borne, doux, couper, bruit } from '../_tubes/champ.js';
import { matiere } from '../_tubes/matieres.js';

export const refonte = { date: '2026-12-22', sources: 'photo du produit (P01) et relevé des cotes (P02)' };

// ------------------------------------------------------------------ cotes (mm)
const PO = 25.4, L = 60 * PO, H = (1.125 * PO) / 2; // longueur et lame publiées
const RP = (0.875 * PO) / 2, S1 = 22.75 * PO, S2 = S1 + 23.375 * PO, S3 = L - 2.75 * PO; // fins de la poignée, du fût, du pied
const TR = 2; // tranchant émoussé

// ------------------------------------------------------------------ forme : distance signée de la section à l'abscisse s
const carre = (u, v, h, r) => { const a = Math.abs(u) - h + r, b = Math.abs(v) - h + r; return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - r; };
const K = Math.SQRT1_2;
/** Forge : la section vrille un peu, chaque pan ondule, le rayon des arêtes et la place des épaulements varient. */
function forme(s, u0, v0) {
  const nu = 1 - doux(S3 - 60, S3 - 5, s), vr = 0.035 * (bruit(s, 0, 5, 190) - 0.5) * nu * doux(S1, S1 + 60, s), u = u0 - v0 * vr, v = v0 + u0 * vr;
  // Le fût grossit un peu vers le pied (10,4 à 11,7 pixels sur la photo) ; relief : grandes ondes et coups de marteau.
  const fh = H - 0.7 * doux(S2, S1 + 60, s), tour = Math.atan2(v, u) * 9;
  const relief = 0.75 * (bruit(s, u, v, 62) - 0.5) + 0.42 * (bruit(s + 300, u, v, 21) - 0.5) + 0.14 * (bruit(s, u + 90, v, 7) - 0.5);
  const rond = Math.hypot(u, v) - RP;
  const oct = Math.max(carre(u, v, fh, 1.2 + 1.5 * bruit(s, u > 0 ? 9 : 60, v > 0 ? 9 : 60, 33)), carre((u + v) * K, (u - v) * K, fh, 1.5));
  const pied = carre(u, v, H, 1.5 + 1.5 * bruit(s, u > 0 ? 5 : 50, v > 0 ? 5 : 50, 27));
  const j = 5 * (bruit(tour, 3, 8, 11) - 0.5), a = doux(S1 - 10 + j, S1 + 2 + j, s), b = doux(S2 - 8 + j, S2 + 2 + j, s);
  let d = b > 0 ? oct + (pied - oct) * b : rond + (oct - rond) * a;
  d += relief * (0.35 + 0.65 * doux(S1 - 60, S1 + 20, s)) * nu;
  if (s > S3 - 4) { // biseau meulé, tranchant et arêtes à peine cassés
    const p = ((s - S3) * (2 * H - TR)) / (L - S3) - H, n = (L - S3) / Math.hypot(L - S3, 2 * H - TR);
    d = couper(d, (p - v) * n, 0.7);
  }
  return d;
}

/** Tronçon de s0 à s1 : sections de N points sur la surface, fermé par deux faces planes. */
const N = 112;
function troncon(rangs, teinte, [debut, fin]) {
  const P = [], nor = [], col = [], mat = [], idx = [], milieu = (s) => (s > S3 ? (H + (((s - S3) * (2 * H - TR)) / (L - S3) - H)) / 2 : 0);
  // Barre à peine courbe, comme toute barre forgée qui a servi (1 mm sur la longueur).
  const place = (s, u, v) => [(L / 2 - s) * MM, (v + H) * MM, (u + 1.1 * Math.sin((s / L) * 4.1 + 0.4)) * MM];
  const ajoute = (s, u, v, n, t) => { P.push(...place(s, u, v)); nor.push(-n[0], n[2], n[1]); col.push(t[0], t[1], t[2]); mat.push(t[3], t[4], t[5]); return P.length / 3 - 1; };
  const sections = rangs.map((s) => {
    const c = milieu(s), e = 0.15, casse = s < 1.6 ? 1.6 - s : 0, h = s > S3 ? (H - c) / H : 1;
    return Array.from({ length: N }, (_, j) => {
      const a = (j / N) * 2 * Math.PI + 1e-3, m = Math.hypot(Math.cos(a), h * Math.sin(a)), du = Math.cos(a) / m, dv = (h * Math.sin(a)) / m;
      let lo = 0, hi = 26;
      for (let k = 0; k < 15; k++) { const r = (lo + hi) / 2; if (forme(s + casse, du * r, c + dv * r) + casse < 0) lo = r; else hi = r; }
      const u = du * lo, v = c + dv * lo, q = s + casse;
      const f = (x, y, z) => forme(x, y, z), g = [(f(q + e, u, v) - f(q - e, u, v)), f(q, u + e, v) - f(q, u - e, v), f(q, u, v + e) - f(q, u, v - e)];
      if (casse) g[0] = -2 * e;
      const l = Math.hypot(...g) || 1, n = g.map((x) => x / l);
      // Arête : distance moyenne prise de part et d'autre, en travers.
      const t = 1.5, vif = borne((f(q, u - n[2] * t, v + n[1] * t) + f(q, u + n[2] * t, v - n[1] * t)) / 0.9);
      return { s, u, v, n, t: teinte(s, u, v, vif, n) };
    });
  });
  sections.forEach((sec) => sec.forEach((p) => ajoute(p.s, p.u, p.v, p.n, p.t)));
  for (let i = 0; i < rangs.length - 1; i++) for (let j = 0; j < N; j++) { const a = i * N + j, b = i * N + ((j + 1) % N); idx.push(a, b, a + N, b, b + N, a + N); }
  for (const [k, sens, gris] of [[0, -1, debut], [sections.length - 1, 1, fin]]) {
    // Joint entre deux zones d'une même barre : la face de coupe, un peu en retrait, ne se voit qu'en vue éclatée.
    const s = rangs[k] - (gris === COUPE ? 0.4 * sens : 0), c = ajoute(s, 0, milieu(s), [sens, 0, 0], gris), o = sections[k].map((p) => ajoute(s, p.u, p.v, [sens, 0, 0], gris));
    o.forEach((v, j) => { const w = o[(j + 1) % N]; if (sens < 0) idx.push(c, w, v); else idx.push(c, v, w); });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aMat', new THREE.Float32BufferAttribute(mat, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2));
  g.setIndex(idx);
  g.userData.edgeAngle = 80;
  return g;
}
/** Rangs de s0 à s1 au pas donné, resserrés autour des épaulements et des bouts. */
function rangs(s0, s1, pas, serre) {
  const r = [s0];
  while (r[r.length - 1] < s1) { const s = r[r.length - 1], d = Math.min(...serre.map((c) => Math.abs(s - c))); r.push(s + Math.min(pas, 0.75 + Math.max(0, d - 6) * 0.35)); }
  r[r.length - 1] = s1;
  return r;
}

// ------------------------------------------------------------------ usure
/** Peinture → [r, v, b, arête, creux, usure] : à nu aux arêtes, au bout de la poignée, sous les mains, près de la pointe. */
function peinture(s, u, v, vif) {
  const f = bruit(s, u + 40, v, 150), main = 0.2 * doux(40, 140, s) * doux(520, 300, s);
  const bout = 0.95 * doux(95, 2, s) ** 1.6, pointe = 0.62 * doux(S3 - 210, S3 + 5, s) ** 1.7;
  const creux = 0.6 * Math.max(doux(12, 2, Math.abs(s - S1 + 7)), doux(10, 2, Math.abs(s - S2 + 5)));
  const l = 0.9 + 0.2 * f;
  return [l, l * (0.92 + 0.16 * f), l, vif * (0.75 + 0.35 * doux(S1, S3, s)), creux, borne(Math.max(main, bout, pointe))];
}
/** Acier nu du biseau : tranchant et arêtes polis, le reste terni et piqué de rouille. */
function nu(s, u, v, vif, n) {
  const l = 0.86 + 0.1 * bruit(s, u, v, 30);
  return [l, l, l, 0.8 * vif, 0, Math.max(0.75 * doux(L - 13, L - 2, s), n[2] < -0.5 ? 0.12 : 0)];
}
const rouge = () => matiere('pm-rouge', 0xa82a12, 0, 0.5, 'paintSatin', { fine: 0.004, wave: 0.02, fs: 34, cs: 5, tint: 0.05, rough: 0.1, large: 0, craie: 0.2 }, { vertexColors: true, clearcoat: 0.4, clearcoatRoughness: 0.3, specularIntensity: 0.9 },
  { peinte: true, grain: 0.42, crasse: 0.85, arete: 0.72, raies: 0.85, relief: 0.1, piq: 1, tache: 0.9, nu: 0x8b8781, sale: 0x7a6655, rouille: 0x54290f });
const acier = () => matiere('pm-acier', 0x99948c, 0.92, 0.38, 'machined', { stretch: 1, fine: 0.004, wave: 0.008, fs: 34, cs: 9, rough: 0.06, tint: 0.03, env: 1.8 }, { vertexColors: true },
  { grain: 0.55, crasse: 0.5, arete: 1, raies: 1, relief: 0.06, piq: 1, tache: 0.75, biais: 1.45, nu: 0xcfccc6, rouille: 0xa87a58 });

let geos = null;
const COUPE = [0.72, 0.72, 0.72, 0, 0, 0];
function geometries() {
  const c = [0, S1, S2, S3, L].map((v, k) => [v, S1 - 5, S2 - 3, v, v][k]);
  geos ||= [
    troncon(rangs(0, S1 - 9, 5, [c[0], c[1]]), peinture, [[1, 1, 1, 0.2, 0, 0.95], COUPE]),
    troncon(rangs(S1 - 9, S2 - 7, 5, [c[1], c[2]]), peinture, [COUPE, COUPE]),
    troncon(rangs(S2 - 7, S3, 5, [c[2], S3]), peinture, [COUPE, COUPE]),
    troncon(rangs(S3, L, 1.6, [S3, L]), nu, [COUPE, [1, 1, 1, 0, 0, 0.8]]),
  ];
  return geos;
}

/** P01 : la barre couchée. En vue éclatée, ses quatre zones s'écartent et montrent les sections ronde, octogonale, carrée. */
function P01(api) {
  geometries().forEach((g, i) => {
    const m = new THREE.Mesh(g, i < 3 ? rouge() : acier());
    m.userData.noEdges = true;
    api.part(String(i + 1), m, [[0.16, 0, 0], [0, 0, 0], [-0.16, 0, 0], [-0.26, 0, 0]][i]);
  });
  return { view: { dir: [-0.45, 0.5, 1], section: { axis: 'x', pos: 0.5 } } };
}

export default { P01 };

/** Masse (kg) : volume de la barre à 7 850 kg/m³. */
export function masse() {
  let v = 0;
  for (const g of geometries()) { const p = g.attributes.position, i = g.index.array, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); for (let k = 0; k < i.length; k += 3) v += a.fromBufferAttribute(p, i[k]).dot(b.fromBufferAttribute(p, i[k + 1]).cross(c.fromBufferAttribute(p, i[k + 2]))) / 6; }
  return Math.abs(v) * 7850;
}
